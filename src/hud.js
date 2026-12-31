import { MAX_HEALTH, MAX_POKINESS } from './logic/config.js';
import { lettersOf } from './logic/puppy.js';

const EDGE_MARGIN = 28;
const EDGE_EYES = 4;
const PUPIL_REACH = { x: 4, y: 2 };

const element = (id) => document.getElementById(id);

const edgePoint = (angle, bottom) => {
  const middleX = innerWidth / 2;
  const middleY = bottom / 2;
  const across = Math.sin(angle);
  const down = -Math.cos(angle);
  const reach = Math.min(
    (middleX - EDGE_MARGIN) / Math.abs(across),
    (middleY - EDGE_MARGIN) / Math.abs(down),
  );
  return { x: middleX + across * reach, y: middleY + down * reach };
};

const moveTo = ({ style }, { x, y }, angle = 0) => {
  style.transform = `translate(${x}px, ${y}px) rotate(${angle}rad)`;
};

const fillTo = ({ style }, share) => {
  style.transform = `scaleX(${share})`;
};

export const createHud = () => {
  const controls = element('controls');
  const health = element('health');
  const lost = element('lost');
  const pokiness = element('pokiness');
  const letters = [...pokiness.parentElement.querySelectorAll('svg')];
  const paw = element('paw');
  const headEye = document.querySelector('.eye');
  const edgeEyes = Array.from({ length: EDGE_EYES }, () => headEye.cloneNode(true));
  headEye.id = 'notice';
  headEye.after(...edgeEyes);

  const placePaw = (trail, bottom) => {
    paw.toggleAttribute('hidden', !trail);
    if (trail) moveTo(paw, edgePoint(trail.angle, bottom), trail.angle);
  };

  const look = (eye, angle) => {
    const x = Math.sin(angle) * PUPIL_REACH.x;
    const y = -Math.cos(angle) * PUPIL_REACH.y;
    moveTo(eye.querySelector('.pupil'), { x, y });
    eye.querySelector('.wedge').style.transform = `rotate(${angle}rad)`;
  };

  const placeEye = (eye, mark) => {
    eye.toggleAttribute('hidden', !mark);
    if (!mark) return;
    moveTo(eye, mark);
    look(eye, mark.angle);
  };

  const draw = (world, { trail, threats, notice }) => {
    const bottom = controls.getBoundingClientRect().top;
    const { puppy } = world;
    fillTo(health, puppy.health / MAX_HEALTH);
    fillTo(lost, puppy.health / MAX_HEALTH);
    fillTo(pokiness, puppy.pokiness / MAX_POKINESS);
    letters.forEach((letter, index) => letter.classList.toggle('lit', index < lettersOf(puppy)));
    pokiness.parentElement.classList.toggle('full', puppy.pokiness >= MAX_POKINESS);
    document.body.classList.toggle('slow', world.slow);
    placePaw(trail, bottom);
    placeEye(headEye, notice);
    edgeEyes.forEach((eye, index) => {
      const threat = threats[index];
      placeEye(eye, threat && { ...edgePoint(threat.angle, bottom), angle: threat.angle });
    });
  };

  return { draw };
};
