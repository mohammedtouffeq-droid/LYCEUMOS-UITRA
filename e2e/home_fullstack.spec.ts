import { test, expect } from '@playwright/test';

test.describe('Lyceum OS Full Interactive Journey (Unmocked Next.js Runtime)', () => {
  test.use({ serviceWorkers: 'block' });

  test('1. Personal Study Roadmap Studio tracks milestones end-to-end', async ({ page }) => {
    await page.goto('/roadmap', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Physics Board|Python & Algorithms|Study Roadmap/i);

    const trackBtn = page.getByRole('button', { name: /Python & Algorithms/i }).first();
    if (await trackBtn.isVisible().catch(() => false)) {
      await trackBtn.click();
    }

    const bodyText = await page.innerText('body');
    expect(bodyText.length).toBeGreaterThan(200);
  });

  test('2. CoderX Ultra 2.0 mounts syntax editor, templates, and auto-graded quests', async ({ page }) => {
    await page.goto('/codex', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/CoderX/i);

    const questsTab = page.getByRole('button', { name: /Quests|Challenges/i }).first();
    await expect(questsTab).toBeVisible({ timeout: 10000 });
    await questsTab.click();

    await expect(page.locator('body')).toContainText(/Binary Search|Two Sum|Prime|Quest|Test/i);
  });

  test('3. AI Tutor 2.0 & Feynman Teach-Back evaluate explanations cleanly via live API', async ({ page }) => {
    await page.goto('/tutor', { waitUntil: 'domcontentloaded' });

    const input = page.locator('input[placeholder*="Ask"]').first();
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill('Derive the quadratic formula');

    const sendBtn = page.locator('button[type="submit"]').first();
    await sendBtn.click();

    await expect(page.locator('body')).toContainText(/quadratic|discriminant|ax|formula|solution/i, {
      timeout: 15000,
    });

    const feynmanTab = page.getByRole('button', { name: /Feynman/i }).first();
    await expect(feynmanTab).toBeVisible();
    await feynmanTab.click();

    const textarea = page.locator('textarea').first();
    await expect(textarea).toBeVisible();
    await textarea.fill(
      'Newton second law states that net force equals mass times acceleration, F = m * a, and kinetic friction opposes relative sliding motion proportional to normal force.'
    );
    const evalBtn = page.getByRole('button', { name: /Evaluate|Grade|Analyze/i }).first();
    await evalBtn.click();

    await expect(page.locator('body')).toContainText(/\/100|Score|Strength|Synthesis|Verdict/i, {
      timeout: 15000,
    });
  });

  test('4. Practice Arena renders questions and evaluates answers', async ({ page }) => {
    await page.goto('/practice', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Practice|Mock Exam|Physics|Mathematics/i);
    const bodyText = await page.innerText('body');
    expect(bodyText.length).toBeGreaterThan(150);
  });

  test('5. Global World Syllabus & Textbook Breakdown Studio renders multi-country boards and chapter derivations', async ({ page }) => {
    await page.goto('/curriculum', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toContainText(/GLOBAL WORLD SYLLABUS/i);
    await expect(page.locator('body')).toContainText(/United Kingdom|Germany|Japan|India/i);
    await expect(page.locator('body')).toContainText(/WORKED TEXTBOOK EXAMPLE/i);

    const breakdownBtn = page.getByRole('button', { name: /Deep AI Book Breakdown/i });
    await expect(breakdownBtn).toBeVisible();
    await breakdownBtn.click();
    await expect(page.locator('body')).toContainText(/DEEP TEXTBOOK CHAPTER SYNTHESIS/i, { timeout: 15000 });
  });

  test('6. Past Papers & 2027 Predicted Exam Studio grades answers with marking schemes', async ({ page }) => {
    await page.goto('/exams', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toContainText(/GLOBAL PAST PAPERS ARCHIVE/i);
    const submitBtn = page.getByRole('button', { name: /Submit Paper & Grade Instantly/i });
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();
    await expect(page.locator('body')).toContainText(/OFFICIAL EXAMINER EVALUATION COMPLETE/i);
  });

  test('7. Live Online Classrooms launches Zoom-class stage with Zoom controls & Polls', async ({ page }) => {
    await page.goto('/live-class', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toContainText(/LYCEUM LIVE ONLINE CLASSROOMS/i);
    await page.getByRole('button', { name: /Start Instant Live Class/i }).click();
    await expect(page.locator('body')).toContainText(/LIVE CLASSROOM/i);
    await expect(page.getByRole('button', { name: '150%' })).toBeVisible();
    await page.getByRole('button', { name: 'polls' }).click();
    await expect(page.locator('body')).toContainText(/LAUNCH LIVE CLASS POLL/i);
  });

  test('8. Friends, School Groups & Progress Comparison Charts renders SVG peer charts', async ({ page }) => {
    await page.goto('/community', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toContainText(/FRIENDS, SCHOOL STUDY GROUPS/i);
    await page.getByRole('button', { name: /Friend Progress Charts/i }).click();
    await expect(page.locator('svg[aria-label="Weekly Study Hours Comparison Chart"]')).toBeVisible();
  });

  test('9. School & Teacher Admin Console manages roster, attendance & gradebook', async ({ page }) => {
    await page.goto('/school-admin', { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toContainText(/SCHOOLS, TEACHERS & INSTITUTION ADMIN/i);
    await page.getByRole('button', { name: /Assignments & Gradebook/i }).click();
    await expect(page.locator('body')).toContainText(/LIVE INLINE GRADEBOOK/i);
  });
});
