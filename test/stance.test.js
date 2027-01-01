import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CIRCLE_TIME, ENDING_TIME, TUCK_TIME } from '../src/logic/config.js';
import { ENTRANCE_TIME, PLAY, bask, enter, sit } from '../src/view/stance.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('he enters outside the fence, and ends where play begins', () => {
  assert.ok(enter(0).y < -3.6);
  const { turn, ...rest } = enter(ENTRANCE_TIME);
  near(Math.cos(turn), 1);
  for (const key of ['near', 'lift', 'y', 'sunk']) near(rest[key], PLAY[key]);
});

test('he passes the fence below ground', () => {
  const times = Array.from({ length: 380 }, (_, i) => i / 100);
  const passing = times.map(enter).filter(({ y }) => Math.abs(y + 3.6) < 0.3);
  assert.ok(passing.length > 0);
  for (const { sunk } of passing) assert.ok(sunk > 1);
});

test('the camera ends before him as he sits', () => {
  near(Math.cos(sit(0).turn), 1);
  near(Math.cos(sit(2).turn), -1);
});

test('the camera circles him twice up close, then draws back', () => {
  near(bask(CIRCLE_TIME).turn, 0);
  near(bask(TUCK_TIME).turn, 4 * Math.PI);
  near(bask(TUCK_TIME).near, 1);
  assert.ok(bask(ENDING_TIME).near < 1 && bask(ENDING_TIME).near > 0);
});
