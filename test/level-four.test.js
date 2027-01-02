import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCaterpillar } from '../src/logic/caterpillar.js';
import {
  BEAT_GAP,
  DANGLE_TIME,
  DROP_SCATTER,
  ENDING_TIME,
  FENCE_LINE,
  FLING_FAR,
  FLING_NEAR,
  HURL_TIME,
  HUSH_RANGE,
  LOB_TIME,
  LOOM_SWING,
  LOWER_TIME,
  LUNGE_DEPTH,
  MAX_HEALTH,
  MAX_POKINESS,
  READ_TIME,
  STRING_HEIGHT,
  TICK,
  TICK_RATE,
  YANK_TIME,
} from '../src/logic/config.js';
import { distanceBetween, launch } from '../src/logic/geometry.js';
import { lob } from '../src/logic/lobs.js';
import { headOf, phaseOf, scoldingOf } from '../src/logic/mother.js';
import { goalOf } from '../src/logic/path.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { cuesOf } from '../src/sound/cues.js';
import { hold, hushPuppy, IDLE, movePuppy } from './helpers.js';

const FAR = { x: 0, y: 20 };

// Hold her fire, and keep her at the fence, so only the test acts.
function calmWorld(options = {}) {
  const world = createWorld({ seed: 1, level: 4, ...options });
  calm(world);
  return world;
}

function calm({ mother, ...world }) {
  hushPuppy(world);
  Object.assign(mother, { flingClock: 1e6, dropClock: 1e6, withdrawn: true });
}

function barkAtHead(world) {
  world.barks.push(launch(headOf(world.mother), 0, 0));
  stepWorld(world, IDLE);
}

function untilDangle(world) {
  world.mother.withdrawn = true;
  while (world.mother.act !== 'dangle') barkAtHead(world);
}

function fellOne(world) {
  const spot = { x: 5, y: 12 };
  world.foes.push({ ...createCaterpillar(world, spot), health: 1 });
  world.barks.push(launch(spot, 0, 0));
  stepWorld(world, IDLE);
}

function takeHeart(world) {
  movePuppy(world, FAR);
  untilDangle(world);
  hold(world, IDLE, LOWER_TIME + TICK);
  movePuppy(world, world.mother.heart);
  stepWorld(world, IDLE);
}

function readSign(world) {
  while (world.mother.scold > 0) stepWorld(world, IDLE);
}

test('the fight starts at her fence with Pokiness full', () => {
  const { atBoss, puppy, foes, mother } = createWorld({ seed: 1, level: 4 });
  assert.deepEqual([atBoss, puppy.facing, puppy.pokiness, foes, mother.hearts], [true, Math.PI, MAX_POKINESS, [], 0]);
});

test('she dangles the heart only once her shadow is barked down', () => {
  const world = calmWorld();
  hold(world, IDLE, 5);
  assert.equal(world.mother.heart, null);
  for (let bark = 0; bark < phaseOf(world).health; bark += 1) {
    assert.equal(world.mother.act, 'guard');
    barkAtHead(world);
    assert.deepEqual(cuesOf(world), ['tick']);
  }
  assert.equal(world.mother.act, 'dangle');
});

test('her shadow paces across his aim', () => {
  const world = calmWorld();
  const places = [];
  hold(world, IDLE, 10, () => places.push(world.mother.x - world.puppy.x));
  assert.ok(Math.min(...places) < -LOOM_SWING / 2 && Math.max(...places) > LOOM_SWING / 2);
});

test('she lunges at him and draws back', () => {
  const world = calmWorld();
  const { reach } = phaseOf(world);
  const places = [];
  hold(world, IDLE, 5);
  hold(world, IDLE, 10, () => places.push(world.mother.reach - reach));
  assert.ok(Math.min(...places) < -LUNGE_DEPTH / 2 && Math.max(...places) > LUNGE_DEPTH / 2);
});

test('she slips away once in each phase, until he fells enough monsters', () => {
  for (const hearts of [0, 1, 2]) {
    const world = calmWorld({ god: true });
    const { mother } = world;
    mother.hearts = hearts;
    const { fells, health } = phaseOf(world);
    Object.assign(mother, { withdrawn: false, health, fullHealth: health });
    while (mother.act === 'guard') barkAtHead(world);
    assert.ok(mother.health >= health / 2 - 1);
    hold(world, IDLE, 5);
    assert.deepEqual([mother.act, mother.reach], ['away', FENCE_LINE]);
    for (let felled = 0; felled < fells; felled += 1) {
      assert.equal(mother.act, 'away');
      fellOne(world);
    }
    hold(world, IDLE, 2 * TICK);
    assert.equal(mother.act, 'guard');
    while (mother.act === 'guard') barkAtHead(world);
    assert.equal(mother.act, 'dangle');
  }
});

test('a bark that misses her shadow flies on', () => {
  const world = calmWorld();
  const { health } = world.mother;
  world.barks.push(launch({ x: 8, y: 10 }, 0, 0));
  stepWorld(world, IDLE);
  assert.deepEqual([world.mother.health, world.barks.length], [health, 1]);
});

