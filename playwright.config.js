import { defineConfig } from '@playwright/test';

const URL = 'http://localhost:8123/pell-mell/';

export default defineConfig({
  testDir: 'test',
  testMatch: '*.spec.js',
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  use: {
    baseURL: URL,
    viewport: { width: 360, height: 780 },
    // Draw few pixels, since a software renderer spends most of each test on them.
    deviceScaleFactor: 1,
    hasTouch: true,
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    {
      name: 'chromium',
      use: { isMobile: true, launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
    },
    {
      name: 'firefox',
      // Playwright drives several fingers, the clipboard, and the safe area in Chromium alone.
      grepInvert: /@chromium/,
      // Allow a software renderer. Firefox draws no WebGL without a display, even when headless.
      // Stand its screen upright, since it fills that in full screen.
      use: {
        browserName: 'firefox',
        launchOptions: {
          env: { ...process.env, MOZ_HEADLESS_WIDTH: '360', MOZ_HEADLESS_HEIGHT: '780' },
          firefoxUserPrefs: { 'webgl.force-enabled': true },
        },
      },
    },
  ],
  webServer: { command: 'node tools/serve.js', url: URL },
});
