// Poton number 서비스 워커: 네트워크 우선, 끊기면 마지막으로 받은 화면을 보여줍니다.
// CACHE 이름을 바꿔 배포하면, 켜져 있는 매장 화면이 스스로 새로고침해 새 코드를 받습니다.
var CACHE = 'poton-number-v4';

// 설치될 때 이미 동작 중인 예전 서비스 워커가 있었는지 = 켜져 있던 화면을 새 버전으로 바꾸는 중인지
var replacingOld = false;

self.addEventListener('install', function () {
  replacingOld = !!self.registration.active;
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  var upgraded = replacingOld;
  event.waitUntil(
    caches.keys().then(function (keys) {
      // 화면 캐시의 예전 버전만 지움 (영상 저장본 poton-videos-* 는 건드리지 않음)
      var old = keys.filter(function (k) { return k !== CACHE && k.indexOf('poton-number-') === 0; });
      if (old.length > 0) upgraded = true;
      return Promise.all(old.map(function (k) { return caches.delete(k); }));
    })
      .then(function () { return self.clients.claim(); })
      .then(function () {
        if (!upgraded) return;
        // 켜 둔 채로 오래 돌던 화면도 새 코드를 쓰도록 다시 불러오기 (원격 재시작)
        return self.clients.matchAll({ type: 'window' }).then(function (clients) {
          clients.forEach(function (client) {
            if (typeof client.navigate === 'function') client.navigate(client.url);
          });
        });
      })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  var url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // 영상은 부분 요청(Range)을 쓰므로 서비스 워커가 건드리지 않고 브라우저 캐시에 맡김
  if (url.pathname.indexOf('/videos/') === 0 || req.headers.has('range')) return;
  // 새 버전 확인용 파일은 저장본을 쓰지 않음 (오프라인이면 그냥 실패해야 함)
  if (url.pathname === '/version.json') return;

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
