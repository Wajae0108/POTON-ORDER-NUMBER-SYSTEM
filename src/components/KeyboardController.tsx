import { useEffect } from "react";
import { useOrderStore } from "../store";

export function KeyboardController() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      const state = useOrderStore.getState();
      const digit = event.code.startsWith("Numpad") ? event.code.replace("Numpad", "") : event.key;

      if (/^[0-9]$/.test(digit)) {
        event.preventDefault();
        state.appendDigit(digit);
        return;
      }

      if (event.key === "Enter" || event.code === "NumpadEnter") {
        event.preventDefault();
        if (state.clearConfirmation) state.confirmClear();
        else state.submit();
        return;
      }

      if (event.key === "Backspace") {
        event.preventDefault();
        state.backspace();
      } else if (event.key === "Delete" || event.code === "NumpadDecimal") {
        event.preventDefault();
        if (state.clearConfirmation) state.cancelClear();
        else state.clearInput();
      } else if (event.key === "-" || event.code === "NumpadSubtract") {
        event.preventDefault();
        state.cancelLatest();
      } else if (event.key === "*" || event.code === "NumpadMultiply") {
        event.preventDefault();
        state.requestClear();
      } else if (event.key === "F10") {
        event.preventDefault();
        state.toggleSettings();
      } else if (event.key.toLowerCase() === "m") {
        state.setMuted(!state.muted);
      } else if (event.key === "/" || event.code === "NumpadDivide") {
        event.preventDefault();
        state.toggleTheme();
      } else if (event.key.toLowerCase() === "c") {
        state.toggleTheme();
      } else if (event.key === "F11" && document.fullscreenEnabled && !document.fullscreenElement) {
        event.preventDefault();
        void document.documentElement.requestFullscreen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
