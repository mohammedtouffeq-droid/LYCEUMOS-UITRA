import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.L06_SHOT_DIR || '';

async function shot(page: any, filename: string) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage: true });
}

test.describe('L06 Advanced Doubt World — Two-Session Persistence, AI Hints & Authorization', () => {
  test('1. Student A posts -> Student B answers -> Student A accepts -> Both refresh & verify + Teacher-role & 403 unauthorized checks', async ({ browser, request }) => {
    const inst = `inst-l06-${Date.now()}`;

    // Context A: Student A (isolated browser session)
    const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageA = await ctxA.newPage();
    await pageA.goto('/doubt-world');
    await pageA.getByTestId('doubt-login-name').fill('Aarav StudentA');
    await pageA.getByTestId('doubt-login-role').selectOption('student');
    await pageA.getByTestId('doubt-login-inst').fill(inst);
    await pageA.getByTestId('doubt-login-submit').click();

    // Student A posts a doubt with preview + attempted solution
    await pageA.getByTestId('doubt-open-composer-btn').click();
    await pageA.getByTestId('doubt-title-input').fill('How to compute det([[7,4],[3,8]])?');
    await pageA.getByTestId('doubt-desc-input').fill('Please help verify my determinant step for [[7,4],[3,8]].');
    await pageA.getByTestId('doubt-attempt-input').fill('I computed 7*8 = 56 and 4*3 = 12.');
    await pageA.getByTestId('doubt-preview-toggle').click();
    await expect(pageA.getByTestId('doubt-preview-card')).toContainText('How to compute det([[7,4],[3,8]])?');
    await pageA.getByTestId('doubt-publish-btn').click();
    await expect(pageA.getByTestId('doubt-detail')).toContainText('How to compute det([[7,4],[3,8]])?');

    // Verify AI Hint Assistance withholds final answer (44) first!
    await pageA.getByTestId('doubt-ai-hint-btn').click();
    await expect(pageA.getByTestId('doubt-ai-assist-output')).toContainText('AI Hint Assistance');
    await expect(pageA.getByTestId('doubt-ai-assist-output')).not.toContainText('44');

    // Context B: Student B (completely separate isolated browser session)
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageB = await ctxB.newPage();
    await pageB.goto('/doubt-world');
    await pageB.getByTestId('doubt-login-name').fill('Meera StudentB');
    await pageB.getByTestId('doubt-login-role').selectOption('student');
    await pageB.getByTestId('doubt-login-inst').fill(inst);
    await pageB.getByTestId('doubt-login-submit').click();

    // Student B sees Student A's doubt from server persistence and posts an answer
    await expect(pageB.getByTestId('doubt-feed')).toContainText('How to compute det([[7,4],[3,8]])?');
    await pageB.locator('[data-testid^="open-doubt-"]').first().click();
    await pageB.getByTestId('doubt-answer-input').fill('Subtract off-diagonal from main diagonal: 56 - 12 = 44.');
    await pageB.getByTestId('doubt-answer-steps-input').fill('Compute 7*8 = 56\nCompute 4*3 = 12\nSubtract: 56 - 12 = 44');
    await pageB.getByTestId('doubt-answer-submit').click();
    await expect(pageB.getByTestId('doubt-answers-list')).toContainText('56 - 12 = 44');

    // Student A refreshes, sees Student B's answer, and accepts it
    await pageA.reload();
    await pageA.locator('[data-testid^="open-doubt-"]').first().click();
    await expect(pageA.getByTestId('doubt-answers-list')).toContainText('56 - 12 = 44');
    await pageA.locator('[data-testid^="accept-answer-"]').first().click();
    await expect(pageA.getByTestId('accepted-solution-badge')).toBeVisible();
    await shot(pageA, 'l06-doubt-world-desktop.png');

    // Both Student A and Student B refresh and verify persisted Resolved + Accepted state
    await pageA.reload();
    await expect(pageA.getByTestId('doubt-feed')).toContainText('Resolved');
    await pageB.reload();
    await expect(pageB.getByTestId('doubt-feed')).toContainText('Resolved');

    // Student B reports an answer via UI
    await pageB.locator('[data-testid^="open-doubt-"]').first().click();
    await pageB.locator('[data-testid^="report-answer-"]').first().click();
    await pageB.getByTestId('doubt-report-reason').fill('Testing moderation report workflow');
    await pageB.getByTestId('doubt-report-submit').click();
    await expect(pageB.getByTestId('doubt-notice-banner')).toContainText('Report submitted');

    // Authorization checks via API: unauthenticated -> 401; student trying teacher_verify -> 403
    const unauth = await request.get('/api/doubts');
    expect(unauth.status()).toBe(401);

    const listRes = await request.get('/api/doubts', {
      headers: {
        'x-lyceum-actor-id': `student-meera-${inst}`,
        'x-lyceum-actor-name': 'Meera StudentB',
        'x-lyceum-actor-role': 'student',
        'x-lyceum-institution-id': inst,
      },
    });
    const listData = await listRes.json();
    const doubtId = listData.doubts[0].id;
    const answerId = listData.doubts[0].answers[0].id;

    const studentVerifyAttempt = await request.post('/api/doubts', {
      headers: {
        'x-lyceum-actor-id': `student-meera-${inst}`,
        'x-lyceum-actor-name': 'Meera StudentB',
        'x-lyceum-actor-role': 'student',
        'x-lyceum-institution-id': inst,
      },
      data: { action: 'teacher_verify', doubtId, answerId },
    });
    expect(studentVerifyAttempt.status()).toBe(403);

    const unauthorizedDeleteAttempt = await request.post('/api/doubts', {
      headers: {
        'x-lyceum-actor-id': `student-meera-${inst}`,
        'x-lyceum-actor-name': 'Meera StudentB',
        'x-lyceum-actor-role': 'student',
        'x-lyceum-institution-id': inst,
      },
      data: { action: 'delete_doubt', doubtId },
    });
    expect(unauthorizedDeleteAttempt.status()).toBe(403);

    await ctxA.close();
    await ctxB.close();
  });

  test('2. Mobile viewport (390x844) layout on Doubt World has zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/doubt-world');
    await expect(page.getByTestId('doubt-auth-gate')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    await shot(page, 'l06-doubt-world-mobile.png');
  });
});
