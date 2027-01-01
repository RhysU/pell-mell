import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BRISTLE_LIFE,
  BRISTLE_SPACING,
  CRAWL_SPEED,
  LIZARD_DISTANCE,
  POISE_TIME,
  PUPPY_RADIUS,
  RUN_SPEED,
  SHED_GAP,
  SHED_SLOTS,
  SHED_SPEED,
  SNAP_COUNT,
  TICK,
} from '../src/logic/config.js';
import { createCaterpillar } from '../src/logic/caterpillar.js';
import { distanceBetween, isBehind } from '../src/logic/geometry.js';
import { LEVELS } from '../src/logic/levels.js';
import { createLizard } from '../src/logic/lizard.js';
import { halfWidthAt, isOutside } from '../src/logic/path.js';
import { createSiblings } from '../src/logic/sibling.js';
import { hypot } from '../src/logic/trig.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { BRIDGE, FORWARD, hold, hushPuppy, IDLE, movePuppy, quietWorld } from './helpers.js';

const BRIDGE_Y = BRIDGE.start + BRIDGE.length / 2;

function worldWith(createFoe, y = 50, seed = 1) {
  const world = quietWorld({ level: 3, seed });
  movePuppy(world, { x: 0, y });
  hushPuppy(world);
  const foe = createFoe(world);
  world.foes.push(foe);
  return { world, foe };
}

const caterpillarAt = (spot, y) => worldWith((world) => createCaterpillar(spot, world.puppy), y);
const lizardAt = (spot, y, seed) => worldWith((world) => createLizard(world, spot), y, seed);

function untilShots(world) {
  while (world.shots.length === 0) stepWorld(world, IDLE);
  return world.shots;
}

test('a caterpillar crawls to and fro across his way, on the bridge too', () => {
  for (const y of [50, BRIDGE_Y]) {
    const { world, foe } = caterpillarAt({ x: 2, y: y + 20 }, y);
    const sides = new Set();
    hold(world, IDLE, 30, () => {
      sides.add(Math.sign(foe.facing));
      assert.ok(Math.abs(foe.x) <= halfWidthAt(world.level, foe.y) + CRAWL_SPEED * TICK);
      assert.ok(!isOutside(world.level, foe));
    });
    assert.equal(sides.size, 2);
  }
});

test('a caterpillar turns back once he strays from the puppy', () => {
  const { world, foe } = caterpillarAt({ x: 20, y: 60 });
  movePuppy(world, { x: 20, y: 50 });
  foe.clock = -1e6;
  const halfWidth = halfWidthAt(world.level, foe.y);
  const strays = [];
  hold(world, IDLE, 30, () => strays.push(foe.x - 20));
  assert.ok(Math.abs(Math.min(...strays) + halfWidth) < 2 * CRAWL_SPEED * TICK);
  assert.ok(Math.abs(Math.max(...strays) - halfWidth) < 2 * CRAWL_SPEED * TICK);
});

// Let the first row spread, and shed no more.
function spreadRow(seed) {
  const { world, foe } = worldWith((world) => createCaterpillar({ x: 0, y: 60 }, world.puppy), 50, seed);
  const row = [...untilShots(world)];
  foe.health = 0;
  hold(world, IDLE, 2);
  return { world, row };
}

test('bristles go and stop by turns as they creep toward him, then expire', () => {
  const { world, row } = spreadRow(1);
  const [bristle] = row;
  const { y } = bristle;
  const speeds = [];
  hold(world, IDLE, 3, () => speeds.push(-bristle.vy));
  assert.ok(Math.min(...speeds) < 0.05 * SHED_SPEED);
  assert.ok(Math.max(...speeds) > 1.9 * SHED_SPEED);
  assert.ok(y - bristle.y > 2 * SHED_SPEED);
  hold(world, IDLE, BRISTLE_LIFE - 5 + 2 * TICK);
  assert.deepEqual(world.shots, []);
});

test('each row of bristles spans his way, less one from its midst', () => {
  const gaps = new Set();
  for (let seed = 0; seed < 20; seed += 1) {
    const { row } = spreadRow(seed);
    const places = row.map(({ x }) => x).toSorted((a, b) => a - b);
    const steps = places.slice(1).map((x, index) => x - places[index]);
    assert.equal(row.length, SHED_SLOTS - 1);
    assert.equal(steps.filter((step) => step > 1.5 * BRISTLE_SPACING).length, 1);
    assert.ok(Math.max(...steps) > 4 * PUPPY_RADIUS);
    gaps.add(steps.indexOf(Math.max(...steps)));
  }
  assert.ok(gaps.size > 1);
});

