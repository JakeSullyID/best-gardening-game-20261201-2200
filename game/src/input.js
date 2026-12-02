// Keyboard and pointer input. Held keys steer the gardener; one-shot presses (sleep,
// pause, tool keys, seed keys) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. Clicks give a board
// position in logical coordinates, so a click on a bed, a seed card or a button lands
// where the player meant it whatever the window size.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SLEEP = 4;
export const ACTION_WATER_TOOL = 8;
export const ACTION_HARVEST_TOOL = 16;
export const ACTION_SEED_TOOL = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SLEEP = new Set(['KeyN']);
const WATER_TOOL = new Set(['KeyQ']);
const HARVEST_TOOL = new Set(['KeyE']);
const SEED_TOOL = new Set(['KeyR']);
const SEED_KEYS = new Map([
  ['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['Digit4', 3], ['Digit5', 4],
]);

export function createInput(canvas, toLogical) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let seedPick = -1;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (SLEEP.has(event.code)) { if (!event.repeat) actions |= ACTION_SLEEP; }
    else if (WATER_TOOL.has(event.code)) { if (!event.repeat) actions |= ACTION_WATER_TOOL; }
    else if (HARVEST_TOOL.has(event.code)) { if (!event.repeat) actions |= ACTION_HARVEST_TOOL; }
    else if (SEED_TOOL.has(event.code)) { if (!event.repeat) actions |= ACTION_SEED_TOOL; }
    else if (SEED_KEYS.has(event.code)) { if (!event.repeat) seedPick = SEED_KEYS.get(event.code); }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Gardener steering: -1/0/1 on each axis. */
    move() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeSeedPick() {
      const picked = seedPick;
      seedPick = -1;
      return picked;
    },
    takeClick() {
      const at = click;
      click = null;
      return at;
    },
  };
}
