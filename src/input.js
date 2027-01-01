import { INPUT_STEPS, WALK_SHARE } from './logic/config.js';
import { clamp } from './logic/geometry.js';

const REACH = 66;
const DEAD_ZONE = 14;
const PULL = 2 * DEAD_ZONE;
const KEYS = {
  ArrowLeft: { turn: -1 },
  ArrowRight: { turn: 1 },
  ArrowUp: { forward: 1 },
  KeyA: { turn: -1 },
  KeyD: { turn: 1 },
  KeyW: { forward: 1 },
  Space: { poky: true },
};

const distanceTo = ({ left, right, top, bottom }, x, y) =>
  Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));

// Turn a slide into a share of full effect, from -1 to 1.
const shareOf = (slide) => {
  const share = clamp((Math.abs(slide) - DEAD_ZONE) / (REACH - DEAD_ZONE), 0, 1);
  return Math.sign(slide) * share;
};

// Walk from where the thumb landed, run above it, and stop below it.
const paceOf = (rise) => (rise <= -DEAD_ZONE ? 0 : WALK_SHARE + (1 - WALK_SHARE) * Math.max(0, shareOf(rise)));

const quantize = (share) => Math.round(share * INPUT_STEPS) / INPUT_STEPS;

const holdOf = ({ name, fromX, fromY }, x, y) => ({
  turn: shareOf(x - fromX),
  forward: name === 'forward' ? paceOf(fromY - y) : 0,
  poky: name === 'poky',
});

export const createInput = (controls, onPress) => {
  const buttons = [...controls.querySelectorAll('[data-button]')];
  const thumbs = new Map();
  const holds = new Map();
  const held = { turn: 0, forward: 0, poky: false };

  const refresh = () => {
    const all = [...holds.values()];
    held.turn = quantize(clamp(all.reduce((sum, { turn = 0 }) => sum + turn, 0), -1, 1));
    held.forward = quantize(Math.max(0, ...all.map(({ forward = 0 }) => forward)));
    held.poky = all.some(({ poky }) => poky);
    for (const button of buttons) button.classList.toggle('held', Boolean(held[button.dataset.button]));
  };
  const hold = (id, share) => {
    holds.set(id, share);
    refresh();
    onPress();
  };
  const drop = (id) => {
    thumbs.delete(id);
    holds.delete(id);
    refresh();
  };
  const release = () => {
    thumbs.clear();
    holds.clear();
    refresh();
  };

  // Pick the nearest, so a thumb that lands off a button still presses one.
  const buttonAt = ({ clientX, clientY }) => {
    const distances = buttons.map((button) => distanceTo(button.getBoundingClientRect(), clientX, clientY));
    return buttons[distances.indexOf(Math.min(...distances))].dataset.button;
  };

  const land = (event) => {
    const thumb = { name: buttonAt(event), fromX: event.clientX, fromY: event.clientY };
    thumbs.set(event.pointerId, thumb);
    hold(event.pointerId, holdOf(thumb, event.clientX, event.clientY));
  };
  // Drag the start along past full reach or pull, so sliding back answers at once.
  const slide = (thumb, { pointerId, clientX, clientY }) => {
    thumb.fromX = clamp(thumb.fromX, clientX - REACH, clientX + REACH);
    thumb.fromY = clamp(thumb.fromY, clientY - PULL, clientY + REACH);
    hold(pointerId, holdOf(thumb, clientX, clientY));
  };

  controls.addEventListener('pointerdown', land);
  addEventListener('pointermove', (event) => {
    const thumb = thumbs.get(event.pointerId);
    if (thumb) slide(thumb, event);
  });
  addEventListener('pointerup', (event) => drop(event.pointerId));
  addEventListener('pointercancel', (event) => drop(event.pointerId));

  // Leave shortcuts such as Ctrl+D to the browser.
  const isShortcut = ({ ctrlKey, metaKey, altKey }) => ctrlKey || metaKey || altKey;
  addEventListener('keydown', (event) => {
    if (KEYS[event.code] && !event.repeat && !isShortcut(event)) hold(event.code, KEYS[event.code]);
  });
  addEventListener('keyup', (event) => drop(event.code));

  return { held, release };
};
