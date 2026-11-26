import { AUTH_CONSTANTS } from '../constants';
import { ApiError } from './apiError';

/**
 * Passwords anyone could guess: this app's own sample/default passwords (seed data, old defaults)
 * and the most common ones. Compared case-insensitively.
 */
const COMMON_PASSWORDS = new Set([
  // used by this app's seed data and earlier defaults
  'password123',
  'admin123',
  // very common
  'password',
  'password1',
  'passw0rd',
  'admin',
  'admin@123',
  'test123',
  'welcome',
  'welcome123',
  'letmein',
  'iloveyou',
  'qwerty',
  'qwerty123',
  'abc123',
  'abc12345',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  '123123',
  '654321',
  '112233',
  '111111',
  '000000',
  '121212',
  'cricket',
  'cricket123',
  'pakistan',
  'pakistan123',
  'captain',
  'captain123',
]);

export const isCommonPassword = (password: string) => COMMON_PASSWORDS.has(password.trim().toLowerCase());

/** For any new password (sign-up, change, set by an admin or captain): long enough and not a guessable one. */
export function assertAcceptablePassword(password: string | undefined, label = 'Password'): asserts password is string {
  if (!password || password.length < AUTH_CONSTANTS.PASSWORD_MIN_LENGTH) {
    throw ApiError.badRequest(`${label} must be at least ${AUTH_CONSTANTS.PASSWORD_MIN_LENGTH} characters.`);
  }
  if (isCommonPassword(password)) {
    throw ApiError.badRequest(`${label} is too common and easy to guess. Choose a different one.`);
  }
}
