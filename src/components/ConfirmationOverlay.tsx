import { useOrderStore } from "../store";

export function ConfirmationOverlay() {
  const visible = useOrderStore((state) => state.clearConfirmation);
  if (!visible) return null;

  return (
    <div className="confirm" role="alertdialog" aria-label="호출 기록 삭제 확인">
      <span>호출 기록을 모두 지울까요?</span>
      <strong>Enter 삭제 · . 취소</strong>
    </div>
  );
}
