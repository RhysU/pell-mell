import { Group, Mesh, Plane, PlaneGeometry, Vector3 } from 'three';
import { cutout } from './art.js';
import { createShadow, layFlat, oval } from './shapes.js';
import { createTumble } from './tumble.js';

const TILT = 0.9;
const LIFT = 0.65;
const SIZE = { width: 1.1, height: 1.66 };
const STRIDE = 0.7;
const FALLEN = 1.4;
const CREAM = { size: 1.3, height: 1.4, ahead: 0.1 };
const MIRE = { width: 1.9, height: 1, lift: 0.4, behind: 0.75 };
const BLINKS_PER_SECOND = 8;
const FACES = { front: [1.1, 1.37], sit: [1.32, 1.39] };
const FACE_LIFT = 0.56;
const WADDLE = { rate: 5, lean: 0.07 };
// Hide whatever sinks into the hole.
const CLIPPED = { clippingPlanes: [new Plane(new Vector3(0, 1, 0))] };

const createFace = (texture, size) => {
  const mesh = new Mesh(new PlaneGeometry(...size), cutout(texture, CLIPPED));
  mesh.rotation.x = TILT - Math.PI / 2;
  mesh.renderOrder = 7;
  return mesh;
};

export const createPuppy = (art) => {
  const standing = cutout(art['puppy-stand'], CLIPPED);
  const draped = cutout(art.draped);
  const steps = [cutout(art['puppy-left'], CLIPPED), cutout(art['puppy-right'], CLIPPED)];
  const body = new Mesh(new PlaneGeometry(SIZE.width, SIZE.height), standing);
  const shadow = createShadow(layFlat(oval(0, 0, 1, 0.9)));
  const group = new Group().add(shadow);
  const cream = new Mesh(new PlaneGeometry(CREAM.size, CREAM.size), cutout(art.cream));
  let walked = 0;
  body.rotation.x = TILT - Math.PI / 2;
  body.position.y = LIFT;
  body.renderOrder = 7;
  cream.rotation.x = TILT - Math.PI / 2;
  cream.position.set(0, CREAM.height, -CREAM.ahead);
  cream.renderOrder = 8;
  const mire = new Mesh(new PlaneGeometry(MIRE.width, MIRE.height), cutout(art.mire));
  mire.rotation.x = TILT - Math.PI / 2;
  mire.position.set(0, MIRE.lift, MIRE.behind);
  mire.renderOrder = 8;
  const tumble = createTumble(art, { tilt: body.rotation.x, lift: LIFT });
  const faces = Object.fromEntries(Object.entries(FACES)
    .map(([name, size]) => [name, createFace(art[`puppy-${name}`], size)]));
  const front = new Group().add(...Object.values(faces));
  front.rotation.y = Math.PI;
  const back = new Group().add(body, cream, mire, tumble.object);
  group.add(back, front);

  // Show his face once the camera passes his side.
  const turnTo = ({ turn, sunk, face }) => {
    front.visible = Math.cos(turn) < 0;
    back.visible = !front.visible;
    front.position.y = FACE_LIFT - sunk;
    back.position.y = -sunk;
    shadow.visible = sunk === 0;
    for (const [name, mesh] of Object.entries(faces)) mesh.visible = name === face;
    faces.front.rotation.z = Math.sin(walked * WADDLE.rate) * WADDLE.lean;
  };

  const place = ({ x, y, facing }, puppy, mired, stance) => {
    const { grace, speed, health, blanketed, shoved, cream: creamed } = puppy;
    walked += Math.hypot(x - group.position.x, y + group.position.z);
    body.material = speed > 0 || stance.isWalking ? steps[Math.floor(walked / STRIDE) % 2] : standing;
    if (blanketed) body.material = draped;
    body.visible = (grace * BLINKS_PER_SECOND) % 1 < 0.5;
    if (shoved > 0) body.visible = false;
    body.rotation.z = health > 0 ? 0 : FALLEN;
    cream.visible = creamed > 0;
    mire.visible = Boolean(mired) && shoved === 0;
    shadow.scale.setScalar(1 / (1 + tumble.place(puppy) * 0.4));
    turnTo(stance);
    group.position.set(x, 0, -y);
    group.rotation.y = -facing;
  };
  return { object: group, place };
};
