import { readFileSync, writeFileSync } from 'node:fs';
import { pageFile, stampPage } from './page.js';

writeFileSync(pageFile, stampPage(readFileSync(pageFile, 'utf8')));
