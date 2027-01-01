import { Group, Mesh, PlaneGeometry } from 'three';
import { createSkin, wear } from './art.js';
import { createLanding } from './landing.js';
import { createPool } from './pool.js';
import { createShadow, layFlat, lerp, oval } from './shapes.js';

const NAMES = { shortcake: 'sibling', custard: 'shover' };
// Draw him at 120% of the puppy's size.
const SIZE = { width: 2, height: 1.74 };
const TILT = 0.9;
const LIFT = 0.65;
const LANDING_SIZE = 1.8;
const CROUCH = 0.8;
const BOB = { rate: 14, share: 0.06 };

export const createSiblings = (art) => {
  const geometry = new PlaneGeometry(SIZE.width, SIZE.height);
  const shadowGeometry = layFlat(oval(0, 0, 1.4, 1));
  const coats = Object.fromEntries(Object.entries(NAMES).map(([dessert, name]) =>
    [dessert, { stand: createSkin(art[`${name}-stand`]), leap: createSkin(art[`${name}-leap`]) }]));
  const pool = createPool(() => {
    const body = new Mesh(geometry);
    const shadow = createShadow(shadowGeometry);
    const landing = createLanding(LANDING_SIZE);
    body.rotation.order = 'YXZ';
    body.renderOrder = 7;
    return { object: new Group().add(landing.object, shadow, body), body, shadow, landing };
  });

  const pose = ({ body, shadow, landing }, foe, alpha, cameraFacing) => {
    const x = lerp(foe.lastX, foe.x, alpha);
    const y = lerp(foe.lastY, foe.y, alpha);
    const height = lerp(foe.lastHeight, foe.height, alpha);
    const pouncing = foe.phase === 'pounce';
    body.position.set(x, LIFT + height, -y);
    body.rotation.set(TILT - Math.PI / 2, -cameraFacing, 0);
    const airborne = pouncing || foe.phase === 'charge';
    const stretch = foe.phase === 'brace' ? CROUCH : 1 + Math.sin(foe.age * BOB.rate) * BOB.share;
    const { stand, leap } = coats[foe.dessert];
    // He is drawn facing left. He bobs as he prowls, and crouches before a charge.
    const flip = Math.sin(foe.facing - cameraFacing) > 0 ? -1 : 1;
    body.scale.set(flip, airborne ? 1 : stretch, 1);
    wear(body, airborne ? leap : stand, foe);
    shadow.position.set(x, shadow.position.y, -y);
    landing.object.visible = pouncing;
    if (pouncing) landing.place(foe, x, y);
  };

  return { ...pool, pose };
};
