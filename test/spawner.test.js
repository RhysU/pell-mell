import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FIRST_SPAWN_TIME, KILL_CHARGE, MAX_HASTE, MAX_STRAY_HASTE, PATIENCE, SNAKE_ROUSE_RANGE, STRAY_STEP, TICK,
} from '../src/logic/config.js';
import { halfWidthAt, isOutside, middleAt } from '../src/logic/path.js';
import { createSnake, hideSnake } from '../src/logic/snake.js';
import { stepSpawner } from '../src/logic/spawner.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { FORWARD, hold, hushPuppy, IDLE, movePuppy, quietWorld } from './helpers.js';

function meetAt(look, count = 60, idle = 0) {
  const world = quietWorld();
  const { start, length } = world.level.stretches.find((stretch) => stretch.look === look);
  movePuppy(world, { x: 0, y: start + length / 2 });
  world.idle = idle;
  const met = Array.from({ length: count }, () => {
    world.spawnClock = 0;
    world.foes = [];
    stepSpawner(world, 0);
    return world.foes[0];
  });
  assert.ok(!met.some((foe) => isOutside(world.level, foe)));
  return { met, y: world.puppy.y };
}

const isSnake = ({ kind }) => kind === 'snake';

test('the fence and the bridge send snakes head on', () => {
  for (const look of ['fence', 'bridge']) {
    const { met, y } = meetAt(look);
    assert.ok(met.every((foe) => isSnake(foe) && !foe.hidden && foe.y > y));
  }
});

test('the road sends only grasshoppers, and the hill sends both foes', () => {
  assert.ok(!meetAt('road').met.some(isSnake));
  const { met } = meetAt('hill');
  assert.ok(met.some(isSnake) && !met.every(isSnake));
});

test('the green grass hides its snakes and sends grasshoppers behind', () => {
  const { met, y } = meetAt('grass');
  assert.ok(met.filter(isSnake).every(({ hidden }) => hidden));
  assert.ok(met.filter((foe) => !isSnake(foe)).every(({ landY }) => landY <= y));
});

test('foes come one per gap, up to the cap', () => {
  const world = createWorld({ seed: 1 });
  const [{ spawnGap, maxFoes }] = world.level.stretches;
  stepSpawner(world, FIRST_SPAWN_TIME - TICK);
  assert.equal(world.foes.length, 0);
  stepSpawner(world, TICK);
  assert.equal(world.foes.length, 1);
  stepSpawner(world, spawnGap / 2);
  assert.equal(world.foes.length, 1);
  for (let gap = 0; gap < 2 * maxFoes; gap += 1) stepSpawner(world, spawnGap);
  assert.equal(world.foes.length, maxFoes);
});

test('dawdling brings more foes, sooner, and from behind', () => {
  const crowdAfter = (idle) => {
    const world = createWorld({ seed: 1 });
    world.idle = idle;
    for (let second = 0; second < 30; second += 1) stepSpawner(world, 1);
    return world.foes.length;
  };
  assert.ok(crowdAfter(100) > 3 * crowdAfter(0));
  assert.ok(crowdAfter(100) <= MAX_HASTE * crowdAfter(0));
  const { met, y } = meetAt('bridge', 60, 100);
  assert.ok(met.some((foe) => foe.y < y));
});

test('straying brings more of the same foes, sooner', () => {
  const y = 40;
  const meetOff = (stray) => {
    const world = quietWorld();
    movePuppy(world, { x: middleAt(world.level, y) + halfWidthAt(world.level, y) + stray, y });
    world.spawnClock = 0;
    for (let second = 0; second < 60; second += 1) stepSpawner(world, 1);
    return world.foes;
  };
  const { maxFoes } = createWorld({ seed: 1 }).level.stretches[1];
  assert.equal(meetOff(0).length, maxFoes);
  assert.equal(meetOff(STRAY_STEP).length, 2 * maxFoes);
  assert.equal(meetOff(50).length, MAX_STRAY_HASTE * maxFoes);
  assert.ok(meetOff(50).every(isSnake));
});

test('walking soon wins back the time he stalled', () => {
  const world = quietWorld();
  hold(world, IDLE, 3);
  assert.ok(Math.abs(world.idle - 3) < 1e-9);
  hold(world, IDLE, 100);
  hold(world, FORWARD, 6);
  assert.equal(world.idle, 0);
});

test('a kill pays nothing to a puppy who dawdles', () => {
  const pokinessAfterKill = (idle) => {
    const world = quietWorld();
    world.idle = idle;
    world.foes.push(createSnake({ x: 0, y: 6 }, world.puppy));
    while (world.foes.length > 0) stepWorld(world, IDLE);
    return world.puppy.pokiness;
  };
  assert.equal(pokinessAfterKill(0), KILL_CHARGE);
  assert.equal(pokinessAfterKill(PATIENCE), 0);
});

function hideAt(world, spot) {
  const snake = hideSnake(spot, world.puppy);
  world.clumps = [spot];
  world.foes.push(snake);
  return snake;
}

test('a hidden snake waits, then strikes as he nears', () => {
  const world = quietWorld();
  hushPuppy(world);
  movePuppy(world, { x: 0, y: 50 });
  const snake = hideAt(world, { x: 0, y: 51 + SNAKE_ROUSE_RANGE });
  hold(world, IDLE, 1);
  assert.deepEqual([snake.hidden, snake.y, snake.age], [true, 51 + SNAKE_ROUSE_RANGE, 0]);
  assert.deepEqual(world.shots, []);
  hold(world, FORWARD, 1);
  assert.equal(snake.hidden, false);
  assert.ok(snake.y < 51 + SNAKE_ROUSE_RANGE);
});

test('barks mow down grass and fly on', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  world.clumps = [{ x: 0, y: 53 }, { x: 0, y: 56 }, { x: 4, y: 53 }];
  hold(world, IDLE, 1);
  assert.deepEqual(world.clumps, [{ x: 4, y: 53 }]);
  assert.equal(world.puppy.pokiness, 0);
});

test('a snake strikes once his grass is cut', () => {
  const world = quietWorld();
  hushPuppy(world);
  movePuppy(world, { x: 0, y: 50 });
  const snake = hideAt(world, { x: 0, y: 60 });
  world.clumps = [];
  stepWorld(world, IDLE);
  assert.equal(snake.hidden, false);
});

test('grass grows on the path and far to either side, and hides snakes', () => {
  const { clumps, level } = createWorld({ seed: 1 });
  const { start, length, halfWidth } = level.stretches.find(({ look }) => look === 'grass');
  const grown = clumps.filter(({ y }) => y >= start && y < start + length);
  assert.ok(grown.filter(({ x }) => Math.abs(x) < halfWidth).length > 20);
  assert.ok(grown.some(({ x }) => x < -25) && grown.some(({ x }) => x > 25));
  const { met } = meetAt('grass', 60);
  const hidden = met.filter((foe) => foe.hidden);
  assert.ok(hidden.length > 0);
  assert.ok(hidden.every(({ x, y }) => clumps.some((clump) => clump.x === x && clump.y === y)));
});
