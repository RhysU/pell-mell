import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  APPROACH_ANGLE,
  APPROACH_DISTANCE,
  CREAM_TIME,
  DESSERT_RANGE,
  ENCORE_CHANCE,
  FAST_SCALE,
  HIT_DAMAGE,
  LETTER_POKINESS,
  LETTER_TIME,
  LIVES,
  LULL_TIME,
  MAX_HEALTH,
  MIRE_SHARE,
  PATCHES,
  PROWL_TIME,
  RUN_SPEED,
  SANCTUARY_RADIUS,
  SEED_COUNT,
  SHOVE_TIME,
  SIBLING_RADIUS,
  SLOW_SCALE,
  SPLAT_RADIUS,
  TICK,
  TURN_SPEED,
  WALK_SPEED,
  WIN_TIME,
} from '../src/logic/config.js';
import { ARMS } from '../src/logic/arms.js';
import { shovePuppy } from '../src/logic/hindrance.js';
import { lob } from '../src/logic/lobs.js';
import { angleTo, distanceBetween, placeAt, spotToward, turnBetween } from '../src/logic/geometry.js';
import { LEVELS } from '../src/logic/levels.js';
import { dessertSpot, goalOf } from '../src/logic/path.js';
import { stepPuppy } from '../src/logic/puppy.js';
import { sibling as PROWLER } from '../src/logic/sibling.js';
import { createSnake } from '../src/logic/snake.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { addShot, assertClose, FORWARD, hold, hushPuppy, IDLE, movePuppy, POKY, quietWorld, RIGHT } from './helpers.js';

const LULL = LULL_TIME + 2 * TICK;

function fell(world) {
  world.puppy.health = 1;
  world.puppy.grace = 0;
  addShot(world, world.puppy);
  stepWorld(world, IDLE);
}

// Begin once the boss has run up.
function bossWorld(level = 1) {
  const world = createWorld({ seed: 1, boss: true, level });
  hushPuppy(world);
  while (world.foes[0].phase === 'approach') stepWorld(world, IDLE);
  return { world, sibling: world.foes[0], goal: goalOf(world.level) };
}

test('a fall costs a life, pauses, and starts the level over', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  world.puppy.pokiness = 60;
  fell(world);
  assert.equal(world.lives, LIVES - 1);
  hold(world, FORWARD, LULL_TIME / 2);
  assert.equal(world.puppy.y, 50);
  hold(world, IDLE, LULL_TIME / 2 + TICK);
  assert.deepEqual([world.puppy.y, world.progress, world.puppy.health], [0, 0, MAX_HEALTH]);
  assert.ok(world.puppy.pokiness >= 60);
  assert.deepEqual([world.foes, world.shots], [[], []]);
});

test('nothing moves after a fall', () => {
  const world = createWorld({ seed: 1, boss: true });
  hold(world, { ...FORWARD, turn: 1 }, 5);
  assert.ok(world.foes.length > 0);
  fell(world);
  const places = () => [world.puppy, ...world.foes, ...world.shots, ...world.barks, ...world.lobs].map(({ x, y }) => [x, y]);
  const before = places();
  hold(world, FORWARD, LULL_TIME / 2);
  assert.deepEqual(places(), before);
});

test('a thumb held on Poky through a fall spends nothing', () => {
  const world = quietWorld();
  fell(world);
  world.puppy.tapped = true;
  hold(world, { ...IDLE, poky: true }, LULL);
  assert.equal(world.slow, false);
});

test('the last fall ends the run', () => {
  const world = quietWorld();
  for (let life = 0; life < LIVES; life += 1) {
    assert.equal(world.over, false);
    fell(world);
    hold(world, IDLE, LULL);
  }
  assert.deepEqual([world.lives, world.over, world.won], [0, true, false]);
});

test('the hilltop clears the field, heals him, and brings the boss', () => {
  const world = quietWorld();
  const goal = goalOf(world.level);
  movePuppy(world, { x: 0, y: goal - 0.05 });
  world.puppy.health = HIT_DAMAGE;
  const shot = addShot(world, { x: 3, y: goal });
  const snake = createSnake({ x: 0, y: goal + 9 }, world.puppy);
  world.foes.push(snake);
  hold(world, FORWARD, 0.2);
  assert.equal(world.atBoss, true);
  assert.equal(world.puppy.health, MAX_HEALTH);
  assert.deepEqual(world.foes.map(({ kind }) => kind), ['sibling']);
  assert.deepEqual(world.shots, []);
  assert.deepEqual([world.leaving.foes, world.leaving.shots], [[snake], [shot]]);
  assert.ok(world.leaving.age < 0.2);
});

