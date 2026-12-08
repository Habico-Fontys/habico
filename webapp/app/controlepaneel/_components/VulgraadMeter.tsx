import type { Opslagstatus } from "../_hooks/useMockVulgraad";

const statusTekst: Record<Opslagstatus, string> = {
  opgeslagen: "Opgeslagen",
  opslaan: "Opslaan…",
  fout: "Opslaan mislukt, probeer het opnieuw.",
};

type VulgraadMeterProps = {
  vulgraad: number;
  status: Opslagstatus;
};

export function VulgraadMeter({ vulgraad, status }: VulgraadMeterProps) {
  return (
    <div className="text-center">
      <p className="text-dashboard-ink text-8xl font-bold tabular-nums sm:text-9xl" aria-live="polite">
        {vulgraad}%
      </p>
      <div
        role="meter"
        aria-label="Mock vulgraad"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={vulgraad}
        className="bg-dashboard-soft-surface mt-6 h-4 overflow-hidden rounded-full"
      >
        <div
          className="bg-habico-orange h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${vulgraad}%` }}
        />
      </div>
      <p
        className={`mt-3 text-sm ${status === "fout" ? "text-habico-orange-red" : "text-dashboard-muted"}`}
        role={status === "fout" ? "alert" : undefined}
      >
        {statusTekst[status]}
      </p>
    </div>
  );
}
