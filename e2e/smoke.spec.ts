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

test('landing page renders Lyceum Personalized Student Workspace', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.ok()).toBeTruthy();
  await expect(page.locator('body')).toContainText(/Lyceum/i);
  await expect(page.getByRole('link', { name: /Start Onboarding|Edit Preferences/i }).first()).toBeVisible();
});

const coreStudentRoutes: Array<{ path: string; expectedText: RegExp }> = [
  { path: '/', expectedText: /Lyceum|Personalized Learning/i },
  { path: '/onboarding', expectedText: /Personalize your Lyceum study plan/i },
  { path: '/learn', expectedText: /Chapters, Lectures/i },
  { path: '/learn/matrices', expectedText: /Chapter 3: Matrices/i },
  { path: '/tutor', expectedText: /Lyceum AI Academic Tutor/i },
  { path: '/doubt-world', expectedText: /Doubt/i },
  { path: '/study-rooms', expectedText: /Study Room/i },
  { path: '/practice', expectedText: /Practice/i },
  { path: '/progress', expectedText: /Learning Progress/i },
];

test('core student routes return strict HTTP 200 with meaningful content (no 404 or error screen)', async ({ page }) => {
  for (const item of coreStudentRoutes) {
    const response = await page.goto(item.path, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), item.path).toBe(200);
    await expect(page.locator('body'), item.path).toContainText(item.expectedText);
    await expect(page.locator('body'), item.path).not.toContainText(/This page could not be found|Application error/i);
  }
});

test('core and legacy application routes do not return server errors', async ({ page }) => {
  for (const route of publicRoutes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response, route).not.toBeNull();
    expect(response?.status() ?? 500, route).toBeLessThan(500);
  }
});
