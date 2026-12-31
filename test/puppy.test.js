import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CORRIDOR_HALF_WIDTH,
  GRACE_TIME,
  HIT_CHARGE,
  HIT_DAMAGE,
  KILL_CHARGE,
  LETTER_POKINESS,
  LETTER_TIME,
  MAX_HEALTH,
  MAX_POKINESS,
  MISS_CHARGE,
  NUDGE_SPEED,
  PROGRESS_CHARGE,
  PUSH_BRAKING,
  RUN_SPEED,
  TICK,
} from '../src/logic/config.js';
import { pushPuppy } from '../src/logic/puppy.js';
import { createSnake } from '../src/logic/snake.js';
import { stepWorld } from '../src/logic/world.js';
import { addShot, assertClose, FORWARD, hold, IDLE, movePuppy, POKY, quietWorld } from './helpers.js';

const HERE = { x: 0, y: 0 };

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

test('touching a foe nudges him back without harm', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 10 });
  const snake = createSnake({ x: 0, y: 10.7 }, world.puppy);
  world.foes.push(snake);
  hold(world, IDLE, 0.1);
  assert.ok(world.puppy.y < 10 && world.puppy.y > 8.5);
  assert.equal(world.puppy.health, MAX_HEALTH);
  assert.equal(world.puppy.grace, 0);
  world.foes = [];
  hold(world, IDLE, 1);
  const { y } = world.puppy;
  hold(world, IDLE, 0.5);
  assert.equal(world.puppy.y, y);
});

test('a nudge fades as he slides', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 10 });
  pushPuppy(world, { x: 0, y: 9 }, NUDGE_SPEED);
  hold(world, IDLE, NUDGE_SPEED / PUSH_BRAKING + TICK);
  const slid = world.puppy.y - 10;
  const expected = NUDGE_SPEED ** 2 / (2 * PUSH_BRAKING);
  assert.ok(Math.abs(slid - expected) <= NUDGE_SPEED * TICK);
  assert.deepEqual([world.puppy.pushX, world.puppy.pushY], [0, 0]);
});

test('a nudge keeps him in the corridor', () => {
  const world = quietWorld();
  movePuppy(world, { x: CORRIDOR_HALF_WIDTH, y: 0 });
  pushPuppy(world, { x: 0, y: 1 }, 50);
  hold(world, IDLE, 1);
  assert.deepEqual([world.puppy.x, world.puppy.y], [CORRIDOR_HALF_WIDTH, 0]);
});

function drainFrom(pokiness) {
  const world = quietWorld();
  world.puppy.pokiness = pokiness;
  stepWorld(world, POKY);
  while (world.slow) stepWorld(world, IDLE);
  return world;
}

test('a tap drains to one letter below the last latched', () => {
  assert.equal(drainFrom(62.5).puppy.pokiness, 25);
  assert.equal(drainFrom(50).puppy.pokiness, 25);
  assert.equal(drainFrom(100).puppy.pokiness, 75);
  assert.equal(drainFrom(25).puppy.pokiness, 0);
});

test('a letter slows time for its length', () => {
  assert.ok(Math.abs(drainFrom(MAX_POKINESS).tick * TICK - LETTER_TIME) < 2 * TICK);
});

test('no letter, no slowing', () => {
  const world = quietWorld();
  world.puppy.pokiness = LETTER_POKINESS - 1;
  hold(world, POKY, 1, () => assert.equal(world.slow, false));
  assert.equal(world.puppy.pokiness, LETTER_POKINESS - 1);
});

test('holding Poky spends one letter', () => {
  const world = quietWorld();
  world.puppy.pokiness = MAX_POKINESS;
  hold(world, POKY, 2 * LETTER_TIME);
  assert.equal(world.puppy.pokiness, MAX_POKINESS - LETTER_POKINESS);
  assert.equal(world.slow, false);
});

test('a second tap while draining spends another letter', () => {
  const world = quietWorld();
  world.puppy.pokiness = MAX_POKINESS;
  for (const input of [POKY, IDLE, POKY]) stepWorld(world, input);
  while (world.slow) stepWorld(world, IDLE);
  assert.equal(world.puppy.pokiness, MAX_POKINESS - 2 * LETTER_POKINESS);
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
  movePuppy(world, { x: 3, y: 10 });
  const shot = addShot(world, { x: 3.7, y: 12 }, Math.PI, 5);
  while (shot.y > 10.1) stepWorld(world, IDLE);
  assert.equal(world.puppy.pokiness, 0);
  hold(world, IDLE, 1);
  assert.equal(shot.missed, true);
  assert.equal(world.puppy.pokiness, MISS_CHARGE);
});

test('a wide shot and a hit are not near misses', () => {
  const wide = quietWorld();
  movePuppy(wide, { x: 3, y: 10 });
  addShot(wide, { x: 4.2, y: 12 }, Math.PI, 5);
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
