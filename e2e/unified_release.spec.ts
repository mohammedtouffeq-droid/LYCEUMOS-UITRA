import { expect, test } from '@playwright/test';

test('the combined home shows a release identifier and working study destinations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {name: 'Your study space'})).toBeVisible();
  await expect(page.getByText(/Lyceum · Study workspace (local|[0-9a-f]{7})/)).toBeVisible();
  for (const path of ['/today', '/knowledge-world', '/arena', '/learn/matrices']) {
    await expect(page.locator('a[href="' + path + '"]:visible').first()).toBeVisible();
    expect((await page.request.get(path)).status()).toBe(200);
  }
});

test('retired bookmarks keep the lesson context', async ({ request }) => {
  for (const [legacy, target] of [['video-lectures', 'learn'], ['curriculum', 'learn'], ['scanner', 'practice']]) {
    const response = await request.get('/' + legacy + '?subject=Math');
    expect(response.status()).toBe(200);
    expect(new URL(response.url()).pathname).toBe('/' + target);
    expect(new URL(response.url()).searchParams.get('subject')).toBe('Math');
  }
});

test('switching the tutor provider clears the unsent personal key', async ({ page }) => {
  await page.goto('/tutor');
  await page.getByRole('button', { name: 'Use personal AI key' }).click();
  const input = page.getByLabel('Personal AI API Key');
  await input.fill('local-only-release-fixture');
  const provider = page.getByLabel('Live AI Provider');
  await provider.selectOption((await provider.inputValue()) === 'groq' ? 'gemini' : 'groq');
  await expect(input).toHaveValue('');
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain('local-only-release-fixture');
});

test('public school entry points keep fictional roles out of the production UI', async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE === 'true', 'Production-mode check');
  await page.goto('/doubt-world?subject=Mathematics&chapter=Matrices');
  await expect(page.getByRole('link', {name: 'Ask Tutor', exact: true})).toHaveAttribute('href', /tutor\?.*chapter=Matrices/);
  await expect(page.getByTestId('doubt-login-name')).toHaveCount(0);
  await page.goto('/classroom');
  await expect(page.getByRole('link', {name: 'Open school workspace'})).toHaveAttribute('href', '/school');
  await expect(page.locator('body')).not.toContainText('fictional accounts');
});
