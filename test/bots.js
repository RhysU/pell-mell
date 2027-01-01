import {
  INPUT_STEPS,
  LEAP_TIME,
  LOB_TIME,
  PATCHES,
  PUPPY_RADIUS,
  RUN_SPEED,
  SPLAT_RADIUS,
  TURN_SPEED,
  WALK_SHARE,
  WEB_RADIUS,
} from '../src/logic/config.js';
import { angleTo, clamp, distanceBetween, turnBetween } from '../src/logic/geometry.js';
import { paceOf } from '../src/logic/hindrance.js';
import { halfWidthAt, keepInside } from '../src/logic/path.js';
import { isHarmful } from '../src/logic/lobs.js';
import { headOf } from '../src/logic/mother.js';
import { lettersOf } from '../src/logic/puppy.js';
import { nearestOn } from '../src/logic/webs.js';
import { IDLE } from './helpers.js';

const REACTION_TICKS = 10;
// Time a tap to a fourth of a reaction, and no finer.
const TAPS = 4;
const LOOK_AHEAD = [0.15, 0.3, 0.45, 0.6, 0.8, 1];
const AIM_AT = 0.3;
const TURNS = [-1, -0.5, 0, 0.5, 1];
const FORWARDS = [0, WALK_SHARE, 1];
const SIGHT = 8;
const HEART_PULL = 8;
const SHOOTING_RANGE = 15;
// Fell foes this near before turning back to Mother's shadow.
const THREAT_RANGE = 6;
const WEB_RANGE = 5;
// Spend Pokiness this close to the heart.
const HEART_RANGE = 7;
// Close in on Mother's shadow until this near, since she paces.
const BARK_NEAR = 12;
const CROWDED = { range: 3, shots: 3 };

// Head for the goal and ignore foes.
export function runner() {
  return { ...IDLE, forward: 1 };
}

// Stand still and aim at the nearest foe.
export function turret({ puppy, foes }) {
  const nearest = nearestTo(puppy, foes);
  if (!nearest) return IDLE;
  return { ...IDLE, turn: turnToward(puppy, angleTo(puppy, nearest)), poky: !puppy.tapped };
}

// Avoid every shot and never aim.
export function createDodger() {
  return createPlanner('dodger', { aim: 0, choicesAt: slides, spends: () => false });
}

// Aim, dodge, press on, and spend Pokiness when crowded or creamed.
export function createCompetent() {
  return createPlanner('competent', { aim: 6, choicesAt: slides, spends: isCrowded });
}

// Play like the competent bot, but with keys, which turn and run all or nothing.
export function createTypist() {
  return createPlanner('typist', { aim: 6, choicesAt: taps, spends: isCrowded, press: typed });
}

// Run flat out and tap Poky at every letter until the boss, then play like the competent bot.
export function createSprinter() {
  const sprint = createPlanner('sprint', { aim: 0, choicesAt: sprints, spends: hasLetter });
  const fight = createCompetent();
  return function sprinter(world) {
    return world.atBoss ? fight(world) : sprint(world);
  };
}

function sprints(puppy, bearing) {
  return slides(puppy, bearing).filter(({ forward }) => forward === 1);
}

function hasLetter({ puppy, slow }) {
  return !slow && lettersOf(puppy) > 0;
}

function slides(puppy, bearing) {
  const turns = [...TURNS, turnToward(puppy, bearing)];
  return FORWARDS.flatMap((forward) => turns.map((turn) => ({ ...IDLE, turn, forward })));
}

// Tap a turn key for part of each reaction, and run or stand.
function taps(puppy, bearing) {
  const turns = [...TURNS, Math.round(turnToward(puppy, bearing) * TAPS) / TAPS];
  return [0, 1].flatMap((forward) => turns.map((turn) => ({ ...IDLE, turn, forward })));
}

function typed({ turn, forward }, tick) {
  const isDown = tick % REACTION_TICKS < Math.abs(turn) * REACTION_TICKS;
  return { turn: isDown ? Math.sign(turn) : 0, forward };
}

// Look ahead along a few choices, and act on the safest one reaction late.
function createPlanner(name, { aim, choicesAt, spends, press = (choice) => choice }) {
  let choice = IDLE;
  let next = IDLE;
  const plan = (world) => {
    const { puppy, tick } = world;
    if (tick % REACTION_TICKS === 0) {
      choice = next;
      next = safestChoice(world, aim, choicesAt);
    }
    return { ...press(choice, tick), poky: !puppy.tapped && spends(world) };
  };
  Object.defineProperty(plan, 'name', { value: name });
  return plan;
}

function safestChoice(world, aim, choicesAt) {
  const { puppy } = world;
  if (puppy.blanketed) return { ...IDLE, turn: puppy.spun < 0 ? -1 : 1 };
  const heart = aim > 0 && world.mother?.act === 'dangle' ? world.mother.heart : null;
  const target = heart ?? nearestTo(puppy, targetsOf(world));
  const bearing = aim && target ? angleTo(puppy, target) : 0;
  const choices = choicesAt(puppy, bearing);
  const dangers = dangersNear(world);
  const costs = choices.map((choice) => costOf(world, choice, { dangers, bearing, aim, heart }));
  return choices[costs.indexOf(Math.min(...costs))];
}

