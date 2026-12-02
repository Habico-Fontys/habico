'use client';

import { useState } from 'react';
import { useVandaag } from '@/app/dashboard/_hooks/useVandaag';
import { voorbeeldEnergie } from '../data';
import { energiePeriode, woningDatum, type Periode } from '../_lib/energie';

export function useEnergie(huisId: string) {
  const [periode, setPeriode] = useState<Periode>('Week');
  const [terug, setTerug] = useState(0);
  const vandaag = useVandaag();
  const datum = vandaag && woningDatum(vandaag);
  const bereik = datum && energiePeriode(datum, periode, terug);

  return {
    periode, terug, bereik,
    verschuif(stap: number) {
      setTerug((huidig) => Math.max(0, huidig + stap));
    },
    selecteerPeriode(nieuw: Periode) {
      setPeriode(nieuw);
      setTerug(0);
    },
    metingen: bereik && datum
      ? voorbeeldEnergie(huisId, bereik.begin, bereik.einde, datum)
      : null,
  };
}
