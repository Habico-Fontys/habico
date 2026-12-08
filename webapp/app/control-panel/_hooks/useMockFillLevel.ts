"use client";

import { useRef, useState } from "react";
import { clampFillLevel, MOCK_FILL_LEVEL_URL, stepFillLevel, type Direction } from "../_lib/fillLevel";

export type SaveStatus = "saved" | "saving" | "error";

async function send(fillLevel: number) {
  try {
    const response = await fetch(MOCK_FILL_LEVEL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fillLevel }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// One request at a time, always ending on the newest value: rapid presses or a dragged slider skip
// intermediate values instead of racing each other into the database.
export function useMockFillLevel(initial: number) {
  const [fillLevel, setFillLevel] = useState(initial);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const target = useRef(initial);
  const busy = useRef(false);

  async function flush() {
    if (busy.current) return;
    busy.current = true;
    let sent: number | null = null;
    let ok = true;
    while (ok && sent !== target.current) {
      sent = target.current;
      ok = await send(sent);
    }
    busy.current = false;
    setStatus(ok ? "saved" : "error");
  }

  function set(value: number) {
    target.current = clampFillLevel(value);
    setFillLevel(target.current);
    setStatus("saving");
    void flush();
  }

  return { fillLevel, status, set, step: (direction: Direction) => set(stepFillLevel(target.current, direction)) };
}
