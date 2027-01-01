import { Group, Mesh, PlaneGeometry } from 'three';
import { createSkin, wear } from './art.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

const SIZE = { width: 1.35, height: 2.62, behind: 0.2 };
const HEIGHT = 0.1;
const ARCH = { height: 0.24, halfWidth: 0.45, steps: 12 };
const STEPS_PER_SECOND = 12;

// Raise his back along the spine, and leave his feet low.
const arch = (geometry) => {
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const across = Math.min(1, Math.abs(position.getX(i)) / ARCH.halfWidth);
    position.setZ(i, ARCH.height * (1 - across * across));
  }
  return geometry;
};

// Show lizards from above, mirrored at each step as they run.
export const createLizards = (art) => {
  const plane = new PlaneGeometry(SIZE.width, SIZE.height, ARCH.steps, 1);
  const geometry = layFlat(arch(plane)).translate(0, 0, SIZE.behind);
  const shadowGeometry = layFlat(oval(0, 0, 0.8, 1.8));
  const skin = createSkin(art.lizard);
  const pool = createPool(() => {
    const body = new Mesh(geometry);
    body.position.y = HEIGHT;
    body.renderOrder = 7;
    return { object: new Group().add(createShadow(shadowGeometry), body), body };
  });

  const pose = ({ object, body }, foe, alpha) => {
    const step = foe.phase === 'dart' ? Math.floor(foe.age * STEPS_PER_SECOND) % 2 : 0;
    object.position.set(lerp(foe.lastX, foe.x, alpha), 0, -lerp(foe.lastY, foe.y, alpha));
    object.rotation.y = -foe.facing;
    body.scale.x = step ? -1 : 1;
    wear(body, skin, foe);
  };

  return { ...pool, pose };
};
