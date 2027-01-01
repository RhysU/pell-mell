import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CREAM_TIME,
  FAST_SCALE,
  HIT_DAMAGE,
  LETTER_POKINESS,
  LETTER_TIME,
  LIVES,
  LULL_TIME,
  MAX_HEALTH,
  PATCH_TIME,
  RUN_SPEED,
  SEED_COUNT,
  SLOW_SCALE,
  TICK,
  TURN_SPEED,
  WALK_SPEED,
} from '../src/logic/config.js';
import { lobBerry } from '../src/logic/berries.js';
import { distanceBetween } from '../src/logic/geometry.js';
import { goalOf } from '../src/logic/path.js';
import { stepPuppy } from '../src/logic/puppy.js';
import { createSnake } from '../src/logic/snake.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { addShot, assertClose, FORWARD, hold, hushPuppy, IDLE, movePuppy, POKY, quietWorld, RIGHT } from './helpers.js';

const LULL = LULL_TIME + 2 * TICK;

function fell(world) {
  world.puppy.health = 1;
  world.puppy.grace = 0;
  addShot(world, world.puppy);
  stepWorld(world, IDLE);
}

function bossWorld() {
  const world = createWorld({ seed: 1, boss: true });
  hushPuppy(world);
  return { world, sibling: world.foes[0], goal: goalOf(world.level) };
}

test('a fall costs a life, pauses, and starts the level over', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  world.puppy.pokiness = 60;
  fell(world);
  assert.equal(world.lives, LIVES - 1);
  hold(world, FORWARD, LULL_TIME / 2);
  assert.equal(world.puppy.y, 50);
  hold(world, IDLE, LULL_TIME / 2 + TICK);
  assert.deepEqual([world.puppy.y, world.progress, world.puppy.health], [0, 0, MAX_HEALTH]);
  assert.ok(world.puppy.pokiness >= 60);
  assert.deepEqual([world.foes, world.shots], [[], []]);
});

test('everything holds still after a fall', () => {
  const world = createWorld({ seed: 1, boss: true });
  hold(world, { ...FORWARD, turn: 1 }, 5);
  assert.ok(world.foes.length > 0);
  fell(world);
  const { puppy, foes, shots, barks, berries } = world;
  assert.equal(puppy.lastFacing, puppy.facing);
  for (const { x, y, lastX, lastY, height, lastHeight } of [puppy, ...foes, ...shots, ...barks, ...berries]) {
    assert.deepEqual([lastX, lastY, lastHeight], [x, y, height]);
  }
});

test('a thumb held on Poky through a fall spends nothing', () => {
  const world = quietWorld();
  fell(world);
  world.puppy.tapped = true;
  hold(world, { ...IDLE, poky: true }, LULL);
  assert.equal(world.slow, false);
});

test('the last fall ends the run', () => {
  const world = quietWorld();
  for (let life = 0; life < LIVES; life += 1) {
    assert.equal(world.over, false);
    fell(world);
    hold(world, IDLE, LULL);
  }
  assert.deepEqual([world.lives, world.over, world.won], [0, true, false]);
});

test('the hilltop clears the field, heals him, and brings the boss', () => {
  const world = quietWorld();
  const goal = goalOf(world.level);
  movePuppy(world, { x: 0, y: goal - 0.05 });
  world.puppy.health = HIT_DAMAGE;
  const shot = addShot(world, { x: 3, y: goal });
  const snake = createSnake({ x: 0, y: goal + 9 }, world.puppy);
  world.foes.push(snake);
  hold(world, FORWARD, 0.2);
  assert.equal(world.atBoss, true);
  assert.equal(world.puppy.health, MAX_HEALTH);
  assert.deepEqual(world.foes.map(({ kind }) => kind), ['sibling']);
  assert.deepEqual(world.shots, []);
  assert.deepEqual([world.leaving.foes, world.leaving.shots], [[snake], [shot]]);
  assert.ok(world.leaving.age < 0.2);
});

test('a fall at the boss starts the fight over, not the level', () => {
  const { world, sibling, goal } = bossWorld();
  sibling.health = 5;
  hold(world, FORWARD, 0.5);
  fell(world);
  hold(world, IDLE, LULL);
  assert.equal(world.puppy.y, goal);
  assert.ok(world.foes[0].health > 5);
});

test('the hilltop is open on every side', () => {
  for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const { world } = bossWorld();
    world.puppy.facing = facing;
    const { x, y } = world.puppy;
    for (let tick = 0; tick < 3 / TICK; tick += 1) stepPuppy(world, FORWARD);
    assert.ok(Math.hypot(world.puppy.x - x, world.puppy.y - y) > 2.9 * WALK_SPEED);
  }
});

test('the boss heads off a puppy who runs away', () => {
  const { world, goal } = bossWorld();
  world.god = true;
  world.puppy.facing = Math.PI / 2;
  let farthest = 0;
  hold(world, { ...IDLE, forward: 1 }, 12, () => {
    farthest = Math.max(farthest, distanceBetween(world.puppy, world.foes[0]));
  });
  assert.ok(Math.hypot(world.puppy.x, world.puppy.y - goal) > 30);
  assert.ok(farthest < 25);
});

