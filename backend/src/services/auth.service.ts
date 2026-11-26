import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository, playerRepository } from '../repositories';
import { ApiError } from '../utils/apiError';
import { AUTH_CONSTANTS, MESSAGES, SYSTEM_DEFAULTS } from '../constants';
import { UserRole } from '../enums';
import { getJwtSecret } from '../config/jwt';
import { User as UserModel } from '../models/User';
import { assertAcceptablePassword, isCommonPassword } from '../utils/passwordPolicy';

/** Why the app asks the user to change their password, if it does. */
export type PasswordNotice = 'default' | 'set_by_staff' | null;

/**
 * The password flags live only in the Mongoose model (not the Prisma schema), so read them there.
 * 'default' (a guessable password) wins over 'set_by_staff' (someone else chose it).
 */
const passwordStatus = async (userId: string) => {
  const doc: any = await UserModel.findById(userId).select('mustChangePassword passwordIsDefault').lean();
  const passwordNotice: PasswordNotice = doc?.passwordIsDefault ? 'default' : doc?.mustChangePassword ? 'set_by_staff' : null;
  return { passwordNotice, mustChangePassword: passwordNotice !== null };
};

export class AuthService {
  private generateToken(user: { id: string; tenantId: string; email: string; role: string; name: string }): string {
    const secret = getJwtSecret();
    return jwt.sign(
      {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      secret,
      { expiresIn: AUTH_CONSTANTS.TOKEN_EXPIRES_IN }
    );
  }

  async login(rawIdentifier: string, password?: string) {
    if (!rawIdentifier || !rawIdentifier.trim()) {
      throw ApiError.badRequest(MESSAGES.LOGIN_REQUIRED_IDENTIFIER);
    }
    if (!password) {
      throw ApiError.badRequest('Password is required.');
    }

    const trimmed = rawIdentifier.trim();
    // Accounts are never created at sign-in. Players get a login only when a captain enables it
    // (see playerLogin.service), so knowing someone's phone number is not enough to get in.
    const user = await userRepository.findByIdentifier(trimmed);

    if (!user) {
      throw ApiError.unauthorized(MESSAGES.LOGIN_INVALID_CREDENTIALS);
    }

    if (!user.isActive) {
      throw ApiError.forbidden(MESSAGES.ACCOUNT_SUSPENDED);
    }

    // Verify Password (always required)
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized(MESSAGES.LOGIN_INCORRECT_PASSWORD);
    }

    // Signed in with a guessable password (e.g. the seed's "password123"): ask them to change it.
    // Only the plain password at sign-in can tell us this, so remember it on the account.
    if (isCommonPassword(password)) {
      await UserModel.updateOne({ _id: user.id }, { $set: { passwordIsDefault: true } });
    }

    const token = this.generateToken(user);

    // Enrich with linked Player profile (player accounts are always linked explicitly)
    let playerProfile = null;
    if (user.playerId) {
      playerProfile = await playerRepository.findById(user.playerId);
    } else if (user.role !== UserRole.PLAYER) {
      playerProfile = await playerRepository.findByMatchingCriteria(user.tenantId, {
        phone: user.phone || undefined,
        name: user.name,
      });
      if (playerProfile) {
        await userRepository.update(user.id, { playerId: playerProfile.id });
      }
    }

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || playerProfile?.phone,
        role: user.role,
        tenantId: user.tenantId,
        playerId: user.playerId || playerProfile?.id,
        dashboardSettings: user.dashboardSettings,
        ...(await passwordStatus(user.id)),
        player: playerProfile
          ? {
              id: playerProfile.id,
              name: playerProfile.name,
              jerseyNumber: playerProfile.jerseyNumber,
              role: playerProfile.role,
              battingStyle: playerProfile.battingStyle,
              bowlingStyle: playerProfile.bowlingStyle,
            }
          : undefined,
      },
    };
  }

  async getMe(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound(MESSAGES.USER_NOT_FOUND);
    }

    let playerProfile = null;
    if (user.playerId) {
      playerProfile = await playerRepository.findById(user.playerId);
    } else if (user.role !== UserRole.PLAYER) {
      playerProfile = await playerRepository.findByMatchingCriteria(user.tenantId, {
        phone: user.phone || undefined,
        name: user.name,
      });
      if (playerProfile) {
        await userRepository.update(user.id, { playerId: playerProfile.id });
      }
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || playerProfile?.phone,
      role: user.role,
      tenantId: user.tenantId,
      playerId: user.playerId || playerProfile?.id,
      dashboardSettings: user.dashboardSettings,
      ...(await passwordStatus(user.id)),
      player: playerProfile
        ? {
            id: playerProfile.id,
            name: playerProfile.name,
            jerseyNumber: playerProfile.jerseyNumber,
            role: playerProfile.role,
            battingStyle: playerProfile.battingStyle,
            bowlingStyle: playerProfile.bowlingStyle,
            teamIds: playerProfile.teamIds,
          }
        : undefined,
    };
  }

  async register(data: {
    name: string;
    phone?: string;
    email?: string;
    password: string;
    teamName?: string;
    role?: string;
  }) {
    if (!data.name || (!data.phone && !data.email) || !data.password) {
      throw ApiError.badRequest('Name, password, and phone number or email are required.');
    }

    const cleanPhoneDigits = (data.phone || '').replace(/[\s\-()+]/g, '');
    const userEmail = (
      data.email || (cleanPhoneDigits ? `captain_${cleanPhoneDigits}@captainsportal.local` : '')
    )
      .toLowerCase()
      .trim();

    const existing = await userRepository.findByIdentifier(data.phone || userEmail);
    if (existing) {
      throw ApiError.badRequest('An account with this phone or email already exists. Please sign in.');
    }

    // Find default active tenant or create one
    const { prisma } = await import('../config/prisma');
    let tenant = await prisma.tenant.findFirst({ where: { isActive: true } });
    if (!tenant) {
      tenant = await prisma.tenant.create({
        data: {
          name: data.teamName || SYSTEM_DEFAULTS.CLUB_NAME,
          slug: (data.teamName || SYSTEM_DEFAULTS.CLUB_NAME).toLowerCase().replace(/\s+/g, '-'),
          isActive: true,
        },
      });
    }

    assertAcceptablePassword(data.password);
    const hashedPassword = await bcrypt.hash(data.password, AUTH_CONSTANTS.SALT_ROUNDS);

    const newUser = await userRepository.create({
      tenantId: tenant.id,
      name: data.name.trim(),
      email: userEmail,
      phone: data.phone ? data.phone.trim() : undefined,
      password: hashedPassword,
      // Self-registration always creates a captain; roles are granted by admins only.
      role: UserRole.CAPTAIN,
      isActive: true,
    });

    const token = this.generateToken(newUser);

    return {
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        tenantId: newUser.tenantId,
      },
    };
  }

  /** Lets a signed-in user edit their own name, email and phone. Role and team are not editable here. */
  async updateMe(userId: string, data: { name?: string; email?: string; phone?: string }) {
    const user = await userRepository.findById(userId);
    if (!user) throw ApiError.notFound(MESSAGES.USER_NOT_FOUND);

    const name = (data.name ?? user.name).trim();
    let email = (data.email ?? user.email).trim().toLowerCase();
    // Player accounts sign in by phone and start with a placeholder email; leaving it blank keeps that.
    if (!email && user.role === UserRole.PLAYER) email = user.email.toLowerCase();
    const phone = (data.phone ?? user.phone ?? '').trim();

    if (!name) throw ApiError.badRequest('Name is required.');
    if (user.role === UserRole.PLAYER && phone !== (user.phone || '')) {
      throw ApiError.badRequest('Your sign-in phone is managed by your captain. Ask them to update it.');
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw ApiError.badRequest('Please enter a valid email address.');
    }

    // Login matches email/phone across all accounts, so they must stay unique everywhere.
    if (email !== user.email.toLowerCase()) {
      const taken = await userRepository.findByIdentifier(email);
      if (taken && taken.id !== userId) throw ApiError.conflict(MESSAGES.EMAIL_ALREADY_EXISTS);
    }
    if (phone && phone !== (user.phone || '')) {
      const taken = await userRepository.findByIdentifier(phone);
      if (taken && taken.id !== userId) throw ApiError.conflict(MESSAGES.PHONE_ALREADY_EXISTS);
    }

    await userRepository.update(userId, { name, email, phone: phone || null });
    return this.getMe(userId);
  }

  /** Changes the signed-in user's password after confirming the current one. */
  async changePassword(userId: string, currentPassword?: string, newPassword?: string) {
    if (!currentPassword || !newPassword) {
      throw ApiError.badRequest('Current and new password are required.');
    }
    assertAcceptablePassword(newPassword, 'New password');
    if (newPassword === currentPassword) throw ApiError.badRequest('Choose a password different from the current one.');
    const user = await userRepository.findById(userId);
    if (!user) throw ApiError.notFound(MESSAGES.USER_NOT_FOUND);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    // 400, not 401: the client treats 401 as an expired session and signs the user out.
    if (!isMatch) throw ApiError.badRequest('Current password is incorrect.');

    const password = await bcrypt.hash(newPassword, AUTH_CONSTANTS.SALT_ROUNDS);
    await userRepository.update(userId, { password });
    await UserModel.updateOne({ _id: userId }, { $set: { mustChangePassword: false, passwordIsDefault: false } });
    return { message: 'Password updated.' };
  }

  async updateDashboardSettings(userId: string, settings: any) {
    return userRepository.updateDashboardSettings(userId, settings);
  }

  async verifyPassword(userId: string, password?: string) {
    if (!password || !password.trim()) {
      throw ApiError.badRequest('Password is required to confirm deletion.');
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound(MESSAGES.USER_NOT_FOUND);
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      throw ApiError.unauthorized(MESSAGES.LOGIN_INCORRECT_PASSWORD);
    }

    return { verified: true };
  }
}

export const authService = new AuthService();
