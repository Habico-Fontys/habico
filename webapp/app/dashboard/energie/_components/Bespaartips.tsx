import { ArrowUpRight, Flame, Zap } from 'lucide-react';
import type { Maand } from '../_lib/maandoverzicht';

export function Bespaartips({ maand }: { maand: Maand }) {
  const maandnummer = Number(maand.begin.slice(5, 7));
  const verwarmingsmaand = maandnummer <= 4 || maandnummer >= 10;

  return (
    <section className="space-y-3" aria-label="Bespaartips">
      <h3 className="onderdeelkop">Bespaartips</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-habico-soft-blue p-4">
          <h4 className="flex items-center gap-2 compacte-kop"><Zap size={17} aria-hidden="true" /> Stroom</h4>
          <p className="mt-2 text-habico-blue/85">
            Kies het ecoprogramma voor een volle wasmachine of vaatwasser. Hang de was op om de droger minder vaak te gebruiken.
          </p>
        </div>
        <div className="rounded-2xl bg-habico-orange/10 p-4">
          <h4 className="flex items-center gap-2 compacte-kop"><Flame size={17} aria-hidden="true" /> Gas</h4>
          <p className="mt-2 text-habico-blue/85">
            {verwarmingsmaand
              ? 'Verwarm alleen de kamers die je gebruikt en houd de deuren naar koelere ruimtes dicht.'
              : 'Spreek met huisgenoten af om korter te douchen. Een douchetimer kan helpen.'}
          </p>
        </div>
      </div>
      <a
        href="https://www.milieucentraal.nl/energie-besparen/duurzaam-verwarmen-en-koelen/gas-en-stroom-besparen-voor-huurders/"
        className="inline-flex items-center gap-1 text-xs font-medium text-habico-blue underline underline-offset-2"
        target="_blank"
        rel="noopener noreferrer"
      >
        Meer tips van Milieu Centraal <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </section>
  );
}
