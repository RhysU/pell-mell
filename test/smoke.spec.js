import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { RUN_SPEED, TURN_SPEED, WALK_SPEED } from '../src/logic/config.js';
import { IDLE } from './helpers.js';

const world = (page) => page.evaluate(() => window.pellMell.run.world);
const curtain = (page) => page.locator('#curtain');
const message = (page) => page.locator('#message');
const puppy = async (page) => (await world(page)).puppy;

// Draw seed 1 on every visit, so each test repeats.
const open = async (page, query = '') => {
  await page.addInitScript(() => { crypto.getRandomValues = (values) => values.fill(1); });
  await page.goto(`./${query}`);
  await page.waitForFunction(() => window.pellMell);
};

// Tap Poky to begin, since it does nothing without a letter.
const begin = (page) => page.locator('[data-button=poky]').tap();

const start = async (page) => {
  const isWaiting = await page.evaluate(() => document.body.classList.contains('waiting'));
  await (isWaiting ? begin(page) : curtain(page).tap());
  await expect(curtain(page)).toBeHidden();
  await waitTicks(page, 5);
};

const waitTicks = async (page, count) => {
  const { tick } = await world(page);
  await page.waitForFunction((goal) => window.pellMell.run.world.tick >= goal, tick + count);
};

// Firefox leaves the phone's size in full screen, so measure each bar against its holder.
const widthOf = async (page, selector) => (await page.locator(selector).first().boundingBox()).width;

const waitFrames = (page, count) => page.evaluate(async (left) => {
  for (; left > 0; left -= 1) await new Promise(requestAnimationFrame);
}, count);

const expectPaused = async (page) => {
  await expect(message(page)).toHaveText('Tap to resume');
  await expect(page.locator('#choices')).toBeHidden();
  await expect(curtain(page)).toBeVisible();
  const { tick } = await world(page);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect((await world(page)).tick).toBe(tick);
};


// Play still ticks until this many are left before the puppy falls.
const playUntilLeft = (page, left) => page.evaluate(async ([left, idle]) => {
  const { createRun, stepRun } = await import(new URL('src/logic/run.js', location));
  const { run } = window.pellMell;
  const scout = createRun(run.options);
  while (!scout.world.over) stepRun(scout, idle);
  while (run.world.tick < scout.world.tick - left) stepRun(run, idle);
}, [left, IDLE]);

// Skip the pause after a win, which outlasts a wait on a slow machine.
const skipToEnd = (page) => page.evaluate(async (idle) => {
  const { stepRun } = await import(new URL('src/logic/run.js', location));
  const { run } = window.pellMell;
  while (!run.world.won) stepRun(run, idle);
  run.world.lull = 0.1;
}, IDLE);

const expectEnded = async (page) => {
  await expect(page.locator('#choices')).toBeVisible();
  await expect(message(page)).toHaveText('Tap to try again');
  expect((await world(page)).over).toBe(true);
};

const playToEnd = async (page) => {
  await open(page);
  await start(page);
  await playUntilLeft(page, 10);
  await expectEnded(page);
};

const recordingOf = (page) => page.evaluate(() => {
  const { options, inputs, checks } = window.pellMell.run;
  return { options, inputs, checks };
});

// Drive several fingers at once, in Chromium alone. Playwright's touchscreen can only tap.
const createFingers = async (page) => {
  const session = await page.context().newCDPSession(page);
  const points = new Map();
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  const middleOf = async (name) => {
    const box = await page.locator(`[data-button=${name}]`).boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const touch = async (type, id, spot) => {
    points.set(id, { id, ...spot });
    await send(type, [...points.values()]);
  };
  const place = async (type, id, name) => touch(type, id, await middleOf(name));
  return {
    pressAt: (id, x, y) => touch('touchStart', id, { x, y }),
    press: (id, name) => place('touchStart', id, name),
    slide: (id, dx, dy) => {
      const { x, y } = points.get(id);
      return touch('touchMove', id, { x: x + dx, y: y + dy });
    },
    lift: async () => {
      points.clear();
      await send('touchEnd', []);
    },
  };
};

const problems = [];

test.beforeEach(({ page }) => {
  problems.length = 0;
  // Firefox rejects whatever a page still awaits as it leaves.
  const note = (text) => text.includes('Navigated away from page') || problems.push(text);
  page.on('console', (message) => {
    if (message.type() === 'error') note(message.text());
  });
  page.on('pageerror', (error) => note(error.message));
  page.on('requestfailed', (request) => problems.push(request.url()));
  page.on('response', (response) => {
    if (!response.ok()) problems.push(`${response.status()} ${response.url()}`);
  });
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

test('loads, shows the build ID, and waits for a press', async ({ page }) => {
  await open(page);
  await expect(page.locator('#build')).toHaveText(/^[0-9a-f]{7}$/);
  await expect(message(page)).toBeHidden();
  expect((await world(page)).tick).toBe(0);
  await start(page);
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
});

test('every script, style, and image carries the build ID', async ({ page }) => {
  const addresses = [];
  page.on('request', (request) => {
    if (['script', 'stylesheet', 'image'].includes(request.resourceType())) addresses.push(request.url());
  });
  await open(page);
  const id = await page.locator('#build').textContent();
  expect(addresses.length).toBeGreaterThan(2);
  expect(addresses.filter((address) => !address.endsWith(`?v=${id}`))).toEqual([]);
});

test('holding forward walks and release stops', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.press(1, 'forward');
  await page.waitForFunction(() => window.pellMell.run.world.progress > 1);
  await fingers.lift();
  await page.waitForFunction(() => window.pellMell.run.world.puppy.speed === 0);
  const { y } = await puppy(page);
  await waitTicks(page, 20);
  expect((await puppy(page)).y).toBe(y);
});

test('two fingers walk and turn together', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.press(1, 'forward');
  await fingers.pressAt(2, 60, 660);
  await fingers.slide(2, 40, 0);
  await page.waitForFunction(() => {
    const { puppy, progress } = window.pellMell.run.world;
    return progress > 0.5 && puppy.facing > 0.3;
  });
  await expect(page.locator('.held')).toHaveCount(2);
  await fingers.lift();
  await expect(page.locator('.held')).toHaveCount(0);
});

test('a farther slide turns faster, and sliding back turns the other way', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  const settled = async (share) => page.waitForFunction(
    ([share, top]) => Math.abs(window.pellMell.run.world.puppy.turnRate - share * top) < 1e-9,
    [share, TURN_SPEED],
  );
  await fingers.pressAt(1, 60, 660);
  await settled(0);
  await fingers.slide(1, 40, 0);
  await settled(0.5);
  await fingers.slide(1, 100, 0);
  await settled(1);
  await fingers.slide(1, -140, 0);
  await settled(-1);
  await fingers.lift();
  await settled(0);
});

