import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthService } from '../auth/authService.ts';
import { requireAuth, AuthenticatedRequest, SESSION_COOKIE_NAME, extractToken } from '../auth/authMiddleware.ts';
import { dbService } from '../db/database.ts';
import { createRateLimiter } from '../utils/rateLimiter.ts';
import { sanitizeText } from '../utils/validators.ts';
import { normalizeRole } from '../db/types.ts';

const router = Router();

const authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'auth',
  message: 'Juda ko‘p kirish urinishlari. 1 daqiqadan so‘ng qayta urinib ko‘ring.',
});

function setSessionCookie(req: Request, res: Response, token: string, rememberMe: boolean) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  const maxAgeMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
    'HttpOnly',
  ];

  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'Max-Age=0', 'HttpOnly'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

// GET /api/auth/bootstrap-status
router.get('/bootstrap-status', (_req: Request, res: Response) => {
  const bootstrapped = dbService.isBootstrapped();
  res.json({
    bootstrapped,
    secretRequired: Boolean(process.env.SUPER_ADMIN_BOOTSTRAP_SECRET?.trim()),
  });
});

// POST /api/auth/bootstrap-super-admin (One-time secure bootstrap; locked once completed)
router.post('/bootstrap-super-admin', authLimiter, async (req: Request, res: Response) => {
  try {
    const { username, password, fullName, bootstrapSecret } = req.body || {};
    if (!username || !password || !fullName) {
      return res.status(400).json({ error: 'Login, ism-familiya va parol kiritilishi shart.' });
    }

    const result = await AuthService.bootstrapSuperAdmin({
      username: String(username),
      password: String(password),
      fullName: String(fullName),
      bootstrapSecret: bootstrapSecret ? String(bootstrapSecret) : undefined,
    });

    setSessionCookie(req, res, result.token, true);
    res.status(201).json(result);
  } catch (err: any) {
    const status = typeof err?.status === 'number' ? err.status : 400;
    res.status(status).json({ error: err.message || 'Bootstrap jarayonida xatolik.' });
  }
});

router.post('/login', authLimiter, async (req: Request, res: Response) => {
  try {
    const { username, password, role, rememberMe } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: 'Foydalanuvchi nomi va parol kiritilishi shart.' });
    }

    const remember = rememberMe !== false;
    const result = await AuthService.login(String(username), String(password), role, remember);
    setSessionCookie(req, res, result.token, remember);

    if (result.user.role === 'super_admin' || result.user.role === 'admin' || result.user.role === 'teacher') {
      dbService.logActivity(result.user.username, 'LOGIN', `${result.user.role} tizimga kirdi`);
      dbService.logAudit({
        actorId: result.user.id,
        actorUsername: result.user.username,
        actorRole: result.user.role,
        action: 'AUTH_LOGIN',
        entityType: 'session',
        entityId: result.user.id,
        details: `Tizimga muvaffaqiyatli kirildi (${result.user.role})`,
      });
    }

    res.json(result);
  } catch (err: any) {
    res.status(401).json({ error: err.message || 'Kirish muvaffaqiyatsiz bo\'ldi.' });
  }
});

router.post('/register', authLimiter, async (req: Request, res: Response) => {
  try {
    const { username, password, fullName, className, email } = req.body || {};
    if (!username || !password || !fullName) {
      return res.status(400).json({ error: 'Login, ism-familiya va parol kiritilishi shart.' });
    }

    const result = await AuthService.registerStudent({
      username: String(username),
      password: String(password),
      fullName: String(fullName),
      className: className ? String(className) : undefined,
      email: email ? String(email) : undefined,
    });

    setSessionCookie(req, res, result.token, true);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Ro‘yxatdan o‘tishda xatolik.' });
  }
});

router.post('/logout', (req: Request, res: Response) => {
  clearSessionCookie(req, res);
  res.json({ success: true });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = dbService.findUserById(req.user!.userId);
    if (!user) {
      clearSessionCookie(req, res);
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    }

    const { passwordHash: _, ...safeUser } = user;
    const role = normalizeRole(safeUser.role);
    const { token } = extractToken(req);
    const assignedClasses =
      role === 'teacher' ? dbService.getAssignedClassNamesForTeacher(user.id) : undefined;

    res.json({
      user: { ...safeUser, role, status: safeUser.status || 'active' },
      token,
      assignedClasses,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Server xatosi.' });
  }
});

router.put('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fullName, className, email, bio, phone, subject, preferences } = req.body || {};
    const updates: any = {};

    if (fullName !== undefined) {
      const cleanName = sanitizeText(fullName, 80);
      if (cleanName.length < 3) {
        return res.status(400).json({ error: 'Ism-familiya kamida 3 belgidan iborat bo‘lishi kerak.' });
      }
      updates.fullName = cleanName;
    }
    if (className !== undefined && req.user!.role === 'student') {
      updates.className = sanitizeText(className, 10).toUpperCase();
    }
    if (email !== undefined) {
      updates.email = sanitizeText(email, 120);
    }
    if (bio !== undefined) {
      updates.bio = sanitizeText(bio, 300);
    }
    if (phone !== undefined) {
      updates.phone = sanitizeText(phone, 40);
    }
    if (subject !== undefined && (req.user!.role === 'teacher' || req.user!.role === 'admin' || req.user!.role === 'super_admin')) {
      updates.subject = sanitizeText(subject, 80);
    }
    if (preferences && typeof preferences === 'object') {
      updates.preferences = {
        compactSidebar: Boolean(preferences.compactSidebar),
        notificationsEnabled: preferences.notificationsEnabled !== false,
      };
    }

    const updated = dbService.updateUserProfile(req.user!.userId, updates);
    if (!updated) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    }
    res.json({ user: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Profilni yangilashda xatolik.' });
  }
});

router.post('/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Joriy va yangi parol kiritilishi shart.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Yangi parol kamida 6 belgidan iborat bo‘lishi kerak.' });
    }

    const user = dbService.findUserById(req.user!.userId);
    if (!user) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    }

    const valid = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Joriy parol noto‘g‘ri.' });
    }

    const newHash = await bcrypt.hash(String(newPassword), 10);
    dbService.updateUserPassword(user.id, newHash);
    dbService.logAudit({
      actorId: user.id,
      actorUsername: user.username,
      actorRole: normalizeRole(user.role),
      action: 'PASSWORD_CHANGE',
      entityType: 'user',
      entityId: user.id,
      details: 'Foydalanuvchi paroli yangilandi',
    });
    res.json({ success: true, message: 'Parol muvaffaqiyatli yangilandi.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Parolni o‘zgartirishda xatolik.' });
  }
});

export default router;
