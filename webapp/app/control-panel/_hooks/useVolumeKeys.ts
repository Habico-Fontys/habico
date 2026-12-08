"use client";

import { useEffect, useEffectEvent } from "react";
import { arrowDirection, volumeDirection } from "../_lib/keys";
import type { Direction } from "../_lib/fillLevel";

// Form fields handle arrow keys themselves; stepping here as well would count twice.
function isFormField(target: EventTarget | null) {
  return target instanceof HTMLElement && target.matches("input, textarea, select, [contenteditable]");
}

export function useVolumeKeys(onStep: (direction: Direction) => void) {
  const step = useEffectEvent(onStep);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented) return;
      const direction = volumeDirection(event) ?? (isFormField(event.target) ? null : arrowDirection(event));
      if (direction === null) return;
      event.preventDefault();
      step(direction);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
