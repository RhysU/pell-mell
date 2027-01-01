import { readScore } from './score.js';

export const SAMPLE_RATE = 22050;
const STRING_TIME = 3;
const ATTACK = 0.008;
// Let each note linger past its length, as under a half-held pedal.
const RELEASE = 0.35;
const MELODY_LEVEL = 0.055;
const HARMONY_LEVEL = 0.024;
// Soften the overtones, as worn felt does.
const OVERTONES = [1, 0.55, 0.3, 0.16, 0.1, 0.05, 0.03];
const STIFFNESS = 0.0004;
const FADE = 0.9;
const OVERTONE_FADE = 0.7;
const HIGHEST = 6000;
// Tune the two strings of each key apart, and each key a little off.
const STRING_CENTS = [-3.5, 3.5];
const KEY_CENTS = 5;
const HAMMER = { frequency: 95, share: 0.25, fade: 45 };

const bend = (frequency, cents) => frequency * 2 ** (cents / 1200);

// Stiff strings stretch their overtones sharp.
const overtonesOf = (frequency) => OVERTONES.map((share, index) => {
  const multiple = index + 1;
  return {
    frequency: frequency * multiple * Math.sqrt(1 + STIFFNESS * multiple ** 2),
    share: share / STRING_CENTS.length,
    fade: (FADE + OVERTONE_FADE * index) * Math.sqrt(frequency / 262),
  };
}).filter((overtone) => overtone.frequency < HIGHEST);

// Turn a fading phasor, far cheaper than a sine for each sample.
const addSwing = (samples, { frequency, share, fade }) => {
  const shrink = Math.exp(-fade / SAMPLE_RATE);
  const turn = (2 * Math.PI * frequency) / SAMPLE_RATE;
  const across = shrink * Math.cos(turn);
  const up = shrink * Math.sin(turn);
  let x = share;
  let y = 0;
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] += y;
    [x, y] = [x * across - y * up, x * up + y * across];
  }
};

const strikeKey = (frequency) => {
  const samples = new Float32Array(STRING_TIME * SAMPLE_RATE);
  const key = bend(frequency, KEY_CENTS * Math.sin(frequency));
  const strings = STRING_CENTS.flatMap((cents) => overtonesOf(bend(key, cents)));
  for (const swing of [...strings, HAMMER]) addSwing(samples, swing);
  return samples;
};

// Mix in a note, and damp it by the end of the piece.
const press = (samples, key, { at, length }, level) => {
  const start = Math.round(at * SAMPLE_RATE);
  const held = Math.round((length + RELEASE) * SAMPLE_RATE);
  const count = Math.min(held, key.length, samples.length - start);
  for (let index = 0; index < count; index += 1) {
    const attack = Math.min(1, index / (ATTACK * SAMPLE_RATE));
    const release = Math.min(1, (count - index) / (RELEASE * SAMPLE_RATE));
    samples[start + index] += level * attack * release * key[index];
  }
};

// Render a prelude once, and each key once, so playing it costs the game nothing.
export const renderPrelude = (prelude) => {
  const { length, voices } = readScore(prelude);
  const samples = new Float32Array(Math.ceil(length * SAMPLE_RATE));
  const frequencies = new Set(voices.flat().map(({ frequency }) => frequency));
  const keys = new Map([...frequencies].map((frequency) => [frequency, strikeKey(frequency)]));
  voices.forEach((notes, index) => {
    const level = index === 0 ? MELODY_LEVEL : HARMONY_LEVEL;
    for (const note of notes) press(samples, keys.get(note.frequency), note, level);
  });
  return samples;
};
