/**
 * 켜 둔 매장 화면의 자동 업데이트
 *
 * 5분마다 /version.json(수십 바이트)만 받아 지금 화면의 빌드 번호와 비교하고,
 * 새 배포가 있으면 호출·입력이 없는 틈에 화면을 새로고침한다.
 * 오프라인이거나 서버가 오류를 주면 아무것도 하지 않고 지금 화면을 그대로 둔다.
 */
import { useOrderStore } from "./store";

const CHECK_MS = 5 * 60_000;
/** 마지막 조작 뒤 이만큼 조용해야 새로고침 (음성 안내가 끝날 여유) */
const QUIET_MS = 15_000;
/** 새로고침했는데도 예전 화면이면(캐시 등) 이 시간 뒤에야 다시 시도 → 무한 새로고침 방지 */
const RETRY_MS = 60 * 60_000;
const TRIED_KEY = "poton-update-tried";

let lastChange = Date.now();

function idle() {
  const s = useOrderStore.getState();
  return (
    !s.current &&
    s.queue.length === 0 &&
    !s.pendingInput &&
    !s.settingsOpen &&
    !s.clearConfirmation &&
    Date.now() - lastChange >= QUIET_MS
  );
}

async function fetchBuildId(): Promise<string | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data: { id?: unknown } = await res.json();
    return typeof data.id === "string" ? data.id : null;
  } catch {
    return null;
  }
}

function recentlyTried(id: string) {
  try {
    const tried = JSON.parse(window.sessionStorage.getItem(TRIED_KEY) || "null");
    return !!tried && tried.id === id && Date.now() - tried.at < RETRY_MS;
  } catch {
    return false;
  }
}

function reloadWhenIdle(id: string) {
  if (!idle()) {
    window.setTimeout(() => reloadWhenIdle(id), 5_000);
    return;
  }
  try {
    window.sessionStorage.setItem(TRIED_KEY, JSON.stringify({ id, at: Date.now() }));
  } catch {
    // 저장이 안 되는 환경: 반복 새로고침을 막을 수 없으므로 새로고침하지 않음
    return;
  }
  window.location.reload();
}

export function startAutoUpdate() {
  useOrderStore.subscribe(() => {
    lastChange = Date.now();
  });

  let waiting = false;
  const check = async () => {
    if (waiting) return;
    const id = await fetchBuildId();
    if (!id || id === __BUILD_ID__ || recentlyTried(id)) return;
    waiting = true;
    reloadWhenIdle(id);
  };

  window.setInterval(check, CHECK_MS);
  // 인터넷이 다시 연결되면 바로 확인
  window.addEventListener("online", check);
}
