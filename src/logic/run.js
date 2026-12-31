import { INPUT_STEPS, TICK_RATE } from './config.js';
import { digest } from './digest.js';
import { createWorld, stepWorld } from './world.js';

const FORWARD_VALUES = INPUT_STEPS + 1;
const NO_INPUT = encodeInput({ turn: 0, forward: 0, poky: false });

export function createRun(options) {
  return { options, inputs: [], checks: [], world: createWorld(options) };
}

export function stepRun(run, input) {
  const { inputs, checks, world } = run;
  if (world.over) return;
  inputs.push(encodeInput(input));
  stepWorld(world, input);
  if (world.over || world.tick % TICK_RATE === 0) checks.push(digest(world));
}

export function inputAt({ inputs }, tick) {
  return decodeInput(inputs[tick] ?? NO_INPUT);
}

export function packRun({ options, checks, inputs }) {
  return JSON.stringify({ options, checks, inputs: packInputs(inputs) });
}

export function unpackRun(text) {
  const { options, checks, inputs } = JSON.parse(text);
  return { options, checks, inputs: inputs.flatMap(([code, count]) => Array(count).fill(code)) };
}

export function replay(options, inputs, onTick) {
  return rerun(options, inputs, onTick).world;
}

// Play the inputs as a new run, with checks of its own.
export function rerun(options, inputs, onTick = () => {}) {
  const run = createRun(options);
  for (const code of inputs) {
    stepRun(run, decodeInput(code));
    onTick(run.world);
  }
  return run;
}

function packInputs(inputs) {
  const pairs = [];
  for (const code of inputs) {
    const last = pairs.at(-1);
    if (last?.[0] === code) last[1] += 1;
    else pairs.push([code, 1]);
  }
  return pairs;
}

// Pack poky, forward, and turn into one number, lowest digit first.
function encodeInput({ turn, forward, poky }) {
  const turnStep = Math.round(turn * INPUT_STEPS) + INPUT_STEPS;
  const forwardStep = Math.round(forward * INPUT_STEPS);
  return Number(poky) + 2 * (forwardStep + FORWARD_VALUES * turnStep);
}

function decodeInput(code) {
  const steps = Math.floor(code / 2);
  return {
    turn: (Math.floor(steps / FORWARD_VALUES) - INPUT_STEPS) / INPUT_STEPS,
    forward: (steps % FORWARD_VALUES) / INPUT_STEPS,
    poky: code % 2 === 1,
  };
}
