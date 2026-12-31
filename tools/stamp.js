import { writeFileSync } from 'node:fs';
import { pageFile, stampedPage } from './page.js';

writeFileSync(pageFile, stampedPage());
