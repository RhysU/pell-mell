import {
  BOWL_COUNT, BOWL_SPEED, LOB_HEIGHT, LOB_TIME, PATCHES, SEED_COUNT, SEED_SPEED, SPLAT_RADIUS,
} from './config.js';
import { distanceBetween, placeAt, rememberPlace } from './geometry.js';
import { followArc, startLeap } from './leap.js';
import { hurtPuppy } from './puppy.js';
import { fireRing } from './shots.js';

// Each lob lands as a patch, a ring of shots, or both. Only a ring hurts.
const KINDS = {
  strawberry: { patch: 'slick', ring: { count: SEED_COUNT, speed: SEED_SPEED } },
  dollop: { patch: 'mire' },
  bowl: { ring: { count: BOWL_COUNT, speed: BOWL_SPEED } },
};

export function lob({ lobs }, kind, from, spot) {
  const thrown = { kind, ...placeAt(from), height: 0, lastHeight: 0 };
  startLeap(thrown, spot);
  lobs.push(thrown);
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
  }
  world.lobs = world.lobs.filter((thrown) => !landed.has(thrown));
  for (const thrown of landed) splat(world, thrown);
}

export function dryPatches(world, elapsed) {
  for (const patch of world.patches) patch.age += elapsed;
  world.patches = world.patches.filter(({ kind, age }) => age < PATCHES[kind].time);
}

function splat(world, thrown) {
  const { x, y, kind } = thrown;
  const { patch, ring } = KINDS[kind];
  if (patch) world.patches.push({ kind: patch, x, y, age: 0 });
  if (ring) burst(world, thrown, ring);
}

function burst(world, thrown, { count, speed }) {
  fireRing(world, thrown, count, { speed });
  if (distanceBetween(thrown, world.puppy) <= SPLAT_RADIUS) hurtPuppy(world, thrown.kind);
}
