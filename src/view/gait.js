import { DoubleSide, Group, Mesh } from 'three';
import { cutout } from './art.js';
import { swell } from './shapes.js';

// Measure in strokes of the drawing, from its middle.
const STROKE = 1.1 / 150;
const CYCLE = 1.9;
const EASE = 0.2;
const RISE = 10;
const BOB = 3;
const STEP = { reach: 8, lift: 5, hip: 2.5 };
const SWAY = { shift: 2, torso: 0.05, head: 0.04, wag: 0.3, flop: 0.14 };
// Turn his body and head about their own middles, to show that they are round.
const YAW = { body: 0.16, head: 0.3, roll: 0.12, nod: 0.1 };

// Hang each part from its joint. Give its size, its joint within the image, and the joint's place on him.
// Round each as half an ellipsoid, set out from his middle. Wrap the ears around the head.
const EAR = { image: 'puppy-ear', size: [52, 86], joint: [17, 10], middle: [-16, 40], half: [46, 46], deep: 24, out: 3 };
const LEG = { image: 'puppy-leg', size: [48, 60], joint: [18, 20], middle: [20, 30], half: [16, 28], deep: 7, out: 12 };
const HAUNCH = { size: [56, 66], joint: [28, 33], middle: [28, 33], half: [25, 31], deep: 14, out: 20 };
const SKULL_OUT = 16;
const PARTS = [
  {
    name: 'torso', image: 'puppy-torso', size: [104, 128], joint: [52, 100], at: [0, 65],
    middle: [52, 66], half: [52, 62], deep: 26, out: 0,
  },
  { ...LEG, name: 'leftLeg', at: [-31, 57], flip: true },
  { ...LEG, name: 'rightLeg', at: [31, 57] },
  { ...HAUNCH, name: 'leftHaunch', image: 'puppy-haunch-left', at: [-31, 57] },
  { ...HAUNCH, name: 'rightHaunch', image: 'puppy-haunch-right', at: [31, 57] },
  {
    name: 'tail', image: 'puppy-tail', size: [44, 76], joint: [14, 63], at: [0, 71],
    middle: [20, 38], half: [16, 38], deep: 4, out: 33,
  },
];
const HEAD_PARTS = [
  {
    name: 'head', image: 'puppy-head', size: [104, 104], joint: [52, 86], at: [0, -19],
    middle: [52, 52], half: [44, 44], deep: 24, out: 0,
  },
  { ...EAR, name: 'leftEar', at: [-33, -83], flip: true },
  { ...EAR, name: 'rightEar', at: [33, -83] },
];

const createPart = (art, { image, size: [width, height], joint: [x, y], flip, out, ...round }) => {
  const geometry = swell(width, height, round).translate(width / 2 - x, y - height / 2, 0);
  // Show the far ear's inside, where it curls out of sight.
  const part = new Mesh(geometry, cutout(art[image], { side: DoubleSide }));
  part.scale.x = flip ? -1 : 1;
  part.position.z = out;
  part.renderOrder = 7;
  return part;
};

// Walk the puppy by his joints, and sit him down as he stops.
export const createGait = (art) => {
  const all = [...PARTS, ...HEAD_PARTS];
  const parts = Object.fromEntries(all.map((part) => [part.name, createPart(art, part)]));
  const homes = Object.fromEntries(all.map(({ name, at }) => [name, at]));
  const skull = new Group().add(...HEAD_PARTS.map(({ name }) => parts[name]));
  const object = new Group().add(...PARTS.map(({ name }) => parts[name]), skull);
  skull.position.z = SKULL_OUT;
  let turn = 0;
  let pace = 0;
  let lead = 0;
  object.scale.setScalar(STROKE);

  const move = (name, across, up, lean = 0) => {
    const [x, y] = homes[name];
    parts[name].position.x = x + across;
    parts[name].position.y = up - y;
    parts[name].rotation.z = lean;
  };

  // Swing one leg forward as the other pushes back.
  const step = (side, swing, rise, shift) => {
    const reach = Math.cos(swing) * STEP.reach;
    const lift = Math.max(0, -Math.sin(swing)) * STEP.lift;
    move(`${side}Haunch`, shift, rise + Math.cos(swing) * STEP.hip * pace);
    move(`${side}Leg`, shift / 2, (reach + lift) * pace);
  };

  // Steer from -1, hard left, to 1, hard right.
  const place = (distance, walking, steer) => {
    turn += (distance / CYCLE) * 2 * Math.PI;
    pace += ((walking ? 1 : 0) - pace) * EASE;
    lead += (steer - lead) * EASE;
    const beat = Math.cos(2 * turn) * pace;
    const sway = Math.sin(turn) * pace;
    const rise = RISE * pace + BOB * beat;
    const shift = SWAY.shift * sway;
    object.rotation.y = YAW.roll * sway - YAW.body * lead;
    skull.rotation.y = -YAW.nod * sway - YAW.head * lead;
    move('torso', shift, rise, -SWAY.torso * sway);
    step('left', turn, rise, shift);
    step('right', turn + Math.PI, rise, shift);
    move('tail', shift, rise, SWAY.wag * sway);
    const nod = rise + Math.sin(2 * turn) * pace;
    move('head', shift, nod, SWAY.head * sway);
    const flop = (1 - Math.sin(2 * turn)) * SWAY.flop * pace;
    move('leftEar', 0, nod, -flop);
    move('rightEar', 0, nod, flop);
  };
  return { object, place };
};
