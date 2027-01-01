import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRACE_TIME, HURT_TIME } from '../src/logic/config.js';
import { LEVELS } from '../src/logic/levels.js';
import { hurtPuppy } from '../src/logic/puppy.js';
import { createSnake } from '../src/logic/snake.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { BERCEUSE } from '../src/sound/berceuse.js';
import { cuesOf } from '../src/sound/cues.js';
import { renderPiece } from '../src/sound/piano.js';
import { PRELUDES } from '../src/sound/preludes.js';
import { readBars, readScore } from '../src/sound/score.js';
import { addShot, assertClose, hold, hushPuppy, IDLE, quietWorld } from './helpers.js';

const PIECES = { ...PRELUDES, Berceuse: BERCEUSE };

const cuesOver = (world, seconds) => {
  const cues = [];
  hold(world, IDLE, seconds, () => cues.push(...cuesOf(world)));
  return cues;
};

test('every level has a prelude', () => {
  for (const { prelude } of Object.values(LEVELS)) assert.ok(prelude in PRELUDES);
});

test('every bar of every piece is full, and the voices end together', () => {
  for (const [name, { beats, voices }] of Object.entries(PIECES)) {
    const all = voices.map(readBars);
    for (const bars of all) {
      assert.equal(bars.length, all[0].length, name);
      bars.forEach((bar, index) => {
        const length = bar.reduce((sum, chord) => sum + chord.length, 0);
        assert.ok(Math.abs(length - beats) < 1e-9, `${name}, bar ${index} has ${length} beats`);
      });
    }
  }
});

test('a score reads as pitches in time', () => {
  const { length, voices: [notes] } = readScore({ tempo: 120, beats: 4, voices: ['A4 - A5+A3:.5*2 -'] });
  assert.equal(length, 2);
  assert.deepEqual(notes.map(({ at }) => at), [0, 1, 1, 1.25, 1.25]);
  assert.deepEqual(notes.map(({ length }) => length), [0.5, 0.25, 0.25, 0.25, 0.25]);
  notes.forEach(({ frequency }, index) => assertClose(frequency, [440, 880, 220, 880, 220][index]));
});

test('the piano plays each piece without clipping, and falls silent by its end', () => {
  for (const piece of Object.values(PIECES)) {
    const samples = renderPiece(piece);
    const peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
    assert.ok(peak > 0.1 && peak < 0.35, `The peak is ${peak}`);
    assert.ok(Math.abs(samples.at(-1)) < 0.001);
  }
});

test('a hit on the puppy thuds once', () => {
  const world = quietWorld();
  addShot(world, world.puppy);
  assert.deepEqual(cuesOver(world, 1), ['thud']);
});

test('the hit that fells him thuds once, through the lull', () => {
  const world = quietWorld();
  world.puppy.health = 1;
  hold(world, IDLE, 0.1);
  hurtPuppy(world, 'test');
  assert.deepEqual(cuesOf(world), ['thud']);
  world.puppy.grace = 0;
  world.puppy.health = 1;
  addShot(world, world.puppy);
  assert.deepEqual(cuesOver(world, 2), ['thud']);
});

test('a hit as the boss falls thuds once', () => {
  const world = createWorld({ seed: 1, boss: true });
  world.foes[0].health = 1;
  world.barks.push({ x: world.foes[0].x, y: world.foes[0].y, vx: 0, vy: 0 });
  addShot(world, world.puppy);
  const cues = cuesOver(world, 1);
  assert.ok(world.won);
  assert.equal(cues.filter((cue) => cue === 'thud').length, 1);
});

test('a foe ticks when hit and pops when felled', () => {
  const world = quietWorld();
  hushPuppy(world);
  const snake = createSnake(world, { x: 0, y: 20 });
  world.foes.push(snake);
  stepWorld(world, IDLE);
  assert.deepEqual(cuesOf(world), []);
  snake.hurt = HURT_TIME;
  assert.deepEqual(cuesOf(world), ['tick']);
  snake.health = 0;
  assert.deepEqual(cuesOver(world, 1), ['pop']);
});

test('a charge whooshes once, as it starts', () => {
  const world = createWorld({ seed: 1, boss: true, level: 2 });
  hushPuppy(world);
  const [sibling] = world.foes;
  Object.assign(sibling, { phase: 'brace', clock: 0 });
  assert.deepEqual(cuesOver(world, BRACE_TIME / 2), []);
  assert.deepEqual(cuesOver(world, BRACE_TIME), ['dash']);
  assert.equal(sibling.phase, 'charge');
});
