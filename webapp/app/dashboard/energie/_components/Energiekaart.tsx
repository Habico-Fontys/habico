'use client';

import type { ReactNode } from 'react';
import { Card } from '@/components/Card';
import { useBinnenkomst } from '../../_hooks/useBinnenkomst';

export function Energiekaart({ children, className }: { children: ReactNode; className: string }) {
  const ref = useBinnenkomst<HTMLElement>();

  return (
    <Card
      ref={ref}
      variant="compact"
      className={`${className} motion-safe:transition-[translate,box-shadow] motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-lg`}
    >
      {children}
    </Card>
  );
}
