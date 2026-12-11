import { useEffect, useRef, useState } from "react";

/** public/videos 안의 영상. 순서대로 돌고 마지막 다음엔 처음으로 돌아갑니다. */
export const PLAYLIST = [
  "/videos/poton-01.mp4",
  "/videos/poton-02.mp4",
  "/videos/poton-03.mp4",
  "/videos/poton-04.mp4",
];

const next = (index: number) => (index + 1) % PLAYLIST.length;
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
 */
export function VideoLoop() {
  const videoA = useRef<HTMLVideoElement>(null);
  const videoB = useRef<HTMLVideoElement>(null);
  const refs = [videoA, videoB];
  const [slots, setSlots] = useState<[number, number]>([0, next(0)]);
  const [active, setActive] = useState<0 | 1>(0);
  const activeRef = useRef<0 | 1>(0);
  const failures = useRef(0);
  const [allFailed, setAllFailed] = useState(false);

  const advance = (slot: 0 | 1) => {
    if (slot !== activeRef.current) return;
    const other: 0 | 1 = slot === 0 ? 1 : 0;
    activeRef.current = other;
    setActive(other);
    // 방금 끝난 쪽에는 그다음 영상을 미리 넣어 둠
    setSlots((prev) => {
      const copy: [number, number] = [prev[0], prev[1]];
      copy[slot] = next(prev[other]);
      return copy;
    });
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
  }, [active]);

  if (PLAYLIST.length === 0 || allFailed) {
    return <div className="video-fallback" />;
  }

  return (
    <div className="video-loop" aria-hidden="true">
      {refs.map((ref, index) => {
        const slot = index as 0 | 1;
        return (
          <video
            key={slot}
            ref={ref}
            className={slot === active ? "is-active" : ""}
            src={PLAYLIST[slots[slot]]}
            muted
            playsInline
            preload="auto"
            loop={PLAYLIST.length === 1}
            onEnded={() => advance(slot)}
            onError={() => {
              if (slot === activeRef.current) fail(slot);
            }}
          />
        );
      })}
    </div>
  );
}
