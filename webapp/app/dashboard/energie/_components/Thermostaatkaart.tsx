import { Thermometer } from 'lucide-react';
import { Card } from '@/components/Card';

const temperatuur = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });

export function Thermostaatkaart({ graden }: { graden: number }) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="bg-habico-soft-blue text-habico-blue grid size-11 shrink-0 place-items-center rounded-xl">
          <Thermometer size={21} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-dashboard-ink text-base font-bold">Thermostaatstand</h2>
          <p className="text-habico-blue/75 mt-1 text-sm">
            Aanpassen kan op de thermostaat in huis.
          </p>
        </div>
      </div>
      <p className="text-dashboard-ink text-3xl font-extrabold tabular-nums">{temperatuur.format(graden)} °C</p>
    </Card>
  );
}
