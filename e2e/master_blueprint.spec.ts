import { expect, test } from '@playwright/test';

const PASSWORD = process.env.LYCEUM_FIXTURE_PASSWORD || '';

test('Master Blueprint E2E: /today (10/20/45m plan + Galti Notebook retest) & /knowledge-world (No-Hint Boss Battle unlock)', async ({ browser }) => {
  test.skip(!PASSWORD, 'Requires live FastAPI school fixtures (LYCEUM_FIXTURE_PASSWORD).');

  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // 1. Unified Sign-In
  await page.goto('/school');
  await page.locator('input[name="user_id"]').fill('sc_sam');
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in to school' }).click();
  await expect(page.getByRole('button', { name: 'Sign out of school' })).toBeVisible();

  // 2. Today Screen: switch to 45-min plan, log a mistake to Galti Notebook & conquer it via no-help retest
  await page.goto('/today');
  await expect(page.getByRole('heading', { name: /Aaj Kya Padhna Hai/i })).toBeVisible();
  await page.getByRole('button', { name: '45 min' }).click();
  await expect(page.locator('#main-content').getByRole('status')).toContainText('Daily plan & accessibility settings saved.');

  await page.getByLabel('Misconception tag').fill('Determinant Sign Flip');
  await page.getByLabel('Original question').fill('Find det([[2,3],[1,4]])');
  await page.getByLabel('Wrong step').fill('Computed 2*4 + 3*1 = 11 instead of subtracting');
  await page.getByLabel('Correct rule').fill('Subtract bc from ad: ad - bc');
  await page.getByLabel('Retest question').fill('Find det([[3,2],[1,5]])');
  await page.getByLabel('Expected retest answer').fill('13');
  await page.getByRole('button', { name: 'Log Mistake to Galti Notebook' }).click();
  await expect(page.getByRole('heading', { name: /Fix your mistake in Matrices \(Determinant Sign Flip\)/i })).toBeVisible();
  await expect(page.getByText('Determinant Sign Flip', { exact: true })).toBeVisible();

  await page.getByPlaceholder('Solve without hints...').first().fill('13');
  await page.getByRole('button', { name: 'Verify No-Help Retest' }).first().click();
  await expect(page.getByText('MASTERED INDEPENDENTLY')).toBeVisible();

  // 3. Knowledge World: Pass No-Hint Boss Battle -> Unlocks Matrices ka Darwaza & +50 Earned Coins persisting across reload!
  await page.goto('/knowledge-world');
  await expect(page.getByRole('heading', { name: /Skill Map & No-Hint Boss Battles/i })).toBeVisible();
  await page.getByLabel('Boss answer for Matrices ka Darwaza').fill('17');
  await page.getByRole('button', { name: 'Challenge Boss (Matrices ka Darwaza)' }).click();
  await expect(page.getByTestId('world-earned-coins')).toContainText('50');

  await page.reload();
  await expect(page.getByTestId('world-earned-coins')).toContainText('50');
  await expect(page.getByText('Defend Matrices ka Darwaza')).toBeVisible();

  await ctx.close();
});
