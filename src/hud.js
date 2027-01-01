import { CREAM_TIME, DANGLE_TIME, MAX_HEALTH, MAX_POKINESS, PATCHES, SHOVE_TIME } from './logic/config.js';
import { patchUnder } from './logic/hindrance.js';
import { isTeasing, phaseOf, scoldingOf } from './logic/mother.js';
import { goalOf, stretchAt } from './logic/path.js';
import { lettersOf } from './logic/puppy.js';

const EDGE_MARGIN = 28;
const EDGE_ALERTS = 4;
const GAZE_REACH = { x: 4, y: 2 };
const ENTRANCE = [{ transform: 'scale(1.35)' }, { transform: 'scale(1.35)', offset: 0.7 }, { transform: 'none' }];
const ENTRANCE_TIME = 1500;
const GLOAT_TIME = 1.5;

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

// Offer the first heart sweetly, since she means to snatch it.
const lureOf = (world) => (isTeasing(world) ? 'Come have some!' : 'Without a single bite');

const isGloating = ({ act, snatched, clock }) =>
  act === 'yank' || (act === 'guard' && snatched && clock < GLOAT_TIME);

const ordealOf = (world) => {
  const { mother } = world;
  if (isGloating(mother)) return 'All gone!';
  return mother.act === 'dangle' ? lureOf(world) : 'Greatly displeased';
};

// Show what is left of her shadow, then of the time to catch the heart.
const ordealShareOf = ({ act, health, fullHealth, clock }) => {
  if (act === 'guard' || act === 'away') return health / fullHealth;
  return act === 'dangle' ? 1 - clock / DANGLE_TIME : 0;
};

// Fill the bar with his progress until the boss, then split it by sibling.
const sharesOf = ({ level, progress, atBoss, foes, mother }) => {
  if (mother) return [ordealShareOf(mother)];
  if (!atBoss) return [progress / goalOf(level)];
  return level.siblings.map((name) => (foes.find((foe) => foe.name === name)?.health ?? 0) / level.bossHealth);
};

const nameOf = (world) => {
  const { level, progress, atBoss, mother } = world;
  if (mother) return ordealOf(world);
  return atBoss ? level.taunt : stretchAt(level, progress).name;
};

// Mark each of a pair with the one pattern he shoots, so his bar can match it.
const markPatterns = (tracks, { foes, level }) => {
  if (tracks.length === 1) return;
  for (const { name, patterns } of foes.filter(({ kind }) => kind === 'sibling')) {
    tracks[level.siblings.indexOf(name)].dataset.pattern = patterns[0];
  }
};

const createTrack = (name) => {
  const track = document.createElement('div');
  track.className = `track ${name}`;
  track.append(document.createElement('div'));
  return track;
};

// Name each hindrance's cue, and the share of its ring to close.
const CUES = {
  blanket: ({ puppy: { blanketed, spun } }) => blanketed && Math.abs(spun) / (2 * Math.PI),
  cream: ({ puppy: { cream } }) => cream > 0 && cream / CREAM_TIME,
  mire: (world) => {
    const puddle = patchUnder(world, 'mire');
    return world.puppy.shoved === 0 && puddle !== undefined && 1 - puddle.age / PATCHES.mire.time;
  },
  shove: ({ puppy: { shoved } }) => shoved > 0 && shoved / SHOVE_TIME,
};

const MIRES = { custard: 'Chocolate custard!', pudding: 'Rice pudding!' };

const bannerOf = ({ lull, won, lives }) => {
  if (lull <= 0 || won) return '';
  return lives === 1 ? '1 life left' : `${lives || 'No'} lives left`;
};

// Coax him to try Poky, until he first does in each life.
const isCoaxing = ({ puppy, lull, over }) => !puppy.poked && lettersOf(puppy) > 0 && lull <= 0 && !over;

