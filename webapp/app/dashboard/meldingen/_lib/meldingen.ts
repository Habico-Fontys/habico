export type Huisbaas = { naam: string; email: string; telefoon: string };
export type MeldingInvoer = { id: string; onderwerp: string; omschrijving: string; melder: string; kamer: string };
export type Melding = MeldingInvoer & { aangemaaktOp: string };
export type MeldingenData = { huisbaas: Huisbaas | null; meldingen: Melding[]; opslagversie?: 1 };

export const MAX_ONDERWERP = 100;
export const MAX_OMSCHRIJVING = 500;
export const MAX_RECENTE_MELDINGEN = 30;

const internationaal = /^\+[1-9]\d{7,14}$/;
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export function normaliseerTelefoon(invoer: string) {
  const kort = invoer.trim().replace(/^(\+31|0031)\s*\(0\)/, '$1').replace(/[\s().-]/g, '');
  if (!/^\+?\d+$/.test(kort)) return null;
  const nummer = kort.startsWith('00') ? `+${kort.slice(2)}`
    : /^0[1-9]\d{8}$/.test(kort) ? `+31${kort.slice(1)}` : kort;
  return internationaal.test(nummer) && !nummer.startsWith('+310') ? nummer : null;
}

function isObject(waarde: unknown): waarde is Record<string, unknown> {
  return typeof waarde === 'object' && waarde !== null && !Array.isArray(waarde);
}

function isTekst(waarde: unknown, max: number, verplicht = true): waarde is string {
  return typeof waarde === 'string' && waarde.length <= max && (!verplicht || waarde.trim() !== '');
}

export function isHuisbaas(waarde: unknown): waarde is Huisbaas {
  return isObject(waarde)
    && isTekst(waarde.naam, 100)
    && isTekst(waarde.email, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(waarde.email)
    && typeof waarde.telefoon === 'string' && normaliseerTelefoon(waarde.telefoon) === waarde.telefoon;
}

export function isMeldingInvoer(waarde: unknown): waarde is MeldingInvoer {
  return isObject(waarde) && typeof waarde.id === 'string' && uuid.test(waarde.id)
    && isTekst(waarde.onderwerp, MAX_ONDERWERP) && isTekst(waarde.omschrijving, MAX_OMSCHRIJVING)
    && isTekst(waarde.melder, 101) && isTekst(waarde.kamer, 30, false);
}

export function isMelding(waarde: unknown): waarde is Melding {
  return isObject(waarde) && typeof waarde.aangemaaktOp === 'string'
    && Number.isFinite(Date.parse(waarde.aangemaaktOp)) && isMeldingInvoer(waarde);
}

export function isMeldingenData(waarde: unknown): waarde is MeldingenData {
  return isObject(waarde) && (waarde.huisbaas === null || isHuisbaas(waarde.huisbaas))
    && (waarde.opslagversie === undefined || waarde.opslagversie === 1)
    && Array.isArray(waarde.meldingen) && waarde.meldingen.every(isMelding);
}

export function zonderVoorbeeldcontact(gegevens: MeldingenData): MeldingenData {
  const { huisbaas, opslagversie } = gegevens;
  if (opslagversie === undefined &&
      huisbaas?.naam === 'Pipo' &&
      huisbaas.email === 'pipo@123.nl' &&
      huisbaas.telefoon === '+31612345678') {
    return { ...gegevens, huisbaas: null };
  }
  return gegevens;
}

export function whatsappLink(huisbaas: Huisbaas, huis: string, melding: MeldingInvoer) {
  const tekst = [
    `Hallo ${huisbaas.naam},`,
    '',
    'Nieuwe melding via Habico',
    `Ticket: ${melding.id}`,
    `Huis: ${huis}`,
    `Melder: ${melding.melder}${melding.kamer ? ` (kamer ${melding.kamer})` : ''}`,
    `Onderwerp: ${melding.onderwerp}`,
    '',
    melding.omschrijving,
  ].join('\n');
  return `https://wa.me/${huisbaas.telefoon.slice(1)}?text=${encodeURIComponent(tekst.toWellFormed())}`;
}
