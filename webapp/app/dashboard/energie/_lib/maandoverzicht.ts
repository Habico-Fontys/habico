import { formatteerMaand, telKosten, verschuifDatum, type Dagkosten, type Energiekosten, type Vak } from './energie';

const kosten = (dagen: Dagkosten[]) => ({ stroom: telKosten(dagen, 'stroom'), gas: telKosten(dagen, 'gas') });

export type Kostentotaal = ReturnType<typeof telKosten>;
export type Maandkosten = Kostentotaal & { verschil: number | null };
export type Maand = Vak & {
  naam: string;
  vorigeMaand: string;
  kosten: Record<keyof Energiekosten, Maandkosten>;
};

export function vorigeMaandBegin(begin: string) {
  return `${verschuifDatum(begin, -1).slice(0, 7)}-01`;
}

function vergelijk(huidig: Kostentotaal, vorig: Kostentotaal): Maandkosten {
  const { totaal, aantalDagen } = huidig;
  if (totaal === null || !vorig.totaal) return { ...huidig, verschil: null };

  const verhouding = (totaal / aantalDagen) / (vorig.totaal / vorig.aantalDagen);
  return { ...huidig, verschil: Math.round((verhouding - 1) * 100) };
}

export function maakJaaroverzicht(dagen: Dagkosten[], vakken: Vak[]) {
  const perMaand = new Map<string, Dagkosten[]>();
  for (const dag of dagen) {
    const begin = `${dag.datum.slice(0, 7)}-01`;
    const lijst = perMaand.get(begin) ?? [];
    lijst.push(dag);
    perMaand.set(begin, lijst);
  }

  const maanden: Maand[] = vakken.map((vak) => {
    const beginVorigeMaand = vorigeMaandBegin(vak.begin);
    const huidig = kosten(perMaand.get(vak.begin) ?? []);
    const vorig = kosten(perMaand.get(beginVorigeMaand) ?? []);

    return {
      ...vak,
      naam: formatteerMaand(vak.begin),
      vorigeMaand: formatteerMaand(beginVorigeMaand),
      kosten: { stroom: vergelijk(huidig.stroom, vorig.stroom), gas: vergelijk(huidig.gas, vorig.gas) },
    };
  });

  return { maanden, totaal: kosten(vakken.flatMap(({ begin }) => perMaand.get(begin) ?? [])) };
}
