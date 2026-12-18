const C = 'finanzas-v1';
const FILES = ['./', 'index.html', 'styles.css', 'js/finance.js', 'js/app.js', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
