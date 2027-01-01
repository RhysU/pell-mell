import { CREAM_TIME, FAST_SCALE, PATCH_RADIUS, SLOW_SCALE, TICK } from './config.js';
import { distanceBetween } from './geometry.js';

// Hinder him one way at a time: a blanket, else cream.
export function creamPuppy({ puppy }) {
  if (!puppy.blanketed) puppy.cream = CREAM_TIME;
}

// Cream is Poky in reverse. Together their factors cancel.
export function paceOf({ slow, puppy }) {
  return (slow ? SLOW_SCALE : 1) * (puppy.cream > 0 ? FAST_SCALE : 1);
}

export function blanketPuppy({ puppy }) {
  if (puppy.blanketed) return;
  Object.assign(puppy, { blanketed: true, spun: 0, cream: 0 });
}

export function isSlipping({ puppy, patches }) {
  if (puppy.blanketed) return false;
  return patches.some((patch) => distanceBetween(patch, puppy) <= PATCH_RADIUS);
}

// Wear off the cream, and throw off the blanket after one full turn.
export function shedHindrance(puppy) {
  puppy.cream = Math.max(0, puppy.cream - TICK);
  if (!puppy.blanketed) return;
  puppy.spun += puppy.turnRate * TICK;
  puppy.blanketed = Math.abs(puppy.spun) < 2 * Math.PI;
}
