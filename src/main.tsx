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
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch((err) => {
        console.warn('ServiceWorker registration notice:', err);
      });
  });
}


