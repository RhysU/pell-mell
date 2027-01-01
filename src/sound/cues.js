import { GRACE_TIME, HURT_TIME } from '../logic/config.js';

const CUES = {
  thud: ({ puppy }) => puppy.grace === GRACE_TIME,
  tick: ({ foes, mother }) => [...foes, mother].some((struck) => struck?.hurt === HURT_TIME),
  pop: ({ puffs }) => puffs.some(({ age }) => age === 0),
  dash: ({ foes }) => foes.some(({ phase, clock }) => phase === 'charge' && clock === 0),
};

// Name the sounds that the last tick made. A still world makes none.
export const cuesOf = (world) =>
  world.still ? [] : Object.keys(CUES).filter((name) => CUES[name](world));