test('sliding up from forward runs, back down walks, and farther stops', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  const reach = (speed) => page.waitForFunction(
    (speed) => window.pellMell.run.world.puppy.speed === speed, speed);
  await fingers.press(1, 'forward');
  await reach(WALK_SPEED);
  await fingers.slide(1, 0, -100);
  await reach(RUN_SPEED);
  await fingers.slide(1, 0, 70);
  await reach(WALK_SPEED);
  await fingers.slide(1, 0, 80);
  await reach(0);
  await fingers.slide(1, 0, -20);
  await reach(WALK_SPEED);
  await fingers.lift();
  await reach(0);
});

test('a thumb below the buttons still presses one', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.pressAt(1, 40, 775);
  await expect(page.locator('.held')).toHaveAttribute('data-button', 'poky');
  await fingers.lift();
});

test('a two-thumb tap resumes one loop, which pauses', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectPaused(page);
  const fingers = await createFingers(page);
  await fingers.pressAt(1, 80, 400);
  await fingers.pressAt(2, 280, 400);
  await fingers.lift();
  await waitTicks(page, 5);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectPaused(page);
});

test('forward sits in the center, with Poky below', async ({ page }) => {
  await open(page);
  const boxes = await Promise.all(['forward', 'turn', 'poky']
    .map((name) => page.locator(`[data-button=${name}]`).boundingBox()));
  const [forward, turn, poky] = boxes;
  expect(forward.x + forward.width / 2).toBeCloseTo(180, 0);
  expect(turn.x).toBeLessThan(forward.x);
  expect(turn.width).toBe(poky.width);
  expect(poky.y).toBeGreaterThan(forward.y + forward.height);
});

test('a thumb past the right edge can turn', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.pressAt(1, 358, 690);
  await fingers.slide(1, -40, 0);
  await expect(page.locator('.held')).toHaveAttribute('data-button', 'turn');
  await fingers.lift();
});

const interruptions = {
  blur: () => window.dispatchEvent(new Event('blur')),
  hiding: () => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  },
  'leaving fullscreen': () => document.exitFullscreen(),
};

for (const [name, interrupt] of Object.entries(interruptions)) {
  test(`${name} pauses and drops held input until a tap`, { tag: '@chromium' }, async ({ page }) => {
    await open(page);
    await start(page);
    await page.waitForFunction(() => document.fullscreenElement);
    const fingers = await createFingers(page);
    await fingers.press(1, 'forward');
    await page.waitForFunction(() => window.pellMell.run.world.puppy.speed > 0);
    await page.evaluate(interrupt);
    await expectPaused(page);
    await expect(page.locator('.held')).toHaveCount(0);
    await fingers.lift();
    await expectPaused(page);
    await start(page);
    await page.waitForFunction(() => window.pellMell.run.world.puppy.speed === 0);
  });
}

test('back pauses without leaving, every time', async ({ page }) => {
  await open(page);
  const url = page.url();
  await page.evaluate(() => { window.sameDocument = true; });
  for (const round of [1, 2]) {
    await start(page);
    await page.goBack();
    await expectPaused(page);
    expect(page.url(), `round ${round}`).toBe(url);
    expect(await page.evaluate(() => window.sameDocument)).toBe(true);
  }
});

test('?god starts a run that cannot end', async ({ page }) => {
  await open(page, '?god');
  expect((await world(page)).god).toBe(true);
  await open(page);
  expect((await world(page)).god).toBe(false);
});

test.describe('on a sharp screen', () => {
  test.use({ deviceScaleFactor: 3 });

  test('the scene draws at twice its size', async ({ page }) => {
    await open(page);
    await start(page);
    const drawn = await page.locator('#game').evaluate((canvas) =>
      [canvas.width / canvas.clientWidth, canvas.height / canvas.clientHeight]);
    expect(drawn).toEqual([2, 2]);
  });
});

