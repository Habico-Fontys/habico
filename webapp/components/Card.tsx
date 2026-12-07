import type { ComponentPropsWithRef, ReactNode } from 'react';

type CardProps = ComponentPropsWithRef<'section'> & {
  children: ReactNode;
  variant?: 'default' | 'compact';
};

const variants = {
  default: 'border-habico-grey/70 bg-habico-white rounded-2xl border p-5 shadow-[0_8px_24px_rgba(0,35,71,0.04)] sm:p-12',
  compact: 'rounded-3xl border border-dashboard-border bg-dashboard-surface p-5 shadow-sm sm:p-7',
};

export function Card({ children, className = '', variant = 'default', ...props }: CardProps) {
  return (
    <section className={`${variants[variant]} ${className}`} {...props}>
      {children}
    </section>
  );
}
