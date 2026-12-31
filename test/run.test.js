import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INPUT_STEPS, TICK_RATE } from '../src/logic/config.js';
import { digest } from '../src/logic/digest.js';
import { createRandom, nextRandom } from '../src/logic/random.js';
import {
  createRun,
  inputAt,
  packRun,
  replay,
  rerun,
  stepRun,
  unpackRun,
} from '../src/logic/run.js';
import { addShot, IDLE, quietWorld } from './helpers.js';

const TICKS = 60 * TICK_RATE;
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
  for (const input of randomInputs(99)) stepRun(run, input);
  return run;
}

test('a replay matches every check and the final world', () => {
  const run = recordRun({ seed: 5, shotCount: 100 });
  const { options, inputs, checks } = unpackRun(packRun(run));
  const again = rerun(options, inputs);
  assert.ok(checks.length > 10);
  assert.deepEqual(again.checks, checks);
  assert.deepEqual(again.world, run.world);
});

test('a replay shows each tick', () => {
  const run = recordRun({ seed: 5 });
  const ticks = [];
  const world = replay(run.options, run.inputs, ({ tick }) => ticks.push(tick));
  assert.deepEqual(ticks, run.inputs.map((_, index) => index + 1));
  assert.deepEqual(world, run.world);
});

test('different seeds play out differently', () => {
  assert.notDeepEqual(recordRun({ seed: 1 }).checks, recordRun({ seed: 2 }).checks);
});

test('checks come each second and at the end, then recording stops', () => {
  const run = createRun({ seed: 1 });
  while (!run.world.over) stepRun(run, IDLE);
  const { tick } = run.world;
  assert.equal(run.checks.length, Math.ceil(tick / TICK_RATE));
  assert.equal(run.checks.at(-1), digest(run.world));
  stepRun(run, IDLE);
  assert.equal(run.inputs.length, tick);
  assert.equal(run.checks.length, Math.ceil(tick / TICK_RATE));
});

test('a check notices each part of play and ignores other fields', () => {
  const digestAfter = (change) => {
    const world = quietWorld();
    addShot(world, { x: 1, y: 5 });
    world.foes.push({ x: 2, y: 6 });
    change(world);
    return digest(world);
  };
  const same = digestAfter(() => {});
  assert.equal(digestAfter((world) => { world.extra = 1; }), same);
  const changes = [
    ({ random }) => { random.state += 1; },
    ({ puppy }) => { puppy.x += 0.5; },
    ({ puppy }) => { puppy.y += 0.5; },
    ({ puppy }) => { puppy.facing += 0.5; },
    ({ puppy }) => { puppy.health -= 1; },
    ({ puppy }) => { puppy.pokiness += 1; },
    ({ foes }) => { foes[0].x += 0.5; },
    ({ foes }) => { foes.pop(); },
    ({ shots }) => { shots[0].y += 0.5; },
  ];
  for (const change of changes) assert.notEqual(digestAfter(change), same);
});

test('packing a run keeps its options, inputs, and checks', () => {
  const { options, inputs, checks } = recordRun({ seed: 3, shotCount: 2 });
  const text = packRun({ options, inputs, checks });
  assert.deepEqual(unpackRun(text), { options, inputs, checks });
  assert.deepEqual(JSON.parse(packRun({ options, checks, inputs: [0, 0, 5, 0] })).inputs, [[0, 2], [5, 1], [0, 1]]);
});

test('recorded buttons read back, and none past the end', () => {
  const run = createRun({ seed: 1 });
  stepRun(run, { ...IDLE, turn: -0.5, forward: 1, poky: true });
  assert.deepEqual(inputAt(run, 0), { ...IDLE, turn: -0.5, forward: 1, poky: true });
  assert.deepEqual(inputAt(run, 1), IDLE);
});

test('each tick records one number', () => {
  const run = createRun({ seed: 1, god: true });
  for (const input of randomInputs(3)) stepRun(run, input);
  assert.ok(run.inputs.every((code) => Number.isInteger(code) && code >= 0));
  assert.ok(new Set(run.inputs).size > 100);
});
