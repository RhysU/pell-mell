import { Group, Mesh, PlaneGeometry } from 'three';
import { cutout } from './art.js';
import { createShadow, layFlat, oval } from './shapes.js';

const TILT = 0.9;
const LIFT = 0.65;
const SIZE = { width: 1.1, height: 1.66 };
const STRIDE = 0.7;
const BLINKS_PER_SECOND = 8;

export const createPuppy = (art) => {
  const standing = cutout(art['puppy-stand']);
  const steps = [cutout(art['puppy-left']), cutout(art['puppy-right'])];
  const body = new Mesh(new PlaneGeometry(SIZE.width, SIZE.height), standing);
  const group = new Group().add(createShadow(layFlat(oval(0, 0, 1, 0.9, 0).geometry)), body);
  let walked = 0;
  body.rotation.x = TILT - Math.PI / 2;
  body.position.y = LIFT;
  body.renderOrder = 7;

  const place = ({ x, y, facing }, { grace, speed }) => {
    walked += Math.hypot(x - group.position.x, y + group.position.z);
    body.material = speed > 0 ? steps[Math.floor(walked / STRIDE) % 2] : standing;
    body.visible = (grace * BLINKS_PER_SECOND) % 1 < 0.5;
    group.position.set(x, 0, -y);
    group.rotation.y = -facing;
  };
  return { object: group, place };
};
