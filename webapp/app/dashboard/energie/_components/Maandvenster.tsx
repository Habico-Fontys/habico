'use client';

import { CalendarDays, Flame, X, Zap } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLocalization } from '@/components/LocalizationProvider';
import type { Locale } from '@/lib/localization';
import type { Maand } from '../_lib/maandoverzicht';
import { Bespaartips } from './Bespaartips';
import { Maandcijfer } from './Maandcijfer';

export function Maandvenster({ maand, locale, onSluit }: { maand: Maand; locale: Locale; onSluit: () => void }) {
  const { t } = useLocalization();
  const venster = useRef<HTMLDialogElement>(null);
  const { stroom, gas } = maand.kosten;
  const heeftVergelijking = stroom.verschil !== null || gas.verschil !== null;

  useEffect(() => {
    const element = venster.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={venster}
      onClose={onSluit}
      onClick={(event) => {
        if (event.target === event.currentTarget) venster.current?.close();
      }}
      aria-labelledby="energie-maandtitel"
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-3xl border border-dashboard-border bg-dashboard-surface p-0 text-dashboard-ink shadow-2xl backdrop:bg-dashboard-dark/60 motion-safe:open:animate-[rise-in_240ms_ease-out]"
    >
      <header className="flex items-center gap-3 border-b border-dashboard-border bg-linear-to-br from-habico-soft-blue to-dashboard-surface p-4 sm:p-6">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-dashboard-surface text-habico-blue">
          <CalendarDays size={21} aria-hidden="true" />
        </div>
        <h2 id="energie-maandtitel" className="min-w-0 flex-1 text-xl font-bold capitalize sm:text-2xl">{maand.naam}</h2>
        <button
          type="button"
          aria-label={t('Maandoverzicht sluiten')}
          onClick={() => venster.current?.close()}
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-dashboard-border bg-dashboard-surface text-habico-blue hover:bg-habico-soft-blue focus-visible:outline-2 focus-visible:outline-[var(--blue)]"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="space-y-5 p-4 sm:p-6">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <Maandcijfer titel="Stroom" kosten={stroom} locale={locale} Icoon={Zap} accent="bg-habico-soft-blue text-habico-blue" />
            <Maandcijfer titel="Gas" kosten={gas} locale={locale} Icoon={Flame} accent="bg-habico-orange/15 text-habico-orange-red" />
          </div>
          {heeftVergelijking && (
            <p className="text-xs text-habico-blue/75">
              {t('Kosten per dag met gegevens, vergeleken met')} {maand.vorigeMaand}.
            </p>
          )}
        </div>
        <Bespaartips maand={maand} />
      </div>
    </dialog>
  );
}