test('the hint points at the trail once it leaves view', async ({ page }) => {
  await open(page);
  const hintAt = (x, facing) => page.evaluate(([x, facing]) => {
    const { run, view } = window.pellMell;
    const world = structuredClone(run.world);
    Object.assign(world.puppy, { x, y: 50, facing, lastX: x, lastY: 50, lastFacing: facing });
    view.draw(world, 1);
    return view.trailHint()?.angle ?? null;
  }, [x, facing]);
  expect(await hintAt(0, 0)).toBeNull();
  expect(await hintAt(60, 0)).toBeLessThan(0);
  expect(await hintAt(-60, 0)).toBeGreaterThan(0);
  expect(await hintAt(60, Math.PI)).toBeGreaterThan(0);
});

test('the bridge arches, the hill climbs, and the shader agrees with the camera', async ({ page }) => {
  await open(page);
  const { heights, gaps } = await page.evaluate(async () => {
    const { ShaderChunk, MathUtils } = await import('three');
    const { createTerrain } = await import(new URL('src/view/terrain.js', location));
    const { level } = window.pellMell.run.world;
    const riseAt = createTerrain(level);
    // Run the shader's sum as a script, since the two share their syntax.
    const [, sum] = ShaderChunk.project_vertex.match(/mvPosition\.y \+= ([^;]+);/);
    const shaded = new Function('x', 'y', 'float', 'abs', 'smoothstep', `return ${sum};`);
    const smoothstep = (from, to, y) => MathUtils.smoothstep(y, from, to);
    const stretchOf = (name) => level.stretches.find(({ look }) => look === name);
    const along = ({ start, length }) => [0, 0.25, 0.5, 0.75, 1].map((share) => start + share * length);
    const heightsOf = (name) => along(stretchOf(name)).map((y) => riseAt(0, y));
    const spots = [-50, -20, 0, 5, 30].flatMap((x) => [0, 130, 150, 170, 200, 260, 320].map((y) => [x, y]));
    return {
      heights: { bridge: heightsOf('bridge'), hill: heightsOf('hill'), road: heightsOf('road') },
      gaps: spots.map(([x, y]) => Math.abs(riseAt(x, y) - shaded(x, y, Number, Math.abs, smoothstep))),
    };
  });
  const { bridge, hill, road } = heights;
  expect(road).toEqual([0, 0, 0, 0, 0]);
  expect(bridge).toEqual([0, bridge[1], Math.max(...bridge), bridge[1], 0]);
  expect(bridge[1]).toBeGreaterThan(0);
  expect(hill).toEqual([...new Set(hill)].sort((a, b) => a - b));
  expect(Math.max(...gaps)).toBeLessThan(1e-9);
});

test('the damage bar and Poky fill follow the world', async ({ page }) => {
  await open(page);
  await start(page);
  await page.evaluate(() => Object.assign(window.pellMell.run.world.puppy, { health: 40, pokiness: 50 }));
  const shareOf = async (selector) => (await widthOf(page, selector)) / (await widthOf(page, '#damage'));
  await expect.poll(() => shareOf('#health')).toBeCloseTo(0.4, 2);
  await expect.poll(() => shareOf('#lost')).toBeCloseTo(0.4, 2);
  const { width } = await page.locator('[data-button=poky]').boundingBox();
  const fill = await widthOf(page, '#pokiness');
  expect(fill / width).toBeGreaterThan(0.45);
  expect(fill / width).toBeLessThan(0.6);
  const bar = await page.locator('#damage').boundingBox();
  const pad = await page.locator('#pad').boundingBox();
  expect(bar.y + bar.height).toBeLessThanOrEqual(pad.y);
});

test('a tap on Poky spends one letter', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const lit = page.locator('[data-button=poky] .lit');
  await page.evaluate(() => { window.pellMell.run.world.puppy.pokiness = 62.5; });
  await expect(lit).toHaveCount(2);
  const fingers = await createFingers(page);
  await fingers.press(1, 'poky');
  await expect(page.locator('body')).toHaveClass(/slow/);
  await fingers.lift();
  await expect(page.locator('body')).toHaveClass(/slow/);
  await expect(page.locator('body')).not.toHaveClass(/slow/);
  await expect(lit).toHaveCount(1);
});

test('an eye marks a foe behind, above the controls', async ({ page }) => {
  await open(page, '?god');
  await start(page);
  await page.evaluate(async () => {
    const { createSnake } = await import(new URL('src/logic/snake.js', location));
    const { world } = window.pellMell.run;
    const { puppy } = world;
    puppy.y = 30;
    // Drop the barks in flight, since one would fell him.
    Object.assign(world, { spawnClock: 1e6, barks: [] });
    // Pin him in place, since he would crawl into view.
    const pin = (value) => ({ get: () => value, set: () => {} });
    const snake = createSnake({ puppy }, { x: 0, y: puppy.y - 20 });
    world.foes = [Object.defineProperties(snake, { x: pin(snake.x), y: pin(snake.y) })];
  });
  const eye = page.locator('.alert:not(#notice):visible');
  const controls = await page.locator('#controls').boundingBox();
  await expect(eye).toHaveCount(1);
  const { y, height } = await eye.boundingBox();
  expect(y).toBeGreaterThan(controls.y / 2);
  expect(y + height).toBeLessThanOrEqual(controls.y);
});