test('a lizard circles behind him, either way, and its snap outruns him', () => {
  const sides = new Set();
  for (let seed = 0; seed < 20; seed += 1) {
    const { world, foe } = lizardAt({ x: 0, y: 62 }, 50, seed);
    sides.add(foe.side);
    hold(world, FORWARD, 1);
    const shots = untilShots(world);
    assert.equal(shots.length, SNAP_COUNT);
    assert.ok(isBehind(world.puppy, foe));
    for (const { kind, vx, vy, life } of shots) {
      assert.equal(kind, 'chase');
      assert.ok((hypot(vx, vy) - RUN_SPEED) * life > LIZARD_DISTANCE + 1);
    }
  }
  assert.equal(sides.size, 2);
});

test('a lizard holds still after its snap, then darts again', () => {
  const { world, foe } = lizardAt({ x: 0, y: 62 });
  untilShots(world);
  const { x, y } = foe;
  hold(world, IDLE, POISE_TIME / 2);
  assert.deepEqual([foe.phase, foe.x, foe.y], ['poise', x, y]);
  hold(world, IDLE, POISE_TIME / 2);
  assert.equal(foe.phase, 'dart');
});

test('a lizard snaps once each time he poises', () => {
  const { world, foe } = lizardAt({ x: 0, y: 56 });
  Object.assign(foe, { phase: 'poise', clock: 0 });
  const fired = new Set();
  hold(world, IDLE, POISE_TIME - 2 * TICK, () => world.shots.forEach((shot) => fired.add(shot)));
  assert.equal(foe.phase, 'poise');
  assert.equal(fired.size, SNAP_COUNT);
});

test('a lizard met head on fans its shots', () => {
  const { world, foe } = lizardAt({ x: 0, y: 56 });
  Object.assign(foe, { phase: 'poise', clock: 0 });
  assert.equal(untilShots(world)[0].kind, 'fan');
});

test('a lizard keeps clear of the first fence and the water', () => {
  for (let seed = 0; seed < 10; seed += 1) {
    for (const y of [0, 5, BRIDGE.start - 4, BRIDGE_Y, BRIDGE.start + BRIDGE.length + 4]) {
      const { world, foe } = lizardAt({ x: 0, y: y + 12 }, y, seed);
      hold(world, IDLE, 8, () => assert.ok(!isOutside(world.level, foe)));
    }
  }
});

function pairWorld(seed = 1) {
  const world = createWorld({ seed, boss: true, level: 3, god: true });
  hushPuppy(world);
  const [cook, bully] = world.foes;
  return { world, cook, bully };
}

test('he must fell both siblings to win', () => {
  const { world, cook, bully } = pairWorld();
  assert.deepEqual([cook.name, bully.name], ['cook', 'bully']);
  cook.health = 0;
  stepWorld(world, IDLE);
  assert.deepEqual([world.foes, world.won], [[bully], false]);
  bully.health = 0;
  stepWorld(world, IDLE);
  assert.equal(world.won, true);
});

test('the pair stays apart as he runs away', () => {
  const { world, cook, bully } = pairWorld();
  let together = 0;
  hold(world, { ...IDLE, forward: 1 }, 12, () => { together += distanceBetween(cook, bully) < 1 ? TICK : 0; });
  assert.ok(together < 1);
});

test('each of the pair has three quarters of a lone boss’s health', () => {
  const { cook, bully } = pairWorld();
  const share = Math.ceil(0.75 * LEVELS[1].bossHealth);
  assert.deepEqual([cook.health, bully.health], [share, share]);
});

test('the pair share out the patterns, afresh each life', () => {
  const world = createWorld({ seed: 1, level: 3, boss: true });
  const deals = Array.from({ length: 12 }, () => createSiblings(world).map(({ patterns }) => patterns.join()).join());
  assert.deepEqual(new Set(deals), new Set(['bristles,snaps', 'snaps,bristles']));
});

test('each of the pair keeps to his one pattern', () => {
  const world = createWorld({ seed: 1, level: 3, boss: true, god: true });
  hushPuppy(world);
  const fired = { cook: new Set(), bully: new Set() };
  hold(world, IDLE, 40, () => {
    for (const { name, phase, attack } of world.foes) {
      if (phase === 'volley' && ['bristles', 'snaps'].includes(attack)) fired[name].add(attack);
    }
  });
  assert.deepEqual([fired.cook.size, fired.bully.size], [1, 1]);
  assert.notDeepEqual(fired.cook, fired.bully);
});

test('the bully bends his shove toward the pudding', () => {
  const driftWith = (x) => {
    const { world, bully } = pairWorld();
    const { y } = world.puppy;
    world.patches.push({ kind: 'mire', x, y: y - 5, age: 0 });
    Object.assign(bully, { x: 0, y: y + 1, facing: Math.PI, phase: 'charge', clock: 0 });
    hold(world, IDLE, 0.5);
    return world.puppy.x;
  };
  assert.ok(driftWith(-4) < -1);
  assert.ok(driftWith(4) > 1);
});
