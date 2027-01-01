import { Group } from 'three';
import { lay, scatterCrossed } from './scatter.js';

const CLUMP = { width: 1.7, height: 1.7 };

const sizeOf = ({ x }) => 0.8 + 0.6 * Math.abs(x % 1);

export const createGrass = (art, { stretches }) => {
  const capacity = stretches.reduce((sum, { clumps }) => sum + (clumps ? clumps.path + clumps.sides : 0), 0);
  const meshes = scatterCrossed(art.clump, CLUMP, [], capacity);
  let shown;

  // Lay the clumps afresh only once some are cut or regrown.
  const place = (clumps) => {
    if (clumps === shown) return;
    shown = clumps;
    const places = clumps.map((clump) => ({ ...clump, size: sizeOf(clump) }));
    for (const mesh of meshes) lay(mesh, places);
  };

  return { object: new Group().add(...meshes), place };
};
