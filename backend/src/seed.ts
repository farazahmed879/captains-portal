import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from './config/db';
import { Tenant } from './models/Tenant';
import { User } from './models/User';
import { Team } from './models/Team';
import { Player } from './models/Player';
import { Tournament } from './models/Tournament';
import { Match } from './models/Match';
import { MatchPayment } from './models/MatchPayment';
import { Expense } from './models/Expense';
import { Sponsor } from './models/Sponsor';
import { PlayerReturn } from './models/PlayerReturn';
import { Notification } from './models/Notification';
import { PushSubscription } from './models/PushSubscription';

/**
 * Starting accounts for a new (empty) database: one club, its super admin and a test captain.
 * No teams, players, tournaments or money: those are entered in the app.
 *
 *   npm run seed             only runs on an empty database (no users yet)
 *   npm run seed -- --reset  ERASES every club, user and record first, then seeds
 *
 * Both passwords are common ones, so the app asks these accounts to change them after signing in.
 */
const ACCOUNTS = {
  superAdmin: {
    name: 'Super Admin',
    email: 'admin@captainsportal.com',
    password: 'admin123',
    role: 'super_admin',
  },
  testCaptain: {
    name: 'Test Captain',
    email: 'test@example.com',
    password: 'password123',
    role: 'captain',
  },
} as const;

/** Every collection the seed may erase with --reset (app data only; backup files are not touched). */
const RESET_MODELS = [
  Tenant,
  User,
  Team,
  Player,
  Tournament,
  Match,
  MatchPayment,
  Expense,
  Sponsor,
  PlayerReturn,
  Notification,
  PushSubscription,
] as const;

const seed = async () => {
  const reset = process.argv.includes('--reset');
  try {
    await connectDB();

    const existingUsers = await User.countDocuments();
    if (existingUsers > 0 && !reset) {
      console.error(
        `❌ This database already has ${existingUsers} user(s); nothing was changed.\n` +
          '   The seed is for a new database. To erase everything and start over, run: npm run seed -- --reset'
      );
      process.exit(1);
    }

    if (reset) {
      console.log(`⚠️  --reset: erasing all data in "${mongoose.connection.name}"...`);
      for (const model of RESET_MODELS) {
        await (model as mongoose.Model<any>).deleteMany({});
      }
    }

    const tenant = await Tenant.create({ name: 'Gulzar Cricket Club', slug: 'gulzar-cc', isActive: true });

    for (const account of Object.values(ACCOUNTS)) {
      await User.create({ tenantId: tenant._id, ...account });
    }

    console.log('✅ Seed complete: no teams or data, just these accounts:');
    for (const a of Object.values(ACCOUNTS)) console.log(`   ${a.role.padEnd(12)} ${a.email} / ${a.password}`);
    console.log('   Change both passwords after the first sign-in.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seed();
