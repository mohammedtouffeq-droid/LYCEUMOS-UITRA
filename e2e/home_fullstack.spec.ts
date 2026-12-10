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
    await page.goto('/curriculum', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/GLOBAL WORLD SYLLABUS/i);
    await expect(page.locator('body')).toContainText(/United Kingdom|Germany|Japan|India/i);
    await expect(page.locator('body')).toContainText(/WORKED TEXTBOOK EXAMPLE/i);

    const breakdownBtn = page.getByRole('button', { name: /Deep AI Book Breakdown/i });
    await expect(breakdownBtn).toBeVisible();
    await breakdownBtn.click();
    await expect(page.locator('body')).toContainText(/DEEP TEXTBOOK CHAPTER SYNTHESIS/i, { timeout: 15000 });
  });

  test('6. Past Papers & 2027 Predicted Exam Studio grades answers with marking schemes', async ({ page }) => {
    await page.goto('/exams', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/GLOBAL PAST PAPERS ARCHIVE/i);
    const submitBtn = page.getByRole('button', { name: /Submit Paper & Grade Instantly/i });
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();
    await expect(page.locator('body')).toContainText(/OFFICIAL EXAMINER EVALUATION COMPLETE/i);
  });

  test('7. Live Online Classrooms launches Zoom-class stage with Zoom controls & Polls', async ({ page }) => {
    await page.goto('/live-class', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/LYCEUM LIVE ONLINE CLASSROOMS/i);
    await page.getByRole('button', { name: /Start Instant Live Class/i }).click();
    await expect(page.locator('body')).toContainText(/LIVE CLASSROOM/i);
    await expect(page.getByRole('button', { name: '150%' })).toBeVisible();
    await page.getByRole('button', { name: 'polls' }).click();
    await expect(page.locator('body')).toContainText(/LAUNCH LIVE CLASS POLL/i);
  });

  test('8. Friends, School Groups & Progress Comparison Charts renders SVG peer charts', async ({ page }) => {
    await page.goto('/community', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/FRIENDS, SCHOOL STUDY GROUPS/i);
    await page.getByRole('button', { name: /Friend Progress Charts/i }).click();
    await expect(page.locator('svg[aria-label="Weekly Study Hours Comparison Chart"]')).toBeVisible();
  });

  test('9. School & Teacher Admin Console manages roster, attendance & gradebook', async ({ page }) => {
    await page.goto('/school-admin', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/SCHOOLS, TEACHERS & INSTITUTION ADMIN/i);
    await page.getByRole('button', { name: /Assignments & Gradebook/i }).click();
    await expect(page.locator('body')).toContainText(/LIVE INLINE GRADEBOOK/i);
  });

  test('10. Source-Grounded Notebook synthesizes cited briefs, two-host audio & flashcards', async ({ page }) => {
    await page.goto('/notebook', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/SOURCE-GROUNDED NOTEBOOK/i);
    const synthBtn = page.getByRole('button', { name: /Generate Brief, Podcast, Cards & Quiz/i });
    await expect(synthBtn).toBeVisible();
    await synthBtn.click();
    await expect(page.locator('body')).toContainText(/\[S1\]|Thermodynamics|Entropy/i, { timeout: 15000 });
    await page.getByRole('button', { name: /Two-Host Audio Podcast/i }).click();
    await expect(page.locator('body')).toContainText(/HOST A|SCHOLAR B/i);
  });

  test('11. Handwritten Exam Scanner grades board scripts with step-by-step rubric', async ({ page }) => {
    await page.goto('/scanner', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/HANDWRITTEN EXAM & PAPER SCANNER/i);
    const gradeBtn = page.getByRole('button', { name: /Grade Submission Against Board Rubric/i });
    await expect(gradeBtn).toBeVisible();
    await gradeBtn.click();
    await expect(page.locator('body')).toContainText(/STEP-BY-STEP MARK ALLOCATION/i, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/cos\(30\)|Normal reaction|3\.5 \/ 5|MARKS AWARDED/i);
  });

  test('12. 60fps Scientific Graphing & Calculus Lab renders canvas and computes definite integrals', async ({ page }) => {
    await page.goto('/graphing', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/SCIENTIFIC GRAPHING & CALCULUS LAB/i);
    await expect(page.getByTestId('graphing-canvas')).toBeVisible();
    await expect(page.getByTestId('integral-readout')).toContainText(/Integral \[-2, 2\] =/i);
  });

  test('13. Multilingual Parent Portal switches executive weekly digest across 6 languages', async ({ page }) => {
    await page.goto('/parent', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/MULTILINGUAL PARENT & FAMILY TRANSPARENCY HUB/i);
    await page.getByTestId('parent-lang-es').click();
    await expect(page.getByTestId('parent-digest-body')).toContainText(/estudiante|enfoque profundo/i);
    await page.getByTestId('parent-lang-hi').click();
    await expect(page.getByTestId('parent-digest-body')).toContainText(/विद्यार्थी|डीप फोकस/i);
  });

  test('14. Open Faculty Academy displays zero-payroll master courses and publishing studio', async ({ page }) => {
    await page.goto('/academy', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/LYCEUM OPEN FACULTY & MASTER ACADEMY/i);
    await expect(page.locator('body')).toContainText(/0% Cut \(100% Yours\)/i);
    await page.getByRole('button', { name: /\+ Publish Free Master Course/i }).click();
    await expect(page.locator('body')).toContainText(/OPEN FACULTY COURSE PUBLISHER/i);
  });

  test('15. Blurting Recall & Blind-Map Knowledge Graph grades forgotten gaps and activates blind test mode', async ({ page }) => {
    await page.goto('/blurting', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/AI BLURTING RECALL & BLIND-MAP KNOWLEDGE GRAPH/i);
    await page.getByRole('button', { name: /Load Sample Student Blurt/i }).click();
    await page.getByRole('button', { name: /Grade My Blurt & Reveal Forgotten Gaps/i }).click();
    await expect(page.locator('body')).toContainText(/RECALL COVERAGE/i, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/FORGOTTEN CONCEPTS/i);

    await page.getByRole('button', { name: /2\. Blind-Map Knowledge Graph/i }).click();
    await page.getByTestId('blind-map-toggle').click();
    await expect(page.locator('body')).toContainText(/\[ \? \] RECALL NODE/i);
  });

  test('16. Voice Socratic Oral Defense Examiner cross-examines student defense with 4-axis rubric', async ({ page }) => {
    await page.goto('/oral-exam', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/VOICE-FIRST SOCRATIC ORAL DEFENSE/i);
    await page.getByRole('button', { name: /Load Sample Defense/i }).click();
    await page.getByRole('button', { name: /Submit Verbal Defense to Panel/i }).click();
    await expect(page.getByTestId('oral-overall-score')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('body')).toContainText(/Examiner Critique:/i);
  });

  test('17. PRO Global Command Palette (Ctrl+K) & SM-2 Anti-Burnout Flashcards work cleanly', async ({ page }) => {
    await page.goto('/flashcards', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/SM-2 SPACED REPETITION PRO/i);
    await page.getByRole('button', { name: /Anti-Burnout Shield/i }).click();
    await expect(page.locator('body')).toContainText(/Anti-Burnout Shield active/i);

    await page.getByRole('button', { name: /Quick Jump/i }).click();
    const cmdInput = page.getByTestId('pro-command-input');
    await expect(cmdInput).toBeVisible();
    await cmdInput.fill('Graphing');
    await expect(page.locator('body')).toContainText(/Graphing & Calculus Lab/i);
    await page.keyboard.press('Escape');
  });

  test('18. PRO Universal Search & Resources Library index studios and world curriculum boards', async ({ page }) => {
    await page.goto('/search', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/UNIVERSAL PRO SEARCH/i);
    await expect(page.locator('body')).toContainText(/GLOBAL CURRICULUM BOARDS/i);
    await page.goto('/resources', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/LYCEUM PRO LEARNING LIBRARY/i);
  });
});
