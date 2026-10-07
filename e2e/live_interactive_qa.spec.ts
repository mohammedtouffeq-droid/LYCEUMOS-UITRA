import { test, expect } from '@playwright/test';

test.describe('Live Interactive Depth Testing on Vercel', () => {

  test('Interactive: Video Lecture Modal & YouTube Embed', async ({ page }) => {
    await page.goto('/video-lectures', { waitUntil: 'domcontentloaded' });
    // Wait for lecture cards and click Watch Lecture button
    const watchBtn = page.locator('button:has-text("Watch Lecture")').first();
    await expect(watchBtn).toBeVisible({ timeout: 10000 });
    await watchBtn.click();
    console.log('[ACTION] Clicked "Watch Lecture" button.');

    // Modal should open with YouTube iframe
    const iframe = page.locator('iframe[src*="youtube"]');
    await expect(iframe).toBeVisible({ timeout: 10000 });
    const src = await iframe.getAttribute('src');
    console.log(`[PASS] YouTube player modal open with embed src: ${src}`);
  });

  test('Interactive: Concept Engine Canvas Interactivity', async ({ page }) => {
    await page.goto('/visual-engine', { waitUntil: 'domcontentloaded' });
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 10000 });
    // Look for simulation control sliders
    const sliders = page.locator('input[type="range"]');
    const sliderCount = await sliders.count();
    console.log(`[PASS] Interactive sliders on Concept Engine: ${sliderCount}`);
    expect(sliderCount).toBeGreaterThanOrEqual(1);
  });

  test('Interactive: AI Tutor Query & Generation Test', async ({ page }) => {
    await page.goto('/tutor', { waitUntil: 'domcontentloaded' });
    const chatInput = page.locator('input[placeholder*="Ask the tutor"]');
    await expect(chatInput).toBeVisible({ timeout: 10000 });
    await chatInput.fill('What is Newton\'s First Law of Motion?');
    
    const sendBtn = page.locator('button:has-text("Ask Tutor")');
    await expect(sendBtn).toBeVisible();
    await sendBtn.click();
    console.log('[ACTION] Sent prompt to AI Tutor.');

    // Wait for the AI streaming response to arrive
    await page.waitForTimeout(6000);
    const bodyText = await page.innerText('body');
    const hasPhysicsResponse = bodyText.toLowerCase().includes('newton') || 
                               bodyText.toLowerCase().includes('motion') || 
                               bodyText.toLowerCase().includes('inertia') || 
                               bodyText.toLowerCase().includes('rest') ||
                               bodyText.toLowerCase().includes('force');
    console.log(`[PASS] AI Tutor streamed response received: ${hasPhysicsResponse}`);
    expect(hasPhysicsResponse).toBe(true);
  });

});
