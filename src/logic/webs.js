import {
  NUDGE_SPEED, PUPPY_RADIUS, WEB_AHEAD, WEB_RADIUS, WEB_REACH, WEB_SLANT,
} from './config.js';
import { clamp, distanceBetween } from './geometry.js';
import { reachAt } from './path.js';
import { pushPuppy } from './puppy.js';
import { nextRandom } from './random.js';

// String a slanted strand across the puppy's way, just before the spider. Span the bridge from rail to rail.
export function spinWeb({ level, random, puppy }, { x, y }) {
  const webY = y + (puppy.y < y ? -WEB_AHEAD : WEB_AHEAD);
  const slope = (nextRandom(random) * 2 - 1) * WEB_SLANT;
  const reach = reachAt(level, webY);
  const middle = (x + puppy.x) / 2;
  const [left, right] = reach < Infinity ? [-reach, reach] : [middle - WEB_REACH, middle + WEB_REACH];
  const endAt = (endX) => ({ x: endX, y: webY + slope * (endX - x) });
  return { left: endAt(left), right: endAt(right) };
}

// Push him back from the nearest strand, even where two cross.
export function blockPuppy(world) {
  const { foes, puppy } = world;
  const gapTo = (spot) => distanceBetween(spot, puppy);
  const spots = foes.filter(({ web }) => web).map(({ web }) => nearestOn(web, puppy));
  const [nearest] = spots.sort((a, b) => gapTo(a) - gapTo(b));
  if (nearest && gapTo(nearest) <= WEB_RADIUS + PUPPY_RADIUS) pushPuppy(world, nearest, NUDGE_SPEED);
}

export function nearestOn({ left, right }, { x, y }) {
  const width = right.x - left.x;
  const rise = right.y - left.y;
  const share = clamp(((x - left.x) * width + (y - left.y) * rise) / (width * width + rise * rise), 0, 1);
  return { x: left.x + width * share, y: left.y + rise * share };
}
