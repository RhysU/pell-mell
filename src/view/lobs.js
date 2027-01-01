import { Group, Mesh, PlaneGeometry } from 'three';
import { PATCHES, SPLAT_RADIUS } from '../logic/config.js';
import { cutout } from './art.js';
import { createLanding } from './landing.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

const SIZE = 1.1;
const LIFT = 0.5;
const DRYING_TIME = 1;
const KINDS = ['strawberry', 'dollop', 'bowl'];
const PATCH_IMAGES = { slick: 'splat', mire: 'puddle' };

const skinsOf = (names, toMaterial) => Object.fromEntries(names.map((name) => [name, toMaterial(name)]));

export const createLobs = (art) => {
  const geometry = new PlaneGeometry(SIZE, SIZE);
  const shadowGeometry = layFlat(oval(0, 0, 0.8, 0.8));
  const skins = skinsOf(KINDS, (kind) => cutout(art[kind]));
  const lobs = createPool(() => {
    const body = new Mesh(geometry);
    const shadow = createShadow(shadowGeometry);
    const landing = createLanding(2 * SPLAT_RADIUS);
    body.renderOrder = 7;
    return { object: new Group().add(landing.object, shadow, body), body, shadow, landing };
  });
  const patchGeometry = layFlat(new PlaneGeometry(2, 2));
  const patchSkins = skinsOf(Object.keys(PATCHES), (kind) =>
    cutout(art[PATCH_IMAGES[kind]], { depthTest: false, depthWrite: false }));
  const patches = createPool(() => {
    const object = new Mesh(patchGeometry);
    object.renderOrder = 5;
    return { object };
  });

  const poseLob = ({ body, shadow, landing }, thrown, alpha, camera) => {
    const x = lerp(thrown.lastX, thrown.x, alpha);
    const y = lerp(thrown.lastY, thrown.y, alpha);
    body.material = skins[thrown.kind];
    body.position.set(x, LIFT + lerp(thrown.lastHeight, thrown.height, alpha), -y);
    body.quaternion.copy(camera.quaternion);
    shadow.position.set(x, shadow.position.y, -y);
    landing.place(thrown, x, y);
  };

  const posePatch = ({ object }, { kind, x, y, age }) => {
    const { radius, time } = PATCHES[kind];
    object.material = patchSkins[kind];
    object.position.set(x, 0, -y);
    object.scale.setScalar(radius * Math.min(1, (time - age) / DRYING_TIME));
  };

  const place = (world, alpha, camera) => {
    lobs.show(world.lobs, (figure, thrown) => poseLob(figure, thrown, alpha, camera));
    patches.show(world.patches, posePatch);
  };

  return { object: new Group().add(patches.object, lobs.object), place };
};
