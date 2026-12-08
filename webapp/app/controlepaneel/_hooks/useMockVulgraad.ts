"use client";

import { useRef, useState } from "react";
import { begrensVulgraad, MOCK_VULGRAAD_URL, stapVulgraad, type Richting } from "../_lib/vulgraad";

export type Opslagstatus = "opgeslagen" | "opslaan" | "fout";

async function verstuur(vulgraad: number) {
  try {
    const antwoord = await fetch(MOCK_VULGRAAD_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vulgraad }),
    });
    return antwoord.ok;
  } catch {
    return false;
  }
}

// One request at a time, always ending on the newest value: rapid presses or a dragged slider skip
// intermediate values instead of racing each other into the database.
export function useMockVulgraad(begin: number) {
  const [vulgraad, setVulgraad] = useState(begin);
  const [status, setStatus] = useState<Opslagstatus>("opgeslagen");
  const doel = useRef(begin);
  const bezig = useRef(false);

  async function spoel() {
    if (bezig.current) return;
    bezig.current = true;
    let verstuurd: number | null = null;
    let gelukt = true;
    while (gelukt && verstuurd !== doel.current) {
      verstuurd = doel.current;
      gelukt = await verstuur(verstuurd);
    }
    bezig.current = false;
    setStatus(gelukt ? "opgeslagen" : "fout");
  }

  function zet(waarde: number) {
    doel.current = begrensVulgraad(waarde);
    setVulgraad(doel.current);
    setStatus("opslaan");
    void spoel();
  }

  return { vulgraad, status, zet, stap: (richting: Richting) => zet(stapVulgraad(doel.current, richting)) };
}
