import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.L04A_SCREENSHOT_DIR || '';

async function shot(page: any, filename: string, fullPage = true) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage });
}

test.describe('L04-A World-Class Video Learning System', () => {
  test('1. Intelligent filters, personalized recommendations, theatre player, timestamp bookmarks & flashcard creation', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/learn');

    // Personalized recommendations with explicit reason
    await expect(page.getByTestId('personalized-recommendations')).toContainText('Recommended because');

    // Filter by exam type (Telangana SSC) & duration
    await page.getByTestId('filter-exam').selectOption('Telangana SSC');
    await expect(page.getByTestId('lecture-card-lec-ssc-quadratics')).toBeVisible();
    await page.getByTestId('filter-exam').selectOption('All');
    await page.getByTestId('filter-duration').selectOption('Short (<10m)');
    await expect(page.getByTestId('lecture-card-lec-matrices-intro')).toBeVisible();
    await page.getByTestId('filter-duration').selectOption('All');

    // Open lecture player, test Theatre Mode & honest YouTube provider speed notice (no fake speed dropdown)
    await page.getByTestId('open-lecture-lec-matrices-intro').click();
    await expect(page.getByTestId('lecture-player-section')).toBeVisible();
    await page.getByTestId('player-theatre-btn').click();
    await expect(page.getByTestId('lecture-player-section')).toHaveAttribute('data-theatre', 'on');
    await expect(page.getByTestId('player-provider-notice')).toContainText('YouTube player settings gear');

    // Timestamp bookmark + note + concept flashcard
    await page.getByTestId('note-timestamp-input').fill('02:45');
    await page.getByTestId('note-text-input').fill('Matrix order is m rows by n columns');
    await page.getByTestId('add-ts-bookmark-btn').click();
    await expect(page.getByTestId('ts-bookmarks-list')).toContainText('[02:45]');
    await page.getByTestId('note-save-btn').click();
    await expect(page.getByTestId('lecture-notes-list')).toContainText('[02:45]');

    await page.getByTestId('panel-tab-concepts').click();
    await page.getByTestId('concept-title-input').fill('Matrix Order Rule');
    await page.getByTestId('concept-body-input').fill('Always write rows first, then columns: m x n.');
    await page.getByTestId('save-concept-flashcard-btn').click();
    await expect(page.getByTestId('concept-saved-notice')).toContainText('added revision flashcard');
    await shot(page, 'l04a-theatre-player-desktop.png', true);

    // Reload persistence check
    await page.reload();
    await expect(page.getByTestId('continue-watching-card')).toContainText('Introduction to Matrices');
    await page.getByTestId('open-lecture-lec-matrices-intro').click();
    await expect(page.getByTestId('ts-bookmarks-list')).toContainText('[02:45]');
  });

  test('2. Unavailable video fallback & mobile responsiveness (390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/learn');
    await page.getByTestId('open-lecture-lec-tsbie-trig-pending').click();
    await expect(page.getByTestId('low-bandwidth-outline')).toContainText('Video Embed Unavailable');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    await shot(page, 'l04a-mobile-learn.png', true);
  });
});
