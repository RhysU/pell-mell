import {
  SCURRY_DISTANCE,
  SCURRY_FAR,
  SCURRY_NEAR,
  SCURRY_TIME,
  SCURRY_VEER,
  SPIDER_HEALTH,
  SPIDER_RADIUS,
  SPIDER_TURN_SPEED,
  SPIT_COUNT,
  SPIT_FAN,
  SPIT_GAP,
  SPIT_RANGE,
  SPIT_SPEED,
} from './config.js';
import { createFoe } from './foe.js';
import { angleTo, approach, distanceBetween, turnBetween } from './geometry.js';
import { followArc, landingSpot, startLeap } from './leap.js';
import { reachAt } from './path.js';
import { between, pickSide } from './random.js';
import { fireFan } from './shots.js';
import { spinWeb } from './webs.js';

export const spider = {
  radius: SPIDER_RADIUS,
  step,
};

// Scurry in to a stop ahead at 0 or behind at pi. Stop aside, so he must turn to bark at it.
export function createSpider(world, heading) {
  const { random } = world;
  const veer = pickSide(random) * between(random, SCURRY_VEER.least, SCURRY_VEER.most);
  const spot = landingSpot(world, heading + veer, { time: SCURRY_TIME, near: SCURRY_NEAR, far: SCURRY_FAR });
  const entrance = entranceTo(world, spot);
  const spider = { ...spiderAt(entrance, spot), phase: 'scurry' };
  startLeap(spider, spot);
  return spider;
}

// Land one in place, with its strand already strung.
export function landSpider(world, spot) {
  return { ...spiderAt(spot, world.puppy), web: spinWeb(world, spot) };
}

function spiderAt(spot, ahead) {
  return createFoe('spider', spot, { facing: angleTo(spot, ahead), health: SPIDER_HEALTH, phase: 'lurk', web: null });
}

// Run straight across the path, or along it between walls, to keep clear of fence and water.
function entranceTo({ level, puppy }, { x, y }) {
  const hasRoomBehind = y < puppy.y && y > SCURRY_DISTANCE;
  const isWalled = reachAt(level, y) < Infinity;
  if (isWalled) return { x, y: y + (hasRoomBehind ? -SCURRY_DISTANCE : SCURRY_DISTANCE) };
  return { x: x + (x < puppy.x ? -SCURRY_DISTANCE : SCURRY_DISTANCE), y };
}

function step(world, spider, elapsed) {
  spider.clock += elapsed;
  if (spider.phase === 'scurry') scurry(world, spider);
  else lurk(world, spider, elapsed);
}

// String a strand on arrival, to last as long as the spider does.
function scurry(world, spider) {
  if (followArc(spider, SCURRY_TIME, 0)) Object.assign(spider, { phase: 'lurk', clock: 0, web: spinWeb(world, spider) });
}

// Turn to face the puppy, and spit when he is near.
function lurk(world, spider, elapsed) {
  const turn = turnBetween(spider.facing, angleTo(spider, world.puppy));
  spider.facing += approach(0, turn, SPIDER_TURN_SPEED * elapsed);
  if (spider.clock < SPIT_GAP) return;
  spider.clock -= SPIT_GAP;
  if (distanceBetween(spider, world.puppy) <= SPIT_RANGE) spit(world, spider);
}

export function spit(world, foe) {
  fireFan(world, foe, { count: SPIT_COUNT, fan: SPIT_FAN, speed: SPIT_SPEED });
}
