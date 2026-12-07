'use client';

import { useState } from 'react';
import { useVandaag } from '@/app/dashboard/_hooks/useVandaag';
import type { Locale } from '@/lib/localization';
import { voorbeeldEnergie } from '../data';
import { energiePeriode, woningDatum } from '../_lib/energie';
import { maakJaaroverzicht, vorigeMaandBegin } from '../_lib/maandoverzicht';

export function useEnergie(huisId: string, locale: Locale) {
  const [terug, setTerug] = useState(0);
  const vandaag = useVandaag();
  const datum = vandaag && woningDatum(vandaag);
  const bereik = datum && energiePeriode(datum, 'Jaar', terug);
  const gegevens = bereik && datum
    ? voorbeeldEnergie(huisId, vorigeMaandBegin(bereik.begin), bereik.einde, datum)
    : null;

  return {
    terug,
    overzicht: bereik && gegevens ? {
      ...maakJaaroverzicht(gegevens.dagen, bereik.vakken, locale),
      jaar: bereik.titel,
      graden: gegevens.graden,
    } : null,
    verschuif(stap: number) {
      setTerug((huidig) => Math.max(0, huidig + stap));
    },
  };
}
