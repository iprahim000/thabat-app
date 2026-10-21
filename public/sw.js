// Production Progressive Web App Service Worker for Thabat (ثبات)
// Fully Offline-First Architecture for 100% Offline Holy Quran, Adhkar, and Habits

const STATIC_CACHE_NAME = 'thabat-static-v2';
const DATA_CACHE_NAME = 'thabat-data-v2';
const FONTS_CACHE_NAME = 'thabat-fonts-v2';

const CORE_STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/manifest.webmanifest',
  '/brand/icon-192.png',
  '/brand/icon-512.png',
  '/brand/icon-maskable-512.png',
  '/brand/apple-touch-icon-180.png',
  '/brand/favicon-32.png',
  '/brand/favicon.svg',
  '/brand/app-icon.svg',
  '/brand/app-icon.png',
  '/brand/logo-horizontal.svg',
  '/brand/logo-horizontal-dark.svg',
  '/brand/wordmark-arabic.svg',
  '/brand/wordmark-arabic-dark.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/fonts/tajawal-400-arabic.woff2',
  '/fonts/tajawal-700-arabic.woff2',
  '/fonts/amiri-400-arabic.woff2',
  '/fonts/amiri-700-arabic.woff2',
  '/fonts/amiri-quran-400-arabic.woff2',
  '/fonts/plus-jakarta-sans-400.woff2',
  '/fonts/plus-jakarta-sans-600.woff2',
];

// Install: pre-cache static application shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE_NAME)
      .then((cache) => {
        return cache.addAll(CORE_STATIC_ASSETS).catch((err) => {
          console.warn('[SW] Core precache partial notice:', err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activate: clean up outdated cache tiers and claim clients immediately
self.addEventListener('activate', (event) => {
  const currentCaches = [STATIC_CACHE_NAME, DATA_CACHE_NAME, FONTS_CACHE_NAME];
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (!currentCaches.includes(name)) {
              return caches.delete(name);
            }
            return null;
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event listener with strategic routing
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle HTTP/HTTPS GET requests
  if (request.method !== 'GET' || !request.url.startsWith('http')) {
    return;
  }

  const url = new URL(request.url);

  // 1. Google Fonts & Web Font Binaries: Cache-First
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    request.destination === 'font'
  ) {
    event.respondWith(
      caches.open(FONTS_CACHE_NAME).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse || new Response('', { status: 504 }));
        });
      })
    );
    return;
  }

  // 2. Verified Quran API Endpoints & Islamic Data: Cache-First with Network Fallback
  if (
    url.hostname.includes('api.quran.com') ||
    url.hostname.includes('api.alquran.cloud') ||
    url.hostname.includes('everyayah.com')
  ) {
    event.respondWith(
      caches.open(DATA_CACHE_NAME).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => {
              return (
                cachedResponse ||
                new Response(
                  JSON.stringify({ offline: true, message: 'Quran data cached for offline access' }),
                  { headers: { 'Content-Type': 'application/json' }, status: 200 }
                )
              );
            });
        });
      })
    );
    return;
  }

  // 3. Dynamic AI Assistant API Routes: Graceful Offline Fallback
  if (url.pathname.startsWith('/api/assistant/')) {
    event.respondWith(
      fetch(request).catch(() => {
        return new Response(
          JSON.stringify({
            offline: true,
            reply:
              'أنت الآن في وضع عدم الاتصال بالإنترنت (Offline Mode). جميع وظائف المصحف الشريف، الأذكار، العادات، والختمة الجماعية متاحة تماماً دون إنترنت. سيستأنف المساعد القرآني الذكي عمله فور عودة الاتصال.',
            role: 'assistant',
          }),
          { headers: { 'Content-Type': 'application/json' }, status: 200 }
        );
      })
    );
    return;
  }

  // 4. HTML Navigation / Page Requests: Network-First with Cache Fallback to Shell
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(STATIC_CACHE_NAME).then((c) => c.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match('/index.html').then((shell) => {
            return shell || caches.match('/');
          });
        })
    );
    return;
  }

  // 5. Static Assets (Scripts, CSS, Images, Icons): Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          // Ignore network errors when offline
        });

      return cachedResponse || fetchPromise;
    })
  );
});