test('the first press starts, and already counts', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  const { y } = await puppy(page);
  const fingers = await createFingers(page);
  await fingers.press(0, 'forward');
  await waitTicks(page, 20);
  expect((await puppy(page)).y).toBeGreaterThan(y);
  await expect(curtain(page)).toBeHidden();
  await fingers.lift();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
});

test('he crawls in under the fence before play', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await begin(page);
  await expect(curtain(page)).toBeHidden();
  expect((await world(page)).tick).toBe(0);
  await waitTicks(page, 5);
});

test('he crawls in again on a retry', async ({ page }) => {
  await playToEnd(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await curtain(page).tap();
  await expect(curtain(page)).toBeHidden();
  await waitFrames(page, 5);
  expect((await world(page)).tick).toBe(0);
  await waitTicks(page, 5);
});

test('a key starts', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowUp');
  await expect(curtain(page)).toBeHidden();
});

test('keys run, turn, and spend a letter', async ({ page }) => {
  await open(page);
  await page.keyboard.down('KeyW');
  await page.waitForFunction((speed) => window.pellMell.run.world.puppy.speed === speed, RUN_SPEED);
  await page.keyboard.down('KeyD');
  await page.waitForFunction((rate) => window.pellMell.run.world.puppy.turnRate === rate, TURN_SPEED);
  await expect(page.locator('.held')).toHaveCount(2);
  await page.keyboard.up('KeyD');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction((rate) => window.pellMell.run.world.puppy.turnRate === rate, -TURN_SPEED);
  await page.evaluate(() => { window.pellMell.run.world.puppy.pokiness = 40; });
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.pellMell.run.world.slow);
  for (const key of ['KeyW', 'ArrowLeft', 'Space']) await page.keyboard.up(key);
  await expect(page.locator('.held')).toHaveCount(0);
});

test('a shortcut leaves him be', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Control+KeyD');
  await expect(page.locator('body')).toHaveClass(/waiting/);
});

test('Space resumes, and a held key does not', async ({ page }) => {
  await open(page);
  await start(page);
  await page.keyboard.down('Space');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.down('Space');
  await expectPaused(page);
  await page.keyboard.up('Space');
  await page.keyboard.press('Space');
  await expect(curtain(page)).toBeHidden();
  await waitTicks(page, 5);
});

test('keys replay and retry, but not just after the end', async ({ page }) => {
  await open(page);
  await start(page);
  await playUntilLeft(page, 10);
  await page.waitForFunction(() => document.querySelector('#curtain').inert);
  await page.keyboard.press('Space');
  await expectEnded(page);
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await page.locator('#replay').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#replaying')).toBeVisible();
  await playUntilLeft(page, 10);
  await expectEnded(page);
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await page.keyboard.press('Space');
  await expect(curtain(page)).toBeHidden();
  expect((await recordingOf(page)).options.seed).toBe(2);
});

const hintOn = (page, name) => page.locator(`[data-button=${name}]`)
  .evaluate((button) => getComputedStyle(button, '::after').content);

test('a phone shows no keys', async ({ page }) => {
  await open(page);
  expect(await hintOn(page, 'forward')).toBe('none');
});

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false });

  test('the buttons name their keys', async ({ page }) => {
    await open(page);
    expect(await hintOn(page, 'forward')).toBe('"W"');
    expect(await hintOn(page, 'poky')).toBe('"Space"');
  });

  test('a mouse runs and turns at once, and resumes', async ({ page }) => {
    await open(page);
    const { x, y, width, height } = await page.locator('[data-button=forward]').boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 100, y + height / 2 - 100);
    await page.waitForFunction(([speed, rate]) => {
      const { puppy } = window.pellMell.run.world;
      return puppy.speed === speed && puppy.turnRate === rate;
    }, [RUN_SPEED, TURN_SPEED]);
    await page.mouse.up();
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expectPaused(page);
    await message(page).click();
    await expect(curtain(page)).toBeHidden();
    await waitTicks(page, 5);
  });

  test('keys still start after a click on a volume', async ({ page }) => {
    await open(page);
    await page.locator('#music button').click();
    await page.keyboard.press('KeyW');
    await expect(curtain(page)).toBeHidden();
  });
});

test('a paw pats Poky until he first tries it in each life', { tag: '@chromium' }, async ({ page }) => {
  await open(page);
  await start(page);
  const paw = page.locator('#pat');
  const light = () => page.evaluate(() => { window.pellMell.run.world.puppy.pokiness = 40; });
  await expect(paw).toBeHidden();
  await light();
  await expect(paw).toBeVisible();
  const fingers = await createFingers(page);
  await fingers.press(0, 'poky');
  await expect(paw).toBeHidden();
  await fingers.lift();
  await light();
  await waitTicks(page, 60);
  await expect(paw).toBeHidden();
  await page.evaluate(() => { window.pellMell.run.world.puppy.health = 0; });
  await page.waitForFunction(() => window.pellMell.run.world.puppy.health > 0);
  await light();
  await expect(paw).toBeVisible();
});

test('the paw keeps clear of the link', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, '?level=4');
  await expect(page.locator('#pat')).toBeVisible();
  // Take the paw at its widest.
  await page.addStyleTag({ content: '#pat { animation: none !important; transform: scale(1.12); }' });
  const paw = await page.locator('#pat').boundingBox();
  expect(paw.x + paw.width).toBeLessThan((await page.locator('#source').boundingBox()).x);
});

