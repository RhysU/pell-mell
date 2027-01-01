import { CLUMP_RADIUS, CLUMP_SPREAD } from './config.js';
import { distanceBetween } from './geometry.js';
import { createRandom, nextRandom } from './random.js';

// Grow clumps on the path and out to either side. Most hide nobody.
export function growGrass(level, seed) {
  const random = createRandom(seed);
  return level.stretches.flatMap(({ clumps, ...stretch }) => (clumps ? [
    ...sow(random, stretch, clumps.path, 0, stretch.halfWidth),
    ...sow(random, stretch, clumps.sides, stretch.halfWidth, CLUMP_SPREAD),
  ] : []));
}

function sow(random, { start, length }, count, from, to) {
  return Array.from({ length: count }, () => ({
    x: (nextRandom(random) < 0.5 ? -1 : 1) * (from + nextRandom(random) * (to - from)),
    y: start + nextRandom(random) * length,
  }));
}

// Mow down every clump a bark meets. None stops a bark.
export function cutGrass(world) {
  const { clumps, barks, puffs } = world;
  const ys = barks.map(({ y }) => y);
  const [from, to] = [Math.min(...ys) - CLUMP_RADIUS, Math.max(...ys) + CLUMP_RADIUS];
  const isCut = (clump) => barks.some((bark) => distanceBetween(bark, clump) <= CLUMP_RADIUS);
  // Compare y first, since most clumps are far along the way.
  const cut = clumps.filter((clump) => clump.y >= from && clump.y <= to && isCut(clump));
  if (cut.length === 0) return;
  world.clumps = clumps.filter((clump) => !cut.includes(clump));
  puffs.push(...cut.map(({ x, y }) => ({ x, y, age: 0 })));
}

export function nearestClump({ clumps }, spot) {
  return clumps.toSorted((a, b) => distanceBetween(a, spot) - distanceBetween(b, spot))[0];
}

export function isInGrass({ clumps }, { x, y }) {
  return clumps.some((clump) => clump.x === x && clump.y === y);
}
