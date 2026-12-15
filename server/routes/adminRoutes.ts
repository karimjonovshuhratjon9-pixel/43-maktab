import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { dbService } from '../db/database.ts';
import { requireAdmin, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { sanitizeText } from '../utils/validators.ts';

const router = Router();

// GET /api/admin/stats
router.get('/stats', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = dbService.getAdminStats();
    const today = new Date().toISOString().slice(0, 10);
    const attendanceToday = dbService.getAttendanceDashboardStats(today);
    res.json({
      ...stats,
      totalStudents: dbService.getStudents().length,
      totalTeacherUsers: dbService.listUsersSafe('teacher').length,
      attendanceRateToday: attendanceToday.attendanceRate,
      markedClassesToday: attendanceToday.markedCount,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Statistikani olishda xatolik.' });
  }
});

// GET /api/admin/activity-logs
router.get('/activity-logs', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = dbService.getActivityLogs(30);
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Faoliyat tarixini olishda xatolik.' });
  }
});

// GET /api/admin/teachers-users (Lists teacher accounts & assigned classes; never exposes super_admin to admin)
router.get('/teachers-users', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  try {
    const teachers = dbService.listUsersSafe('teacher').map((t) => ({
      ...t,
      assignedClasses: dbService.getTeacherClasses(t.id),
    }));
    res.json(teachers);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘qituvchi hisoblarini olishda xatolik.' });
  }
});

// POST /api/admin/teachers-users (Create teacher account ONLY; admin cannot create admin or super_admin)
router.post('/teachers-users', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username, password, fullName, subject, phone, email, assignedClasses } = req.body || {};
    const requestedRole = String(req.body?.role || 'teacher').toLowerCase();
    if (requestedRole === 'super_admin' || (requestedRole === 'admin' && req.user!.role !== 'super_admin')) {
      return res.status(403).json({
        error: 'Admin boshqa Admin yoki Super Admin yaratish vakolatiga ega emas.',
      });
    }

    const cleanUsername = sanitizeText(username, 30);
    const cleanFullName = sanitizeText(fullName, 80);
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({ error: 'Login 3–30 ta lotin harfi, raqam yoki _ . - bo‘lishi kerak.' });
    }
    if (cleanFullName.length < 3 || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Ism-familiya (3+ belgi) va parol (6+ belgi) kiritilishi shart.' });
    }
    if (dbService.findUserByUsername(cleanUsername)) {
      return res.status(409).json({ error: 'Bu login allaqachon band.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const created = dbService.createUser({
      id: `usr-tch-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      username: cleanUsername,
      passwordHash,
      role: 'teacher',
      status: 'active',
      fullName: cleanFullName,
      subject: subject ? sanitizeText(subject, 80) : undefined,
      phone: phone ? sanitizeText(phone, 40) : undefined,
      email: email ? sanitizeText(email, 120) : undefined,
      preferences: { compactSidebar: false, notificationsEnabled: true },
      createdAt: new Date().toISOString(),
    });

    if (Array.isArray(assignedClasses)) {
      assignedClasses.forEach((cls) => {
        const cleanClass = sanitizeText(cls, 10).toUpperCase();
        if (dbService.getClasses().some((c) => c.name.toUpperCase() === cleanClass)) {
          dbService.assignTeacherClass({
            id: `tc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            teacherId: created.id,
            className: cleanClass,
            subject: created.subject,
            assignedBy: req.user!.userId,
            createdAt: new Date().toISOString(),
          });
        }
      });
    }

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'TEACHER_CREATE',
      entityType: 'user',
      entityId: created.id,
      details: `Yangi o‘qituvchi hisobi yaratildi: ${cleanFullName} (@${cleanUsername})`,
    });

    const { passwordHash: _, ...safe } = created;
    res.status(201).json({
      ...safe,
      assignedClasses: dbService.getTeacherClasses(created.id),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘qituvchi hisobini yaratishda xatolik.' });
  }
});

// GET /api/admin/teacher-classes
router.get('/teacher-classes', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const teacherId = req.query.teacherId as string | undefined;
    res.json(dbService.getTeacherClasses(teacherId));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Biriktiruvlarni olishda xatolik.' });
  }
});

