import {
  BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial,
} from 'three';

const LAYER_GAP = 0.01;
const SHADOW_HEIGHT = 0.02;

export const oval = (x, y, width, height, color) => ({
  geometry: new CircleGeometry(0.5, 20).scale(width, height, 1).translate(x, y, 0),
  color,
});

// Stack flat parts, last on top, into one geometry with vertex colors.
export const stack = (parts) => {
  const positions = [];
  const colors = [];
  parts.forEach(({ geometry, color }, layer) => {
    const flat = geometry.toNonIndexed().translate(0, 0, layer * LAYER_GAP).getAttribute('position');
    const { r, g, b } = new Color(color);
    positions.push(...flat.array);
    for (let i = 0; i < flat.count; i++) colors.push(r, g, b);
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
};

// Lay a shape drawn in x and y on the ground, with y along the heading.
export const layFlat = (geometry) => geometry.rotateX(-Math.PI / 2);

export const shadowMaterial = new MeshBasicMaterial({
  color: 0x1c2a10, transparent: true, opacity: 0.35, depthWrite: false,
});

export const createShadow = (geometry, material = shadowMaterial) => {
  const mesh = new Mesh(geometry, material);
  mesh.position.y = SHADOW_HEIGHT;
  return mesh;
};

export const lerp = (a, b, t) => a + (b - a) * t;
