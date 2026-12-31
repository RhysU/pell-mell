import {
  CORRIDOR_HALF_WIDTH,
  SNAKE_HEALTH,
  SNAKE_NEAR_RANGE,
  SNAKE_RADIUS,
  SNAKE_SHOT_GAP,
  SNAKE_SHOT_SPEED,
  SNAKE_SPEED,
  SNAKE_TURN_SPEED,
  SNAKE_WEAVE_ANGLE,
  SNAKE_WEAVE_RATE,
} from './config.js';
import {
  angleTo,
  approach,
  clampToCorridor,
  distanceBetween,
  placeAt,
  turnBetween,
} from './geometry.js';
import { fireShot } from './shots.js';
import { cos, sin } from './trig.js';

export const snake = {
  radius: SNAKE_RADIUS,
  isInReach: () => true,
  step,
  bump: turnTail,
};

// The snake weaves its facing about its course.
export function createSnake(spot, puppy) {
  const course = angleTo(spot, puppy);
  return {
    kind: 'snake',
    ...placeAt(spot),
    facing: course,
    course,
    health: SNAKE_HEALTH,
    age: 0,
    hurt: 0,
    reload: SNAKE_SHOT_GAP,
  };
}

function step(world, snake, elapsed) {
  // Slither straight on when near, or it circles him forever.
  const near = distanceBetween(snake, world.puppy) < SNAKE_NEAR_RANGE;
  if (!near) steer(snake, world.puppy, elapsed);
  slither(snake, elapsed);
  snake.reload = Math.max(0, snake.reload - elapsed);
  if (near || snake.reload > 0) return;
  snake.reload = SNAKE_SHOT_GAP;
  fireShot(world, snake, snake.facing, SNAKE_SHOT_SPEED);
}

// Leave after a bump, or it plows him along forever.
function turnTail(snake, puppy) {
  snake.course = angleTo(puppy, snake);
}

function steer(snake, puppy, elapsed) {
  const turn = turnBetween(snake.course, angleTo(snake, puppy));
  snake.course += approach(0, turn, SNAKE_TURN_SPEED * elapsed);
}

function slither(snake, elapsed) {
  snake.facing = snake.course + sin(snake.age * SNAKE_WEAVE_RATE) * SNAKE_WEAVE_ANGLE;
  snake.x = clampToCorridor(snake.x + sin(snake.facing) * SNAKE_SPEED * elapsed);
  snake.y += cos(snake.facing) * SNAKE_SPEED * elapsed;
  if (isAtWall(snake)) snake.course = -snake.course;
}

function isAtWall({ x, course }) {
  return Math.abs(x) === CORRIDOR_HALF_WIDTH && x * sin(course) > 0;
}
