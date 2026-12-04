import { verschuifDatum, type Dagkosten } from './_lib/energie';

export function voorbeeldEnergie(huisId: string, begin: string, einde: string, vandaag: string) {
  const huis = Array.from(huisId).reduce((som, letter) => som + letter.charCodeAt(0), 0);
  const dagen: Dagkosten[] = [];
  for (let datum = begin; datum < einde && datum <= vandaag; datum = verschuifDatum(datum, 1)) {
    const nummer = Math.abs(Date.parse(datum) / 86_400_000 + huis);
    const maand = Number(datum.slice(5, 7));
    const winter = Math.abs(maand - 6.5);
    dagen.push({
      datum,
      stroom: (145 + (nummer * 13) % 150 + Math.round(winter * 8)) / 100,
      gas: (30 + (nummer * 7) % 45 + Math.round(winter * winter * 14)) / 100,
    });
  }
  return { dagen, graden: huisId === 'maple-house' ? 18 : 18 + (huis % 7) / 2 };
}
