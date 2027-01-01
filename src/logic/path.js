import { DESSERT_BEYOND, OPEN_REACH } from './config.js';
import { clamp } from './geometry.js';
import { createRandom, nextRandom } from './random.js';
import { cos, sin } from './trig.js';

// Swing at most this far to either side, a bend at each gap. Straighten over the taper.
const WANDER = { most: 7, gap: 26, taper: 24, seed: 12 };
const BENDS = drawBends(13);

// The boss waits past the goal, at the top of the hill. Mother waits beyond the first fence.
export function goalOf({ stretches }) {
  const { start, length } = stretches.at(-1);
  return start + length;
}

// The dessert stands past the goal, where the boss fights.
export function dessertSpot(level) {
  return { x: 0, y: goalOf(level) + DESSERT_BEYOND };
}

export function stretchAt({ stretches }, y) {
  return stretches.findLast(({ start }) => start <= y) ?? stretches[0];
}

// Measure the path as drawn. Keep the first width behind the start.
// Taper into a narrow stretch, a step in for each step along.
export function halfWidthAt({ stretches }, spotY) {
  const y = Math.max(0, spotY);
  let narrowest = Infinity;
  for (const { start, length, halfWidth } of stretches) {
    narrowest = Math.min(narrowest, halfWidth + Math.max(0, start - y, y - start - length));
  }
  return narrowest;
}

// Wander left and right as drawn. Run straight at the fence, the bridge, and the goal.
export function middleAt(level, y) {
  const straight = level.stretches.filter(({ wanders }) => !wanders);
  const gaps = straight.map(({ start, length }) => Math.max(start - y, y - start - length));
  const clear = clamp(Math.min(y, goalOf(level) - y, ...gaps) / WANDER.taper, 0, 1);
  return clear === 0 ? 0 : WANDER.most * ease(clear) * bendAt(y / WANDER.gap);
}

// Measure how far a spot lies beyond the edge of the path.
export function strayFrom(level, { x, y }) {
  return Math.max(0, Math.abs(x - middleAt(level, y)) - halfWidthAt(level, y));
}

function bendAt(place) {
  const index = Math.floor(place);
  const [from, to] = [BENDS[index], BENDS[index + 1]];
  return from + (to - from) * ease(place - index);
}

function ease(share) {
  return share * share * (3 - 2 * share);
}

function drawBends(count) {
  const random = createRandom(WANDER.seed);
  return Array.from({ length: count }, () => 2 * nextRandom(random) - 1);
}

// Only the fence and the bridge have walls. All else is open.
function wallsAt({ stretches }, y) {
  return stretches.find(({ walled, start, length }) => walled && (y > start || start === 0) && y < start + length);
}

export function reachAt(level, y) {
  return wallsAt(level, y)?.halfWidth ?? Infinity;
}

// Nobody gets behind the first fence, at 0.
export function isOutside(level, { x, y }) {
  return y < 0 || Math.abs(x) > reachAt(level, y);
}

export function isAtWall(level, { x, y }) {
  return Math.abs(x) === reachAt(level, y);
}

// Stop a mover at the nearest fence, wall, or bank. Slide him along a bank toward the bridge.
export function keepInside(level, spot) {
  const { x } = spot;
  const y = Math.max(0, spot.y);
  if (!isOutside(level, { x, y })) return { x, y };
  const { start, length, halfWidth } = wallsAt(level, y);
  const side = Math.sign(x);
  const back = start === 0 ? Infinity : y - start;
  const ahead = start + length - y;
  const along = Math.min(back, ahead);
  if (Math.abs(x) - halfWidth <= along) return { x: side * halfWidth, y };
  return { x: x - side * along, y: back < ahead ? start : start + length };
}

export function clampToRoute(level, { x, y }) {
  return keepInside(level, { x: clamp(x, -OPEN_REACH, OPEN_REACH), y: clamp(y, 0, goalOf(level)) });
}

export function clampToHilltop(level, { x, y }) {
  const goal = goalOf(level);
  return {
    x: clamp(x, -OPEN_REACH, OPEN_REACH),
    y: clamp(y, Math.max(0, goal - OPEN_REACH), goal + OPEN_REACH),
  };
}

// Find a spot at this distance. Slide it along a wall, or turn it back from the fence and the water.
export function spotAround(level, { x, y }, angle, distance) {
  const reach = reachAt(level, y);
  const spotX = clamp(x + sin(angle) * distance, -reach, reach);
  const along = Math.sqrt(Math.max(0, distance * distance - (spotX - x) * (spotX - x)));
  const stride = cos(angle) < 0 ? -along : along;
  const spot = { x: spotX, y: y + stride };
  return isOutside(level, spot) ? { x: spotX, y: y - stride } : spot;
}
