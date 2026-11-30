import { Router, Response } from 'express';
import { dbService } from '../db/database.ts';
import { requireAuth, requireAdmin, optionalAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { StudentVoiceProposal, VoiceCategory, VoiceStatus } from '../db/types.ts';
import { sanitizeText } from '../utils/validators.ts';
import { createRateLimiter } from '../utils/rateLimiter.ts';

const router = Router();

const voiceRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  keyPrefix: 'student-voice',
  message: "Qisqa vaqtda juda ko'p taklif yuborildi. Biroz kutib qayta urinib ko'ring.",
});

const VALID_CATEGORIES: VoiceCategory[] = [
  'IT',
  "Ta'lim",
  'Maktab infratuzilmasi',
  'Tadbirlar',
  'Innovatsiya',
  'Boshqa',
];

const VALID_STATUSES: VoiceStatus[] = [
  'Yangi',
  "Ko'rib chiqilmoqda",
  'Qabul qilindi',
  'Amalga oshirilmoqda',
  'Yakunlandi',
  'Rad etildi',
];

function serializeProposal(p: StudentVoiceProposal, userId?: string) {
  const voterIds = Array.isArray(p.voterIds) ? p.voterIds : [];
  return {
    id: p.id,
    userId: p.userId,
    authorName: p.authorName,
    className: p.className,
    title: p.title,
    description: p.description,
    category: p.category,
    status: p.status,
    adminResponse: p.adminResponse,
    votesCount: voterIds.length,
    hasVoted: userId ? voterIds.includes(userId) : false,
    isModeratedHidden: Boolean(p.isModeratedHidden),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

// GET /api/voice
router.get('/', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const isAdmin = req.user?.role === 'admin' || req.user?.role === 'super_admin';
    const category = sanitizeText(req.query.category, 60);
    const status = sanitizeText(req.query.status, 40);
    const sort = sanitizeText(req.query.sort, 20) || 'newest';

    let list = dbService.getStudentVoiceProposals(isAdmin);
    if (category && category !== 'Hammasi') {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (status && status !== 'Hammasi') {
      list = list.filter((p) => p.status === status);
    }

    const mapped = list.map((p) => serializeProposal(p, req.user?.userId));
    if (sort === 'votes') {
      mapped.sort((a, b) => b.votesCount - a.votesCount);
    }

    res.json(mapped);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Takliflarni olishda xatolik.' });
  }
});

// POST /api/voice (Authenticated users)
router.post('/', requireAuth, voiceRateLimiter, (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = sanitizeText(req.body.title, 180);
    const description = sanitizeText(req.body.description, 2000);
    const categoryInput = sanitizeText(req.body.category, 60) as VoiceCategory;

    if (!title || title.length < 4) {
      return res.status(400).json({ error: "Taklif sarlavhasi kamida 4 belgidan iborat bo'lishi kerak." });
    }
    if (!description || description.length < 10) {
      return res.status(400).json({ error: "Taklif tavsifi kamida 10 belgidan iborat bo'lishi kerak." });
    }

    const category = VALID_CATEGORIES.includes(categoryInput) ? categoryInput : 'Innovatsiya';
    const now = new Date().toISOString();
    const userRecord = dbService.findUserById(req.user!.userId);

    const created = dbService.createStudentVoiceProposal({
      id: `voice-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: req.user!.userId,
      authorName: userRecord?.fullName || req.user!.fullName,
      className: userRecord?.className || req.user?.className,
      title,
      description,
      category,
      status: 'Yangi',
      voterIds: [req.user!.userId],
      isModeratedHidden: false,
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json(serializeProposal(created, req.user!.userId));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Taklif yuborishda xatolik.' });
  }
});

// POST /api/voice/:id/vote (Authenticated users, 1 vote per user toggle)
router.post('/:id/vote', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getStudentVoiceById(req.params.id);
    const isAdmin = req.user?.role === 'admin' || req.user?.role === 'super_admin';
    if (!existing || (existing.isModeratedHidden && !isAdmin)) {
      return res.status(404).json({ error: 'Taklif topilmadi.' });
    }

    const updated = dbService.toggleStudentVoiceVote(req.params.id, req.user!.userId);
    if (!updated) {
      return res.status(404).json({ error: 'Taklif topilmadi.' });
    }

    res.json(serializeProposal(updated, req.user!.userId));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ovoz berishda xatolik.' });
  }
});

// PATCH /api/voice/:id (Admin moderation, status & response)
router.patch('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getStudentVoiceById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Taklif topilmadi.' });
    }

    const updates: Partial<Pick<StudentVoiceProposal, 'status' | 'adminResponse' | 'isModeratedHidden'>> = {};
    if (req.body.status !== undefined) {
      if (!VALID_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ error: "Noto'g'ri taklif holati." });
      }
      updates.status = req.body.status;
    }
    if (req.body.adminResponse !== undefined) {
      updates.adminResponse = sanitizeText(req.body.adminResponse, 1500);
    }
    if (req.body.isModeratedHidden !== undefined) {
      updates.isModeratedHidden = Boolean(req.body.isModeratedHidden);
    }

    const updated = dbService.updateStudentVoiceProposal(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'Taklif topilmadi.' });
    }

    dbService.createNotification({
      type: 'voice',
      title: 'Taklifingiz ko‘rib chiqildi',
      message: `"${updated.title}" taklifining holati "${updated.status}" ga o'zgartirildi.`,
      linkModule: 'voice',
      targetUserId: updated.userId,
    });

    dbService.logActivity(
      req.user?.username || 'Admin',
      'VOICE_MODERATE',
      `Taklif yangilandi (${updated.status}): ${updated.title}`
    );

    res.json(serializeProposal(updated, req.user!.userId));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Taklifni yangilashda xatolik.' });
  }
});

// DELETE /api/voice/:id (Owner or Admin)
router.delete('/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getStudentVoiceById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Taklif topilmadi.' });
    }
    const isAdmin = req.user!.role === 'admin' || req.user!.role === 'super_admin';
    if (!isAdmin && existing.userId !== req.user!.userId) {
      return res.status(403).json({ error: "Faqat o'z taklifingizni o'chirishingiz mumkin." });
    }

    dbService.deleteStudentVoiceProposal(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Taklifni o'chirishda xatolik." });
  }
});

export default router;
