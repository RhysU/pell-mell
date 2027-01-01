import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMS } from '../src/logic/arms.js';
import {
  CREAM_COUNT,
  CREAM_HANG_TIME,
  CREAM_OUT_TIME,
  SNAKE_WEAVE_ANGLE,
  SNAP_FAN,
  SPIT_FAN,
  TICK,
} from '../src/logic/config.js';
import { angleTo, distanceBetween, turnBetween } from '../src/logic/geometry.js';
import { snap } from '../src/logic/lizard.js';
import { moveShots } from '../src/logic/shots.js';
import { spit } from '../src/logic/spider.js';
import { assertClose, hold, IDLE, movePuppy, quietWorld } from './helpers.js';

const FOE = { kind: 'test', x: 3, y: 60 };

// Measure each shot's angle from a straight line to the puppy.
function sweepsOf(launch, count = 1) {
  const world = quietWorld();
  movePuppy(world, { x: -2, y: 50 });
  for (let thrown = 0; thrown < count; thrown += 1) launch(world, FOE, thrown);
  return world.shots.map(({ vx, vy }) => turnBetween(angleTo(FOE, world.puppy), Math.atan2(vx, vy)));
}

const { cream, stream, blanket } = ARMS.thrower.volleys;

const SPREADS = {
  'the spider’s spit': [sweepsOf(spit), SPIT_FAN],
  'the lizard’s snap': [sweepsOf(snap), SNAP_FAN],
};

for (const [name, [sweeps, fan]] of Object.entries(SPREADS)) {
  test(`${name} spreads evenly about the puppy`, () => {
    const step = fan / (sweeps.length - 1);
    sweeps.forEach((sweep, index) => assertClose(sweep, index * step - fan / 2));
  });
}

test('the stream weaves to both sides of the puppy', () => {
  const sweeps = sweepsOf(stream.launch, stream.count);
  assert.ok(Math.min(...sweeps) < 0 && Math.max(...sweeps) > 0);
  assert.ok(sweeps.every((sweep) => Math.abs(sweep) <= SNAKE_WEAVE_ANGLE + 1e-9));
});

test('the blanket circles through him and back to its thrower', () => {
  const world = quietWorld();
  movePuppy(world, { x: -2, y: 50 });
  blanket.launch(world, FOE, 0);
  const [shot] = world.shots;
  const gaps = [];
  while (world.shots.length > 0) {
    moveShots(world, TICK);
    gaps.push(distanceBetween(shot, world.puppy));
  }
  assert.ok(Math.min(...gaps) < 0.1);
  assert.ok(distanceBetween(shot, FOE) < 0.2);
});

test('the cream scatters, hangs, then blows his way all at once', () => {
  const world = quietWorld();
  movePuppy(world, { x: -2, y: 50 });
  cream.launch(world, FOE);
  const heading = angleTo(FOE, world.puppy);
  const spots = () => world.shots.map(({ x, y }) => ({ x, y }));
  const speeds = () => world.shots.map(({ vx, vy }) => Math.hypot(vx, vy));
  hold(world, IDLE, CREAM_OUT_TIME + 0.1);
  const hung = spots();
  assert.equal(hung.length, CREAM_COUNT);
  hold(world, IDLE, CREAM_HANG_TIME - 0.2);
  assert.deepEqual(spots(), hung);
  hold(world, IDLE, 0.25);
  const [speed] = speeds();
  world.shots.forEach((shot, index) => assertClose(turnBetween(heading, angleTo(hung[index], shot)), 0));
  speeds().forEach((other) => assertClose(other, speed));
  hold(world, IDLE, 0.05);
  assert.ok(speeds().every((later) => later > speed));
});
