// Keyboard and mouse input for Gobble Dash.
// Keys: Space / ArrowUp / W jump, ArrowDown / S duck, R restart, P pause,
// Enter/Space confirm on menus. A mouse click (or tap) jumps, and holding the
// pointer down ducks. The game reads actions once per frame with takeActions
// and polls the held keys with isDown.

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_RESTART = 8;
export const ACTION_PAUSE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const RESTART_KEYS = new Set(['KeyR']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;

  function keyDown(event) {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACTION_JUMP;
      held.add('jump');
      event.preventDefault();
    } else if (DUCK_KEYS.has(event.code)) {
      held.add('duck');
      event.preventDefault();
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (RESTART_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACTION_RESTART;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACTION_PAUSE;
    }
  }

  function keyUp(event) {
    if (JUMP_KEYS.has(event.code)) held.delete('jump');
    if (DUCK_KEYS.has(event.code)) held.delete('duck');
  }

  function pointerDown(event) {
    // A click (or tap) is a jump; ducking stays on the keyboard.
    event.preventDefault();
    queued |= ACTION_JUMP;
    held.add('jump');
  }

  function pointerUp() {
    held.delete('jump');
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Actions queued since the last call, as a bitmask; the queue clears. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** Whether the duck key is held down right now. */
    isDucking() {
      return held.has('duck');
    },
    /** Whether the jump key is held down right now. */
    isJumpHeld() {
      return held.has('jump');
    },
    destroy() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      canvas.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('pointerup', pointerUp);
    },
  };
}
