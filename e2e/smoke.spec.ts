import { test, expect } from '@playwright/test';

const publicRoutes = [
  '/',
  '/profile',
  '/doubt-world',
  '/study-rooms',
  '/privacy',
  '/terms',
  '/curriculum',
  '/academy',
  '/exams',
  '/notebook',
  '/scanner',
  '/blurting',
  '/oral-exam',
  '/graphing',
  '/parent',
  '/live-class',
  '/community',
  '/school-admin',
  '/roadmap',
  '/codex',
  '/labs',
  '/tutor',
  '/practice',
  '/video-lectures',
  '/flashcards',
  '/study-timer',
  '/studio',
  '/settings',
  '/account',
  '/login',
  '/learn',
  '/resources',
  '/visual-engine',
];

test('landing page renders Lyceum OS Scholar Sanctuary', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.ok()).toBeTruthy();
  await expect(page.locator('body')).toContainText(/Lyceum/i);
  await expect(page.getByRole('link', { name: /Personal Study Roadmap|Roadmap/i }).first()).toBeVisible();
});

test('core and legacy application routes do not return server errors', async ({ page }) => {
  for (const route of publicRoutes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response, route).not.toBeNull();
    expect(response?.status() ?? 500, route).toBeLessThan(500);
  }
});
