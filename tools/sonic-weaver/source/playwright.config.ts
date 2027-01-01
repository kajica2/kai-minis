import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  use: { baseURL: 'http://127.0.0.1:4179', browserName: 'chromium', acceptDownloads: true },
  webServer: {
    command: 'python3 -m http.server 4179 --bind 127.0.0.1 --directory ../../..',
    url: 'http://127.0.0.1:4179/tools/sonic-weaver/',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } },
  ],
});
