import { useOrderStore } from "../store";

/** 팝업을 놓친 손님을 위해 최근 호출 번호를 화면 아래에 계속 보여 줍니다. */
export function RecentCalls() {
  const history = useOrderStore((state) => state.history);
  const recent = history.slice(-5).reverse();
  if (recent.length === 0) return null;

  return (
    <aside className="recent" aria-label="최근 호출 번호">
      <div className="recent-label">
        <span>Ready</span>
        <small>준비 완료</small>
      </div>
      <ol className="recent-list">
        {recent.map((order, index) => (
          <li key={order.id} className={index === 0 ? "is-latest" : ""}>
            {order.number}
          </li>
        ))}
      </ol>
    </aside>
  );
}
