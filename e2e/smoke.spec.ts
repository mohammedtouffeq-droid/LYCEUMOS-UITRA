import { test, expect } from '@playwright/test';

const publicRoutes = [
  '/', '/login', '/curriculum', '/learn', '/practice', '/tutor', '/resources',
  '/support', '/verification', '/reality-check', '/vision', '/camera-canvas',
  '/voice-teacher', '/voice-visual-canvas', '/future', '/labs', '/advanced',
  '/learning-core', '/learning-os', '/learning-graph', '/learning-intelligence', '/learning-journey',
  '/micro-goals', '/study-tools', '/study-rooms', '/social', '/multilingual-teacher',
  '/exam-sprint', '/completion',
];

test('landing page renders', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.ok()).toBeTruthy();
  await expect(page.locator('body')).toContainText(/Lyceum|EduCore/i);
});

test('public application routes do not return server errors', async ({ page }) => {
  for (const route of publicRoutes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response, route).not.toBeNull();
    expect((response?.status() ?? 500), route).toBeLessThan(500);
  }
});
