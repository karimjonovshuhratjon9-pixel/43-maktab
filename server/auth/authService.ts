import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { dbService } from '../db/database.ts';
import { User, UserRole, normalizeRole } from '../db/types.ts';

// Use configured JWT_SECRET or generate a cryptographically random runtime secret
const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export interface TokenPayload {
  userId: string;
  username: string;
  role: UserRole;
  fullName: string;
  className?: string;
}

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  teacher: "O‘qituvchi",
  student: "O‘quvchi",
};

export class AuthService {
  public static async login(
    usernameInput: string,
    passwordInput: string,
    roleInput?: string,
    rememberMe = true
  ): Promise<{ token: string; user: Omit<User, 'passwordHash'> }> {
    const username = usernameInput.trim();
    const user = dbService.findUserByUsername(username);

    if (!user) {
      throw new Error('Foydalanuvchi nomi yoki parol noto\'g\'ri.');
    }

    if (user.status === 'suspended') {
      throw new Error('Hisobingiz vaqtincha bloklangan. Maktab ma’muriyatiga murojaat qiling.');
    }

    const isValidPassword = await bcrypt.compare(passwordInput, user.passwordHash);
    if (!isValidPassword) {
      throw new Error('Foydalanuvchi nomi yoki parol noto\'g\'ri.');
    }

    const userRole = normalizeRole(user.role);

    if (roleInput && roleInput.trim() !== '' && roleInput !== 'staff') {
      const requestedRole = normalizeRole(roleInput);
      const adminCompatible = requestedRole === 'admin' && (userRole === 'admin' || userRole === 'super_admin');
      if (!adminCompatible && userRole !== requestedRole) {
        throw new Error(
          `Kiritilgan foydalanuvchi ${ROLE_LABELS[requestedRole]} hisobiga tegishli emas.`
        );
      }
    }

    const payload: TokenPayload = {
      userId: user.id,
      username: user.username,
      role: userRole,
      fullName: user.fullName,
      className: user.className,
    };

    const token = jwt.sign(payload, JWT_SECRET, {
      expiresIn: rememberMe ? '7d' : '24h',
    });

    const { passwordHash: _, ...safeUser } = user;
    return {
      token,
      user: {
        ...safeUser,
        role: userRole,
        status: user.status || 'active',
      },
    };
  }

  public static async registerStudent(input: {
    username: string;
    password: string;
    fullName: string;
    className?: string;
    email?: string;
  }): Promise<{ token: string; user: Omit<User, 'passwordHash'> }> {
    const username = input.username.trim();
    const fullName = input.fullName.trim();
    const className = (input.className || '8A').trim().toUpperCase();

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      throw new Error('Login 3–30 belgi (lotin harflari, raqamlar, _, ., -) bo‘lishi kerak.');
    }
    if (fullName.length < 3 || fullName.length > 80) {
      throw new Error('Ism-familiya 3–80 belgi bo‘lishi kerak.');
    }
    if (input.password.length < 6 || input.password.length > 100) {
      throw new Error('Parol kamida 6 belgidan iborat bo‘lishi kerak.');
    }

    if (dbService.findUserByUsername(username)) {
      throw new Error('Bu login allaqachon band. Boshqa login tanlang.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const createdUser = dbService.createUser({
      id: `usr-stu-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      username,
      passwordHash,
      role: 'student', // Always strictly student on self-registration
      status: 'active',
      fullName,
      className,
      email: input.email?.trim() || undefined,
      preferences: { compactSidebar: false, notificationsEnabled: true },
      createdAt: new Date().toISOString(),
    });

    const payload: TokenPayload = {
      userId: createdUser.id,
      username: createdUser.username,
      role: 'student',
      fullName: createdUser.fullName,
      className: createdUser.className,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    const { passwordHash: _, ...safeUser } = createdUser;
    return { token, user: safeUser };
  }

  public static async bootstrapSuperAdmin(input: {
    username: string;
    password: string;
    fullName: string;
    bootstrapSecret?: string;
  }): Promise<{ token: string; user: Omit<User, 'passwordHash'> }> {
    if (dbService.isBootstrapped()) {
      const err: any = new Error('Super Admin bootstrap allaqachon bajarilgan va qayta ishlatib bo‘lmaydi.');
      err.status = 409;
      throw err;
    }

    const configuredSecret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET?.trim();
    if (configuredSecret && configuredSecret.length > 0) {
      const provided = String(input.bootstrapSecret || '').trim();
      const a = Buffer.from(configuredSecret, 'utf8');
      const b = Buffer.from(provided, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        const err: any = new Error('Bootstrap maxfiy kaliti noto‘g‘ri.');
        err.status = 403;
        throw err;
      }
    }

    const username = input.username.trim();
    const fullName = input.fullName.trim();
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      throw new Error('Login 3–30 belgi (lotin harflari, raqamlar, _, ., -) bo‘lishi kerak.');
    }
    if (fullName.length < 3 || fullName.length > 80) {
      throw new Error('Ism-familiya 3–80 belgi bo‘lishi kerak.');
    }
    if (input.password.length < 8) {
      throw new Error('Super Admin paroli kamida 8 belgidan iborat bo‘lishi kerak.');
    }

    const existing = dbService.findUserByUsername(username);
    let targetUser: User;

    if (existing) {
      const valid = await bcrypt.compare(input.password, existing.passwordHash);
      if (!valid) {
        const err: any = new Error('Mavjud hisob paroli noto‘g‘ri.');
        err.status = 401;
        throw err;
      }
      targetUser = {
        ...existing,
        fullName: fullName || existing.fullName,
        role: 'super_admin',
        status: 'active',
      };
    } else {
      const passwordHash = await bcrypt.hash(input.password, 10);
      targetUser = {
        id: `usr-sadmin-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        username,
        passwordHash,
        role: 'super_admin',
        status: 'active',
        fullName,
        preferences: { compactSidebar: false, notificationsEnabled: true },
        createdAt: new Date().toISOString(),
      };
    }

    const safeSuperAdmin = dbService.completeSuperAdminBootstrap(targetUser);

    dbService.logAudit({
      actorId: safeSuperAdmin.id,
      actorUsername: safeSuperAdmin.username,
      actorRole: 'super_admin',
      action: 'SUPER_ADMIN_BOOTSTRAP',
      entityType: 'user',
      entityId: safeSuperAdmin.id,
      details: `Bir martalik Super Admin bootstrap muvaffaqiyatli yakunlandi (@${safeSuperAdmin.username})`,
    });

    const payload: TokenPayload = {
      userId: safeSuperAdmin.id,
      username: safeSuperAdmin.username,
      role: 'super_admin',
      fullName: safeSuperAdmin.fullName,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    return { token, user: safeSuperAdmin };
  }

  public static issueTokenForUser(user: Omit<User, 'passwordHash'>, rememberMe = true): string {
    const payload: TokenPayload = {
      userId: user.id,
      username: user.username,
      role: normalizeRole(user.role),
      fullName: user.fullName,
      className: user.className,
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: rememberMe ? '7d' : '24h' });
  }

  public static verifyToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
      return {
        ...decoded,
        role: normalizeRole(decoded.role),
      };
    } catch {
      throw new Error('Yaroqsiz yoki muddati o\'tgan sessiya.');
    }
  }
}
