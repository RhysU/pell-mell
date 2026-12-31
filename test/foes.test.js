import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BURST_COUNT,
  BURST_DELAY,
  BURST_SPEED,
  CORRIDOR_HALF_WIDTH,
  FIRST_SPAWN_TIME,
  FOE_RANGE,
  FOE_SHOT_LIFE,
  GRASSHOPPER_HEALTH,
  GRASSHOPPER_REACH_HEIGHT,
  HURT_TIME,
  LAND_BEHIND_CHANCE,
  LAND_FAR,
  LAND_NEAR,
  LEAP_HEIGHT,
  LEAP_TIME,
  MAX_FOES,
  MAX_POKINESS,
  OPENING_SNAKES,
  PUFF_TIME,
  REST_TIME,
  RUN_SPEED,
  SLOW_SCALE,
  SNAKE_HEALTH,
  SNAKE_NEAR_RANGE,
  SNAKE_SHOT_GAP,
  SNAKE_TURN_SPEED,
  SNAKE_WEAVE_ANGLE,
  SNAKE_WEAVE_RATE,
  SPAWN_GAP,
  TICK,
} from '../src/logic/config.js';
import { angleTo, clampToCorridor, launch, turnBetween } from '../src/logic/geometry.js';
import { createGrasshopper } from '../src/logic/grasshopper.js';
import { fireShot } from '../src/logic/shots.js';
import { createSnake } from '../src/logic/snake.js';
import { stepSpawner } from '../src/logic/spawner.js';
import { hypot } from '../src/logic/trig.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { assertClose, hold, hushPuppy, IDLE, movePuppy, POKY, quietWorld } from './helpers.js';

function worldWithSnake(spot) {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  hushPuppy(world);
  const snake = createSnake(spot, world.puppy);
  world.foes.push(snake);
  return { world, snake };
}

function worldWithGrasshopper(seed = 1) {
  const world = quietWorld({ seed });
  movePuppy(world, { x: 0, y: 50 });
  hushPuppy(world);
  const grasshopper = createGrasshopper(world);
  world.foes.push(grasshopper);
  return { world, grasshopper };
}

function barkAt(world, { x, y }) {
  world.barks.push(launch({ x, y }, 0, 0));
}

test('a snake steers toward the puppy no faster than its limit', () => {
  const { world, snake } = worldWithSnake({ x: 5, y: 65 });
  snake.course = 0;
  let { course } = snake;
  hold(world, IDLE, 3, () => {
    assert.ok(Math.abs(snake.course - course) <= SNAKE_TURN_SPEED * TICK + 1e-9);
    ({ course } = snake);
  });
  assert.ok(Math.abs(turnBetween(snake.course, angleTo(snake, world.puppy))) < 0.3);
});

test('a snake that bumps the puppy pushes him and turns tail', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 50.5 });
  stepWorld(world, IDLE);
  assert.ok(world.puppy.pushY < 0);
  assertClose(turnBetween(snake.course, angleTo(world.puppy, snake)), 0);
});

test('a snake steers only from afar', () => {
  const turnFrom = (distance) => {
    const { world, snake } = worldWithSnake({ x: 0, y: 50 + distance });
    snake.course = 0;
    stepWorld(world, IDLE);
    return snake.course;
  };
  assert.equal(turnFrom(SNAKE_NEAR_RANGE - 0.1), 0);
  assert.notEqual(turnFrom(SNAKE_NEAR_RANGE + 0.1), 0);
});

test('a snake fires along its weaving body at a steady rate', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 70 });
  const fired = new Map();
  hold(world, IDLE, 6 * SNAKE_SHOT_GAP, () => {
    for (const shot of world.shots) if (!fired.has(shot)) fired.set(shot, snake.facing);
  });
  assert.ok(Math.abs(fired.size - 6) <= 1);
  for (const [{ vx, vy }, facing] of fired) {
    assertClose(turnBetween(Math.atan2(vx, vy), facing), 0);
  }
  assert.ok(new Set(fired.values()).size > 1);
});

test('a snake weaves both ways about its course', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 70 });
  const leans = [];
  hold(world, IDLE, (2 * Math.PI) / SNAKE_WEAVE_RATE, () => leans.push(snake.facing - snake.course));
  assert.ok(Math.abs(Math.max(...leans) - SNAKE_WEAVE_ANGLE) < 0.01);
  assert.ok(Math.abs(Math.min(...leans) + SNAKE_WEAVE_ANGLE) < 0.01);
});

