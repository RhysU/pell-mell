import {
  BufferGeometry, CircleGeometry, CustomBlending, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';

export const SHADOW_HEIGHT = 0.02;
const SWELL_STEPS = 12;

// Blend among opaque shapes in render order, since three draws transparent ones last.
export const blendInOrder = { blending: CustomBlending };

export const oval = (x, y, width, height) =>
  new CircleGeometry(0.5, 20).scale(width, height, 1).translate(x, y, 0);

export const merge = (geometries) => {
  const positions = geometries.flatMap((geometry) => [...geometry.toNonIndexed().getAttribute('position').array]);
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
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

// Swell a plane toward its viewer as half an ellipsoid. Measure its middle from the top left.
export const swell = (width, height, { middle: [x, y], half: [across, along], deep }) => {
  const geometry = new PlaneGeometry(width, height, SWELL_STEPS, SWELL_STEPS);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const reach = Math.hypot(
      (position.getX(i) + width / 2 - x) / across,
      (height / 2 - position.getY(i) - y) / along,
    );
    position.setZ(i, deep * Math.sqrt(Math.max(0, 1 - reach ** 2)));
  }
  return geometry;
};
