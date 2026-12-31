import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const STAMP = 'src/build.js';

const scriptsIn = (folder) =>
  readdirSync(new URL(folder, ROOT), { recursive: true })
    .filter((name) => name.endsWith('.js'))
    .map((name) => `${folder}${name}`);

const servedFiles = () =>
  ['index.html', 'style.css', ...scriptsIn('src/'), ...scriptsIn('vendor/')]
    .filter((path) => path !== STAMP)
    .sort();

export const stampFile = new URL(STAMP, ROOT);

export const buildId = () => {
  const hash = createHash('sha256');
  for (const path of servedFiles()) {
    hash.update(`${path}\0`).update(readFileSync(new URL(path, ROOT))).update('\0');
  }
  return hash.digest('hex').slice(0, 7);
};
