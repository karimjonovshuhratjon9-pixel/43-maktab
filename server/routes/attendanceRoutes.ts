import { Router, Response } from 'express';
import * as XLSX from 'xlsx';
import { dbService } from '../db/database.ts';
import { requireTeacherOrAbove, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { AttendanceStatus } from '../db/types.ts';
import { sanitizeText } from '../utils/validators.ts';

const router = Router();

const VALID_STATUSES: AttendanceStatus[] = ['present', 'excused', 'unexcused', 'late'];

const STATUS_UZ: Record<AttendanceStatus, string> = {
  present: 'Kelgan',
  excused: 'Sababli',
  unexcused: 'Sababsiz',
  late: 'Kechikdi',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getScopedClassNames(req: AuthenticatedRequest): string[] | undefined {
  if (req.user?.role === 'super_admin' || req.user?.role === 'admin') {
    return undefined; // Unrestricted
  }
  return dbService.getAssignedClassNamesForTeacher(req.user!.userId);
}

function canAccessClass(req: AuthenticatedRequest, className: string): boolean {
  if (req.user?.role === 'super_admin' || req.user?.role === 'admin') return true;
  return dbService.isTeacherAssignedToClass(req.user!.userId, className);
}

// All Smart Attendance endpoints require teacher, admin, or super_admin
router.use(requireTeacherOrAbove);

// GET /api/attendance/classes
router.get('/classes', (req: AuthenticatedRequest, res: Response) => {
  try {
    const allClasses = dbService.getClasses();
    if (req.user!.role === 'super_admin' || req.user!.role === 'admin') {
      return res.json(allClasses);
    }
    const assigned = new Set(dbService.getAssignedClassNamesForTeacher(req.user!.userId).map((c) => c.toUpperCase()));
    return res.json(allClasses.filter((c) => assigned.has(c.name.toUpperCase())));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Sinflarni yuklashda xatolik.' });
  }
});

// GET /api/attendance/dashboard?date=YYYY-MM-DD
router.get('/dashboard', (req: AuthenticatedRequest, res: Response) => {
  try {
    const date = (req.query.date as string)?.trim() || todayIso();
    const scopedClasses = getScopedClassNames(req);
    const stats = dbService.getAttendanceDashboardStats(date, scopedClasses);
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Davomat statistikasini yuklashda xatolik.' });
  }
});

// GET /api/attendance/students?className=8A
router.get('/students', (req: AuthenticatedRequest, res: Response) => {
  try {
    const className = sanitizeText(req.query.className, 12).toUpperCase();
    if (!className) {
      return res.status(400).json({ error: 'Sinf nomi (className) kiritilishi shart.' });
    }
    if (!canAccessClass(req, className)) {
      return res.status(403).json({ error: `${className} sinfi sizga biriktirilmagan.` });
    }
    res.json(dbService.getStudents(className).filter((s) => s.status === 'active'));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'O‘quvchilar ro‘yxatini olishda xatolik.' });
  }
});

// GET /api/attendance/sessions
router.get('/sessions', (req: AuthenticatedRequest, res: Response) => {
  try {
    const className = req.query.className ? sanitizeText(req.query.className, 12).toUpperCase() : undefined;
    const date = req.query.date ? sanitizeText(req.query.date, 20) : undefined;
    const lessonNumber = req.query.lessonNumber ? Number(req.query.lessonNumber) : undefined;

    if (className && !canAccessClass(req, className)) {
      return res.status(403).json({ error: `${className} sinfining davomatini ko‘rish huquqingiz yo‘q.` });
    }

    const scopedClasses = getScopedClassNames(req);
    const sessions = dbService.getAttendanceSessions({
      className,
      date,
      lessonNumber,
      allowedClasses: scopedClasses,
    });
    res.json(sessions);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Davomat sessiyalarini olishda xatolik.' });
  }
});

// GET /api/attendance/sessions/:id
router.get('/sessions/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const session = dbService.getAttendanceSessionById(req.params.id);
    if (!session) {
      return res.status(404).json({ error: 'Davomat sessiyasi topilmadi.' });
    }
    if (!canAccessClass(req, session.className)) {
      return res.status(403).json({ error: 'Ushbu sinf davomatini ko‘rish huquqingiz yo‘q.' });
    }
    const records = dbService.getAttendanceRecordsBySession(session.id);
    res.json({ session, records });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Davomat tafsilotlarini olishda xatolik.' });
  }
});

