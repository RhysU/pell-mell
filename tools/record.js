import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { packRun, rerun, unpackRun } from '../src/logic/run.js';

const RUNS = new URL('../test/runs/', import.meta.url);

// Replay each recorded run under the current rules and rewrite its checks.
for (const name of readdirSync(RUNS)) {
  const file = new URL(name, RUNS);
  const { options, inputs } = unpackRun(readFileSync(file, 'utf8'));
  writeFileSync(file, `${packRun(rerun(options, inputs))}\n`);
}
