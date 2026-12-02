"use client";

import { useEffect, useState } from "react";
import {
  isLaatsteMeting,
  METING_URL,
  volgendeVulgraad,
  type LaatsteMeting,
} from "../_lib/meting";

const VERVERS_MS = 1000;

export type LiveMeting = {
  meting: LaatsteMeting | null;
  vulgraad: number | null;
};

export function useLaatsteMeting(): LiveMeting {
  const [live, setLive] = useState<LiveMeting>({ meting: null, vulgraad: null });

  useEffect(() => {
    let actief = true;
    async function ophalen() {
      try {
        const antwoord = await fetch(METING_URL, { cache: "no-store" });
        const data: unknown = antwoord.ok ? await antwoord.json() : null;
        if (!actief || !isLaatsteMeting(data)) return;
        setLive((vorige) => ({
          meting: data,
          vulgraad: volgendeVulgraad(vorige.vulgraad, data),
        }));
      } catch {
        // The next poll tries again.
      }
    }
    ophalen();
    const timer = window.setInterval(ophalen, VERVERS_MS);
    return () => {
      actief = false;
      window.clearInterval(timer);
    };
  }, []);

  return live;
}
