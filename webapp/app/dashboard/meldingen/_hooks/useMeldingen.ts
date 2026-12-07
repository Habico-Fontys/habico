'use client';

import { useLocalStorageValue } from '@/hooks/useLocalStorageValue';
import {
  isMeldingenData, MAX_RECENTE_MELDINGEN, zonderVoorbeeldcontact,
  type Huisbaas, type MeldingInvoer, type MeldingenData,
} from '../_lib/meldingen';

const legeGegevens: MeldingenData = { huisbaas: null, meldingen: [] };

export function useMeldingen(huisId: string) {
  const [opgeslagenGegevens, setGegevens] = useLocalStorageValue(
    `habico-meldingen-${huisId}`,
    legeGegevens,
    isMeldingenData,
    { onInvalid: 'fallback' },
  );
  const gegevens = zonderVoorbeeldcontact(opgeslagenGegevens);

  function bewaarHuisbaas(huisbaas: Huisbaas) {
    setGegevens((huidig) => ({ ...huidig, huisbaas, opslagversie: 1 }));
  }

  function bewaarMelding(invoer: MeldingInvoer) {
    let huisbaas = gegevens.huisbaas;
    if (!huisbaas) throw new Error('Sla eerst de contactgegevens van de huisbaas op.');

    const melding = { ...invoer, aangemaaktOp: new Date().toISOString() };
    setGegevens((huidig) => {
      const actueelContact = zonderVoorbeeldcontact(huidig).huisbaas;
      if (!actueelContact) throw new Error('Sla eerst de contactgegevens van de huisbaas op.');
      huisbaas = actueelContact;
      return {
        ...huidig,
        meldingen: [melding, ...huidig.meldingen].slice(0, MAX_RECENTE_MELDINGEN),
      };
    });
    return { melding, huisbaas };
  }

  return { gegevens, bewaarHuisbaas, bewaarMelding };
}
