import { caterpillar } from './caterpillar.js';
import {
  FOE_RANGE,
  HURT_TIME,
  KILL_CHARGE,
  NUDGE_SPEED,
  PATIENCE,
  PUFF_TIME,
  PUPPY_RADIUS,
} from './config.js';
import { distanceBetween, rememberPlace } from './geometry.js';
import { grasshopper } from './grasshopper.js';
import { lizard } from './lizard.js';
import { chargePokiness, pushPuppy } from './puppy.js';
import { sibling } from './sibling.js';
import { snake } from './snake.js';
import { spider } from './spider.js';
import { toad } from './toad.js';

const KINDS = { snake, grasshopper, toad, spider, caterpillar, lizard, sibling };

export function stepFoes(world, elapsed) {
  for (const foe of world.foes) {
    rememberPlace(foe);
    foe.age += elapsed;
    foe.hurt = Math.max(0, foe.hurt - elapsed);
    KINDS[foe.kind].step(world, foe, elapsed);
  }
  world.foes = world.foes.filter((foe) => foe.kind === 'sibling' || distanceBetween(foe, world.puppy) <= FOE_RANGE);
}

export function agePuffs(world, elapsed) {
  for (const puff of world.puffs) puff.age += elapsed;
  world.puffs = world.puffs.filter(({ age }) => age < PUFF_TIME);
}

export function landBarks(world) {
  world.barks = world.barks.filter((bark) => {
    const foe = world.foes.find((candidate) => candidate.health > 0 && touches(candidate, bark, 0));
    if (foe) hurtFoe(foe);
    return !foe;
  });
  for (const foe of world.foes) if (foe.health === 0) bury(world, foe);
  world.foes = world.foes.filter(({ health }) => health > 0);
}

export function touchPuppy(world) {
  const foe = world.foes.find((candidate) => touches(candidate, world.puppy, PUPPY_RADIUS));
  if (!foe) return;
  // Let a shove run its course.
  if (world.puppy.shoved === 0) pushPuppy(world, foe, NUDGE_SPEED);
  KINDS[foe.kind].bump?.(world, foe);
}

function touches(foe, spot, radius) {
  const { radius: girth, reachHeight = Infinity } = KINDS[foe.kind];
  return foe.height < reachHeight && distanceBetween(foe, spot) <= girth + radius;
}

function hurtFoe(foe) {
  foe.health -= 1;
  foe.hurt = HURT_TIME;
}

// Reward no kills to a puppy who dawdles.
function bury(world, { x, y }) {
  const { puffs, puppy, idle } = world;
  world.felled += 1;
  puffs.push({ x, y, age: 0 });
  if (idle <= PATIENCE) chargePokiness(puppy, KILL_CHARGE);
}
