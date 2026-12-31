import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pageFile, stampedPage } from '../tools/page.js';

test('the committed page carries no stamp', () => {
  assert.doesNotMatch(readFileSync(pageFile, 'utf8'), /\?v=/, 'Run git checkout index.html');
});

test('stamping the same files gives the same page', () => {
  assert.equal(stampedPage(), stampedPage());
  assert.match(stampedPage(), /<span id="build">[0-9a-f]{7}</);
});
