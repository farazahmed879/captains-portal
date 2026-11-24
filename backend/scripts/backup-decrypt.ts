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
import { readBackup } from '../src/utils/backupFormat';

const [input, output] = process.argv.slice(2);
if (!input) {
  console.error('Usage: npm run backup:decrypt -- <backup-file> [output.json]');
  process.exit(1);
}

try {
  const { payload, json } = readBackup(fs.readFileSync(input), process.env.BACKUP_ENCRYPTION_KEY);
  const out = output || input.replace(/\.json\.gz(\.enc)?$/, '') + '.json';
  fs.writeFileSync(out, json);
  console.log(`Wrote ${out}`);
  console.log(`Database "${payload.database}" (backup format v${payload.version})`);
  for (const [name, count] of Object.entries(payload.counts)) console.log(`  ${name}: ${count}`);
} catch (err: any) {
  console.error(err?.message || err);
  process.exit(1);
}
