import { describe, expect, it } from 'vitest';
import { energiePeriode, telVerbruik, verbruikPerVak, woningDatum } from './energie';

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

  it('onderscheidt een gemeten nul van een ontbrekende meting', () => {
    const dagen = [
      { datum: '2026-11-30', stroom: 0, gas: null },
      { datum: '2026-12-01', stroom: 4.5, gas: null },
    ];
    const { vakken } = energiePeriode('2026-12-02', 'Week', 0);
    expect(telVerbruik(dagen, 'stroom')).toEqual({ totaal: 4.5, aantalDagen: 2 });
    expect(telVerbruik(dagen, 'gas')).toEqual({ totaal: null, aantalDagen: 0 });
    expect(verbruikPerVak(dagen, vakken, 'stroom').slice(0, 3).map(({ totaal }) => totaal)).toEqual([0, 4.5, null]);
  });
});
