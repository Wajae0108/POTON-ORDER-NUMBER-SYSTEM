import { useEffect, useRef, useState } from "react";
import { forgetVideo, getVideoUrl, pruneVideoCache } from "../videoCache";

/** public/videos 안의 영상. 순서대로 돌고 마지막 다음엔 처음으로 돌아갑니다. */
export const PLAYLIST = [
  "/videos/poton-01.mp4",
  "/videos/poton-02.mp4",
  "/videos/poton-03.mp4",
  "/videos/poton-04.mp4",
];

/** 영상이 이 시간 동안 멈춰 있으면(네트워크 끊김 등) 다음 영상으로 넘어감 */
const STALL_MS = 20_000;

function safePlay(video: HTMLVideoElement | null) {
  if (!video) return;
  try {
    const result = video.play();
    // 자동재생이 막히면 첫 키 입력/터치 때 다시 시도
    if (result && typeof result.catch === "function") {
      result.catch(() => {
        const retry = () => {
          window.removeEventListener("keydown", retry);
          window.removeEventListener("pointerdown", retry);
          safePlay(video);
        };
        window.addEventListener("keydown", retry);
        window.addEventListener("pointerdown", retry);
      });
    }
  } catch {
    // 아주 오래된 브라우저: 무시
  }
}

/**
 * 영상 두 개를 번갈아 쓰며 끝날 때마다 다음 영상으로 크로스페이드합니다.
 * 대기 중인 쪽에 다음 영상을 미리 불러 두어 전환이 끊기지 않습니다.
 *
 * 영상은 기기 저장소(videoCache)에 한 번만 받아 두고 거기서 재생합니다.
 * 첫 실행 때 아직 다 받지 못한 영상은 건너뛰고, 받아 둔 영상만 돌립니다.
 */
export function VideoLoop() {
  const videoA = useRef<HTMLVideoElement>(null);
  const videoB = useRef<HTMLVideoElement>(null);
  const refs = [videoA, videoB];
  /** 재생 목록 순서대로, 준비된 재생 주소(blob: 또는 원래 경로). 아직이면 undefined */
  const [urls, setUrls] = useState<(string | undefined)[]>(() => PLAYLIST.map(() => undefined));
  const [cur, setCur] = useState(0); // 지금 재생 중인 영상 번호
  const [active, setActive] = useState<0 | 1>(0);
  const activeRef = useRef<0 | 1>(0);
  const failures = useRef(0);
  const [allFailed, setAllFailed] = useState(false);

  // 다음에 틀 영상: cur 다음부터 준비된 첫 영상 (없으면 지금 영상 반복)
  let upcoming = cur;
  for (let k = 1; k <= PLAYLIST.length; k++) {
    const i = (cur + k) % PLAYLIST.length;
    if (urls[i]) {
      upcoming = i;
      break;
    }
  }
  const slotIndex: [number, number] = active === 0 ? [cur, upcoming] : [upcoming, cur];
  const activeSrc = urls[cur];

  // setTimeout 등 나중에 실행되는 코드가 최신 값을 보도록
  const live = useRef({ cur, upcoming });
  useEffect(() => {
    live.current = { cur, upcoming };
  });

  // 영상을 하나씩 순서대로 기기에 받아 둠 (이미 받아 둔 건 바로 끝남)
  useEffect(() => {
    let cancelled = false;
    pruneVideoCache(PLAYLIST);
    (async () => {
      for (let i = 0; i < PLAYLIST.length; i++) {
        const url = await getVideoUrl(PLAYLIST[i]);
        if (cancelled) return;
        setUrls((prev) => {
          const copy = prev.slice();
          copy[i] = url;
          return copy;
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const advance = (slot: 0 | 1) => {
    if (slot !== activeRef.current) return;
    const { cur: now, upcoming: nextIndex } = live.current;
    if (nextIndex === now) {
      // 다른 영상이 아직 준비 안 됨 → 지금 영상을 처음부터 다시
      const video = refs[slot].current;
      if (video) {
        try {
          video.currentTime = 0;
        } catch {
          // 무시
        }
        safePlay(video);
      }
      return;
    }
    const other: 0 | 1 = slot === 0 ? 1 : 0;
    activeRef.current = other;
    setActive(other);
    setCur(nextIndex);
  };

  const fail = (slot: 0 | 1) => {
    failures.current += 1;
    if (failures.current > PLAYLIST.length * 3) {
      setAllFailed(true);
      return;
    }
    window.setTimeout(() => advance(slot), 1000);
  };

  // 활성 영상 재생 + 멈춤 감시
  useEffect(() => {
    if (!activeSrc) return; // 아직 받는 중
    const slot = active;
    const video = refs[slot].current;
    if (!video) return;
    if (video.error) {
      // 미리 불러오다 이미 실패한 영상이면 건너뜀
      fail(slot);
      return;
    }
    try {
      video.currentTime = 0;
    } catch {
      // 메타데이터 로딩 전이면 무시
    }
    safePlay(video);

    let lastTime = -1;
    let lastChange = Date.now();
    const timer = window.setInterval(() => {
      if (video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        lastChange = Date.now();
        if (video.currentTime > 1) failures.current = 0;
      } else if (Date.now() - lastChange > STALL_MS) {
        window.clearInterval(timer);
        fail(slot);
      }
    }, 2000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, activeSrc]);

  if (PLAYLIST.length === 0 || allFailed) {
    return <div className="video-fallback" />;
  }

  return (
    <div className="video-loop" aria-hidden="true">
      {refs.map((ref, index) => {
        const slot = index as 0 | 1;
        const playlistIndex = slotIndex[slot];
        return (
          <video
            key={slot}
            ref={ref}
            className={slot === active ? "is-active" : ""}
            src={urls[playlistIndex]}
            muted
            playsInline
            preload="auto"
            loop={PLAYLIST.length === 1}
            onEnded={() => advance(slot)}
            onError={() => {
              if (slot !== activeRef.current) return;
              // 저장본이 깨졌으면 지워서 다음 실행 때 새로 받게 함
              if (urls[playlistIndex]?.indexOf("blob:") === 0) forgetVideo(PLAYLIST[playlistIndex]);
              fail(slot);
            }}
          />
        );
      })}
    </div>
  );
}