test('she teases him once in the first phase', () => {
  const world = calmWorld({ god: true });
  takeHeart(world);
  assert.deepEqual([world.mother.hearts, world.mother.act], [0, 'yank']);
  hold(world, IDLE, YANK_TIME + TICK);
  assert.deepEqual([world.mother.act, world.mother.heart], ['guard', null]);
  assert.ok(world.mother.health < phaseOf(world).health);
  takeHeart(world);
  assert.equal(world.mother.hearts, 1);
});

test('she snatches back a heart he leaves too long', () => {
  const world = calmWorld({ god: true });
  movePuppy(world, FAR);
  untilDangle(world);
  hold(world, IDLE, DANGLE_TIME + TICK);
  assert.equal(world.mother.act, 'yank');
});

// Gather each lob as she throws it, and clear the yard to make room for more.
function thrownOver(world, seconds) {
  const thrown = new Map();
  hold(world, IDLE, seconds, () => {
    for (const one of world.lobs) if (!thrown.has(one)) thrown.set(one, world.tick * TICK);
    world.foes = [];
  });
  return thrown;
}

test('she flings every monster of the phase, one per gap, from the fence to around him', () => {
  for (const hearts of [0, 1, 2]) {
    const world = calmWorld({ god: true });
    Object.assign(world.mother, { hearts, flingClock: 0 });
    movePuppy(world, FAR);
    const { flung, flingGap } = phaseOf(world);
    const thrown = thrownOver(world, 40);
    const times = [...thrown.values()];
    times.slice(1).forEach((time, index) => assert.ok(Math.abs(time - times[index] - flingGap) < 2 * TICK));
    assert.deepEqual(new Set([...thrown.keys()].map(({ kind }) => kind)), new Set(flung));
    for (const { fromY, landX, landY } of thrown.keys()) {
      const distance = distanceBetween({ x: landX, y: landY }, FAR);
      assert.equal(fromY, FENCE_LINE);
      assert.ok(distance > FLING_NEAR - 1e-9 && distance < FLING_FAR + 1e-9);
    }
  }
});

test('she flings no more than the yard may hold', () => {
  const world = calmWorld({ god: true });
  world.mother.flingClock = 0;
  movePuppy(world, FAR);
  const { maxFoes } = phaseOf(world);
  let most = 0;
  hold(world, IDLE, 20, () => { most = Math.max(most, world.foes.length + world.lobs.length); });
  assert.equal(most, maxFoes);
});

test('she drops bowls all around him', () => {
  const world = calmWorld({ god: true });
  Object.assign(world.mother, { hearts: 2, dropClock: 0 });
  movePuppy(world, FAR);
  const bowls = [...thrownOver(world, 4).keys()];
  const distances = bowls.map(({ landX, landY }) => distanceBetween({ x: landX, y: landY }, FAR));
  assert.ok(bowls.every(({ kind }) => kind === 'empty'));
  assert.ok(distances.every((distance) => distance <= DROP_SCATTER + 1e-9));
  assert.ok(distances.some((distance) => distance > DROP_SCATTER / 2));
});

test('she throws a blanket from the fence, and it covers him only if he stays', () => {
  const blanketedAt = (x) => {
    const world = calmWorld({ god: true });
    Object.assign(world.mother, { hearts: 1, dropClock: 0 });
    movePuppy(world, FAR);
    stepWorld(world, IDLE);
    const [{ kind, from, life }] = world.shots;
    assert.deepEqual([kind, from], ['blanket', 'mother']);
    world.mother.dropClock = 1e6;
    movePuppy(world, { ...FAR, x });
    let covered = false;
    hold(world, IDLE, life + TICK, () => { covered ||= world.puppy.blanketed; });
    assert.deepEqual(world.shots, []);
    return covered;
  };
  assert.equal(blanketedAt(0), true);
  assert.equal(blanketedAt(60), false);
});

test('the heart swings both ways behind her shadow, and beats out a ring of shots per gap', () => {
  for (const hearts of [0, 1, 2]) {
    const world = calmWorld({ god: true });
    world.mother.hearts = hearts;
    movePuppy(world, FAR);
    untilDangle(world);
    const { swing, beat } = phaseOf(world);
    const sways = [];
    const fired = new Set();
    hold(world, IDLE, DANGLE_TIME - 2 * TICK, () => {
      const { heart } = world.mother;
      const head = headOf(world.mother);
      sways.push(heart.x - head.x);
      assert.ok(heart.y < head.y + swing.depth);
      for (const shot of world.shots) fired.add(shot);
    });
    assert.ok(Math.min(...sways) < -swing.width / 2 && Math.max(...sways) > swing.width / 2);
    assert.equal(fired.size, Math.floor(DANGLE_TIME / BEAT_GAP) * beat);
  }
});

