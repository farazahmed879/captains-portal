import mongoose from 'mongoose';
import webpush from 'web-push';
import { Notification, NotificationType } from '../models/Notification';
import { PushSubscription } from '../models/PushSubscription';
import { User } from '../models/User';
import { Match } from '../models/Match';
import { MatchPayment } from '../models/MatchPayment';
import { ApiError } from '../utils/apiError';
import { UserRole } from '../enums';

const LIST_LIMIT = 30;
const TIME_ZONE = 'Asia/Karachi';

const rupees = (n: number) => `Rs. ${Math.round(n || 0).toLocaleString('en-US')}`;
const matchDay = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'short', day: '2-digit', month: 'short' }).format(d);

let vapidReady: boolean | null = null;
/** Push is optional: without VAPID keys notifications are still saved and shown in the app. */
const pushEnabled = () => {
  if (vapidReady !== null) return vapidReady;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  vapidReady = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
  if (vapidReady) webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:admin@example.com', VAPID_PUBLIC_KEY!, VAPID_PRIVATE_KEY!);
  return vapidReady;
};

interface MatchInfo {
  _id: any;
  opponentTeam: string;
  matchDate: Date;
  venue?: string;
}

/** One message per player; who receives it is worked out from the accounts linked to that player. */
interface PlayerMessage {
  playerId: string;
  title: string;
  body: string;
}

export interface PlayerDelivery {
  playerId: string;
  /** Accounts (player sign-in, or a staff account linked to this player) that got it in the app. */
  accounts: number;
  /** Devices it was pushed to. */
  devices: number;
}

export class NotificationService {
  /**
   * Saves an in-app notification for every active account linked to each player and pushes it to
   * their devices. Players get a link to their own ledger (the only page they can open); staff get
   * the match page.
   */
  async notifyPlayers(opts: {
    tenantId: string;
    type: NotificationType;
    matchId?: string;
    createdBy?: string;
    messages: PlayerMessage[];
  }): Promise<PlayerDelivery[]> {
    const playerIds = opts.messages.map((m) => m.playerId);
    const accounts = await User.find({ tenantId: opts.tenantId, playerId: { $in: playerIds }, isActive: true })
      .select('_id role playerId')
      .lean();

    const results: PlayerDelivery[] = [];
    for (const msg of opts.messages) {
      const recipients = accounts.filter((a: any) => String(a.playerId) === msg.playerId);
      let devices = 0;
      for (const user of recipients as any[]) {
        const link =
          user.role === UserRole.PLAYER || !opts.matchId ? `/players/${msg.playerId}` : `/matches/${opts.matchId}`;
        const note = await Notification.create({
          tenantId: opts.tenantId,
          userId: user._id,
          playerId: msg.playerId,
          matchId: opts.matchId,
          type: opts.type,
          title: msg.title,
          body: msg.body,
          link,
          createdBy: opts.createdBy,
        });
        devices += await this.push(String(user._id), {
          title: msg.title,
          body: msg.body,
          url: link,
          tag: `${opts.type}-${opts.matchId || note._id}`,
        });
      }
      results.push({ playerId: msg.playerId, accounts: recipients.length, devices });
    }
    return results;
  }

