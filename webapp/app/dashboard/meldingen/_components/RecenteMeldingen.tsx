import { Card } from '@/components/Card';
import { whatsappLink, type Huisbaas, type Melding } from '../_lib/meldingen';

const datum = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Amsterdam' });

export function RecenteMeldingen({ meldingen, huisbaas, huis }: { meldingen: Melding[]; huisbaas: Huisbaas | null; huis: string }) {
  return (
    <Card>
      <h2 className="text-dashboard-ink text-base font-bold">Recente meldingen</h2>
      {meldingen.length === 0 ? (
        <p className="text-habico-blue/75 mt-2 text-sm">Er zijn nog geen meldingen voor dit huis.</p>
      ) : (
        <ul className="divide-dashboard-border mt-1 divide-y">
          {meldingen.map((melding) => (
            <li key={melding.id} className="flex flex-wrap items-start justify-between gap-2 py-4 last:pb-0">
              <div className="min-w-0 flex-1 basis-52">
                <h3 className="text-dashboard-ink text-sm font-bold break-words">{melding.onderwerp}</h3>
                <p className="text-dashboard-ink mt-1 text-sm break-words whitespace-pre-wrap">{melding.omschrijving}</p>
                <p className="text-habico-blue/75 mt-1 text-xs break-words">
                  {melding.melder} · <time dateTime={melding.aangemaaktOp}>{datum.format(new Date(melding.aangemaaktOp))}</time>
                </p>
              </div>
              {huisbaas && <a className="text-habico-blue text-sm font-semibold underline underline-offset-2" href={whatsappLink(huisbaas, huis, melding)} target="_blank" rel="noopener noreferrer">Open in WhatsApp</a>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