test('a fall at the boss starts the fight over, not the level', () => {
  const { world, sibling, goal } = bossWorld();
  sibling.health = 5;
  hold(world, FORWARD, 0.5);
  fell(world);
  hold(world, IDLE, LULL);
  assert.equal(world.puppy.y, goal);
  assert.ok(world.foes[0].health > 5);
});

test('the hilltop is open on every side', () => {
  for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const { world } = bossWorld();
    world.puppy.facing = facing;
    const { x, y } = world.puppy;
    for (let tick = 0; tick < 3 / TICK; tick += 1) stepPuppy(world, FORWARD);
    assert.ok(Math.hypot(world.puppy.x - x, world.puppy.y - y) > 2.9 * WALK_SPEED);
  }
});

test('the boss heads off a puppy who runs away', () => {
  const { world, goal } = bossWorld();
  world.god = true;
  world.puppy.facing = Math.PI / 2;
  let farthest = 0;
  hold(world, { ...IDLE, forward: 1 }, 12, () => {
    farthest = Math.max(farthest, distanceBetween(world.puppy, world.foes[0]));
  });
  assert.ok(Math.hypot(world.puppy.x, world.puppy.y - goal) > 30);
  assert.ok(farthest < 25);
});

test('each boss starts off to the side, and runs up to circle him', () => {
  for (const level of Object.keys(LEVELS).filter((name) => LEVELS[name].siblings)) {
    const world = createWorld({ seed: 1, boss: true, god: true, level: Number(level) });
    for (const foe of world.foes) {
      assertClose(distanceBetween(foe, world.puppy), APPROACH_DISTANCE);
      assertClose(Math.abs(angleTo(world.puppy, foe)), APPROACH_ANGLE);
    }
    while (world.foes.some(({ phase }) => phase === 'approach')) stepWorld(world, FORWARD);
    assert.ok(world.tick * TICK < 4);
  }
});

test('a lone boss comes from either side, and a pair from both', () => {
  const sidesOf = (level, seed) => createWorld({ seed, boss: true, level }).foes.map(({ x }) => Math.sign(x));
  for (const level of [1, 2]) {
    assert.equal(new Set(Array.from({ length: 8 }, (_, seed) => sidesOf(level, seed)[0])).size, 2);
  }
  assert.deepEqual(sidesOf(3, 1), [-1, 1]);
});

test('the boss sets off across his aim, either way', () => {
  for (const level of Object.keys(LEVELS).filter((name) => LEVELS[name].siblings)) {
    const sides = Array.from({ length: 8 }, (_, seed) => {
      const world = createWorld({ seed, boss: true, level: Number(level) });
      const [sibling] = world.foes;
      while (sibling.phase === 'approach') stepWorld(world, IDLE);
      const aim = angleTo(world.puppy, sibling);
      hold(world, IDLE, 0.5);
      const turn = turnBetween(aim, angleTo(world.puppy, sibling));
      assert.ok(Math.abs(turn) * distanceBetween(sibling, world.puppy) > SIBLING_RADIUS);
      return Math.sign(turn);
    });
    assert.equal(new Set(sides).size, 2);
  }
});

test('felling the boss wins the run', () => {
  const { world, sibling } = bossWorld();
  sibling.health = 1;
  world.barks.push({ x: sibling.x, y: sibling.y, vx: 0, vy: 0 });
  stepWorld(world, IDLE);
  assert.deepEqual([world.won, world.over], [true, false]);
  hold(world, IDLE, WIN_TIME + 2 * TICK);
  assert.deepEqual([world.lives, world.over], [LIVES, true]);
});

const WEAPONS = {
  1: ['approach', 'blanket', 'chase', 'cream', 'pounce', 'prowl', 'ring', 'strawberry', 'stream', 'volley'],
  2: ['approach', 'bowl', 'brace', 'charge', 'chase', 'dollop', 'fan', 'prowl', 'ring', 'spiral', 'volley'],
  3: ['approach', 'blanket', 'bowl', 'brace', 'bristle', 'charge', 'chase', 'dollop', 'fan', 'pounce', 'prowl', 'ring', 'volley'],
};