  /** Sends to every device of a user; drops subscriptions the browser has revoked. Returns devices reached. */
  private async push(userId: string, payload: { title: string; body: string; url: string; tag: string }) {
    if (!pushEnabled()) return 0;
    const subs = await PushSubscription.find({ userId }).lean();
    let sent = 0;
    await Promise.all(
      subs.map(async (s: any) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 24 * 3600 });
          sent++;
        } catch (err: any) {
          if (err?.statusCode === 404 || err?.statusCode === 410) await PushSubscription.deleteOne({ _id: s._id });
        }
      })
    );
    return sent;
  }

  /** Automatic: tell newly added squad players they are in the match. Never blocks the save. */
  async notifyAddedToMatch(tenantId: string, match: MatchInfo, players: { playerId: string; fee: number }[], createdBy?: string) {
    if (players.length === 0) return;
    try {
      await this.notifyPlayers({
        tenantId,
        type: 'match_added',
        matchId: String(match._id),
        createdBy,
        messages: players.map((p) => ({
          playerId: p.playerId,
          title: `You're in the squad vs ${match.opponentTeam}`,
          body: `${matchDay(new Date(match.matchDate))}${match.venue ? ` · ${match.venue}` : ''}.${
            p.fee > 0 ? ` Match fee ${rupees(p.fee)}.` : ''
          }`,
        })),
      });
    } catch (err) {
      console.error('Could not send squad notifications:', err);
    }
  }

  /**
   * Manual: notify a match's squad. Default recipients for a fee reminder are players who still owe;
   * a custom message goes to the chosen players (or the whole squad). Returns, per player, whether
   * the app reached them, so the captain can WhatsApp the rest.
   */
  async notifyMatchSquad(
    tenantId: string,
    matchId: string,
    input: { kind?: 'fee_reminder' | 'message'; playerIds?: string[]; message?: string },
    createdBy: string
  ) {
    if (!mongoose.isValidObjectId(matchId)) throw ApiError.notFound('Match not found.');
    const match = await Match.findOne({ _id: matchId, tenantId }).lean<MatchInfo>();
    if (!match) throw ApiError.notFound('Match not found.');
    const kind = input.kind === 'message' ? 'message' : 'fee_reminder';
    const custom = (input.message || '').trim().slice(0, 500);
    if (kind === 'message' && !custom) throw ApiError.badRequest('Write the message to send.');

    const payments = await MatchPayment.find({ tenantId, matchId }).populate('playerId', 'name phone').lean();
    const squad = payments
      .filter((p: any) => p.playerId)
      .map((p: any) => ({
        playerId: String(p.playerId._id),
        name: p.playerId.name as string,
        phone: (p.playerId.phone as string) || null,
        due: Math.max(0, (p.feeAssigned || 0) - (p.feePaid || 0)),
      }));

    const chosen = input.playerIds?.length
      ? squad.filter((p) => input.playerIds!.includes(p.playerId))
      : kind === 'fee_reminder'
      ? squad.filter((p) => p.due > 0)
      : squad;
    if (chosen.length === 0) {
      throw ApiError.badRequest(kind === 'fee_reminder' ? 'Nobody in this squad owes a fee.' : 'Choose at least one player.');
    }

    const when = matchDay(new Date(match.matchDate));
    const deliveries = await this.notifyPlayers({
      tenantId,
      type: kind,
      matchId,
      createdBy,
      messages: chosen.map((p) => ({
        playerId: p.playerId,
        title: kind === 'fee_reminder' ? `Fee reminder · vs ${match.opponentTeam}` : `Match vs ${match.opponentTeam} (${when})`,
        body:
          custom ||
          (p.due > 0
            ? `${rupees(p.due)} is still due for the match on ${when}. Please pay your captain.`
            : `Your fee for the match on ${when} is cleared. Thank you!`),
      })),
    });

    return chosen.map((p) => {
      const d = deliveries.find((x) => x.playerId === p.playerId);
      return { ...p, inApp: (d?.accounts || 0) > 0, devices: d?.devices || 0 };
    });
  }

  async list(userId: string) {
    const [items, unread] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(LIST_LIMIT).lean(),
      Notification.countDocuments({ userId, readAt: null }),
    ]);
    return { items: items.map((n: any) => ({ ...n, _id: String(n._id) })), unread };
  }

  /** Marks the given notifications (or all of them) read. Only ever touches the caller's own. */
  async markRead(userId: string, ids?: string[]) {
    const filter: any = { userId, readAt: null };
    if (ids?.length) filter._id = { $in: ids.filter((id) => mongoose.isValidObjectId(id)) };
    await Notification.updateMany(filter, { $set: { readAt: new Date() } });
    return this.list(userId);
  }

  publicKey() {
    return pushEnabled() ? process.env.VAPID_PUBLIC_KEY! : null;
  }

  async subscribe(userId: string, sub: any, userAgent?: string) {
    const endpoint = sub?.endpoint;
    const keys = sub?.keys;
    if (typeof endpoint !== 'string' || !/^https:\/\//.test(endpoint) || !keys?.p256dh || !keys?.auth) {
      throw ApiError.badRequest('Invalid push subscription.');
    }
    // One device belongs to one account at a time (e.g. a shared phone that switched accounts).
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { userId, endpoint, keys: { p256dh: String(keys.p256dh), auth: String(keys.auth) }, userAgent },
      { upsert: true }
    );
  }

  async unsubscribe(userId: string, endpoint?: string) {
    if (endpoint) await PushSubscription.deleteOne({ userId, endpoint });
  }
}

export const notificationService = new NotificationService();
