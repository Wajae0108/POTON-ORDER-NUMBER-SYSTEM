import { AmbientMode } from "./components/AmbientMode";
import { AudioController } from "./components/AudioController";
import { CalledNumbersBoard } from "./components/CalledNumbersBoard";
import { ConfirmationOverlay } from "./components/ConfirmationOverlay";
import { KeyboardController } from "./components/KeyboardController";
import { OrderDisplay } from "./components/OrderDisplay";
import { OrderHistory } from "./components/OrderHistory";
import { SettingsOverlay } from "./components/SettingsOverlay";
import { useOrderStore } from "./store";

export default function App() {
  const pending = useOrderStore((state) => state.pendingInput);
  const isAmbient = useOrderStore((state) => state.isAmbient);
  const theme = useOrderStore((state) => state.theme);

  return (
    <main
      className={`installation theme-${theme} ${isAmbient ? "is-ambient" : ""}`}
      data-theme={theme}
    >
      <KeyboardController />
      <AudioController />
      <AmbientMode />

      <header className="topbar">
        <div className="wordmark" aria-label="Poton Coffee">
          POTON<span className="wordmark-dot">●</span>
          {theme === "christmas" && <span className="holiday-tag">Christmas Edition</span>}
        </div>
        <div className="topbar-center">
          {pending ? (
            <span className="keypad-feedback">Input / {pending.padStart(3, "0")}</span>
          ) : (
            <span>POTON COFFEE</span>
          )}
        </div>
        <div className="experience">
          <span>{theme === "christmas" ? "Holiday pickup" : "Order experience"}</span>
          <span className="edition">{theme === "christmas" ? "Winter 25" : "Edition 01"}</span>
        </div>
      </header>

      <div className="composition">
        <OrderDisplay />
        <CalledNumbersBoard />
      </div>

      <OrderHistory />
      <ConfirmationOverlay />
      <SettingsOverlay />
    </main>
  );
}
