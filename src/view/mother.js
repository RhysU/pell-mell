import {
  CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
} from 'three';
import { FAREWELL_TIME, FENCE_LINE, HURT_TIME, TUCK_TIME } from '../logic/config.js';
import { phaseOf } from '../logic/mother.js';
import { cutout } from './art.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

// Her head sits this far along the drawn shadow.
const SHADOW = { head: 0.68, aspect: 1.25, height: 0.015, opacity: 0.6, struck: 0.3 };
const HEART = { size: 1.9, throb: 0.12, rate: 9 };
const STRING = { width: 0.07, top: 16 };
// Cut the post short, so the board stays in view.
const SIGN = { width: 9, kept: 0.78, ahead: 0.3, riseTicks: 24 };
// Letter the board, clear of its frame and post.
const BOARD = { x: 360, y: 222, width: 590, height: 330, size: 124, leading: 0.98, ink: '#7d1f2d' };
const TUCKED = { width: 6, height: 2.71, lift: 1 };
const TILT = 0.9;

const standing = (width, height) => new PlaneGeometry(width, height).translate(0, height / 2, 0);

const linesOf = (pen, words) => words.reduce((lines, word) => {
  const longer = `${lines.at(-1)} ${word}`.trim();
  if (pen.measureText(longer).width <= BOARD.width) return [...lines.slice(0, -1), longer];
  return [...lines, word];
}, ['']);

// Shrink the lettering until it fits the board.
const letter = (pen, text) => {
  const words = text.toUpperCase().split(' ');
  for (let size = BOARD.size; ; size -= 4) {
    pen.font = `700 ${size}px Grandstander`;
    const lines = linesOf(pen, words).filter(Boolean);
    const leading = size * BOARD.leading;
    const fits = lines.every((line) => pen.measureText(line).width <= BOARD.width);
    if (!fits || lines.length * leading > BOARD.height) continue;
    lines.forEach((line, i) => pen.fillText(line, BOARD.x, BOARD.y + (i - (lines.length - 1) / 2) * leading));
    return;
  }
};

const paintSign = (image, text) => {
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  Object.assign(canvas, { width: image.width, height: image.height * SIGN.kept });
  pen.drawImage(image, 0, 0);
  Object.assign(pen, { fillStyle: BOARD.ink, textAlign: 'center', textBaseline: 'middle' });
  letter(pen, text);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const createSign = ({ sign: { image } }, level) => {
  const words = [...level.phases.map(({ sign }) => sign), level.farewell];
  const skins = Object.fromEntries(words.map((text) => [text, cutout(paintSign(image, text))]));
  const height = (SIGN.width * SIGN.kept * image.height) / image.width;
  const mesh = new Mesh(standing(SIGN.width, height), skins[words[0]]);
  let raisedAt = 0;
  let shown;
  // Face into the yard.
  mesh.rotation.y = Math.PI;
  mesh.renderOrder = 7;
  return {
    object: mesh,
    place: (text, x, tick) => {
      mesh.visible = text !== null;
      if (text !== shown) raisedAt = tick;
      shown = text;
      if (text === null) return;
      mesh.material = skins[text];
      mesh.position.set(x, 0, -(FENCE_LINE + SIGN.ahead));
      mesh.scale.y = Math.min(1, (tick - raisedAt + 1) / SIGN.riseTicks);
    },
  };
};

const createLoom = (texture) => {
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  const mesh = new Mesh(layFlat(new PlaneGeometry(1, 1).translate(0, -0.5, 0)), material);
  // Lay her crown toward the yard.
  mesh.rotation.y = Math.PI;
  return {
    object: mesh,
    place: ({ x, lastX, reach, lastReach, hurt }, alpha) => {
      const length = (lerp(lastReach, reach, alpha) - FENCE_LINE) / SHADOW.head;
      mesh.visible = length > 0;
      mesh.position.set(lerp(lastX, x, alpha), SHADOW.height, -FENCE_LINE);
      mesh.scale.set(length * SHADOW.aspect, 1, length);
      material.opacity = lerp(SHADOW.opacity, SHADOW.struck, hurt / HURT_TIME);
    },
  };
};

// Hang the heart on a string from beyond the top of the screen.
const createHeart = (texture) => {
  const body = new Mesh(new PlaneGeometry(HEART.size, HEART.size), cutout(texture));
  const string = new Mesh(standing(STRING.width, STRING.top), new MeshBasicMaterial({ color: 0xffffff }));
  const shadow = createShadow(layFlat(oval(0, 0, 1, 0.8)));
  const object = new Group().add(shadow, string, body);
  body.renderOrder = 8;
  string.renderOrder = 7;
  return {
    object,
    place: ({ heart, clock }, alpha, camera) => {
      object.visible = Boolean(heart);
      if (!heart) return;
      object.position.set(lerp(heart.lastX, heart.x, alpha), 0, -lerp(heart.lastY, heart.y, alpha));
      body.position.y = string.position.y = lerp(heart.lastHeight, heart.height, alpha);
      body.quaternion.copy(camera.quaternion);
      body.scale.setScalar(1 + Math.sin(clock * HEART.rate) * HEART.throb);
      string.rotation.y = camera.rotation.y;
    },
  };
};

// Curl him under his quilt beside an empty bowl.
const createBed = (texture) => {
  const body = new Mesh(new PlaneGeometry(TUCKED.width, TUCKED.height), cutout(texture));
  body.rotation.order = 'YXZ';
  body.renderOrder = 8;
  return {
    object: body,
    place: ({ x, y, facing }, tucked) => {
      body.visible = tucked;
      body.position.set(x, TUCKED.lift, -y);
      body.rotation.set(TILT - Math.PI / 2, -facing, 0);
    },
  };
};

export const isTucked = ({ mother }) => Boolean(mother) && mother.ending >= TUCK_TIME;

const wordsOf = (world) => {
  const { mother, level } = world;
  if (mother.ending === 0) return phaseOf(world).sign;
  return mother.ending >= FAREWELL_TIME ? level.farewell : null;
};

// Show all there is of Mother: her shadow, her signs, and her love.
export const createMother = (art, level) => {
  const sign = createSign(art, level);
  const loom = createLoom(art.mother);
  const heart = createHeart(art.heart);
  const bed = createBed(art.tucked);
  const object = new Group().add(sign.object, loom.object, heart.object, bed.object);

  const place = (world, pose, alpha, camera) => {
    const { mother, tick } = world;
    sign.place(wordsOf(world), mother.post, tick);
    loom.place(mother, alpha);
    heart.place(mother, alpha, camera);
    bed.place(pose, isTucked(world));
  };

  return { object, place };
};
