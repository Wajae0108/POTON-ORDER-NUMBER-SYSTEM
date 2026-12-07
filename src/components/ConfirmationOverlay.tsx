import { useOrderStore } from "../store";

export function ConfirmationOverlay() {
  const visible = useOrderStore((state) => state.clearConfirmation);
  if (!visible) return null;

  return (
    <div className="confirmation" role="alertdialog" aria-label="Clear order history confirmation">
      <span>Clear order history?</span>
      <strong>Enter to confirm · Delete to keep</strong>
    </div>
  );
}
