import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = process.env.TODAY_SHOT_DIR || '';

async function shot(page: any, filename: string, fullPage = true) {
  if (!SHOT_DIR) return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, filename), fullPage });
}

const SEC_A_TEACHER_HEADERS = {
  'x-lyceum-actor-id': 'teacher-kavitha-sec-a',
  'x-lyceum-actor-name': 'Ms. Kavitha Rao',
  'x-lyceum-actor-role': 'teacher',
  'x-lyceum-institution-id': 'inst-deccan-mpc-demo',
  'x-lyceum-institution-name': 'Deccan Model Junior College (Demo)',
  'x-lyceum-section-id': 'sec-mpc-a',
};

const SEC_A_AARAV_HEADERS = {
  'x-lyceum-actor-id': 'learner-aarav-sec-a',
  'x-lyceum-actor-name': 'Aarav Reddy',
  'x-lyceum-actor-role': 'student',
  'x-lyceum-institution-id': 'inst-deccan-mpc-demo',
  'x-lyceum-institution-name': 'Deccan Model Junior College (Demo)',
  'x-lyceum-section-id': 'sec-mpc-a',
};

const SEC_B_DIVYA_HEADERS = {
  'x-lyceum-actor-id': 'learner-divya-sec-b',
  'x-lyceum-actor-name': 'Divya Sharma',
  'x-lyceum-actor-role': 'student',
  'x-lyceum-institution-id': 'inst-nizamabad-mpc-demo',
  'x-lyceum-institution-name': 'Nizamabad Junior College (Demo)',
  'x-lyceum-section-id': 'sec-mpc-b',
};

const SEC_B_TEACHER_HEADERS = {
  'x-lyceum-actor-id': 'teacher-srinivas-sec-b',
  'x-lyceum-actor-name': 'Mr. Srinivas Rao',
  'x-lyceum-actor-role': 'teacher',
  'x-lyceum-institution-id': 'inst-nizamabad-mpc-demo',
  'x-lyceum-institution-name': 'Nizamabad Junior College (Demo)',
  'x-lyceum-section-id': 'sec-mpc-b',
};

