import { Group, Mesh, PlaneGeometry } from 'three';
import { CROAK_GAP } from '../logic/config.js';
import { createSkin, cutout, wear } from './art.js';
import { createLeapers, TILT } from './leapers.js';
import { createLizards } from './lizards.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, shadowMaterial } from './shapes.js';
import { createSiblings } from './siblings.js';
import { createWebs } from './webs.js';

const SNAKE = {
  scale: 1.05, joints: 16, gap: 0.16, width: 0.46, sway: 0.24, swaySpeed: 9, swayPhase: 0.48, height: 0.12, arch: 0.16,
};
const SNAKE_HEAD = { width: 1, height: 1.2, ahead: 0.25 };
const SWELL_TIME = 0.6;
const SPIDER = { size: 2.9, joints: 12, height: 0.06, arch: 0.42, stepRate: 40 };
const CRAWL_STEPS = 2.5;
const CLUMP = { size: 1.9, lift: 0.6 };

const createSnakes = (art) => {
  const length = SNAKE.joints * SNAKE.gap;
  const headGeometry = layFlat(new PlaneGeometry(SNAKE_HEAD.width, SNAKE_HEAD.height));
  const skins = { head: createSkin(art['snake-head']), body: createSkin(art['snake-body']) };
  const shade = shadowMaterial.clone();
  shade.map = art['snake-body'];
  const clumpGeometry = new PlaneGeometry(CLUMP.size, CLUMP.size);
  const clumpMaterial = cutout(art.clump);
  const pool = createPool(() => {
    const head = new Mesh(headGeometry);
    const ribbon = new PlaneGeometry(SNAKE.width, length, 2, SNAKE.joints).translate(0, -length / 2, 0);
    const body = new Mesh(layFlat(ribbon));
    const shadow = createShadow(ribbon, shade);
    const figure = new Group().add(shadow, body, head);
    const clump = new Mesh(clumpGeometry, clumpMaterial);
    figure.scale.setScalar(SNAKE.scale);
    clump.rotation.order = 'YXZ';
    clump.position.y = CLUMP.lift;
    clump.renderOrder = 7;
    head.position.set(0, SNAKE.height + 0.05, -SNAKE_HEAD.ahead);
    body.position.y = SNAKE.height;
    shadow.scale.y = 0;
    head.renderOrder = 7;
    body.renderOrder = 7;
    for (const mesh of figure.children) mesh.frustumCulled = false;
    return { object: new Group().add(figure, clump), figure, clump, head, body };
  });
  return { ...pool, pose: (parts, ...rest) => poseSnake(parts, skins, ...rest) };
};

// Sway each row of the ribbon in turn, less toward the head. Arch his back too, less toward both ends.
const bend = ({ attributes: { position } }, age) => {
  for (let i = 0; i <= SNAKE.joints; i++) {
    const share = Math.min(i / 4, 1);
    const middle = Math.sin(age * SNAKE.swaySpeed - i * SNAKE.swayPhase) * share * SNAKE.sway;
    position.setX(3 * i, middle - SNAKE.width / 2);
    position.setXY(3 * i + 1, middle, share * SNAKE.arch * (1 - i / SNAKE.joints));
    position.setX(3 * i + 2, middle + SNAKE.width / 2);
  }
  position.needsUpdate = true;
};

// Let the tail stick out of the grass that hides a snake.
const poseSnake = ({ object, figure, clump, head, body }, skins, foe, alpha, cameraFacing) => {
  object.position.x = lerp(foe.lastX, foe.x, alpha);
  object.position.z = -lerp(foe.lastY, foe.y, alpha);
  figure.rotation.y = -foe.facing;
  clump.visible = foe.hidden;
  clump.rotation.set(TILT - Math.PI / 2, -cameraFacing, 0);
  bend(body.geometry, foe.age);
  wear(head, skins.head, foe);
  wear(body, skins.body, foe);
};

const createHoppers = (art) => createLeapers(art, {
  looks: {
    leap: { image: 'hopper-leap', width: 1.7, height: 1.7 },
    rest: { image: 'hopper-rest', width: 1.4, height: 0.72 },
  },
  lookOf: ({ phase }) => phase,
  landsAfter: 'leap',
});

// Swell a toad's throat before the croak and through it.
const createToads = (art) => createLeapers(art, {
  looks: {
    hop: { image: 'toad-hop', width: 1.67, height: 1.39 },
    squat: { image: 'toad-squat', width: 1.58, height: 1.14 },
    croak: { image: 'toad-croak', width: 1.58, height: 1.14 },
  },
  lookOf: ({ phase, clock, calling }) =>
    (phase === 'squat' && calling && clock > CROAK_GAP - SWELL_TIME ? 'croak' : phase),
  lift: 0.55,
});

// Lay a spider on the ground, head first.
const createSpiders = (art) => {
  const flat = new PlaneGeometry(SPIDER.size, SPIDER.size, SPIDER.joints, SPIDER.joints).rotateZ(Math.PI);
  const shape = layFlat(dome(flat.clone()));
  layFlat(flat);
  const skin = createSkin(art.spider);
  const shade = shadowMaterial.clone();
  shade.map = art.spider;
  const pool = createPool(() => {
    const shadow = createShadow(flat, shade);
    const body = new Mesh(shape);
    body.position.y = SPIDER.height;
    body.renderOrder = 7;
    return { object: new Group().add(shadow, body), body };
  });
  return { ...pool, pose: (parts, ...rest) => poseSpider(parts, skin, ...rest) };
};

// Raise a spider's middle, and leave its feet on the ground.
const dome = (geometry) => {
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const reach = Math.hypot(position.getX(i), position.getY(i)) / (SPIDER.size / 2);
    position.setZ(i, SPIDER.arch * Math.max(0, 1 - reach ** 2));
  }
  return geometry;
};

// Mirror the spider over and over as it scurries, to swap its legs.
const poseSpider = ({ object, body }, skin, foe, alpha) => {
  const swaps = foe.phase === 'scurry' && Math.sin(foe.age * SPIDER.stepRate) < 0;
  object.position.set(lerp(foe.lastX, foe.x, alpha), 0, -lerp(foe.lastY, foe.y, alpha));
  object.rotation.y = -foe.facing;
  object.scale.x = swaps ? -1 : 1;
  wear(body, skin, foe);
};

// Hump a caterpillar's back at every other step.
const createCaterpillars = (art) => createLeapers(art, {
  looks: {
    stretch: { image: 'caterpillar', width: 2.6, height: 1.31 },
    hump: { image: 'caterpillar-hump', width: 2.6, height: 1.31 },
  },
  lookOf: ({ age }) => (Math.floor(age * CRAWL_STEPS) % 2 ? 'hump' : 'stretch'),
  lift: 0.5,
});

export const createFoes = (art) => {
  const flocks = {
    snake: createSnakes(art),
    grasshopper: createHoppers(art),
    toad: createToads(art),
    spider: createSpiders(art),
    caterpillar: createCaterpillars(art),
    lizard: createLizards(art),
    sibling: createSiblings(art),
  };
  const webs = createWebs(art);
  const object = new Group().add(webs.object, ...Object.values(flocks).map((flock) => flock.object));

  const place = (foes, alpha, cameraFacing) => {
    webs.place(foes.filter(({ web }) => web), cameraFacing);
    for (const [name, { show, pose }] of Object.entries(flocks)) {
      show(foes.filter(({ kind }) => kind === name), (figure, foe) => pose(figure, foe, alpha, cameraFacing));
    }
  };

  return { object, place };
};
