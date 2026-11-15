import { playerRepository, userRepository } from '../repositories';
import { User as UserModel } from '../models/User';
import { ApiError } from '../utils/apiError';
import { AUTH_CONSTANTS, MESSAGES } from '../constants';
import { UserRole } from '../enums';
import { Notification } from '../models/Notification';
import { PushSubscription } from '../models/PushSubscription';

/** Removes player sign-in accounts together with their notifications and push devices. */
const deleteLogins = async (filter: Record<string, unknown>) => {
  const ids = (await UserModel.find(filter).select('_id').lean()).map((u) => u._id);
  if (ids.length === 0) return;
  await Promise.all([
    Notification.deleteMany({ userId: { $in: ids } }),
    PushSubscription.deleteMany({ userId: { $in: ids } }),
    UserModel.deleteMany({ _id: { $in: ids } }),
  ]);
};

/**
 * Sign-in access for players. A captain / treasurer enables it on the player's profile and sets the
 * first password; the player then signs in with the phone on their player record and must choose
 * their own password. A player account can only read its own ledger (see middlewares/auth.ts).
 *
 * Uses the Mongoose User model: `mustChangePassword` is not in the Prisma schema, and saving through
 * Mongoose runs the password-hashing hook.
 */
export class PlayerLoginService {
  private async findPlayer(tenantId: string, playerId: string) {
    const player = await playerRepository.findById(playerId);
    if (!player || player.tenantId !== tenantId) throw ApiError.notFound(MESSAGES.PLAYER_NOT_FOUND);
    return player;
  }

  private findLogin(tenantId: string, playerId: string) {
    return UserModel.findOne({ tenantId, playerId, role: UserRole.PLAYER });
  }

  /** Sign-in status shown on the player's profile. */
  async getStatus(tenantId: string, playerId: string) {
    const player = await this.findPlayer(tenantId, playerId);
    const login = await this.findLogin(tenantId, playerId);
    return {
      enabled: Boolean(login && login.isActive),
      phone: player.phone || null,
      mustChangePassword: Boolean(login?.mustChangePassword),
    };
  }

  /** Turns sign-in on (or resets the password). The player must set their own password next time. */
  async enable(tenantId: string, playerId: string, password?: string) {
    if (!password || password.length < AUTH_CONSTANTS.PASSWORD_MIN_LENGTH) {
      throw ApiError.badRequest(`Password must be at least ${AUTH_CONSTANTS.PASSWORD_MIN_LENGTH} characters.`);
    }
    const player = await this.findPlayer(tenantId, playerId);
    const phone = (player.phone || '').trim();
    if (!phone) {
      throw ApiError.badRequest("Add the player's phone number first; they sign in with it.");
    }

    const login = await this.findLogin(tenantId, playerId);
    await this.assertPhoneFree(phone, login?._id.toString());

    if (login) {
      login.password = password; // hashed by the model's pre-save hook
      login.phone = phone;
      login.name = player.name;
      login.isActive = true;
      login.mustChangePassword = true;
      await login.save();
    } else {
      await new UserModel({
        tenantId,
        name: player.name,
        // Email is required by the schema; players sign in by phone, so use a unique placeholder.
        email: `player_${playerId}@players.captainsportal.local`,
        phone,
        password,
        playerId,
        role: UserRole.PLAYER,
        mustChangePassword: true,
        isActive: true,
      }).save();
    }
    return this.getStatus(tenantId, playerId);
  }

  /** Removes the player's sign-in. Their ledger is untouched. */
  async disable(tenantId: string, playerId: string) {
    await this.findPlayer(tenantId, playerId);
    await deleteLogins({ tenantId, playerId, role: UserRole.PLAYER });
    return this.getStatus(tenantId, playerId);
  }

  /** Keeps the sign-in phone in step when the player's phone is edited. */
  async syncPhone(tenantId: string, playerId: string, phone?: string | null) {
    const login = await this.findLogin(tenantId, playerId);
    if (!login) return;
    const next = (phone || '').trim();
    if (!next) {
      // No phone means no way to sign in: switch the login off rather than leave it unusable.
      await deleteLogins({ _id: login._id });
      return;
    }
    if (next === (login.phone || '')) return;
    await this.assertPhoneFree(next, login._id.toString());
    login.phone = next;
    await login.save();
  }

  /** Removes the login together with the player. */
  async removeForPlayer(tenantId: string, playerId: string) {
    await deleteLogins({ tenantId, playerId, role: UserRole.PLAYER });
  }

  /** Sign-in matches phone numbers across every account, so one phone may belong to one account only. */
  private async assertPhoneFree(phone: string, ownUserId?: string) {
    const taken = await userRepository.findByIdentifier(phone);
    if (taken && taken.id !== ownUserId) {
      throw ApiError.conflict(
        taken.role === UserRole.PLAYER
          ? 'Another player already signs in with this phone number.'
          : `This phone number already signs in to a ${taken.role.replace('_', ' ')} account, which can already see this ledger.`
      );
    }
  }
}

export const playerLoginService = new PlayerLoginService();
