import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const MAP = /(<script type="importmap">)[^<]*/;
const ID = /(<span id="build">)\w*/;
const VERSION = /(\.(?:css|js))\?v=\w*/g;

const read = (path) => readFileSync(new URL(path, ROOT));

const scriptsIn = (folder) =>
  readdirSync(new URL(folder, ROOT), { recursive: true })
    .filter((name) => name.endsWith('.js'))
    .map((name) => `./${folder}${name}`)
    .sort();

const scripts = () => [...scriptsIn('src/'), ...scriptsIn('vendor/')];

const images = () => readdirSync(new URL('art/', ROOT)).map((name) => `art/${name}`).sort();

const blank = (html) => html.replace(MAP, '$1').replace(ID, '$1').replace(VERSION, '$1?v=');

const hashOf = (texts) => {
  const hash = createHash('sha256');
  for (const text of texts) hash.update(text).update('\0');
  return hash.digest('hex').slice(0, 7);
};

// Map each script to a versioned address, so a new build misses the cache.
const importMap = (id) => {
  const versioned = scripts().map((path) => [path, `${path}?v=${id}`]);
  const imports = { three: `./vendor/three/three.module.min.js?v=${id}`, ...Object.fromEntries(versioned) };
  return `\n${JSON.stringify({ imports }, null, 2)}\n  `;
};

export const pageFile = new URL('index.html', ROOT);

export const stampPage = (html) => {
  const page = blank(html);
  const id = hashOf([page, ...['style.css', ...images(), ...scripts()].flatMap((path) => [path, read(path)])]);
  return page
    .replace(MAP, (_, tag) => tag + importMap(id))
    .replace(ID, (_, tag) => tag + id)
    .replace(VERSION, `$1?v=${id}`);
};
