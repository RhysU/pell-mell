import { LIVES } from './logic/config.js';
import { LEVELS } from './logic/levels.js';

// Each count has a default and a range. Without a seed, the game draws one.
const COUNTS = {
  level: { usual: 1, least: 1, most: Object.keys(LEVELS).length },
  lives: { usual: LIVES, least: 1, most: 9 },
  music: { usual: 50, least: 0, most: 100 },
  effects: { usual: 100, least: 0, most: 100 },
  seed: { usual: null, least: 0, most: 2 ** 32 - 1 },
  shots: { usual: 0, least: 0, most: 5000 },
};
const SWITCHES = ['god', 'boss'];
const ALWAYS_SHOWN = ['level', 'lives'];

const readCount = (text, { usual, least, most }) => {
  const count = /^\d+$/.test(text) ? Number(text) : NaN;
  return count >= least && count <= most ? count : usual;
};

// Fall back to the default for any bad value.
export const readAddress = (search) => {
  const query = new URLSearchParams(search);
  const counts = Object.entries(COUNTS).map(([name, count]) => [name, readCount(query.get(name), count)]);
  const switches = SWITCHES.map((name) => [name, ['', '1', 'true'].includes(query.get(name))]);
  return Object.fromEntries([...counts, ...switches]);
};

// Show the level and the lives always, and the rest only when changed.
export const writeAddress = (options) => {
  const isShown = (name) => ALWAYS_SHOWN.includes(name) || options[name] !== COUNTS[name].usual;
  const counts = Object.keys(COUNTS).filter(isShown).map((name) => `${name}=${options[name]}`);
  const switches = SWITCHES.filter((name) => options[name]);
  return `?${[...counts, ...switches].join('&')}`;
};
