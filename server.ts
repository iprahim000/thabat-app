import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { isAllowedOrigin } from './server/cors';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

function getPort(): number {
  const portArgIndex = process.argv.indexOf('--port');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const parsed = parseInt(process.argv[portArgIndex + 1], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  const portEqArg = process.argv.find((arg) => arg.startsWith('--port='));
  if (portEqArg) {
    const parsed = parseInt(portEqArg.slice('--port='.length), 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  if (process.env.APP_PORT) {
    const parsed = parseInt(process.env.APP_PORT, 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  if (process.env.PORT) {
    const parsed = parseInt(process.env.PORT, 10);
    if (!isNaN(parsed) && parsed > 0 && parsed !== 8080) return parsed;
  }
  return 3000;
}
const PORT = getPort();

// Trust front-end reverse proxy (Cloud Run, TWA gateways)
app.set('trust proxy', 1);

// Security Headers & Content Security Policy (Hardened for Web, AI Studio iFrame Preview, and TWA)
app.use((_req: Request, res: Response, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "img-src 'self' data: blob: https://raw.githubusercontent.com https://cdn.statically.io https://cdn.jsdelivr.net https://fastly.jsdelivr.net",
      "connect-src 'self' https://api.quran.com https://api.alquran.cloud https://everyayah.com ws: wss:",
      "media-src 'self' https://everyayah.com https://*.everyayah.com blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );
  next();
});

// Digital Asset Links for Android TWA verification
app.use('/.well-known', express.static(path.resolve(__dirname, 'public/.well-known'), {
  setHeaders: (res) => {
    res.setHeader('Content-Type', 'application/json');
  },
}));

// Request body limit: 1mb
app.use(express.json({ limit: '1mb' }));

// CORS middleware for /api/* routes (no external dependency, never uses wildcard "*")
app.use('/api', (req: Request, res: Response, next) => {
  const origin = req.headers.origin;

  if (origin && isAllowedOrigin(origin, req.headers.host, process.env.ALLOWED_ORIGINS)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Thabat-Client');
    res.setHeader('Access-Control-Max-Age', '86400');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
});

// Health check endpoint (returns 200 with { status: 'ok' })
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
  });
});

// Widgets Engine endpoint for PWA Homescreen & external web widget bridges
app.get(['/api/widgets/data', '/widget-data.json'], (_req: Request, res: Response) => {
  res.json({
    version: '1.0',
    updatedAt: new Date().toISOString(),
    dailyVerse: {
      verseKey: '2:152',
      surahNumber: 2,
      ayahNumber: 152,
      surahNameAr: 'البقرة',
      surahNameEn: 'Al-Baqarah',
      textAr: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
      textEn: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
      theme: 'الذكر والشكر / Remembrance & Gratitude',
    },
    thabatProgress: {
      streakDays: 7,
      completedHabits: 4,
      totalHabits: 5,
      ratioStringAr: '٤ من ٥ مكتمل',
      ratioStringEn: '4 of 5 Done',
      percent: 80,
      statusAr: 'مستمر بثبات',
      statusEn: 'Steady on Istiqama',
      lastActiveDate: new Date().toISOString().split('T')[0],
    },
    nextPrayerCountdown: {
      nextPrayerKey: 'asr',
      nextPrayerNameAr: 'العصر',
      nextPrayerNameEn: 'Asr',
      nextPrayerTime: '15:45',
      remainingMinutes: 45,
      remainingFormattedAr: 'متبقي ٤٥ دقيقة',
      remainingFormattedEn: 'in 45 mins',
      fajr: '05:12',
      dhuhr: '12:30',
      asr: '15:45',
      maghrib: '18:10',
      isha: '19:40',
    },
  });
});

// Dedicated Privacy Policy Route (compliant with Google Play & TWA)
app.get('/privacy', (_req: Request, res: Response) => {
  const distPrivacy = path.resolve(__dirname, 'dist', 'privacy.html');
  const publicPrivacy = path.resolve(__dirname, 'public', 'privacy.html');
  if (fs.existsSync(distPrivacy)) {
    res.sendFile(distPrivacy);
  } else if (fs.existsSync(publicPrivacy)) {
    res.sendFile(publicPrivacy);
  } else {
    res.redirect('/');
  }
});

// Explicitly serve bundled offline assets (/offline/*)
const distOffline = path.resolve(__dirname, 'dist', 'offline');
const publicOffline = path.resolve(__dirname, 'public', 'offline');
if (fs.existsSync(distOffline)) {
  app.use('/offline', express.static(distOffline));
} else if (fs.existsSync(publicOffline)) {
  app.use('/offline', express.static(publicOffline));
}

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    // In dev mode, mount Vite dev server as middleware (HMR and WS disabled per AI Studio constraints)
    const vite = await createViteServer({
      optimizeDeps: {
        entries: ['index.html', 'src/main.tsx', 'src/App.tsx'],
      },
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch:
          process.env.DISABLE_HMR === 'true'
            ? null
            : {
                ignored: [
                  '**/android/**',
                  '**/dist/**',
                  '**/backups/**',
                  '**/public/offline/**',
                  '**/app/**',
                  '**/.aistudio/**',
                ],
              },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve built static assets from dist with caching headers
    app.use(
      express.static(path.resolve(__dirname, 'dist'), {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (
            filePath.includes('/assets/') ||
            filePath.includes('/fonts/') ||
            filePath.includes('/brand/')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on http://0.0.0.0:${PORT}`);
  });
  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
