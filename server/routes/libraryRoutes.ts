import { Router, Request, Response } from 'express';
import { dbService } from '../db/database.ts';
import { requireAdmin, AuthenticatedRequest } from '../auth/authMiddleware.ts';
import { LibraryCategory, LibraryResource, LibraryResourceType } from '../db/types.ts';
import { sanitizeText, normalizeSafeUrl } from '../utils/validators.ts';

const router = Router();

const VALID_CATEGORIES: LibraryCategory[] = [
  'IT',
  'AI',
  'Dasturlash',
  'Informatika',
  'Fanlar',
  'Elektron kitoblar',
  'Video darslar',
  "Qo'llanmalar",
];

const VALID_TYPES: LibraryResourceType[] = ['PDF', 'Video', 'Maqola', "Qo'llanma", 'Taqdimot'];

// GET /api/library
router.get('/', (req: Request, res: Response) => {
  try {
    const category = sanitizeText(req.query.category, 60);
    const search = sanitizeText(req.query.search, 120).toLowerCase();
    const sort = sanitizeText(req.query.sort, 20) || 'newest';

    let list = dbService.getLibraryResources();
    if (category && category !== 'Hammasi') {
      list = list.filter((item) => item.category.toLowerCase() === category.toLowerCase());
    }
    if (search) {
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search) ||
          item.author.toLowerCase().includes(search)
      );
    }

    if (sort === 'popular') {
      list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
    } else if (sort === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }

    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Kutubxona resurslarini olishda xatolik.' });
  }
});

// POST /api/library (Admin only)
router.post('/', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = sanitizeText(req.body.title, 200);
    const description = sanitizeText(req.body.description, 2000);
    const categoryInput = sanitizeText(req.body.category, 60) as LibraryCategory;
    const typeInput = sanitizeText(req.body.resourceType, 40) as LibraryResourceType;
    const author = sanitizeText(req.body.author, 120) || req.user?.fullName || "43-Maktab Ma'muriyati";
    const fileUrl = normalizeSafeUrl(req.body.fileUrl);
    const externalUrl = normalizeSafeUrl(req.body.externalUrl);
    const previewText = sanitizeText(req.body.previewText, 4000);
    const fileSize = sanitizeText(req.body.fileSize, 40);

    if (!title || !description) {
      return res.status(400).json({ error: 'Resurs nomi va tavsifi kiritilishi shart.' });
    }

    const category = VALID_CATEGORIES.includes(categoryInput) ? categoryInput : 'IT';
    const resourceType = VALID_TYPES.includes(typeInput) ? typeInput : 'PDF';

    const created: LibraryResource = dbService.createLibraryResource({
      id: `lib-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      description,
      category,
      resourceType,
      author,
      fileUrl: fileUrl || undefined,
      externalUrl: externalUrl || undefined,
      previewText: previewText || undefined,
      fileSize: fileSize || undefined,
      downloads: 0,
      createdAt: new Date().toISOString(),
    });

    dbService.createNotification({
      type: 'library',
      title: 'Yangi raqamli resurs',
      message: `Digital Library bo'limiga "${title}" (${category}) qo'shildi.`,
      linkModule: 'library',
    });

    dbService.logActivity(req.user?.username || 'Admin', 'LIBRARY_CREATE', `Resurs qo'shildi: ${title}`);
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Resurs yaratishda xatolik.' });
  }
});

// PUT /api/library/:id (Admin only)
router.put('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = dbService.getLibraryResourceById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Resurs topilmadi.' });
    }

    const updates: Partial<LibraryResource> = {};
    if (req.body.title !== undefined) updates.title = sanitizeText(req.body.title, 200);
    if (req.body.description !== undefined) updates.description = sanitizeText(req.body.description, 2000);
    if (req.body.category !== undefined && VALID_CATEGORIES.includes(req.body.category)) {
      updates.category = req.body.category;
    }
    if (req.body.resourceType !== undefined && VALID_TYPES.includes(req.body.resourceType)) {
      updates.resourceType = req.body.resourceType;
    }
    if (req.body.author !== undefined) updates.author = sanitizeText(req.body.author, 120);
    if (req.body.fileUrl !== undefined) updates.fileUrl = normalizeSafeUrl(req.body.fileUrl) || undefined;
    if (req.body.externalUrl !== undefined) updates.externalUrl = normalizeSafeUrl(req.body.externalUrl) || undefined;
    if (req.body.previewText !== undefined) updates.previewText = sanitizeText(req.body.previewText, 4000);
    if (req.body.fileSize !== undefined) updates.fileSize = sanitizeText(req.body.fileSize, 40);

    const updated = dbService.updateLibraryResource(req.params.id, updates);
    dbService.logActivity(req.user?.username || 'Admin', 'LIBRARY_UPDATE', `Resurs yangilandi: ${updated?.title}`);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Resursni yangilashda xatolik.' });
  }
});

// DELETE /api/library/:id (Admin only)
router.delete('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = dbService.deleteLibraryResource(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Resurs topilmadi.' });
    }
    dbService.logActivity(req.user?.username || 'Admin', 'LIBRARY_DELETE', `Resurs o'chirildi (ID: ${req.params.id})`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Resursni o'chirishda xatolik." });
  }
});

// POST /api/library/:id/download
router.post('/:id/download', (req: Request, res: Response) => {
  try {
    const updated = dbService.incrementLibraryDownload(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: 'Resurs topilmadi.' });
    }
    res.json({ downloads: updated.downloads, fileUrl: updated.fileUrl, externalUrl: updated.externalUrl });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Yuklab olish hisobini yangilashda xatolik.' });
  }
});

export default router;
