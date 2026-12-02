import { verschuifDatum, type Dagmeting } from './_lib/energie';

export function voorbeeldEnergie(huisId: string, begin: string, einde: string, vandaag: string) {
  const huis = Array.from(huisId).reduce((som, letter) => som + letter.charCodeAt(0), 0);
  const dagen: Dagmeting[] = [];
  for (let datum = begin; datum < einde && datum <= vandaag; datum = verschuifDatum(datum, 1)) {
    const nummer = Date.parse(datum) / 86_400_000 + huis;
    const maand = Number(datum.slice(5, 7));
    const winter = Math.abs(maand - 6.5);
    dagen.push({
      datum,
      stroom: (60 + (nummer * 13) % 72 + Math.round(winter * 5)) / 10,
      gas: (2 + (nummer * 7) % 12 + Math.round(winter * winter * 1.8)) / 10,
    });
  }
  return { dagen, graden: huisId === 'maple-house' ? 18 : 18 + (huis % 7) / 2 };
}
