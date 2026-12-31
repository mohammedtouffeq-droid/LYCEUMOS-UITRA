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
  // Select wrong MCQ option A. 0 degrees (-> -1 negative mark) and review answers
  await page.getByRole('button', { name: /A\.\s*0 degrees/i }).click();
  await page.getByRole('button', { name: /Review my answers/i }).click();
  await expect(page.getByText(/Negative marks deducted/i)).toBeVisible();
  await expect(page.getByText(/Fix in Adaptive Mastery/i).first()).toBeVisible();
});

test('Guest readiness counts a submission once and clears without an onboarding profile', async ({page}) => {
  const key = 'lyceum_fsrs_mastery_graph_v1';
  await page.goto('/learn/kinematics');
  const diagnostic = page.getByRole('button', {name:'Check Diagnostic'}).first();
  await expect(diagnostic).toBeDisabled();
  await page.getByRole('button', {name:/Guided Hint/}).first().click();
  await page.getByLabel('Answer for SI Unit Conversion in Force').fill('1.5');
  await diagnostic.click();
  await expect(diagnostic).toBeDisabled();
  const verify = page.getByRole('button',{name:'Verify Independent Mastery'}).first();
  await page.getByLabel('Independent retry for SI Unit Conversion in Force').fill('2');
  await verify.click();
  await expect(verify).toBeDisabled();
  await page.getByRole('button',{name:/Practice again without/}).click();
  await page.getByLabel('Independent retry for SI Unit Conversion in Force').fill('2');
  await page.getByRole('button',{name:'Check practice answer'}).click();
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).nodes.kinematics,key))
    .toMatchObject({independentAttempts:1, assistedAttempts:1});
  await page.goto('/');
  await expect(page.locator('#main-content[data-hydrated=true]')).toBeVisible();
  await page.getByTestId('clear-guest-data-btn').click();
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
});

test('Mock exam grades once after a background time jump and resets cleanly', async ({page}) => {
  await page.clock.install();
  await page.goto('/exams');
  const option = page.getByRole('button', {name:/A\.\s*0 degrees/i});
  await option.click();
  await page.getByRole('button', {name:'Start Timed Exam'}).click();
  await expect(page.getByRole('button',{name:'Pause Timer'})).toBeVisible();
  await page.clock.fastForward('04:00:00');
  await expect(option).toBeDisabled();
  await expect(page.getByText('00:00',{exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Start new attempt'}).click();
  await expect(option).toBeEnabled();
  await expect(option).toHaveAttribute('aria-pressed','false');
});
