import { Router, Response } from 'express';
import * as XLSX from 'xlsx';
import { dbService } from '../db/database.ts';
import { requireAdmin, requireAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { createRateLimiter } from '../utils/rateLimiter.ts';
import { sanitizeText, normalizeSafeUrl } from '../utils/validators.ts';
import { SmartReport, SmartReportCategory, SmartReportStatus } from '../db/types.ts';

const router = Router();

const reportLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 15,
  keyPrefix: 'smart-report',
  message: 'Juda ko‘p muammo xabari yuborildi. Iltimos, biroz kuting.',
});

const VALID_CATEGORIES: SmartReportCategory[] = [
  'IT',
  'Internet',
  'Texnik qurilmalar',
  'Maktab infratuzilmasi',
  'Boshqa',
];

const VALID_STATUSES: SmartReportStatus[] = [
  'Yuborildi',
  "Ko'rib chiqilmoqda",
  'Jarayonda',
  'Hal qilindi',
  'Rad etildi',
];

function applyReportFilters(list: SmartReport[], query: Record<string, any>): SmartReport[] {
  let result = list;
  const statusFilter = query.status as string;
  const categoryFilter = query.category as string;
  const authorFilter = (query.author as string)?.trim().toLowerCase();
  const teacherId = (query.teacherId as string)?.trim();
  const dateFrom = (query.dateFrom as string)?.trim();
  const dateTo = (query.dateTo as string)?.trim();
  const search = (query.search as string)?.trim().toLowerCase();

  if (statusFilter && statusFilter !== 'Hammasi') {
    result = result.filter((r) => r.status === statusFilter);
  }
  if (categoryFilter && categoryFilter !== 'Hammasi') {
    result = result.filter((r) => r.category === categoryFilter);
  }
  if (teacherId && teacherId !== 'Hammasi') {
    result = result.filter((r) => r.userId === teacherId);
  }
  if (authorFilter) {
    result = result.filter(
      (r) =>
        r.authorName.toLowerCase().includes(authorFilter) ||
        r.authorUsername.toLowerCase().includes(authorFilter)
    );
  }
  if (dateFrom) {
    result = result.filter((r) => r.createdAt.slice(0, 10) >= dateFrom);
  }
  if (dateTo) {
    result = result.filter((r) => r.createdAt.slice(0, 10) <= dateTo);
  }
  if (search) {
    result = result.filter(
      (r) =>
        r.title.toLowerCase().includes(search) ||
        r.description.toLowerCase().includes(search) ||
        r.location.toLowerCase().includes(search) ||
        r.authorName.toLowerCase().includes(search)
    );
  }
  return result;
}

// GET /api/reports - Admin & Super Admin see all; teachers/students see ONLY their own reports
router.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const isAdminOrSuper = req.user?.role === 'admin' || req.user?.role === 'super_admin';
    const raw = dbService.getSmartReports(isAdminOrSuper ? undefined : req.user!.userId);
    const filtered = applyReportFilters(raw, req.query as Record<string, any>);
    res.json(filtered);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Reportlarni olishda xatolik.' });
  }
});

// GET /api/reports/export/excel (Admin & Super Admin)
router.get('/export/excel', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const raw = dbService.getSmartReports();
    const filtered = applyReportFilters(raw, req.query as Record<string, any>);
    const rows = filtered.map((r) => ({
      Sana: r.createdAt.slice(0, 10),
      Muallif: r.authorName,
      Rol: r.authorRole || 'student',
      Sinf: r.className || '—',
      Sarlavha: r.title,
      Turkum: r.category,
      Joylashuv: r.location,
      Holat: r.status,
      Izoh: r.adminComment || '',
    }));

    const sheet = XLSX.utils.json_to_sheet(
      rows.length > 0 ? rows : [{ Holat: "Hisobotlar topilmadi" }]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'Hisobotlar');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="43-maktab-hisobotlar.xlsx"');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Excel eksport qilishda xatolik.' });
  }
});

