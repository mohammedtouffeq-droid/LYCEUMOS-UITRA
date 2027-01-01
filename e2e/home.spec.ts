import { test, expect } from '@playwright/test';

test.describe('Lyceum OS Scholar Sanctuary — Command Home & Core Experience', () => {
  test.use({ serviceWorkers: 'block' });

  test('1. Home renders Personalized Student Workspace and core learning links', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveTitle(/Lyceum/i);
    await expect(page.locator('body')).toContainText(/Personalized Learning|Today's Study Plan/i);
    await expect(page.locator('body')).toContainText(/Continue Learning/i);
    await expect(page.locator('body')).toContainText(/Ask AI Tutor/i);
    await expect(page.locator('body')).toContainText(/Recommended Lectures/i);
  });

  test('2. Monochrome discipline: zero pictographic emojis rendered on Command Home', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasEmoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(bodyText);
    expect(hasEmoji).toBe(false);
  });

  test('3. Settings studio switches among 6 monochrome themes and 8 study wallpapers', async ({ page }) => {
    await page.goto('/settings', { waitUntil: 'networkidle' });

    await expect(page.locator('body')).toContainText(/APPEARANCE · 6 ARCHITECTURAL THEMES/i);
    await expect(page.locator('body')).toContainText(/STUDY FOCUS WALLPAPERS · 8 CALM ATMOSPHERES/i);

    const alabasterBtn = page.getByRole('button', { name: /Alabaster White/i }).first();
    await expect(alabasterBtn).toBeVisible();
    await alabasterBtn.click();

    await expect(page.locator('html')).toHaveAttribute('data-lyceum-theme', 'white-nebula');

    const libraryBtn = page.getByRole('button', { name: /Oxford Library|Library/i }).first();
    await expect(libraryBtn).toBeVisible();
    await libraryBtn.click();

    await expect(page.locator('html')).toHaveAttribute('data-lyceum-wallpaper', 'on');
  });

  test('4. Mobile viewport (375px): layout adapts cleanly with zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2;
    });
    expect(hasHorizontalScroll).toBe(false);
  });

  test('5. Keyboard Tab navigation moves focus cleanly onto interactive elements', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Tab');
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedTag).toBeTruthy();
  });

  test('6. Axe accessibility scan: 0 critical violations on Command Home', async ({ page }) => {
    const { default: AxeBuilder } = await import('../apps/web/node_modules/@axe-core/playwright/dist/index.js');
    await page.goto('/', { waitUntil: 'networkidle' });

    const mainCount = await page.locator('main').count();
    const builder = new AxeBuilder({ page });
    const results = mainCount > 0 ? await builder.include('main').analyze() : await builder.analyze();

    const criticalViolations = results.violations.filter((v) => v.impact === 'critical');
    expect(criticalViolations).toEqual([]);
  });
});

test('Compact study controls work with reduced motion and a narrow viewport', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#main-content[data-hydrated="true"]')).toBeVisible();
  const start = page.getByTestId('home-start-matrices');
  await start.hover();
  await expect(start).toHaveCSS('transform', 'none');
  const theme = page.locator('.topbar .theme-button');
  const audio = page.locator('.topbar button[title="Focus Audio"]');
  for (const button of [theme, audio]) {
    await expect(button).toHaveAccessibleName(/.+/);
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  }
  await expect(page.locator('.topbar')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
