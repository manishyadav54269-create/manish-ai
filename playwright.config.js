
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',

  fullyParallel: false,

  reporter: 'html',

  use: {
    baseURL: 'https://manish-ai-beta.vercel.app/',
    browserName: 'chromium',

    screenshot: 'on',
    video: 'on',

    trace: 'on-first-retry'
  },

  projects: [
    {
      name: 'chromium',
    }
  ]
});