// POST /api/reports - Submit a new Smart School Report
router.post('/', requireAuth, reportLimiter, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, category, location, imageUrl } = req.body || {};
    const cleanTitle = sanitizeText(title, 180);
    const cleanDesc = sanitizeText(description, 2500);
    const cleanLocation = sanitizeText(location, 160);

    if (cleanTitle.length < 4 || cleanDesc.length < 10 || !cleanLocation) {
      return res.status(400).json({
        error: 'Muammo nomi (kamida 4 belgi), tavsifi (kamida 10 belgi) va joylashuvi kiritilishi shart.',
      });
    }

    const safeCat: SmartReportCategory = VALID_CATEGORIES.includes(category) ? category : 'Boshqa';
    const now = new Date().toISOString();

    const created = dbService.createSmartReport({
      id: `rep-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: req.user!.userId,
      authorName: req.user!.fullName,
      authorUsername: req.user!.username,
      authorRole: req.user!.role,
      className: req.user!.className,
      title: cleanTitle,
      description: cleanDesc,
      category: safeCat,
      location: cleanLocation,
      imageUrl: normalizeSafeUrl(imageUrl) || undefined,
      status: 'Yuborildi',
      statusHistory: [
        {
          status: 'Yuborildi',
          note: 'Foydalanuvchi tomonidan yuborildi',
          changedBy: req.user!.fullName,
          changedAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    });

    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'REPORT_CREATE',
      entityType: 'report',
      entityId: created.id,
      details: `Yangi hisobot yuborildi: "${cleanTitle}"`,
    });

    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Report yuborishda xatolik.' });
  }
});

// PUT /api/reports/:id (Owner can edit while status === 'Yuborildi', or Admin/SuperAdmin)
router.put('/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getSmartReportById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Report topilmadi.' });
    }
    const isAdminOrSuper = req.user!.role === 'admin' || req.user!.role === 'super_admin';
    if (!isAdminOrSuper) {
      if (existing.userId !== req.user!.userId) {
        return res.status(403).json({ error: 'Faqat o‘z hisobotingizni tahrirlashingiz mumkin.' });
      }
      if (existing.status !== 'Yuborildi') {
        return res.status(403).json({
          error: 'Ko‘rib chiqilayotgan yoki yakunlangan hisobotni tahrirlab bo‘lmaydi.',
        });
      }
    }

    const { title, description, category, location } = req.body || {};
    const updates: Partial<Pick<SmartReport, 'title' | 'description' | 'category' | 'location'>> = {};
    if (title !== undefined) {
      const clean = sanitizeText(title, 180);
      if (clean.length < 4) return res.status(400).json({ error: 'Sarlavha kamida 4 belgi bo‘lishi kerak.' });
      updates.title = clean;
    }
    if (description !== undefined) {
      const clean = sanitizeText(description, 2500);
      if (clean.length < 10) return res.status(400).json({ error: 'Tavsif kamida 10 belgi bo‘lishi kerak.' });
      updates.description = clean;
    }
    if (category !== undefined && VALID_CATEGORIES.includes(category)) {
      updates.category = category;
    }
    if (location !== undefined) {
      updates.location = sanitizeText(location, 160);
    }

    const updated = dbService.updateSmartReportContent(req.params.id, updates);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Hisobotni tahrirlashda xatolik.' });
  }
});

// PATCH /api/reports/:id/status (Admin or Super Admin)
router.patch('/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, adminComment } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Noto‘g‘ri status qiymati.' });
    }

    const cleanComment = adminComment !== undefined ? sanitizeText(adminComment, 1000) : undefined;
    const updated = dbService.updateSmartReportStatus(
      req.params.id,
      status,
      cleanComment,
      req.user!.fullName || req.user!.username
    );

    if (!updated) {
      return res.status(404).json({ error: 'Report topilmadi.' });
    }

    dbService.createNotification({
      type: 'report',
      title: 'Smart School Report holati yangilandi',
      message: `"${updated.title}" murojaatingiz holati "${updated.status}" ga o‘zgartirildi.`,
      linkModule: 'reports',
      targetUserId: updated.userId,
    });

    dbService.logActivity(
      req.user?.username || 'Admin',
      'REPORT_STATUS_UPDATE',
      `Report "${updated.title}" holati: ${status}`
    );
    dbService.logAudit({
      actorId: req.user!.userId,
      actorUsername: req.user!.username,
      actorRole: req.user!.role,
      action: 'REPORT_STATUS_UPDATE',
      entityType: 'report',
      entityId: updated.id,
      details: `Hisobot "${updated.title}" holati: ${status}`,
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Statusni yangilashda xatolik.' });
  }
});

// DELETE /api/reports/:id (Admin or owner if still 'Yuborildi')
router.delete('/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getSmartReportById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Report topilmadi.' });
    }

    const isAdminOrSuper = req.user!.role === 'admin' || req.user!.role === 'super_admin';
    if (!isAdminOrSuper && (existing.userId !== req.user!.userId || existing.status !== 'Yuborildi')) {
      return res.status(403).json({ error: 'Ushbu reportni o‘chirish huquqingiz yo‘q.' });
    }

    dbService.deleteSmartReport(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Reportni o‘chirishda xatolik.' });
  }
});

export default router;
