import { CREAM_TIME, FAST_SCALE, PATCHES, SHOVE_SPEED, SHOVE_TIME, SLOW_SCALE, TICK } from './config.js';
import { distanceBetween } from './geometry.js';
import { pushPuppy } from './puppy.js';
import { nextRandom } from './random.js';

// Hinder him one way at a time: a blanket, else cream.
export function creamPuppy({ puppy }) {
  if (!puppy.blanketed) puppy.cream = CREAM_TIME;
}

// Cream speeds up the world, and Poky slows it. Together their factors multiply.
export function paceOf({ slow, puppy }) {
  return (slow ? SLOW_SCALE : 1) * (puppy.cream > 0 ? FAST_SCALE : 1);
}

export function blanketPuppy({ puppy }) {
  if (puppy.blanketed) return;
  Object.assign(puppy, { blanketed: true, spun: 0, cream: 0 });
}

// Send him tumbling, to land facing any way at all.
export function shovePuppy(world, spot) {
  pushPuppy(world, spot, SHOVE_SPEED);
  Object.assign(world.puppy, { shoved: SHOVE_TIME, tumble: (nextRandom(world.random) * 2 - 1) * Math.PI });
}

// Find the patch he stands in. A blanket spares him the ground.
export function patchUnder({ puppy, patches }, kind) {
  if (puppy.blanketed) return undefined;
  const isUnder = (patch) => distanceBetween(patch, puppy) <= PATCHES[kind].radius;
  return patches.findLast((patch) => patch.kind === kind && isUnder(patch));
}

// Wear off the cream and the shove, and throw off the blanket after one full turn.
export function shedHindrance(puppy) {
  puppy.cream = Math.max(0, puppy.cream - TICK);
  puppy.shoved = Math.max(0, puppy.shoved - TICK);
  if (!puppy.blanketed) return;
  puppy.spun += puppy.turnRate * TICK;
  puppy.blanketed = Math.abs(puppy.spun) < 2 * Math.PI;
}
