import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/Button";
import { VULGRAAD_STAP, type Richting } from "../_lib/vulgraad";

type VulgraadBedieningProps = {
  vulgraad: number;
  onStap: (richting: Richting) => void;
  onZet: (vulgraad: number) => void;
};

export function VulgraadBediening({ vulgraad, onStap, onZet }: VulgraadBedieningProps) {
  return (
    <div className="mt-8 space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <Button variant="secondary" className="min-h-20 text-lg" onClick={() => onStap(-1)} disabled={vulgraad <= 0}>
          <Minus aria-hidden="true" /> {VULGRAAD_STAP}%
        </Button>
        <Button className="min-h-20 text-lg" onClick={() => onStap(1)} disabled={vulgraad >= 100}>
          <Plus aria-hidden="true" /> {VULGRAAD_STAP}%
        </Button>
      </div>
      <label className="text-dashboard-ink block">
        Vulgraad instellen
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={vulgraad}
          onChange={(event) => onZet(Number(event.target.value))}
          className="accent-habico-orange mt-3 w-full"
        />
      </label>
    </div>
  );
}
