import { readScore } from './score.js';

export const SAMPLE_RATE = 22050;
export const RING_TIME = 1.8;
const ATTACK = 0.004;
const MELODY_LEVEL = 0.16;
const HARMONY_LEVEL = 0.045;
// Play an octave up, where a music box sings and a phone can follow.
const OCTAVE = 2;
// Sound each tine as a pure tone under a brief, bright ping.
const PARTIALS = [
  { multiple: 1, share: 1, fade: 5 },
  { multiple: 4, share: 0.12, fade: 35 },
];

const swingOf = (frequency, time) => PARTIALS.reduce((sum, { multiple, share, fade }) =>
  sum + share * Math.exp(-fade * time) * Math.sin(2 * Math.PI * frequency * OCTAVE * multiple * time), 0);

const ringTine = (frequency) => Float32Array.from({ length: RING_TIME * SAMPLE_RATE }, (_, index) => {
  const time = index / SAMPLE_RATE;
  return Math.min(1, time / ATTACK) * swingOf(frequency, time);
});

const pluck = (samples, tine, at, level) => {
  const start = Math.round(at * SAMPLE_RATE);
  for (let index = 0; index < tine.length; index += 1) samples[start + index] += level * tine[index];
};

// Render a prelude once, and each tine once, so playing it costs the game nothing.
export const renderPrelude = (prelude) => {
  const { length, voices } = readScore(prelude);
  const samples = new Float32Array(Math.ceil(length * SAMPLE_RATE));
  const frequencies = new Set(voices.flat().map(({ frequency }) => frequency));
  const tines = new Map([...frequencies].map((frequency) => [frequency, ringTine(frequency)]));
  voices.forEach((notes, index) => {
    const level = index === 0 ? MELODY_LEVEL : HARMONY_LEVEL;
    for (const { frequency, at } of notes) pluck(samples, tines.get(frequency), at, level);
  });
  return samples;
};
