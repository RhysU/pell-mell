export const TICK_RATE = 60;
export const TICK = 1 / TICK_RATE;

export const LIVES = 3;
export const LULL_TIME = 1.5;
export const WIN_TIME = 3.5;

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
export const FAST_SCALE = 2;
export const HIT_CHARGE = 30;
export const KILL_CHARGE = 20;
export const MISS_CHARGE = 2;
export const PROGRESS_CHARGE = 0.1;
export const MISS_RADIUS = 0.9;

export const BARK_GAP = 0.18;
export const BARK_SPEED = 16;
export const BARK_RANGE = 20;

export const FOE_SHOT_LIFE = 2.5;
// Shots from behind outrun him.
export const CHASE_SHOT = { kind: 'chase', speed: 9, life: 4.5 };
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

export const CLUMP_RADIUS = 0.8;
export const CLUMP_SPREAD = 32;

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

// Quicken the foes again for each of these steps he strays from the path.
export const STRAY_STEP = 12;
export const MAX_STRAY_HASTE = 3;

export const SIBLING_RADIUS = 0.55;
export const SIBLING_REACH_HEIGHT = 0.85;
export const PROWL_SPEED = 4;
export const PROWL_SWING = { least: 0.8, most: 1.6 };
export const PROWL_TIME = 1.4;
export const PAIR_PROWL_TIME = 2.8;
export const PROWL_DISTANCE = 8;
// Start him off the side of a phone's screen, and run him in faster than the puppy flees.
export const APPROACH_DISTANCE = 20;
export const APPROACH_ANGLE = 1.1;
export const APPROACH_SPEED = 8;
// Give a pair a lane each, and the cook a wider circle than the bully.
export const LANE_ANGLE = 1;
export const COOK_DISTANCE = 9;
export const BULLY_DISTANCE = 6;
export const CHASE_RANGE = 12;
export const CHASE_LEAD = 3.5;
export const MERCY_TIME = 4;
export const POUNCE_TIME = 1;
export const POUNCE_HEIGHT = 3;
export const CRUMB_COUNT = 12;
export const CRUMB_SPEED = 3.5;

// The boss shoots like his level's monsters.
export const STREAM_COUNT = 12;
export const STREAM_GAP = 0.16;
export const STREAM_WEAVE = 0.9;
export const RINGS = 3;
export const RING_GAP = 0.6;
export const FANS = 4;
export const FAN_GAP = 0.5;

export const LOB_TIME = 1.3;
export const LOB_HEIGHT = 4;
export const LOB_SCATTER = 4;
export const DESSERT_BEYOND = 20;
export const DESSERT_RANGE = 30;
export const SANCTUARY_RADIUS = 3;
export const PATCHES = {
  slick: { radius: 6, time: 18 },
  mire: { radius: 2, time: 8 },
};

export const BERRY_COUNT = 3;
export const BERRY_GAP = 0.45;
export const BERRY_SPREAD = 15;
export const SPLAT_RADIUS = 1;
export const SEED_COUNT = 7;
export const SEED_SPEED = 3;
export const SLICK_PUSH = 1;

export const CREAM_COUNT = 6;
export const CREAM_WINDUP = 0.7;
export const CREAM_FAN = 1.2;
// Hang each puff this share of the way to him.
export const CREAM_REACH = { least: 0.3, most: 0.8 };
export const CREAM_OUT_TIME = 0.4;
export const CREAM_HANG_TIME = 0.7;
export const CREAM_LIFE = 2.9;
export const CREAM_GUST = 9;
export const CREAM_RADIUS = 0.15;
export const CREAM_TIME = 1.5;
// Spray cream again after this share of sprays.
export const ENCORE_CHANCE = 0.1;

export const BLANKET_WINDUP = 0.7;
export const BLANKET_SPEED = 6;
export const BLANKET_BOW = 1;
export const BLANKET_RADIUS = 0.8;

export const CUSTARDS = 4;
export const CUSTARD_GAP = 0.3;
export const MIRE_SHARE = 0.25;

export const BOWLS = 3;
export const BOWL_GAP = 0.6;
export const BOWL_COUNT = 12;
export const BOWL_SPEED = 3;

export const BRACE_TIME = 0.7;
export const CHARGE_SPEED = 9;
export const CHARGE_TIME = 2;
export const SHOVE_SPEED = 18;
export const SHOVE_TIME = 1;
export const HERD_TURN = 1.2;

