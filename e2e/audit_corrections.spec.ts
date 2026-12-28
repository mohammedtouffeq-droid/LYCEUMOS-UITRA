import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.AUDIT_SHOT_DIR || '';

async function shot(page: any, filename: string) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage: true });
}

test.describe('Audit Correction Sprint — Browser Regression Suite', () => {
  test('1. Shared-device privacy clears scratchpad, bookmarks & saved concepts while preserving unrelated storage', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Seed all guest learning keys + an unrelated non-Lyceum key
    await page.evaluate(() => {
      localStorage.setItem('lyceum_student_profile_v1', JSON.stringify({ board: 'Telangana Intermediate', gradeOrYear: 'First Year', subjects: ['Mathematics'], language: 'English', dailyMinutes: 60, difficultSubjects: [], goals: [] }));
      localStorage.setItem('lyceum_tutor_scratchpad_v4', 'Student A secret scratchpad');
      localStorage.setItem('lyceum_lecture_bookmarks_v1', JSON.stringify({ 'lec-matrices-intro': [{ id: '1', timestamp: '01:20', label: 'Row x Col' }] }));
      localStorage.setItem('lyceum_saved_concepts_v1', JSON.stringify([{ id: '1', concept: 'Determinant' }]));
      localStorage.setItem('unrelated_school_browser_pref', 'keep-me');
    });

    await page.reload();
    await expect(page.getByTestId('clear-guest-data-btn')).toBeVisible();
    await page.getByTestId('clear-guest-data-btn').click();

    const remaining = await page.evaluate(() => ({
      scratchpad: localStorage.getItem('lyceum_tutor_scratchpad_v4'),
      bookmarks: localStorage.getItem('lyceum_lecture_bookmarks_v1'),
      concepts: localStorage.getItem('lyceum_saved_concepts_v1'),
      unrelated: localStorage.getItem('unrelated_school_browser_pref'),
    }));

    expect(remaining.scratchpad).toBeNull();
    expect(remaining.bookmarks).toBeNull();
    expect(remaining.concepts).toBeNull();
    expect(remaining.unrelated).toBe('keep-me');
  });

  test('2. Progress consistency: Independent Retry mastery reflected identically on /learn/matrices and /progress across refresh', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/learn/matrices');

    // Pass ONLY the Independent Retry (leave first independent check untouched)
    await page.getByTestId('retry-opt-0').click();
    await page.getByTestId('retry-submit-btn').click();
    await expect(page.getByTestId('matrices-mastery-status')).toHaveText('Mastery Earned (Independent)');

    // Navigate via visible sidebar Progress link (not direct goto)
    await page.locator('aside').first().getByRole('link', { name: 'Progress', exact: true }).click();
    await expect(page).toHaveURL(/\/progress/);
    await expect(page.getByTestId('progress-matrices-pct')).toHaveText('20%');
    await expect(page.getByTestId('progress-matrices-mastery')).toHaveText('Mastery Earned (Independent)');

    // Persists after refresh
    await page.reload();
    await expect(page.getByTestId('progress-matrices-pct')).toHaveText('20%');
    await expect(page.getByTestId('progress-matrices-mastery')).toHaveText('Mastery Earned (Independent)');
  });

  test('3. Actual WCAG 2.1 AA contrast ratio (>= 4.5:1) on primary buttons + desktop & mobile screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const cta = page.getByTestId('home-onboarding-cta');
    const ratio = await cta.evaluate(el => {
      const parseRgb = (str: string) => (str.match(/\d+/g) || ['0', '0', '0']).slice(0, 3).map(Number);
      const lum = ([r, g, b]: number[]) => {
        const a = [r, g, b].map(v => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
      };
      const cs = getComputedStyle(el);
      const l1 = lum(parseRgb(cs.backgroundColor));
      const l2 = lum(parseRgb(cs.color));
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    await shot(page, 'audit-home-desktop.png');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    await shot(page, 'audit-home-mobile.png');
  });
});
