import { Router, Response } from 'express';
import { dbService } from '../db/database.ts';
import { requireAdmin, requireAuth, optionalAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { sanitizeText, normalizeSafeUrl } from '../utils/validators.ts';

const router = Router();

// GET /api/events - Real events list with participant counts and user registration state
router.get('/', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const events = dbService.getEvents();
    const registrations = dbService.getEventRegistrations();
    const userId = req.user?.userId;

    const enriched = events.map((ev) => {
      const evRegs = registrations.filter((r) => r.eventId === ev.id);
      return {
        ...ev,
        participantsCount: evRegs.length,
        isRegistered: userId ? evRegs.some((r) => r.userId === userId) : false,
      };
    });

    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Tadbirlarni olishda xatolik.' });
  }
});

// GET /api/events/my/registrations - Authenticated user's registered events
router.get('/my/registrations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const regs = dbService.getUserEventRegistrations(req.user!.userId);
    const events = dbService.getEvents();
    const joined = regs
      .map((r) => ({
        ...r,
        event: events.find((e) => e.id === r.eventId) || null,
      }))
      .filter((r) => r.event !== null);
    res.json(joined);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ro‘yxatdan o‘tilgan tadbirlarni olishda xatolik.' });
  }
});

// GET /api/events/:id/participants (Admin only)
router.get('/:id/participants', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const event = dbService.getEventById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Tadbir topilmadi.' });
    }
    const participants = dbService.getEventRegistrations(req.params.id);
    res.json({ event, participants });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ishtirokchilarni olishda xatolik.' });
  }
});

// POST /api/events (Admin only)
router.post('/', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, eventDate, startTime, endTime, location, category, imageUrl, maxParticipants } =
      req.body || {};

    const cleanTitle = sanitizeText(title, 180);
    const cleanDate = sanitizeText(eventDate, 20);
    if (!cleanTitle || !cleanDate) {
      return res.status(400).json({ error: 'Tadbir nomi va sanasi kiritilishi shart.' });
    }

    const created = dbService.createEvent({
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: cleanTitle,
      description: sanitizeText(description, 2500),
      eventDate: cleanDate,
      startTime: sanitizeText(startTime, 10) || '10:00',
      endTime: sanitizeText(endTime, 10) || undefined,
      location: sanitizeText(location, 180) || '43-maktab',
      category: sanitizeText(category, 60) || 'Maktab tadbirlari',
      imageUrl: normalizeSafeUrl(imageUrl) || undefined,
      maxParticipants: maxParticipants ? Math.max(1, Number(maxParticipants)) : undefined,
      createdAt: new Date().toISOString(),
    });

    dbService.createNotification({
      type: 'event',
      title: 'Yangi tadbir e’lon qilindi',
      message: `${created.title} (${created.eventDate}, ${created.startTime}) — ${created.location}`,
      linkModule: 'events',
    });

    dbService.logActivity(req.user?.username || 'Admin', 'EVENT_CREATE', `Yangi tadbir qo‘shildi: ${created.title}`);
    res.status(201).json({ ...created, participantsCount: 0, isRegistered: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Tadbir yaratishda xatolik.' });
  }
});

// PUT /api/events/:id (Admin only)
router.put('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getEventById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Tadbir topilmadi.' });
    }

    const body = req.body || {};
    const updates: any = {};
    if (body.title !== undefined) updates.title = sanitizeText(body.title, 180);
    if (body.description !== undefined) updates.description = sanitizeText(body.description, 2500);
    if (body.eventDate !== undefined) updates.eventDate = sanitizeText(body.eventDate, 20);
    if (body.startTime !== undefined) updates.startTime = sanitizeText(body.startTime, 10);
    if (body.endTime !== undefined) updates.endTime = sanitizeText(body.endTime, 10);
    if (body.location !== undefined) updates.location = sanitizeText(body.location, 180);
    if (body.category !== undefined) updates.category = sanitizeText(body.category, 60);
    if (body.imageUrl !== undefined) updates.imageUrl = normalizeSafeUrl(body.imageUrl) || undefined;
    if (body.maxParticipants !== undefined) {
      updates.maxParticipants = body.maxParticipants ? Math.max(1, Number(body.maxParticipants)) : undefined;
    }

    const updated = dbService.updateEvent(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'Tadbir topilmadi.' });
    }

    dbService.createNotification({
      type: 'event',
      title: 'Tadbir ma’lumotlari yangilandi',
      message: `${updated.title} (${updated.eventDate}, ${updated.startTime})`,
      linkModule: 'events',
    });

    dbService.logActivity(req.user?.username || 'Admin', 'EVENT_UPDATE', `Tadbir tahrirlandi: ${updated.title}`);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Tadbirni yangilashda xatolik.' });
  }
});

// DELETE /api/events/:id (Admin only)
router.delete('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getEventById(req.params.id);
    const ok = dbService.deleteEvent(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Tadbir topilmadi.' });
    }
    dbService.logActivity(req.user?.username || 'Admin', 'EVENT_DELETE', `Tadbir o‘chirildi: ${existing?.title || req.params.id}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Tadbirni o‘chirishda xatolik.' });
  }
});

// POST /api/events/:id/register (Authenticated user)
router.post('/:id/register', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const event = dbService.getEventById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Tadbir topilmadi.' });
    }

    const existingRegs = dbService.getEventRegistrations(event.id);
    const already = existingRegs.some((r) => r.userId === req.user!.userId);
    if (already) {
      return res.status(400).json({ error: 'Siz ushbu tadbirga allaqachon ro‘yxatdan o‘tgansiz.' });
    }

    if (event.maxParticipants && existingRegs.length >= event.maxParticipants) {
      return res.status(400).json({ error: 'Ushbu tadbir uchun joylar soni to‘lgan.' });
    }

    const { registration } = dbService.registerForEvent({
      id: `ereg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      eventId: event.id,
      userId: req.user!.userId,
      username: req.user!.username,
      fullName: req.user!.fullName,
      className: req.user!.className,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      registration,
      participantsCount: existingRegs.length + 1,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ro‘yxatdan o‘tishda xatolik.' });
  }
});

// DELETE /api/events/:id/register (Authenticated user cancels own registration)
router.delete('/:id/register', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.cancelEventRegistration(req.params.id, req.user!.userId);
    if (!ok) {
      return res.status(404).json({ error: 'Ro‘yxatdan o‘tish ma’lumoti topilmadi.' });
    }
    const remaining = dbService.getEventRegistrations(req.params.id).length;
    res.json({ success: true, participantsCount: remaining });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Bekor qilishda xatolik.' });
  }
});

export default router;
