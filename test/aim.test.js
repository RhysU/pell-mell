import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMS } from '../src/logic/arms.js';
import { CREAM_FAN, SNAKE_WEAVE_ANGLE, SNAP_FAN, SPIT_FAN } from '../src/logic/config.js';
import { angleTo, turnBetween } from '../src/logic/geometry.js';
import { snap } from '../src/logic/lizard.js';
import { spit } from '../src/logic/spider.js';
import { assertClose, movePuppy, quietWorld } from './helpers.js';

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
  'the cream': [sweepsOf(cream.launch, cream.count), CREAM_FAN],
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

test('the blanket flies straight at him', () => {
  sweepsOf(blanket.launch).forEach((sweep) => assertClose(sweep, 0));
});
