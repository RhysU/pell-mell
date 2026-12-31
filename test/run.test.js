import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INPUT_STEPS, TICK_RATE } from '../src/logic/config.js';
import { createRandom, nextRandom } from '../src/logic/random.js';
import { createRun, replay, stepRun } from '../src/logic/run.js';

const TICKS = 60 * TICK_RATE;
const CHECKPOINT = TICK_RATE;
const HOLD = 20;

function randomInputs(seed) {
  const random = createRandom(seed);
  const steps = (count) => Math.floor(nextRandom(random) * (count + 1));
  const holds = Array.from({ length: TICKS / HOLD }, () => ({
    turn: (steps(2 * INPUT_STEPS) - INPUT_STEPS) / INPUT_STEPS,
    forward: steps(INPUT_STEPS) / INPUT_STEPS,
    poky: steps(1) === 1,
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

test('each tick records one number', () => {
  const run = createRun({ seed: 1 });
  for (const input of randomInputs(3)) stepRun(run, input);
  assert.equal(run.inputs.length, TICKS);
  assert.ok(run.inputs.every((code) => Number.isInteger(code) && code >= 0));
  assert.ok(new Set(run.inputs).size > 100);
});