test('a snake holds its fire when near', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 50 + SNAKE_NEAR_RANGE - 0.1 });
  snake.reload = 0;
  stepWorld(world, IDLE);
  assert.deepEqual(world.shots, []);
});

test('a snake dies to barks and leaves a puff for a while', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 60 });
  snake.health = 2;
  barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.equal(snake.health, 1);
  assert.ok(snake.hurt > 0);
  barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.deepEqual(world.foes, []);
  assert.deepEqual(world.puffs, [{ x: snake.x, y: snake.y, age: 0 }]);
  hold(world, IDLE, PUFF_TIME / 2);
  assert.equal(world.puffs.length, 1);
  hold(world, IDLE, PUFF_TIME);
  assert.deepEqual(world.puffs, []);
});

test('a struck foe flashes briefly', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 60 });
  snake.health = 2;
  barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.equal(snake.hurt, HURT_TIME);
  hold(world, IDLE, HURT_TIME / 2);
  assert.ok(snake.hurt > 0 && snake.hurt < HURT_TIME);
  hold(world, IDLE, HURT_TIME);
  assert.equal(snake.hurt, 0);
});

test('one bark strikes one foe', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 60 });
  world.foes.push(structuredClone(snake));
  barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.deepEqual(world.foes.map(({ health }) => health), [SNAKE_HEALTH]);
  assert.deepEqual(world.barks, []);
});

test('a foe left far behind vanishes without credit', () => {
  const { world } = worldWithSnake({ x: 0, y: 50 - FOE_RANGE - 1 });
  stepWorld(world, IDLE);
  assert.deepEqual(world.foes, []);
  assert.deepEqual(world.puffs, []);
  assert.equal(world.puppy.pokiness, 0);
});

test('a grasshopper lands where it said, waits, then bursts an even ring', () => {
  const { world, grasshopper } = worldWithGrasshopper();
  const { landX, landY } = grasshopper;
  let peak = 0;
  while (grasshopper.phase === 'leap') {
    stepWorld(world, IDLE);
    peak = Math.max(peak, grasshopper.height);
  }
  assert.ok(Math.abs(world.tick * TICK - LEAP_TIME) < 2 * TICK);
  assert.ok(Math.abs(peak - LEAP_HEIGHT) < 0.05);
  assert.deepEqual([grasshopper.x, grasshopper.y, grasshopper.height], [landX, landY, 0]);
  hold(world, IDLE, BURST_DELAY - 2 * TICK);
  assert.deepEqual(world.shots, []);
  while (world.shots.length === 0) stepWorld(world, IDLE);
  assert.ok(Math.abs(world.tick * TICK - LEAP_TIME - BURST_DELAY) < 3 * TICK);
  assert.equal(world.shots.length, BURST_COUNT);
  const angles = world.shots.map(({ vx, vy }) => Math.atan2(vx, vy)).sort((a, b) => a - b);
  angles.slice(1).forEach((angle, index) => {
    assert.ok(Math.abs(angle - angles[index] - (2 * Math.PI) / BURST_COUNT) < 1e-9);
  });
  for (const { x, y, vx, vy } of world.shots) {
    assert.deepEqual([x, y], [landX, landY]);
    assert.ok(Math.abs(Math.hypot(vx, vy) - BURST_SPEED) < 1e-9);
  }
});

test('a bark at the landing stops the burst', () => {
  const { world, grasshopper } = worldWithGrasshopper();
  while (grasshopper.phase === 'leap') stepWorld(world, IDLE);
  barkAt(world, grasshopper);
  hold(world, IDLE, BURST_DELAY + 0.1);
  assert.deepEqual(world.foes, []);
  assert.deepEqual(world.shots, []);
});

test('a grasshopper rests, then leaps again', () => {
  const { world, grasshopper } = worldWithGrasshopper();
  hold(world, IDLE, LEAP_TIME + REST_TIME - 0.1);
  assert.equal(grasshopper.phase, 'rest');
  hold(world, IDLE, 0.2);
  assert.equal(grasshopper.phase, 'leap');
  assert.ok(world.shots.length <= BURST_COUNT);
});

test('grasshoppers land near the puppy, in the corridor, some behind', () => {
  const spots = Array.from({ length: 300 }, (_, seed) => worldWithGrasshopper(seed).grasshopper);
  for (const { landX, landY } of spots) {
    const distance = Math.hypot(landX, landY - 50);
    assert.ok(distance > LAND_NEAR - 1e-9 && distance < LAND_FAR + 1e-9);
    assert.ok(Math.abs(landX) <= CORRIDOR_HALF_WIDTH);
  }
  const behind = spots.filter(({ landY }) => landY < 50).length / spots.length;
  assert.ok(Math.abs(behind - LAND_BEHIND_CHANCE) < 0.15);
});

