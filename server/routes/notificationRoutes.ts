import { Router, Response } from 'express';
import { dbService } from '../db/database.ts';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { NotificationType } from '../db/types.ts';
import { sanitizeText } from '../utils/validators.ts';

const router = Router();

const VALID_TYPES: NotificationType[] = ['event', 'report', 'voice', 'announcement', 'library'];

// GET /api/notifications (Authenticated users)
router.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const list = dbService.getNotificationsForUser(req.user!.userId);
    const unreadCount = list.filter((n) => !n.isRead).length;
    res.json({ notifications: list, unreadCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Bildirishnomalarni olishda xatolik.' });
  }
});

// POST /api/notifications (Admin broadcast)
router.post('/', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = sanitizeText(req.body.title, 160);
    const message = sanitizeText(req.body.message, 600);
    const type = VALID_TYPES.includes(req.body.type) ? req.body.type : 'announcement';
    const linkModule = sanitizeText(req.body.linkModule, 40) || 'dashboard';
    const targetUserId = sanitizeText(req.body.targetUserId, 80) || undefined;

    if (!title || !message) {
      return res.status(400).json({ error: 'Sarlavha va xabar matni kiritilishi shart.' });
    }

    const created = dbService.createNotification({
      type,
      title,
      message,
      linkModule,
      targetUserId,
    });

    dbService.logActivity(req.user?.username || 'Admin', 'NOTIFICATION_SEND', `Bildirishnoma yuborildi: ${title}`);
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Bildirishnoma yuborishda xatolik.' });
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    dbService.markAllNotificationsRead(req.user!.userId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Xatolik.' });
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.markNotificationRead(req.params.id, req.user!.userId);
    if (!ok) {
      return res.status(404).json({ error: 'Bildirishnoma topilmadi.' });
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Xatolik.' });
  }
});

export default router;
