"use client";

import { Card } from "@/components/Card";
import { useLaatsteMeting } from "@/app/dashboard/afval/_hooks/useLaatsteMeting";
import { formatLaatstActief } from "@/app/dashboard/afval/_lib/meting";
import { useMockVulgraad } from "../_hooks/useMockVulgraad";
import { useVolumeKeys } from "../_hooks/useVolumeKeys";
import { VulgraadBediening } from "./VulgraadBediening";
import { VulgraadMeter } from "./VulgraadMeter";

export function Controlepaneel({ beginVulgraad }: { beginVulgraad: number }) {
  const { vulgraad, status, zet, stap } = useMockVulgraad(beginVulgraad);
  const live = useLaatsteMeting();
  useVolumeKeys(stap);

  return (
    <main className="bg-habico-landing min-h-screen px-4 py-8 sm:py-16">
      <Card variant="compact" className="mx-auto max-w-lg">
        <h1 className="text-dashboard-ink text-2xl font-bold">Controlepaneel</h1>
        <p className="text-dashboard-muted mt-1 text-sm">Mock vulgraad van de prullenbak</p>
        <div className="mt-8">
          <VulgraadMeter vulgraad={vulgraad} status={status} />
        </div>
        <VulgraadBediening vulgraad={vulgraad} onStap={stap} onZet={zet} />
        <p className="text-dashboard-muted mt-8 text-sm">
          Dashboard toont nu {live.meting?.vulgraad ?? "–"}% (
          {formatLaatstActief(live.meting?.leeftijdSeconden ?? null)}). Een meting van het apparaat
          overschrijft deze waarde.
        </p>
        <p className="text-dashboard-muted mt-2 text-sm">
          Volumeknoppen of pijltjes omhoog/omlaag: {"±"}10%. Niet elke telefoonbrowser geeft de volumeknoppen door.
        </p>
      </Card>
    </main>
  );
}
