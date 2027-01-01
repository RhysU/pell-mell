import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, RepeatWrapping } from 'three';
import { lerp } from '../logic/geometry.js';
import { FLAT } from './art.js';
import { blendInOrder } from './shapes.js';

const ROW = 1;

// Lay a strip along the path between two edges, which vary with y. Fade in its first units.
// Cut it into columns to bend across the path. Keep its texture on the middle.
export const createRibbon = (map, {
  from, to, left, right, order, period, across = period, fade = 0, columns = 1,
}) => {
  const rows = Math.ceil((to - from) / ROW);
  const positions = [];
  const spots = [];
  const colors = [];
  const faces = [];
  for (let row = 0; row <= rows; row++) {
    const y = from + ((to - from) * row) / rows;
    const middle = (left(y) + right(y)) / 2;
    const alpha = fade ? Math.min(1, (y - from) / fade) : 1;
    for (let column = 0; column <= columns; column++) {
      const share = column / columns;
      const x = lerp(left(y), right(y), share);
      positions.push(x, 0, -y);
      spots.push(across === 'edge' ? share : (x - middle) / across, y / period);
      colors.push(1, 1, 1, alpha);
      if (row === rows || column === columns) continue;
      const near = row * (columns + 1) + column;
      const beyond = near + columns + 1;
      faces.push(near, near + 1, beyond, near + 1, beyond + 1, beyond);
    }
  }
  map.wrapS = map.wrapT = RepeatWrapping;
  const geometry = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(spots, 2))
    .setAttribute('color', new Float32BufferAttribute(colors, 4))
    .setIndex(faces);
  const material = new MeshBasicMaterial({ map, vertexColors: true, ...FLAT, ...blendInOrder });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = order;
  return mesh;
};
