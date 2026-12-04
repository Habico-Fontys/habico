export const periodes = ['Week', 'Maand', 'Jaar'] as const;
export type Periode = (typeof periodes)[number];

export type Energiekosten = { stroom: number | null; gas: number | null };
export type Dagkosten = Energiekosten & { datum: string };
export type Vak = { begin: string; einde: string; label: string };

const datumformatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' });
const kort = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const maand = new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const korteMaand = new Intl.DateTimeFormat('nl-NL', { month: 'short', timeZone: 'UTC' });
const weekdag = new Intl.DateTimeFormat('nl-NL', { weekday: 'short', timeZone: 'UTC' });

export const woningDatum = (datum: Date) => datumformatter.format(datum);
const sleutel = (datum: Date) => datum.toISOString().slice(0, 10);
const kalenderdatum = (datum: string) => new Date(`${datum}T00:00:00Z`);

export const formatteerMaand = (datum: string) => maand.format(kalenderdatum(datum));

export function verschuifDatum(datum: string, dagen: number) {
  const waarde = kalenderdatum(datum);
  waarde.setUTCDate(waarde.getUTCDate() + dagen);
  return sleutel(waarde);
}

function periodeBegin(vandaag: string, periode: Periode, terug: number) {
  const datum = kalenderdatum(vandaag);
  if (periode === 'Week') {
    return verschuifDatum(vandaag, -((datum.getUTCDay() + 6) % 7) - terug * 7);
  }
  const jaar = datum.getUTCFullYear();
  if (periode === 'Maand') {
    return sleutel(new Date(Date.UTC(jaar, datum.getUTCMonth() - terug, 1)));
  }
  return sleutel(new Date(Date.UTC(jaar - terug, 0, 1)));
}

function maakVakken(begin: string, einde: string, stap: number, label: (datum: string) => string) {
  const vakken: Vak[] = [];
  for (let dag = begin; dag < einde; dag = verschuifDatum(dag, stap)) {
    const volgende = verschuifDatum(dag, stap);
    vakken.push({ begin: dag, einde: volgende < einde ? volgende : einde, label: label(dag) });
  }
  return vakken;
}

export function energiePeriode(vandaag: string, periode: Periode, terug: number) {
  const begin = periodeBegin(vandaag, periode, terug);
  const einde = periodeBegin(vandaag, periode, terug - 1);
  const datum = kalenderdatum(begin);
  if (periode === 'Week') {
    const laatsteDag = kalenderdatum(verschuifDatum(einde, -1));
    const beginLabel = datum.getUTCFullYear() === laatsteDag.getUTCFullYear()
      ? kort.format(datum)
      : `${kort.format(datum)} ${datum.getUTCFullYear()}`;
    return {
      begin, einde,
      titel: `${beginLabel} – ${kort.format(laatsteDag)} ${laatsteDag.getUTCFullYear()}`,
      vakken: maakVakken(begin, einde, 1, (dag) => weekdag.format(kalenderdatum(dag))),
    };
  }
  if (periode === 'Maand') {
    return {
      begin, einde,
      titel: formatteerMaand(begin),
      vakken: maakVakken(begin, einde, 7, (dag) => {
        const laatsteDag = verschuifDatum(dag, 6);
        return `${Number(dag.slice(8))}–${Number((laatsteDag < einde ? laatsteDag : verschuifDatum(einde, -1)).slice(8))}`;
      }),
    };
  }
  return {
    begin, einde, titel: begin.slice(0, 4),
    vakken: Array.from({ length: 12 }, (_, i) => {
      const start = periodeBegin(begin, 'Maand', -i);
      return { begin: start, einde: periodeBegin(begin, 'Maand', -i - 1), label: korteMaand.format(kalenderdatum(start)) };
    }),
  };
}

export function telKosten(dagen: Dagkosten[], soort: keyof Energiekosten) {
  const waarden = dagen.flatMap((dag) => dag[soort] === null ? [] : [dag[soort]]);
  return {
    aantalDagen: waarden.length,
    totaal: waarden.length === 0 ? null : waarden.reduce((centen, bedrag) => centen + Math.round(bedrag * 100), 0) / 100,
  };
}

export function kostenPerVak(dagen: Dagkosten[], vakken: Vak[], soort: keyof Energiekosten) {
  return vakken.map((vak) => ({
    ...vak,
    ...telKosten(dagen.filter(({ datum }) => datum >= vak.begin && datum < vak.einde), soort),
  }));
}
