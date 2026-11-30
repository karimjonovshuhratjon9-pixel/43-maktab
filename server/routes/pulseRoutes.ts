import { Router, Request, Response } from 'express';
import { dbService } from '../db/database.ts';
import { optionalAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { sanitizeText } from '../utils/validators.ts';

const router = Router();

// GET /api/pulse
router.get('/pulse', (_req: Request, res: Response) => {
  try {
    const stats = dbService.getSchoolPulseStats();
    const recentEvents = dbService.getEvents().slice(0, 4);
    const recentNews = dbService.getNews(true).slice(0, 4).map((n) => ({
      id: n.id,
      slug: n.slug,
      title: n.title,
      category: n.category,
      publishedAt: n.publishedAt,
    }));
    const recentLibrary = dbService.getLibraryResources().slice(0, 4);
    const recentVoice = dbService
      .getStudentVoiceProposals(false)
      .slice(0, 4)
      .map((v) => ({
        id: v.id,
        title: v.title,
        category: v.category,
        status: v.status,
        votesCount: Array.isArray(v.voterIds) ? v.voterIds.length : 0,
        createdAt: v.createdAt,
      }));

    res.json({
      ...stats,
      recentEvents,
      recentNews,
      recentLibrary,
      recentVoice,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'School Pulse ma\'lumotlarini olishda xatolik.' });
  }
});

// GET /api/search?q=...
router.get('/search', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const q = sanitizeText(req.query.q, 100);
    if (q.length < 2) {
      return res.json([]);
    }
    const results = dbService.globalSearch(
      q,
      req.user ? { userId: req.user.userId, role: req.user.role } : undefined
    );
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Qidirishda xatolik.' });
  }
});

export default router;
