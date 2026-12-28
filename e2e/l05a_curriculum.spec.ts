import { test, expect } from '@playwright/test';

test.describe('L05-A Curriculum & Content Expansion', () => {
  test('36 curated resources (34 verified videos + 2 text guides), multi-publisher filtering & search', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/learn');

    await expect(page.getByTestId('learn-tab-browse')).toContainText('All Lectures (36)');

    // Search for Calculus / Integration (3Blue1Brown)
    await page.getByTestId('learn-search-input').fill('fundamental theorem');
    await expect(page.getByTestId('lecture-card-lec-3b1b-calc-8')).toBeVisible();

    // Search for Newton's Laws (CrashCourse Physics)
    await page.getByTestId('learn-search-input').fill("Newton's Laws");
    await expect(page.getByTestId('lecture-card-lec-phys-newton')).toBeVisible();

    // Unavailable video / text-only resource shows honest fallback
    await page.getByTestId('learn-search-input').fill('Gravitation');
    await page.getByTestId('open-lecture-lec-tsbie-gravitation-text').click();
    await expect(page.getByTestId('low-bandwidth-outline')).toContainText('Video Embed Unavailable');
  });
});
