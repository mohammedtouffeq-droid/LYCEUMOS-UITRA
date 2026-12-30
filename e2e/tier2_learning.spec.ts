import { expect, test } from '@playwright/test';

test('Tier 2 learning engine E2E: multi-chapter mastery journey -> FSRS readiness on /progress & NTA +4/-1 timed exam heatmap', async ({ page }) => {
  // 1. Open Kinematics reviewed mastery journey
  await page.goto('/learn/kinematics');
  await expect(page.getByRole('heading', { name: /Kinematics/i })).toBeVisible();

  // Trigger unit-conversion misconception diagnostic (500g * 3 = 1500 trap)
  await page.getByLabel('Answer for SI Unit Conversion in Force').fill('1500');
  await page.getByRole('button', { name: 'Check Diagnostic' }).first().click();
  await expect(page.getByText(/Unit trap! 500 g = 0\.5 kg/i)).toBeVisible();

  // Pass independent retry with fresh values (250g * 8 = 2 N) -> advances FSRS Exam Readiness
  await page.getByLabel('Independent retry for SI Unit Conversion in Force').fill('2');
  await page.getByRole('button', { name: 'Verify Independent Mastery' }).first().click();
  await expect(page.getByText(/Independent Mastery Confirmed/i)).toBeVisible();

  // 2. Verify FSRS Exam Readiness updated honestly on /progress
  await page.goto('/progress');
  await expect(page.getByTestId('progress-exam-readiness')).not.toHaveText('0%');
  await expect(page.getByText(/Kinematics/i).first()).toBeVisible();

  // 3. Verify Timed Mock Exam with NTA JEE +4/-1 negative marking & chapter heatmap on /exams
  await page.goto('/exams');
  await page.getByLabel('Exam marking pattern').selectOption('jee_nta');
  // Select 1st MCQ option (wrong -> -1 penalty) and submit
  const firstRadio = page.locator('input[type="radio"]').first();
  await firstRadio.check();
  await page.getByRole('button', { name: /Submit & Grade Paper/i }).click();
  await expect(page.getByText(/Negative marks deducted/i)).toBeVisible();
  await expect(page.getByText(/Fix in Adaptive Mastery/i).first()).toBeVisible();
});
