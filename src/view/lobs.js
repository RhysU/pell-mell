import { Group, Mesh, PlaneGeometry } from 'three';
import { PATCHES, SPLAT_RADIUS } from '../logic/config.js';
import { fallShare } from '../logic/lobs.js';
import { cutout } from './art.js';
import { createLanding } from './landing.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

const SIZE = 1.1;
const LIFT = 0.5;
const DRYING_TIME = 1;
const SQUARE = [1, 1];
const LOOKS = {
  strawberry: { image: 'strawberry', size: SQUARE },
  dollop: { image: 'dollop', size: SQUARE },
  bowl: { image: 'bowl', size: SQUARE },
  empty: { image: 'empty', size: [1.3, 1.1] },
  blanket: { image: 'quilt', size: [1.6, 1.6] },
  snake: { image: 'snake-coil', size: [1.5, 1.3] },
  grasshopper: { image: 'hopper-leap', size: [1.5, 1.5] },
  toad: { image: 'toad-hop', size: [1.5, 1.25] },
  spider: { image: 'spider', size: [2, 2] },
  caterpillar: { image: 'caterpillar-hump', size: [2, 1] },
  lizard: { image: 'lizard', size: [0.9, 1.75] },
};
const PATCH_IMAGES = { slick: 'splat', mire: 'puddle' };

const skinsOf = (names, toMaterial) => Object.fromEntries(names.map((name) => [name, toMaterial(name)]));

export const createLobs = (art) => {
  const geometry = new PlaneGeometry(SIZE, SIZE);
  const shadowGeometry = layFlat(oval(0, 0, 0.8, 0.8));
  const skins = skinsOf(Object.keys(LOOKS), (kind) => cutout(art[LOOKS[kind].image]));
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
    body.scale.set(...LOOKS[thrown.kind].size, 1);
    shadow.position.set(x, shadow.position.y, -y);
    landing.place(thrown, x, y, fallShare(thrown));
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
