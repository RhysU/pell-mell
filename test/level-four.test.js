import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DANGLE_TIME, ENDING_TIME, FENCE_LINE, LOB_TIME, LOWER_TIME, MAX_HEALTH, MAX_POKINESS, TICK, TICK_RATE, YANK_TIME,
} from '../src/logic/config.js';
import { launch } from '../src/logic/geometry.js';
import { dropLob, lob } from '../src/logic/lobs.js';
import { headOf, phaseOf } from '../src/logic/mother.js';
import { createWorld, stepWorld } from '../src/logic/world.js';
import { cuesOf } from '../src/sound/cues.js';
import { hold, hushPuppy, IDLE, movePuppy } from './helpers.js';

const FAR = { x: 0, y: 20 };

// Hold her fire, so only the test acts.
function calmWorld(options = {}) {
  const world = createWorld({ seed: 1, level: 4, ...options });
  calm(world);
  return world;
}

function calm({ mother, ...world }) {
  hushPuppy(world);
  Object.assign(mother, { flingClock: 1e6, dropClock: 1e6 });
}

function barkAtHead(world) {
  world.barks.push(launch(headOf(world.mother), 0, 0));
  stepWorld(world, IDLE);
}

function untilDangle(world) {
  while (world.mother.act !== 'dangle') barkAtHead(world);
}

function takeHeart(world) {
  movePuppy(world, FAR);
  untilDangle(world);
  hold(world, IDLE, LOWER_TIME + TICK);
  movePuppy(world, world.mother.heart);
  stepWorld(world, IDLE);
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

test('a dropped blanket covers him only if he stays', () => {
  const blanketedAt = (x) => {
    const world = calmWorld();
    dropLob(world, 'blanket', world.puppy);
    movePuppy(world, { x, y: world.puppy.y });
    hold(world, IDLE, LOB_TIME + TICK);
    return world.puppy.blanketed;
  };
  assert.equal(blanketedAt(0), true);
  assert.equal(blanketedAt(3), false);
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
