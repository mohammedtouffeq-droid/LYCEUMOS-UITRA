import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.L03_SCREENSHOT_DIR || '';

async function shot(page: any, filename: string, fullPage = true) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage });
}

test.describe('L03 Product Simplification, Lecture Experience & Matrices Recovery', () => {
  test('1. Student navigation (7 pillars), desktop home, AI Tutor, and screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Verify 7 primary student navigation links in sidebar
    const sidebar = page.locator('aside').first();
    for (const label of ['Home', 'Learn', 'AI Tutor', 'Doubts', 'Study Rooms', 'Practice', 'Progress']) {
      await expect(sidebar.getByRole('link', { name: label, exact: true }).first()).toBeVisible();
    }
    await shot(page, 'l03-desktop-home.png', true);
    await shot(page, 'l03-student-nav.png', false);

    // AI Tutor screenshot
    await page.goto('/tutor');
    await expect(page.locator('body')).toContainText(/Lyceum AI Academic Tutor/i);
    await shot(page, 'l03-ai-tutor.png', false);
  });

  test('2. Learn hierarchy, lecture player, bookmarks, watch history & timestamp notes persistence', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/learn');
    await expect(page.getByTestId('learn-hierarchy')).toBeVisible();
    await shot(page, 'l03-learn.png', true);

    // Open Matrices intro lecture
    await page.getByTestId('open-lecture-lec-matrices-intro').click();
    await expect(page.getByTestId('lecture-player-section')).toBeVisible();

    // Bookmark + add timestamp note + test low-bandwidth mode
    await page.getByTestId('player-bookmark-btn').click();
    await expect(page.getByTestId('player-bookmark-btn')).toContainText('Saved for Later');

    await page.getByTestId('note-timestamp-input').fill('03:10');
    await page.getByTestId('note-text-input').fill('Order is always rows x columns');
    await page.getByTestId('note-save-btn').click();
    await expect(page.getByTestId('lecture-notes-list')).toContainText('[03:10]');
    await shot(page, 'l03-lecture-player.png', true);

    // Low-bandwidth toggle shows outline cleanly
    await page.getByTestId('player-low-bandwidth-btn').click();
    await expect(page.getByTestId('low-bandwidth-outline')).toBeVisible();

    // Reload and verify bookmark & watch history persist
    await page.reload();
    await expect(page.getByTestId('continue-watching-card')).toContainText('Introduction to Matrices');
    await page.getByTestId('learn-tab-saved').click();
    await expect(page.getByTestId('lecture-card-lec-matrices-intro')).toBeVisible();
  });

  test('3. Matrices recovery journey: mistake diagnosis, assisted vs independent mastery & revision scheduling', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/learn/matrices');

    // Video/material completion alone must NOT award mastery
    await page.getByTestId('matrices-mark-material').click();
    await page.getByTestId('matrices-mark-lecture').click();
    await expect(page.getByTestId('matrices-mastery-status')).toHaveText('Not Yet Mastered');

    // Diagnostic triggers specific mistake diagnosis (ad + bc instead of ad - bc)
    await page.getByTestId('diag-diag-det-sign-opt-1').click();
    await expect(page.getByTestId('diag-feedback-diag-det-sign')).toContainText('Determinant Sign Error');

    // Independent retry with different matrix values earns mastery
    await page.getByTestId('retry-opt-0').click();
    await page.getByTestId('retry-submit-btn').click();
    await expect(page.getByTestId('retry-feedback')).toContainText('Independent Retry Verified');
    await expect(page.getByTestId('matrices-mastery-status')).toHaveText('Mastery Earned (Independent)');

    // Schedule follow-up revision
    await page.getByTestId('matrices-schedule-revision-btn').click();
    await expect(page.getByTestId('matrices-schedule-revision-btn')).toContainText('Revision Scheduled');

    await shot(page, 'l03-matrices-recovery.png', true);
  });

  test('4. Mobile navigation (all 7 student destinations within 2 taps) & layout (390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const mobileNav = page.locator('nav.mobile-nav');
    await expect(mobileNav).toBeVisible();
    // 5 destinations reachable in 1 tap via bottom nav
    for (const label of ['Home', 'Learn', 'Tutor', 'Practice', 'Progress']) {
      await expect(mobileNav.getByRole('link', { name: label })).toBeVisible();
    }
    // Remaining 2 destinations (Doubts, Study Rooms) reachable in 2 taps via mobile menu drawer
    await page.locator('button.menu-btn').click();
    const drawer = page.locator('aside').first();
    await expect(drawer.getByRole('link', { name: 'Doubts', exact: true })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Study Rooms', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    await shot(page, 'l03-mobile-home.png', true);
  });

  test('5. Unavailable video & missing transcript notice, Tutor context handoff, and shared-device guest clearing', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // Unavailable video & missing transcript honest fallback
    await page.goto('/learn');
    await page.getByTestId('open-lecture-lec-tsbie-trig-pending').click();
    await expect(page.getByTestId('low-bandwidth-outline')).toContainText('Video Embed Unavailable');
    await expect(page.getByTestId('lecture-player-section')).toContainText('No authorized transcript attached');

    // Subject & chapter context genuinely pre-populates Tutor prompt
    await page.goto('/learn/matrices');
    await page.getByTestId('learning-context-bar').getByRole('link', { name: 'Tutor' }).click();
    await expect(page).toHaveURL(/\/tutor\?.*subject=Mathematics.*chapter=Matrices/);
    await expect(page.locator('form input:not([type="file"]), form textarea').first()).toHaveValue(/Matrices.*Mathematics/i);

    // Onboarding save -> edit -> shared-device Clear Guest Data wipes all guest state
    await page.goto('/onboarding');
    await page.getByTestId('curriculum-option-ts-inter-mpc').click();
    await page.getByTestId('onboarding-next-btn').click();
    await page.getByTestId('onboarding-next-btn').click();
    await page.getByTestId('onboarding-next-btn').click();
    await page.getByTestId('onboarding-finish-btn').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('clear-guest-data-btn')).toBeVisible();

    await page.getByTestId('clear-guest-data-btn').click();
    await page.reload();
    await expect(page.getByTestId('home-onboarding-cta')).toContainText('Start Onboarding');
    await expect(page.getByTestId('home-progress')).toContainText('No study activity recorded on this device yet');
  });
});
