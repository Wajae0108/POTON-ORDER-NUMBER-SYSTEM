import { useOrderStore } from "../store";

export function OrderHistory() {
  const history = useOrderStore((state) => state.history);
  const recent = history.slice(-5);

  return (
    <footer className="order-history">
      <div className="history-label">
        <span>Recent calls</span>
        <span className="history-rule" />
      </div>
      <div className="history-numbers">
        {recent.length ? (
          recent.map((order, index) => (
            <span className={index === recent.length - 1 ? "is-current" : ""} key={order.id}>
              {order.number}
            </span>
          ))
        ) : (
          <span className="history-empty">Ready for first call</span>
        )}
      </div>
      <div className="footer-mark">POTON COFFEE</div>
    </footer>
  );
}
