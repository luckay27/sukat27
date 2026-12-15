/* Sukat27 service worker v3: online = selalu versi terbaru, offline = dari cache */
var CACHE = 'sukat27-v4';
var FILES = ['./', 'index.html', 'patch.js', 'ux.css', 'manifest.json', 'logo_green.png',
  'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/Sortable.min.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

function timeout(ms) { return new Promise(function (_, rej) { setTimeout(rej, ms); }); }

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    Promise.race([fetch(r), timeout(3000)]).then(function (res) {
      if (res.ok && res.status === 200) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(r, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
    })
  );
});
