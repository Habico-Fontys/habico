"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

export function useOplopendeWaarde(doel: number, duurMs: number) {
  const minderBeweging = useReducedMotion();
  const getoond = useRef(0);
  const [waarde, setWaarde] = useState(0);

  useEffect(() => {
    if (minderBeweging) {
      getoond.current = doel;
      return;
    }
    let frame = 0;
    const start = performance.now();
    const vanaf = getoond.current;
    function stap(nu: number) {
      const voortgang = Math.min((nu - start) / duurMs, 1);
      getoond.current = vanaf + (doel - vanaf) * (1 - Math.pow(1 - voortgang, 3));
      setWaarde(getoond.current);
      if (voortgang < 1) frame = requestAnimationFrame(stap);
    }
    frame = requestAnimationFrame(stap);
    return () => cancelAnimationFrame(frame);
  }, [doel, duurMs, minderBeweging]);

  return minderBeweging ? doel : waarde;
}
