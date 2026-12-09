import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useOrderStore } from "../store";

export function OrderDisplay() {
  const latest = useOrderStore((state) => state.history[state.history.length - 1]);
  const announcement = useOrderStore((state) => state.announcement);
  const numberRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!numberRef.current || !announcement) return;
    gsap.fromTo(
      numberRef.current,
      { y: 20, opacity: 0.25 },
      { y: 0, opacity: 1, duration: 0.65, ease: "power3.out" },
    );
  }, [announcement]);

  return (
    <section className="order-display" aria-live="polite">
      <div className="eyebrow">
        <span className="status-dot" />
        Now serving
      </div>
      <div className="hero-number" ref={numberRef}>
        {latest?.number ?? "—"}
      </div>
      <div className="pickup-copy">
        <p lang="ko">주문하신 메뉴가 준비되었습니다.</p>
        <p>Please collect your order.</p>
      </div>
    </section>
  );
}
