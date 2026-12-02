import { Flame, Zap } from 'lucide-react';
import { Card } from '@/components/Card';
import { telVerbruik, verbruikPerVak, type Dagmeting, type Vak, type Verbruik } from '../_lib/energie';

const soorten = {
  stroom: { titel: 'Elektriciteit', eenheid: 'kWh', Kadericoon: Zap, balk: 'bg-tangy-blue/75' },
  gas: { titel: 'Gas', eenheid: 'm³', Kadericoon: Flame, balk: 'bg-habico-orange/85' },
};

const getal = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });

export function Verbruikskaart({ dagen, vakken, soort }: { dagen: Dagmeting[]; vakken: Vak[]; soort: keyof Verbruik }) {
  const { titel, eenheid, Kadericoon, balk } = soorten[soort];
  const { totaal, aantalDagen } = telVerbruik(dagen, soort);
  const punten = verbruikPerVak(dagen, vakken, soort);
  const maximum = Math.max(1, ...punten.map((punt) => punt.totaal ?? 0));

  return (
    <Card className="min-w-0">
      <h2 className="text-dashboard-ink flex items-center gap-2 text-base font-bold">
        <Kadericoon size={19} aria-hidden="true" />
        {titel}
      </h2>
      {totaal === null ? (
        <p className="text-habico-blue/75 mt-4 text-sm">Geen metingen in deze periode.</p>
      ) : (
        <>
          <p className="text-dashboard-ink mt-2 text-3xl font-extrabold tabular-nums">
            {getal.format(totaal)} <span className="text-habico-blue/75 text-base font-semibold">{eenheid}</span>
          </p>
          <p className="text-habico-blue/75 mt-1 text-xs">{aantalDagen} {aantalDagen === 1 ? 'gemeten dag' : 'gemeten dagen'}</p>
          <ul aria-label={`${titel} per tijdvak`} className="mt-5 grid gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${punten.length}, minmax(0, 1fr))` }}>
            {punten.map((punt) => {
              const waarde = punt.totaal === null ? 'Geen meting' : `${getal.format(punt.totaal)} ${eenheid}`;
              return (
                <li key={punt.begin} className="min-w-0 text-center" title={`${punt.label} · ${waarde}`}>
                  <div aria-hidden="true" className="border-dashboard-border flex h-24 items-end justify-center border-b">
                    {punt.totaal !== null && (
                      <span className={`w-3/4 max-w-10 rounded-t-sm ${balk}`} style={{ height: `max(2px, ${(punt.totaal / maximum) * 100}%)` }} />
                    )}
                  </div>
                  <span className="text-habico-blue/75 mt-2 block text-[10px] sm:text-xs">{punt.label}</span>
                  <span className="sr-only">{waarde}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
