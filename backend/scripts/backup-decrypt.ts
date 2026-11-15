/**
 * Turns a backup file back into readable JSON (EJSON, so ObjectIds and dates stay exact).
 *
 *   npm run backup:decrypt -- <backup-file> [output.json]
 *
 * Encrypted files (.enc) need BACKUP_ENCRYPTION_KEY, read from backend/.env or the environment.
 */
import dotenv from 'dotenv';
dotenv.config();
import fs from 'fs';
import zlib from 'zlib';
import mongoose from 'mongoose';
import { decryptBackup, isEncryptedBackup } from '../src/utils/backupCrypto';

const [input, output] = process.argv.slice(2);
if (!input) {
  console.error('Usage: npm run backup:decrypt -- <backup-file> [output.json]');
  process.exit(1);
}

try {
  let data = fs.readFileSync(input);
  if (isEncryptedBackup(data)) {
    const key = process.env.BACKUP_ENCRYPTION_KEY;
    if (!key) throw new Error('This backup is encrypted: set BACKUP_ENCRYPTION_KEY.');
    data = decryptBackup(data, key);
  }
  const json = zlib.gunzipSync(data).toString('utf8');
  // Canonical EJSON (numbers, ids and dates are typed objects): parse it with the EJSON reader.
  const parsed: any = mongoose.mongo.BSON.EJSON.parse(json);
  if (parsed.format !== 'captains-portal-backup') throw new Error('Not a Captains Portal backup.');

  const out = output || input.replace(/\.json\.gz(\.enc)?$/, '') + '.json';
  fs.writeFileSync(out, json);
  console.log(`Wrote ${out}`);
  console.log(`Database "${parsed.database}" (backup format v${parsed.version})`);
  for (const [name, count] of Object.entries(parsed.counts)) console.log(`  ${name}: ${count}`);
} catch (err: any) {
  console.error(err?.message || err);
  process.exit(1);
}
