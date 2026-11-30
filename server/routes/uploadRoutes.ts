import { Router, Response, Request } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAdmin, requireAuth, AuthenticatedRequest } from '../auth/authMiddleware.ts';

const router = Router();

const ROOT_UPLOADS = path.resolve(process.cwd(), 'uploads');
const IMAGES_DIR = path.join(ROOT_UPLOADS, 'images');
const VIDEOS_DIR = path.join(ROOT_UPLOADS, 'videos');
const LIBRARY_DIR = path.join(ROOT_UPLOADS, 'library');

// Ensure upload folders exist
if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });
if (!fs.existsSync(VIDEOS_DIR)) fs.mkdirSync(VIDEOS_DIR, { recursive: true });
if (!fs.existsSync(LIBRARY_DIR)) fs.mkdirSync(LIBRARY_DIR, { recursive: true });

function safeResolveInDir(baseDir: string, rawFilename: string): string | null {
  const safeBase = path.resolve(baseDir);
  const cleanName = path.basename(rawFilename || '');
  if (!cleanName || cleanName === '.' || cleanName === '..') return null;
  const resolved = path.resolve(safeBase, cleanName);
  if (!resolved.startsWith(safeBase + path.sep)) return null;
  return resolved;
}

// Storage config
const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, IMAGES_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(ext) ? ext : '.jpg';
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    cb(null, `img-${uniqueSuffix}${safeExt}`);
  },
});

const videoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, VIDEOS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = /\.(mp4|webm|mov|m4v|ogg|avi|mkv|3gp)$/i.test(ext) ? ext : '.mp4';
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    cb(null, `vid-${uniqueSuffix}${safeExt}`);
  },
});

const libraryStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, LIBRARY_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = /\.(pdf|docx|doc|pptx|ppt|xlsx|xls|txt|png|jpg|jpeg|webp)$/i.test(ext) ? ext : '.pdf';
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    cb(null, `lib-${uniqueSuffix}${safeExt}`);
  },
});

// Raster Image upload middleware (no SVG to prevent stored XSS)
const uploadImage = multer({
  storage: imageStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMime = /^image\/(jpeg|png|webp|gif|bmp)$/i.test(file.mimetype);
    const allowedExt = /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(file.originalname);
    if (allowedMime || allowedExt) {
      cb(null, true);
    } else {
      cb(new Error('Faqat xavfsiz rasm fayllari (JPG, PNG, WebP, GIF) qabul qilinadi.'));
    }
  },
});

const uploadReportImage = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMime = /^image\/(jpeg|png|webp|gif)$/i.test(file.mimetype);
    const allowedExt = /\.(jpg|jpeg|png|webp|gif)$/i.test(file.originalname);
    if (allowedMime || allowedExt) {
      cb(null, true);
    } else {
      cb(new Error('Faqat rasm fayllari (JPG, PNG, WebP, GIF, max 5 MB) qabul qilinadi.'));
    }
  },
});

const uploadVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isVideo =
      file.mimetype.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|ogg|avi|mkv|3gp)$/i.test(file.originalname);
    if (isVideo) {
      cb(null, true);
    } else {
      cb(new Error('Faqat video formatidagi fayllar qabul qilinadi (MP4, WebM, MOV, AVI, MKV).'));
    }
  },
});

const uploadLibraryFile = multer({
  storage: libraryStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = /\.(pdf|docx|doc|pptx|ppt|xlsx|xls|txt|png|jpg|jpeg|webp)$/i.test(file.originalname);
    if (allowedExt) {
      cb(null, true);
    } else {
      cb(new Error('Faqat PDF, Office (DOCX, PPTX, XLSX), TXT yoki rasm fayllari qabul qilinadi.'));
    }
  },
});

// POST /api/upload/image (Admin only)
router.post('/image', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  uploadImage.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Rasm hajmi juda katta. Maksimal hajm: 15 MB.' });
      }
      return res.status(400).json({ error: err.message || 'Rasm yuklashda xatolik.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Hech qanday rasm fayli tanlanmadi.' });
    }
    res.json({
      success: true,
      url: `/uploads/images/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  });
});

// POST /api/upload/report-image (Authenticated users for Smart School Report)
router.post('/report-image', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  uploadReportImage.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Rasm hajmi 5 MB dan oshmasligi kerak.' });
      }
      return res.status(400).json({ error: err.message || 'Rasm yuklashda xatolik.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Rasm fayli tanlanmadi.' });
    }
    res.json({
      success: true,
      url: `/uploads/images/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size,
    });
  });
});

// POST /api/upload/library-file (Admin only)
router.post('/library-file', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  uploadLibraryFile.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Fayl hajmi 25 MB dan oshmasligi kerak.' });
      }
      return res.status(400).json({ error: err.message || 'Fayl yuklashda xatolik.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Fayl tanlanmadi.' });
    }
    const sizeMb = (req.file.size / (1024 * 1024)).toFixed(2);
    res.json({
      success: true,
      url: `/uploads/library/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size,
      fileSizeLabel: req.file.size < 1024 * 1024 ? `${Math.round(req.file.size / 1024)} KB` : `${sizeMb} MB`,
    });
  });
});

// POST /api/upload/video (Admin only)
router.post('/video', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  req.setTimeout(600000);
  res.setTimeout(600000);

  uploadVideo.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Video hajmi juda katta. Maksimal hajm: 500 MB.' });
      }
      return res.status(400).json({ error: err.message || 'Video yuklashda xatolik.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Hech qanday video fayli tanlanmadi.' });
    }
    res.json({
      success: true,
      url: `/uploads/videos/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  });
});

// GET /api/upload/videos/:filename - Progressive video streaming with strict path confinement
router.get('/videos/:filename', (req: Request, res: Response) => {
  const filePath = safeResolveInDir(VIDEOS_DIR, req.params.filename);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).send('Video fayl topilmadi');
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;
  const ext = path.extname(filePath).toLowerCase();

  const mimeMap: Record<string, string> = {
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.m4v': 'video/x-m4v',
    '.ogg': 'video/ogg',
    '.mkv': 'video/x-matroska',
    '.avi': 'video/x-msvideo',
  };
  const contentType = mimeMap[ext] || 'video/mp4';

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = Math.max(0, parseInt(parts[0], 10) || 0);
    const end = parts[1] ? Math.min(fileSize - 1, parseInt(parts[1], 10)) : fileSize - 1;
    const chunksize = Math.max(0, end - start + 1);
    const file = fs.createReadStream(filePath, { start, end });

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': contentType,
    });
    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

export default router;
