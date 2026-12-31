import { angleTo, clamp, distanceBetween, turnBetween } from '../src/logic/geometry.js';
import { IDLE } from './helpers.js';

// Head for the goal and ignore foes.
export function runner() {
  return { ...IDLE, forward: 1 };
}

// Stand still and aim at the nearest foe.
export function turret({ puppy, foes }) {
  const [nearest] = foes.toSorted((a, b) => distanceBetween(a, puppy) - distanceBetween(b, puppy));
  if (!nearest) return IDLE;
  return { ...IDLE, turn: clamp(2 * turnBetween(puppy.facing, angleTo(puppy, nearest)), -1, 1), poky: !puppy.tapped };
}
