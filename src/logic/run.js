import { createWorld, stepWorld } from './world.js';

const BUTTONS = ['left', 'right', 'forward', 'poky'];

export function createRun(options) {
  return { options, inputs: [], world: createWorld(options) };
}

export function stepRun(run, input) {
  run.inputs.push(encodeInput(input));
  stepWorld(run.world, input);
}

export function replay(options, inputs, onTick = () => {}) {
  const world = createWorld(options);
  for (const mask of inputs) {
    stepWorld(world, decodeInput(mask));
    onTick(world);
  }
  return world;
}

function encodeInput(input) {
  return BUTTONS.reduce((mask, button, bit) => mask | (Number(input[button]) << bit), 0);
}

function decodeInput(mask) {
  return Object.fromEntries(BUTTONS.map((button, bit) => [button, Boolean(mask & (1 << bit))]));
}
