import { DoubleSide, Group, Mesh, PlaneGeometry } from 'three';
import { createSkin, tile, wear } from './art.js';
import { createPool } from './pool.js';
import { createShadow, layFlat } from './shapes.js';

const HEIGHT = 0.8;
const ASPECT = 4;
const LEAN = Math.PI / 2 - 0.9;

// Repeat the silk along each strand, rather than stretch it.
const reach = ({ geometry }, width) => {
  if (geometry.width === width) return;
  geometry.width = width;
  const repeats = width / (HEIGHT * ASPECT);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setX(i, (i % 2 ? 1 : -1) * width / 2);
    uv.setX(i, (i % 2) * repeats);
  }
  position.needsUpdate = uv.needsUpdate = true;
};

export const createWebs = (art) => {
  const skin = createSkin(tile(art.strand, 1, 1), { side: DoubleSide });
  const shadowGeometry = layFlat(new PlaneGeometry(1, 0.2));
  const pool = createPool(() => {
    const silk = new Mesh(new PlaneGeometry(1, HEIGHT));
    const shadow = createShadow(shadowGeometry);
    silk.position.y = HEIGHT / 2;
    silk.renderOrder = 7;
    silk.frustumCulled = false;
    return { object: new Group().add(shadow, silk), silk, shadow };
  });

  // Flash each strand with its spider, whose end is its own.
  const place = (spiders, cameraFacing) => pool.show(spiders, ({ object, silk, shadow }, spider) => {
    const { left, right } = spider.web;
    const width = Math.hypot(right.x - left.x, right.y - left.y);
    object.position.set((left.x + right.x) / 2, 0, -(left.y + right.y) / 2);
    object.rotation.y = Math.atan2(right.y - left.y, right.x - left.x);
    // Lean away from the camera, whichever way he faces.
    silk.rotation.x = Math.cos(cameraFacing) < 0 ? LEAN : -LEAN;
    shadow.scale.x = width;
    reach(silk, width);
    wear(silk, skin, spider);
  });

  return { object: pool.object, place };
};
