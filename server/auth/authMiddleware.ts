import { Request, Response, NextFunction } from 'express';
import { AuthService, TokenPayload } from './authService.ts';
import { dbService } from '../db/database.ts';
import { UserRole, normalizeRole } from '../db/types.ts';

export const SESSION_COOKIE_NAME = 'school_43_session';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
  authSource?: 'bearer' | 'cookie';
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  });
  return result;
}

export function extractToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' | null } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1]?.trim();
    if (token && token !== 'null' && token !== 'undefined') return { token, source: 'bearer' };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], source: 'cookie' };
  }
  return { token: null, source: null };
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with']) return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const parsed = new URL(origin);
      return parsed.host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function hydrateLiveUser(payload: TokenPayload): TokenPayload | { error: string; status: number } {
  const liveUser = dbService.findUserById(payload.userId);
  if (!liveUser) {
    return { error: 'Foydalanuvchi hisobi topilmadi.', status: 401 };
  }
  if (liveUser.status === 'suspended') {
    return { error: 'Hisobingiz vaqtincha bloklangan.', status: 403 };
  }
  return {
    userId: liveUser.id,
    username: liveUser.username,
    role: normalizeRole(liveUser.role),
    fullName: liveUser.fullName,
    className: liveUser.className,
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const { token, source } = extractToken(req);
  if (!token || !source) {
    return res.status(401).json({ error: 'Avtorizatsiya talab etiladi. Tizimga kiring.' });
  }

  if (source === 'cookie' && !verifyCsrfForCookieMutation(req)) {
    return res.status(403).json({ error: 'CSRF tekshiruvi muvaffaqiyatsiz tugadi.' });
  }

  try {
    const payload = AuthService.verifyToken(token);
    const live = hydrateLiveUser(payload);
    if ('error' in live) {
      return res.status(live.status).json({ error: live.error });
    }
    req.user = live;
    req.authSource = source;
    next();
  } catch (err: any) {
    return res.status(401).json({ error: err.message || 'Avtorizatsiya xatosi.' });
  }
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const { token, source } = extractToken(req);
  if (token && source) {
    try {
      const payload = AuthService.verifyToken(token);
      const live = hydrateLiveUser(payload);
      if (!('error' in live)) {
        req.user = live;
        req.authSource = source;
      }
    } catch {
      // Ignore expired/invalid optional token
    }
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    requireAuth(req, res, () => {
      const role = req.user?.role;
      if (!role || !allowedRoles.includes(role)) {
        return res.status(403).json({
          error: 'Ushbu bo‘lim yoki amal uchun sizda yetarli vakolat mavjud emas (403 Forbidden).',
        });
      }
      next();
    });
  };
}

export function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireRole('super_admin')(req, res, next);
}

// Allows both admin and super_admin (keeps existing Admin panel accessible to Super Admin too)
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireRole('super_admin', 'admin')(req, res, next);
}

export function requireTeacherOrAbove(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return requireRole('super_admin', 'admin', 'teacher')(req, res, next);
}
