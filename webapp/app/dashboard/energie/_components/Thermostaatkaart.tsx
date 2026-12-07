'use client';

import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import { useLocalization } from '@/components/LocalizationProvider';
import { OplopendGetal } from '../../_components/OplopendGetal';
import { Energiekaart } from './Energiekaart';

export function Thermostaatkaart({ graden }: { graden: number }) {
  const { t } = useLocalization();
  const [toelichtingOpen, setToelichtingOpen] = useState(false);
  const toelichtingId = useId();
  const boog = Math.min(1, Math.max(0, (graden - 10) / 20)) * 270;

  return (
    <Energiekaart className="w-full max-w-sm text-center">
      <button
        type="button"
        aria-expanded={toelichtingOpen}
        aria-controls={toelichtingId}
        onClick={() => setToelichtingOpen((open) => !open)}
        className="relative mx-auto my-2 grid size-40 cursor-pointer place-items-center rounded-full border border-dashboard-border bg-dashboard-soft-surface p-2 shadow-sm hover:border-habico-orange focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--blue)] motion-safe:transition-[scale,border-color,box-shadow] motion-safe:duration-200 motion-safe:hover:scale-105 motion-safe:hover:shadow-md motion-safe:active:scale-95 sm:size-44"
      >
        <span className="sr-only">{t('Toelichting bij thermostaatstand')}</span>
        <span
          className="grid size-full rounded-full p-2"
          style={{ backgroundImage: `conic-gradient(from 225deg, var(--color-habico-orange) 0deg ${boog}deg, var(--color-dashboard-border) ${boog}deg 270deg, transparent 270deg)` }}
        >
          <span className="grid size-full place-content-center rounded-full bg-dashboard-soft-surface">
            <span className="text-3xl font-semibold tabular-nums">
              <OplopendGetal waarde={Math.round(graden)} /><span className="ml-1 text-sm text-habico-blue/75">°C</span>
            </span>
            <ChevronDown
              size={15}
              aria-hidden="true"
              className={`mx-auto mt-1 text-habico-blue/75 motion-safe:transition-transform ${toelichtingOpen ? 'rotate-180' : ''}`}
            />
          </span>
        </span>
      </button>
      <div
        id={toelichtingId}
        aria-hidden={!toelichtingOpen}
        className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 ${
          toelichtingOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <p className="pt-3 text-habico-blue/75">{t('Aanpassen kan op de thermostaat in huis.')}</p>
        </div>
      </div>
    </Energiekaart>
  );
}
