import { Router, Response } from 'express';
import { dbService } from '../db/database.ts';
import { requireAdmin, optionalAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { DigitalReport, DigitalReportPeriod, DigitalReportStatus, DigitalReportType } from '../db/types.ts';
import { sanitizeText, normalizeSafeUrl } from '../utils/validators.ts';

const router = Router();

const VALID_TYPES: DigitalReportType[] = ["Ta'lim faoliyati", 'Maktab hayoti', 'Tadbirlar', 'Digital initiatives', 'IT faoliyati', 'AI faoliyati'];
const VALID_PERIODS: DigitalReportPeriod[] = ['Oylik', 'Choraklik'];
const VALID_STATUSES: DigitalReportStatus[] = ['published', 'draft', 'archived'];

function sanitizeList(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => sanitizeText(item, 400))
    .filter((item) => item.length > 0)
    .slice(0, 20);
}

// GET /api/digital-reports
router.get('/', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const isAdmin = req.user?.role === 'admin' || req.user?.role === 'super_admin';
    const includeAll = isAdmin && req.query.all === 'true';
    const reportType = sanitizeText(req.query.type, 60);
    const periodType = sanitizeText(req.query.period, 30);

    let list = dbService.getDigitalReports(includeAll);
    if (reportType && reportType !== 'Hammasi') {
      list = list.filter((r) => r.reportType === reportType);
    }
    if (periodType && periodType !== 'Hammasi') {
      list = list.filter((r) => r.periodType === periodType);
    }

    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Raqamli hisobotlarni olishda xatolik.' });
  }
});

// POST /api/digital-reports (Admin only)
router.post('/', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = sanitizeText(req.body.title, 200);
    const summary = sanitizeText(req.body.summary, 3000);
    const periodLabel = sanitizeText(req.body.periodLabel, 100);
    const reportType = VALID_TYPES.includes(req.body.reportType) ? req.body.reportType : "Ta'lim faoliyati";
    const periodType = VALID_PERIODS.includes(req.body.periodType) ? req.body.periodType : 'Oylik';
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : 'published';

    if (!title || !summary || !periodLabel) {
      return res.status(400).json({ error: 'Sarlavha, davr va qisqa mazmun kiritilishi shart.' });
    }

    const now = new Date().toISOString();
    const created: DigitalReport = dbService.createDigitalReport({
      id: `drep-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      reportType,
      periodType,
      periodLabel,
      summary,
      activities: sanitizeList(req.body.activities),
      achievements: sanitizeList(req.body.achievements),
      challenges: sanitizeList(req.body.challenges),
      nextSteps: sanitizeList(req.body.nextSteps),
      supportingUrl: normalizeSafeUrl(req.body.supportingUrl) || undefined,
      status,
      authorName: req.user?.fullName || "Maktab Ma'muriyati",
      createdAt: now,
      updatedAt: now,
    });

    dbService.logActivity(req.user?.username || 'Admin', 'DIGITAL_REPORT_CREATE', `Raqamli hisobot yaratildi: ${title}`);
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Hisobot yaratishda xatolik.' });
  }
});

// PUT /api/digital-reports/:id (Admin only)
router.put('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getDigitalReportById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Hisobot topilmadi.' });
    }

    const updates: Partial<DigitalReport> = {};
    if (req.body.title !== undefined) updates.title = sanitizeText(req.body.title, 200);
    if (req.body.summary !== undefined) updates.summary = sanitizeText(req.body.summary, 3000);
    if (req.body.periodLabel !== undefined) updates.periodLabel = sanitizeText(req.body.periodLabel, 100);
    if (req.body.reportType !== undefined && VALID_TYPES.includes(req.body.reportType)) {
      updates.reportType = req.body.reportType;
    }
    if (req.body.periodType !== undefined && VALID_PERIODS.includes(req.body.periodType)) {
      updates.periodType = req.body.periodType;
    }
    if (req.body.status !== undefined && VALID_STATUSES.includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if (req.body.activities !== undefined) updates.activities = sanitizeList(req.body.activities);
    if (req.body.achievements !== undefined) updates.achievements = sanitizeList(req.body.achievements);
    if (req.body.challenges !== undefined) updates.challenges = sanitizeList(req.body.challenges);
    if (req.body.nextSteps !== undefined) updates.nextSteps = sanitizeList(req.body.nextSteps);
    if (req.body.supportingUrl !== undefined) {
      updates.supportingUrl = normalizeSafeUrl(req.body.supportingUrl) || undefined;
    }

    const updated = dbService.updateDigitalReport(req.params.id, updates);
    dbService.logActivity(req.user?.username || 'Admin', 'DIGITAL_REPORT_UPDATE', `Hisobot yangilandi: ${updated?.title}`);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Hisobotni yangilashda xatolik.' });
  }
});

// DELETE /api/digital-reports/:id (Admin only)
router.delete('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.deleteDigitalReport(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Hisobot topilmadi.' });
    }
    dbService.logActivity(req.user?.username || 'Admin', 'DIGITAL_REPORT_DELETE', `Hisobot o'chirildi (ID: ${req.params.id})`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Hisobotni o'chirishda xatolik." });
  }
});

export default router;
