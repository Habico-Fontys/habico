"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  MAX_BIO,
  kleurSleutels,
  standaardProfiel,
  type AvatarKleur,
  type Profiel,
} from "@/lib/profiel";

const STORAGE_KEY = "habico-profiel";

type ProfielContextType = {
  profiel: Profiel;
  geladen: boolean;
  bewaarProfiel: (nieuw: Profiel) => boolean; // true = gelukt
};

const ProfielContext = createContext<ProfielContextType | null>(null);

// Data uit localStorage controleren voordat we hem gebruiken
function leesOpgeslagen(): Profiel | null {
  try {
    const ruw = localStorage.getItem(STORAGE_KEY);
    if (!ruw) return null;
    const data: unknown = JSON.parse(ruw);
    if (typeof data !== "object" || data === null) return null;
    const p = data as Record<string, unknown>;

    const tekst = (waarde: unknown, max: number, terug: string) =>
      typeof waarde === "string" ? waarde.slice(0, max) : terug;

    return {
      voornaam: tekst(p.voornaam, 40, standaardProfiel.voornaam),
      achternaam: tekst(p.achternaam, 60, standaardProfiel.achternaam),
      kamer: tekst(p.kamer, 30, ""),
      bio: tekst(p.bio, MAX_BIO, ""),
      kleur: kleurSleutels.includes(p.kleur as AvatarKleur)
        ? (p.kleur as AvatarKleur)
        : "oranje",
      // Alleen een JPEG die wij zelf hebben gemaakt is toegestaan
      foto:
        typeof p.foto === "string" && p.foto.startsWith("data:image/jpeg;base64,")
          ? p.foto
          : null,
    };
  } catch {
    return null;
  }
}

type AccountName =Pick<Profiel, "voornaam" | "achternaam">;

// A logged-in student gets their name from the database; the demo login keeps the stored profile.
async function fetchAccountName(signal: AbortSignal): Promise<AccountName | null> {
  try {
    const response = await fetch("/api/auth/session", { credentials: "same-origin", signal });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) return null;
    const { kind, firstName, lastName } = data as Record<string, unknown>;
    if (kind !== "student" || typeof firstName !== "string" || typeof lastName !== "string") return null;
    return { voornaam: firstName, achternaam: lastName };
  } catch {
    return null;
  }
}

export function ProfielProvider({ children }: { children: React.ReactNode }) {
  const [storedProfile, setProfiel] = useState<Profiel>(standaardProfiel);
  const [accountName, setAccountName] = useState<AccountName | null>(null);
  const [geladen, setGeladen] = useState(false);
  const profiel = accountName ? { ...storedProfile, ...accountName } : storedProfile;

  useEffect(() => {
    const controller = new AbortController();
    const opgeslagen = leesOpgeslagen();
    if (opgeslagen) setProfiel(opgeslagen);
    fetchAccountName(controller.signal).then((name) => {
      if (controller.signal.aborted) return;
      setAccountName(name);
      setGeladen(true);
    });
    return () => controller.abort();
  }, []);

  function bewaarProfiel(nieuw: Profiel): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nieuw));
    } catch {
      return false; // opslag vol of geblokkeerd
    }
    setProfiel(nieuw);
    return true;
  }

  return (
    <ProfielContext.Provider value={{ profiel, geladen, bewaarProfiel }}>
      {children}
    </ProfielContext.Provider>
  );
}

export function useProfiel() {
  const context = useContext(ProfielContext);
  if (!context) {
    throw new Error("useProfiel moet binnen <ProfielProvider> gebruikt worden");
  }
  return context;
}   