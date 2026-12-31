import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CORRIDOR_HALF_WIDTH,
  GRACE_TIME,
  HIT_DAMAGE,
  LEAP_TIME,
  MAX_FOES,
  MAX_HEALTH,
  MAX_POKINESS,
  NUDGE_SPEED,
  RUN_SPEED,
  SNAKE_SPEED,
  TICK,
  TICK_RATE,
} from '../src/logic/config.js';
import { distanceBetween } from '../src/logic/geometry.js';
import { hypot } from '../src/logic/trig.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { runner, turret } from './bots.js';

// These rules hold for any seed and any tuning. The seeds only vary the play.
const SEEDS = [1, 2, 3];
const LONGEST = 60 * TICK_RATE;
const SLACK = 1e-9;

const TOP_SPEEDS = {
  snake: () => SNAKE_SPEED,
  grasshopper: ({ fromX, fromY, landX, landY }) => hypot(landX - fromX, landY - fromY) / LEAP_TIME,
};

function checkStride(mover, before, topSpeed) {
  assert.ok(mover.lastX === before.x && mover.lastY === before.y);
  assert.ok(distanceBetween(mover, before) <= topSpeed * TICK + SLACK);
}

function checkMoves({ puppy, foes, shots }, before) {
  checkStride(puppy, before.get(puppy), RUN_SPEED + NUDGE_SPEED);
  for (const foe of foes.filter((mover) => before.has(mover))) {
    checkStride(foe, before.get(foe), TOP_SPEEDS[foe.kind](foe));
  }
  for (const shot of shots.filter((mover) => before.has(mover))) {
    checkStride(shot, before.get(shot), hypot(shot.vx, shot.vy));
  }
}

function checkPuppy({ puppy, progress, over }, before) {
  const lost = before.health - puppy.health;
  assert.ok(lost === 0 || (lost === Math.min(HIT_DAMAGE, before.health) && puppy.grace === GRACE_TIME));
  assert.equal(over, puppy.health === 0);
  assert.ok(puppy.health <= MAX_HEALTH);
  assert.ok(puppy.pokiness >= 0 && puppy.pokiness <= MAX_POKINESS);
  assert.ok(puppy.y >= 0 && puppy.y <= progress);
}

function checkFoes({ puppy, foes }) {
  assert.ok(foes.length <= MAX_FOES);
  assert.ok(foes.every(({ health }) => health > 0));
  for (const { x } of [puppy, ...foes]) assert.ok(Math.abs(x) <= CORRIDOR_HALF_WIDTH);
}

function play(world, bot) {
  while (!world.over && world.tick < LONGEST) {
    const { puppy, foes, shots } = world;
    const before = new Map([puppy, ...foes, ...shots].map((mover) => [mover, { ...mover }]));
    stepWorld(world, bot(world));
    checkMoves(world, before);
    checkPuppy(world, before.get(puppy));
    checkFoes(world);
  }
}

for (const bot of [runner, turret]) {
  test(`the rules hold while the ${bot.name} plays`, () => {
    for (const seed of SEEDS) play(createWorld({ seed }), bot);
  });
}
