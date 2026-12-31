import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pageFile, stampPage } from '../tools/page.js';

test('the page is stamped for the served files', () => {
  const html = readFileSync(pageFile, 'utf8');
  assert.equal(stampPage(html), html, 'Run npm run stamp');
});
