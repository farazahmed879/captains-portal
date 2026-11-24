import zlib from 'zlib';
import mongoose from 'mongoose';
import { decryptBackup, isEncryptedBackup } from './backupCrypto';

/**
 * The app's backup file: every collection as canonical EJSON (ObjectIds, dates and binary data stay
 * exact), gzipped, and usually encrypted (see backupCrypto). Shared by the backup service, the
 * decrypt script and the restore script so they always agree on the format.
 */
export const BACKUP_FORMAT = 'captains-portal-backup';
export const BACKUP_FORMAT_VERSION = 1;

/**
 * Not backed up, and left alone by a restore: the backup history itself, and phone push
 * subscriptions (secret per-device keys that are useless on another server).
 */
export const BACKUP_SKIP_COLLECTIONS = new Set(['backupruns', 'pushsubscriptions']);

export interface BackupPayload {
  format: string;
  version: number;
  createdAt: Date;
  database: string;
  counts: Record<string, number>;
  collections: Record<string, Record<string, unknown>[]>;
}

type Db = NonNullable<typeof mongoose.connection.db>;

/** Every backed-up collection of `db`, as a gzipped EJSON file body. */
export async function dumpDatabase(db: Db) {
  const names = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((n) => !n.startsWith('system.') && !BACKUP_SKIP_COLLECTIONS.has(n))
    .sort();

  const collections: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const name of names) {
    const docs = await db.collection(name).find({}).toArray();
    collections[name] = docs;
    counts[name] = docs.length;
  }
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_FORMAT_VERSION,
    createdAt: new Date(),
    database: db.databaseName,
    counts,
    collections,
  };
  const json = mongoose.mongo.BSON.EJSON.stringify(payload, { relaxed: false });
  return { gz: zlib.gzipSync(Buffer.from(json, 'utf8')), counts };
}

/** Decrypts (when needed), unzips and parses a backup file. Throws a readable error otherwise. */
export function readBackup(data: Buffer, encryptionKey?: string): { payload: BackupPayload; json: string } {
  let plain = data;
  if (isEncryptedBackup(plain)) {
    if (!encryptionKey) throw new Error('This backup is encrypted: set BACKUP_ENCRYPTION_KEY.');
    plain = decryptBackup(plain, encryptionKey);
  }
  let json: string;
  try {
    json = zlib.gunzipSync(plain).toString('utf8');
  } catch {
    throw new Error('Not a Captains Portal backup (could not unzip it).');
  }
  // Canonical EJSON (numbers, ids and dates are typed objects): parse it with the EJSON reader.
  const payload = mongoose.mongo.BSON.EJSON.parse(json) as BackupPayload;
  if (payload?.format !== BACKUP_FORMAT) throw new Error('Not a Captains Portal backup.');
  if (payload.version > BACKUP_FORMAT_VERSION) {
    throw new Error(`This backup was made by a newer version of the app (format v${payload.version}).`);
  }
  return { payload, json };
}
