import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';

/**
 * Real Unmocked Full-Stack E2E Test Suite
 *
 * Requirements:
 * - NO API interception / NO page.route mocks.
 * - Browser -> Next.js (Port 3000) -> FastAPI (Port 8000) -> SQLite Database.
 * - Authenticated with real persistent account 'runtime_test_student'.
 * - Verifies real data rendering, navigation, and Layer A <-> Layer B switching.
 */

test.describe('Real Unmocked Full-Stack E2E Journey', () => {
  test.use({ serviceWorkers: 'block' });

  test('Real Authenticated Full-Stack Journey: Home, Cockpit, Universe, Search, and Account', async ({ context, page }) => {
    // 1. Generate authoritative token from backend auth engine
    const token = execSync(
      'python -c "import auth; print(auth.create_token(\'runtime_test_student\', \'student\'))"',
      { cwd: './backend' }
    ).toString().trim();

    expect(token).toBeTruthy();

    // 2. Attach real authentication cookie to browser context
    await context.addCookies([
      {
        name: 'lyceum_session',
        value: token,
        domain: '127.0.0.1',
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
      },
      {
        name: 'lyceum_session',
        value: token,
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
      },
    ]);

    // 3. Load real Home page (no page.route mocking anywhere)
    await page.goto('/');

    // 4. Verify real learner name rendered from SQLite database
    const heading = page.locator('h2');
    await expect(heading).toBeVisible({ timeout: 10_000 });
    await expect(heading).toContainText('Welcome back, Runtime Tester.');

    // 5. Verify real Server Metrics Deck rendered
    await expect(page.locator('article.metric-card').filter({ hasText: 'Current Streak' })).toBeVisible();
    await expect(page.locator('article.metric-card').filter({ hasText: 'Total XP' })).toBeVisible();

    // 6. Verify Header Search button and navigate to real /search
    const header = page.locator('header.topbar');
    await expect(header).toBeVisible();
    const searchBtn = header.locator('a[href="/search"]');
    await expect(searchBtn).toBeVisible();
    await searchBtn.click();
    await expect(page).toHaveURL(/\/search/);

    // 7. Return to Home
    await page.goto('/');
    await expect(page.locator('h2')).toContainText('Welcome back, Runtime Tester.');

    // 8. Verify Header Profile button and navigate to real /account
    const profileBtn = header.locator('a[href="/account"]');
    await expect(profileBtn).toBeVisible();
    await profileBtn.click();
    await expect(page).toHaveURL(/\/account/);

    // 9. Return to Home
    await page.goto('/');
    await expect(page.locator('h2')).toContainText('Welcome back, Runtime Tester.');

    // 10. Verify Cockpit is currently active
    await expect(page.locator('#panel-cockpit')).toBeVisible();

    // 11. Switch to Lyceum Universe layer (Layer B)
    const universeTab = page.getByRole('tab', { name: /Lyceum Universe/i });
    await expect(universeTab).toBeVisible();
    await universeTab.click();

    // 12. Verify Universe View is active with Knowledge Constellation & Ecosystem
    await expect(page.locator('#panel-universe')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Lyceum Universe View' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Knowledge Constellation' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Everything Lyceum Ecosystem' })).toBeVisible();

    // 13. Switch back to Cockpit seamlessly with zero reload
    const cockpitTab = page.getByRole('tab', { name: /Learning Cockpit/i });
    await cockpitTab.click();
    await expect(page.locator('#panel-cockpit')).toBeVisible();

    // 14. Verify Mobile Bottom Navigation has all 5 canonical routes
    const mobileNav = page.locator('nav.mobile-nav');
    const navLinks = mobileNav.locator('a');
    await expect(navLinks).toHaveCount(5);
    const hrefs = await navLinks.evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(['/', '/learn', '/social', '/search', '/account']);
  });
});
