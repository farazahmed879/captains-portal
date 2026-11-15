import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { getJwtSecret } from '../config/jwt';
import { UserRole } from '../enums';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    tenantId: string;
    email: string;
    role: string;
    name: string;
    phone?: string;
    playerId?: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    return;
  }

  try {
    // Re-read the user so role changes and deactivations take effect immediately,
    // rather than only when the (30-day) token expires.
    if (!decoded?.id || !mongoose.isValidObjectId(decoded.id)) {
      res.status(401).json({ success: false, message: 'Invalid or expired token.' });
      return;
    }
    const user = await User.findById(decoded.id).select('tenantId email role name phone playerId isActive');
    if (!user || !user.isActive) {
      res.status(401).json({ success: false, message: 'Account not found or suspended.' });
      return;
    }

    req.user = {
      id: user._id.toString(),
      tenantId: user.tenantId.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
      phone: user.phone || undefined,
      playerId: user.playerId ? user.playerId.toString() : undefined,
    };

    // Player accounts see only their own ledger. Deny by default: anything not on this short
    // list (including every endpoint added later) is refused.
    if (user.role === UserRole.PLAYER && !isAllowedForPlayer(req.method, req.originalUrl, req.user.playerId)) {
      res.status(403).json({ success: false, message: 'Players can only view their own ledger.' });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * The only requests a player account may make: read/update its own sign-in profile, change its
 * password, and read its own player record (which carries the full fee ledger). Matched exactly
 * against the raw URL, so case, encoding or extra path segments never slip through.
 */
const isAllowedForPlayer = (method: string, originalUrl: string, playerId?: string): boolean => {
  const path = originalUrl.split('?')[0];
  if (method === 'GET' && path === '/api/auth/me') return true;
  if (method === 'PUT' && (path === '/api/auth/me' || path === '/api/auth/password')) return true;
  // Own notifications (the service only ever reads/writes the caller's own)
  if (method === 'GET' && (path === '/api/notifications' || path === '/api/notifications/push/key')) return true;
  if (
    method === 'POST' &&
    ['/api/notifications/read', '/api/notifications/push/subscribe', '/api/notifications/push/unsubscribe'].includes(path)
  ) {
    return true;
  }
  if (method === 'GET' && playerId && (path === `/api/players/${playerId}` || path === `/api/players/${playerId}/profile`)) {
    return true;
  }
  return false;
};

const ADMIN_ROLES: string[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN];
const WRITE_ROLES: string[] = [...ADMIN_ROLES, UserRole.CAPTAIN, UserRole.TREASURER];

export const requireSuperAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || !ADMIN_ROLES.includes(req.user.role)) {
    res.status(403).json({ success: false, message: 'Admin authorization required.' });
    return;
  }
  next();
};

/**
 * Lets every authenticated role read (GET/HEAD/OPTIONS) but limits
 * create/update/delete to captains, treasurers and admins. Viewers are read-only.
 */
export const requireWriteAccess = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  if (!req.user || !WRITE_ROLES.includes(req.user.role)) {
    res.status(403).json({ success: false, message: 'You have read-only access.' });
    return;
  }
  next();
};

/** Captains, treasurers and admins only, for every method (e.g. managing player sign-ins). */
export const requireStaff = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.user || !WRITE_ROLES.includes(req.user.role)) {
    res.status(403).json({ success: false, message: 'Only captains, treasurers and admins can do this.' });
    return;
  }
  next();
};

/** Super admin only (stricter than requireSuperAdmin, which also lets admins in). */
export const requireOwner = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== UserRole.SUPER_ADMIN) {
    res.status(403).json({ success: false, message: 'Only the super admin can do this.' });
    return;
  }
  next();
};
