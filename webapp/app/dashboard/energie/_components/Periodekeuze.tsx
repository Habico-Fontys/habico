import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/Button';
import { periodes, type Periode } from '../_lib/energie';

type Props = {
  periode: Periode;
  titel: string;
  terug: number;
  onSelecteer: (periode: Periode) => void;
  onVerschuif: (stap: number) => void;
};

export function Periodekeuze({ periode, titel, terug, onSelecteer, onVerschuif }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div role="group" aria-label="Periode voor energieverbruik" className="bg-dashboard-soft-surface flex w-fit gap-1 rounded-xl p-1">
        {periodes.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={periode === item}
            onClick={() => onSelecteer(item)}
            className="text-dashboard-ink rounded-lg px-4 py-2 text-sm font-bold aria-pressed:bg-tangy-blue aria-pressed:text-habico-white"
          >
            {item}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Button variant="secondary" className="min-h-10 px-2.5 motion-reduce:transition-none" aria-label="Vorige periode" onClick={() => onVerschuif(1)}>
          <ChevronLeft size={18} aria-hidden="true" />
        </Button>
        <p aria-live="polite" className="text-dashboard-ink min-w-28 text-center text-sm font-semibold tabular-nums">{titel}</p>
        <Button variant="secondary" className="min-h-10 px-2.5 motion-reduce:transition-none" aria-label="Volgende periode" onClick={() => onVerschuif(-1)} disabled={terug === 0}>
          <ChevronRight size={18} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
