"use client";

import { useEffect, useEffectEvent } from "react";
import { pijlRichting, volumeRichting } from "../_lib/toetsen";
import type { Richting } from "../_lib/vulgraad";

// Form fields handle arrow keys themselves; stepping here as well would count twice.
function isInvoerveld(target: EventTarget | null) {
  return target instanceof HTMLElement && target.matches("input, textarea, select, [contenteditable]");
}

export function useVolumeKeys(onStap: (richting: Richting) => void) {
  const stap = useEffectEvent(onStap);

  useEffect(() => {
    function opToets(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented) return;
      const richting = volumeRichting(event) ?? (isInvoerveld(event.target) ? null : pijlRichting(event));
      if (richting === null) return;
      event.preventDefault();
      stap(richting);
    }
    window.addEventListener("keydown", opToets);
    return () => window.removeEventListener("keydown", opToets);
  }, []);
}
