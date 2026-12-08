import type { SaveStatus } from "../_hooks/useMockFillLevel";

const statusText: Record<SaveStatus, string> = {
  saved: "Saved",
  saving: "Saving…",
  error: "Saving failed, please try again.",
};

type FillLevelMeterProps = {
  fillLevel: number;
  status: SaveStatus;
};

export function FillLevelMeter({ fillLevel, status }: FillLevelMeterProps) {
  return (
    <div className="text-center">
      <p className="text-dashboard-ink text-8xl font-bold tabular-nums sm:text-9xl" aria-live="polite">
        {fillLevel}%
      </p>
      <div
        role="meter"
        aria-label="Mock fill level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={fillLevel}
        className="bg-dashboard-soft-surface mt-6 h-4 overflow-hidden rounded-full"
      >
        <div
          className="bg-habico-orange h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${fillLevel}%` }}
        />
      </div>
      <p
        className={`mt-3 text-sm ${status === "error" ? "text-habico-orange-red" : "text-dashboard-muted"}`}
        role={status === "error" ? "alert" : undefined}
      >
        {statusText[status]}
      </p>
    </div>
  );
}
