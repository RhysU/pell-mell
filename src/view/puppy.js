import { Group, Mesh, PlaneGeometry } from 'three';
import { cutout } from './art.js';
import { createGait } from './gait.js';
import { createShadow, layFlat, oval } from './shapes.js';
import { createTumble } from './tumble.js';

const TILT = 0.9;
const LIFT = 0.65;
const SIZE = { width: 1.1, height: 1.66 };
const FALLEN = 1.4;
const CREAM = { size: 1.3, height: 1.4, ahead: 0.1 };
const MIRE = { width: 1.9, height: 1, lift: 0.4, behind: 0.75 };
const BLINKS_PER_SECOND = 8;

export const createPuppy = (art) => {
  const gait = createGait(art);
  const draped = new Mesh(new PlaneGeometry(SIZE.width, SIZE.height), cutout(art.draped));
  const body = new Group().add(gait.object, draped);
  const shadow = createShadow(layFlat(oval(0, 0, 1, 0.9)));
  const group = new Group().add(shadow, body);
  const cream = new Mesh(new PlaneGeometry(CREAM.size, CREAM.size), cutout(art.cream));
  body.rotation.x = TILT - Math.PI / 2;
  body.position.y = LIFT;
  draped.renderOrder = 7;
  cream.rotation.x = TILT - Math.PI / 2;
  cream.position.set(0, CREAM.height, -CREAM.ahead);
  cream.renderOrder = 8;
  const mire = new Mesh(new PlaneGeometry(MIRE.width, MIRE.height), cutout(art.mire));
  mire.rotation.x = TILT - Math.PI / 2;
  mire.position.set(0, MIRE.lift, MIRE.behind);
  mire.renderOrder = 8;
  const tumble = createTumble(art, { tilt: body.rotation.x, lift: LIFT });
  group.add(cream, mire, tumble.object);

  const place = ({ x, y, facing }, puppy, mired) => {
    const { grace, speed, health, blanketed, shoved, cream: creamed } = puppy;
    gait.place(Math.hypot(x - group.position.x, y + group.position.z), speed > 0);
    gait.object.visible = !blanketed;
    draped.visible = blanketed;
    body.visible = (grace * BLINKS_PER_SECOND) % 1 < 0.5;
    if (shoved > 0) body.visible = false;
    body.rotation.z = health > 0 ? 0 : FALLEN;
    cream.visible = creamed > 0;
    mire.visible = Boolean(mired) && shoved === 0;
    shadow.scale.setScalar(1 / (1 + tumble.place(puppy) * 0.4));
    group.position.set(x, 0, -y);
    group.rotation.y = -facing;
  };
  return { object: group, place };
};
