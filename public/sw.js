// This service worker immediately unregisters itself and all others.
// It replaces the broken one left behind by vite-plugin-pwa.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => {
  self.registration.unregister();
});
