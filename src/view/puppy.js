import { Group, Mesh, Plane, PlaneGeometry, Vector3 } from 'three';
import { TICK, TURN_SPEED } from '../logic/config.js';
import { turnBetween } from '../logic/geometry.js';
import { cutout } from './art.js';
import { createGait } from './gait.js';
import { createShadow, layFlat, oval, swell } from './shapes.js';
import { createTumble } from './tumble.js';

const TILT = 0.9;
const LIFT = 0.65;
const SIZE = { width: 1.1, height: 1.66 };
const FALLEN = 1.4;
const CREAM = { size: 1.3, height: 1.4, ahead: 0.1 };
const MIRE = { width: 1.9, height: 1, lift: 0.4, behind: 0.75 };
const BLINKS_PER_SECOND = 8;
const FACES = { front: [1.1, 1.37], sit: [1.32, 1.39] };
const FACE_LIFT = 0.56;
const FACE_DEPTH = 0.3;
const DEEP = 9;
const WADDLE = { rate: 5, lean: 0.07 };

const createFace = (texture, [width, height]) => {
  const half = [width / 2, height / 2];
  const mesh = new Mesh(swell(width, height, { middle: half, half, deep: FACE_DEPTH }), cutout(texture));
  mesh.rotation.x = TILT - Math.PI / 2;
  mesh.renderOrder = 7;
  return mesh;
};

export const createPuppy = (art) => {
  const gait = createGait(art);
  const draped = new Mesh(new PlaneGeometry(SIZE.width, SIZE.height), cutout(art.draped));
  const body = new Group().add(gait.object, draped);
  const shadow = createShadow(layFlat(oval(0, 0, 1, 0.9)));
  const group = new Group().add(shadow);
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
  const faces = Object.fromEntries(Object.entries(FACES)
    .map(([name, size]) => [name, createFace(art[`puppy-${name}`], size)]));
  const front = new Group().add(...Object.values(faces));
  front.rotation.y = Math.PI;
  const back = new Group().add(body, cream, mire, tumble.object);
  group.add(back, front);

  // Hide whatever sinks into the hole.
  const ground = new Plane(new Vector3(0, 1, 0));
  for (const side of [back, front]) {
    side.traverse(({ material }) => { if (material) material.clippingPlanes = [ground]; });
  }
  let walked = 0;

  // Show his face once the camera passes his side.
  const turnTo = ({ turn, sunk, face, swivel = 0 }) => {
    front.visible = Math.cos(turn) < 0;
    back.visible = !front.visible;
    front.position.y = FACE_LIFT - sunk;
    back.position.y = -sunk;
    // Turn his flat drawings part way to the camera as it circles.
    back.rotation.y = -turnBetween(0, turn) * swivel;
    front.rotation.y = Math.PI - turnBetween(Math.PI, turn) * swivel;
    shadow.visible = sunk === 0;
    ground.constant = sunk > 0 ? 0 : DEEP;
    for (const [name, mesh] of Object.entries(faces)) mesh.visible = name === face;
    faces.front.rotation.z = Math.sin(walked * WADDLE.rate) * WADDLE.lean;
  };

  const place = ({ x, y, facing }, puppy, mired, stance) => {
    const { grace, speed, health, blanketed, shoved, lastFacing, cream: creamed } = puppy;
    const stride = Math.hypot(x - group.position.x, y + group.position.z);
    const steer = turnBetween(lastFacing, puppy.facing) / (TURN_SPEED * TICK);
    walked += stride;
    gait.place(stride, speed > 0 || stance.isWalking, steer);
    gait.object.visible = !blanketed;
    draped.visible = blanketed;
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
