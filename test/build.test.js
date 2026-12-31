import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILD } from '../src/build.js';
import { buildId } from '../tools/build-id.js';

test('build ID matches the served files', () => {
  assert.equal(BUILD, buildId(), 'Run npm run stamp');
});
