import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { dbService } from '../db/database.ts';
import { requireSuperAdmin, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { sanitizeText } from '../utils/validators.ts';
import { UserRole, UserStatus, normalizeRole } from '../db/types.ts';
import { getSupabaseStatus, testSupabaseConnection } from '../db/supabaseClient.ts';

const router = Router();

// All routes in this module require strictly 'super_admin'
router.use(requireSuperAdmin);

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

// GET /api/super-admin/dashboard
router.get('/dashboard', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const users = dbService.listUsersSafe();
    const admins = users.filter((u) => u.role === 'admin' || u.role === 'super_admin');
    const teachers = users.filter((u) => u.role === 'teacher');
    const studentsUsers = users.filter((u) => u.role === 'student');
    const classes = dbService.getClasses();
    const studentsRoster = dbService.getStudents();
    const attendanceToday = dbService.getAttendanceDashboardStats(todayIso());
    const reports = dbService.getSmartReports();
    const recentAudits = dbService.getAuditLogs({ limit: 12 });
    const supabaseStatus = getSupabaseStatus();

    res.json({
      stats: {
        totalUsers: users.length,
        totalAdmins: admins.length,
        totalTeachers: teachers.length,
        totalStudentAccounts: studentsUsers.length,
        totalClasses: classes.length,
        totalStudents: studentsRoster.length,
        totalReports: reports.length,
        pendingReports: reports.filter((r) => r.status === 'Yuborildi' || r.status === "Ko'rib chiqilmoqda").length,
        totalAuditLogs: dbService.getAuditLogs({ limit: 500 }).length,
      },
      attendanceToday,
      recentAudits,
      supabase: supabaseStatus,
      bootstrapState: dbService.getBootstrapState(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Super Admin statistikasini yuklashda xatolik.' });
  }
});

// GET /api/super-admin/users
router.get('/users', (req: AuthenticatedRequest, res: Response) => {
  try {
    const roleFilter = req.query.role as string | undefined;
    const statusFilter = req.query.status as string | undefined;
    const search = (req.query.search as string | undefined)?.trim().toLowerCase() || '';

    let users = dbService.listUsersSafe();
    if (roleFilter && roleFilter !== 'Hammasi') {
      users = users.filter((u) => u.role === roleFilter);
    }
    if (statusFilter && statusFilter !== 'Hammasi') {
      users = users.filter((u) => (u.status || 'active') === statusFilter);
    }
    if (search) {
      users = users.filter(
        (u) =>
          u.fullName.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          (u.subject || '').toLowerCase().includes(search) ||
          (u.email || '').toLowerCase().includes(search)
      );
    }

    const enriched = users.map((u) => ({
      ...u,
      assignedClasses: u.role === 'teacher' ? dbService.getTeacherClasses(u.id) : [],
    }));

    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Foydalanuvchilarni olishda xatolik.' });
  }
});

// POST /api/super-admin/admins (Create new admin/teacher or promote existing user)
router.post('/admins', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId, username, password, fullName, role, subject, phone, email } = req.body || {};
    const targetRole: UserRole = role === 'teacher' ? 'teacher' : 'admin';

    if (userId) {
      const target = dbService.findUserById(String(userId));
      if (!target) {
        return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
      }
      if (target.role === 'super_admin') {
        return res.status(400).json({ error: 'Super Admin hisobini bu yerda o‘zgartirib bo‘lmaydi.' });
      }
      const updated = dbService.updateUserRoleAndStatus(target.id, {
        role: targetRole,
        status: 'active',
        subject: subject ? sanitizeText(subject, 80) : target.subject,
        phone: phone ? sanitizeText(phone, 40) : target.phone,
      });

      dbService.logAudit({
        actorId: req.user!.userId,
        actorUsername: req.user!.username,
        actorRole: 'super_admin',
        action: targetRole === 'admin' ? 'ADMIN_ASSIGN' : 'TEACHER_ASSIGN',
        entityType: 'user',
        entityId: target.id,
        details: `@${target.username} foydalanuvchiga "${targetRole}" roli berildi`,
      });

      return res.json(updated);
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
      id: `usr-${targetRole === 'admin' ? 'adm' : 'tch'}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      username: cleanUsername,
      passwordHash,
      role: targetRole,
      status: 'active',
      fullName: cleanFullName,
      subject: subject ? sanitizeText(subject, 80) : undefined,
      phone: phone ? sanitizeText(phone, 40) : undefined,
      email: email ? sanitizeText(email, 120) : undefined,
      preferences: { compactSidebar: false, notificationsEnabled: true },
      createdAt: new Date().toISOString(),
    });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: targetRole === 'admin' ? 'ADMIN_CREATE' : 'TEACHER_CREATE',
      entityType: 'user',
      entityId: created.id,
      details: `Yangi ${targetRole} yaratildi: ${cleanFullName} (@${cleanUsername})`,
    });

    const { passwordHash: _, ...safe } = created;
    res.status(201).json(safe);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Xodim yaratishda xatolik.' });
  }
});

// PATCH /api/super-admin/users/:id/role
router.patch('/users/:id/role', (req: AuthenticatedRequest, res: Response) => {
  try {
    const target = dbService.findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    }
    if (target.id === req.user!.userId) {
      return res.status(400).json({ error: 'Super Admin o‘z rolini pasaytira olmaydi.' });
    }
    if (target.role === 'super_admin') {
      return res.status(403).json({ error: 'Boshqa Super Admin hisobini o‘zgartirish taqiqlangan.' });
    }

    const nextRole = normalizeRole(req.body?.role);
    if (nextRole === 'super_admin') {
      return res.status(403).json({ error: 'Qo‘shimcha Super Admin yaratish bu yo‘l bilan taqiqlangan.' });
    }

    const prevRole = target.role;
    const updated = dbService.updateUserRoleAndStatus(target.id, { role: nextRole });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: 'ROLE_CHANGE',
      entityType: 'user',
      entityId: target.id,
      details: `@${target.username} roli "${prevRole}" -> "${nextRole}" ga o‘zgartirildi`,
      metadata: { prevRole, nextRole },
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Rolni o‘zgartirishda xatolik.' });
  }
});

// PATCH /api/super-admin/users/:id/status
router.patch('/users/:id/status', (req: AuthenticatedRequest, res: Response) => {
  try {
    const target = dbService.findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi.' });
    }
    if (target.id === req.user!.userId) {
      return res.status(400).json({ error: 'O‘zingizning faol Super Admin hisobingizni bloklay olmaysiz.' });
    }
    if (target.role === 'super_admin') {
      return res.status(403).json({ error: 'Super Admin hisobini bloklash taqiqlangan.' });
    }

    const status: UserStatus = req.body?.status === 'suspended' ? 'suspended' : 'active';
    const updated = dbService.updateUserRoleAndStatus(target.id, { status });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: status === 'suspended' ? 'USER_SUSPEND' : 'USER_ACTIVATE',
      entityType: 'user',
      entityId: target.id,
      details: `@${target.username} hisobi holati "${status}" ga o‘zgartirildi`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Statusni yangilashda xatolik.' });
  }
});

// DELETE /api/super-admin/admins/:id (Revoke admin role safely)
router.delete('/admins/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const target = dbService.findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Admin topilmadi.' });
    }
    if (target.role === 'super_admin' || target.id === req.user!.userId) {
      return res.status(403).json({ error: 'Super Admin rolini bekor qilib bo‘lmaydi.' });
    }

    const fallbackRole: UserRole = req.query.fallback === 'teacher' ? 'teacher' : 'student';
    const updated = dbService.updateUserRoleAndStatus(target.id, { role: fallbackRole });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: 'ADMIN_REVOKE',
      entityType: 'user',
      entityId: target.id,
      details: `@${target.username} administrator vakolati bekor qilindi (yangi rol: ${fallbackRole})`,
    });

    res.json({ success: true, user: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Admin rolini bekor qilishda xatolik.' });
  }
});

// GET /api/super-admin/teacher-classes
router.get('/teacher-classes', (req: AuthenticatedRequest, res: Response) => {
  try {
    const teacherId = req.query.teacherId as string | undefined;
    const list = dbService.getTeacherClasses(teacherId);
    const enriched = list.map((tc) => {
      const teacher = dbService.findUserById(tc.teacherId);
      return {
        ...tc,
        teacherName: teacher?.fullName || 'Noma’lum o‘qituvchi',
        teacherUsername: teacher?.username || '',
      };
    });
    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Biriktirilgan sinflarni olishda xatolik.' });
  }
});

// POST /api/super-admin/teacher-classes
router.post('/teacher-classes', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { teacherId, className, subject, isHomeroom } = req.body || {};
    if (!teacherId || !className) {
      return res.status(400).json({ error: 'O‘qituvchi va sinf tanlanishi shart.' });
    }

    const teacher = dbService.findUserById(String(teacherId));
    if (!teacher || (teacher.role !== 'teacher' && teacher.role !== 'admin' && teacher.role !== 'super_admin')) {
      return res.status(404).json({ error: 'Tanlangan o‘qituvchi topilmadi.' });
    }

    const cleanClass = sanitizeText(className, 10).toUpperCase();
    const classExists = dbService.getClasses().some((c) => c.name.toUpperCase() === cleanClass);
    if (!classExists) {
      return res.status(404).json({ error: `${cleanClass} sinfi topilmadi.` });
    }

    const assigned = dbService.assignTeacherClass({
      id: `tc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      teacherId: teacher.id,
      className: cleanClass,
      subject: subject ? sanitizeText(subject, 80) : teacher.subject,
      isHomeroom: Boolean(isHomeroom),
      assignedBy: req.user!.userId,
      createdAt: new Date().toISOString(),
    });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: 'TEACHER_CLASS_ASSIGN',
      entityType: 'teacher_classes',
      entityId: assigned.id,
      details: `${teacher.fullName} (@${teacher.username}) ga ${cleanClass} sinfi biriktirildi`,
    });

    res.status(201).json(assigned);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Sinf biriktirishda xatolik.' });
  }
});

