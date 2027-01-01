export const TICK_RATE = 60;
export const TICK = 1 / TICK_RATE;

export const LIVES = 3;
export const LULL_TIME = 1.5;

// Open ground has a limit, too far to meet.
export const OPEN_REACH = 100;

// Buttons and slides report shares of full effect in this many steps.
export const INPUT_STEPS = 12;

export const WALK_SPEED = 4;
export const RUN_SPEED = 6;
export const WALK_SHARE = WALK_SPEED / RUN_SPEED;
export const WALK_ACCELERATION = 20;

export const TURN_SPEED = 2.8;
export const TURN_ACCELERATION = 8;
export const TURN_BRAKING = 16;

export const MAX_HEALTH = 100;
export const HIT_DAMAGE = 20;
export const GRACE_TIME = 0.7;
export const PUPPY_RADIUS = 0.35;
export const NUDGE_SPEED = 8;
export const PUSH_BRAKING = 30;

export const MAX_POKINESS = 100;
export const LETTER_POKINESS = MAX_POKINESS / 4;
export const LETTER_TIME = 3;
export const SLOW_SCALE = 0.15;
export const FAST_SCALE = 1 / SLOW_SCALE;
export const HIT_CHARGE = 30;
export const KILL_CHARGE = 8;
export const MISS_CHARGE = 2;
export const PROGRESS_CHARGE = 0.5;
export const MISS_RADIUS = 0.9;

export const BARK_GAP = 0.18;
export const BARK_SPEED = 16;
export const BARK_RANGE = 20;

export const FOE_SHOT_LIFE = 2.5;
// Shots from behind outrun him.
export const CHASE_SHOT = { speed: 9, life: 4.5 };
export const FOE_RANGE = 30;
export const HURT_TIME = 0.12;
export const PUFF_TIME = 0.35;
export const FADE_TIME = 0.8;

export const SNAKE_HEALTH = 1;
export const SNAKE_RADIUS = 0.38;
export const SNAKE_SPEED = 2;
export const SNAKE_TURN_SPEED = 1.6;
export const SNAKE_WEAVE_ANGLE = 0.5;
export const SNAKE_WEAVE_RATE = 4;
export const SNAKE_NEAR_RANGE = 2.5;
export const SNAKE_SHOT_GAP = 0.4;
export const SNAKE_SHOT_SPEED = 3.5;
export const SNAKE_ROUSE_RANGE = 8;

export const GRASSHOPPER_HEALTH = 1;
export const GRASSHOPPER_RADIUS = 0.45;
export const GRASSHOPPER_REACH_HEIGHT = 1;
export const LEAP_TIME = 1.6;
export const LEAP_HEIGHT = 3;
export const REST_TIME = 2;
export const LAND_NEAR = 3.5;
export const LAND_FAR = 6;
export const LAND_BEHIND_CHANCE = 0.5;
export const BURST_DELAY = 0.5;
export const BURST_COUNT = 12;
export const BURST_SPEED = 3;

export const FIRST_SPAWN_TIME = 1.5;
export const SNAKE_AHEAD_DISTANCE = 20;
export const SNAKE_BEHIND_DISTANCE = 13;
export const HIDDEN_DISTANCE = 15;
export const GRASSHOPPER_DISTANCE = 14;

// Quicken the foes once he stalls this long. Each step ahead wins back time.
export const PATIENCE = 4;
export const DAWDLE_TIME = 4;
export const MAX_HASTE = 9;
export const IDLE_PER_STEP = 2;
export const MAX_IDLE = PATIENCE + DAWDLE_TIME * (MAX_HASTE - 1);

export const SIBLING_HEALTH = 25;
export const SIBLING_RADIUS = 0.55;
export const SIBLING_REACH_HEIGHT = 0.85;
export const PROWL_SPEED = 3;
export const PROWL_TIME = 1.4;
export const PROWL_DISTANCE = 8;
export const BOSS_DISTANCE = 12;
export const CHASE_RANGE = 12;
export const CHASE_LEAD = 3.5;
export const MERCY_TIME = 4;
export const POUNCE_TIME = 1;
export const POUNCE_HEIGHT = 3;
export const CRUMB_COUNT = 12;
export const CRUMB_SPEED = 3.5;

export const BERRY_COUNT = 3;
export const BERRY_GAP = 0.45;
export const BERRY_TIME = 1.3;
export const BERRY_HEIGHT = 4;
export const BERRY_SCATTER = 4;
export const SPLAT_RADIUS = 1;
export const SEED_COUNT = 7;
export const SEED_SPEED = 3;
export const PATCH_RADIUS = 2;
export const PATCH_TIME = 6;
export const SLICK_GRIP = 0.12;
export const SLICK_TURN_SPEED = 0.5;

export const CREAM_COUNT = 9;
export const CREAM_GAP = 0.08;
export const CREAM_FAN = 1.2;
export const CREAM_SPEED = 5;
export const CREAM_RADIUS = 0.15;
export const CREAM_TIME = 1.5;

export const BLANKET_WINDUP = 0.7;
export const BLANKET_SPEED = 6;
export const BLANKET_RADIUS = 0.8;
