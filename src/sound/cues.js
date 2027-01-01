import { GRACE_TIME, HURT_TIME, LULL_TIME } from '../logic/config.js';

const CUES = {
  thud: ({ puppy }) => puppy.grace === GRACE_TIME,
  tick: ({ foes, mother }) => [...foes, mother].some((struck) => struck?.hurt === HURT_TIME),
  pop: ({ puffs }) => puffs.some(({ age }) => age === 0),
};

// The world holds still through a lull, past its first tick. Mother's ending is silent.
const isResting = ({ lull, mother }) => (lull > 0 && lull < LULL_TIME) || mother?.ending > 0;

// Name the sounds that the last tick made.
export const cuesOf = (world) =>
  isResting(world) ? [] : Object.keys(CUES).filter((name) => CUES[name](world));