test('the opening sign shows until he starts', async ({ page }) => {
  await open(page);
  await expect(page.locator('#sign')).toContainText('No desserts ever');
  await expect(page.locator('#sign')).toBeVisible();
  expect(await page.evaluate(() => document.fonts.check('700 16px Grandstander'))).toBe(true);
  await start(page);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('#sign')).toBeHidden();
});

test('the title card names the level until he starts', async ({ page }) => {
  for (const [level, name] of [[1, 'Level 1 of 3'], [3, 'Level 3 of 3'], [4, 'Final boss']]) {
    await open(page, `?level=${level}`);
    await expect(page.locator('#title h1')).toHaveText('Pell-Mell');
    await expect(page.locator('#title p')).toHaveText(name);
    await expect(page.locator('#title')).toBeVisible();
  }
  await start(page);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectPaused(page);
  await expect(page.locator('#title')).toBeHidden();
});

test('the title screen links to the repository without starting', async ({ page }) => {
  const address = 'https://github.com/RhysU/pell-mell';
  await page.route(address, (route) => route.fulfill({ contentType: 'text/html', body: 'Repository' }));
  await open(page);
  const source = page.locator('#source');
  await source.dispatchEvent('pointerdown');
  await expect(curtain(page)).toBeVisible();
  await source.tap();
  await page.waitForURL(address);
  await open(page);
  await start(page);
  await expect(source).toBeHidden();
});

test('the controls keep their place as the gesture bar goes', { tag: '@chromium' }, async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  const setInset = (bottom) => session.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom } });
  const top = async () => (await page.locator('#pad').boundingBox()).y;
  await setInset(24);
  await open(page);
  const waiting = await top();
  await setInset(0);
  await start(page);
  expect(await top()).toBe(waiting);
});

test('the controls stay phone-sized and centered on a larger screen', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await open(page);
  for (const id of ['#pad', '#volumes']) {
    const { x, width } = await page.locator(id).boundingBox();
    expect(width).toBe(430);
    expect(x + width / 2).toBe(590);
  }
});

test('the bar names the stretch and fills', async ({ page }) => {
  await open(page);
  await start(page);
  await expect(page.locator('#stretch')).toHaveText('Under the fence');
  await page.evaluate(() => { window.pellMell.run.world.puppy.y = 160; });
  await expect(page.locator('#stretch')).toHaveText('Over the bridge');
  const share = async () => (await widthOf(page, '#journey .track div')) / (await widthOf(page, '#journey .track'));
  expect(await share()).toBeGreaterThan(0.45);
  expect(await share()).toBeLessThan(0.65);
});

test('a fall costs a head', async ({ page }) => {
  await open(page);
  await start(page);
  await page.evaluate(() => { window.pellMell.run.world.puppy.health = 0; });
  await expect(page.locator('#banner')).toHaveText('2 lives left');
  await expect(page.locator('#lives .lost')).toHaveCount(1);
  await expect(page.locator('#banner')).toHaveText('');
});

test('?boss starts at the boss, and felling him wins the dessert', async ({ page }) => {
  await open(page, '?boss');
  await start(page);
  await expect(page.locator('#journey')).toHaveClass('boss');
  await page.evaluate(() => { window.pellMell.run.world.foes[0].health = 0; });
  await skipToEnd(page);
  await expect(message(page)).toHaveText('Tap to go on');
  await expect(page.locator('#verdict')).toHaveText('As happy as a lark');
  await expect(page.locator('#dessert')).toBeVisible();
});

test('each boss alerts him from beyond the screen, then runs into view', async ({ page }) => {
  const edge = page.locator('.alert:not(#notice):visible');
  for (const [level, count] of [[1, 1], [2, 1], [3, 2]]) {
    await open(page, `?level=${level}&boss&god`);
    await expect(edge).toHaveCount(count);
    await expect(page.locator('#notice')).toBeVisible();
    await start(page);
    await expect(edge).toHaveCount(0);
  }
});

