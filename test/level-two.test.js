import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CROAK_COUNT,
  CROAK_GAP,
  CROAK_OPENING,
  CROAK_RANGE,
  DROP_HEIGHT,
  DROP_TIME,
  HOP_TIME,
  MAX_WEBS,
  PUPPY_RADIUS,
  RUN_SPEED,
  SPIT_COUNT,
  TICK,
  TOAD_NEAR_RANGE,
  WEB_HEALTH,
  WEB_REACH,
} from '../src/logic/config.js';
import { distanceBetween, launch } from '../src/logic/geometry.js';
import { createSpider } from '../src/logic/spider.js';
import { createToad } from '../src/logic/toad.js';
import { hypot } from '../src/logic/trig.js';
import { spinWeb } from '../src/logic/webs.js';
import { stepWorld } from '../src/logic/world.js';
import { BRIDGE, FORWARD, hold, hushPuppy, IDLE, movePuppy, quietWorld } from './helpers.js';

function worldWith(createFoe, y = 50, seed = 1) {
  const world = quietWorld({ level: 2, seed });
  movePuppy(world, { x: 0, y });
  hushPuppy(world);
  const foe = createFoe(world);
  world.foes.push(foe);
  return { world, foe };
}

const toadAt = (spot) => worldWith(() => createToad(spot));

function untilShots(world) {
  while (world.shots.length === 0) stepWorld(world, IDLE);
  return world.shots;
}

const assertOutruns = ({ shots, puppy }) => {
  for (const { vx, vy, life, y } of shots) assert.ok((hypot(vx, vy) - RUN_SPEED) * life > puppy.y - y);
};

test('a toad waits, then croaks a ring with one gap', () => {
  const { world, foe } = toadAt({ x: 0, y: 50 + CROAK_RANGE - 1 });
  hold(world, IDLE, CROAK_GAP - 2 * TICK);
  assert.deepEqual(world.shots, []);
  assert.equal(foe.calling, true);
  const angles = untilShots(world).map(({ vx, vy }) => Math.atan2(vx, vy)).sort((a, b) => a - b);
  assert.equal(angles.length, CROAK_COUNT);
  const gaps = angles.map((angle, index) => (angles[index + 1] ?? angles[0] + 2 * Math.PI) - angle).sort((a, b) => a - b);
  assert.ok(Math.abs(gaps.at(-1) - CROAK_OPENING) < 1e-9);
  assert.ok(gaps.at(-2) < CROAK_OPENING / 2);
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

test('a spider drops where it said, strings a strand before it, and spits', () => {
  const { world, foe } = worldWith((world) => createSpider(world, 0));
  const { landX, landY } = foe;
  assert.equal(foe.height, DROP_HEIGHT);
  hold(world, IDLE, DROP_TIME + 2 * TICK);
  assert.deepEqual([foe.x, foe.y, foe.height], [landX, landY, 0]);
  const [web] = world.webs;
  assert.ok(web.y > world.puppy.y && web.y < foe.y);
  assert.ok(Math.abs(web.right - web.left - 2 * WEB_REACH) < 1e-9);
  assert.equal(untilShots(world).length, SPIT_COUNT);
});

test('a spider drops on either side as told, and its spit from behind outruns him', () => {
  for (let seed = 1; seed < 30; seed += 1) {
    assert.ok(worldWith((world) => createSpider(world, 0), 50, seed).foe.y > 50);
    assert.ok(worldWith((world) => createSpider(world, Math.PI), 50, seed).foe.y < 50);
  }
  const { world } = worldWith((world) => createSpider(world, Math.PI));
  untilShots(world);
  assertOutruns(world);
});

test('a spider climbs away, then drops again', () => {
  const { world, foe } = worldWith((world) => createSpider(world, 0));
  const phases = [];
  hold(world, IDLE, 8, () => { if (phases.at(-1) !== foe.phase) phases.push(foe.phase); });
  assert.deepEqual(phases.slice(0, 4), ['drop', 'hang', 'climb', 'drop']);
});

const BRIDGE_Y = BRIDGE.start + BRIDGE.length / 2;

test('a strand spans the bridge and bars the way until shot', () => {
  const world = quietWorld({ level: 2 });
  movePuppy(world, { x: 0, y: BRIDGE_Y });
  hushPuppy(world);
  spinWeb(world, { x: 1, y: BRIDGE_Y + 5 });
  const [web] = world.webs;
  assert.deepEqual([web.left, web.right], [-BRIDGE.halfWidth, BRIDGE.halfWidth]);
  hold(world, { ...FORWARD, forward: 1 }, 5);
  assert.ok(world.puppy.y < web.y - PUPPY_RADIUS);
  for (let bark = 0; bark < WEB_HEALTH; bark += 1) {
    assert.equal(world.webs.length, 1);
    world.barks.push(launch({ x: 2, y: web.y }, 0, 0));
    stepWorld(world, IDLE);
  }
  assert.deepEqual([world.webs, world.barks], [[], []]);
  hold(world, FORWARD, 3);
  assert.ok(world.puppy.y > web.y);
});

test('a strand stops barks from either side, but only across its width', () => {
  const world = quietWorld({ level: 2 });
  movePuppy(world, { x: 0, y: 50 });
  hushPuppy(world);
  spinWeb(world, { x: 0, y: 58 });
  const [{ y, right }] = world.webs;
  world.barks.push(launch({ x: 0, y }, 0, 0), launch({ x: right + 1, y }, 0, 0));
  stepWorld(world, IDLE);
  assert.deepEqual(world.barks.map(({ x }) => x), [right + 1]);
});

test('old strands give way to new ones', () => {
  const world = quietWorld({ level: 2 });
  for (let index = 0; index < MAX_WEBS + 2; index += 1) spinWeb(world, { x: index, y: 8 });
  assert.equal(world.webs.length, MAX_WEBS);
  assert.equal(world.webs.at(-1).left, MAX_WEBS + 1 - WEB_REACH);
});
