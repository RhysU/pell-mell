import { InstancedMesh, Object3D } from 'three';
import { pawPrintsNear } from '../logic/trail.js';
import { groundMaterial } from './ground.js';
import { layFlat, oval, stack } from './shapes.js';

const RANGE = 64;
const REFRESH = 8;
const CAPACITY = 1024;
const COLOR = 0x75602f;

const createPaw = () => layFlat(stack([
  oval(0, -0.12, 0.42, 0.34, COLOR),
  oval(-0.22, 0.12, 0.14, 0.24, COLOR),
  oval(0, 0.24, 0.15, 0.28, COLOR),
  oval(0.22, 0.12, 0.14, 0.24, COLOR),
]));

export const createPrints = () => {
  const mesh = new InstancedMesh(createPaw(), groundMaterial(COLOR), CAPACITY);
  const spot = new Object3D();
  const state = { center: NaN, near: [] };
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;

  const lay = (print, i) => {
    spot.position.set(print.x, 0, -print.y);
    spot.rotation.y = -print.facing;
    spot.updateMatrix();
    mesh.setMatrixAt(i, spot.matrix);
  };

  // Rebuild only after crossing into another refresh band.
  const follow = (y) => {
    const center = Math.round(y / REFRESH) * REFRESH;
    if (center === state.center) return;
    state.center = center;
    state.near = pawPrintsNear(center, RANGE);
    state.near.forEach(lay);
    mesh.count = state.near.length;
    mesh.instanceMatrix.needsUpdate = true;
  };

  return { object: mesh, follow, near: () => state.near };
};