// DELETE /api/super-admin/teacher-classes/:id
router.delete('/teacher-classes/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.removeTeacherClass(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Biriktirish yozuvi topilmadi.' });
    }
    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: 'TEACHER_CLASS_UNASSIGN',
      entityType: 'teacher_classes',
      entityId: req.params.id,
      details: `O‘qituvchi sinf biriktiruvi o‘chirildi (ID: ${req.params.id})`,
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Biriktiruvni o‘chirishda xatolik.' });
  }
});

// GET /api/super-admin/audit-logs (Read-only immutable ledger)
router.get('/audit-logs', (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = dbService.getAuditLogs({
      action: req.query.action as string | undefined,
      role: req.query.role as string | undefined,
      search: req.query.search as string | undefined,
      limit: req.query.limit ? Number(req.query.limit) : 150,
    });
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Audit loglarni olishda xatolik.' });
  }
});

// Explicitly block audit log tampering even on super-admin prefix
router.all('/audit-logs*', (_req: AuthenticatedRequest, res: Response) => {
  res.status(405).json({ error: 'Audit loglar o‘zgartirilmaydi va o‘chirilmaydi (Immutable Ledger).' });
});

// GET /api/super-admin/settings
router.get('/settings', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const supabaseCheck = await testSupabaseConnection();
    res.json({
      systemSettings: dbService.getSystemSettings(),
      supabaseStatus: getSupabaseStatus(),
      supabaseConnection: supabaseCheck,
      bootstrapState: dbService.getBootstrapState(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Sozlamalarni olishda xatolik.' });
  }
});

// PUT /api/super-admin/settings
router.put('/settings', (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      attendanceEditWindowHours,
      allowTeacherReportEditPendingOnly,
      smartAttendanceEnabled,
      academicYear,
      currentTerm,
    } = req.body || {};

    const updated = dbService.updateSystemSettings(
      {
        ...(attendanceEditWindowHours !== undefined
          ? { attendanceEditWindowHours: Math.max(1, Math.min(720, Number(attendanceEditWindowHours) || 48)) }
          : {}),
        ...(allowTeacherReportEditPendingOnly !== undefined
          ? { allowTeacherReportEditPendingOnly: Boolean(allowTeacherReportEditPendingOnly) }
          : {}),
        ...(smartAttendanceEnabled !== undefined
          ? { smartAttendanceEnabled: Boolean(smartAttendanceEnabled) }
          : {}),
        ...(academicYear !== undefined ? { academicYear: sanitizeText(academicYear, 20) } : {}),
        ...(currentTerm !== undefined ? { currentTerm: Math.max(1, Math.min(4, Number(currentTerm) || 1)) } : {}),
      },
      req.user!.username
    );

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: 'super_admin',
      action: 'SYSTEM_SETTINGS_UPDATE',
      entityType: 'system_settings',
      details: `Tizim sozlamalari yangilandi (${updated.academicYear}, ${updated.currentTerm}-chorak)`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Tizim sozlamalarini saqlashda xatolik.' });
  }
});

export default router;