function dropGrasshopperOnPuppy(onTick) {
  const { world, grasshopper } = worldWithGrasshopper();
  Object.assign(grasshopper, { fromX: 0, fromY: 50, landX: 0, landY: 50, clock: LEAP_TIME / 2 });
  while (grasshopper.phase === 'leap' && world.foes.length > 0) {
    onTick(world, grasshopper);
    stepWorld(world, IDLE);
    if (grasshopper.height < GRASSHOPPER_REACH_HEIGHT) break;
    assert.equal(grasshopper.health, GRASSHOPPER_HEALTH);
    assert.equal(hypot(world.puppy.pushX, world.puppy.pushY), 0);
  }
  return { world, grasshopper };
}

test('a grasshopper nudges the puppy only near the ground', () => {
  const { world } = dropGrasshopperOnPuppy(() => {});
  assert.ok(world.puppy.pushX !== 0 || world.puppy.pushY !== 0);
});

test('barks pass under a grasshopper until it nears the ground', () => {
  const { grasshopper } = dropGrasshopperOnPuppy(barkAt);
  assert.equal(grasshopper.health, 0);
});

test('the trial opens with snakes ahead, then mixes foes from both sides', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  const met = Array.from({ length: 100 }, () => {
    world.spawnClock = 0;
    world.foes = [];
    stepSpawner(world, 0);
    return world.foes[0];
  });
  const isAhead = ({ kind, y }) => kind === 'snake' && y > 50;
  assert.ok(met.slice(0, OPENING_SNAKES).every(isAhead));
  assert.ok(met.every(({ x }) => Math.abs(x) <= CORRIDOR_HALF_WIDTH));
  assert.ok(met.some(({ kind }) => kind === 'grasshopper'));
  assert.ok(met.some(({ kind, y }) => kind === 'snake' && y < 50));
});

test('foes come one per gap, up to the cap', () => {
  const world = createWorld({ seed: 1 });
  stepSpawner(world, FIRST_SPAWN_TIME - TICK);
  assert.equal(world.foes.length, 0);
  stepSpawner(world, TICK);
  assert.equal(world.foes.length, 1);
  stepSpawner(world, SPAWN_GAP / 2);
  assert.equal(world.foes.length, 1);
  for (let gap = 0; gap < 2 * MAX_FOES; gap += 1) stepSpawner(world, SPAWN_GAP);
  assert.equal(world.foes.length, MAX_FOES);
});

test('a snake turns back only at the wall and only when headed out', () => {
  const courseAfter = (x, course) => {
    const { world, snake } = worldWithSnake({ x, y: 51 });
    movePuppy(world, { x, y: 50 });
    snake.course = course;
    stepWorld(world, IDLE);
    return snake.course;
  };
  assert.equal(courseAfter(CORRIDOR_HALF_WIDTH, 1), -1);
  assert.equal(courseAfter(-CORRIDOR_HALF_WIDTH, -1), 1);
  assert.equal(courseAfter(CORRIDOR_HALF_WIDTH, -1), -1);
  assert.equal(courseAfter(0, 1), 1);
});

test('a grasshopper leads a running puppy', () => {
  for (const facing of [0, 0.5, -0.5]) {
    const world = quietWorld();
    Object.assign(world.puppy, { facing, speed: RUN_SPEED });
    const stride = RUN_SPEED * LEAP_TIME;
    const ahead = { x: clampToCorridor(Math.sin(facing) * stride), y: Math.cos(facing) * stride };
    const { landX, landY } = createGrasshopper(world);
    const distance = Math.hypot(landX - ahead.x, landY - ahead.y);
    assert.ok(distance > LAND_NEAR - 1e-9 && distance < LAND_FAR + 1e-9);
  }
});

test('a shot dies of age, more slowly under Poky', () => {
  const world = quietWorld();
  fireShot(world, { x: 0, y: 30 }, 0, 0);
  hold(world, IDLE, FOE_SHOT_LIFE - 0.1);
  assert.equal(world.shots.length, 1);
  world.puppy.pokiness = MAX_POKINESS;
  hold(world, POKY, 0.1 + TICK);
  assert.equal(world.shots.length, 1);
  hold(world, IDLE, 0.1 / SLOW_SCALE);
  assert.equal(world.shots.length, 0);
});
