import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { SHOVE_TIME } from '../logic/config.js';
import { cutout } from './art.js';

const SIZES = { fling: [1.47, 1.62], roll: [1.44, 1.18], sit: [1.1, 1.66] };
// He flies, then bounces lower each time. Each hop ends at a share of the shove.
const HOPS = [{ start: 0, end: 0.4, height: 1.5 }, { start: 0.4, end: 0.65, height: 0.7 }, { start: 0.65, end: 0.8, height: 0.25 }];
const LAST = HOPS.at(-1).end;
const CURLS_AT = 0.2;
const ROLLS = 3;
// Curled up, he rides lower.
const LOW = 0.65;
const SQUASH = { share: 0.06, depth: 0.35 };
const WOBBLE = { swings: 2, lean: 0.3 };
const DUST = { share: 0.18, width: 1.2, depth: 0.9, reach: 1, height: 0.25 };
const DAZE = { count: 3, size: 0.5, reach: 0.75, height: 1.2, turns: 1.5 };

const heightAt = (share) => {
  const hop = HOPS.find(({ end }) => share < end);
  if (!hop) return 0;
  const along = (share - hop.start) / (hop.end - hop.start);
  return 4 * hop.height * along * (1 - along);
};

// Flatten him as he strikes the ground.
const squashAt = (share) => {
  const gap = Math.min(...HOPS.map(({ end }) => Math.abs(share - end)));
  return SQUASH.depth * Math.max(0, 1 - gap / SQUASH.share);
};

// Roll fast at first, and come upright on the last bounce.
const rollAt = (share) => {
  const left = Math.max(0, 1 - share / LAST);
  return left * (1 + left) / 2 * ROLLS * 2 * Math.PI;
};

const wobbleAt = (share) => {
  const settling = Math.max(0, (share - LAST) / (1 - LAST));
  return Math.sin(settling * WOBBLE.swings * 2 * Math.PI) * (1 - settling) * WOBBLE.lean;
};

const poseAt = (share) => {
  if (share >= LAST) return 'sit';
  return share < CURLS_AT ? 'fling' : 'roll';
};

// Show a shoved puppy flung, rolling, bouncing, and dazed.
export const createTumble = (art, { tilt, lift }) => {
  const image = { fling: art['puppy-splay'], roll: art['puppy-curl'], sit: art['puppy-stand'] };
  const bodies = Object.fromEntries(Object.entries(SIZES).map(([pose, size]) =>
    [pose, new Mesh(new PlaneGeometry(...size), cutout(image[pose]))]));
  const pivot = new Group().add(...Object.values(bodies));
  pivot.rotation.x = tilt;
  const dustGeometry = new PlaneGeometry(DUST.width, DUST.depth);
  const dusts = HOPS.flatMap(({ end }) => [-1, 1].map((side) => {
    const material = new MeshBasicMaterial({ map: art.dust, transparent: true, depthWrite: false });
    return { end, side, mesh: new Mesh(dustGeometry, material) };
  }));
  const starGeometry = new PlaneGeometry(DAZE.size, DAZE.size);
  const starMaterial = cutout(art.daze);
  const stars = Array.from({ length: DAZE.count }, () => new Mesh(starGeometry, starMaterial));
  const object = new Group().add(pivot, ...dusts.map(({ mesh }) => mesh), ...stars);
  for (const mesh of [...Object.values(bodies), ...stars]) mesh.renderOrder = 8;
  for (const mesh of [...dusts.map((dust) => dust.mesh), ...stars]) mesh.rotation.x = tilt;

  const placeBody = (share, side) => {
    const squash = squashAt(share);
    for (const [pose, body] of Object.entries(bodies)) body.visible = pose === poseAt(share);
    const ride = poseAt(share) === 'roll' ? LOW : 1;
    pivot.position.y = lift * ride * (1 - squash) + heightAt(share);
    pivot.scale.set(1 + squash, 1 - squash, 1);
    for (const body of Object.values(bodies)) body.rotation.z = side * (rollAt(share) + wobbleAt(share));
  };

  const placeDust = ({ end, side, mesh }, share) => {
    const spent = (share - end) / DUST.share;
    mesh.visible = spent >= 0 && spent < 1;
    mesh.position.set(side * DUST.reach * Math.sqrt(Math.max(0, spent)), DUST.height, 0.3);
    mesh.scale.setScalar(0.4 + 0.6 * spent);
    mesh.material.opacity = 1 - spent;
  };

  // Circle the stars about his head once he first lands.
  const placeStar = (star, index, share) => {
    const angle = (index / DAZE.count + share * DAZE.turns) * 2 * Math.PI;
    star.visible = share > LAST;
    star.position.set(Math.sin(angle) * DAZE.reach, DAZE.height, -0.5 + Math.cos(angle) * DAZE.reach * 0.5);
  };

  // Return his height, to shrink the shadow under him.
  const place = ({ shoved, tumble }) => {
    object.visible = shoved > 0;
    if (!object.visible) return 0;
    const share = 1 - shoved / SHOVE_TIME;
    placeBody(share, tumble < 0 ? 1 : -1);
    for (const dust of dusts) placeDust(dust, share);
    stars.forEach((star, index) => placeStar(star, index, share));
    return heightAt(share);
  };

  return { object, place };
};
