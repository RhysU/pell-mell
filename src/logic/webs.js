import {
  FOE_RANGE, HURT_TIME, MAX_WEBS, NUDGE_SPEED, PUPPY_RADIUS, WEB_AHEAD, WEB_HEALTH, WEB_RADIUS, WEB_REACH,
} from './config.js';
import { clamp, distanceBetween } from './geometry.js';
import { reachAt } from './path.js';
import { pushPuppy } from './puppy.js';

// String a strand across the path, between the spider and the puppy. Span the bridge from rail to rail.
export function spinWeb(world, { x, y }) {
  const { level, puppy } = world;
  const webY = y + (puppy.y < y ? -WEB_AHEAD : WEB_AHEAD);
  const reach = reachAt(level, webY);
  const [left, right] = reach < Infinity ? [-reach, reach] : [x - WEB_REACH, x + WEB_REACH];
  const web = { y: webY, left, right, health: WEB_HEALTH, hurt: 0 };
  world.webs = [...world.webs, web].slice(-MAX_WEBS);
}

export function stepWebs(world, elapsed) {
  const { puppy } = world;
  for (const web of world.webs) web.hurt = Math.max(0, web.hurt - elapsed);
  world.webs = world.webs.filter((web) => distanceBetween(nearestOn(web, puppy), puppy) <= FOE_RANGE);
}

// Stop barks at a strand until it snaps.
export function fraySilk(world) {
  world.barks = world.barks.filter((bark) => {
    const web = world.webs.find((strand) => strand.health > 0 && touches(strand, bark, 0));
    if (web) Object.assign(web, { health: web.health - 1, hurt: HURT_TIME });
    return !web;
  });
  world.webs = world.webs.filter(({ health }) => health > 0);
}

export function blockPuppy(world) {
  const { webs, puppy } = world;
  const web = webs.find((strand) => touches(strand, puppy, PUPPY_RADIUS));
  if (web) pushPuppy(world, nearestOn(web, puppy), NUDGE_SPEED);
}

export function nearestOn({ y, left, right }, { x }) {
  return { x: clamp(x, left, right), y };
}

function touches(web, spot, radius) {
  return distanceBetween(nearestOn(web, spot), spot) <= WEB_RADIUS + radius;
}
