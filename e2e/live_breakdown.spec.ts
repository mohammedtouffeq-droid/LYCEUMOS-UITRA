import { test, expect } from '@playwright/test';

test.describe('Lyceum OS Studio Breakdown Audit', () => {
  test('1. Command Home & Brand Navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Lyceum/i);
    await expect(page.locator('body')).toContainText(/Lyceum/i);
  });

  test('2. Auth & Login Portal', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    const heading = page.locator('h1, h2, form, button').first();
    await expect(heading).toBeVisible();
  });

  test('3. Video Lectures Catalog (/video-lectures)', async ({ page }) => {
    await page.goto('/video-lectures', { waitUntil: 'networkidle' });
    const bodyText = await page.innerText('body');
    expect(bodyText.length).toBeGreaterThan(150);
    expect(bodyText).not.toContain('0 / 0');
  });

  test('4. 60fps STEM Visual Labs (/labs)', async ({ page }) => {
    await page.goto('/labs', { waitUntil: 'domcontentloaded' });
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 10000 });
  });

  test('5. CoderX Ultra 2.0 IDE (/codex)', async ({ page }) => {
    await page.goto('/codex', { waitUntil: 'domcontentloaded' });
    const editorArea = page.locator('textarea, pre, code').first();
    await expect(editorArea).toBeVisible({ timeout: 10000 });
  });

  test('6. AI Tutor 2.0 (/tutor)', async ({ page }) => {
    await page.goto('/tutor', { waitUntil: 'domcontentloaded' });
    const chatInput = page.locator('textarea, input[placeholder*="Ask"], input[placeholder*="tutor"]').first();
    await expect(chatInput).toBeVisible({ timeout: 10000 });
  });

  test('7. Adaptive Practice & Mock Exams (/practice)', async ({ page }) => {
    await page.goto('/practice', { waitUntil: 'domcontentloaded' });
    const content = await page.innerText('body');
    expect(content.length).toBeGreaterThan(100);
  });

  test('8. Vector Whiteboard Studio (/studio)', async ({ page }) => {
    await page.goto('/studio', { waitUntil: 'domcontentloaded' });
    const content = await page.innerText('body');
    expect(content.length).toBeGreaterThan(80);
  });

  test('9. Settings & Sanctuary Controls (/settings)', async ({ page }) => {
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/6 ARCHITECTURAL THEMES/i);
  });
});