for (const [level, weapons] of Object.entries(WEAPONS)) {
  test(`the boss of level ${level} brings out every weapon`, () => {
    const seen = new Set();
    for (const seed of [1, 2, 3, 4]) {
      const world = createWorld({ seed, boss: true, god: true, level: Number(level) });
      hushPuppy(world);
      hold(world, IDLE, 40, () => {
        for (const { kind } of [...world.shots, ...world.lobs]) seen.add(kind);
        for (const { phase } of world.foes) seen.add(phase);
      });
    }
    assert.deepEqual([...seen].sort(), weapons);
  });
}

for (const [level, patterns] of Object.entries({ 1: ['stream', 'rings'], 2: ['fans', 'spiral'], 3: ['bristles', 'snaps'] })) {
  test(`the boss of level ${level} opens by shooting like either of its monsters`, () => {
    const openings = Array.from({ length: 12 }, (_, seed) => {
      const world = createWorld({ seed, boss: true, god: true, level: Number(level) });
      while (world.shots.length === 0) stepWorld(world, IDLE);
      return world.foes.find(({ attack }) => attack).attack;
    });
    assert.deepEqual(new Set(openings), new Set(patterns));
  });
}

test('a shove outlasts a nudge', () => {
  const { world, sibling, goal } = bossWorld(2);
  Object.assign(sibling, { x: 0, y: goal + 0.5, facing: Math.PI, phase: 'charge', clock: 0 });
  hold(world, IDLE, 1);
  assert.ok(goal - world.puppy.y > 4);
});

test('a shove tumbles him, deaf to steering and dumb, to face any way at all', () => {
  const facings = Array.from({ length: 40 }, (_, seed) => {
    const world = quietWorld({ seed });
    movePuppy(world, { x: 0, y: 50 });
    world.puppy.reload = 0;
    shovePuppy(world, { x: 0, y: 51 });
    hold(world, { ...FORWARD, turn: 1 }, SHOVE_TIME, () => assert.ok(world.barks.length === 0 || world.puppy.shoved === 0));
    assertClose(world.puppy.facing, world.puppy.tumble);
    assert.deepEqual([world.puppy.speed, world.puppy.health], [0, MAX_HEALTH]);
    hold(world, { ...FORWARD, turn: 1 }, 0.2);
    assert.ok(world.barks.length > 0 && world.puppy.speed > 0 && world.puppy.turnRate > 0);
    return world.puppy.facing;
  });
  assert.ok(Math.min(...facings) < -2 && Math.max(...facings) > 2);
});

test('a dollop leaves a mire without harm, and a bowl bursts without one', () => {
  const landed = (kind) => {
    const world = quietWorld();
    lob(world, kind, { x: 0, y: 8 }, { x: 0.9, y: 0 });
    while (world.lobs.length > 0) stepWorld(world, IDLE);
    return [world.puppy.health, world.patches.map((patch) => patch.kind), world.shots.length > 0];
  };
  assert.deepEqual(landed('dollop'), [MAX_HEALTH, ['mire'], false]);
  assert.deepEqual(landed('bowl'), [MAX_HEALTH - HIT_DAMAGE, [], true]);
});

test('the custard boss throws more bowls than dollops', () => {
  const { routine, volleys } = ARMS.shover;
  const thrown = { bowl: 0, dollop: 0 };
  for (const name of routine.filter((name) => volleys[name])) {
    const world = createWorld({ level: 2, boss: true });
    for (let index = 0; index < volleys[name].count; index += 1) volleys[name].launch(world, world.foes[0], index);
    for (const { kind } of world.lobs) thrown[kind] += 1;
  }
  assert.ok(thrown.bowl > thrown.dollop && thrown.dollop > 0);
});

test('the strawberry boss sprays cream for a tenth of his encores', () => {
  const { world, sibling } = bossWorld();
  const encore = ARMS.thrower.routine.indexOf('encore');
  const attacks = Array.from({ length: 4000 }, () => {
    Object.assign(sibling, { ...placeAt(spotToward(world.puppy, 0, 8)), phase: 'prowl', clock: PROWL_TIME, round: encore });
    PROWLER.step(world, sibling, TICK);
    return sibling.attack;
  });
  const share = attacks.filter((attack) => attack === 'cream').length / attacks.length;
  assert.ok(Math.abs(share - ENCORE_CHANCE) < 0.02);
});

test('he crawls in a mire, and turns as freely as ever', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  world.patches.push({ kind: 'mire', x: 0, y: 50, age: 0 });
  hold(world, { ...FORWARD, turn: 1 }, 0.5);
  assertClose(world.puppy.speed, MIRE_SHARE * WALK_SPEED);
  assert.equal(world.puppy.turnRate, TURN_SPEED);
});

