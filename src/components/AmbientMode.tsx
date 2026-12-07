import { useEffect } from "react";
import { useOrderStore } from "../store";

export function AmbientMode() {
  useEffect(() => {
    const check = window.setInterval(() => {
      const state = useOrderStore.getState();
      if (!state.isAmbient && Date.now() - state.lastActivity >= 60_000) state.setAmbient(true);
    }, 2_000);
    return () => window.clearInterval(check);
  }, []);

  return null;
}
