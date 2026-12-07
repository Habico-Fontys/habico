import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react';
import { useLocalization } from '@/components/LocalizationProvider';
import type { Locale } from '@/lib/localization';
import { euro } from '../../_lib/euro';
import type { Maandkosten } from '../_lib/maandoverzicht';

type Props = {
  titel: string;
  kosten: Maandkosten;
  locale: Locale;
  Icoon: LucideIcon;
  accent: string;
};

function Vergelijking({ verschil }: { verschil: number }) {
  const { t } = useLocalization();
  const Icoon = verschil > 0 ? ArrowUpRight : verschil < 0 ? ArrowDownRight : Minus;
  const tekst =
    verschil === 0
      ? t('Ongeveer gelijk')
      : `${Math.abs(verschil)}% ${t(verschil > 0 ? 'hoger' : 'lager')}`;

  return (
    <p className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-dashboard-soft-surface px-2.5 py-1 text-xs font-semibold">
      <Icoon size={14} aria-hidden="true" /> {tekst}
    </p>
  );
}

export function Maandcijfer({ titel, kosten, locale, Icoon, accent }: Props) {
  const { t } = useLocalization();
  return (
    <section className="min-w-0 rounded-2xl border border-dashboard-border p-3 sm:p-4">
      <h3 className="flex items-center gap-2 compacte-kop">
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${accent}`}>
          <Icoon size={16} aria-hidden="true" />
        </span>
        {titel}
      </h3>
      {kosten.totaal === null ? (
        <p className="mt-3 text-habico-blue/75">{t('Geen bedrag beschikbaar')}</p>
      ) : (
        <>
          <p className="mt-3 text-lg font-semibold tabular-nums sm:text-3xl">{euro(kosten.totaal, locale)}</p>
          <p className="mt-1 text-xs text-habico-blue/75">
            {kosten.aantalDagen}{' '}
            {t(kosten.aantalDagen === 1 ? 'dag met gegevens' : 'dagen met gegevens')}
          </p>
          {kosten.verschil !== null && <Vergelijking verschil={kosten.verschil} />}
        </>
      )}
    </section>
  );
}
