import { describe, expect, it } from 'vitest';
import { isHuisbaas, isMeldingInvoer, normaliseerTelefoon, whatsappLink, zonderVoorbeeldcontact } from './meldingen';

const melding = {
  id: '63f8f4c9-df8a-481c-ba41-4249dbdb326f',
  onderwerp: 'Lekkage & vocht',
  omschrijving: 'Het lekt in de keuken.\nKun je langskomen?',
  melder: 'Mila de Vries',
  kamer: '2B',
};
const huisbaas = { naam: 'Sam', email: 'sam@example.com', telefoon: '+31612345678' };

describe('huisbaas en meldingen', () => {
  it('laat het oude Pipo-voorbeeld weg en behoudt de meldingen en zelf ingevulde contacten', () => {
    const voorbeeld = {
      huisbaas: { naam: 'Pipo', email: 'pipo@123.nl', telefoon: '+31612345678' },
      meldingen: [{ ...melding, aangemaaktOp: '2026-12-02T10:00:00Z' }],
    };
    const anderContact = { ...voorbeeld, huisbaas: { ...voorbeeld.huisbaas, email: 'pipo@example.test' } };
    const opnieuwOpgeslagen = { ...voorbeeld, opslagversie: 1 as const };

    expect(zonderVoorbeeldcontact(voorbeeld)).toEqual({ ...voorbeeld, huisbaas: null });
    expect(zonderVoorbeeldcontact(anderContact)).toBe(anderContact);
    expect(zonderVoorbeeldcontact(opnieuwOpgeslagen)).toBe(opnieuwOpgeslagen);
  });

  it('normaliseert Nederlandse en internationale WhatsApp-nummers', () => {
    expect(normaliseerTelefoon('06 1234-5678')).toBe('+31612345678');
    expect(normaliseerTelefoon('+31 (0)6 1234 5678')).toBe('+31612345678');
    expect(normaliseerTelefoon('0032 470 123 456')).toBe('+32470123456');
    expect(normaliseerTelefoon('12345')).toBeNull();
    expect(normaliseerTelefoon('06 1234 5678 ext 2')).toBeNull();
  });

  it('vereist alle contactvelden en een ingevulde klacht', () => {
    expect(isHuisbaas(huisbaas)).toBe(true);
    expect(isHuisbaas({ ...huisbaas, naam: '  ' })).toBe(false);
    expect(isHuisbaas({ ...huisbaas, email: '' })).toBe(false);
    expect(isHuisbaas({ ...huisbaas, telefoon: '' })).toBe(false);
    expect(isMeldingInvoer(melding)).toBe(true);
    expect(isMeldingInvoer({ ...melding, omschrijving: ' ' })).toBe(false);
  });

  it('zet het huis, de melder en de klacht samen in de chat van de huisbaas', () => {
    const url = new URL(whatsappLink(huisbaas, 'Maple House · Keizersgracht 123', melding));
    expect(url.origin + url.pathname).toBe('https://wa.me/31612345678');
    const tekst = url.searchParams.get('text');
    expect(tekst).toContain(`Ticket: ${melding.id}`);
    expect(tekst).toContain('Huis: Maple House · Keizersgracht 123');
    expect(tekst).toContain('Melder: Mila de Vries (kamer 2B)');
    expect(tekst).toContain('Onderwerp: Lekkage & vocht');
    expect(tekst).toContain(melding.omschrijving);
  });
});
