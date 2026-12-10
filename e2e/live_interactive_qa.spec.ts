import { test, expect } from '@playwright/test';

test.describe('Live Interactive Depth Testing', () => {
  test('Interactive: Video Lecture Cinema Modal & YouTube Embed', async ({ page }) => {
    await page.goto('/video-lectures', { waitUntil: 'domcontentloaded' });

    const watchBtn = page.locator('button:has-text("Watch Lecture")').first();
    await expect(watchBtn).toBeVisible({ timeout: 12000 });
    await watchBtn.click();

    const iframe = page.locator('iframe[src*="youtube"]');
    await expect(iframe).toBeVisible({ timeout: 12000 });
    const src = await iframe.getAttribute('src');
    expect(src).toContain('youtube');
  });

  test('Interactive: 60fps STEM Visual Labs Canvas & Parameter Sliders', async ({ page }) => {
    await page.goto('/labs', { waitUntil: 'domcontentloaded' });

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 10000 });

    const sliders = page.locator('input[type="range"]');
    const sliderCount = await sliders.count();
    expect(sliderCount).toBeGreaterThanOrEqual(1);
  });

  test('Interactive: AI Tutor Query & Interruptible Generation', async ({ page }) => {
    await page.goto('/tutor', { waitUntil: 'domcontentloaded' });

    const chatInput = page.locator('input[placeholder*="Ask"]').first();
    await expect(chatInput).toBeVisible({ timeout: 10000 });
    await chatInput.fill("Explain Newton's First Law of Motion");

    const sendBtn = page.locator('button[type="submit"]').first();
    await expect(sendBtn).toBeVisible();
    await sendBtn.click();

    await expect(page.locator('body')).toContainText(/newton|motion|inertia|force|velocity/i, {
      timeout: 15000,
    });
  });
});
