import { DoubleSide, InstancedMesh, Object3D, PlaneGeometry } from 'three';
import { cutout } from './art.js';

const spot = new Object3D();

// Stand one copy at each place, and hide the rest.
export const lay = (mesh, places) => {
  places.forEach(({ x, y, height = 0, size = 1 }, i) => {
    spot.position.set(x, height, -y);
    spot.scale.setScalar(size);
    spot.updateMatrix();
    mesh.setMatrixAt(i, spot.matrix);
  });
  mesh.count = places.length;
  mesh.instanceMatrix.needsUpdate = true;
};

export const scatter = (geometry, material, places, capacity = places.length) => {
  const mesh = new InstancedMesh(geometry, material, capacity);
  lay(mesh, places);
  return mesh;
};

// Cross two planes, so a plant shows from any side.
export const scatterCrossed = (texture, { width, height, hides = true }, places, capacity) => [-1, 1].map((side) => {
  const geometry = new PlaneGeometry(width, height).translate(0, height / 2, 0).rotateY((side * Math.PI) / 4);
  const mesh = scatter(geometry, cutout(texture, { side: DoubleSide, depthWrite: hides }), places, capacity);
  mesh.renderOrder = 6;
  return mesh;
});
