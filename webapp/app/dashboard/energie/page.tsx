'use client';

import { useHuidigHuis } from '@/components/HuidigHuisBadge';
import { Periodekeuze } from './_components/Periodekeuze';
import { Thermostaatkaart } from './_components/Thermostaatkaart';
import { Verbruikskaart } from './_components/Verbruikskaart';
import { useEnergie } from './_hooks/useEnergie';

export default function EnergiePagina() {
  const huis = useHuidigHuis();
  const { periode, terug, bereik, metingen, selecteerPeriode, verschuif } = useEnergie(huis.id);

  return (
    <main className="mx-auto grid max-w-[1480px] gap-5 px-4 py-8 sm:px-7 lg:px-10">
      <header>
        <h1 className="text-dashboard-ink text-3xl font-extrabold">
          Energie<span className="text-habico-orange">.</span>
        </h1>
        <p className="text-habico-blue/75 mt-2 text-sm">
          {huis.name} · Voorbeeldgegevens
        </p>
      </header>
      {metingen && bereik && (
        <>
          <Periodekeuze periode={periode} titel={bereik.titel} terug={terug} onSelecteer={selecteerPeriode} onVerschuif={verschuif} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Verbruikskaart soort="stroom" dagen={metingen.dagen} vakken={bereik.vakken} />
            <Verbruikskaart soort="gas" dagen={metingen.dagen} vakken={bereik.vakken} />
          </div>
          <Thermostaatkaart graden={metingen.graden} />
        </>
      )}
    </main>
  );
}
