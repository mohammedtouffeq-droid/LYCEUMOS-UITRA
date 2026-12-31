import { test, expect } from '@playwright/test';

import { RESOURCE_REGISTRY } from '../apps/web/lib/resourceRegistry';

test.describe('L05-A Curriculum & Content Expansion', () => {
  test('Curated video and text inventory, multi-publisher filtering & search', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/learn');

    const videos = RESOURCE_REGISTRY.filter(item => item.youtubeId);
    expect(new Set(videos.map(item => item.youtubeId)).size).toBeGreaterThanOrEqual(54);
    expect(RESOURCE_REGISTRY.length - videos.length).toBeGreaterThanOrEqual(2);
    await expect(page.getByTestId('learn-tab-browse')).toHaveText(`All Lectures (${RESOURCE_REGISTRY.length})`);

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