// POST /api/admin/teacher-classes
router.post('/teacher-classes', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { teacherId, className, subject, isHomeroom } = req.body || {};
    if (!teacherId || !className) {
      return res.status(400).json({ error: 'O‘qituvchi va sinf kiritilishi shart.' });
    }
    const target = dbService.findUserById(String(teacherId));
    if (!target) {
      return res.status(404).json({ error: 'O‘qituvchi topilmadi.' });
    }
    if (target.role === 'super_admin' && req.user!.role !== 'super_admin') {
      return res.status(403).json({ error: 'Super Admin hisobiga tegish taqiqlangan.' });
    }
    const cleanClass = sanitizeText(className, 10).toUpperCase();
    if (!dbService.getClasses().some((c) => c.name.toUpperCase() === cleanClass)) {
      return res.status(404).json({ error: `${cleanClass} sinfi topilmadi.` });
    }
    const assigned = dbService.assignTeacherClass({
      id: `tc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      teacherId: target.id,
      className: cleanClass,
      subject: subject ? sanitizeText(subject, 80) : target.subject,
      isHomeroom: Boolean(isHomeroom),
      assignedBy: req.user!.userId,
      createdAt: new Date().toISOString(),
    });
    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'TEACHER_CLASS_ASSIGN',
      entityType: 'teacher_classes',
      entityId: assigned.id,
      details: `${target.fullName} ga ${cleanClass} sinfi biriktirildi`,
    });
    res.status(201).json(assigned);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Sinf biriktirishda xatolik.' });
  }
});

// DELETE /api/admin/teacher-classes/:id
router.delete('/teacher-classes/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.removeTeacherClass(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Biriktirish topilmadi.' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘chirishda xatolik.' });
  }
});

// --- Students Management ---
router.get('/students', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const className = req.query.className ? sanitizeText(req.query.className, 12).toUpperCase() : undefined;
    const search = (req.query.search as string | undefined)?.trim().toLowerCase() || '';
    let list = dbService.getStudents(className);
    if (search) {
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(search) ||
          s.className.toLowerCase().includes(search) ||
          (s.studentCode || '').toLowerCase().includes(search)
      );
    }
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchilarni olishda xatolik.' });
  }
});

router.post('/students', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fullName, className, parentPhone, studentCode } = req.body || {};
    const cleanName = sanitizeText(fullName, 100);
    const cleanClass = sanitizeText(className, 12).toUpperCase();
    if (cleanName.length < 3 || !cleanClass) {
      return res.status(400).json({ error: 'O‘quvchi F.I.Sh va sinfi kiritilishi shart.' });
    }
    const created = dbService.createStudent({
      id: `stu-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      fullName: cleanName,
      className: cleanClass,
      studentCode: studentCode ? sanitizeText(studentCode, 30) : `43M-${cleanClass}-${Date.now().toString().slice(-3)}`,
      parentPhone: parentPhone ? sanitizeText(parentPhone, 30) : undefined,
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'STUDENT_CREATE',
      entityType: 'student',
      entityId: created.id,
      details: `Yangi o‘quvchi qo‘shildi: ${cleanName} (${cleanClass})`,
    });
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchi qo‘shishda xatolik.' });
  }
});

router.delete('/students/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.deleteStudent(req.params.id);
    if (!ok) return res.status(404).json({ error: 'O‘quvchi topilmadi.' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchini o‘chirishda xatolik.' });
  }
});

// --- Student Login Accounts Management (Admin / Super Admin ONLY) ---
router.get('/students-users', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const className = req.query.className ? sanitizeText(req.query.className, 12).toUpperCase() : '';
    const search = (req.query.search as string | undefined)?.trim().toLowerCase() || '';
    let list = dbService.listUsersSafe('student');
    if (className && className !== 'HAMMASI') {
      list = list.filter((u) => (u.className || '').toUpperCase() === className);
    }
    if (search) {
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          (u.className || '').toLowerCase().includes(search)
      );
    }
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchi hisoblarini olishda xatolik.' });
  }
});

router.post('/students-users', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username, password, fullName, className, email, phone } = req.body || {};
    const requestedRole = String(req.body?.role || 'student').toLowerCase();
    if (requestedRole !== 'student') {
      return res.status(403).json({
        error: 'Ushbu bo‘lim orqali faqat o‘quvchi hisobini yaratish mumkin.',
      });
    }

    const cleanUsername = sanitizeText(username, 32);
    const cleanFullName = sanitizeText(fullName, 80);
    const cleanClass = className ? sanitizeText(className, 12).toUpperCase() : '8A';

    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUsername)) {
      return res.status(400).json({ error: 'Login 3–32 ta lotin harfi, raqam yoki _ . - bo‘lishi kerak.' });
    }
    if (cleanFullName.length < 3 || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Ism-familiya (3+ belgi) va parol (6+ belgi) kiritilishi shart.' });
    }
    if (dbService.findUserByUsername(cleanUsername)) {
      return res.status(409).json({ error: 'Bu login allaqachon band.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const created = dbService.createUser({
      id: `usr-stu-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      username: cleanUsername,
      passwordHash,
      role: 'student',
      status: 'active',
      fullName: cleanFullName,
      className: cleanClass,
      email: email ? sanitizeText(email, 120) : undefined,
      phone: phone ? sanitizeText(phone, 40) : undefined,
      preferences: { compactSidebar: false, notificationsEnabled: true },
      createdAt: new Date().toISOString(),
    });

    const existingRoster = dbService.getStudents(cleanClass);
    if (!existingRoster.some((s) => s.fullName.toLowerCase() === cleanFullName.toLowerCase())) {
      dbService.createStudent({
        id: `stu-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        fullName: cleanFullName,
        className: cleanClass,
        studentCode: `43M-${cleanClass}-${Date.now().toString().slice(-3)}`,
        parentPhone: phone ? sanitizeText(phone, 30) : undefined,
        status: 'active',
        createdAt: new Date().toISOString(),
      });
    }

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'STUDENT_ACCOUNT_CREATE',
      entityType: 'user',
      entityId: created.id,
      details: `Yangi o‘quvchi kirish hisobi yaratildi: ${cleanFullName} (@${cleanUsername}, ${cleanClass})`,
    });

    const { passwordHash: _, ...safe } = created;
    res.status(201).json(safe);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchi hisobini yaratishda xatolik.' });
  }
});

