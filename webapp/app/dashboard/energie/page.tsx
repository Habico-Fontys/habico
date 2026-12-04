'use client';

import { useHuidigHuis } from '@/components/HuidigHuisBadge';
import { useLocalization } from '@/components/LocalizationProvider';
import { useState } from 'react';
import { Jaarkeuze } from './_components/Jaarkeuze';
import { Kostenkaart } from './_components/Kostenkaart';
import { Maandvenster } from './_components/Maandvenster';
import { Thermostaatkaart } from './_components/Thermostaatkaart';
import { useEnergie } from './_hooks/useEnergie';

export default function EnergiePagina() {
  const huis = useHuidigHuis();
  const { locale } = useLocalization();
  const { terug, overzicht, verschuif } = useEnergie(huis.id);
  const [gekozenMaand, setGekozenMaand] = useState<string | null>(null);
  const maand = overzicht?.maanden.find(({ begin }) => begin === gekozenMaand);

  return (
    <main className="mx-auto w-full max-w-[1500px] p-4 text-dashboard-ink sm:p-6 lg:p-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="paginakop">
            Energie<span className="text-fire-orange">.</span>
          </h1>
          <p className="mt-2 text-dashboard-muted introductietekst">{huis.name}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-dashboard-border bg-dashboard-surface px-4 py-2 text-xs">
          <span aria-hidden="true" className="size-2 rounded-full bg-fire-orange" />
          Voorbeeldgegevens
        </span>
      </header>
      {overzicht && (
        <div className="grid gap-5">
          <Jaarkeuze jaar={overzicht.jaar} terug={terug} onVerschuif={verschuif} />
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <Kostenkaart soort="stroom" maanden={overzicht.maanden} jaarkosten={overzicht.totaal.stroom} locale={locale} onOpenMaand={setGekozenMaand} />
            <Kostenkaart soort="gas" maanden={overzicht.maanden} jaarkosten={overzicht.totaal.gas} locale={locale} onOpenMaand={setGekozenMaand} />
          </div>
          <Thermostaatkaart graden={overzicht.graden} />
        </div>
      )}
      {maand && <Maandvenster maand={maand} locale={locale} onSluit={() => setGekozenMaand(null)} />}
    </main>
  );
}
