import { InstancedMesh, Object3D } from 'three';
import { halfWidthAt } from '../logic/path.js';
import { pawPrintsNear } from '../logic/trail.js';
import { groundMaterial } from './ground.js';
import { blendInOrder, layFlat, merge, oval } from './shapes.js';

const RANGE = 64;
const REFRESH = 8;
const CAPACITY = 1024;
const COLOR = 0x5a7a48;
const OPACITY = 0.45;
const TRAIL_HALF_WIDTH = 6;

const createPaw = () => layFlat(merge([
  oval(0, -0.09, 0.315, 0.255),
  oval(-0.165, 0.09, 0.105, 0.18),
  oval(0, 0.18, 0.112, 0.21),
  oval(0.165, 0.09, 0.105, 0.18),
]));

export const createPrints = (level) => {
  const material = groundMaterial(COLOR);
  const mesh = new InstancedMesh(createPaw(), material, CAPACITY);
  const spot = new Object3D();
  const state = { center: NaN, near: [] };
  Object.assign(material, { opacity: OPACITY, ...blendInOrder });
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;

  // Close ranks where the path narrows.
  const squeeze = (print) => ({ ...print, x: (print.x * halfWidthAt(level, print.y)) / TRAIL_HALF_WIDTH });

  const lay = (print, i) => {
    spot.position.set(print.x, 0, -print.y);
    // The four have gone in to Mother ahead of him.
    spot.rotation.y = (level.phases ? Math.PI : 0) - print.facing;
    spot.updateMatrix();
    mesh.setMatrixAt(i, spot.matrix);
  };

  // Rebuild only after crossing into another refresh band.
  const follow = (y) => {
    const center = Math.round(y / REFRESH) * REFRESH;
    if (center === state.center) return;
    state.center = center;
    state.near = pawPrintsNear(center, RANGE).map(squeeze);
    state.near.forEach(lay);
    mesh.count = state.near.length;
    mesh.instanceMatrix.needsUpdate = true;
  };

  return { object: mesh, follow, near: () => state.near };
};