test('the dessert alerts him as he nears it, and from beyond the screen', async ({ page }) => {
  await open(page, '?god');
  await start(page);
  const stand = (facing) => page.evaluate(async (facing) => {
    const { dessertSpot } = await import(new URL('src/logic/path.js', location));
    const { world } = window.pellMell.run;
    Object.assign(world, { spawnClock: 1e6, foes: [] });
    Object.assign(world.puppy, { x: 0, y: dessertSpot(world.level).y - 25, facing });
  }, facing);
  const edge = page.locator('.alert:not(#notice):visible');
  await stand(0);
  await expect(page.locator('#notice')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden();
  await expect(edge).toHaveCount(0);
  await stand(Math.PI);
  await expect(edge).toHaveCount(1);
});

test('a win leads to the next level, with every life back', async ({ page }) => {
  await open(page, '?boss&lives=4');
  await start(page);
  await page.evaluate(() => {
    const { world } = window.pellMell.run;
    world.lives = 2;
    world.foes[0].health = 0;
  });
  await skipToEnd(page);
  await expect(message(page)).toHaveText('Tap to go on');
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await curtain(page).tap();
  await expect(page.locator('#sign')).toContainText('Don’t ever ever');
  expect(new URL(page.url()).search).toBe('?level=2&lives=4');
  await start(page);
  await expect(page.locator('#stretch')).toHaveText('Under the fence');
});

// Take the last heart.
const winHerLove = (page) => page.evaluate(() => {
  const { world } = window.pellMell.run;
  const heart = { ...world.puppy, kind: 'heart', height: 1, lastHeight: 1 };
  Object.assign(world.mother, { hearts: 2, teased: true, act: 'dangle', clock: 2, heart });
});

test('the last level offers itself again', async ({ page }) => {
  await open(page, '?level=4&god');
  await expect(page.locator('#love .won')).toHaveCount(0);
  await start(page);
  await winHerLove(page);
  await expect(page.locator('#shove')).toContainText('So you’re the little puppies!');
  await expect(page.locator('#love .won')).toHaveCount(3);
  await expect(page.locator('#controls')).toHaveCSS('opacity', '0');
  await skipToEnd(page);
  await expect(message(page)).toHaveText('Tap to play again');
  await expect(page.locator('#dessert')).toBeHidden();
  await expect(page.locator('#verdict')).toHaveText('');
});

test('the lullaby plays once at the end, and on behind the curtain', async ({ page }) => {
  await page.addInitScript(() => {
    const { start } = AudioBufferSourceNode.prototype;
    window.pieces = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.pieces.push(this);
      return start.apply(this, args);
    };
    // Note what the game asks, since a machine without a speaker never runs the sound.
    for (const name of ['resume', 'suspend']) {
      const original = AudioContext.prototype[name];
      AudioContext.prototype[name] = function () {
        window.lastAsked = name;
        return original.call(this);
      };
    }
  });
  const loops = () => page.evaluate(() => window.pieces.map(({ loop }) => loop));
  await open(page, '?level=4&god');
  await start(page);
  expect(await loops()).toEqual([true]);
  await winHerLove(page);
  await skipToEnd(page);
  await expect(message(page)).toHaveText('Tap to play again');
  expect(await loops()).toEqual([true, false]);
  expect(await page.evaluate(() => window.lastAsked)).toBe('resume');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  expect(await page.evaluate(() => window.lastAsked)).toBe('suspend');
});

test('each level alerts one sense', async ({ page }) => {
  for (const [level, sense] of [[1, 'sight'], [2, 'hearing'], [3, 'smell']]) {
    await open(page, `?level=${level}`);
    await expect(page.locator(`#notice .${sense}`)).toHaveCount(1);
    await expect(page.locator('#notice .sense')).toHaveCount(1);
  }
});

