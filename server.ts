import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { dbService } from './server/db/database.ts';
import authRoutes from './server/routes/authRoutes.ts';
import scheduleRoutes from './server/routes/scheduleRoutes.ts';
import teacherRoutes from './server/routes/teacherRoutes.ts';
import newsRoutes from './server/routes/newsRoutes.ts';
import announcementRoutes from './server/routes/announcementRoutes.ts';
import eventRoutes from './server/routes/eventRoutes.ts';
import achievementRoutes from './server/routes/achievementRoutes.ts';
import galleryRoutes from './server/routes/galleryRoutes.ts';
import contactRoutes from './server/routes/contactRoutes.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import schoolRoutes from './server/routes/schoolRoutes.ts';
import videoRoutes from './server/routes/videoRoutes.ts';
import uploadRoutes from './server/routes/uploadRoutes.ts';
import aiRoutes from './server/routes/aiRoutes.ts';
import reportRoutes from './server/routes/reportRoutes.ts';
import libraryRoutes from './server/routes/libraryRoutes.ts';
import voiceRoutes from './server/routes/voiceRoutes.ts';
import digitalReportRoutes from './server/routes/digitalReportRoutes.ts';
import notificationRoutes from './server/routes/notificationRoutes.ts';
import pulseRoutes from './server/routes/pulseRoutes.ts';
import superAdminRoutes from './server/routes/superAdminRoutes.ts';
import attendanceRoutes from './server/routes/attendanceRoutes.ts';
import { getSupabaseStatus } from './server/db/supabaseClient.ts';

export async function createApp(options?: { attachVite?: boolean }) {
  await dbService.init();

  const app = express();

  // Ensure uploads directories exist
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  for (const sub of ['', 'reports', 'library', 'videos']) {
    const dir = sub ? path.join(uploadsDir, sub) : uploadsDir;
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Middlewares
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Static uploads & public assets
  app.use('/uploads', express.static(uploadsDir));
  app.use(express.static(path.resolve(process.cwd(), 'public')));

  // API Route Mounts
  app.use('/api/auth', authRoutes);
  app.use('/api/schedule', scheduleRoutes);
  app.use('/api/classes', (req, res, next) => {
    req.url = '/classes' + (req.url === '/' ? '' : req.url);
    scheduleRoutes(req, res, next);
  });
  app.use('/api/teachers', teacherRoutes);
  app.use('/api/news', newsRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/achievements', achievementRoutes);
  app.use('/api/videos', videoRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/gallery', galleryRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/messages', contactRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/super-admin', superAdminRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/school', schoolRoutes);

  // Digital Ecosystem API Routes
  app.use('/api/ai', aiRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/library', libraryRoutes);
  app.use('/api/voice', voiceRoutes);
  app.use('/api/digital-reports', digitalReportRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api', pulseRoutes);

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    const supabase = getSupabaseStatus();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      school: "43-umumiy o'rta ta'lim maktabi",
      ecosystem: '43-MAKTAB DIGITAL ECOSYSTEM',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      supabaseConfigured: supabase.configured,
      supabaseMode: supabase.mode,
    });
  });

  // 404 for unknown /api routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API manzili topilmadi.' });
  });

  const attachVite = options?.attachVite !== false;
  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (attachVite) {
    if (!isProduction && fs.existsSync(path.resolve(process.cwd(), 'index.html'))) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR !== 'true',
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  // Global error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message = err?.message || 'Ichki server xatoligi yuz berdi.';
    if (!res.headersSent) {
      res.status(status).json({ error: message });
    }
  });

  return app;
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  process.argv[1].endsWith('server.ts');

if (isDirectExecution) {
  const PORT = parseInt(process.env.PORT || '3000', 10);
  createApp({ attachVite: true })
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 43-Maktab Digital Ecosystem server running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
