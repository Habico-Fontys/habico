import { Flame, Zap } from 'lucide-react';
import { useLocalization } from '@/components/LocalizationProvider';
import type { Locale } from '@/lib/localization';
import { GrafiekBalk } from '../../_components/GrafiekBalk';
import { OplopendGetal } from '../../_components/OplopendGetal';
import { euro } from '../../_lib/euro';
import type { Energiekosten } from '../_lib/energie';
import type { Kostentotaal, Maand } from '../_lib/maandoverzicht';
import { Energiekaart } from './Energiekaart';

const soorten = {
  stroom: {
    titel: 'Stroomkosten',
    Icoon: Zap,
    icoonStijl: 'bg-habico-soft-blue text-habico-blue',
    balkStijl: 'bg-[var(--blue)]',
  },
  gas: {
    titel: 'Gaskosten',
    Icoon: Flame,
    icoonStijl: 'bg-habico-orange/15 text-habico-orange-red',
    balkStijl: 'bg-habico-orange',
  },
};

type Props = {
  maanden: Maand[];
  jaarkosten: Kostentotaal;
  soort: keyof Energiekosten;
  locale: Locale;
  onOpenMaand: (begin: string) => void;
};

export function Kostenkaart({ maanden, jaarkosten, soort, locale, onOpenMaand }: Props) {
  const { t } = useLocalization();
  const { Icoon, icoonStijl, balkStijl } = soorten[soort];
  const titel = t(soort === 'stroom' ? 'Stroomkosten' : 'Gaskosten');
  const { totaal, aantalDagen } = jaarkosten;
  const maximum = Math.max(1, ...maanden.map((maand) => maand.kosten[soort].totaal ?? 0));
  const maandlabel = t(soort === 'stroom' ? 'Stroomkosten per maand' : 'Gaskosten per maand');

  return (
    <Energiekaart className="min-w-0">
      <h2 className="flex items-center gap-3 onderdeelkop">
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${icoonStijl}`}>
          <Icoon size={21} aria-hidden="true" />
        </span>
        {titel}
      </h2>
      {totaal === null ? (
        <p className="mt-4 text-dashboard-muted">Geen kosten bekend voor dit jaar.</p>
      ) : (
        <>
          <p className="mt-4 text-3xl font-semibold tabular-nums sm:text-4xl">
            <OplopendGetal waarde={totaal} bedrag />
          </p>
          <p className="mt-1 text-xs text-dashboard-muted">
            {aantalDagen} {t(aantalDagen === 1 ? 'dag met gegevens' : 'dagen met gegevens')}
          </p>
        </>
      )}
      <ul
        aria-label={maandlabel}
        className="mt-5 grid gap-1 overflow-x-auto rounded-2xl bg-dashboard-soft-surface p-3"
        style={{ gridTemplateColumns: `repeat(${maanden.length}, minmax(1.625rem, 1fr))` }}
      >
        {maanden.map((maand) => {
          const bedrag = maand.kosten[soort].totaal;
          const waarde = bedrag === null ? t('Geen bedrag beschikbaar') : euro(bedrag, locale);
          const naam = `${maand.naam} · ${titel}, ${waarde}`;
          return (
            <li key={maand.begin} className="relative min-w-0 rounded-lg text-center hover:bg-habico-soft-blue focus-within:bg-habico-soft-blue">
              <div aria-hidden="true" className="flex h-24 items-end justify-center border-b border-dashboard-border sm:h-28">
                {bedrag === null ? (
                  <span className="mb-1 w-1/2 border-t border-dashed border-habico-grey" />
                ) : (
                  <GrafiekBalk hoogte={(bedrag / maximum) * 100} className={`min-h-0.5 w-3/4 max-w-10 rounded-t-md ${balkStijl}`} />
                )}
              </div>
              <span aria-hidden="true" className="mt-2 block pb-1 text-[10px] font-medium text-habico-blue/85">{maand.label}</span>
              <button
                type="button"
                aria-label={naam}
                aria-haspopup="dialog"
                title={naam}
                onClick={() => onOpenMaand(maand.begin)}
                className="absolute inset-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--blue)]"
              />
            </li>
          );
        })}
      </ul>
    </Energiekaart>
  );
}
