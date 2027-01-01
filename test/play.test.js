import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FAST_SCALE,
  CHARGE_SPEED,
  CRAWL_SPEED,
  DART_SPEED,
  GRACE_TIME,
  HIT_DAMAGE,
  HOP_TIME,
  LEAP_TIME,
  MAX_HASTE,
  MAX_HEALTH,
  MAX_POKINESS,
  POUNCE_TIME,
  PROWL_SPEED,
  RUN_SPEED,
  SCURRY_TIME,
  SHOVE_SPEED,
  SNAKE_SPEED,
  TICK,
  TICK_RATE,
} from '../src/logic/config.js';
import { distanceBetween } from '../src/logic/geometry.js';
import { LEVELS } from '../src/logic/levels.js';
import { phaseOf } from '../src/logic/mother.js';
import { isOutside, stretchAt } from '../src/logic/path.js';
import { hypot } from '../src/logic/trig.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { createCompetent, createDodger, runner, turret } from './bots.js';

// These rules hold for any seed and any tuning. The seeds only vary the play.
const SEEDS = [1, 2, 3];
const LONGEST = 200 * TICK_RATE;
const SLACK = 1e-9;
// A bank pushes a mover sideways as far as he would go ahead.
const DETOUR = 2;

const TOP_SPEEDS = {
  snake: () => SNAKE_SPEED,
  grasshopper: (leaper) => leapSpeed(leaper, LEAP_TIME),
  toad: (leaper) => leapSpeed(leaper, HOP_TIME),
  spider: (leaper) => leapSpeed(leaper, SCURRY_TIME),
  caterpillar: () => CRAWL_SPEED,
  lizard: () => DART_SPEED,
  sibling: (leaper) => Math.max(PROWL_SPEED, CHARGE_SPEED, leapSpeed(leaper, POUNCE_TIME)),
};

function leapSpeed({ fromX = 0, fromY = 0, landX = 0, landY = 0 }, time) {
  return hypot(landX - fromX, landY - fromY) / time;
}

function checkStride(mover, before, topSpeed) {
  assert.ok(mover.lastX === before.x && mover.lastY === before.y);
  assert.ok(distanceBetween(mover, before) <= topSpeed * TICK + SLACK);
}

function checkMoves({ puppy, foes, shots }, before) {
  checkStride(puppy, before.get(puppy), DETOUR * (RUN_SPEED + SHOVE_SPEED));
  for (const foe of foes.filter((mover) => before.has(mover))) {
    checkStride(foe, before.get(foe), FAST_SCALE * DETOUR * TOP_SPEEDS[foe.kind](foe));
  }
  for (const shot of shots.filter((mover) => before.has(mover))) {
    checkStride(shot, before.get(shot), FAST_SCALE * hypot(shot.vx, shot.vy));
  }
}

function checkPuppy({ level, puppy, progress, atBoss }, before) {
  const lost = before.health - puppy.health;
  const healed = atBoss && puppy.health === MAX_HEALTH;
  assert.ok(lost === 0 || healed || (lost === Math.min(HIT_DAMAGE, before.health) && puppy.grace === GRACE_TIME));
  assert.ok(puppy.pokiness >= 0 && puppy.pokiness <= MAX_POKINESS);
  if (atBoss) return;
  assert.ok(puppy.y >= 0 && puppy.y <= progress);
  assert.ok(!isOutside(level, puppy));
}

function checkFoes(world, before) {
  const { level, progress, foes, mother } = world;
  const { maxFoes } = mother ? phaseOf(world) : stretchAt(level, progress);
  assert.ok(foes.length <= Math.max(before, maxFoes * MAX_HASTE));
  assert.ok(foes.every(({ health }) => health > 0));
  const snakes = foes.filter(({ kind }) => kind === 'snake');
  assert.ok(!snakes.some((snake) => isOutside(level, snake)));
}

function play(world, bot) {
  while (!world.over && world.tick < LONGEST) {
    const { puppy, foes, shots, lull } = world;
    const before = new Map([puppy, ...foes, ...shots].map((mover) => [mover, { ...mover }]));
    stepWorld(world, bot(world));
    if (lull > 0) continue;
    if (world.lull === 0) checkMoves(world, before);
    checkPuppy(world, before.get(puppy));
    checkFoes(world, foes.length);
  }
  assert.ok(!world.over || world.won || world.lives === 0);
  return world;
}

for (const level of Object.keys(LEVELS).map(Number)) {
  for (const createBot of [() => runner, () => turret, createDodger, createCompetent]) {
    test(`the rules hold while the ${createBot().name} plays level ${level}`, () => {
      for (const seed of SEEDS) play(createWorld({ seed, level }), createBot());
    });
  }
}
