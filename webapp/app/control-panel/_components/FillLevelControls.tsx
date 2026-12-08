import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/Button";
import { FILL_LEVEL_STEP, type Direction } from "../_lib/fillLevel";

type FillLevelControlsProps = {
  fillLevel: number;
  onStep: (direction: Direction) => void;
  onSet: (fillLevel: number) => void;
};

export function FillLevelControls({ fillLevel, onStep, onSet }: FillLevelControlsProps) {
  return (
    <div className="mt-8 space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <Button variant="secondary" className="min-h-20 text-lg" onClick={() => onStep(-1)} disabled={fillLevel <= 0}>
          <Minus aria-hidden="true" /> {FILL_LEVEL_STEP}%
        </Button>
        <Button className="min-h-20 text-lg" onClick={() => onStep(1)} disabled={fillLevel >= 100}>
          <Plus aria-hidden="true" /> {FILL_LEVEL_STEP}%
        </Button>
      </div>
      <label className="text-dashboard-ink block">
        Set fill level
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={fillLevel}
          onChange={(event) => onSet(Number(event.target.value))}
          className="accent-habico-orange mt-3 w-full"
        />
      </label>
    </div>
  );
}
