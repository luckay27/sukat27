/* Sukat27 service worker: cache dulu, perbarui di latar belakang */
var CACHE = 'sukat27-v2';
var FILES = ['./', 'index.html', 'patch.js', 'manifest.json', 'logo_green.png',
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

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r).then(function (res) {
        if (res.ok && res.status === 200) c.put(r, res.clone()).catch(function () {});
        return res;
      }).catch(function () { return hit || c.match('index.html'); });
      return hit || net;
    });
  }));
});
