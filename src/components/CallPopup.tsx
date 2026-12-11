import { useEffect, useRef, useState } from "react";
import { useOrderStore } from "../store";

/** 팝업 표시 시간 (대기 중인 호출이 있으면 조금 짧게) */
const SHOW_MS = 9_000;
const SHOW_MS_BUSY = 6_500;
const LEAVE_MS = 450;

export function CallPopup() {
  const current = useOrderStore((state) => state.current);
  const waiting = useOrderStore((state) => state.queue.length);
  const dismiss = useOrderStore((state) => state.dismissCurrent);
  // 어느 호출이 퇴장 중인지 nonce로 기억 (다음 호출이 이전 상태를 물려받지 않도록)
  const [leavingNonce, setLeavingNonce] = useState(0);
  const nonce = current ? current.nonce : 0;
  const leaving = nonce !== 0 && leavingNonce === nonce;
  // 표시 시간은 팝업이 뜨는 순간에 정하고, 떠 있는 동안 대기열이 바뀌어도 그대로 유지
  const plan = useRef({ nonce: 0, duration: SHOW_MS });
  if (plan.current.nonce !== nonce) {
    plan.current = { nonce, duration: waiting > 0 ? SHOW_MS_BUSY : SHOW_MS };
  }
  const duration = plan.current.duration;

  useEffect(() => {
    if (!nonce) return;
    const leaveTimer = window.setTimeout(() => setLeavingNonce(nonce), duration - LEAVE_MS);
    const doneTimer = window.setTimeout(dismiss, duration);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
    // 같은 호출이 떠 있는 동안 대기열이 늘어도 타이머를 다시 시작하지 않음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  if (!current) return null;

  const spoken = String(parseInt(current.order.number, 10) || current.order.number);

  return (
    <div className="call-layer" role="alert" aria-live="assertive">
      <section
        key={current.nonce}
        className={`call-card ${leaving ? "is-leaving" : "is-entering"}`}
        aria-label={`${spoken}번 고객님, 음료가 준비되었습니다`}
      >
        <div className="call-frame">
          <header className="call-head">
            <span className="call-brand">
              POTON<span className="call-brand-dot">●</span>
            </span>
            <span className="call-tag">{current.recalled ? "Recall · 다시 안내" : "Pickup ready"}</span>
          </header>

          <div className="call-label">Order No.</div>
          <div className="call-number">{current.order.number}</div>

          <p className="call-ko">
            <strong>{spoken}번 고객님,</strong> 음료가 준비되었습니다
          </p>
          <p className="call-en">Your drink is ready. Please pick it up at the counter.</p>
        </div>

        <footer className="call-band">
          <span>픽업대에서 음료를 받아 주세요</span>
          {waiting > 0 && <span className="call-waiting">다음 호출 {waiting}건</span>}
        </footer>
        <div className="call-timer" style={{ animationDuration: `${duration}ms` }} />
      </section>
    </div>
  );
}