function costOf({ level, puppy, atBoss, mother }, { turn, forward }, { dangers, bearing, aim, heart }) {
  const spot = { x: puppy.x, y: puppy.y, facing: puppy.facing };
  let cost = 0;
  let before = 0;
  for (const time of LOOK_AHEAD) {
    const elapsed = time - before;
    spot.facing += turn * TURN_SPEED * elapsed;
    spot.x += Math.sin(spot.facing) * forward * RUN_SPEED * elapsed;
    spot.y += Math.cos(spot.facing) * forward * RUN_SPEED * elapsed;
    if (!atBoss) Object.assign(spot, keepInside(level, spot));
    for (const danger of dangers) cost += danger(spot, before, time) / (0.5 + time);
    before = time;
  }
  const facing = puppy.facing + turn * TURN_SPEED * AIM_AT;
  cost += Math.abs(turnBetween(facing, bearing)) * (aim || 1);
  if (heart) cost += distanceBetween(spot, heart) * HEART_PULL;
  else if (aim && mother && mother.act !== 'away') cost += Math.max(0, distanceBetween(spot, headOf(mother)) - BARK_NEAR);
  return atBoss ? cost : cost - (spot.y - puppy.y) + strayFrom(level, spot);
}

// Follow the path as a player would, or a bot idles at the water.
function strayFrom(level, { x, y }) {
  return Math.max(0, Math.abs(x) - halfWidthAt(level, y));
}

// Price each danger by how close he comes to it between two times.
function dangersNear(world) {
  const { puppy, shots, lobs, foes, patches } = world;
  const pace = paceOf(world);
  const flying = shots.filter((shot) => distanceBetween(shot, puppy) < SIGHT).map((shot) => (spot, before, time) => {
    const middle = ((before + time) / 2) * pace;
    const gap = distanceBetween(spot, { x: shot.x + shot.vx * middle, y: shot.y + shot.vy * middle });
    return gap < PUPPY_RADIUS + 0.35 ? 40 : 0;
  });
  const landing = (mover, flight, radius) => (spot, before, time) => {
    const left = (flight - mover.clock) / pace;
    return left < time + 0.2 && distanceBetween(spot, { x: mover.landX, y: mover.landY }) < radius ? 40 : 0;
  };
  const near = (place, radius, cost) => (spot) => (distanceBetween(spot, place) < radius ? cost : 0);
  const leaping = foes.filter(({ phase }) => phase === 'leap' || phase === 'pounce');
  return [
    ...flying,
    ...lobs.filter(isHarmful).map((thrown) => landing(thrown, LOB_TIME, SPLAT_RADIUS + 0.7)),
    ...patches.filter(({ kind }) => kind === 'mire').map((patch) => near(patch, PATCHES.mire.radius, 4)),
    ...foes.filter(({ web }) => web).map(({ web }) => (spot) => near(nearestOn(web, spot), WEB_RADIUS + PUPPY_RADIUS, 4)(spot)),
    ...leaping.map((foe) => landing(foe, LEAP_TIME, 1.5)),
  ];
}

// Fell the spider whose strand bars the way before any other foe.
function targetsOf({ puppy, foes, mother }) {
  const isBarring = ({ web }) => {
    if (!web) return false;
    const spot = nearestOn(web, puppy);
    return spot.y > puppy.y && distanceBetween(spot, puppy) < WEB_RANGE;
  };
  const barring = foes.filter(isBarring);
  if (barring.length > 0) return barring;
  if (!mother) return foes.filter((foe) => isWorthAiming(foe, puppy));
  if (mother.act === 'away') return foes;
  const close = foes.filter((foe) => distanceBetween(foe, puppy) < THREAT_RANGE);
  return close.length > 0 ? close : [headOf(mother)];
}

function isWorthAiming(foe, puppy) {
  return !foe.hidden && distanceBetween(foe, puppy) < SHOOTING_RANGE;
}

function isCrowded({ puppy, shots, slow, mother }) {
  if (slow || lettersOf(puppy) === 0) return false;
  if (puppy.cream > 0) return true;
  if (mother?.act === 'dangle' && distanceBetween(mother.heart, puppy) < HEART_RANGE) return true;
  return shots.filter((shot) => distanceBetween(shot, puppy) < CROWDED.range).length >= CROWDED.shots;
}

function nearestTo(puppy, foes) {
  return foes.toSorted((a, b) => distanceBetween(a, puppy) - distanceBetween(b, puppy))[0];
}

function turnToward({ facing }, bearing) {
  const share = clamp(2 * turnBetween(facing, bearing), -1, 1);
  return Math.round(share * INPUT_STEPS) / INPUT_STEPS;
}
