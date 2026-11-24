import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { getBackupConfig, BackupConfig } from '../config/backup';
import { BackupRun, BackupTrigger, DeliveryStatus } from '../models/BackupRun';
import { encryptBackup } from '../utils/backupCrypto';
import { uploadToDrive } from '../utils/googleDrive';
import { ApiError } from '../utils/apiError';

const FORMAT = 'captains-portal-backup';
const FORMAT_VERSION = 1;
/** Bookkeeping collections that are not part of the club's data. */
const SKIP_COLLECTIONS = new Set(['backupruns', 'pushsubscriptions']);
const HISTORY_LIMIT = 20;
/** Resend's send endpoint (HTTPS, so it works where SMTP ports are blocked). */
const RESEND_SEND_URL = 'https://api.resend.com/emails';

type Delivery = { status: DeliveryStatus; detail?: string; fileId?: string };

const formatBytes = (n: number) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

/** "2026-11-15_0200" in the backup time zone, for file names. */
const stamp = (d: Date, timeZone: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day}_${p.hour}${p.minute}`;
};

export class BackupService {
  private running = false;

  /** Dumps every collection (EJSON keeps ObjectIds and dates exact), gzipped. */
  private async dumpDatabase() {
    const db = mongoose.connection.db;
    if (!db || mongoose.connection.readyState !== 1) throw new Error('Database is not connected.');
    const names = (await db.listCollections({}, { nameOnly: true }).toArray())
      .map((c) => c.name)
      .filter((n) => !n.startsWith('system.') && !SKIP_COLLECTIONS.has(n))
      .sort();

    const collections: Record<string, unknown[]> = {};
    const counts: Record<string, number> = {};
    for (const name of names) {
      const docs = await db.collection(name).find({}).toArray();
      collections[name] = docs;
      counts[name] = docs.length;
    }
    const payload = {
      format: FORMAT,
      version: FORMAT_VERSION,
      createdAt: new Date(),
      database: db.databaseName,
      counts,
      collections,
    };
    const json = mongoose.mongo.BSON.EJSON.stringify(payload, { relaxed: false });
    return { gz: zlib.gzipSync(Buffer.from(json, 'utf8')), counts };
  }

  /** Keeps only the newest `keepFiles` backup files on the server. */
  private prune(config: BackupConfig) {
    const files = fs
      .readdirSync(config.dir)
      .filter((f) => f.startsWith(FORMAT))
      .map((f) => ({ f, t: fs.statSync(path.join(config.dir, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t);
    files.slice(config.keepFiles).forEach(({ f }) => fs.rmSync(path.join(config.dir, f), { force: true }));
  }

  private async sendEmail(
    config: BackupConfig,
    subject: string,
    text: string,
    attachment?: { filename: string; content: Buffer }
  ) {
    if (config.emailProvider === 'resend') {
      const res = await fetch(RESEND_SEND_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.email.resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: config.email.from,
          to: [config.email.to],
          subject,
          text,
          attachments: attachment
            ? [{ filename: attachment.filename, content: attachment.content.toString('base64') }]
            : undefined,
        }),
      });
      if (!res.ok) {
        const body: any = await res.json().catch(() => ({}));
        throw new Error(`Resend: ${body?.message || body?.error || `HTTP ${res.status}`}`);
      }
      return;
    }

    const transport = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: { user: config.email.user, pass: config.email.pass },
    });
    await transport.sendMail({
      from: `Captains Portal Backups <${config.email.user}>`,
      to: config.email.to,
      subject,
      text,
      attachments: attachment ? [attachment] : [],
    });
  }

  /** Creates a backup and delivers it to every configured destination. */
  async run(trigger: BackupTrigger, triggeredBy?: string) {
    if (this.running) throw ApiError.conflict('A backup is already running. Try again in a minute.');
    this.running = true;
    const config = getBackupConfig();
    const record = await BackupRun.create({
      trigger,
      triggeredBy,
      status: 'running',
      startedAt: new Date(),
      encrypted: Boolean(config.encryptionKey),
    });

    try {
      const { gz, counts } = await this.dumpDatabase();
      const content = config.encryptionKey ? encryptBackup(gz, config.encryptionKey) : gz;
      const fileName = `${FORMAT}_${stamp(new Date(), config.timezone)}.json.gz${config.encryptionKey ? '.enc' : ''}`;

      fs.mkdirSync(config.dir, { recursive: true });
      fs.writeFileSync(path.join(config.dir, fileName), content);
      this.prune(config);

      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const summary = [
        `Backup ${fileName} (${formatBytes(content.length)}), ${total} records:`,
        ...Object.entries(counts).map(([n, c]) => `  ${n}: ${c}`),
        '',
        config.encryptionKey
          ? 'The file is encrypted. Decrypt it with: npm run backup:decrypt -- <file> (needs BACKUP_ENCRYPTION_KEY).'
          : 'WARNING: this backup is NOT encrypted. Set BACKUP_ENCRYPTION_KEY on the server.',
      ].join('\n');

      let email: Delivery = { status: 'skipped', detail: 'Email is not set up.' };
      if (config.emailConfigured) {
        try {
          const fits = content.length <= config.maxEmailAttachmentBytes;
          await this.sendEmail(
            config,
            `Captains Portal backup · ${stamp(new Date(), config.timezone).replace('_', ' ')}`,
            fits ? summary : `${summary}\n\nThe file is too large to attach; download it from Settings → Backups.`,
            fits ? { filename: fileName, content } : undefined
          );
          email = { status: 'sent', detail: fits ? `Sent to ${config.email.to}` : 'Sent without attachment (too large).' };
        } catch (err: any) {
          email = { status: 'failed', detail: err?.message || 'Email failed.' };
        }
      }

      let drive: Delivery = { status: 'skipped', detail: 'Google Drive is not set up.' };
      if (config.driveConfigured) {
        try {
          const fileId = await uploadToDrive(config.drive, fileName, content);
          drive = { status: 'sent', detail: 'Uploaded to Google Drive.', fileId };
        } catch (err: any) {
          drive = { status: 'failed', detail: err?.message || 'Upload failed.' };
        }
      }

      const failed = [email, drive].some((d) => d.status === 'failed');
      Object.assign(record, {
        status: failed ? 'partial' : 'success',
        finishedAt: new Date(),
        fileName,
        sizeBytes: content.length,
        counts,
        email,
        drive,
      });
      await record.save();
      return record.toObject();
    } catch (err: any) {
      Object.assign(record, { status: 'failed', finishedAt: new Date(), error: err?.message || 'Backup failed.' });
      await record.save();
      // An unattended weekly backup that fails silently is useless: say so by email if possible.
      if (trigger === 'scheduled' && config.emailConfigured) {
        await this.sendEmail(config, 'Captains Portal backup FAILED', `The weekly backup failed: ${record.error}`).catch(
          () => undefined
        );
      }
      throw err instanceof ApiError ? err : ApiError.internal(`Backup failed: ${record.error}`);
    } finally {
      this.running = false;
    }
  }

  /** Recent runs plus which destinations are set up (never the secrets themselves). */
  async overview() {
    const config = getBackupConfig();
    const runs = await BackupRun.find().sort({ startedAt: -1 }).limit(HISTORY_LIMIT).lean();
    return {
      settings: {
        schedule: config.schedule,
        timezone: config.timezone,
        scheduleEnabled: config.scheduleEnabled,
        encrypted: Boolean(config.encryptionKey),
        email: { configured: config.emailConfigured, to: config.emailConfigured ? config.email.to : null },
        drive: { configured: config.driveConfigured },
        keepFiles: config.keepFiles,
      },
      runs: runs.map((r: any) => ({
        ...r,
        _id: String(r._id),
        fileAvailable: Boolean(r.fileName && fs.existsSync(path.join(config.dir, r.fileName))),
      })),
    };
  }

  /** Absolute path of a run's file, only if it is still on the server. */
  async filePath(runId: string) {
    if (!mongoose.isValidObjectId(runId)) throw ApiError.notFound('Backup not found.');
    const run = await BackupRun.findById(runId).lean();
    const config = getBackupConfig();
    if (!run?.fileName) throw ApiError.notFound('Backup not found.');
    const full = path.join(config.dir, path.basename(run.fileName));
    if (!fs.existsSync(full)) throw ApiError.notFound('This backup file is no longer on the server.');
    return { full, fileName: run.fileName };
  }
}

export const backupService = new BackupService();
