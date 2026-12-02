'use client';

import { useState, type FormEvent } from 'react';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { isHuisbaas, normaliseerTelefoon, type Huisbaas } from '../_lib/meldingen';

type Props = { huisbaas: Huisbaas | null; onBewaar: (contact: Huisbaas) => void };

const contactvelden = [
  { veld: 'naam', label: 'Naam', type: 'text', autoComplete: 'name', maxLength: 100 },
  { veld: 'email', label: 'E-mailadres', type: 'email', autoComplete: 'email', maxLength: 254 },
  { veld: 'telefoon', label: 'Telefoonnummer voor WhatsApp', type: 'tel', autoComplete: 'tel', maxLength: 40 },
] as const;

export function HuisbaasKaart({ huisbaas, onBewaar }: Props) {
  const [concept, setConcept] = useState<Partial<Huisbaas>>({});
  const [fout, setFout] = useState('');
  const [opgeslagen, setOpgeslagen] = useState(false);

  function opslaan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const velden = new FormData(event.currentTarget);
    const contact = {
      naam: String(velden.get('huisbaas-naam')).trim(),
      email: String(velden.get('huisbaas-email')).trim(),
      telefoon: normaliseerTelefoon(String(velden.get('huisbaas-telefoon'))),
    };
    if (!isHuisbaas(contact)) {
      setFout('Vul een naam, geldig e-mailadres en WhatsApp-nummer in. Gebruik de landcode bij een buitenlands nummer.');
      return;
    }

    try {
      onBewaar(contact);
      setConcept({});
      setFout('');
      setOpgeslagen(true);
    } catch {
      setFout('Contactgegevens opslaan in deze browser is mislukt.');
    }
  }

  return (
    <Card id="huisbaas" className="min-w-0">
      <h2 className="text-dashboard-ink flex items-center gap-2 text-base font-bold">
        <Building2 size={19} aria-hidden="true" /> Huisbaas
      </h2>
      <form className="mt-4 grid gap-4" onSubmit={opslaan}>
        {contactvelden.map(({ veld, ...input }) => (
          <Input
            key={veld}
            {...input}
            name={`huisbaas-${veld}`}
            value={concept[veld] ?? huisbaas?.[veld] ?? ''}
            placeholder={veld === 'telefoon' ? '+31 6 …' : undefined}
            required
            onChange={(event) => {
              setConcept({ ...concept, [veld]: event.target.value });
              setFout('');
              setOpgeslagen(false);
            }}
          />
        ))}
        <Button type="submit" variant="secondary" className="w-fit motion-reduce:transition-none">
          Contactgegevens opslaan
        </Button>
      </form>
      {opgeslagen && <p role="status" className="text-habico-blue/75 mt-3 text-sm">Contactgegevens opgeslagen.</p>}
      {fout && <p role="alert" className="text-red-700 mt-3 text-sm">{fout}</p>}
    </Card>
  );
}