// POST /api/attendance/sessions
router.post('/sessions', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { className, sessionDate, lessonNumber, subject, notes, entries } = req.body || {};
    const cleanClass = sanitizeText(className, 12).toUpperCase();
    const cleanDate = sanitizeText(sessionDate, 12) || todayIso();
    const lessonNum = Number(lessonNumber);

    if (!cleanClass || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      return res.status(400).json({ error: 'Sinf va to‘g‘ri sana (YYYY-MM-DD) kiritilishi shart.' });
    }
    if (!Number.isInteger(lessonNum) || lessonNum < 1 || lessonNum > 8) {
      return res.status(400).json({ error: 'Dars soati 1 dan 8 gacha bo‘lishi kerak.' });
    }
    if (!canAccessClass(req, cleanClass)) {
      return res.status(403).json({
        error: `${cleanClass} sinfi sizga biriktirilmagan. Faqat o‘z sinflaringiz uchun davomat belgilashingiz mumkin.`,
      });
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Kamida bitta o‘quvchi davomati kiritilishi shart.' });
    }

    const sanitizedEntries: { studentId: string; status: AttendanceStatus; note?: string }[] = [];
    const seenStudents = new Set<string>();
    for (const item of entries) {
      const studentId = String(item?.studentId || '').trim();
      const status = item?.status as AttendanceStatus;
      if (!studentId || !VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Har bir o‘quvchi uchun to‘g‘ri davomat holati tanlanishi kerak.' });
      }
      if (seenStudents.has(studentId)) {
        continue; // Deduplicate within payload cleanly
      }
      seenStudents.add(studentId);
      sanitizedEntries.push({
        studentId,
        status,
        note: item?.note ? sanitizeText(item.note, 200) : undefined,
      });
    }

    const result = dbService.createAttendanceSessionWithRecords({
      className: cleanClass,
      sessionDate: cleanDate,
      lessonNumber: lessonNum,
      subject: subject ? sanitizeText(subject, 80) : undefined,
      teacherId: req.user!.userId,
      teacherName: req.user!.fullName || req.user!.username,
      notes: notes ? sanitizeText(notes, 300) : undefined,
      entries: sanitizedEntries,
    });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'ATTENDANCE_CREATE',
      entityType: 'attendance_session',
      entityId: result.session.id,
      details: `${cleanClass} sinfi (${cleanDate}, ${lessonNum}-dars) davomati kiritildi (${result.records.length} o‘quvchi)`,
      metadata: { className: cleanClass, sessionDate: cleanDate, lessonNumber: lessonNum },
    });

    res.status(201).json(result);
  } catch (err: any) {
    const status = typeof err?.status === 'number' ? err.status : 500;
    res.status(status).json({ error: err.message || 'Davomatni saqlashda xatolik.' });
  }
});

// PUT /api/attendance/sessions/:id
router.put('/sessions/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getAttendanceSessionById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Davomat sessiyasi topilmadi.' });
    }
    if (!canAccessClass(req, existing.className)) {
      return res.status(403).json({ error: 'Ushbu sinf davomatini tahrirlash huquqingiz yo‘q.' });
    }

    const { subject, notes, entries } = req.body || {};
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'O‘quvchilar davomati ro‘yxati bo‘sh bo‘lmasligi kerak.' });
    }

    const sanitizedEntries: { studentId: string; status: AttendanceStatus; note?: string }[] = [];
    for (const item of entries) {
      const studentId = String(item?.studentId || '').trim();
      const status = item?.status as AttendanceStatus;
      if (!studentId || !VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Noto‘g‘ri davomat statusi yuborildi.' });
      }
      sanitizedEntries.push({
        studentId,
        status,
        note: item?.note ? sanitizeText(item.note, 200) : undefined,
      });
    }

    const updated = dbService.updateAttendanceSessionRecords({
      sessionId: existing.id,
      actorId: req.user!.userId,
      actorName: req.user!.fullName || req.user!.username,
      subject: subject !== undefined ? sanitizeText(subject, 80) : undefined,
      notes: notes !== undefined ? sanitizeText(notes, 300) : undefined,
      entries: sanitizedEntries,
    });

    if (!updated) {
      return res.status(404).json({ error: 'Davomat sessiyasi topilmadi.' });
    }

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'ATTENDANCE_UPDATE',
      entityType: 'attendance_session',
      entityId: existing.id,
      details: `${existing.className} sinfi (${existing.sessionDate}, ${existing.lessonNumber}-dars) davomati tahrirlandi (${updated.changesCount} ta o‘zgarish)`,
      metadata: {
        className: existing.className,
        sessionDate: existing.sessionDate,
        lessonNumber: existing.lessonNumber,
        changesCount: updated.changesCount,
      },
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Davomatni tahrirlashda xatolik.' });
  }
});

// GET /api/attendance/export/excel
router.get('/export/excel', (req: AuthenticatedRequest, res: Response) => {
  try {
    const className = req.query.className ? sanitizeText(req.query.className, 12).toUpperCase() : undefined;
    const date = req.query.date ? sanitizeText(req.query.date, 20) : undefined;
    if (className && !canAccessClass(req, className)) {
      return res.status(403).json({ error: 'Ushbu sinf davomatini eksport qilish huquqingiz yo‘q.' });
    }

    const scopedClasses = getScopedClassNames(req);
    const sessions = dbService.getAttendanceSessions({
      className,
      date,
      allowedClasses: scopedClasses,
    });

    const rows: Record<string, any>[] = [];
    sessions.forEach((s) => {
      const records = dbService.getAttendanceRecordsBySession(s.id);
      records.forEach((r) => {
        rows.push({
          Sana: s.sessionDate,
          Sinf: s.className,
          'Dars soati': s.lessonNumber,
          Fan: s.subject || '—',
          "O'quvchi": r.studentName,
          Holat: STATUS_UZ[r.status] || r.status,
          Izoh: r.note || '',
          "O'qituvchi": s.teacherName,
        });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(
      rows.length > 0
        ? rows
        : [{ Sana: date || todayIso(), Sinf: className || 'Hammasi', Holat: "Ma'lumot topilmadi" }]
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Davomat');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="43-maktab-davomat-${date || 'barcha'}.xlsx"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Excel eksport qilishda xatolik.' });
  }
});

export default router;
