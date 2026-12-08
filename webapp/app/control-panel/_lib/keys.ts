import type { Direction } from "./fillLevel";

type Key = Pick<KeyboardEvent, "key" | "code" | "keyCode">;

// "VolumeUp"/"VolumeDown" are the pre-standard key names; 175/174 are the legacy keyCodes.
const UP = { names: ["AudioVolumeUp", "VolumeUp"], keyCode: 175 };
const DOWN = { names: ["AudioVolumeDown", "VolumeDown"], keyCode: 174 };

function matches(key: Key, button: typeof UP) {
  return button.names.includes(key.key) || button.names.includes(key.code) || key.keyCode === button.keyCode;
}

export function volumeDirection(key: Key): Direction | null {
  if (matches(key, UP)) return 1;
  if (matches(key, DOWN)) return -1;
  return null;
}

export function arrowDirection(key: Pick<KeyboardEvent, "key">): Direction | null {
  if (key.key === "ArrowUp") return 1;
  if (key.key === "ArrowDown") return -1;
  return null;
}
