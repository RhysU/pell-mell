import {
  SNAKE_HEALTH,
  SNAKE_NEAR_RANGE,
  SNAKE_RADIUS,
  SNAKE_ROUSE_RANGE,
  SNAKE_SHOT_GAP,
  SNAKE_SHOT_SPEED,
  SNAKE_SPEED,
  SNAKE_TURN_SPEED,
  SNAKE_WEAVE_ANGLE,
  SNAKE_WEAVE_RATE,
} from './config.js';
import { createFoe } from './foe.js';
import { angleTo, approach, distanceBetween, spotToward, turnBetween } from './geometry.js';
import { isInGrass } from './grass.js';
import { isAtWall, keepInside } from './path.js';
import { fireShot, hasten } from './shots.js';
import { cos, sin } from './trig.js';

export const snake = {
  radius: SNAKE_RADIUS,
  step,
  bump: turnTail,
};

// The snake weaves its facing about its course.
export function createSnake({ puppy }, spot) {
  const course = angleTo(spot, puppy);
  const traits = { facing: course, course, health: SNAKE_HEALTH, reload: SNAKE_SHOT_GAP, hidden: false };
  return createFoe('snake', spot, traits);
}

// Lie across his way, so the tail sticks out of the grass.
export function hideSnake(world, clump) {
  const snake = createSnake(world, clump);
  return { ...snake, facing: snake.course + Math.PI / 2, hidden: true };
}

function step(world, snake, elapsed) {
  if (snake.hidden) return wait(world, snake);
  // Slither straight on when near, or it circles him forever.
  const near = distanceBetween(snake, world.puppy) < SNAKE_NEAR_RANGE;
  if (!near) steer(snake, world.puppy, elapsed);
  slither(world, snake, elapsed);
  snake.reload = Math.max(0, snake.reload - elapsed);
  if (near || snake.reload > 0) return;
  snake.reload = SNAKE_SHOT_GAP;
  fireStream(world, snake, snake.facing);
}

export function fireStream(world, foe, angle) {
  fireShot(world, foe, angle, hasten(world, foe, { kind: 'stream', speed: SNAKE_SHOT_SPEED }));
}

// Lie in the grass until he comes near or cuts it, then strike as new.
function wait(world, snake) {
  const { puppy } = world;
  snake.hidden = isInGrass(world, snake) && distanceBetween(snake, puppy) > SNAKE_ROUSE_RANGE;
  snake.course = angleTo(snake, puppy);
  snake.age = 0;
}

// Leave after a bump, or it plows him along forever.
function turnTail({ puppy }, snake) {
  snake.course = angleTo(puppy, snake);
}

function steer(snake, puppy, elapsed) {
  const turn = turnBetween(snake.course, angleTo(snake, puppy));
  snake.course += approach(0, turn, SNAKE_TURN_SPEED * elapsed);
}

function slither({ level }, snake, elapsed) {
  snake.facing = snake.course + sin(snake.age * SNAKE_WEAVE_RATE) * SNAKE_WEAVE_ANGLE;
  Object.assign(snake, keepInside(level, spotToward(snake, snake.facing, SNAKE_SPEED * elapsed)));
  if (isAtWall(level, snake) && snake.x * sin(snake.course) > 0) snake.course = -snake.course;
  if (snake.y === 0 && cos(snake.course) < 0) snake.course = (sin(snake.course) < 0 ? -1 : 1) * (Math.PI / 2);
}
