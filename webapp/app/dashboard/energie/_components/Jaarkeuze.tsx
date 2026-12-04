import { ChevronLeft, ChevronRight } from 'lucide-react';

type Props = {
  jaar: string;
  terug: number;
  onVerschuif: (stap: number) => void;
};

const navigatieKnop = 'grid size-10 place-items-center rounded-xl border border-dashboard-border bg-dashboard-surface text-habico-navy transition-colors hover:border-tangy-blue hover:text-tangy-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tangy-blue disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none';

export function Jaarkeuze({ jaar, terug, onVerschuif }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="onderdeelkop">Jaaroverzicht</h2>
        <p className="mt-1 text-habico-blue/75">Kies een maand voor de kosten en bespaartips.</p>
      </div>
      <div role="group" aria-label="Jaar kiezen" className="grid grid-cols-[auto_4rem_auto] items-center gap-1.5">
        <button type="button" className={navigatieKnop} aria-label="Vorig jaar" onClick={() => onVerschuif(1)}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <p aria-live="polite" className="text-center text-sm font-semibold tabular-nums">{jaar}</p>
        <button type="button" className={navigatieKnop} aria-label="Volgend jaar" onClick={() => onVerschuif(-1)} disabled={terug === 0}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
