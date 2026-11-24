/**
 * Restores an app backup (the file from Google Drive, the backup e-mail, or the server) into MongoDB.
 *
 *   On your computer:  npm run backup:restore -- <backup-file> [--uri <mongodb-uri>] [--yes]
 *   On the server:     bash deploy/app-restore.sh <backup-file>
 *
 * The database is MONGODB_URI (or --uri); encrypted files need BACKUP_ENCRYPTION_KEY.
 * Every collection in the backup gets exactly the backup's documents (indexes are kept);
 * collections the backup doesn't contain (backup history, phone subscriptions) are left alone.
 * Before changing anything it saves a safety backup of the current data next to the input file.
 */
import dotenv from 'dotenv';
dotenv.config();
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import mongoose from 'mongoose';
import { encryptBackup } from '../utils/backupCrypto';
import { dumpDatabase, readBackup } from '../utils/backupFormat';

/** Documents per insert: keeps each request well under MongoDB's 48 MB message limit. */
const BATCH_SIZE = 500;

const usage = () => {
  console.error('Usage: npm run backup:restore -- <backup-file> [--uri <mongodb-uri>] [--yes]');
  process.exit(1);
};

const parseArgs = (argv: string[]) => {
  let file: string | undefined;
  let uri: string | undefined;
  let yes = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--yes') yes = true;
    else if (argv[i] === '--uri') uri = argv[++i];
    else if (!file) file = argv[i];
    else usage();
  }
  if (!file) usage();
  return { file: file!, uri, yes };
};

const ask = (question: string) =>
  new Promise<string>((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

const stampNow = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

async function main() {
  const { file, uri: uriArg, yes } = parseArgs(process.argv.slice(2));
  const uri = uriArg || process.env.MONGODB_URI;
  if (!uri) throw new Error('No database: set MONGODB_URI or pass --uri.');
  const key = process.env.BACKUP_ENCRYPTION_KEY || undefined;

  const { payload } = readBackup(fs.readFileSync(file), key);
  const names = Object.keys(payload.collections).sort();
  const total = names.reduce((n, c) => n + payload.collections[c].length, 0);

  await mongoose.connect(uri);
  const db = mongoose.connection.db!;
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));

  console.log(`Backup:  ${path.basename(file)}`);
  console.log(`         made ${new Date(payload.createdAt).toLocaleString()} from database "${payload.database}"`);
  console.log(`Target:  database "${db.databaseName}" on ${mongoose.connection.host}`);
  console.log('');
  console.log('Collection'.padEnd(24) + 'now'.padStart(8) + '  →  backup');
  for (const name of names) {
    const now = existing.has(name) ? await db.collection(name).countDocuments() : 0;
    console.log(name.padEnd(24) + String(now).padStart(8) + '  →  ' + payload.collections[name].length);
  }
  console.log('');

  if (!yes) {
    const answer = await ask(`Replace these ${names.length} collections with the backup (${total} documents)? Type yes: `);
    if (answer !== 'yes') {
      console.log('Cancelled. Nothing was changed.');
      return;
    }
  }

  // Safety copy of the current data, so a wrong restore can be undone.
  const { gz } = await dumpDatabase(db);
  const safety = path.join(
    path.dirname(path.resolve(file)),
    `before-restore_${stampNow()}.json.gz${key ? '.enc' : ''}`
  );
  fs.writeFileSync(safety, key ? encryptBackup(gz, key) : gz);
  console.log(`Saved the current data first: ${safety}`);

  for (const name of names) {
    const docs = payload.collections[name];
    const coll = db.collection(name);
    await coll.deleteMany({});
    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
      await coll.insertMany(docs.slice(i, i + BATCH_SIZE), { ordered: true });
    }
    const count = await coll.countDocuments();
    if (count !== docs.length) throw new Error(`${name}: expected ${docs.length} documents, found ${count}.`);
    console.log(`  restored ${name}: ${count}`);
  }
  console.log(`Done: ${total} documents restored. Restart the API so it starts fresh.`);
}

main()
  .catch((err) => {
    console.error(`Restore failed: ${err?.message || err}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
