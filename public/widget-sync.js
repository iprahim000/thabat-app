// Thabat (ثبات) Background Data Sync Service Worker for Homescreen Widgets
// Serves real-time JSON payloads for PWA Home Screen Widgets & Web App Shortcuts

const WIDGET_CACHE_NAME = 'thabat-widget-data-v1';

// Default / fallback widget payloads
const DEFAULT_WIDGET_DATA = {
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
    completedHabits: 3,
    totalHabits: 5,
    ratioStringAr: '٣ من ٥ مكتمل',
    ratioStringEn: '3 of 5 Done',
    percent: 60,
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
};

// Store current in-memory data
let currentWidgetData = { ...DEFAULT_WIDGET_DATA };

// Listen for sync messages from the client application
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SYNC_WIDGET_DATA') {
    currentWidgetData = {
      ...currentWidgetData,
      ...event.data.payload,
      updatedAt: new Date().toISOString(),
    };

    // Store in cache for persistent access by widgets
    if (caches) {
      caches.open(WIDGET_CACHE_NAME).then((cache) => {
        const response = new Response(JSON.stringify(currentWidgetData), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-cache',
          },
        });
        cache.put('/api/widgets/data', response);
      });
    }

    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({ success: true, timestamp: currentWidgetData.updatedAt });
    }
  }
});

// Intercept widget data queries
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.pathname === '/api/widgets/data' || url.pathname === '/widget-data.json') {
    event.respondWith(
      new Response(JSON.stringify(currentWidgetData), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=60',
        },
      })
    );
  } else if (url.pathname === '/api/widgets/verse') {
    event.respondWith(
      new Response(JSON.stringify(currentWidgetData.dailyVerse), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        },
      })
    );
  } else if (url.pathname === '/api/widgets/progress') {
    event.respondWith(
      new Response(JSON.stringify(currentWidgetData.thabatProgress), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        },
      })
    );
  } else if (url.pathname === '/api/widgets/prayer') {
    event.respondWith(
      new Response(JSON.stringify(currentWidgetData.nextPrayerCountdown), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        },
      })
    );
  }
});
