/**
 * 영상 기기 저장소 캐시
 *
 * 영상을 <video src="/videos/..."> 로 바로 틀면 브라우저가 조각(Range) 단위로 받고,
 * 큰 파일은 브라우저 캐시에 오래 남지 않아 반복 재생할 때마다 서버에서 다시 받게 된다.
 * (Vercel 전송량이 한 달 수십 GB 나오던 원인)
 *
 * 그래서 처음 한 번만 통째로 받아 Cache Storage에 저장하고,
 * 이후에는 저장본을 blob: 주소로 만들어 재생한다. 서버 전송은 기기당 한 번뿐.
 * Cache Storage를 못 쓰는 환경에서는 원래 주소를 그대로 돌려줘 예전처럼 재생된다.
 */

const CACHE_NAME = "poton-videos-v1";

const ready = new Map<string, string>(); // 경로 → 재생할 주소(blob: 또는 원래 경로)
const pending = new Map<string, Promise<string>>();

function supported() {
  return (
    typeof window !== "undefined" &&
    "caches" in window &&
    window.isSecureContext !== false &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
  );
}

/** 서버의 영상이 바뀌었는지 헤더만(본문 없이) 확인해서, 바뀌었으면 저장본을 지운다. 다음 실행 때 새로 받음. */
function checkForUpdate(cache: Cache, path: string, cached: Response) {
  const oldTag = cached.headers.get("etag");
  if (!oldTag) return;
  fetch(path, { method: "HEAD", cache: "no-store" })
    .then((res) => {
      const newTag = res.ok ? res.headers.get("etag") : null;
      if (newTag && newTag !== oldTag) cache.delete(path);
    })
    .catch(() => {
      // 오프라인이면 다음 기회에
    });
}

async function load(path: string): Promise<string> {
  if (!supported()) return path;

  const cache = await caches.open(CACHE_NAME);
  let res = await cache.match(path);

  if (res) {
    checkForUpdate(cache, path, res);
  } else {
    const net = await fetch(path);
    if (!net.ok || net.status !== 200) return path; // 부분 응답 등은 저장하지 않음
    try {
      await cache.put(path, net.clone());
    } catch {
      // 저장 공간 부족 등: 이번 실행에서만 메모리로 재생
    }
    res = net;
  }

  const blob = await res.blob();
  if (blob.size === 0) return path;
  return URL.createObjectURL(blob);
}

/** 재생할 주소를 돌려준다. 실패하면 원래 경로(네트워크 재생)로 대체. */
export function getVideoUrl(path: string): Promise<string> {
  const done = ready.get(path);
  if (done) return Promise.resolve(done);
  const inflight = pending.get(path);
  if (inflight) return inflight;

  const p = load(path)
    .catch(() => path)
    .then((url) => {
      ready.set(path, url);
      pending.delete(path);
      return url;
    });
  pending.set(path, p);
  return p;
}

/** 저장본이 깨져서 재생이 안 될 때: 지워서 다음 실행 때 새로 받게 한다. */
export function forgetVideo(path: string) {
  if (!supported()) return;
  caches
    .open(CACHE_NAME)
    .then((cache) => cache.delete(path))
    .catch(() => {});
}

/** 재생 목록에서 빠진 영상, 예전 버전 캐시를 정리한다. */
export function pruneVideoCache(keep: string[]) {
  if (!supported()) return;
  caches
    .keys()
    .then((names) =>
      Promise.all(names.filter((n) => n.indexOf("poton-videos-") === 0 && n !== CACHE_NAME).map((n) => caches.delete(n))),
    )
    .then(() => caches.open(CACHE_NAME))
    .then((cache) =>
      cache.keys().then((reqs) =>
        Promise.all(
          reqs.filter((r) => keep.indexOf(new URL(r.url).pathname) === -1).map((r) => cache.delete(r)),
        ),
      ),
    )
    .catch(() => {});
}
