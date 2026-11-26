import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

import { Capacitor } from '@capacitor/core';
import { getOfflineDB } from './lib/offlineDatabase';

createRoot(document.getElementById('root')!).render(<App />);

// Initialize IndexedDB offline cache on startup
if (typeof window !== 'undefined') {
  getOfflineDB().catch(() => {});
}

// Register Service Worker for PWA on Web only in production (bypassed on native Android and dev mode)
if (
  typeof window !== 'undefined' &&
  import.meta.env.PROD &&
  !Capacitor.isNativePlatform() &&
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  !window.location.hostname.includes('run.app') &&
  !window.location.hostname.includes('localhost')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch((err) => {
        console.warn('ServiceWorker registration notice:', err);
      });
  });
} else if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  // In development, preview, or native environments, unregister any stale service workers
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister().catch(() => {});
    }
  }).catch(() => {});
  if ('caches' in window) {
    caches.keys().then((keys) => {
      for (const key of keys) {
        if (key.startsWith('thabat-static-')) {
          caches.delete(key).catch(() => {});
        }
      }
    }).catch(() => {});
  }
}


