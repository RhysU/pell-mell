import { INPUT_STEPS } from './config.js';
import { createWorld, stepWorld } from './world.js';

const FORWARD_VALUES = INPUT_STEPS + 1;

export function createRun(options) {
  return { options, inputs: [], world: createWorld(options) };
}

export function stepRun(run, input) {
  run.inputs.push(encodeInput(input));
  stepWorld(run.world, input);
}

export function replay(options, inputs, onTick = () => {}) {
  const world = createWorld(options);
  for (const code of inputs) {
    stepWorld(world, decodeInput(code));
    onTick(world);
  }
  return world;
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
