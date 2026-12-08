import type { Richting } from "./vulgraad";

type Toets = Pick<KeyboardEvent, "key" | "code" | "keyCode">;

// "VolumeUp"/"VolumeDown" are the pre-standard key names; 175/174 are the legacy keyCodes.
const OMHOOG = { namen: ["AudioVolumeUp", "VolumeUp"], keyCode: 175 };
const OMLAAG = { namen: ["AudioVolumeDown", "VolumeDown"], keyCode: 174 };

function past(toets: Toets, knop: typeof OMHOOG) {
  return knop.namen.includes(toets.key) || knop.namen.includes(toets.code) || toets.keyCode === knop.keyCode;
}

export function volumeRichting(toets: Toets): Richting | null {
  if (past(toets, OMHOOG)) return 1;
  if (past(toets, OMLAAG)) return -1;
  return null;
}

export function pijlRichting(toets: Pick<KeyboardEvent, "key">): Richting | null {
  if (toets.key === "ArrowUp") return 1;
  if (toets.key === "ArrowDown") return -1;
  return null;
}
