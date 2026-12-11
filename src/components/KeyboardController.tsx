import { useEffect } from "react";
import { useOrderStore } from "../store";

function enterFullscreen() {
  const root = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => void;
  };
  const doc = document as Document & { webkitFullscreenElement?: Element };
  if (document.fullscreenElement || doc.webkitFullscreenElement) return;
  try {
    if (root.requestFullscreen) void root.requestFullscreen().catch(() => {});
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
  } catch {
    // 전체 화면을 지원하지 않는 브라우저
  }
}

export function KeyboardController() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      const state = useOrderStore.getState();
      const code = event.code || "";
      const digit = code.indexOf("Numpad") === 0 ? code.replace("Numpad", "") : event.key;

      if (/^[0-9]$/.test(digit)) {
        event.preventDefault();
        state.appendDigit(digit);
        return;
      }

      if (event.key === "Enter" || code === "NumpadEnter") {
        event.preventDefault();
        if (state.clearConfirmation) state.confirmClear();
        else state.submit();
        return;
      }

      if (event.key === "Backspace") {
        event.preventDefault();
        state.backspace();
      } else if (event.key === "Delete" || code === "NumpadDecimal") {
        event.preventDefault();
        if (state.clearConfirmation) state.cancelClear();
        else state.clearInput();
      } else if (event.key === "-" || code === "NumpadSubtract") {
        event.preventDefault();
        state.cancelLatest();
      } else if (event.key === "*" || code === "NumpadMultiply") {
        event.preventDefault();
        state.requestClear();
      } else if (event.key === "+" || code === "NumpadAdd" || event.key === "Escape") {
        // 지금 떠 있는 팝업 바로 닫기
        event.preventDefault();
        if (state.settingsOpen) state.toggleSettings();
        else state.dismissCurrent();
      } else if (event.key === "F10") {
        event.preventDefault();
        state.toggleSettings();
      } else if (event.key && event.key.toLowerCase() === "m") {
        state.setMuted(!state.muted);
      } else if (event.key === "F11") {
        event.preventDefault();
        enterFullscreen();
      }
    };

    // 태블릿: 화면을 한 번 터치하면 전체 화면으로
    const onPointerDown = () => enterFullscreen();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return null;
}
