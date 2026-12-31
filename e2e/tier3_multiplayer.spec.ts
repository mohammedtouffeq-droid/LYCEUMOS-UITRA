import { expect, test } from '@playwright/test';

const PASSWORD = process.env.LYCEUM_FIXTURE_PASSWORD || '';

test('Tier 3 live multiplayer E2E: server-persisted Doubt World, #study-channels & Academic Leagues', async ({ browser }) => {
  test.skip(!PASSWORD, 'Requires live FastAPI school fixtures (LYCEUM_FIXTURE_PASSWORD).');

  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // 1. Sign in via unified /school session
  await page.goto('/school');
  await page.locator('input[name="user_id"]').fill('sc_sam');
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in to school' }).click();
  await expect(page.getByRole('button', { name: 'Sign out of school' })).toBeVisible();

  // 2. Open /arena -> publish a real server-persisted Doubt World question & verify reload persistence
  await page.goto('/arena');
  await expect(page.getByRole('heading', { name: /Doubt World, Study Channels & Academic Leagues/i })).toBeVisible();
  await page.getByLabel('Doubt title').fill('How does row swapping affect matrix determinant sign?');
  await page.getByLabel('Doubt body').fill('When I swap two rows in a 2x2 matrix, does the determinant multiply by -1 every time?');
  await page.getByRole('button', { name: 'Publish Live Doubt' }).click();
  await expect(page.getByText('How does row swapping affect matrix determinant sign?')).toBeVisible();

  await page.reload();
  await expect(page.getByText('How does row swapping affect matrix determinant sign?')).toBeVisible();

  // 3. Open Slack-style # Study Channels tab -> verify #matrices-doubts & post a live message
  await page.getByRole('button', { name: /# Study Channels/i }).click();
  await expect(page.getByRole('button', { name: '#matrices-doubts' })).toBeVisible();
  await page.getByLabel('Channel message').fill('Sharing inverse matrix check: A * A^-1 = I');
  await page.getByRole('button', { name: 'Send to Channel' }).click();
  await expect(page.getByText('Sharing inverse matrix check: A * A^-1 = I')).toBeVisible();

  // 4. Open Academic Leagues tab -> verify Bronze Scholar standing & School Challenge section render
  await page.getByRole('button', { name: /Academic Leagues/i }).click();
  await expect(page.getByText(/Bronze Scholar/i).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /School-vs-School Weekly Challenge/i })).toBeVisible();

  await ctx.close();
});
