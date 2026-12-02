'use client';

import { useHuidigHuis } from '@/components/HuidigHuisBadge';
import { useProfiel } from '@/components/ProfielProvider';
import type { StoredHouse } from '@/lib/huis';
import { volledigeNaam } from '@/lib/profiel';
import { HuisbaasKaart } from './_components/HuisbaasKaart';
import { MeldingFormulier } from './_components/MeldingFormulier';
import { RecenteMeldingen } from './_components/RecenteMeldingen';
import { useMeldingen } from './_hooks/useMeldingen';

export default function MeldingenPagina() {
  const huis = useHuidigHuis();

  return (
    <main className="mx-auto grid max-w-[1480px] gap-5 px-4 py-8 sm:px-7 lg:px-10">
      <header>
        <h1 className="text-dashboard-ink text-3xl font-extrabold">
          Meldingen<span className="text-habico-orange">.</span>
        </h1>
        <p className="text-habico-blue/75 mt-2 text-sm">{huis.name}</p>
      </header>
      <MeldingenVoorHuis key={huis.id} huis={huis} />
    </main>
  );
}

function MeldingenVoorHuis({ huis }: { huis: StoredHouse }) {
  const { profiel } = useProfiel();
  const { gegevens, bewaarHuisbaas, bewaarMelding } = useMeldingen(huis.id);

  return (
    <>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <MeldingFormulier
          huis={huis.name}
          melder={volledigeNaam(profiel)}
          kamer={profiel.kamer.trim()}
          contactBekend={gegevens.huisbaas !== null}
          onBewaar={bewaarMelding}
        />
        <HuisbaasKaart huisbaas={gegevens.huisbaas} onBewaar={bewaarHuisbaas} />
      </div>
      <RecenteMeldingen meldingen={gegevens.meldingen} huisbaas={gegevens.huisbaas} huis={huis.name} />
    </>
  );
}
