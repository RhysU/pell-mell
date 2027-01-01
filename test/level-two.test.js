import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BARK_RANGE,
  CROAK_ARMS,
  CROAK_BEAT,
  CROAK_BEATS,
  CROAK_GAP,
  CROAK_RANGE,
  CROAK_TURN,
  HOP_TIME,
  RUN_SPEED,
  SCURRY_DISTANCE,
  SCURRY_TIME,
  SPIT_COUNT,
  SPIT_GAP,
  TICK,
  TOAD_NEAR_RANGE,
  WEB_SLANT,
} from '../src/logic/config.js';
import { angleTo, distanceBetween, launch, turnBetween } from '../src/logic/geometry.js';
import { isOutside } from '../src/logic/path.js';
import { createSpider } from '../src/logic/spider.js';
import { createToad } from '../src/logic/toad.js';
import { hypot } from '../src/logic/trig.js';
import { nearestOn } from '../src/logic/webs.js';
import { stepWorld } from '../src/logic/world.js';
import { BRIDGE, FORWARD, HALF_WIDTH, hold, hushPuppy, IDLE, movePuppy, quietWorld } from './helpers.js';

const BRIDGE_Y = BRIDGE.start + BRIDGE.length / 2;

function worldWith(createFoe, y = 50, seed = 1) {
  const world = quietWorld({ level: 2, seed });
  movePuppy(world, { x: 0, y });
  hushPuppy(world);
  const foe = createFoe(world);
  world.foes.push(foe);
  return { world, foe };
}

const toadAt = (spot) => worldWith((world) => createToad(world, spot));

function untilShots(world) {
  while (world.shots.length === 0) stepWorld(world, IDLE);
  return world.shots;
}

const assertOutruns = ({ shots, puppy }) => {
  for (const { vx, vy, life, y } of shots) assert.ok((hypot(vx, vy) - RUN_SPEED) * life > puppy.y - y);
};

test('a toad waits, then croaks a spiral that starts at the puppy', () => {
  const { world, foe } = toadAt({ x: 0, y: 50 + CROAK_RANGE - 1 });
  hold(world, IDLE, CROAK_GAP - 2 * TICK);
  assert.deepEqual(world.shots, []);
  assert.equal(foe.calling, true);
  const aims = [];
  hold(world, IDLE, CROAK_BEATS * CROAK_BEAT + 4 * TICK, () => {
    aims.push(...world.shots.slice(aims.length).map(({ vx, vy }) => Math.atan2(vx, vy)));
  });
  assert.equal(aims.length, CROAK_BEATS * CROAK_ARMS);
  const turns = aims.slice(CROAK_ARMS).map((aim, index) => Math.abs(turnBetween(aims[index], aim)));
  for (const turn of turns) assert.ok(Math.abs(turn - CROAK_TURN) < 1e-9);
  const toPuppy = angleTo(foe, world.puppy);
  assert.ok(Math.abs(turnBetween(aims[0], toPuppy)) < 1e-9);
  assert.equal(foe.phase, 'hop');
});

test('a toad leads a running puppy, but only a little', () => {
  const { world, foe } = toadAt({ x: 0, y: 50 + CROAK_RANGE - 3 });
  const { puppy } = world;
  puppy.facing = Math.PI / 2;
  while (world.shots.length === 0) stepWorld(world, FORWARD);
  const [{ vx, vy }] = world.shots;
  const crossing = foe.x + (vx / vy) * (puppy.y - foe.y);
  assert.ok(crossing > puppy.x && crossing < puppy.x + RUN_SPEED);
});

test('a toad out of earshot hops closer, but never onto him', () => {
  const { world, foe } = toadAt({ x: 0, y: 50 + CROAK_RANGE + 2 });
  hold(world, IDLE, CROAK_GAP / 2);
  assert.equal(foe.calling, false);
  hold(world, IDLE, CROAK_GAP / 2 + HOP_TIME + 3 * TICK);
  assert.deepEqual(world.shots, []);
  assert.ok(foe.y < 50 + CROAK_RANGE);
  hold(world, IDLE, 20);
  assert.ok(distanceBetween(foe, world.puppy) >= TOAD_NEAR_RANGE - 1e-9);
});

test('he cannot outrun a croak from behind', () => {
  const { world } = toadAt({ x: 0, y: 50 - CROAK_RANGE + 1 });
  untilShots(world);
  assertOutruns(world);
});

test('a spider scurries in along the ground, then spits', () => {
  const { world, foe } = worldWith((world) => createSpider(world, 0));
  const { landX, landY } = foe;
  assert.ok(Math.abs(foe.x - world.puppy.x) > SCURRY_DISTANCE);
  hold(world, IDLE, SCURRY_TIME + 2 * TICK, () => assert.equal(foe.height, 0));
  assert.deepEqual([foe.x, foe.y], [landX, landY]);
  assert.equal(untilShots(world).length, SPIT_COUNT);
});

test('a spider spits once per gap', () => {
  const { world } = worldWith((world) => createSpider(world, 0));
  world.god = true;
  const fired = new Set(untilShots(world));
  hold(world, IDLE, 2.5 * SPIT_GAP, () => world.shots.forEach((shot) => fired.add(shot)));
  assert.equal(fired.size, 3 * SPIT_COUNT);
});

test('a spider runs head first, then turns to face him', () => {
  const { world, foe } = worldWith((world) => createSpider(world, 0));
  const { landX, landY } = foe;
  assert.equal(foe.facing, angleTo(foe, { x: landX, y: landY }));
  hold(world, IDLE, SCURRY_TIME + 1);
  assert.ok(Math.abs(turnBetween(foe.facing, angleTo(foe, world.puppy))) < 1e-9);
});

