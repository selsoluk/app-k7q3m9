/* سرویس‌ورکر: برنامه بعد از اولین باز شدن بدون اینترنت هم باز می‌شود.
   صفحه‌ی اصلی اول از شبکه گرفته می‌شود (تا نسخه‌ی تازه زود برسد) و اگر شبکه نبود از حافظه خوانده می‌شود. */
var VER = 'kv-v1';
var CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VER).then(function (c) { return Promise.all(CORE.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VER; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function timeout(ms) { return new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); }); }
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.hostname === 'api.github.com') return;               /* هم‌گام‌سازی هیچ‌وقت از حافظه جواب نمی‌گیرد */
  var isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  if (isFont) {                                                  /* فونت: اول حافظه، پشت‌صحنه تازه می‌شود */
    e.respondWith(caches.open(VER).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  if (req.mode === 'navigate' || /(^|\/)(index\.html)?$/.test(url.pathname)) {
    e.respondWith(Promise.race([fetch(req, { cache: 'no-store' }), timeout(4000)]).then(function (r) {
      var copy = r.clone(); caches.open(VER).then(function (c) { c.put('index.html', copy); });
      return r;
    }).catch(function () { return caches.match('index.html').then(function (hit) { return hit || caches.match('./'); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (r) { if (r && r.ok) { var cp = r.clone(); caches.open(VER).then(function (c) { c.put(req, cp); }); } return r; });
  }));
});