export const createHud = ({ sense, dessert, phases, siblings = ['mother'] }, lives) => {
  const controls = element('controls');
  const health = element('health');
  const lost = element('lost');
  const pokiness = element('pokiness');
  const letters = [...pokiness.parentElement.querySelectorAll('b')];
  const paw = element('paw');
  const journey = element('journey');
  const tracks = siblings.map(createTrack);
  const stretch = element('stretch');
  const banner = element('banner');
  const heads = element('lives');
  const head = heads.firstElementChild;
  const headAlert = document.querySelector('.alert');
  const love = element('love');
  const hearts = [...love.querySelectorAll('svg')];
  const senses = phases?.map((phase) => phase.sense) ?? [sense];
  for (const icon of headAlert.querySelectorAll('.sense')) {
    if (!senses.some((name) => icon.classList.contains(name))) icon.remove();
  }
  love.hidden = !phases;
  element('mire').querySelector('p').textContent = MIRES[dessert];
  const edgeAlerts = Array.from({ length: EDGE_ALERTS }, () => headAlert.cloneNode(true));
  headAlert.id = 'notice';
  headAlert.after(...edgeAlerts);
  journey.prepend(...tracks);
  while (heads.childElementCount < lives) heads.append(head.cloneNode(true));

  const showJourney = (world) => {
    const name = nameOf(world);
    const shares = sharesOf(world);
    tracks.forEach((track, index) => {
      track.toggleAttribute('hidden', index >= shares.length);
      fillTo(track.firstElementChild, shares[index] ?? 0);
    });
    markPatterns(tracks, world);
    journey.classList.toggle('boss', world.atBoss);
    if (stretch.textContent === name) return;
    stretch.textContent = name;
    stretch.animate(ENTRANCE, ENTRANCE_TIME);
  };

  const showCues = (world) => {
    for (const [name, shareOf] of Object.entries(CUES)) {
      const share = world.lull <= 0 && !world.over && shareOf(world);
      const cue = element(name);
      cue.toggleAttribute('hidden', share === false);
      cue.querySelector('.ring').style.strokeDashoffset = 1 - share;
    }
    element('blanket').classList.toggle('left', world.puppy.spun < 0);
    document.body.classList.toggle('blinded', !element('blanket').hidden);
  };

  // Each phase with Mother recalls a level, and its sense.
  const showLove = (world) => {
    const { sense: current } = phaseOf(world);
    hearts.forEach((heart, index) => heart.classList.toggle('won', index < world.mother.hearts));
    for (const icon of document.querySelectorAll('.sense')) {
      icon.toggleAttribute('hidden', !icon.classList.contains(current));
    }
    element('shove').querySelector('p').textContent = scoldingOf(world);
    document.body.classList.toggle('silent', world.won);
  };

  const placePaw = (trail, top, bottom) => {
    paw.toggleAttribute('hidden', !trail);
    if (trail) moveTo(paw, edgePoint(trail.angle, top, bottom), trail.angle);
  };

  const look = (alert, angle) => {
    const x = Math.sin(angle) * GAZE_REACH.x;
    const y = -Math.cos(angle) * GAZE_REACH.y;
    moveTo(alert.querySelector('.gaze'), { x, y });
    alert.querySelector('.wedge').style.transform = `rotate(${angle}rad)`;
  };

  const placeAlert = (alert, mark) => {
    alert.toggleAttribute('hidden', !mark);
    if (!mark) return;
    moveTo(alert, mark);
    look(alert, mark.angle);
  };

  const draw = (world, { trail, threats, notice }) => {
    const top = (world.mother ? love : journey).getBoundingClientRect().bottom;
    const bottom = controls.getBoundingClientRect().top;
    const { puppy } = world;
    fillTo(health, puppy.health / MAX_HEALTH);
    fillTo(lost, puppy.health / MAX_HEALTH);
    fillTo(pokiness, puppy.pokiness / MAX_POKINESS);
    letters.forEach((letter, index) => letter.classList.toggle('lit', index < lettersOf(puppy)));
    pokiness.parentElement.classList.toggle('full', puppy.pokiness >= MAX_POKINESS);
    showJourney(world);
    showCues(world);
    if (world.mother) showLove(world);
    banner.textContent = bannerOf(world);
    [...heads.children].forEach((life, index) => life.classList.toggle('lost', index >= world.lives));
    document.body.classList.toggle('slow', world.slow);
    document.body.classList.toggle('coaxing', isCoaxing(world));
    placePaw(trail, top, bottom);
    // Clear the air above a tumbling puppy.
    placeAlert(headAlert, world.puppy.shoved === 0 && notice);
    edgeAlerts.forEach((alert, index) => {
      const threat = threats[index];
      placeAlert(alert, threat && { ...edgePoint(threat.angle, top, bottom), angle: threat.angle });
    });
  };

  return { draw };
};
