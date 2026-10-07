import { test, expect } from '@playwright/test';

test.describe('Live Vercel Forensic Breakdown Audit', () => {

  test('1. Landing & Dashboard Navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Lyceum/i);
    const brand = page.locator('#lyceum-brand');
    await expect(brand).toBeVisible();
    console.log('[PASS] Dashboard loaded and branded successfully.');
  });

  test('2. Auth & Login Portal', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    const heading = page.locator('h1, h2, form, button').first();
    await expect(heading).toBeVisible();
    console.log('[PASS] Login portal accessible.');
  });

  test('3. Video Lectures (0/0 Check & Catalog)', async ({ page }) => {
    await page.goto('/video-lectures', { waitUntil: 'networkidle' });
    // Check if video cards or lecture grid render
    const bodyText = await page.innerText('body');
    console.log('[INFO] Video page text snippet:', bodyText.substring(0, 300).replace(/\n/g, ' '));
    const hasZeroZero = bodyText.includes('0 / 0') || bodyText.includes('0/0');
    console.log(`[CHECK] 0/0 Empty State Present: ${hasZeroZero}`);
  });

  test('4. Concept Engine 86 Models (/visual-engine)', async ({ page }) => {
    await page.goto('/visual-engine', { waitUntil: 'networkidle' });
    const content = await page.innerText('body');
    const has86 = content.includes('86') || content.includes('Concept') || content.includes('Model');
    console.log(`[CHECK] Concept Engine 86 claims visible: ${has86}`);
    const canvas = page.locator('canvas');
    const canvasCount = await canvas.count();
    console.log(`[INFO] Canvases rendered on Concept Engine: ${canvasCount}`);
  });

  test('5. Autonomous Codex Studio (/codex)', async ({ page }) => {
    await page.goto('/codex', { waitUntil: 'networkidle' });
    const inputOrTextarea = page.locator('textarea, input[type="text"]').first();
    const isVisible = await inputOrTextarea.isVisible().catch(() => false);
    console.log(`[CHECK] Codex Studio prompt input visible: ${isVisible}`);
  });

  test('6. AI Tutor (/tutor)', async ({ page }) => {
    await page.goto('/tutor', { waitUntil: 'networkidle' });
    const chatInput = page.locator('textarea, input[placeholder*="Ask"], input[placeholder*="tutor"]').first();
    const isChatInput = await chatInput.isVisible().catch(() => false);
    console.log(`[CHECK] AI Tutor chat input visible: ${isChatInput}`);
  });

  test('7. Adaptive Practice (/practice)', async ({ page }) => {
    await page.goto('/practice', { waitUntil: 'networkidle' });
    const content = await page.innerText('body');
    console.log('[INFO] Practice page rendered with length:', content.length);
  });

  test('8. Social & People (/social)', async ({ page }) => {
    await page.goto('/social', { waitUntil: 'networkidle' });
    const content = await page.innerText('body');
    console.log('[INFO] Social page rendered with length:', content.length);
  });

  test('9. Settings & Control Center (/settings)', async ({ page }) => {
    await page.goto('/settings', { waitUntil: 'networkidle' });
    const content = await page.innerText('body');
    console.log('[INFO] Settings page rendered with length:', content.length);
  });

});
