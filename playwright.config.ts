import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e', timeout: 240_000, workers: 2, reporter: 'list',
  use: { baseURL: 'http://localhost:4173', channel: 'chrome', hasTouch: true, actionTimeout: 15_000, isMobile: true, locale: 'pt-BR' },
  projects: [{ name: '390x844', use: { viewport: { width: 390, height: 844 } } }, { name: '360x640', use: { viewport: { width: 360, height: 640 } } }],
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', timeout: 120_000 },
});
