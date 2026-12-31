import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BURST_COUNT,
  BURST_SPEED,
  CORRIDOR_HALF_WIDTH,
  FIRST_SPAWN_TIME,
  FOE_RANGE,
  FOE_SHOT_LIFE,
  GRASSHOPPER_HEALTH,
  GRASSHOPPER_REACH_HEIGHT,
  LAND_FAR,
  LAND_NEAR,
  LEAP_HEIGHT,
  LEAP_TIME,
  MAX_FOES,
  MAX_HEALTH,
  MAX_POKINESS,
  PUFF_TIME,
  REST_TIME,
  RUN_SPEED,
  SNAKE_HEALTH,
  SNAKE_NEAR_RANGE,
  SNAKE_TURN_SPEED,
  TICK,
} from '../src/logic/config.js';
import { angleTo, distanceBetween, launch, turnBetween } from '../src/logic/geometry.js';
import { createGrasshopper } from '../src/logic/grasshopper.js';
import { fireShot } from '../src/logic/shots.js';
import { createSnake } from '../src/logic/snake.js';
import { hypot } from '../src/logic/trig.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { hold, hushPuppy, IDLE, movePuppy, POKY, quietWorld, RIGHT } from './helpers.js';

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

test('a snake bumps the puppy, leaves, then comes back', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 56 });
  const distance = () => distanceBetween(snake, world.puppy);
  while (world.puppy.y === 50) stepWorld(world, IDLE);
  assert.ok(distance() < 1);
  while (distance() < SNAKE_NEAR_RANGE) stepWorld(world, IDLE);
  const { y } = world.puppy;
  hold(world, IDLE, 6);
  assert.notEqual(world.puppy.y, y);
  assert.ok(world.shots.length > 0);
});

test('a snake weaves, stays in the corridor, and streams wavy shots', () => {
  const { world } = worldWithSnake({ x: CORRIDOR_HALF_WIDTH, y: 70 });
  const angles = new Set();
  hold(world, IDLE, 3, () => {
    assert.ok(world.foes.every(({ x }) => Math.abs(x) <= CORRIDOR_HALF_WIDTH));
    for (const { vx, vy } of world.shots) angles.add(Math.atan2(vx, vy));
  });
  const turns = [...angles].map((angle) => turnBetween(Math.PI, angle));
  assert.ok(turns.length >= 6);
  assert.ok(Math.max(...turns) - Math.min(...turns) > 0.5);
});

test('a snake holds its fire when near', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 50 + SNAKE_NEAR_RANGE - 0.1 });
  snake.reload = 0;
  stepWorld(world, IDLE);
  assert.deepEqual(world.shots, []);
});

test('a snake dies to barks and leaves a puff for a while', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 60 });
  for (let hit = 1; hit < SNAKE_HEALTH; hit += 1) barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.equal(snake.health, 1);
  assert.ok(snake.hurt > 0);
  barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.deepEqual(world.foes, []);
  assert.deepEqual(world.puffs, [{ x: snake.x, y: snake.y, age: 0 }]);
  hold(world, IDLE, PUFF_TIME + 0.1);
  assert.deepEqual(world.puffs, []);
});

test('one bark strikes one foe', () => {
  const { world, snake } = worldWithSnake({ x: 0, y: 60 });
  world.foes.push(structuredClone(snake));
  barkAt(world, snake);
  stepWorld(world, IDLE);
  assert.deepEqual(world.foes.map(({ health }) => health), [SNAKE_HEALTH - 1, SNAKE_HEALTH]);
  assert.deepEqual(world.barks, []);
});

test('a foe left far behind vanishes without credit', () => {
  const { world } = worldWithSnake({ x: 0, y: 50 - FOE_RANGE - 1 });
  stepWorld(world, IDLE);
  assert.deepEqual(world.foes, []);
  assert.deepEqual(world.puffs, []);
  assert.equal(world.puppy.pokiness, 0);
});

