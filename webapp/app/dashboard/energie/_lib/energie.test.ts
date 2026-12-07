import { describe, expect, it } from 'vitest';
import { energiePeriode, kostenPerVak, telKosten, woningDatum } from './energie';
import { maakJaaroverzicht, vorigeMaandBegin } from './maandoverzicht';

describe('energieperioden', () => {
  it('gebruikt de lokale kalenderdatum van het huis', () => {
    expect(woningDatum(new Date('2026-03-29T22:15:00Z'))).toBe('2026-03-30');
  });

  it('begint de week op maandag, ook rond de jaarwisseling', () => {
    const week = energiePeriode('2026-01-01', 'Week', 0);
    expect(week).toMatchObject({ begin: '2025-12-29', einde: '2026-01-05' });
    expect(week.titel).toBe('29 dec 2025 – 4 jan 2026');
    expect(week.vakken).toHaveLength(7);
  });

  it('neemt de schrikkeldag mee in maand- en jaaroverzichten', () => {
    const maand = energiePeriode('2024-03-31', 'Maand', 1);
    const jaar = energiePeriode('2024-03-31', 'Jaar', 0);
    expect(maand.vakken.at(-1)).toMatchObject({ begin: '2024-02-29', einde: '2024-03-01' });
    expect(jaar.vakken[1]).toMatchObject({ begin: '2024-02-01', einde: '2024-03-01' });
    expect(jaar.vakken).toHaveLength(12);
  });

  it('onderscheidt een bedrag van nul van ontbrekende kosten', () => {
    const dagen = [
      { datum: '2026-11-30', stroom: 0, gas: null },
      { datum: '2026-12-01', stroom: 4.5, gas: null },
    ];
    const { vakken } = energiePeriode('2026-12-02', 'Week', 0);
    expect(telKosten(dagen, 'stroom')).toEqual({ totaal: 4.5, aantalDagen: 2 });
    expect(telKosten(dagen, 'gas')).toEqual({ totaal: null, aantalDagen: 0 });
    expect(kostenPerVak(dagen, vakken, 'stroom').slice(0, 3).map(({ totaal }) => totaal)).toEqual([0, 4.5, null]);
  });

  it('telt dagbedragen op centen nauwkeurig op', () => {
    const dagen = [
      { datum: '2026-01-01', stroom: 0.1, gas: null },
      { datum: '2026-01-02', stroom: 0.2, gas: null },
    ];
    expect(telKosten(dagen, 'stroom')).toEqual({ totaal: 0.3, aantalDagen: 2 });
  });
});

describe('maandoverzicht', () => {
  const { vakken } = energiePeriode('2026-01-02', 'Jaar', 0);

  it('vergelijkt de kosten per dag met gegevens en houdt december buiten het volgende jaartotaal', () => {
    const dagen = [
      { datum: '2025-12-30', stroom: 8, gas: 4 },
      { datum: '2025-12-31', stroom: 12, gas: 4 },
      { datum: '2026-01-01', stroom: 15, gas: 2 },
    ];
    const { maanden, totaal } = maakJaaroverzicht(dagen, vakken);

    expect(vorigeMaandBegin(vakken[0].begin)).toBe('2025-12-01');
    expect(maanden).toHaveLength(12);
    expect(maanden[0]).toMatchObject({
      naam: 'januari 2026',
      vorigeMaand: 'december 2025',
      kosten: { stroom: { totaal: 15, aantalDagen: 1, verschil: 50 }, gas: { verschil: -50 } },
    });
    expect(totaal).toEqual({ stroom: { totaal: 15, aantalDagen: 1 }, gas: { totaal: 2, aantalDagen: 1 } });
  });

  it('formats month names using the selected locale', () => {
    const { maanden } = maakJaaroverzicht([], vakken, 'en');

    expect(maanden[0]).toMatchObject({
      label: 'Jan',
      naam: 'January 2026',
      vorigeMaand: 'December 2025',
    });
  });

  it('behoudt nulbedragen en geeft geen vergelijking bij ontbrekende of kosteloze voorgaande dagen', () => {
    const dagen = [
      { datum: '2026-01-01', stroom: 10, gas: 0 },
      { datum: '2026-02-01', stroom: 0, gas: 2 },
    ];
    const { maanden } = maakJaaroverzicht(dagen, vakken);

    expect(maanden[0].kosten.stroom.verschil).toBeNull();
    expect(maanden[1].kosten.stroom).toEqual({ totaal: 0, aantalDagen: 1, verschil: -100 });
    expect(maanden[1].kosten.gas.verschil).toBeNull();
    expect(maanden[2].kosten.stroom).toEqual({ totaal: null, aantalDagen: 0, verschil: null });
  });
});
