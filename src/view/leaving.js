import { Group } from 'three';
import { FADE_TIME } from '../logic/config.js';
import { createFoes } from './foes.js';
import { createShots } from './shots.js';
import { createWebs } from './webs.js';

// Copy each material once, since the fight goes on using the original.
const createFader = () => {
  const copies = new Map();
  const copyOf = (material) => {
    const copy = material.clone();
    Object.assign(copy, { transparent: true, alphaTest: 0, alphaToCoverage: false, depthWrite: false });
    copies.set(material, copy);
    copies.set(copy, copy);
    copy.userData = { solid: material.opacity };
    return copy;
  };
  return (object, share) => object.traverse((mesh) => {
    if (!mesh.material) return;
    mesh.material = copies.get(mesh.material) ?? copyOf(mesh.material);
    mesh.material.opacity = mesh.material.userData.solid * share;
  });
};

// Fade away the foes, shots, and strands that the boss sends off.
export const createLeaving = (art) => {
  const foes = createFoes(art);
  const shots = createShots(art);
  const webs = createWebs(art);
  const object = new Group().add(foes.object, shots.object, webs.object);
  const fade = createFader();

  const place = ({ foes: gone, shots: spent, webs: strands, age }, camera, cameraFacing) => {
    object.visible = age < FADE_TIME;
    if (!object.visible) return;
    foes.place(gone, 1, cameraFacing);
    shots.place({ shots: spent, barks: [] }, [], 1, camera);
    webs.place(strands, cameraFacing);
    fade(object, 1 - age / FADE_TIME);
  };

  return { object, place };
};