test('a charge shoves him far without harm, and a step aside dodges it', () => {
  const chargeFrom = (x) => {
    const { world, sibling, goal } = bossWorld(2);
    Object.assign(sibling, { x, y: goal + 4, facing: Math.PI, phase: 'charge', clock: 0 });
    hold(world, IDLE, 1);
    return { moved: goal - world.puppy.y, health: world.puppy.health };
  };
  assert.ok(chargeFrom(0).moved > 4);
  assert.deepEqual([chargeFrom(0).health, chargeFrom(2).moved], [MAX_HEALTH, 0]);
});

test('a strawberry hurts where it lands, bursts, and leaves a slick for a while', () => {
  const world = quietWorld();
  lob(world, 'strawberry', { x: 0, y: 8 }, { x: 0, y: 0 });
  while (world.lobs.length > 0) stepWorld(world, IDLE);
  assert.equal(world.puppy.health, MAX_HEALTH - HIT_DAMAGE);
  assert.equal(world.puppy.hurtBy, 'strawberry');
  assert.ok(world.shots.length <= SEED_COUNT);
  assert.equal(world.patches.length, 1);
  hold(world, IDLE, PATCHES.slick.time + 0.1);
  assert.deepEqual(world.patches, []);
});

test('the boss spreads his strawberries, and no two slicks touch', () => {
  const { world, sibling } = bossWorld();
  world.god = true;
  const slicks = new Set();
  for (let round = 0; round < 2; round += 1) {
    Object.assign(sibling, { phase: 'volley', attack: 'berries', clock: 0, thrown: 0 });
    hold(world, IDLE, 3, () => world.patches.forEach((patch) => slicks.add(patch)));
  }
  assert.ok(slicks.size >= 3);
  for (const slick of slicks) {
    for (const other of slicks) assert.ok(slick === other || distanceBetween(slick, other) > 2 * PATCHES.slick.radius);
  }
});

test('no lob lands or spreads on the dessert, wherever he stands by it', () => {
  const radii = { strawberry: PATCHES.slick.radius, dollop: PATCHES.mire.radius, bowl: SPLAT_RADIUS };
  for (const [kind, radius] of Object.entries(radii)) {
    for (const aside of [0, 1, -4, 20]) {
      const world = quietWorld();
      const dessert = dessertSpot(world.level);
      lob(world, kind, { x: 0, y: 0 }, { x: aside, y: dessert.y });
      const { landX, landY } = world.lobs[0];
      const gap = distanceBetween({ x: landX, y: landY }, dessert);
      assertClose(gap, Math.max(Math.abs(aside), SANCTUARY_RADIUS + radius));
    }
  }
});

test('he senses the dessert as he nears it, and through the fight', () => {
  const world = quietWorld({ god: true });
  const { y } = dessertSpot(world.level);
  movePuppy(world, { x: 0, y: y - DESSERT_RANGE - 1 });
  stepWorld(world, IDLE);
  assert.equal(world.dessert, null);
  movePuppy(world, { x: 0, y: y - DESSERT_RANGE });
  hold(world, IDLE, 0.5);
  assertClose(world.dessert.age, 0.5);
  const { world: fight } = bossWorld();
  movePuppy(fight, { x: 50, y });
  stepWorld(fight, IDLE);
  assert.deepEqual([fight.dessert.x, fight.dessert.y], [0, y]);
});

test('shots still hurt him beside the dessert', () => {
  const { world } = bossWorld();
  const dessert = dessertSpot(world.level);
  movePuppy(world, dessert);
  addShot(world, { x: 0, y: dessert.y - 2 }, 0, 4);
  hold(world, IDLE, 1);
  assert.equal(world.puppy.health, MAX_HEALTH - HIT_DAMAGE);
});

function skidFrom(hindrance = {}) {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  hold(world, { ...IDLE, forward: 1 }, 0.5);
  Object.assign(world.puppy, { facing: Math.PI / 2, ...hindrance });
  world.patches.push({ kind: 'slick', x: world.puppy.x, y: world.puppy.y, age: 0 });
  const { y } = world.puppy;
  stepWorld(world, IDLE);
  return world.puppy.y - y;
}

test('a slick carries him the old way, whichever way he turns', () => {
  assertClose(skidFrom(), RUN_SPEED * TICK);
});