export const PUDDINGS = 5;
export const PUDDING_GAP = 0.3;
export const PUDDING_BOWLS = 2;
export const SHED_ROWS = 2;
export const SHED_ROW_GAP = 0.6;
export const BOSS_SHED_SPEED = 2.5;
export const SNAPS = 2;
export const SNAP_GAP = 0.9;

export const TOAD_HEALTH = 1;
export const TOAD_RADIUS = 0.55;
export const TOAD_DISTANCE = 17;
export const TOAD_NEAR_RANGE = 5;
export const HOP_DISTANCE = 5;
export const HOP_HEIGHT = 1.5;
export const HOP_TIME = 0.7;
export const CROAK_RANGE = 12;
export const CROAK_GAP = 0.8;
export const CROAK_BEATS = 16;
export const CROAK_BEAT = 0.09;
export const CROAK_ARMS = 2;
export const CROAK_TURN = 0.2;
export const CROAK_LEAD = 0.5;
export const CROAK_SPEED = 3;
export const CROAK_LIFE = 3;

export const SPIDER_HEALTH = 2;
export const SPIDER_RADIUS = 0.5;
export const SPIDER_TURN_SPEED = 5;
export const SCURRY_DISTANCE = 11;
export const SCURRY_TIME = 1.2;
export const SCURRY_NEAR = 6;
export const SCURRY_FAR = 8;
export const SCURRY_VEER = { least: 0.2, most: 0.6 };
export const SPIT_GAP = 1.9;
export const SPIT_RANGE = 12;
export const SPIT_COUNT = 3;
export const SPIT_FAN = 0.9;
export const SPIT_SPEED = 3.5;

export const WEB_RADIUS = 0.3;
export const WEB_AHEAD = 1.3;
export const WEB_REACH = 5.5;
export const WEB_SLANT = 0.6;

export const CATERPILLAR_HEALTH = 3;
export const CATERPILLAR_RADIUS = 0.6;
export const CATERPILLAR_DISTANCE = 17;
export const CRAWL_SPEED = 1;
export const CRAWL_SLANT = 2;
export const SHED_GAP = 2.2;
export const SHED_RANGE = 15;
export const SHED_SLOTS = 9;
export const SHED_SPEED = 1.4;
// Bristles spread into a row, then hump along it like the caterpillar.
export const BRISTLE_SPACING = 1.1;
export const BRISTLE_DRAG = 2;
export const HUMP_RATE = 2.5;
export const HUMP_LAG = 0.8;
export const BRISTLE_LIFE = 7;

export const LIZARD_HEALTH = 1;
export const LIZARD_RADIUS = 0.5;
export const LIZARD_AHEAD_DISTANCE = 15;
export const LIZARD_BEHIND_DISTANCE = 12;
export const LIZARD_DISTANCE = 6;
export const LIZARD_BERTH = 0.9;
export const LIZARD_STOP_ANGLE = 0.3;
export const DART_SPEED = 9;
export const DART_LEAD = 0.6;
export const DART_TIME = 3;
export const SNAP_TIME = 0.6;
export const POISE_TIME = 2;
export const SNAP_COUNT = 5;
export const SNAP_FAN = 0.4;
export const SNAP_SPEED = 4.5;

// Mother stands beyond the fence, and only her shadow crosses it.
export const FENCE_LINE = -3.6;
export const SHADOW_RADIUS = 1.3;
export const SHADOW_GROWTH = 5;
export const LOOM_SPEED = 4;
export const LOOM_RATE = 0.8;
export const LOOM_SWING = 4;
export const LUNGE_RATE = 1.3;
export const LUNGE_DEPTH = 1.5;
export const FIRST_FLING_TIME = 1;
export const FLING_NEAR = 5;
export const FLING_FAR = 9;
export const DROP_HEIGHT = 12;
export const DROP_SCATTER = 5;
export const QUILT_SPEED = 9;
export const EMPTY_COUNT = 7;

export const HEART_RADIUS = 0.6;
export const STRING_HEIGHT = 12;
export const DANGLE_HEIGHT = 0.9;
export const LOWER_TIME = 0.7;
export const DANGLE_TIME = 9;
export const YANK_TIME = 0.6;
export const TEASE_RANGE = 3;
export const BEAT_GAP = 1.3;
export const BEAT_SPEED = 3;
export const HUSH_RANGE = 3;
export const HURL_TIME = 1.3;
export const READ_TIME = 0.9;

// End in silence. Count from the last heart.
export const RETREAT_TIME = 0.4;
export const RETREAT_SPEED = 3.2;
export const CIRCLE_TIME = 2;
export const TUCK_TIME = 7.8;
export const TUCKED_TIME = 9.2;
export const ENDING_TIME = 12;
