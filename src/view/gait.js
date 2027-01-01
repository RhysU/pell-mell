import { Group, Mesh, PlaneGeometry } from 'three';
import { cutout } from './art.js';

// Measure in strokes of the drawing, from its middle.
const STROKE = 1.1 / 150;
const LAYER = 0.004;
const CYCLE = 1.9;
const EASE = 0.2;
const RISE = 10;
const BOB = 3;
const STEP = { reach: 8, lift: 5, hip: 2.5 };
const SWAY = { shift: 2, torso: 0.05, head: 0.04, wag: 0.3, flop: 0.14 };

// Hang each part from its joint. Give its size, its joint within the image, and the joint's place on him.
const PARTS = [
  { name: 'torso', image: 'puppy-torso', size: [104, 128], joint: [52, 100], at: [0, 65] },
  { name: 'leftLeg', image: 'puppy-leg', size: [48, 60], joint: [18, 20], at: [-31, 57], flip: true },
  { name: 'rightLeg', image: 'puppy-leg', size: [48, 60], joint: [18, 20], at: [31, 57] },
  { name: 'leftHaunch', image: 'puppy-haunch-left', size: [56, 66], joint: [28, 33], at: [-31, 57] },
  { name: 'rightHaunch', image: 'puppy-haunch-right', size: [56, 66], joint: [28, 33], at: [31, 57] },
  { name: 'tail', image: 'puppy-tail', size: [44, 76], joint: [14, 63], at: [0, 71] },
  { name: 'head', image: 'puppy-head', size: [104, 104], joint: [52, 86], at: [0, -19] },
  { name: 'leftEar', image: 'puppy-ear', size: [52, 86], joint: [17, 10], at: [-33, -83], flip: true },
  { name: 'rightEar', image: 'puppy-ear', size: [52, 86], joint: [17, 10], at: [33, -83] },
];

const createPart = (art, { image, size: [width, height], joint: [x, y], flip }, layer) => {
  const geometry = new PlaneGeometry(width, height).translate(width / 2 - x, y - height / 2, 0);
  const part = new Mesh(geometry, cutout(art[image]));
  part.scale.x = flip ? -1 : 1;
  part.position.z = (layer * LAYER) / STROKE;
  part.renderOrder = 7;
  return part;
};

// Walk the puppy by his joints, and sit him down as he stops.
export const createGait = (art) => {
  const parts = Object.fromEntries(PARTS.map((part, layer) => [part.name, createPart(art, part, layer)]));
  const object = new Group().add(...Object.values(parts));
  const homes = Object.fromEntries(PARTS.map(({ name, at }) => [name, at]));
  let turn = 0;
  let pace = 0;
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

  const place = (distance, walking) => {
    turn += (distance / CYCLE) * 2 * Math.PI;
    pace += ((walking ? 1 : 0) - pace) * EASE;
    const beat = Math.cos(2 * turn) * pace;
    const sway = Math.sin(turn) * pace;
    const rise = RISE * pace + BOB * beat;
    const shift = SWAY.shift * sway;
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
