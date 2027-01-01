import { GRACE_TIME, HURT_TIME, LULL_TIME } from '../logic/config.js';

const CUES = {
  thud: ({ puppy }) => puppy.grace === GRACE_TIME,
  tick: ({ foes }) => foes.some(({ hurt }) => hurt === HURT_TIME),
  pop: ({ puffs }) => puffs.some(({ age }) => age === 0),
};

// The world holds still through a lull, past its first tick.
const isResting = ({ lull }) => lull > 0 && lull < LULL_TIME;

// Name the sounds that the last tick made.
export const cuesOf = (world) =>
  isResting(world) ? [] : Object.keys(CUES).filter((name) => CUES[name](world));
