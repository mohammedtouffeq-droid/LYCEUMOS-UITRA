import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.L02_SCREENSHOT_DIR || '';

async function maybeShot(page: any, filename: string) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage: true });
}

test.describe('L02 Personalized Student Learning Foundation', () => {
  test('onboarding, personalized home, complete Matrices journey (AI-disabled), refresh persistence & context navigation', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Fresh home shows honest empty state (no fake scores/progress)
    await page.goto('/');
    await expect(page.getByTestId('home-welcome')).toBeVisible();
    await expect(page.getByTestId('home-onboarding-cta')).toContainText('Start Onboarding');
    await expect(page.getByTestId('home-progress')).toContainText('No study activity recorded on this device yet');

    // 2. Progressive onboarding (Telangana Intermediate MPC First Year)
    await page.getByTestId('home-onboarding-cta').click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByTestId('curriculum-option-ts-inter-mpc').click();
    await page.getByTestId('onboarding-next-btn').click();

    // Step 2: Subjects & Language
    await expect(page.getByText('Select Your Subjects')).toBeVisible();
    await page.getByTestId('onboarding-next-btn').click();

    // Step 3: Optional Exam Date & Daily Availability
    await page.locator('#ob-exam-date').fill('2027-03-15');
    await page.getByTestId('onboarding-next-btn').click();

    // Step 4: Goals & Save
    await page.getByTestId('onboarding-finish-btn').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('home-welcome')).toContainText('Telangana Intermediate (TSBIE) — MPC');
    await expect(page.getByTestId('home-exams')).toContainText('2027-03-15');
    await maybeShot(page, 'l02-home-desktop.png');

    // 3. Complete Matrices Learning Journey (AI-disabled mode)
    await page.getByTestId('home-start-matrices').click();
    await expect(page).toHaveURL(/\/learn\/matrices/);
    await expect(page.getByTestId('learning-context-bar')).toContainText('Mathematics');
    await expect(page.getByTestId('learning-context-bar')).toContainText('Matrices');

    // Step 1 & 2: Reviewed material + structured walkthrough
    await page.getByTestId('matrices-mark-material').click();
    await page.getByTestId('matrices-mark-lecture').click();

    // Step 3: AI-disabled contextual tutor question
    await expect(page.getByTestId('matrices-ai-disabled-toggle')).toBeChecked();
    await page.getByTestId('matrices-tutor-input').fill('How do I check if a matrix has an inverse?');
    await page.getByTestId('matrices-tutor-submit').click();
    await expect(page.getByTestId('matrices-tutor-responses')).toContainText('Reviewed Educational Explanation');

    // Step 4: Guided practice (2 questions)
    await page.getByTestId('guided-gp-order-mult-opt-0').click();
    await page.getByTestId('guided-gp-det-2x2-opt-0').click();

    // Step 5: Independent question
    await page.getByTestId('independent-opt-0').click();
    await page.getByTestId('independent-submit-btn').click();
    await expect(page.getByTestId('independent-feedback')).toContainText('Correct — full TSBIE method verified');
    await expect(page.getByTestId('matrices-completion-pct')).toHaveText('100%');
    await maybeShot(page, 'l02-matrices-desktop.png');

    // 4. Refresh & persistence check
    await page.reload();
    await expect(page.getByTestId('matrices-completion-pct')).toHaveText('100%');
    await page.goto('/');
    await expect(page.getByTestId('home-progress')).toContainText('100% complete');

    // 5. Cross-module context preservation (/practice & /tutor)
    await page.goto('/learn/matrices');
    await page.getByTestId('learning-context-bar').getByRole('link', { name: 'Practice' }).click();
    await expect(page).toHaveURL(/\/practice\?.*subject=Mathematics/);
    await expect(page.getByTestId('learning-context-bar')).toContainText('Matrices');
  });

  test('mobile viewport layout (390x844) has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/');
    await expect(page.getByTestId('home-welcome')).toBeVisible();
    const homeOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(homeOverflow).toBeLessThanOrEqual(2);
    await maybeShot(page, 'l02-home-mobile.png');

    await page.goto('/learn/matrices');
    await expect(page.getByTestId('matrices-completion-pct')).toBeVisible();
    const matricesOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(matricesOverflow).toBeLessThanOrEqual(2);
    await maybeShot(page, 'l02-matrices-mobile.png');
  });
});
