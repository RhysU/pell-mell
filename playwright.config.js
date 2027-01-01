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
    isMobile: true,
    contextOptions: { reducedMotion: 'reduce' },
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'node tools/serve.js', url: URL },
});
