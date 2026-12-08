"use client";

import { useRef, useState } from "react";
import { METING_URL, type LaatsteMeting } from "@/app/dashboard/afval/_lib/meting";
import { clampFillLevel, stepFillLevel, type Direction } from "../_lib/fillLevel";

export type SaveStatus = "saved" | "saving" | "error";

async function send(fillLevelPercent: number, weightGrams: number | null) {
  try {
    const response = await fetch(METING_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fillLevelPercent, weightGrams, lidOpen: false }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Shows the latest measurement until the first change. One request at a time, always ending on the
// newest value: rapid presses or a dragged slider skip intermediate values instead of racing each other.
export function useMockFillLevel(latest: LaatsteMeting | null) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const target = useRef<number | null>(null);
  const busy = useRef(false);
  const fillLevel = chosen ?? clampFillLevel(latest?.vulgraad ?? 0);

  async function flush() {
    if (busy.current) return;
    busy.current = true;
    let sent: number | null = null;
    let ok = true;
    while (ok && sent !== target.current && target.current !== null) {
      sent = target.current;
      ok = await send(sent, latest?.gewichtGram ?? null);
    }
    busy.current = false;
    setStatus(ok ? "saved" : "error");
  }

  function set(value: number) {
    target.current = clampFillLevel(value);
    setChosen(target.current);
    setStatus("saving");
    void flush();
  }

  return { fillLevel, status, set, step: (direction: Direction) => set(stepFillLevel(target.current ?? fillLevel, direction)) };
}
