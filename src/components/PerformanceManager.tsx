import { useEffect, useState } from "react";
import { useOrderStore } from "../store";

export function useRenderProfile() {
  const mode = useOrderStore((state) => state.performanceMode);
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    if (mode !== "auto") {
      setLowPower(mode === "efficient");
      return;
    }
    const cores = navigator.hardwareConcurrency || 4;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLowPower(cores <= 4 || reducedMotion);
  }, [mode]);

  return {
    lowPower,
    dpr: lowPower ? ([0.75, 1] as [number, number]) : ([1, 1.5] as [number, number]),
    shadows: !lowPower,
  };
}

export function PerformanceManager({ lowPower }: { lowPower: boolean }) {
  return <div className="performance-status">{lowPower ? "ECO / 30" : "LIVE / 60"}</div>;
}
