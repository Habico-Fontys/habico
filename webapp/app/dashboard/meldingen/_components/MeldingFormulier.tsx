'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { MessageSquareText } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { useLocalization } from '@/components/LocalizationProvider';
import {
  isMeldingInvoer, MAX_ONDERWERP, MAX_OMSCHRIJVING, whatsappLink,
  type Huisbaas, type Melding, type MeldingInvoer,
} from '../_lib/meldingen';

type Props = {
  huis: string;
  melder: string;
  kamer: string;
  contactBekend: boolean;
  onBewaar: (invoer: MeldingInvoer) => { melding: Melding; huisbaas: Huisbaas };
};

export function MeldingFormulier({ huis, melder, kamer, contactBekend, onBewaar }: Props) {
  const { t } = useLocalization();
  const [fout, setFout] = useState('');
  const [vervolgLink, setVervolgLink] = useState('');

  function meld(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contactBekend || !melder) return;
    const formulier = event.currentTarget;
    const velden = new FormData(formulier);
    setFout('');
    setVervolgLink('');
    let link: string;
    try {
      const invoer = {
        id: crypto.randomUUID(),
        onderwerp: String(velden.get('onderwerp')).trim(),
        omschrijving: String(velden.get('omschrijving')).trim(),
        melder,
        kamer,
      };
      if (!isMeldingInvoer(invoer)) {
        setFout('Vul een onderwerp en omschrijving in.');
        return;
      }
      const { melding, huisbaas } = onBewaar(invoer);
      link = whatsappLink(huisbaas, huis, melding);
    } catch {
      setFout('Melding opslaan in deze browser is mislukt.');
      return;
    }
    formulier.reset();
    setVervolgLink(link);
    window.open(link, '_blank', 'noopener,noreferrer');
  }

  return (
    <Card className="min-w-0">
      <h2 className="text-dashboard-ink flex items-center gap-2 onderdeelkop">
        <MessageSquareText size={19} aria-hidden="true" /> Probleem melden
      </h2>
      <p className="text-habico-blue/75 mt-2 text-sm">Beschrijf het probleem. Je melding wordt opgeslagen in deze browser en klaargezet in WhatsApp. Tik daar op Verzenden.</p>
      <p className="text-habico-blue/75 mt-3 text-sm">
        {melder ? (
          <>
            {t('Melder:')} {melder}
            {kamer && <> · {t('kamer')} {kamer}</>}
          </>
        ) : (
          <Link className="underline" href="/dashboard/profiel">
            {t('Vul eerst je naam in bij je profiel.')}
          </Link>
        )}
      </p>
      <form className="mt-4 grid gap-4" onSubmit={meld}>
        <Input required label="Onderwerp" name="onderwerp" maxLength={MAX_ONDERWERP} placeholder="Bijvoorbeeld: lekkage in de keuken" />
        <label className="text-dashboard-ink grid gap-2">
          Omschrijving
          <textarea required name="omschrijving" maxLength={MAX_OMSCHRIJVING} rows={4} className="border-habico-grey bg-habico-white text-habico-navy-dark focus:border-tangy-blue focus:ring-tangy-blue/10 w-full rounded-xl border px-4 py-3 focus:ring-4 focus:outline-none" />
        </label>
        {!contactBekend && (
          <p className="text-habico-blue/75 text-sm">
            {t('Sla eerst de')}{' '}
            <a href="#huisbaas" className="underline">
              {t('contactgegevens van de huisbaas')}
            </a>{' '}
            {t('op.')}
          </p>
        )}
        <Button type="submit" disabled={!contactBekend || !melder} className="w-fit motion-reduce:transition-none">Melding maken en WhatsApp openen</Button>
      </form>
      {fout && <p role="alert" className="text-red-700 mt-3 text-sm">{fout}</p>}
      {vervolgLink && <p role="status" className="text-habico-blue/75 mt-3 text-sm">Melding opgeslagen. <a className="underline" href={vervolgLink} target="_blank" rel="noopener noreferrer">Open WhatsApp opnieuw</a></p>}
    </Card>
  );
}