test('a grasshopper lands where it said and bursts an even ring', () => {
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

test('a grasshopper rests, then leaps again', () => {
  const { world, grasshopper } = worldWithGrasshopper();
  hold(world, IDLE, LEAP_TIME + REST_TIME - 0.1);
  assert.equal(grasshopper.phase, 'rest');
  hold(world, IDLE, 0.2);
  assert.equal(grasshopper.phase, 'leap');
});

test('grasshoppers land near the puppy, in the corridor, mostly behind', () => {
  const spots = Array.from({ length: 300 }, (_, seed) => worldWithGrasshopper(seed).grasshopper);
  let behind = 0;
  for (const { landX, landY } of spots) {
    const distance = Math.hypot(landX, landY - 50);
    assert.ok(distance > LAND_NEAR - 1e-9 && distance < LAND_FAR + 1e-9);
    assert.ok(Math.abs(landX) <= CORRIDOR_HALF_WIDTH);
    if (landY < 50) behind += 1;
  }
  assert.ok(behind > 180 && behind < 240);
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
  const world = createWorld({ seed: 1 });
  const met = [];
  hold(world, IDLE, 200, () => {
    world.puppy.health = MAX_HEALTH;
    if (met.length < world.spawned) met.push({ ...world.foes.at(-1), tick: world.tick });
    if (world.foes.length === MAX_FOES) world.foes.shift();
  });
  assert.ok(Math.abs(met[0].tick * TICK - FIRST_SPAWN_TIME) < 2 * TICK);
  assert.ok(met.slice(0, 3).every(({ kind, y }) => kind === 'snake' && y === 20));
  assert.ok(met.some(({ kind }) => kind === 'grasshopper'));
  assert.ok(met.some(({ kind, y }) => kind === 'snake' && y < 0));
});

test('foes stay capped and shots stay bounded over minutes of play', () => {
  const world = createWorld({ seed: 2 });
  let most = 0;
  hold(world, RIGHT, 180, () => {
    world.puppy.health = MAX_HEALTH;
    most = Math.max(most, world.foes.length);
    assert.ok(world.foes.length <= MAX_FOES);
    assert.ok(world.shots.length < 200);
    for (const shot of world.shots) {
      assert.ok(shot.life > 0 && shot.life <= FOE_SHOT_LIFE);
    }
  });
  assert.equal(world.tick, 180 / TICK);
  assert.ok(most > 1);
});

test('a snake that meets the wall turns back', () => {
  const world = quietWorld();
  const { puppy } = world;
  movePuppy(world, { x: CORRIDOR_HALF_WIDTH, y: 50 });
  hushPuppy(world);
  const snake = createSnake({ x: CORRIDOR_HALF_WIDTH - 0.1, y: 51 }, puppy);
  snake.course = Math.PI / 2;
  world.foes.push(snake);
  hold(world, IDLE, 2);
  assert.ok(snake.x < CORRIDOR_HALF_WIDTH - 1);
});

test('a grasshopper leads a running puppy', () => {
  const world = quietWorld();
  world.puppy.speed = RUN_SPEED;
  const grasshopper = createGrasshopper(world);
  const ahead = { x: 0, y: RUN_SPEED * LEAP_TIME };
  const distance = Math.hypot(grasshopper.landX - ahead.x, grasshopper.landY - ahead.y);
  assert.ok(distance > LAND_NEAR - 1e-9 && distance < LAND_FAR + 1e-9);
});

test('a shot dies of age, more slowly under Poky', () => {
  const world = quietWorld();
  fireShot(world, { x: 0, y: 30 }, 0, 0);
  hold(world, IDLE, FOE_SHOT_LIFE - 0.1);
  assert.equal(world.shots.length, 1);
  world.puppy.pokiness = MAX_POKINESS;
  hold(world, POKY, 0.2);
  assert.equal(world.shots.length, 1);
  hold(world, IDLE, 0.2);
  assert.equal(world.shots.length, 0);
});
