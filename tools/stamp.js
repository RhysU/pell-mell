import { writeFileSync } from 'node:fs';
import { buildId, stampFile } from './build-id.js';

writeFileSync(stampFile, `export const BUILD = '${buildId()}';\n`);