test('a spider keeps clear of the first fence and the water on its way', () => {
  for (let seed = 0; seed < 30; seed += 1) {
    for (const y of [0, 5, 9, BRIDGE.start - 6, BRIDGE_Y, BRIDGE.start + BRIDGE.length - 4]) {
      const { world, foe } = worldWith((world) => createSpider(world, seed % 2 ? Math.PI : 0), y, seed);
      hold(world, IDLE, SCURRY_TIME, () => assert.ok(!isOutside(world.level, foe)));
    }
  }
});

test('a spider comes from either side as told, and its spit from behind outruns him', () => {
  for (let seed = 1; seed < 30; seed += 1) {
    assert.ok(worldWith((world) => createSpider(world, 0), 50, seed).foe.y > 50);
    assert.ok(worldWith((world) => createSpider(world, Math.PI), 50, seed).foe.y < 50);
  }
  const { world } = worldWith((world) => createSpider(world, Math.PI));
  untilShots(world);
  assertOutruns(world);
});

function bridgeWeb(seed) {
  const { world, foe } = worldWith((world) => createSpider(world, 0), BRIDGE_Y, seed);
  foe.clock = SCURRY_TIME;
  stepWorld(world, IDLE);
  return { world, foe };
}

// Run him at the strands from all sides, then have him turn and bark at each spider in reach.
test('no strand or pair of strands traps him, wherever they are', () => {
  for (const y of [50, BRIDGE.start - 4, BRIDGE_Y, BRIDGE.start + BRIDGE.length - 4, 200]) {
    for (let seed = 0; seed < 30; seed += 1) {
      const { world } = worldWith((world) => createSpider(world, 0), y, seed);
      world.god = true;
      world.foes.push(createSpider(world, seed % 2 ? Math.PI : 0));
      for (let leg = 0; leg < 6; leg += 1) {
        world.puppy.facing = seed + leg * 2.4;
        hold(world, FORWARD, 0.8);
      }
      for (const { web, x, y } of world.foes) {
        for (const end of [web.left, web.right]) assert.ok(distanceBetween(end, { x, y }) < BARK_RANGE);
      }
      for (let bout = 0; bout < 4 && world.foes.length > 0; bout += 1) {
        world.puppy.facing = angleTo(world.puppy, world.foes[0]);
        world.puppy.reload = 0;
        hold(world, IDLE, 1.5);
      }
      assert.deepEqual(world.foes, []);
      const { y: from } = world.puppy;
      world.puppy.facing = 0;
      hold(world, FORWARD, 2);
      assert.ok(world.puppy.y > from + 2);
    }
  }
});

test('each shot is named for how it moves', () => {
  const kindOf = (createFoe) => untilShots(worldWith(createFoe).world)[0].kind;
  assert.equal(kindOf((world) => createToad(world, { x: 0, y: 57 })), 'spiral');
  assert.equal(kindOf((world) => createSpider(world, 0)), 'fan');
  assert.equal(kindOf((world) => createToad(world, { x: 0, y: 43 })), 'chase');
  assert.equal(kindOf((world) => createSpider(world, Math.PI)), 'chase');
});

test('strands are wide, and slant both ways', () => {
  const slopes = Array.from({ length: 30 }, (_, seed) => {
    const { world, foe } = worldWith((world) => createSpider(world, 0), 50, seed);
    hold(world, IDLE, SCURRY_TIME + 2 * TICK);
    const { left, right } = foe.web;
    assert.ok(right.x - left.x > 2 * HALF_WIDTH - 2);
    assert.ok(nearestOn(foe.web, world.puppy).y > world.puppy.y);
    return (right.y - left.y) / (right.x - left.x);
  });
  assert.ok(Math.max(...slopes) > WEB_SLANT / 2 && Math.min(...slopes) < -WEB_SLANT / 2);
});

test('no push gets him past a strand on the bridge, and barks fly through', () => {
  for (let seed = 0; seed < 20; seed += 1) {
    const { world, foe } = bridgeWeb(seed);
    const { left, right } = foe.web;
    assert.deepEqual([left.x, right.x], [-BRIDGE.halfWidth, BRIDGE.halfWidth]);
    world.god = true;
    for (const facing of [-0.9, 0.9, 0]) {
      world.puppy.facing = facing;
      hold(world, FORWARD, 3, () => {
        const { x, y } = world.puppy;
        assert.ok(y < left.y + ((right.y - left.y) * (x - left.x)) / (right.x - left.x));
      });
    }
    const { x, y } = nearestOn(foe.web, world.puppy);
    world.barks.push(launch({ x, y }, 0, 0));
    stepWorld(world, IDLE);
    assert.equal(world.barks.length, 1);
  }
});

test('he can always bark down the spider that bars the bridge, and its strand goes with it', () => {
  for (let seed = 0; seed < 20; seed += 1) {
    const { world, foe } = bridgeWeb(seed);
    world.god = true;
    for (let second = 0; second < 2 && world.foes.length > 0; second += 1) {
      world.puppy.facing = angleTo(world.puppy, foe);
      world.puppy.reload = Math.min(world.puppy.reload, 0);
      hold(world, IDLE, 1);
    }
    assert.deepEqual(world.foes, []);
    world.puppy.facing = 0;
    hold(world, FORWARD, 4);
    assert.ok(world.puppy.y > foe.y);
  }
});
