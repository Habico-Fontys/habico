'use client';

import type { ReactNode } from 'react';
import { useBinnenkomst } from '../../_hooks/useBinnenkomst';

const kaartBeweging = 'motion-safe:transition-[translate,box-shadow] motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-lg';

const stijlen = {
  standaard: 'border border-[var(--line)] bg-habico-white p-4 sm:p-6',
  budget: 'bg-tangy-blue p-5 text-white sm:p-6',
};

type KaartProps = {
  children: ReactNode;
  className?: string;
  variant?: keyof typeof stijlen;
};

export function Boodschappenkaart({ children, className = '', variant = 'standaard' }: KaartProps) {
  const ref = useBinnenkomst<HTMLElement>();

  return (
    <section ref={ref} className={`rounded-3xl ${stijlen[variant]} ${kaartBeweging} ${className}`}>
      {children}
    </section>
  );
}

type TegelProps = {
  tegel: { label: string; value: string | number; detail: string; accent: string; icon: ReactNode };
  geopend: boolean;
  gedempt: boolean;
  onKlik: () => void;
};

export function Boodschappentegel({ tegel, geopend, gedempt, onKlik }: TegelProps) {
  const ref = useBinnenkomst<HTMLButtonElement>();
  const bijkomendeTekst = gedempt ? 'opacity-70' : '';

  return (
    <button
      ref={ref}
      type="button"
      onClick={onKlik}
      aria-expanded={geopend}
      className={`min-h-36 rounded-3xl p-4 text-left shadow-sm sm:min-h-40 sm:p-5 ${kaartBeweging} motion-safe:active:translate-y-px ${tegel.accent} ${
        geopend ? 'ring-2 ring-habico-navy ring-offset-2' : ''
      }`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="text-2xl" aria-hidden="true">{tegel.icon}</span>
        <span className="text-lg leading-none" aria-hidden="true">{geopend ? '−' : '+'}</span>
      </span>
      <span className={`mt-5 block text-xs font-semibold uppercase tracking-[0.12em] ${bijkomendeTekst}`}>{tegel.label}</span>
      <span className="mt-1 block truncate text-lg font-bold sm:text-xl">{tegel.value}</span>
      <span className={`mt-1 block truncate text-xs ${bijkomendeTekst}`}>{tegel.detail}</span>
    </button>
  );
}
