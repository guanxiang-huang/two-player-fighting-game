// Keyboard input for both players sharing one keyboard, plus a hook
// for scripted pads (the screenshot staging drives the pads directly).
// A pad is { left, right, jump, guard, jab, kick, roundhouse, special }
// where the attack/jump fields are true only on the step they are pressed.

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  guard: ['KeyS'],
  jab: ['KeyF'],
  kick: ['KeyG'],
  roundhouse: ['KeyH'],
  special: ['KeyJ'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  guard: ['ArrowDown'],
  jab: ['Numpad1', 'Comma'],
  kick: ['Numpad2', 'Period'],
  roundhouse: ['Numpad3', 'Slash'],
  special: ['Numpad0', 'Quote'],
};

export const GLOBAL_KEYS = {
  start: ['Enter', 'NumpadEnter'],
  pause: ['KeyP'],
  rematch: ['KeyR'],
  mute: ['KeyM'],
};

function blankPad() {
  return { left: false, right: false, jump: false, guard: false, jab: false, kick: false, roundhouse: false, special: false };
}

export function createInput() {
  const down = new Set();
  const pressed = new Set();
  let override = null; // fn(step) => [pad0, pad1], set by the shot stager
  let step = 0;

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  }
  function onKeyUp(e) {
    down.delete(e.code);
  }

  function padFromKeys(map, edge) {
    const pad = blankPad();
    for (const [action, codes] of Object.entries(map)) {
      const held = codes.some((c) => down.has(c));
      const hit = codes.some((c) => edge.has(c));
      pad[action] = action === 'jab' || action === 'kick' || action === 'roundhouse' || action === 'special' || action === 'jump' ? hit : held;
    }
    return pad;
  }

  return {
    attach() {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
    },
    // One fixed step of pads. Edge presses (attacks, jump) are consumed here.
    poll() {
      step++;
      if (override) {
        const pads = override(step);
        pressed.clear();
        return pads;
      }
      const edge = new Set(pressed);
      pressed.clear();
      return [padFromKeys(P1_KEYS, edge), padFromKeys(P2_KEYS, edge)];
    },
    // True if any of the codes was pressed since the last poll.
    wasPressed(codes) {
      return codes.some((c) => pressed.has(c));
    },
    // Discard queued presses (called once a frame after the game reads them).
    clearPressed() {
      pressed.clear();
    },
    // Drop just these codes from the queue (global keys the game handled),
    // leaving attack/jump edges for the next step's poll().
    consume(codes) {
      for (const c of codes) pressed.delete(c);
    },
    setOverride(fn) {
      override = fn;
    },
    clearOverride() {
      override = null;
    },
    get step() {
      return step;
    },
  };
}
