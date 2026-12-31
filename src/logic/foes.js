import {
  FOE_RANGE,
  GRASSHOPPER_RADIUS,
  GRASSHOPPER_REACH_HEIGHT,
  HURT_TIME,
  KILL_CHARGE,
  NUDGE_SPEED,
  PUFF_TIME,
  PUPPY_RADIUS,
  SNAKE_RADIUS,
} from './config.js';
import { distanceBetween, rememberPlace } from './geometry.js';
import { stepGrasshopper } from './grasshopper.js';
import { chargePokiness, pushPuppy } from './puppy.js';
import { stepSnake, turnTail } from './snake.js';

const STEPS = { snake: stepSnake, grasshopper: stepGrasshopper };
const RADII = { snake: SNAKE_RADIUS, grasshopper: GRASSHOPPER_RADIUS };

export function stepFoes(world, elapsed) {
  for (const foe of world.foes) {
    rememberPlace(foe);
    foe.age += elapsed;
    foe.hurt = Math.max(0, foe.hurt - elapsed);
    STEPS[foe.kind](world, foe, elapsed);
  }
  world.foes = world.foes.filter((foe) => distanceBetween(foe, world.puppy) <= FOE_RANGE);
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
  pushPuppy(world, foe, NUDGE_SPEED);
  if (foe.kind === 'snake') turnTail(foe, world.puppy);
}

function touches(foe, spot, radius) {
  return isInReach(foe) && distanceBetween(foe, spot) <= RADII[foe.kind] + radius;
}

function isInReach({ kind, height }) {
  return kind !== 'grasshopper' || height < GRASSHOPPER_REACH_HEIGHT;
}

function hurtFoe(foe) {
  foe.health -= 1;
  foe.hurt = HURT_TIME;
}

function bury({ puffs, puppy }, { x, y }) {
  puffs.push({ x, y, age: 0 });
  chargePokiness(puppy, KILL_CHARGE);
}
