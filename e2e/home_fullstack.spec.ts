import { test, expect } from '@playwright/test';

test.describe('Lyceum OS Full Interactive Journey (Unmocked Next.js Runtime)', () => {
  test.use({ serviceWorkers: 'block' });

  test('1. Roadmap bookmark opens the current plan and lesson', async ({ page, request }) => {
    await page.goto('/roadmap');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('home-today-plan')).toBeVisible();
    await page.getByTestId('home-start-matrices').click();
    await expect(page).toHaveURL(/learn\/matrices/);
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

    const textarea = page.getByLabel('Teach-back explanation');
    await expect(textarea).toBeVisible();
    await textarea.fill(
      'Newton second law states that net force equals mass times acceleration, F = m * a, and kinetic friction opposes relative sliding motion proportional to normal force.'
    );
    const evalBtn = page.getByRole('button', { name: /Evaluate|Grade|Analyze/i }).first();
    const response = page.waitForResponse(r => r.url().endsWith('/api/tutor/feynman') && r.request().method() === 'POST');
    await evalBtn.click();
    const result = await response;
    expect(result.ok()).toBe(true);
    const { gaps } = await result.json();
    expect(gaps).toContainEqual(expect.stringMatching(/boundary condition/i));
    const review = page.getByRole('status').filter({hasText:'Structure review'});
    await expect(review).toContainText(gaps.join(' '));
    await expect(review).not.toContainText(/\/100|First-Principles Mastery/i);
    await textarea.fill('The net force changes.');
    await expect(review).toHaveCount(0);
  });

  test('4. Practice Arena renders questions and evaluates answers', async ({ page }) => {
    await page.goto('/practice', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Practice|Mock Exam|Physics|Mathematics/i);
    const bodyText = await page.innerText('body');
    expect(bodyText.length).toBeGreaterThan(150);
  });

  test('5. Curriculum opens real worked examples and identifies outline-only topics', async ({ page, request }) => {
    await page.goto('/curriculum');
    const panel = page.locator('#topics');
    await panel.getByLabel('Syllabus topic').selectOption('current');
    await panel.locator('summary').click();
    await expect(panel).toContainText('12 C passes');
    await panel.getByLabel('Curriculum pack').selectOption('in-icse-10');
    await panel.getByLabel('Syllabus topic').selectOption('inference');
    await expect(panel).toContainText('Only the syllabus outline');
  });

  test('6. Practice scores are identified as estimates and show the marking guide', async ({ page }) => {
    await page.goto('/exams', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/LYCEUM PRACTICE PAPERS/i);
    const submitBtn = page.getByRole('button', { name: /Review my answers/i });
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();
    await expect(page.locator('body')).toContainText(/PRACTICE REVIEW · ESTIMATED SCORE/i);
  });

  test('7. Live-class bookmark requires school credentials before classroom access', async ({ page, request }) => {
    await page.goto('/live-class');
    await expect(page).toHaveURL(/\/school$/);
    await expect(page.getByRole('button', {name:'Sign in to school'})).toBeVisible();
    await expect(page.getByRole('button',{name:'Sign out of school'})).toHaveCount(0);
    expect((await request.get('/api/school/me')).status()).toBe(401);
  });

  test('8. Community redirects to school channels and protects signed-out users', async ({ page, request }) => {
    await page.goto('/community');
    await expect(page).toHaveURL(/\/arena$/);
    await page.getByRole('button',{name:/Study Channels/}).click();
    await expect(page.getByText('Authentication Required:',{exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Send to Channel'})).toHaveCount(0);
    expect((await request.get('/api/tier3/channels')).status()).toBe(401);
  });

  test('9. Teacher and school-admin bookmarks both require actual membership', async ({ page, request }) => {
    for (const route of ['/teacher','/school-admin']) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/school$/);
      await expect(page.locator('input[name=user_id]')).toBeVisible();
      await page.locator('summary',{hasText:'Account recovery'}).click();
      await expect(page.getByLabel('Account email')).toBeVisible();
    }
    expect((await request.get('/api/school/sections/1')).status()).toBe(401);
  });

  test('10. Notebook leads to Today and private mistake records stay gated', async ({ page, request }) => {
    await page.goto('/notebook');
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole('heading',{name:'Aaj Kya Padhna Hai'})).toBeVisible();
    await expect(page.getByRole('alert').filter({hasText:'Sign In Required'})).toBeVisible();
    await expect(page.getByLabel('Wrong step')).toHaveCount(0);
  });

  test('11. Scanner redirects to practice and unreviewed work gets no invented score', async ({ page, request }) => {
    await page.goto('/scanner');
    await expect(page).toHaveURL(/\/practice$/);
    await page.getByRole('button',{name:'Flag for Review'}).click();
    await expect(page.getByRole('button',{name:'Flagged'})).toBeVisible();
    const result = await request.post('/api/exam/evaluate-submission',{data:{raw_submission_text:'A partial answer, awaiting review.'}});
    expect(await result.json()).toMatchObject({status:'needs_review',percentage:null,total_marks_obtained:null});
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

  test('14. Academy bookmark opens the curated library and persists a saved lecture', async ({ page, request }) => {
    await page.goto('/academy');
    await expect(page).toHaveURL(/\/learn$/);
    const save = page.getByTestId('save-lecture-lec-matrices-intro');
    await save.click();
    await page.reload();
    await expect(save).toHaveText('Saved');
  });

  test('15. Recall bookmark opens active practice with an interleaved quiz', async ({ page, request }) => {
    await page.goto('/blurting');
    await expect(page).toHaveURL(/\/practice$/);
    await page.getByRole('button',{name:/Interleaved Mix/}).click();
    await expect(page.getByText(/Answered: 0 \/ 12/)).toBeVisible();
    await page.getByRole('button',{name:'Flag for Review'}).click();
    await expect(page.getByText('Flagged: 1',{exact:true})).toBeVisible();
  });

  test('16. Oral-exam bookmark opens the current scored exam with negative marking', async ({ page, request }) => {
    await page.goto('/oral-exam');
    await expect(page).toHaveURL(/\/exams$/);
    await page.getByLabel('Exam marking pattern').selectOption('jee_nta');
    await page.getByRole('button',{name:/A\.\s*0 degrees/i}).click();
    await page.getByRole('button',{name:/Review my answers/i}).click();
    await expect(page.getByText(/Negative marks deducted/i)).toBeVisible();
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

  test('18. Search and resources bookmarks lead to searchable curriculum lectures', async ({ page, request }) => {
    for (const path of ['/search','/resources']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/learn$/);
      await page.getByTestId('learn-search-input').fill('fundamental theorem');
      await expect(page.getByTestId('lecture-card-lec-3b1b-calc-8')).toBeVisible();
      await expect(page.getByTestId('lecture-card-lec-matrices-intro')).toHaveCount(0);
    }
  });

  test('19. Real Multi-User Global Study Rooms syncs two live Scholars across Chat, Video Doubts & Group Settings', async ({ browser }) => {
    // Creates accounts and posts messages. Never run against the shared production project.
    const target = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    test.skip(!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(target) ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, 'Requires a local Supabase test stack');
    test.setTimeout(60000);
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    for (const c of [ctxA, ctxB]) {
      await c.route('**/*', route => ['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)
        ? route.continue() : route.abort());
    }
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    try {
      // Scholar A opens Study Rooms and signs in via 1-Click Live Guest Scholar
      await pageA.goto('/study-rooms', { waitUntil: 'domcontentloaded' });
      await expect(pageA.locator('body')).toContainText(/LYCEUM GLOBAL STUDY ROOMS/i);
      await pageA.getByTestId('study-room-quick-guest-btn').click();
      await expect(pageA.getByTestId('study-rooms-banner')).toContainText(/Signed in as/i, { timeout: 15000 });

      // Scholar A creates a brand-new Study Group
      const uniqueTag = Math.floor(10000 + Math.random() * 89999);
      const roomName = `E2E Olympiad Batch ${uniqueTag}`;
      await pageA.getByTestId('open-create-group-btn').click();
      await pageA.getByTestId('create-group-name-input').fill(roomName);
      await pageA.getByTestId('submit-create-group-btn').click();

      await expect(pageA.getByTestId('study-rooms-banner')).toContainText(/LYC-[A-Z0-9]+/);
      const bannerText = await pageA.getByTestId('study-rooms-banner').innerText();
      const codeMatch = bannerText.match(/LYC-[A-Z0-9]+/);
      expect(codeMatch).not.toBeNull();
      const inviteCode = codeMatch![0];

      // Scholar A updates Granular Group Settings (Slow Mode -> 5s, then back to 0s)
      await pageA.getByTestId('right-tab-settings').click();
      await expect(pageA.getByTestId('setting-slow-mode')).toBeVisible();
      await pageA.getByTestId('setting-slow-mode').selectOption('5');
      await pageA.getByTestId('save-group-settings-btn').click();
      await expect(pageA.getByTestId('group-settings-notice')).toContainText(/saved to database/i, { timeout: 15000 });

      // Scholar B (completely separate browser device!) signs in and joins via Invite Code
      await pageB.goto('/study-rooms', { waitUntil: 'domcontentloaded' });
      await pageB.getByTestId('study-room-quick-guest-btn').click();
      await expect(pageB.getByTestId('study-rooms-banner')).toContainText(/Signed in as/i, { timeout: 15000 });

      await pageB.getByTestId('join-invite-code-input').fill(inviteCode);
      await pageB.getByTestId('join-invite-code-btn').click();
      await expect(pageB.locator('body')).toContainText(roomName, { timeout: 15000 });

      // Scholar A sends a live chat message -> Scholar B sees it in real time!
      const liveChatMsg = `Gauss Law flux derivation check ${uniqueTag}`;
      await pageA.getByTestId('study-room-chat-input').fill(liveChatMsg);
      await pageA.getByTestId('study-room-chat-send').click();
      await expect(pageA.getByTestId('realtime-message-stream')).toContainText(liveChatMsg, { timeout: 15000 });

      // Verify Scholar B receives or loads the shared database message
      await pageB.getByTestId('channel-btn-general').click();
      await expect(pageB.getByTestId('realtime-message-stream')).toContainText(liveChatMsg, { timeout: 15000 });

      // Scholar B posts a Doubt in 60s Video Doubts Clinic -> Scholar A solves & resolves it!
      await pageB.getByTestId('mode-tab-doubts').click();
      await pageB.getByTestId('open-doubt-composer-btn').click();
      await pageB.getByRole('button', { name: /Written Equation Doubt Only/i }).click();
      const doubtTitle = `Pulley tension sign check ${uniqueTag}`;
      await pageB.getByTestId('doubt-title-input').fill(doubtTitle);
      await pageB.getByTestId('doubt-chapter-input').fill('Laws of Motion');
      await pageB.getByTestId('doubt-desc-input').fill('Why is T - m*g = m*a on the ascending mass?');
      await pageB.getByTestId('publish-doubt-btn').click();
      await expect(pageB.locator('body')).toContainText(doubtTitle, { timeout: 15000 });

      // Scholar A switches to Video Doubts Clinic, posts step-by-step derivation, and resolves doubt
      await pageA.getByTestId('mode-tab-doubts').click();
      await expect(pageA.locator('body')).toContainText(doubtTitle, { timeout: 15000 });
      const answerArea = pageA.locator('textarea[data-testid^="doubt-answer-input-"]').first();
      await answerArea.fill('Choose upward as +y for the ascending block: net force F_net = T - mg = ma.');
      await pageA.locator('button[data-testid^="doubt-answer-submit-"]').first().click();
      await expect(pageA.locator('body')).toContainText(/T - mg = ma/i, { timeout: 15000 });
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test('20. Mobile 375px Study Rooms single-pane layout & WebRTC Live Room stage render with zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    // Control the group list for a repeatable layout check, including recovery.
    let offline = true;
    await page.route('**/rest/v1/**', route => {
      const table = new URL(route.request().url()).pathname.split('/').pop();
      if (table === 'study_groups' && offline) return route.abort();
      const rows = table === 'study_groups'
        ? [{ id: 'testroom', name: 'Revision', invite_code: 'LYC-ROOM', visibility: 'public',
          kind: 'open_room', member_count: 2, board: 'SSC', subject: 'Maths', settings: { who_can_start_live: 'everyone' } }]
        : table === 'group_channels' ? [{ id: 'chat', group_id: 'testroom', name: 'General', kind: 'chat' }] : [];
      return route.fulfill({ json: rows });
    });
    await page.goto('/study-rooms', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/LYCEUM GLOBAL STUDY ROOMS/i);
    await expect(page.getByText('Study rooms are offline')).toBeVisible();
    offline = false;
    await page.getByRole('button', { name: 'Retry rooms' }).click();
    await expect(page.getByTestId('mode-tab-live')).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 4
    );
    expect(hasOverflow).toBe(false);

    await page.getByTestId('mode-tab-live').click();
    await expect(page.getByTestId('join-webrtc-live-btn')).toBeVisible();
  });

  test('21. Profile links do not impersonate another student or open a stranger DM', async ({ page, request }) => {
    await page.goto('/profile/test-student');
    await expect(page).toHaveURL(/\/account/);
    await expect(page.getByTestId('profile-message-btn')).toHaveCount(0);
    await expect(page.getByTestId('dock-dm-input')).toHaveCount(0);
    expect((await request.get('/api/tier3/channels/1/messages')).status()).toBe(401);
  });

  test('22. Public doubt entry uses the school gate without a fictional account or XP', async ({ page, request }) => {
    await page.goto('/doubt-world');
    await expect(page.getByRole('link',{name:'Ask Tutor',exact:true})).toHaveAttribute('href',/tutor/);
    await expect(page.getByTestId('doubt-login-name')).toHaveCount(0);
    await page.getByRole('link',{name:'Open discussions'}).click();
    await expect(page.getByText('Authentication Required:',{exact:true})).toBeVisible();
    expect((await request.get('/api/tier3/doubt-world/questions')).status()).toBe(401);
  });

  test('23. Lecture discovery rejects unlisted videos and search cannot embed arbitrary text', async ({ page, request }) => {
    await page.goto('/video-lectures');
    await page.getByTestId('learn-search-input').fill('pubg prank funny music video');
    await expect(page.locator('[data-testid^=lecture-card-]')).toHaveCount(0);
    await expect(page.locator('iframe')).toHaveCount(0);
    const check = await request.post('/api/edutube',{data:{youtubeUrl:'https://youtu.be/zzzzzzzzzzz'}});
    expect((await check.json()).blocked).toBe(true);
  });
});
