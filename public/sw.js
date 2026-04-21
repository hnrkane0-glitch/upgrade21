// QuickCart Service Worker v2.0
const CACHE = 'qc-v2';
const STATIC = [
  '/',
  '/store.html',
  '/assets/js/firebase.js',
  '/assets/js/store-bridge.js',
];

self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE).then(function(c) { return c.addAll(STATIC); })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(e) {
  // Never cache admin pages or Firebase API calls
  var url = e.request.url;
  if (url.includes('/admin/') || url.includes('firebaseio.com') || url.includes('paystack')) {
    e.respondWith(fetch(e.request));
    return;
  }
  // Cache-first for static assets, network-first for HTML
  if (e.request.destination === 'document') {
    e.respondWith(
      fetch(e.request).catch(function() { return caches.match(e.request); })
    );
  } else {
    e.respondWith(
      caches.match(e.request).then(function(r) { return r || fetch(e.request); })
    );
  }
});
