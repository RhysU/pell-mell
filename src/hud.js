import { CREAM_TIME, MAX_HEALTH, MAX_POKINESS, SIBLING_HEALTH } from './logic/config.js';
import { goalOf, stretchAt } from './logic/path.js';
import { lettersOf } from './logic/puppy.js';

const EDGE_MARGIN = 28;
const EDGE_EYES = 4;
const PUPIL_REACH = { x: 4, y: 2 };
const ENTRANCE = [{ transform: 'scale(1.35)' }, { transform: 'scale(1.35)', offset: 0.7 }, { transform: 'none' }];
const ENTRANCE_TIME = 1500;

const element = (id) => document.getElementById(id);

const edgePoint = (angle, top, bottom) => {
  const middleX = innerWidth / 2;
  const middleY = (top + bottom) / 2;
  const across = Math.sin(angle);
  const down = -Math.cos(angle);
  const reach = Math.min(
    (middleX - EDGE_MARGIN) / Math.abs(across),
    (bottom - middleY - EDGE_MARGIN) / Math.abs(down),
  );
  return { x: middleX + across * reach, y: middleY + down * reach };
};

const moveTo = ({ style }, { x, y }, angle = 0) => {
  style.transform = `translate(${x}px, ${y}px) rotate(${angle}rad)`;
};

const fillTo = ({ style }, share) => {
  style.transform = `scaleX(${share})`;
};

// Name the stretch until the boss, whose health then fills the bar.
const journeyOf = ({ level, progress, atBoss, foes }) => {
  if (!atBoss) return { name: stretchAt(level, progress).name, share: progress / goalOf(level) };
  return { name: level.taunt, share: (foes[0]?.health ?? 0) / SIBLING_HEALTH };
};

const bannerOf = ({ lull, won, lives }) => {
  if (lull <= 0 || won) return '';
  return lives === 1 ? '1 life left' : `${lives || 'No'} lives left`;
};

export const createHud = (lives) => {
  const controls = element('controls');
  const health = element('health');
  const lost = element('lost');
  const pokiness = element('pokiness');
  const letters = [...pokiness.parentElement.querySelectorAll('svg')];
  const paw = element('paw');
  const journey = element('journey');
  const journeyFill = element('journey-fill');
  const stretch = element('stretch');
  const banner = element('banner');
  const blanket = element('blanket');
  const spunRing = element('spun');
  const cream = element('cream');
  const creamRing = element('rushed');
  const creamCry = element('cry');
  const kerchiefs = element('lives');
  const kerchief = kerchiefs.firstElementChild;
  const headEye = document.querySelector('.eye');
  const edgeEyes = Array.from({ length: EDGE_EYES }, () => headEye.cloneNode(true));
  headEye.id = 'notice';
  headEye.after(...edgeEyes);
  while (kerchiefs.childElementCount < lives) kerchiefs.append(kerchief.cloneNode(true));

  const showJourney = (world) => {
    const { name, share } = journeyOf(world);
    fillTo(journeyFill, share);
    journey.classList.toggle('boss', world.atBoss);
    if (stretch.textContent === name) return;
    stretch.textContent = name;
    stretch.animate(ENTRANCE, ENTRANCE_TIME);
  };

  // Close the ring as he spins, whichever way he goes.
  const showBlanket = ({ lull, puppy: { blanketed, spun } }) => {
    const blinded = blanketed && lull <= 0;
    blanket.toggleAttribute('hidden', !blinded);
    document.body.classList.toggle('blinded', blinded);
    blanket.classList.toggle('left', spun < 0);
    spunRing.style.strokeDashoffset = 1 - Math.abs(spun) / (2 * Math.PI);
  };

  // Empty the ring as the cream wears off.
  const showCream = ({ lull, puppy }) => {
    const rushed = puppy.cream > 0 && lull <= 0;
    cream.toggleAttribute('hidden', !rushed);
    const curable = lettersOf(puppy) > 0;
    document.body.classList.toggle('creamed', rushed && curable);
    creamCry.textContent = curable ? 'Sugar rush! Tap Poky!' : 'Sugar rush!';
    creamRing.style.strokeDashoffset = 1 - puppy.cream / CREAM_TIME;
  };

  const placePaw = (trail, top, bottom) => {
    paw.toggleAttribute('hidden', !trail);
    if (trail) moveTo(paw, edgePoint(trail.angle, top, bottom), trail.angle);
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
    const top = journey.getBoundingClientRect().bottom;
    const bottom = controls.getBoundingClientRect().top;
    const { puppy } = world;
    fillTo(health, puppy.health / MAX_HEALTH);
    fillTo(lost, puppy.health / MAX_HEALTH);
    fillTo(pokiness, puppy.pokiness / MAX_POKINESS);
    letters.forEach((letter, index) => letter.classList.toggle('lit', index < lettersOf(puppy)));
    pokiness.parentElement.classList.toggle('full', puppy.pokiness >= MAX_POKINESS);
    showJourney(world);
    showBlanket(world);
    showCream(world);
    banner.textContent = bannerOf(world);
    [...kerchiefs.children].forEach((life, index) => life.classList.toggle('lost', index >= world.lives));
    document.body.classList.toggle('slow', world.slow);
    placePaw(trail, top, bottom);
    placeEye(headEye, notice);
    edgeEyes.forEach((eye, index) => {
      const threat = threats[index];
      placeEye(eye, threat && { ...edgePoint(threat.angle, top, bottom), angle: threat.angle });
    });
  };

  return { draw };
};