test('he glides clear across a slick without slowing, and barely steers', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 40 });
  hold(world, { ...IDLE, forward: 1 }, 0.5);
  world.patches.push({ kind: 'slick', x: 0, y: 48, age: 0 });
  hold(world, IDLE, 1);
  assertClose(world.puppy.speed, RUN_SPEED);
  world.puppy.facing = Math.PI / 2;
  hold(world, { ...IDLE, forward: 1 }, 0.5);
  assert.ok(world.puppy.course > 0 && world.puppy.course < 0.2);
});

test('a slick lets a standing puppy set off the way he faces', () => {
  const world = quietWorld();
  movePuppy(world, { x: 0, y: 50 });
  world.patches.push({ kind: 'slick', x: 0, y: 50, age: 0 });
  world.puppy.facing = Math.PI;
  hold(world, FORWARD, 0.2);
  assert.ok(world.puppy.y < 50);
});

test('one hindrance at a time', () => {
  assert.ok(Math.abs(skidFrom({ blanketed: true })) < 0.01);
  const world = quietWorld();
  addShot(world, world.puppy, 0, 0, 'cream');
  stepWorld(world, IDLE);
  assert.ok(world.puppy.cream > 0);
  addShot(world, world.puppy, 0, 0, 'blanket');
  stepWorld(world, IDLE);
  assert.deepEqual([world.puppy.blanketed, world.puppy.cream], [true, 0]);
  addShot(world, world.puppy, 0, 0, 'cream');
  stepWorld(world, IDLE);
  assert.equal(world.puppy.cream, 0);
  assert.equal(world.puppy.health, MAX_HEALTH);
});

function paceWith({ cream, slow }) {
  const world = quietWorld();
  Object.assign(world, { slow });
  Object.assign(world.puppy, { cream, pokiness: 50 });
  const shot = addShot(world, { x: 5, y: 10 }, 0, 1);
  stepWorld(world, FORWARD);
  return (shot.y - 10) / TICK;
}

test('cream speeds up the world, and Poky more than makes up for it', () => {
  assertClose(paceWith({ cream: 1, slow: false }), FAST_SCALE);
  assertClose(paceWith({ cream: 0, slow: true }), SLOW_SCALE);
  assertClose(paceWith({ cream: 1, slow: true }), FAST_SCALE * SLOW_SCALE);
});

test('cream and Poky each run their own time', () => {
  const world = quietWorld();
  world.puppy.pokiness = LETTER_POKINESS;
  addShot(world, world.puppy, 0, 0, 'cream');
  stepWorld(world, POKY);
  hold(world, IDLE, CREAM_TIME + TICK);
  assert.deepEqual([world.puppy.cream, world.slow], [0, true]);
  hold(world, IDLE, LETTER_TIME);
  assert.equal(world.slow, false);
});

test('a blanket muffles his barks until he throws it off', () => {
  const world = quietWorld();
  Object.assign(world.puppy, { blanketed: true, reload: 0 });
  hold(world, IDLE, 1);
  assert.deepEqual(world.barks, []);
  world.puppy.blanketed = false;
  stepWorld(world, IDLE);
  assert.equal(world.barks.length, 1);
});

test('the cream wears off before the next blanket flies', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const world = createWorld({ seed, boss: true, god: true });
    hushPuppy(world);
    hold(world, RIGHT, 40, () => {
      const isFlying = world.shots.some(({ kind }) => kind === 'blanket');
      assert.ok(!(isFlying && world.puppy.cream > 0), `seed ${seed}`);
    });
  }
});

test('one full turn throws off the blanket, and wobbling does not', () => {
  const world = quietWorld();
  addShot(world, world.puppy, 0, 0, 'blanket');
  hold(world, RIGHT, 1);
  hold(world, { ...RIGHT, turn: -1 }, 2);
  assert.equal(world.puppy.blanketed, true);
  const { facing, spun } = world.puppy;
  while (world.puppy.blanketed) stepWorld(world, RIGHT);
  assert.ok(Math.abs(world.puppy.facing - facing + spun - 2 * Math.PI) < TURN_SPEED * TICK + 1e-9);
});

for (const level of Object.keys(LEVELS)) {
  test(`no foe of level ${level} gets behind the first fence`, () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const world = createWorld({ seed, level: Number(level), god: true });
      hushPuppy(world);
      hold(world, IDLE, 20, () => {
        const nearest = Math.min(...world.foes.flatMap(({ y, landY = y }) => [y, landY]));
        assert.ok(nearest >= 0, `seed ${seed}`);
      });
    }
  });
}
