"use client";

import { useBinnenkomst } from "../_hooks/useBinnenkomst";

export function GrafiekBalk({ hoogte, className = "min-h-1.5 rounded-t-xl bg-tangy-blue" }: { hoogte: number; className?: string }) {
  const ref = useBinnenkomst<HTMLDivElement>(true);
  return (
    <div
      ref={ref}
      className={`origin-bottom transition-[height] duration-700 ease-out motion-reduce:transition-none ${className}`}
      style={{ height: `${hoogte}%` }}
    />

  );
}
