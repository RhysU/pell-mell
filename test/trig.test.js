import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { atan2, cos, hypot, sin } from '../src/logic/trig.js';

const LOGIC = new URL('../src/logic/', import.meta.url);
const INEXACT = /Math\.(sin|cos|tan|asin|acos|atan2?|hypot|pow|exp|log)\b|\*\*/;
// The trail draws prints and never touches the world.
const FREE = ['trail.js'];

test('trigonometry matches Math', () => {
  for (let angle = -20; angle <= 20; angle += 0.01) {
    assert.ok(Math.abs(sin(angle) - Math.sin(angle)) < 1e-13);
    assert.ok(Math.abs(cos(angle) - Math.cos(angle)) < 1e-13);
    const [x, y] = [Math.cos(angle) * 3, Math.sin(angle) * 3];
    assert.ok(Math.abs(atan2(y, x) - Math.atan2(y, x)) < 1e-13);
    assert.ok(Math.abs(hypot(x, y) - 3) < 1e-13);
  }
  assert.equal(atan2(0, 0), 0);
});

test('the logic uses no function that engines round differently', () => {
  const inexact = readdirSync(LOGIC)
    .filter((name) => !FREE.includes(name))
    .filter((name) => readFileSync(new URL(name, LOGIC), 'utf8').replace(/^\/\/.*$/gm, '').match(INEXACT));
  assert.deepEqual(inexact, []);
});
