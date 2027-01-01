import {
  BERRY_HEIGHT,
  BERRY_TIME,
  PATCH_TIME,
  SEED_COUNT,
  SEED_SPEED,
  SPLAT_RADIUS,
} from './config.js';
import { distanceBetween, placeAt, rememberPlace } from './geometry.js';
import { followArc, startLeap } from './leap.js';
import { hurtPuppy } from './puppy.js';
import { fireRing } from './shots.js';

export function lobBerry({ berries }, from, spot) {
  const berry = { kind: 'strawberry', ...placeAt(from), height: 0, lastHeight: 0 };
  startLeap(berry, spot);
  berries.push(berry);
}

export function stepBerries(world, elapsed) {
  const landed = new Set();
  for (const berry of world.berries) {
    rememberPlace(berry);
    berry.clock += elapsed;
    if (followArc(berry, BERRY_TIME, BERRY_HEIGHT)) landed.add(berry);
  }
  world.berries = world.berries.filter((berry) => !landed.has(berry));
  for (const berry of landed) splat(world, berry);
}

export function dryPatches(world, elapsed) {
  for (const patch of world.patches) patch.age += elapsed;
  world.patches = world.patches.filter(({ age }) => age < PATCH_TIME);
}

function splat(world, berry) {
  const { x, y, kind } = berry;
  world.patches.push({ x, y, age: 0 });
  fireRing(world, berry, SEED_COUNT, { speed: SEED_SPEED });
  if (distanceBetween(berry, world.puppy) <= SPLAT_RADIUS) hurtPuppy(world, kind);
}
