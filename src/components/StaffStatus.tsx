import { useOrderStore } from "../store";

/** 직원용 작은 표시: 입력 중인 번호, 음소거 상태 */
export function StaffStatus() {
  const pending = useOrderStore((state) => state.pendingInput);
  const muted = useOrderStore((state) => state.muted);

  return (
    <div className="staff-status">
      {pending && (
        <div className="staff-pill is-input">
          <span>입력</span>
          <strong>{("000" + pending).slice(-3)}</strong>
          <small>Enter 호출 · . 지우기</small>
        </div>
      )}
      {muted && <div className="staff-pill">음소거 중 · M</div>}
    </div>
  );
}
