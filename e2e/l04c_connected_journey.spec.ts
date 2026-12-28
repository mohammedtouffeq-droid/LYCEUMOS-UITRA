import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.L04C_SCREENSHOT_DIR || '';

async function shot(page: any, filename: string, fullPage = true) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage });
}

test.describe('L04-C Connected Student Journey (End-to-End Integration)', () => {
  test('Onboarding -> Math -> Matrices -> Lecture -> Contextual Tutor -> Notes -> Practice/Mistake -> Independent Retry -> Progress -> Refresh & Resume', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Onboarding: Choose Telangana Intermediate MPC (Mathematics)
    await page.goto('/onboarding');
    await page.getByTestId('curriculum-option-ts-inter-mpc').click();
    await page.getByTestId('onboarding-next-btn').click();
    await page.getByTestId('onboarding-next-btn').click();
    await page.getByTestId('onboarding-next-btn').click();
    await page.getByTestId('onboarding-finish-btn').click();
    await expect(page).toHaveURL(/\/$/);
    await shot(page, 'l04c-integrated-home-desktop.png', true);

    // 2. Open Learn -> Open Matrices Lecture -> Verify YouTube iframe + Save timestamp note
    await page.goto('/learn');
    await page.getByTestId('open-lecture-lec-matrices-intro').click();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/xyAuNHPsq-g"]')).toBeVisible();
    await expect(page.getByTestId('player-provider-notice')).toContainText('YouTube player settings gear');
    await page.getByTestId('note-timestamp-input').fill('01:40');
    await page.getByTestId('note-text-input').fill('Rows first, columns second: m x n');
    await page.getByTestId('note-save-btn').click();
    await expect(page.getByTestId('lecture-notes-list')).toContainText('[01:40]');
    await shot(page, 'l04c-lecture-player-desktop.png', true);

    // 3. Navigate to Contextual Tutor from Learn-While-Watching panel -> Solve unseen determinant
    await page.getByTestId('panel-tab-actions').click();
    await page.getByRole('link', { name: /Ask AI Tutor about Matrices/i }).click();
    await expect(page).toHaveURL(/\/tutor\?.*subject=Mathematics.*chapter=Matrices/);
    await page.getByTestId('tutor-composer-input').fill('Find determinant of [[7, 4], [3, 8]].');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('Deterministic Computation');
    await expect(page.getByTestId('tutor-messages')).toContainText('44');
    await shot(page, 'l04c-tutor-solver-desktop.png', true);

    // 4. Open Matrices Recovery Journey -> Identify mistake -> Independent Retry -> Schedule Revision
    await page.goto('/learn/matrices');
    await page.getByTestId('diag-diag-det-sign-opt-1').click();
    await expect(page.getByTestId('diag-feedback-diag-det-sign')).toContainText('Determinant Sign Error');
    await page.getByTestId('matrices-mark-material').click();
    await page.getByTestId('matrices-mark-lecture').click();
    await expect(page.getByTestId('matrices-mastery-status')).toHaveText('Not Yet Mastered');

    await page.getByTestId('retry-opt-0').click();
    await page.getByTestId('retry-submit-btn').click();
    await expect(page.getByTestId('matrices-mastery-status')).toHaveText('Mastery Earned (Independent)');
    await page.getByTestId('matrices-schedule-revision-btn').click();

    // 5. View Progress -> Refresh & Resume
    await page.goto('/progress');
    await expect(page.locator('body')).toContainText(/Mathematics/i);
    await expect(page.locator('body')).toContainText(/Recorded Study Events/i);
    await shot(page, 'l04c-progress-desktop.png', true);

    await page.reload();
    await expect(page.locator('body')).toContainText(/Mathematics/i);
    await page.goto('/learn');
    await expect(page.getByTestId('continue-watching-card')).toContainText('Introduction to Matrices');
  });

  test('Mobile integrated viewport (390x844) across Home, Learn, and Tutor', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [route, shotName] of [
      ['/', 'l04c-home-mobile.png'],
      ['/learn', 'l04c-learn-mobile.png'],
      ['/tutor', 'l04c-tutor-mobile.png'],
    ] as const) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, route).toBeLessThanOrEqual(2);
      await shot(page, shotName, true);
    }
  });
});