test('Mother’s bar follows her shadow, then the heart', async ({ page }) => {
  await open(page, '?level=4&god');
  await expect(page.locator('#sign')).toContainText('Your Mother is greatly displeased');
  await start(page);
  await expect(page.locator('#stretch')).toHaveText('Greatly displeased');
  await expect(page.locator('#notice .sense:not([hidden])')).toHaveClass(/sight/);
  await page.evaluate(() => Object.assign(window.pellMell.run.world.mother, { hearts: 1 }));
  await expect(page.locator('#notice .sense:not([hidden])')).toHaveClass(/hearing/);
  await page.evaluate(() => {
    const { mother } = window.pellMell.run.world;
    const heart = { x: 30, y: 30, lastX: 30, lastY: 30, kind: 'heart', height: 12, lastHeight: 12 };
    Object.assign(mother, { act: 'dangle', clock: 0, heart });
  });
  await expect(page.locator('#stretch')).toHaveText('Without a single bite');
  await page.evaluate(() => Object.assign(window.pellMell.run.world.mother, { hearts: 0 }));
  await expect(page.locator('#stretch')).toHaveText('Come have some!');
  await expect(page.locator('#paw')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden();
});

test('custard and a shove show while they last', async ({ page }) => {
  await open(page, '?level=2&god');
  await start(page);
  await page.evaluate(() => {
    const { puppy, patches } = window.pellMell.run.world;
    patches.push({ kind: 'mire', x: puppy.x, y: puppy.y, age: 0 });
  });
  await expect(page.locator('#mire')).toBeVisible();
  await page.evaluate(() => { window.pellMell.run.world.puppy.shoved = 1e6; });
  await expect(page.locator('#shove')).toBeVisible();
  await expect(page.locator('#mire')).toBeHidden();
  await page.evaluate(() => { window.pellMell.run.world.puppy.shoved = 0; });
  await expect(page.locator('#mire')).toBeVisible();
  await page.evaluate(() => { window.pellMell.run.world.patches = []; });
  await expect(page.locator('#mire')).toBeHidden();
  await page.evaluate(() => { window.pellMell.run.world.puppy.shoved = 1; });
  await expect(page.locator('#shove')).toBeVisible();
  await expect(page.locator('#shove')).toBeHidden();
});

test('each sibling has his own health bar, and the pudding names itself', async ({ page }) => {
  await open(page, '?level=3&boss&god');
  await start(page);
  await page.evaluate(() => {
    const { world } = window.pellMell.run;
    const { x, y } = world.puppy;
    world.patches.push({ kind: 'mire', x, y, age: 0 });
    world.foes[0].health = 0;
  });
  await expect(page.locator('#mire')).toContainText('Rice pudding');
  const widthOf = async (name) => (await page.locator(`.${name} div`).boundingBox()).width;
  await expect.poll(() => widthOf('cook')).toBe(0);
  // Barks may land on the bully as he runs in.
  expect(await widthOf('bully')).toBeGreaterThan(0);
});

test('each of a pair tints his health bar for his shots', async ({ page }) => {
  await open(page, '?level=3&boss&god');
  await start(page);
  const deal = (...hands) => page.evaluate((hands) => {
    window.pellMell.run.world.foes.forEach((foe, index) => { foe.patterns = [hands[index]]; });
  }, hands);
  const colorOf = (name) => page.locator(`.${name} div`).evaluate((bar) => getComputedStyle(bar).backgroundImage);
  await deal('bristles', 'snaps');
  await expect(page.locator('.cook')).toHaveAttribute('data-pattern', 'bristles');
  const before = [await colorOf('cook'), await colorOf('bully')];
  await deal('snaps', 'bristles');
  await expect(page.locator('.cook')).toHaveAttribute('data-pattern', 'snaps');
  const after = [await colorOf('cook'), await colorOf('bully')];
  expect(new Set([...before, ...after]).size).toBe(4);
});

test('a blanket covers the view until he spins free', { tag: '@chromium' }, async ({ page }) => {
  await open(page, '?god');
  await start(page);
  await page.evaluate(() => Object.assign(window.pellMell.run.world.puppy, { blanketed: true, spun: 0 }));
  await expect(page.locator('#blanket')).toBeVisible();
  await expect(page.locator('#blanket')).toContainText('Spin');
  const fingers = await createFingers(page);
  await fingers.pressAt(1, 60, 660);
  await fingers.slide(1, 100, 0);
  await expect(page.locator('#blanket')).toBeHidden();
  await fingers.lift();
});

test('cream shows until it wears off, and its words until Poky cancels it', async ({ page }) => {
  const words = page.locator('#cream p');
  const set = (state, mine = {}) => page.evaluate(([state, mine]) => {
    const { world } = window.pellMell.run;
    Object.assign(world, state);
    Object.assign(world.puppy, mine);
  }, [state, mine]);
  await open(page, '?god');
  await start(page);
  await set({}, { cream: 1e6 });
  await expect(words).toContainText('Whipped cream');
  await set({ slow: true }, { pokiness: 100, drainTo: 0 });
  await expect(words).toBeHidden();
  await expect(page.locator('#cream')).toBeVisible();
  await set({}, { cream: 0 });
  await expect(page.locator('#cream')).toBeHidden();
});

test('the start screen sets each volume, and the next level keeps them', async ({ page }) => {
  await open(page, '?boss');
  const volumes = page.locator('#volumes');
  const [music, effects] = [page.locator('#music input'), page.locator('#effects input')];
  await expect(music).toHaveValue('50');
  const { width, height } = await music.boundingBox();
  await music.tap({ position: { x: width - 2, y: height / 2 } });
  await expect(music).toHaveValue('100');
  await page.locator('#music button').tap();
  await expect(music).toHaveValue('0');
  await page.locator('#music button').tap();
  await expect(music).toHaveValue('100');
  await page.locator('#effects button').tap();
  await expect(page.locator('#effects')).toHaveClass(/muted/);
  await expect(curtain(page)).toBeVisible();
  await start(page);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectPaused(page);
  await expect(volumes).toBeHidden();
  await start(page);
  await page.evaluate(() => { window.pellMell.run.world.foes[0].health = 0; });
  await skipToEnd(page);
  await expect(message(page)).toHaveText('Tap to go on');
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await curtain(page).tap();
  await page.waitForURL(/level=2.*&music=100&effects=0$/);
  await expect(volumes).toBeVisible();
  await expect(music).toHaveValue('100');
  await expect(effects).toHaveValue('0');
});

// Read the color painted partway along an element.
const colorAt = async (page, target, share) => {
  const shot = (await target.screenshot()).toString('base64');
  return page.evaluate(async ([shot, share]) => {
    const image = new Image();
    image.src = `data:image/png;base64,${shot}`;
    await image.decode();
    const { width, height } = image;
    const context = new OffscreenCanvas(width, height).getContext('2d');
    context.drawImage(image, 0, 0);
    return [...context.getImageData(Math.floor(width * share), Math.floor(height / 2), 1, 1).data.slice(0, 3)];
  }, [shot, share]);
};

test('each slider fills its track up to its knob', async ({ page }) => {
  await open(page);
  const [BERRY, NAPKIN] = [[194, 90, 70], [232, 210, 92]];
  for (const name of ['music', 'effects']) {
    const slider = page.locator(`#${name} input`);
    const { x, y, width, height } = await slider.boundingBox();
    await slider.tap({ position: { x: width / 2, y: height / 2 } });
    expect(await colorAt(page, slider, 0.2)).toEqual(BERRY);
    expect(await colorAt(page, slider, 0.5)).toEqual(NAPKIN);
    const empty = await colorAt(page, slider, 0.9);
    expect(empty).not.toEqual(BERRY);
    expect(empty).not.toEqual(await colorAt(page, page.locator(`#${name}`), 0.01));
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width - 1, y + height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(slider).toHaveValue('100');
    expect(await colorAt(page, slider, 0.5)).toEqual(BERRY);
  }
});

test('the address shows the level and the lives, and honors them', async ({ page }) => {
  const search = () => new URL(page.url()).search;
  await open(page);
  expect(search()).toBe('?level=1&lives=3');
  await open(page, '?god&lives=5');
  expect(search()).toBe('?level=1&lives=5&god');
  expect((await world(page)).lives).toBe(5);
  await expect(page.locator('#lives img')).toHaveCount(5);
  await open(page, '?level=9&lives=-2&seed=x&god=maybe');
  expect(search()).toBe('?level=1&lives=3');
});

test('each visit draws a fresh seed, unless the address names one', async ({ page }) => {
  const seedAt = async (query) => {
    await page.goto(`./${query}`);
    await page.waitForFunction(() => window.pellMell);
    return (await recordingOf(page)).options.seed;
  };
  expect(await seedAt('')).not.toBe(await seedAt(''));
  expect(await seedAt('?seed=9')).toBe(9);
});

test('the address keeps its lives as he falls', async ({ page }) => {
  await open(page, '?lives=2');
  await start(page);
  await page.evaluate(() => Object.assign(window.pellMell.run.world.puppy, { health: 0 }));
  await expect.poll(async () => (await world(page)).lives).toBe(1);
  const livesShown = () => new URL(page.url()).searchParams.get('lives');
  expect(livesShown()).toBe('2');
  await page.goBack();
  expect(livesShown()).toBe('2');
});

test('the end offers choices, then a tap starts the next seed', async ({ page }) => {
  await playToEnd(page);
  const { options } = await recordingOf(page);
  await start(page);
  const next = await recordingOf(page);
  expect(next.options).toEqual({ ...options, seed: options.seed + 1 });
  expect((await world(page)).over).toBe(false);
});

test('trying again starts at the boss once he has reached it', async ({ page }) => {
  await open(page, '?lives=1');
  await start(page);
  await page.evaluate(() => { window.pellMell.run.world.puppy.y = 1e4; });
  await page.waitForFunction(() => window.pellMell.run.world.atBoss);
  await page.evaluate(() => { window.pellMell.run.world.puppy.health = 0; });
  await expectEnded(page);
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await start(page);
  const { atBoss, lives, over } = await world(page);
  expect([atBoss, lives, over]).toEqual([true, 1, false]);
  expect((await recordingOf(page)).options).toMatchObject({ boss: true, seed: 2 });
});

test('playing again after a win starts at the beginning', async ({ page }) => {
  await open(page, '?level=4&god');
  await start(page);
  await winHerLove(page);
  await skipToEnd(page);
  await expect(message(page)).toHaveText('Tap to play again');
  await page.waitForFunction(() => !document.querySelector('#curtain').inert);
  await start(page);
  await expect(page.locator('#love .won')).toHaveCount(0);
  await expect(page.locator('#controls')).toHaveCSS('opacity', '1');
});

test('taps just after the end do nothing', async ({ page }) => {
  await open(page);
  await start(page);
  await playUntilLeft(page, 10);
  await page.waitForFunction(() => document.querySelector('#curtain').inert);
  await page.touchscreen.tap(180, 200);
  await expectEnded(page);
});

test('a replay matches, twice, and resumes after a pause', async ({ page }) => {
  await playToEnd(page);
  const recording = await recordingOf(page);
  for (const round of [1, 2]) {
    await page.locator('#replay').tap();
    await expect(page.locator('#replaying')).toBeVisible();
    await waitTicks(page, 5);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expectPaused(page);
    await start(page);
    await expect(page.locator('#replaying')).toBeVisible();
    await playUntilLeft(page, 10);
    await expectEnded(page);
    await expect(page.locator('#verdict')).toHaveText('Replay matched');
    await expect(page.locator('#replaying')).toBeHidden();
    expect(await recordingOf(page), `round ${round}`).toEqual(recording);
  }
});

test('a changed replay reports where it differed', async ({ page }) => {
  await playToEnd(page);
  await page.locator('#replay').tap();
  await waitTicks(page, 5);
  await page.evaluate(() => { window.pellMell.run.world.puppy.x += 0.5; });
  await playUntilLeft(page, 10);
  await expect(page.locator('#verdict')).toHaveText('Replay differed at 1 s');
});

test('the copied run unpacks to the same run', { tag: '@chromium' }, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await playToEnd(page);
  await page.locator('#copy').tap();
  await expect(page.locator('#copy')).toHaveText('Copied');
  const copied = await page.evaluate(async () => {
    const { unpackRun } = await import(new URL('src/logic/run.js', location));
    return unpackRun(await navigator.clipboard.readText());
  });
  expect(copied).toEqual(await recordingOf(page));
  await expect(curtain(page)).toBeVisible();
});

test('a run recorded in Node replays the same in the browser', async ({ page }) => {
  await open(page);
  const text = readFileSync(new URL('runs/scripted.json', import.meta.url), 'utf8');
  const [replayed, recorded] = await page.evaluate(async (text) => {
    const { rerun, unpackRun } = await import(new URL('src/logic/run.js', location));
    const { options, inputs, checks } = unpackRun(text);
    return [rerun(options, inputs).checks, checks];
  }, text);
  expect(replayed).toEqual(recorded);
});

test('the music plays well under the effects', async ({ page }) => {
  await page.addInitScript(() => {
    const { connect } = AudioNode.prototype;
    window.outputs = [];
    AudioNode.prototype.connect = function (target, ...rest) {
      if (target instanceof AudioDestinationNode) window.outputs.push(this);
      return connect.call(this, target, ...rest);
    };
  });
  await open(page);
  const gains = () => page.evaluate(() => window.outputs.map(({ gain }) => gain.value));
  expect(await gains()).toEqual([0.25, 1]);
  const music = page.locator('#music input');
  const { height } = await music.boundingBox();
  await music.tap({ position: { x: 2, y: height / 2 } });
  expect(await gains()).toEqual([0, 1]);
});
