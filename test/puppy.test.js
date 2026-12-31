import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GRACE_TIME,
  HIT_CHARGE,
  HIT_DAMAGE,
  KILL_CHARGE,
  MAX_HEALTH,
  MAX_POKINESS,
  MISS_CHARGE,
  POKY_DRAIN,
  PROGRESS_CHARGE,
  RUN_SPEED,
} from '../src/logic/config.js';
import { createSnake } from '../src/logic/snake.js';
import { stepWorld } from '../src/logic/world.js';
import { addShot, FORWARD, hold, IDLE, movePuppy, POKY, quietWorld } from './helpers.js';

const HERE = { x: 0, y: 0 };

function assertClose(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

test('a hit costs health, charges Pokiness, and uses up the shot', () => {
  const world = quietWorld();
  addShot(world, HERE);
  stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH - HIT_DAMAGE);
  assert.equal(world.puppy.pokiness, HIT_CHARGE);
  assert.equal(world.puppy.grace, GRACE_TIME);
  assert.deepEqual(world.shots, []);
});

test('grace blocks damage but still uses up shots', () => {
  const world = quietWorld();
  addShot(world, HERE);
  stepWorld(world, IDLE);
  hold(world, IDLE, GRACE_TIME - 0.1, () => {
    addShot(world, HERE);
  });
  stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH - HIT_DAMAGE);
  assert.equal(world.puppy.pokiness, HIT_CHARGE);
  assert.deepEqual(world.shots, []);
  hold(world, IDLE, 0.2);
  addShot(world, HERE);
  stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH - 2 * HIT_DAMAGE);
});

test('five hits end the run', () => {
  const world = quietWorld();
  for (let hit = 1; hit <= 5; hit += 1) {
    assert.equal(world.over, false);
    addShot(world, HERE);
    hold(world, IDLE, GRACE_TIME + 0.1);
  }
  assert.equal(world.puppy.health, 0);
  assert.equal(world.over, true);
});

test('god mode takes hits without harm', () => {
  const world = quietWorld({ god: true });
  addShot(world, HERE);
  stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH);
  assert.equal(world.puppy.pokiness, HIT_CHARGE);
  assert.ok(world.puppy.grace > 0);
});

test('touching a foe hurts', () => {
  const world = quietWorld();
  world.foes.push(createSnake({ x: 0, y: -0.5 }, world.puppy));
  stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH - HIT_DAMAGE);
  assert.equal(world.foes.length, 1);
});

test('Poky drains the meter, then lets go', () => {
  const world = quietWorld();
  world.puppy.pokiness = MAX_POKINESS;
  stepWorld(world, POKY);
  assert.equal(world.slow, true);
  hold(world, POKY, MAX_POKINESS / POKY_DRAIN - 0.1);
  assert.equal(world.slow, true);
  hold(world, POKY, 0.2);
  assert.equal(world.slow, false);
  assert.equal(world.puppy.pokiness, 0);
});

test('Poky needs the button and some Pokiness', () => {
  const world = quietWorld();
  stepWorld(world, POKY);
  assert.equal(world.slow, false);
  world.puppy.pokiness = 50;
  stepWorld(world, IDLE);
  assert.equal(world.slow, false);
  assert.equal(world.puppy.pokiness, 50);
});

test('walking with Poky held on an empty meter never slows', () => {
  const world = quietWorld();
  hold(world, { ...FORWARD, poky: true }, 2, () => assert.equal(world.slow, false));
});

test('only new progress charges Pokiness', () => {
  const world = quietWorld();
  hold(world, FORWARD, 3);
  assertClose(world.puppy.pokiness, world.progress * PROGRESS_CHARGE);
  const { pokiness } = world.puppy;
  movePuppy(world, { x: 0, y: 2 });
  hold(world, FORWARD, 1);
  assert.equal(world.puppy.pokiness, pokiness);
});

test('a kill charges Pokiness', () => {
  const world = quietWorld();
  world.foes.push(createSnake({ x: 0, y: 6 }, world.puppy));
  while (world.foes.length > 0) stepWorld(world, IDLE);
  assert.equal(world.puppy.pokiness, KILL_CHARGE);
});

test('a near miss charges Pokiness once', () => {
  const world = quietWorld();
  const shot = addShot(world, { x: 0.7, y: 2 }, Math.PI, 5);
  while (shot.y > 0.1) stepWorld(world, IDLE);
  assert.equal(world.puppy.pokiness, 0);
  hold(world, IDLE, 1);
  assert.equal(shot.missed, true);
  assert.equal(world.puppy.pokiness, MISS_CHARGE);
});

test('a wide shot and a hit are not near misses', () => {
  const wide = quietWorld();
  addShot(wide, { x: 1.2, y: 2 }, Math.PI, 5);
  hold(wide, IDLE, 1);
  assert.equal(wide.puppy.pokiness, 0);
  const hit = quietWorld();
  addShot(hit, { x: 0.2, y: 2 }, Math.PI, 5);
  hold(hit, IDLE, 1);
  assert.equal(hit.puppy.pokiness, HIT_CHARGE);
});

test('outrunning a shot is not a near miss', () => {
  const world = quietWorld();
  world.puppy.speed = RUN_SPEED;
  const shot = addShot(world, { x: 0, y: -0.6 }, 0, 5);
  hold(world, { ...IDLE, forward: 1 }, 0.25);
  assert.equal(shot.missed, false);
});

test('Pokiness stops at full', () => {
  const world = quietWorld();
  world.puppy.pokiness = MAX_POKINESS - 1;
  addShot(world, HERE);
  stepWorld(world, IDLE);
  assert.equal(world.puppy.pokiness, MAX_POKINESS);
});