test('felling the boss wins the run', () => {
  const { world, sibling } = bossWorld();
  sibling.health = 1;
  world.barks.push({ x: sibling.x, y: sibling.y, vx: 0, vy: 0 });
  stepWorld(world, IDLE);
  assert.deepEqual([world.won, world.over], [true, false]);
  hold(world, IDLE, LULL);
  assert.deepEqual([world.lives, world.over], [LIVES, true]);
});

test('the boss brings out every weapon', () => {
  const world = createWorld({ seed: 1, boss: true, god: true });
  hushPuppy(world);
  const seen = new Set();
  hold(world, IDLE, 40, () => {
    for (const { kind } of [...world.shots, ...world.berries]) seen.add(kind);
    seen.add(world.foes[0].phase);
  });
  assert.deepEqual([...seen].sort(), ['blanket', 'cream', 'pounce', 'prowl', 'shot', 'strawberry', 'volley']);
});

test('a strawberry hurts where it lands, bursts, and leaves a slick for a while', () => {
  const world = quietWorld();
  lobBerry(world, { x: 0, y: 8 }, { x: 0, y: 0 });
  while (world.berries.length > 0) stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH - HIT_DAMAGE);
  assert.equal(world.puppy.hurtBy, 'strawberry');
  assert.ok(world.shots.length <= SEED_COUNT);
  assert.equal(world.patches.length, 1);
  hold(world, IDLE, PATCH_TIME + 0.1);
  assert.deepEqual(world.patches, []);
});

function skidFrom(hindrance = {}) {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  hold(world, { ...IDLE, forward: 1 }, 0.5);
  Object.assign(world.puppy, { facing: Math.PI / 2, ...hindrance });
  world.patches.push({ x: world.puppy.x, y: world.puppy.y, age: 0 });
  const { y } = world.puppy;
  stepWorld(world, IDLE);
  return world.puppy.y - y;
}

test('a slick carries him the old way, whichever way he turns', () => {
  assert.ok(skidFrom() > 0.9 * RUN_SPEED * TICK);
});

test('a slick lets a standing puppy set off the way he faces', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  world.patches.push({ x: 0, y: 50, age: 0 });
  world.puppy.facing = Math.PI;
  hold(world, FORWARD, 0.2);
  assert.ok(world.puppy.y < 50);
});

test('one hindrance at a time', () => {
  assert.ok(Math.abs(skidFrom({ blanketed: true })) < 0.01);
  const world = quietWorld();
  addShot(world, world.puppy, 0, 0, 'cream');
  stepWorld(world, IDLE);
  assert.ok(world.puppy.cream > 0);
  addShot(world, world.puppy, 0, 0, 'blanket');
  stepWorld(world, IDLE);
  assert.deepEqual([world.puppy.blanketed, world.puppy.cream], [true, 0]);
  addShot(world, world.puppy, 0, 0, 'cream');
  stepWorld(world, IDLE);
  assert.equal(world.puppy.cream, 0);
  assert.equal(world.puppy.health, MAX_HEALTH);
});

function paceWith({ cream, slow }) {
  const world = quietWorld();
  Object.assign(world, { slow });
  Object.assign(world.puppy, { cream, pokiness: 50 });
  const shot = addShot(world, { x: 5, y: 10 }, 0, 1);
  stepWorld(world, FORWARD);
  return (shot.y - 10) / TICK;
}

test('cream speeds up the world, and Poky cancels it', () => {
  assertClose(paceWith({ cream: 1, slow: false }), FAST_SCALE);
  assertClose(paceWith({ cream: 0, slow: true }), SLOW_SCALE);
  assertClose(paceWith({ cream: 1, slow: true }), 1);
});

test('cream and Poky each run their own time', () => {
  const world = quietWorld();
  world.puppy.pokiness = LETTER_POKINESS;
  addShot(world, world.puppy, 0, 0, 'cream');
  stepWorld(world, POKY);
  hold(world, IDLE, CREAM_TIME + TICK);
  assert.deepEqual([world.puppy.cream, world.slow], [0, true]);
  hold(world, IDLE, LETTER_TIME);
  assert.equal(world.slow, false);
});

test('one full turn throws off the blanket, and wobbling does not', () => {
  const world = quietWorld();
  addShot(world, world.puppy, 0, 0, 'blanket');
  hold(world, RIGHT, 1);
  hold(world, { ...RIGHT, turn: -1 }, 2);
  assert.equal(world.puppy.blanketed, true);
  const { facing, spun } = world.puppy;
  while (world.puppy.blanketed) stepWorld(world, RIGHT);
  assert.ok(Math.abs(world.puppy.facing - facing + spun - 2 * Math.PI) < TURN_SPEED * TICK + 1e-9);
});
