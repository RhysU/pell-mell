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
      // Playwright drives several fingers and the clipboard in Chromium alone.
      grepInvert: /@chromium/,
      // Open a window, since Firefox draws no WebGL without one.
      use: { browserName: 'firefox', headless: false },
    },
  ],
  webServer: { command: 'node tools/serve.js', url: URL },
});
