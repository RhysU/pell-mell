import { createCaterpillar } from './caterpillar.js';
import {
  BLANKET_RADIUS,
  BOWL_COUNT,
  BOWL_SPEED,
  DROP_HEIGHT,
  EMPTY_COUNT,
  LOB_HEIGHT,
  LOB_TIME,
  PATCHES,
  PUPPY_RADIUS,
  SANCTUARY_RADIUS,
  SEED_COUNT,
  SEED_SPEED,
  SPLAT_RADIUS,
} from './config.js';
import { angleTo, distanceBetween, placeAt, rememberPlace, spotToward } from './geometry.js';
import { landGrasshopper } from './grasshopper.js';
import { blanketPuppy } from './hindrance.js';
import { followArc, startLeap } from './leap.js';
import { createLizard } from './lizard.js';
import { dessertSpot } from './path.js';
import { hurtPuppy } from './puppy.js';
import { fireRing } from './shots.js';
import { createSnake } from './snake.js';
import { landSpider } from './spider.js';
import { createToad } from './toad.js';

// Each lob lands as a patch, a ring of shots, both, a foe, or a cover. Only a ring hurts.
const KINDS = {
  strawberry: { patch: 'slick', ring: { count: SEED_COUNT, speed: SEED_SPEED } },
  dollop: { patch: 'mire' },
  bowl: { ring: { count: BOWL_COUNT, speed: BOWL_SPEED } },
  empty: { ring: { count: EMPTY_COUNT, speed: BOWL_SPEED } },
  blanket: { covers: true },
  snake: { hatch: (world, spot) => createSnake(spot, world.puppy) },
  grasshopper: { hatch: landGrasshopper },
  toad: { hatch: (world, spot) => createToad(spot) },
  spider: { hatch: landSpider },
  caterpillar: { hatch: (world, spot) => createCaterpillar(spot, world.puppy) },
  lizard: { hatch: createLizard },
};

export function lob(world, kind, from, spot) {
  const thrown = { kind, ...placeAt(from), height: 0, lastHeight: 0 };
  startLeap(thrown, spareDessert(world, kind, spot));
  world.lobs.push(thrown);
}

// Keep the whole patch or splash off the dessert. Shots still reach it.
function spareDessert({ level }, kind, spot) {
  if (!level.dessert) return spot;
  const dessert = dessertSpot(level);
  const clearance = SANCTUARY_RADIUS + (PATCHES[KINDS[kind].patch]?.radius ?? SPLAT_RADIUS);
  if (distanceBetween(dessert, spot) >= clearance) return spot;
  return spotToward(dessert, angleTo(dessert, spot), clearance);
}

// Drop one from straight above.
export function dropLob(world, kind, spot) {
  lob(world, kind, spot, spot);
  Object.assign(world.lobs.at(-1), { drops: true, height: DROP_HEIGHT, lastHeight: DROP_HEIGHT });
}

export function isHarmful({ kind }) {
  return Boolean(KINDS[kind].ring);
}

export function stepLobs(world, elapsed) {
  const landed = new Set();
  for (const thrown of world.lobs) {
    rememberPlace(thrown);
    thrown.clock += elapsed;
    if (followArc(thrown, LOB_TIME, LOB_HEIGHT)) landed.add(thrown);
    if (thrown.drops) thrown.height = DROP_HEIGHT * (1 - fallShare(thrown) * fallShare(thrown));
  }
  world.lobs = world.lobs.filter((thrown) => !landed.has(thrown));
  for (const thrown of landed) splat(world, thrown);
}

export function fallShare({ clock }) {
  return Math.min(1, clock / LOB_TIME);
}

export function dryPatches(world, elapsed) {
  for (const patch of world.patches) patch.age += elapsed;
  world.patches = world.patches.filter(({ kind, age }) => age < PATCHES[kind].time);
}

function splat(world, thrown) {
  const { x, y, kind } = thrown;
  const { patch, ring, hatch, covers } = KINDS[kind];
  if (patch && !isCrowded(world, thrown, patch)) world.patches.push({ kind: patch, x, y, age: 0 });
  if (ring) burst(world, thrown, ring);
  if (hatch) world.foes.push(hatch(world, { x, y }));
  if (covers && distanceBetween(thrown, world.puppy) <= BLANKET_RADIUS + PUPPY_RADIUS) blanketPuppy(world);
}

// Keep slicks apart. Mires may overlap.
function isCrowded({ patches }, spot, kind) {
  const isTouching = (patch) => patch.kind === kind && distanceBetween(patch, spot) < 2 * PATCHES[kind].radius;
  return kind === 'slick' && patches.some(isTouching);
}

function burst(world, thrown, { count, speed }) {
  fireRing(world, thrown, count, { speed });
  if (distanceBetween(thrown, world.puppy) <= SPLAT_RADIUS) hurtPuppy(world, thrown.kind);
}
