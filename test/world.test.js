import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BARK_GAP,
  BARK_RANGE,
  BARK_SPEED,
  RUN_SPEED,
  SLOW_SCALE,
  TICK,
  TICK_RATE,
  TURN_SPEED,
  WALK_SHARE,
  WALK_SPEED,
} from '../src/logic/config.js';
import { digest } from '../src/logic/digest.js';
import { createSnake } from '../src/logic/snake.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { addShot, FORWARD, HALF_WIDTH, hold, IDLE, LEFT, POKY, quietWorld, RIGHT } from './helpers.js';

function worldFacing(facing) {
  const world = quietWorld();
  world.puppy.facing = facing;
  return world;
}

test('turning ramps up and down', () => {
  const world = quietWorld();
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
  const world = quietWorld();
  while (world.puppy.facing < Math.PI) stepWorld(world, RIGHT);
  const seconds = world.tick * TICK;
  assert.ok(seconds > 1.1 && seconds < 1.5);
  assert.deepEqual([world.puppy.x, world.puppy.y], [0, 0]);
});

test('a short tap nudges him', () => {
  const world = quietWorld();
  for (let tick = 0; tick < 0.2 * TICK_RATE; tick += 1) stepWorld(world, RIGHT);
  while (world.puppy.turnRate > 0) stepWorld(world, IDLE);
  assert.ok(world.puppy.facing > 0.15 && world.puppy.facing < 0.35);
});

test('turning back brakes first', () => {
  const rateAfter = (input) => {
    const world = quietWorld();
    hold(world, RIGHT, 1);
    stepWorld(world, input);
    return world.puppy.turnRate;
  };
  assert.equal(rateAfter(LEFT), rateAfter(IDLE));
});

test('left mirrors right', () => {
  const left = quietWorld();
  const right = quietWorld();
  for (let tick = 0; tick < 5 * TICK_RATE; tick += 1) {
    stepWorld(left, { ...LEFT, forward: WALK_SHARE });
    stepWorld(right, { ...RIGHT, forward: WALK_SHARE });
    assert.equal(left.puppy.facing, -right.puppy.facing);
    assert.equal(left.puppy.x, -right.puppy.x);
    assert.equal(left.puppy.y, right.puppy.y);
  }
});

test('a half slide turns half as fast, and easing back slows him', () => {
  const world = quietWorld();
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
  const world = quietWorld();
  hold(world, FORWARD, 1);
  assert.equal(world.puppy.speed, WALK_SPEED);
  hold(world, IDLE, 1);
  assert.equal(world.puppy.speed, 0);
});

test('a full slide up runs', () => {
  const world = quietWorld();
  hold(world, { ...IDLE, forward: 1 }, 1);
  assert.equal(world.puppy.speed, RUN_SPEED);
});

test('the corridor holds the puppy', () => {
  const right = worldFacing(Math.PI / 2);
  hold(right, FORWARD, 10);
  assert.equal(right.puppy.x, HALF_WIDTH);

  const left = worldFacing(-Math.PI / 2);
  hold(left, FORWARD, 10);
  assert.equal(left.puppy.x, -HALF_WIDTH);

  const back = worldFacing(Math.PI);
  hold(back, FORWARD, 10);
  assert.equal(back.puppy.y, 0);
});

test('progress never falls and pacing earns nothing', () => {
  const world = quietWorld();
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

test('barks fire straight ahead at a steady rate and expire', () => {
  const world = quietWorld();
  stepWorld(world, IDLE);
  const [{ vx, vy }] = world.barks;
  assert.deepEqual([vx, vy], [0, BARK_SPEED]);
  hold(world, IDLE, 5, () => {
    assert.ok(world.barks.every(({ y }) => y <= BARK_RANGE));
  });
  const expected = BARK_RANGE / BARK_SPEED / BARK_GAP;
  assert.ok(Math.abs(world.barks.length - expected) <= 1);
});

test('Poky slows shots and foes, not the puppy or his barks', () => {
  const travel = (input) => {
    const world = quietWorld();
    world.puppy.pokiness = 50;
    const shot = addShot(world, { x: 5, y: 10 }, 0, 4);
    const snake = createSnake({ x: -5, y: 15 }, world.puppy);
    world.foes.push(snake);
    hold(world, { ...input, forward: true }, 0.5);
    return { shot: shot.y - 10, age: snake.age, puppy: world.puppy.y, barks: world.barks };
  };
  const normal = travel(IDLE);
  const slowed = travel(POKY);
  assert.ok(Math.abs(slowed.shot / normal.shot - SLOW_SCALE) < 1e-9);
  assert.ok(Math.abs(slowed.age / normal.age - SLOW_SCALE) < 1e-9);
  assert.equal(slowed.puppy, normal.puppy);
  assert.deepEqual(slowed.barks, normal.barks);
});

test('a world restored from JSON plays on the same', () => {
  const world = createWorld({ seed: 6, god: true });
  const input = { ...FORWARD, turn: 0.5, poky: true };
  let most = 0;
  for (let second = 0; second < 10; second += 1) {
    const restored = JSON.parse(JSON.stringify(world));
    hold(world, input, 1);
    hold(restored, input, 1);
    assert.equal(digest(restored), digest(world));
    most = Math.max(most, world.foes.length);
  }
  assert.ok(most > 1);
});

test('nothing moves once the run is over', () => {
  const world = createWorld({ seed: 1 });
  world.over = true;
  const before = structuredClone(world);
  stepWorld(world, FORWARD);
  assert.deepEqual(world, before);
});
