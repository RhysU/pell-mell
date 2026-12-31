import { expect, test } from '@playwright/test';

const world = (page) => page.evaluate(() => window.pellMell.run.world);
const curtain = (page) => page.locator('#curtain');
const puppy = async (page) => (await world(page)).puppy;

const open = async (page, query = '') => {
  await page.goto(`./${query}`);
  await page.waitForFunction(() => window.pellMell);
};

const start = async (page) => {
  await curtain(page).tap();
  await expect(curtain(page)).toBeHidden();
  await waitTicks(page, 5);
};

const waitTicks = async (page, count) => {
  const { tick } = await world(page);
  await page.waitForFunction((goal) => window.pellMell.run.world.tick >= goal, tick + count);
};

const expectPaused = async (page) => {
  await expect(curtain(page)).toHaveText('Tap to resume');
  await expect(curtain(page)).toBeVisible();
  const { tick } = await world(page);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect((await world(page)).tick).toBe(tick);
};

// Drive several fingers at once. Playwright's touchscreen can only tap.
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
    slide: (id, name) => place('touchMove', id, name),
    lift: async () => {
      points.clear();
      await send('touchEnd', []);
    },
  };
};

const problems = [];

test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('requestfailed', (request) => problems.push(request.url()));
  page.on('response', (response) => {
    if (!response.ok()) problems.push(`${response.status()} ${response.url()}`);
  });
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

test('loads, shows the build ID, and waits for a tap', async ({ page }) => {
  await open(page);
  await expect(page.locator('#build')).toHaveText(/^[0-9a-f]{7}$/);
  await expect(curtain(page)).toHaveText('Tap to start');
  expect((await world(page)).tick).toBe(0);
  await start(page);
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
});

test('every script and style carries the build ID', async ({ page }) => {
  const addresses = [];
  page.on('request', (request) => {
    if (['script', 'stylesheet'].includes(request.resourceType())) addresses.push(request.url());
  });
  await open(page);
  const id = await page.locator('#build').textContent();
  expect(addresses.length).toBeGreaterThan(2);
  expect(addresses.filter((address) => !address.endsWith(`?v=${id}`))).toEqual([]);
});

test('holding forward walks and release stops', async ({ page }) => {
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

test('two fingers walk and turn together', async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.press(1, 'forward');
  await fingers.press(2, 'right');
  await page.waitForFunction(() => {
    const { puppy, progress } = window.pellMell.run.world;
    return progress > 0.5 && puppy.facing > 0.3;
  });
  await expect(page.locator('.held')).toHaveCount(2);
  await fingers.lift();
  await expect(page.locator('.held')).toHaveCount(0);
});

test('sliding a thumb from left to right switches the turn', async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.press(1, 'left');
  await page.waitForFunction(() => window.pellMell.run.world.puppy.turnRate < 0);
  await fingers.slide(1, 'right');
  await page.waitForFunction(() => window.pellMell.run.world.puppy.turnRate > 0);
  await expect(page.locator('.held')).toHaveAttribute('data-button', 'right');
  await fingers.lift();
});

test('a thumb below the buttons still presses one', async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  await fingers.pressAt(1, 40, 775);
  await expect(page.locator('.held')).toHaveAttribute('data-button', 'poky');
  await fingers.lift();
});

test('a two-thumb tap starts one loop, which pauses', async ({ page }) => {
  await open(page);
  const fingers = await createFingers(page);
  await fingers.pressAt(1, 80, 400);
  await fingers.pressAt(2, 280, 400);
  await fingers.lift();
  await waitTicks(page, 5);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectPaused(page);
});

test('Poky lies below left, forward, and right', async ({ page }) => {
  await open(page);
  const boxes = await Promise.all(['left', 'forward', 'right', 'poky']
    .map((name) => page.locator(`[data-button=${name}]`).boundingBox()));
  const [left, forward, right, poky] = boxes;
  expect(left.x).toBeLessThan(forward.x);
  expect(forward.x).toBeLessThan(right.x);
  expect(poky.y).toBeGreaterThan(forward.y + forward.height);
  expect(poky.width).toBeGreaterThan(3 * forward.width);
});

test('a thumb past the right edge turns right, not Poky', async ({ page }) => {
  await open(page);
  await start(page);
  const fingers = await createFingers(page);
  const { y } = await page.locator('[data-button=right]').boundingBox();
  await fingers.pressAt(1, 358, y + 90);
  await expect(page.locator('.held')).toHaveAttribute('data-button', 'right');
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
  test(`${name} pauses and drops held input until a tap`, async ({ page }) => {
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

test('?shots=300 draws 300 shots', async ({ page }) => {
  await page.addInitScript(() => {
    window.instanceCounts = new Set();
    const { prototype } = WebGL2RenderingContext;
    for (const name of ['drawArraysInstanced', 'drawElementsInstanced']) {
      const original = prototype[name];
      const countAt = original.length - 1;
      prototype[name] = function (...args) {
        window.instanceCounts.add(args[countAt]);
        return original.apply(this, args);
      };
    }
  });
  await open(page, '?shots=300');
  await start(page);
  expect((await world(page)).shots).toHaveLength(300);
  expect(await page.evaluate(() => [...window.instanceCounts])).toContain(300);
});

test('the hint points at the trail once it leaves view', async ({ page }) => {
  await open(page);
  const hintAt = (x, facing) => page.evaluate(([x, facing]) => {
    const pose = { puppy: { x, y: 50, facing }, shots: [] };
    const { view } = window.pellMell;
    view.draw(pose, pose, 1);
    return view.trailHint()?.angle ?? null;
  }, [x, facing]);
  expect(await hintAt(0, 0)).toBeNull();
  expect(await hintAt(60, 0)).toBeLessThan(0);
  expect(await hintAt(-60, 0)).toBeGreaterThan(0);
  expect(await hintAt(60, Math.PI)).toBeGreaterThan(0);
});
