import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, RepeatWrapping } from 'three';
import { blendInOrder } from './shapes.js';

const ROW = 1;

// Lay a strip along the path between two edges, which vary with y. Fade in its first units.
export const createRibbon = (map, { from, to, left, right, order, period, across = period, fade = 0 }) => {
  const rows = Math.ceil((to - from) / ROW);
  const positions = [];
  const spots = [];
  const colors = [];
  const faces = [];
  for (let row = 0; row <= rows; row++) {
    const y = from + ((to - from) * row) / rows;
    const alpha = fade ? Math.min(1, (y - from) / fade) : 1;
    const edges = [left(y), right(y)];
    edges.forEach((x, side) => {
      positions.push(x, 0, -y);
      spots.push(across === 'edge' ? side : x / across, y / period);
      colors.push(1, 1, 1, alpha);
    });
    const corner = 2 * row;
    if (row < rows) faces.push(corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2);
  }
  map.wrapS = map.wrapT = RepeatWrapping;
  const geometry = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(spots, 2))
    .setAttribute('color', new Float32BufferAttribute(colors, 4))
    .setIndex(faces);
  const material = new MeshBasicMaterial({
    map, vertexColors: true, depthTest: false, depthWrite: false, ...blendInOrder,
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = order;
  return mesh;
};