router.patch('/students-users/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const target = dbService.findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'O‘quvchi hisobi topilmadi.' });
    }
    if (target.role !== 'student') {
      return res.status(403).json({
        error: 'Faqat o‘quvchi hisoblarini tahrirlashga ruxsat berilgan.',
      });
    }

    const { status, className, fullName, password, phone } = req.body || {};
    const updates: any = {};
    const normalizedStatus = status === 'blocked' ? 'suspended' : status;
    if (normalizedStatus === 'active' || normalizedStatus === 'suspended') {
      updates.status = normalizedStatus;
    }
    if (className !== undefined) {
      updates.className = sanitizeText(className, 12).toUpperCase();
    }
    if (fullName !== undefined) {
      const cleanName = sanitizeText(fullName, 80);
      if (cleanName.length < 3) {
        return res.status(400).json({ error: 'Ism-familiya kamida 3 belgidan iborat bo‘lishi kerak.' });
      }
      updates.fullName = cleanName;
    }
    if (phone !== undefined) {
      updates.phone = sanitizeText(phone, 40);
    }

    if (password !== undefined && String(password).trim() !== '') {
      if (String(password).length < 6) {
        return res.status(400).json({ error: 'Yangi parol kamida 6 belgidan iborat bo‘lishi kerak.' });
      }
      const newHash = await bcrypt.hash(String(password), 10);
      dbService.updateUserPassword(target.id, newHash);
    }

    const updated = dbService.updateUserRoleAndStatus(target.id, updates);

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'STUDENT_ACCOUNT_UPDATE',
      entityType: 'user',
      entityId: target.id,
      details: `O‘quvchi hisobi yangilandi: @${target.username}`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchi hisobini yangilashda xatolik.' });
  }
});

router.delete('/students-users/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const target = dbService.findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'O‘quvchi hisobi topilmadi.' });
    }
    if (target.role !== 'student') {
      return res.status(403).json({
        error: 'Faqat o‘quvchi hisoblarini o‘chirishga ruxsat berilgan.',
      });
    }
    const ok = dbService.deleteUser(target.id);
    if (!ok) {
      return res.status(404).json({ error: 'O‘quvchi hisobi topilmadi.' });
    }
    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'STUDENT_ACCOUNT_DELETE',
      entityType: 'user',
      entityId: target.id,
      details: `O‘quvchi hisobi o‘chirildi: ${target.fullName} (@${target.username})`,
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchi hisobini o‘chirishda xatolik.' });
  }
});

// Block admin from tampering with users/super_admin via generic admin endpoints
router.all('/users*', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  if (req.user?.role !== 'super_admin') {
    return res.status(403).json({
      error: 'Foydalanuvchi rollari va Super Admin boshqaruvi faqat Super Admin vakolatiga kiradi.',
    });
  }
  return res.status(404).json({ error: 'Super Admin endpointidan (/api/super-admin/users) foydalaning.' });
});

// POST /api/admin/change-password
router.post('/change-password', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Joriy parol va yangi parol kiritilishi shart.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Yangi parol kamida 6 belgidan iborat bo\'lishi kerak.' });
    }

    const user = dbService.findUserById(req.user!.userId);
    if (!user) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return res.status(400).json({ error: 'Joriy parol noto\'g\'ri.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    dbService.updateUserPassword(user.id, newHash);
    dbService.logActivity(user.username, 'PASSWORD_CHANGE', 'Admin paroli muvaffaqiyatli o\'zgartirildi');

    res.json({ success: true, message: 'Parol muvaffaqiyatli yangilandi.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Parolni o\'zgartirishda xatolik.' });
  }
});

// POST /api/admin/reseed - Reset / Reseed database (Super Admin only if bootstrapped)
router.post('/reseed', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (dbService.isBootstrapped() && req.user?.role !== 'super_admin') {
      return res.status(403).json({ error: 'Bazani tiklash faqat Super Admin uchun ruxsat etilgan.' });
    }
    await dbService.reseed();
    dbService.logActivity(req.user?.username || 'Admin', 'SYSTEM_RESEED', 'Baza qayta tasdiqlangan boshlang\'ich holatga keltirildi');
    res.json({ success: true, message: 'Baza qayta tiklandi.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Xatolik.' });
  }
});

export default router;
