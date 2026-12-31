import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CORRIDOR_HALF_WIDTH,
  RUN_SPEED,
  SHOT_AREA_AHEAD,
  SHOT_AREA_RADIUS,
  TICK,
  TICK_RATE,
  TURN_SPEED,
  WALK_SHARE,
  WALK_SPEED,
} from '../src/logic/config.js';
import { createWorld, stepWorld } from '../src/logic/world.js';

const IDLE = { turn: 0, forward: 0, poky: false };
const LEFT = { ...IDLE, turn: -1 };
const RIGHT = { ...IDLE, turn: 1 };
const FORWARD = { ...IDLE, forward: WALK_SHARE };

function hold(world, input, seconds, onTick = () => {}) {
  for (let tick = 0; tick < seconds * TICK_RATE; tick += 1) {
    stepWorld(world, input);
    onTick(world);
  }
}

function worldFacing(facing) {
  const world = createWorld({ seed: 1 });
  world.puppy.facing = facing;
  return world;
}

test('turning ramps up and down', () => {
  const world = createWorld({ seed: 1 });
  stepWorld(world, RIGHT);
  assert.ok(world.puppy.turnRate > 0 && world.puppy.turnRate < TURN_SPEED / 10);
  hold(world, RIGHT, 0.5);
  assert.equal(world.puppy.turnRate, TURN_SPEED);
  stepWorld(world, IDLE);
  assert.ok(world.puppy.turnRate > TURN_SPEED * 0.9);
  hold(world, IDLE, 0.5);
  assert.equal(world.puppy.turnRate, 0);
});

test('a half turn takes about 1.3 seconds, in place', () => {
  const world = createWorld({ seed: 1 });
  while (world.puppy.facing < Math.PI) stepWorld(world, RIGHT);
  const seconds = world.tick * TICK;
  assert.ok(seconds > 1.1 && seconds < 1.5);
  assert.deepEqual([world.puppy.x, world.puppy.y], [0, 0]);
});

test('a short tap nudges him', () => {
  const world = createWorld({ seed: 1 });
  for (let tick = 0; tick < 0.2 * TICK_RATE; tick += 1) stepWorld(world, RIGHT);
  while (world.puppy.turnRate > 0) stepWorld(world, IDLE);
  assert.ok(world.puppy.facing > 0.15 && world.puppy.facing < 0.35);
});

test('left mirrors right', () => {
  const left = createWorld({ seed: 1 });
  const right = createWorld({ seed: 1 });
  for (let tick = 0; tick < 5 * TICK_RATE; tick += 1) {
    stepWorld(left, { ...LEFT, forward: WALK_SHARE });
    stepWorld(right, { ...RIGHT, forward: WALK_SHARE });
    assert.equal(left.puppy.facing, -right.puppy.facing);
    assert.equal(left.puppy.x, -right.puppy.x);
    assert.equal(left.puppy.y, right.puppy.y);
  }
});

test('a half slide turns half as fast, and easing back slows him', () => {
  const world = createWorld({ seed: 1 });
  const half = { ...IDLE, turn: 0.5 };
  hold(world, half, 1);
  assert.equal(world.puppy.turnRate, TURN_SPEED / 2);
  hold(world, RIGHT, 1);
  hold(world, half, 0.5);
  assert.equal(world.puppy.turnRate, TURN_SPEED / 2);
});

test('walking follows facing', () => {
  const facing = Math.PI / 6;
  const world = worldFacing(facing);
  hold(world, FORWARD, 1);
  const angle = Math.atan2(world.puppy.x, world.puppy.y);
  assert.ok(Math.abs(angle - facing) < 1e-9);
  assert.ok(world.puppy.x > 0 && world.puppy.y > 0);
});

test('walking reaches full speed, then stops', () => {
  const world = createWorld({ seed: 1 });
  hold(world, FORWARD, 1);
  assert.equal(world.puppy.speed, WALK_SPEED);
  hold(world, IDLE, 1);
  assert.equal(world.puppy.speed, 0);
});

test('a full slide up runs', () => {
  const world = createWorld({ seed: 1 });
  hold(world, { ...IDLE, forward: 1 }, 1);
  assert.equal(world.puppy.speed, RUN_SPEED);
});

test('the corridor holds the puppy', () => {
  const right = worldFacing(Math.PI / 2);
  hold(right, FORWARD, 10);
  assert.equal(right.puppy.x, CORRIDOR_HALF_WIDTH);

  const left = worldFacing(-Math.PI / 2);
  hold(left, FORWARD, 10);
  assert.equal(left.puppy.x, -CORRIDOR_HALF_WIDTH);

  const back = worldFacing(Math.PI);
  hold(back, FORWARD, 10);
  assert.equal(back.puppy.y, 0);
});

test('progress never falls and pacing earns nothing', () => {
  const world = createWorld({ seed: 1 });
  hold(world, FORWARD, 5);
  const furthest = world.progress;
  assert.equal(furthest, world.puppy.y);

  world.puppy.facing = Math.PI;
  hold(world, FORWARD, 3, () => assert.equal(world.progress, furthest));
  assert.ok(world.puppy.y < furthest);

  world.puppy.facing = 0;
  hold(world, FORWARD, 2, () => assert.equal(world.progress, furthest));
  hold(world, FORWARD, 3);
  assert.ok(world.progress > furthest);
});

test('every shot remains near the puppy after minutes of play', () => {
  const shotCount = 300;
  const world = createWorld({ seed: 1, shotCount });
  const reach = SHOT_AREA_AHEAD + SHOT_AREA_RADIUS;
  const checkShots = () => {
    assert.equal(world.shots.length, shotCount);
    for (const { x, y } of world.shots) {
      assert.ok(Math.hypot(x - world.puppy.x, y - world.puppy.y) <= reach + 1e-9);
    }
  };
  for (let round = 0; round < 30; round += 1) {
    hold(world, FORWARD, 5, checkShots);
    hold(world, { ...RIGHT, forward: WALK_SHARE }, 1, checkShots);
  }
  assert.equal(world.tick, 180 * TICK_RATE);
});

test('shots move', () => {
  const world = createWorld({ seed: 1, shotCount: 50 });
  const before = structuredClone(world.shots);
  stepWorld(world, IDLE);
  assert.ok(world.shots.every(({ x, y }, index) => x !== before[index].x || y !== before[index].y));
});
