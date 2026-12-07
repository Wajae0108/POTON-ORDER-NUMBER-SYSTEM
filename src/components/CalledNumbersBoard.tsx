import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useOrderStore } from "../store";

export function CalledNumbersBoard() {
  const history = useOrderStore((state) => state.history);
  const announcement = useOrderStore((state) => state.announcement);
  const theme = useOrderStore((state) => state.theme);
  const recent = history.slice(-6).reverse();
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!announcement || !boardRef.current) return;
    const latest = boardRef.current.querySelector(".called-number.is-latest");
    if (!latest) return;
    gsap.fromTo(
      latest,
      { y: -26, opacity: 0, scale: 0.97 },
      { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: "power3.out" },
    );
  }, [announcement]);

  return (
    <section className="called-board" aria-label="Called order numbers">
      <div className="called-board-head">
        <span>{theme === "christmas" ? "Holiday pickup list" : "Live pickup board"}</span>
        <span>Ready · {recent.length.toString().padStart(2, "0")}</span>
      </div>

      <div className="called-number-list" ref={boardRef}>
        {recent.length ? (
          recent.map((order, index) => (
            <article className={`called-number ${index === 0 ? "is-latest" : ""}`} key={order.id}>
              <div className="called-number-meta">
                <span>{index === 0 ? "Now" : `Previous ${index.toString().padStart(2, "0")}`}</span>
                <span>{index === 0 ? "Pickup ready" : "Called"}</span>
              </div>
              <span className="called-sequence" aria-hidden="true">
                {(index + 1).toString().padStart(2, "0")}
              </span>
              <span className="called-card-mark" aria-hidden="true" />
              <strong>{order.number}</strong>
            </article>
          ))
        ) : (
          <div className="called-board-empty">
            <span>Waiting for orders</span>
            <strong>—</strong>
          </div>
        )}
      </div>
    </section>
  );
}
