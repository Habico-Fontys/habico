"use client";

import { Card } from "@/components/Card";
import { useLaatsteMeting } from "@/app/dashboard/afval/_hooks/useLaatsteMeting";
import { formatLaatstActief } from "@/app/dashboard/afval/_lib/meting";
import { useMockFillLevel } from "../_hooks/useMockFillLevel";
import { useVolumeKeys } from "../_hooks/useVolumeKeys";
import { FillLevelControls } from "./FillLevelControls";
import { FillLevelMeter } from "./FillLevelMeter";

export function ControlPanel({ initialFillLevel }: { initialFillLevel: number }) {
  const { fillLevel, status, set, step } = useMockFillLevel(initialFillLevel);
  const live = useLaatsteMeting();
  useVolumeKeys(step);

  return (
    <main className="bg-habico-landing min-h-screen px-4 py-8 sm:py-16">
      <Card variant="compact" className="mx-auto max-w-lg">
        <h1 className="text-dashboard-ink text-2xl font-bold">Control panel</h1>
        <p className="text-dashboard-muted mt-1 text-sm">Mock fill level of the bin</p>
        <div className="mt-8">
          <FillLevelMeter fillLevel={fillLevel} status={status} />
        </div>
        <FillLevelControls fillLevel={fillLevel} onStep={step} onSet={set} />
        <p className="text-dashboard-muted mt-8 text-sm">
          Dashboard currently shows {live.meting?.vulgraad ?? "–"}% (
          {formatLaatstActief(live.meting?.leeftijdSeconden ?? null)}). A measurement from the device
          overwrites this value.
        </p>
        <p className="text-dashboard-muted mt-2 text-sm">
          Volume keys or arrow up/down: {"±"}10%. Not every phone browser passes the volume keys through.
        </p>
      </Card>
    </main>
  );
}
