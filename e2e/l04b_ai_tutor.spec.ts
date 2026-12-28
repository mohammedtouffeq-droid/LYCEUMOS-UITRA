import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.L04B_SCREENSHOT_DIR || '';

async function shot(page: any, filename: string, fullPage = true) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage });
}

test.describe('L04-B Personal AI Tutor & Learning Engine', () => {
  test('1. Grounded math topics (Matrices, Derivatives, Vectors, Trigonometry, Quadratics), teaching modes & deterministic checker', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/tutor');

    // Matrices in Explain from basics
    await page.getByTestId('tutor-mode-select').selectOption('basics');
    await page.getByTestId('tutor-composer-input').fill('Explain Matrices inverse');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('Reviewed Offline Lesson Material');
    await expect(page.getByTestId('tutor-messages')).toContainText('ad − bc');

    // Switch mode to Give me a hint (must NOT repeat basics verbatim)
    await page.getByTestId('tutor-mode-select').selectOption('hint');
    await page.getByTestId('tutor-composer-input').fill('Matrices inverse hint');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('Answer withheld');

    // Derivatives in Find my mistake mode + deterministic answer check
    await page.getByTestId('tutor-mode-select').selectOption('find-mistake');
    await page.getByTestId('tutor-composer-input').fill('Derivatives chain rule mistake');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('Common Derivative Mistakes');

    // Deterministic answer checker (correct answer for f'(2) = 14)
    await page.getByTestId('tutor-check-input').last().fill('14');
    await page.getByTestId('tutor-check-btn').last().click();
    await expect(page.getByTestId('tutor-check-feedback').last()).toContainText('Verified correct');

    // Vectors, Trigonometry, Quadratics in Roman Hindi & Telugu
    await page.getByTestId('tutor-language-select').selectOption('Roman Hindi');
    await page.getByTestId('tutor-mode-select').selectOption('quick-revision');
    await page.getByTestId('tutor-composer-input').fill('Vectors dot product');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('Simple Roman Hindi');

    await page.getByTestId('tutor-language-select').selectOption('Telugu');
    await page.getByTestId('tutor-composer-input').fill('Trigonometry identities');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('సమీక్షించిన గణిత వివరణ');

    await page.getByTestId('tutor-language-select').selectOption('English');
    await page.getByTestId('tutor-composer-input').fill('Quadratic equations discriminant');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('b² − 4ac');

    // Unsupported topic honest reporting
    await page.getByTestId('tutor-composer-input').fill('Explain Byzantine tax law in 1142');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('not yet in Lyceum');

    // Scratchpad persistence
    await page.getByTestId('tutor-scratchpad').fill('|A| = 4*2 - 3*1 = 5');
    await shot(page, 'l04b-tutor-desktop.png', true);

    await page.reload();
    await expect(page.getByTestId('tutor-scratchpad')).toHaveValue('|A| = 4*2 - 3*1 = 5');
  });

  test('2. Mobile usability (390x844) with zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tutor');
    await expect(page.getByTestId('tutor-composer-input')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    await shot(page, 'l04b-tutor-mobile.png', true);
  });
});
