import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check for updates immediately and periodically when app stays open
      registration.update().catch(() => {});
      window.setInterval(() => {
        registration.update().catch(() => {});
      }, 5 * 60 * 1000);
    },
  });

  // Re-check for SW updates whenever user brings the installed PWA back to foreground
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      updateSW().catch(() => {});
    }
  });
}

// Generate 512x512 raster PNG data-URL fallback from /app-icon.svg for home-screen install targets
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 512, 512);
      const pngDataUrl = canvas.toDataURL('image/png');
      const appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
      if (appleLink) {
        appleLink.href = pngDataUrl;
      }
      const rasterIcon = document.createElement('link');
      rasterIcon.rel = 'icon';
      rasterIcon.type = 'image/png';
      rasterIcon.sizes = '512x512';
      rasterIcon.href = pngDataUrl;
      document.head.appendChild(rasterIcon);
    } catch {
      // keep SVG icon links if canvas export is unavailable
    }
  };
  img.src = '/app-icon.svg';
}

createRoot(document.getElementById('root')!).render(<App />);
