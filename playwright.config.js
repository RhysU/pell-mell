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
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    contextOptions: { reducedMotion: 'reduce' },
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'node tools/serve.js', url: URL },
});