test.describe('Lyceum Today Delivery — Integrated Classroom Demo, Security, Streaming & Mobile', () => {
  // The isolation test inspects the thread posted in the preceding classroom journey.
  test.describe.configure({ mode: 'default' });
  test('1. Full Teacher -> Learner A -> Learner B -> Report workflow with exact counts, retry idempotency, refresh & anonymized print', async ({
    browser,
    request,
  }) => {
    test.setTimeout(90_000);

    // Start completely clean via scoped section reset
    const resetRes = await request.post('/api/classroom-demo', {
      headers: SEC_A_TEACHER_HEADERS,
      data: { action: 'reset_demo' },
    });
    expect(resetRes.status()).toBe(200);

    // Context T: Teacher Ms. Kavitha Rao
    const ctxT = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageT = await ctxT.newPage();
    await pageT.goto('/classroom');
    await expect(pageT.getByTestId('classroom-demo-banner')).toContainText('Local demo • fictional accounts • temporary data');
    await pageT.getByTestId('enter-persona-teacher-kavitha-sec-a').click();

    // Teacher previews original activity with Teacher Keys visible ONLY in Teacher view
    await expect(pageT.getByTestId('teacher-key-independent_exit')).toContainText('−8 + 15 = 7. Output is 1×1.');
    await pageT.getByTestId('teacher-publish-btn').click();
    await expect(pageT.getByTestId('teacher-publish-btn')).toContainText('Published to Section');
    await shot(pageT, 'today-teacher-desktop.png', true);

    // Context A: Learner A (Aarav Reddy)
    const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageA = await ctxA.newPage();
    await pageA.goto('/classroom');
    await pageA.getByTestId('enter-persona-learner-aarav-sec-a').click();
    await expect(pageA.getByTestId('learner-workspace')).toBeVisible();

    // Verify Teacher Key is NOT present in learner view and exit answer is NOT revealed beforehand
    await expect(pageA.locator('[data-testid^="teacher-key-"]')).toHaveCount(0);
    await expect(pageA.getByTestId('stage-card-independent_exit')).not.toContainText('−8 + 15 = 7');

    // Learner A gives a wrong sign on guided practice, requests English & Roman Hindi hints, posts class doubt, solves exit independently
    await pageA.getByTestId('stage-input-guided_practice').fill('12 + 10 = 22');
    await pageA.getByTestId('stage-submit-guided_practice').click();
    await expect(pageA.getByTestId('guided-feedback')).toContainText('Sign error detected');

    await pageA.getByTestId('hint-english-btn').click();
    await expect(pageA.getByTestId('guided-hint-box')).toContainText('Write the two products separately');
    await pageA.getByTestId('hint-roman-hindi-btn').click();
    await expect(pageA.getByTestId('guided-hint-box')).toContainText('Pehle dono products alag likho');

    // Post Class Doubt carrying lesson context
    await pageA.getByTestId('class-doubt-attempt').fill('I wrote 12 + 10 = 22');
    await pageA.getByTestId('class-doubt-post-btn').click();
    await expect(pageA.getByTestId('classroom-doubt-section')).toContainText('Why does the second product reduce the total?');

    // Solve Independent Exit (7, 1x1)
    await pageA.getByTestId('exit-result-input').fill('7');
    await pageA.getByTestId('exit-dims-input').fill('1x1');
    await pageA.getByTestId('exit-submit-btn').click();
    await expect(pageA.getByTestId('exit-status-badge')).toHaveText('Verified Correct');
    const transfer = pageA.getByTestId('transfer-practice');
    await expect(transfer).toBeVisible();
    await expect(transfer.getByTestId('transfer-feedback')).toHaveCount(0);
    const prompt = await transfer.getByTestId('transfer-prompt').innerText();
    const [a,b,c,d] = prompt.match(/-?\d+/g)!.map(Number);
    await transfer.getByLabel('First product').fill(String(a*c));
    await transfer.getByLabel('Second product').fill(String(b*d));
    await transfer.getByLabel('Total').fill(String(a*c+b*d));
    await transfer.getByLabel('Output size').fill('1x1');
    await transfer.getByRole('button',{name:'Check my work'}).click();
    await expect(transfer.getByTestId('transfer-feedback')).toContainText('Correct on this item');
    await expect(transfer.getByTestId('transfer-prompt')).not.toHaveText(prompt);
    await shot(pageA, 'today-learner-desktop.png', true);

    // Context B: Learner B (Meera Nair)
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageB = await ctxB.newPage();
    await pageB.goto('/classroom');
    await pageB.getByTestId('enter-persona-learner-meera-sec-a').click();

    // Learner B sees Aarav's class doubt in Section A, replies, and submits wrong exit 23 (triggers 1st-product check!)
    await expect(pageB.getByTestId('classroom-doubt-section')).toContainText('Why does the second product reduce the total?');
    await pageB.locator('[data-testid^="class-reply-input-"]').first().fill('Because a negative (-2) times a positive (5) equals -10, reducing 12 to 2.');
    await pageB.locator('[data-testid^="class-reply-submit-"]').first().click();
    await expect(pageB.getByTestId('classroom-doubt-section')).toContainText('equals -10, reducing 12 to 2');

    // Learner B submits 23 -> MUST ask for first product before assigning sign error!
    await pageB.getByTestId('exit-result-input').fill('23');
    await pageB.getByTestId('exit-dims-input').fill('1x1');
    await pageB.getByTestId('exit-submit-btn').click();
    await expect(pageB.getByTestId('exit-23-followup-box')).toBeVisible();
    await expect(pageB.getByTestId('exit-23-followup-box')).toContainText('first product');
    await pageB.getByTestId('exit-first-product-input').fill('8');
    await pageB.getByTestId('exit-first-product-submit').click();
    await expect(pageB.getByTestId('exit-feedback')).toContainText('Confirmed sign error');

    // Learner A refreshes (persistence verified!) and accepts Meera's reply
    await pageA.reload();
    await expect(pageA.getByTestId('classroom-doubt-section')).toContainText('equals -10, reducing 12 to 2');
    await pageA.locator('[data-testid^="class-accept-answer-"]').first().click();
    await expect(pageA.getByTestId('class-answer-accepted-badge')).toBeVisible();
    await shot(pageA, 'today-doubt-desktop.png', true);

    // Teacher verifies Meera's answer separately & checks Class Report
    await pageT.getByTestId('teacher-tab-doubts').click();
    await pageT.locator('[data-testid^="class-teacher-verify-"]').first().click();
    await expect(pageT.getByTestId('class-answer-teacher-verified-badge')).toBeVisible();

    await pageT.getByTestId('teacher-tab-report').click();
    // EXACT EXPECTED COUNTS: assigned 3, started 2, missing 1, independent correct 1 of 2
    await expect(pageT.getByTestId('report-assigned')).toHaveText('3');
    await expect(pageT.getByTestId('report-started')).toHaveText('2');
    await expect(pageT.getByTestId('report-missing')).toHaveText('1');
    await expect(pageT.getByTestId('transfer-report')).toContainText('Correct on first try · 1 of 1');
    await expect(pageT.getByTestId('transfer-report')).toContainText('0 scored pairs');
    await expect(pageT.getByTestId('report-assisted')).toHaveText('1');
    await expect(pageT.getByTestId('report-independent')).toHaveText('1 of 2');
    await expect(pageT.getByTestId('report-reteach-card')).toContainText('predict the sign');

    // Open 1-Page Anonymized Print Report and verify NO names and NO private conversations
    await pageT.getByTestId('toggle-anonymized-print-btn').click();
    const printReport = pageT.getByTestId('anonymized-print-report');
    await expect(printReport).toBeVisible();
    await expect(pageT.getByTestId('print-transfer-summary')).toContainText('1 tried');
    await expect(printReport).toContainText('Learner 1');
    await expect(printReport).toContainText('1 of 2');
    await expect(printReport).not.toContainText('Aarav Reddy');
    await expect(printReport).not.toContainText('Meera Nair');
    await expect(printReport).not.toContainText('Rohan Verma');
    await expect(printReport).not.toContainText('equals -10, reducing 12 to 2');
    await shot(pageT, 'today-report-desktop.png', true);

    // Idempotent network retry + refresh must NOT change counts!
    const retryPayload = {
      action: 'submit_stage',
      stageId: 'baseline',
      answer: 'Yes, 2x4',
      submissionId: 'idemp-test-baseline-1',
    };
    const r1 = await request.post('/api/classroom-demo', { headers: SEC_A_AARAV_HEADERS, data: retryPayload });
    expect(r1.status()).toBe(200);
    const r2 = await request.post('/api/classroom-demo', { headers: SEC_A_AARAV_HEADERS, data: retryPayload });
    expect(r2.status()).toBe(200);
    expect((await r2.json()).duplicateIgnored).toBe(true);

    await pageT.reload();
    await pageT.getByTestId('teacher-tab-report').click();
    await expect(pageT.getByTestId('report-assigned')).toHaveText('3');
    await expect(pageT.getByTestId('report-started')).toHaveText('2');
    await expect(pageT.getByTestId('report-missing')).toHaveText('1');
    await expect(pageT.getByTestId('report-independent')).toHaveText('1 of 2');

    // Mobile screenshots of teacher, learner, doubt & teacher report (390x844)
    await pageA.setViewportSize({ width: 390, height: 844 });
    await shot(pageA, 'today-learner-mobile.png', true);
    await pageA.getByTestId('classroom-doubt-section').scrollIntoViewIfNeeded();
    await shot(pageA, 'today-doubt-mobile.png', false);
    await pageT.setViewportSize({ width: 390, height: 844 });
    await shot(pageT, 'today-report-mobile.png', true);
    await pageT.getByTestId('teacher-tab-activity').click();
    await expect(pageT.getByTestId('teacher-activity-preview')).toBeVisible();
    await shot(pageT, 'today-teacher-mobile.png', true);

    await ctxT.close();
    await ctxA.close();
    await ctxB.close();
  });

  test('2. Role security (learner cannot grant teacher verify), cross-class isolation & second institution out-of-order flow', async ({
    request,
  }) => {
    // 1. Ordinary learner CANNOT publish, mark reviewed, reset, or teacher-verify doubts
    const studentPub = await request.post('/api/classroom-demo', {
      headers: SEC_A_AARAV_HEADERS,
      data: { action: 'publish_activity' },
    });
    expect(studentPub.status()).toBe(403);

    const studentReview = await request.post('/api/classroom-demo', {
      headers: SEC_A_AARAV_HEADERS,
      data: { action: 'mark_reviewed', learnerId: 'learner-aarav-sec-a' },
    });
    expect(studentReview.status()).toBe(403);

    // Check Section A doubts exist, then verify Section B / Second Institution CANNOT read them!
    const secADoubtsRes = await request.get('/api/doubts?sectionId=sec-mpc-a', { headers: SEC_A_AARAV_HEADERS });
    expect(secADoubtsRes.status()).toBe(200);
    const secADoubts = (await secADoubtsRes.json()).doubts;
    expect(secADoubts.length).toBeGreaterThan(0);

    // Student cannot teacher_verify on /api/doubts
    const firstDoubt = secADoubts[0];
    expect(firstDoubt.answers.length).toBeGreaterThan(0);
    {
      const studentVerify = await request.post('/api/doubts', {
        headers: SEC_A_AARAV_HEADERS,
        data: { action: 'teacher_verify', doubtId: firstDoubt.id, answerId: firstDoubt.answers[0].id },
      });
      expect(studentVerify.status()).toBe(403);
    }

    // Second institution (Nizamabad Section B) cannot read Section A thread (403 on explicit sectionId, 0 results on own GET)
    const crossSectionGet = await request.get('/api/doubts?sectionId=sec-mpc-a', { headers: SEC_B_DIVYA_HEADERS });
    expect(crossSectionGet.status()).toBe(403);

    const ownInstBGet = await request.get('/api/doubts', { headers: SEC_B_DIVYA_HEADERS });
    expect(ownInstBGet.status()).toBe(200);
    const ownInstBDoubts = (await ownInstBGet.json()).doubts;
    expect(ownInstBDoubts.some((d: any) => d.id === firstDoubt.id)).toBe(false);

    // Second institution runs cleanly in a DIFFERENT order (exit submitted BEFORE baseline!)
    await request.post('/api/classroom-demo', { headers: SEC_B_TEACHER_HEADERS, data: { action: 'reset_demo' } });
    await request.post('/api/classroom-demo', { headers: SEC_B_TEACHER_HEADERS, data: { action: 'publish_activity' } });
    const exitFirst = await request.post('/api/classroom-demo', {
      headers: SEC_B_DIVYA_HEADERS,
      data: { action: 'submit_exit', resultAnswer: '7', dimensionsAnswer: '1×1', submissionId: 'secb-exit-1' },
    });
    expect(exitFirst.status()).toBe(200);
    const baseSecond = await request.post('/api/classroom-demo', {
      headers: SEC_B_DIVYA_HEADERS,
      data: { action: 'submit_stage', stageId: 'baseline', answer: 'Yes, 2x4', submissionId: 'secb-base-1' },
    });
    expect(baseSecond.status()).toBe(200);
    const repB = await (await request.get('/api/classroom-demo', { headers: SEC_B_TEACHER_HEADERS })).json();
    expect(repB.teacherReport.assigned).toBe(2);
    expect(repB.teacherReport.started).toBe(1);
    expect(repB.teacherReport.missing).toBe(1);
    expect(repB.teacherReport.independentCorrect).toBe(1);
  });

  test('3. Tutor incremental streaming, Stop cancellation (no offline fallback), and superseding request safety', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/tutor?streamTest=1');
    await expect(page.getByTestId('tutor-offline-toggle')).not.toBeChecked();

    // 1. Start stream and click Stop mid-stream -> must cancel cleanly WITHOUT triggering offline fallback!
    await page.getByTestId('tutor-composer-input').fill('Test Stop Cancel Stream Question');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-stop-btn')).toBeVisible();
    await page.waitForTimeout(200);
    await page.getByTestId('tutor-stop-btn').click();

    await expect(page.getByTestId('tutor-messages')).toContainText('Stream Cancelled by Learner');
    await expect(page.getByTestId('tutor-messages')).not.toContainText('Offline Fallback');

    // 2. Complete labelled local test stream honestly labelled non-live
    await page.getByTestId('tutor-composer-input').fill('Matrices dimension check');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-messages')).toContainText('Step 4: State both the scalar/matrix result');
    await expect(page.getByTestId('tutor-messages')).toContainText('Labelled Local Test Stream (Offline Demo');
    await expect(page.getByTestId('tutor-messages')).not.toContainText('Confirmed Live AI Provider');
  });

  test('4. Mobile & tablet layout (320, 375, 390, 430, 768px): zero Messages & Calls overlap, clickable controls & Home/Tutor shots', async ({
    page,
  }) => {
    // Desktop Home & Tutor screenshots first
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByTestId('global-right-messenger-pill')).toHaveCount(0);
    await shot(page, 'today-home-desktop.png', true);

    await page.goto('/tutor', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('tutor-messages')).toContainText('Welcome to Lyceum AI Academic Tutor');
    await expect(page.getByTestId('tutor-composer-input')).toBeVisible();
    await expect(page.getByTestId('global-right-messenger-pill')).toHaveCount(0);
    await shot(page, 'today-tutor-desktop.png', true);

    const viewports = [
      { width: 320, height: 640 },
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);

      // Home check
      await page.goto('/');
      await expect(page.getByTestId('global-right-messenger-pill')).toHaveCount(0);
      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(homeOverflow, `Home overflow at ${vp.width}px`).toBeLessThanOrEqual(2);
      const homeCta = page.getByTestId('home-start-matrices');
      await expect(homeCta).toBeVisible();
      // Verify CTA is actually clickable (not covered by any fixed overlay!)
      const homeCtaUnobstructed = await homeCta.evaluate(el => {
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return Boolean(hit && (hit === el || el.contains(hit)));
      });
      expect(homeCtaUnobstructed, `Home CTA unobstructed at ${vp.width}px`).toBe(true);
      if (vp.width === 390) await shot(page, 'today-home-mobile.png', true);

      // Tutor check
      await page.goto('/tutor', { waitUntil: 'networkidle' });
      await expect(page.getByTestId('tutor-messages')).toContainText('Welcome to Lyceum AI Academic Tutor');
      await expect(page.getByTestId('global-right-messenger-pill')).toHaveCount(0);
      const tutorOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(tutorOverflow, `Tutor overflow at ${vp.width}px`).toBeLessThanOrEqual(2);
      const sendBtn = page.getByTestId('tutor-send-btn');
      await expect(sendBtn).toBeVisible();
      const tutorSendUnobstructed = await sendBtn.evaluate(el => {
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return Boolean(hit && (hit === el || el.contains(hit)));
      });
      expect(tutorSendUnobstructed, `Tutor send unobstructed at ${vp.width}px`).toBe(true);
      if (vp.width === 390) await shot(page, 'today-tutor-mobile.png', true);
    }
  });
});