test('the heart holds its fire while he is near', () => {
  const world = calmWorld({ god: true });
  world.mother.teased = true;
  movePuppy(world, FAR);
  untilDangle(world);
  hold(world, IDLE, LOWER_TIME, () => {
    const { x, y } = world.mother.heart;
    movePuppy(world, { x, y: y + HUSH_RANGE - 1 });
  });
  for (let gap = 0; gap < 2; gap += 1) {
    hold(world, IDLE, BEAT_GAP, () => {
      const { x, y } = world.mother.heart;
      movePuppy(world, { x, y: y + HUSH_RANGE - 1 });
      assert.equal(world.shots.length, 0);
    });
  }
  assert.equal(world.mother.act, 'dangle');
});

test('each heart tumbles him back to the start, then lets him read her new sign', () => {
  for (const hearts of [0, 1, 2]) {
    const world = calmWorld({ god: true });
    Object.assign(world.mother, { hearts, teased: true });
    world.puppy.blanketed = true;
    takeHeart(world);
    const { puppy } = world;
    const input = { ...IDLE, forward: 1, turn: 1 };
    assert.ok(!puppy.blanketed);
    hold(world, input, HURL_TIME - 2 * TICK, () => {
      assert.ok(puppy.y > puppy.lastY && puppy.shoved > 0);
      assert.deepEqual([world.barks, world.lobs, cuesOf(world)], [[], [], []]);
    });
    hold(world, input, 4 * TICK);
    assert.deepEqual([puppy.x, puppy.y, puppy.facing, puppy.shoved], [0, goalOf(world.level), Math.PI, 0]);
    assert.equal(world.won, hearts === 2);
    hold(world, input, READ_TIME / 2);
    assert.equal(puppy.y, goalOf(world.level));
  }
});

test('she takes her scoldings in turn', () => {
  const world = calmWorld();
  const heard = [1, 2, 3].map((hearts) => {
    world.mother.hearts = hearts;
    return scoldingOf(world);
  });
  const [first, second] = world.level.scoldings;
  assert.deepEqual(heard, [first, second, first]);
});

test('she snatches the heart straight up', () => {
  const world = calmWorld({ god: true });
  takeHeart(world);
  const { heart } = world.mother;
  const { x, y } = heart;
  hold(world, IDLE, YANK_TIME - 2 * TICK, () => {
    assert.deepEqual([heart.x, heart.y], [x, y]);
    assert.ok(heart.height > heart.lastHeight);
  });
  assert.ok(heart.height > 0.8 * STRING_HEIGHT && heart.height < STRING_HEIGHT);
});

test('a heart heals him, clears the yard, and grows her shadow', () => {
  const world = calmWorld({ god: true });
  const { reach } = phaseOf(world);
  world.mother.teased = true;
  world.puppy.health = 20;
  lob(world, 'caterpillar', FAR, { x: 12, y: 20 });
  hold(world, IDLE, LOB_TIME + TICK);
  assert.equal(world.foes.length, 1);
  takeHeart(world);
  assert.deepEqual([world.puppy.health, world.foes, world.shots], [MAX_HEALTH, [], []]);
  assert.ok(phaseOf(world).reach > reach);
});

test('a fall keeps his hearts, and a new game does not', () => {
  const world = calmWorld({ god: true });
  world.mother.teased = true;
  takeHeart(world);
  readSign(world);
  world.puppy.health = 0;
  hold(world, IDLE, 2);
  const { lives, lull, mother, puppy } = world;
  assert.deepEqual([lives, lull, mother.hearts, mother.act, puppy.health], [2, 0, 1, 'guard', MAX_HEALTH]);
  assert.equal(calmWorld({ boss: true }).mother.hearts, 0);
});

test('the third heart ends in silence', () => {
  const world = calmWorld({ god: true });
  world.mother.teased = true;
  for (let heart = 1; heart <= 3; heart += 1) {
    takeHeart(world);
    assert.equal(world.mother.hearts, heart);
    readSign(world);
    calm(world);
  }
  assert.ok(world.won && !world.over);
  hold(world, IDLE, ENDING_TIME - 1, () => {
    assert.deepEqual([world.foes, world.shots, world.lobs, cuesOf(world)], [[], [], [], []]);
  });
  assert.equal(world.mother.reach, FENCE_LINE);
  hold(world, IDLE, 1 + TICK);
  assert.ok(world.over);
});

test('each thing she flings lands as itself', () => {
  for (const kind of ['snake', 'grasshopper', 'toad', 'spider', 'caterpillar', 'lizard']) {
    const world = calmWorld();
    lob(world, kind, { x: 0, y: FENCE_LINE }, { x: 4, y: 10 });
    hold(world, IDLE, LOB_TIME + TICK);
    assert.deepEqual(world.foes.map((foe) => foe.kind), [kind]);
    assert.equal(Boolean(world.foes[0].web), kind === 'spider');
  }
});

test('she holds her fire while he spins free', () => {
  const world = createWorld({ seed: 1, level: 4, god: true });
  Object.assign(world.puppy, { blanketed: true });
  hold(world, IDLE, 4);
  assert.deepEqual([world.lobs, world.foes], [[], []]);
});

test('he cannot pass her fence', () => {
  const world = createWorld({ seed: 1, level: 4, god: true });
  hold(world, { ...IDLE, forward: 1 }, 6, () => assert.ok(world.puppy.y >= 0));
  assert.ok(world.tick >= 6 * TICK_RATE);
});
