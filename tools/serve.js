import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { stampedPage } from './page.js';

const PORT = 8123;
const BASE = '/pell-mell/';
const ROOT = new URL('../', import.meta.url);
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// Serve under the GitHub Pages path, so a link from the root breaks here too.
const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const missing = () => response.writeHead(404).end();
  if (pathname === BASE) return response.setHeader('Content-Type', 'text/html').end(stampedPage());
  if (!pathname.startsWith(BASE)) return missing();
  createReadStream(new URL(`./${pathname.slice(BASE.length)}`, ROOT))
    .on('error', missing)
    .once('open', () => response.setHeader('Content-Type', TYPES[extname(pathname)] ?? 'text/plain'))
    .pipe(response);
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}`));
