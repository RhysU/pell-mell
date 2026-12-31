import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const PORT = 8123;
const BASE = '/pell-mell/';
const ROOT = new URL('../', import.meta.url);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };

// Serve under the GitHub Pages path, so a link from the root breaks here too.
const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const path = pathname === BASE ? `${BASE}index.html` : pathname;
  const missing = () => response.writeHead(404).end();
  if (!path.startsWith(BASE)) return missing();
  createReadStream(new URL(`./${path.slice(BASE.length)}`, ROOT))
    .on('error', missing)
    .once('open', () => response.setHeader('Content-Type', TYPES[extname(path)] ?? 'text/plain'))
    .pipe(response);
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}`));
