import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK_RATE } from '../src/logic/config.js';
import { createRandom, nextRandom } from '../src/logic/random.js';
import { createRun, replay, stepRun } from '../src/logic/run.js';

const TICKS = 60 * TICK_RATE;
const CHECKPOINT = TICK_RATE;
const HOLD = 20;

function randomInputs(seed) {
  const random = createRandom(seed);
  const press = () => nextRandom(random) < 0.5;
  const holds = Array.from({ length: TICKS / HOLD }, () => ({
    left: press(),
    right: press(),
    forward: press(),
    poky: press(),
  }));
  return holds.flatMap((input) => Array(HOLD).fill(input));
}

function recordRun(options) {
  const run = createRun(options);
  const checkpoints = [];
  for (const input of randomInputs(99)) {
    stepRun(run, input);
    if (run.world.tick % CHECKPOINT === 0) checkpoints.push(structuredClone(run.world));
  }
  return { run, checkpoints };
}

test('a replay matches the run at every checkpoint', () => {
  const { run, checkpoints } = recordRun({ seed: 5, shotCount: 100 });
  const { options, inputs } = JSON.parse(JSON.stringify(run));
  const replayed = [];
  const world = replay(options, inputs, (current) => {
    if (current.tick % CHECKPOINT === 0) replayed.push(structuredClone(current));
  });
  assert.equal(checkpoints.length, TICKS / CHECKPOINT);
  assert.deepEqual(replayed, checkpoints);
  assert.deepEqual(world, run.world);
});

test('different seeds move the shots differently, not the puppy', () => {
  const first = recordRun({ seed: 1, shotCount: 10 }).checkpoints;
  const second = recordRun({ seed: 2, shotCount: 10 }).checkpoints;
  first.forEach((world, index) => {
    assert.notDeepEqual(world.shots, second[index].shots);
    assert.deepEqual(world.puppy, second[index].puppy);
  });
});

test('each tick records one bit mask, Poky included', () => {
  const run = createRun({ seed: 1 });
  const idle = { left: false, right: false, forward: false, poky: false };
  stepRun(run, idle);
  stepRun(run, { ...idle, left: true });
  stepRun(run, { ...idle, right: true });
  stepRun(run, { ...idle, forward: true });
  stepRun(run, { ...idle, poky: true });
  stepRun(run, { left: true, right: true, forward: true, poky: true });
  assert.deepEqual(run.inputs, [0, 1, 2, 4, 8, 15]);
});
