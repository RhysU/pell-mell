import { Group, Mesh, PlaneGeometry } from 'three';
import { PATCH_RADIUS, PATCH_TIME, SPLAT_RADIUS } from '../logic/config.js';
import { cutout } from './art.js';
import { createLanding } from './landing.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

const SIZE = 1.1;
const LIFT = 0.5;
const DRYING_TIME = 1;

export const createBerries = (art) => {
  const geometry = new PlaneGeometry(SIZE, SIZE);
  const shadowGeometry = layFlat(oval(0, 0, 0.8, 0.8));
  const material = cutout(art.strawberry);
  const berries = createPool(() => {
    const body = new Mesh(geometry, material);
    const shadow = createShadow(shadowGeometry);
    const landing = createLanding(2 * SPLAT_RADIUS);
    body.renderOrder = 7;
    return { object: new Group().add(landing.object, shadow, body), body, shadow, landing };
  });
  const patchGeometry = layFlat(new PlaneGeometry(2 * PATCH_RADIUS, 2 * PATCH_RADIUS));
  const patchMaterial = cutout(art.splat, { depthTest: false, depthWrite: false });
  const patches = createPool(() => {
    const mesh = new Mesh(patchGeometry, patchMaterial);
    mesh.renderOrder = 5;
    return { object: mesh };
  });

  const poseBerry = ({ body, shadow, landing }, berry, alpha, camera) => {
    const x = lerp(berry.lastX, berry.x, alpha);
    const y = lerp(berry.lastY, berry.y, alpha);
    body.position.set(x, LIFT + lerp(berry.lastHeight, berry.height, alpha), -y);
    body.quaternion.copy(camera.quaternion);
    shadow.position.set(x, shadow.position.y, -y);
    landing.place(berry, x, y);
  };

  const place = (world, alpha, camera) => {
    berries.show(world.berries, (figure, berry) => poseBerry(figure, berry, alpha, camera));
    patches.show(world.patches, ({ object }, { x, y, age }) => {
      object.position.set(x, 0, -y);
      object.scale.setScalar(Math.min(1, (PATCH_TIME - age) / DRYING_TIME));
    });
  };

  return { object: new Group().add(patches.object, berries.object), place };
};
