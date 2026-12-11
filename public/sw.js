// Poton number 서비스 워커: 네트워크 우선, 끊기면 마지막으로 받은 화면을 보여줍니다.
var CACHE = 'poton-number-v2';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  var url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // 영상은 부분 요청(Range)을 쓰므로 서비스 워커가 건드리지 않고 브라우저 캐시에 맡김
  if (url.pathname.indexOf('/videos/') === 0 || req.headers.has('range')) return;

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || (req.mode === 'navigate' ? caches.match('/') : undefined) || Response.error();
        });
      })
  );
});
