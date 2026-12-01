// Keyboard and pointer input. Held keys steer nothing here; one-shot presses (start, end day,
// sell, tool and seed shortcuts) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Pointer moves are reported in
// logical field coordinates, matching what the renderer draws.

import { CROPS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_SELL = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const TOOL_KEYS = { KeyT: 'till', KeyP: 'plant', KeyW: 'water', KeyH: 'harvest' };
const CONFIRM = new Set(['Space', 'Enter']);
const END_DAY = new Set(['KeyN']);
const SELL = new Set(['KeyS']);
const PAUSE = new Set(['Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  let toolKey = null;
  let seedKey = null;
  let pointer = { x: 0, y: 0, inside: false };
  let clicked = null;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (END_DAY.has(event.code)) actions |= ACTION_END_DAY;
    else if (SELL.has(event.code)) actions |= ACTION_SELL;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
    else if (TOOL_KEYS[event.code]) toolKey = TOOL_KEYS[event.code];
    else if (/^Digit[1-6]$/.test(event.code)) seedKey = CROPS[Number(event.code.slice(5)) - 1].id;
    else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    pointer = { ...toLogical(event.clientX, event.clientY), inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const at = toLogical(event.clientX, event.clientY);
    pointer = { ...at, inside: true };
    clicked = at;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A tool key pressed since the last call, or null. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = null;
      return taken;
    },
    /** A seed key (1..6) pressed since the last call, or null. */
    takeSeedKey() {
      const taken = seedKey;
      seedKey = null;
      return taken;
    },
    /** The pointer's logical position, and whether it is over the canvas. */
    pointer() {
      return pointer;
    },
    /** The last click's logical position since the last call, or null. */
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
  };
}
