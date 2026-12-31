import { expect, test } from '@playwright/test';

const PASSWORD = process.env.LYCEUM_FIXTURE_PASSWORD || '';

test('Great Lyceum pillars E2E: account recovery UI, cloud progress sync round-trip, and institutional invite redeem', async ({ browser }) => {
  test.skip(!PASSWORD, 'Requires live FastAPI school fixtures (LYCEUM_FIXTURE_PASSWORD).');

  // 1. Signed-out Account Recovery UI (zero enumeration)
  const ctxGuest = await browser.newContext();
  const guestPage = await ctxGuest.newPage();
  await guestPage.goto('/school');
  await guestPage.locator('summary', { hasText: 'Account recovery' }).click();
  await guestPage.getByLabel('Account email').fill('nonexistent.student@example.test');
  await guestPage.getByRole('button', { name: 'Request recovery token' }).click();
  await expect(guestPage.locator('#main-content').getByRole('status')).toContainText('recovery instructions have been issued');
  await ctxGuest.close();

  // 2. Cloud Personal Learning Progress Sync round-trip across device clear (sc_sam)
  const ctxSam = await browser.newContext();
  const samPage = await ctxSam.newPage();
  await samPage.goto('/school');
  await samPage.locator('input[name="user_id"]').fill('sc_sam');
  await samPage.locator('input[name="password"]').fill(PASSWORD);
  await samPage.getByRole('button', { name: 'Sign in to school' }).click();
  await expect(samPage.getByRole('button', { name: 'Sign out of school' })).toBeVisible();

  // Seed device-local Matrices progress + bookmarks, push to cloud
  await samPage.evaluate(() => {
    localStorage.setItem('lyceum_matrices_journey_v1', JSON.stringify({
      diagnosticScore: 85,
      independentRetriesPassed: 2,
      masteryPercent: 80,
    }));
    localStorage.setItem('lyceum_lecture_bookmarks_v1', JSON.stringify([
      { id: 'bm-1', timestamp: 145, note: '2x2 determinant formula' },
    ]));
  });

  await samPage.locator('summary', { hasText: 'Cloud learning progress sync' }).click();
  await samPage.getByRole('button', { name: 'Save local progress to cloud' }).click();
  await expect(samPage.locator('#main-content').getByRole('status')).toContainText('Cloud learning progress saved (v1)');

  // Wipe localStorage (simulating new device) and restore from cloud
  await samPage.evaluate(() => localStorage.clear());
  const beforeRestore = await samPage.evaluate(() => localStorage.getItem('lyceum_matrices_journey_v1'));
  expect(beforeRestore).toBeNull();

  await samPage.getByRole('button', { name: 'Restore cloud progress' }).click();
  await expect(samPage.locator('#main-content').getByRole('status')).toContainText('Restored cloud progress (v1)');

  const restored = await samPage.evaluate(() => JSON.parse(localStorage.getItem('lyceum_matrices_journey_v1') || '{}'));
  expect(restored.diagnosticScore).toBe(85);
  expect(restored.storageScope).toBe('authenticated');
  await ctxSam.close();

  // 3. Institutional Admin generates scoped invite code -> unaffiliated student (sc_kim) redeems it
  const ctxAdmin = await browser.newContext();
  const adminPage = await ctxAdmin.newPage();
  await adminPage.goto('/school');
  await adminPage.locator('input[name="user_id"]').fill('sc_admin');
  await adminPage.locator('input[name="password"]').fill(PASSWORD);
  await adminPage.getByRole('button', { name: 'Sign in to school' }).click();
  await expect(adminPage.getByRole('button', { name: 'Sign out of school' })).toBeVisible();

  await adminPage.locator('summary', { hasText: 'Institutional onboarding & invite codes' }).click();
  await adminPage.getByRole('button', { name: 'Generate invite code' }).click();
  await expect(adminPage.locator('#main-content').getByRole('status')).toContainText('Invite code generated for student: LYC-');
  const statusText = (await adminPage.locator('#main-content').getByRole('status').textContent()) || '';
  const match = statusText.match(/(LYC-[A-Z0-9]+)/);
  expect(match).not.toBeNull();
  const inviteCode = match![1];
  await ctxAdmin.close();

  // sc_kim redeems the invite code in an isolated browser context
  const ctxKim = await browser.newContext();
  const kimPage = await ctxKim.newPage();
  await kimPage.goto('/school');
  await kimPage.locator('input[name="user_id"]').fill('sc_kim');
  await kimPage.locator('input[name="password"]').fill(PASSWORD);
  await kimPage.getByRole('button', { name: 'Sign in to school' }).click();
  await expect(kimPage.getByRole('button', { name: 'Sign out of school' })).toBeVisible();

  await kimPage.locator('summary', { hasText: 'Institutional onboarding & invite codes' }).click();
  await kimPage.locator('input[name="code"]').fill(inviteCode);
  await kimPage.getByRole('button', { name: 'Join institution' }).click();
  await expect(kimPage.locator('#main-content').getByRole('status')).toContainText('Institution invite redeemed.');

  // 4. GDPR / DPDP Data Portability Export + Right-to-Erasure (Account Deletion)
  await kimPage.locator('summary', { hasText: 'Privacy, data export & account deletion' }).click();
  await kimPage.getByRole('button', { name: 'Export my data (.json)' }).click();
  await expect(kimPage.locator('#main-content').getByRole('status')).toContainText('Personal data export downloaded (.json).');

  await kimPage.locator('input[name="confirm_phrase"]').fill('DELETE MY ACCOUNT');
  const deleteForm = kimPage.locator('form', { hasText: 'Permanently delete my account' });
  await deleteForm.locator('input[name="password"]').fill(PASSWORD);
  await deleteForm.getByRole('button', { name: 'Permanently delete my account' }).click();
  await expect(kimPage.locator('#main-content').getByRole('status')).toContainText('permanently erased');
  await expect(kimPage.getByRole('button', { name: 'Sign in to school' })).toBeVisible();
  await ctxKim.close();
});
