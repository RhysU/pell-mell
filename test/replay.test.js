import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { rerun, unpackRun } from '../src/logic/run.js';

const RUNS = new URL('./runs/', import.meta.url);

for (const name of readdirSync(RUNS)) {
  test(`${name} replays to the same checks`, () => {
    const { options, inputs, checks } = unpackRun(readFileSync(new URL(name, RUNS), 'utf8'));
    assert.ok(checks.length > 0);
    assert.deepEqual(rerun(options, inputs).checks, checks, 'After a rule change, run tools/record.js');
  });
}
