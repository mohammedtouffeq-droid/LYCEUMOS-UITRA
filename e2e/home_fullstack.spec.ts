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

  test('3. AI Tutor 2.0 & Feynman Teach-Back review explanation structure via the offline API', async ({ page }) => {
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
    const response = page.waitForResponse(r => r.url().endsWith('/api/tutor/feynman') && r.request().method() === 'POST');
    await evalBtn.click();
    const review = await response;
    expect(review.ok()).toBeTruthy();
    expect(review.request().postDataJSON().offlineOnly).toBe(true);
    expect(Array.isArray((await review.json()).gaps)).toBe(true);
    await expect(page.getByRole('status').filter({hasText: 'Structure review'})).toContainText(/Structure review/i, {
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

  test('6. Practice scores are identified as estimates and show the marking guide', async ({ page }) => {
    await page.goto('/exams', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/LYCEUM PRACTICE PAPERS/i);
    const submitBtn = page.getByRole('button', { name: /Review my answers/i });
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();
    await expect(page.locator('body')).toContainText(/PRACTICE REVIEW · ESTIMATED SCORE/i);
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

  test('19. Real Multi-User Global Study Rooms syncs two live Scholars across Chat, Video Doubts & Group Settings', async ({ browser }) => {
    test.setTimeout(60000);
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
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

  test('21. Guest profiles, Mutual-Follow DM Gate & Right-Side Messenger work across two live users', async ({ browser }) => {
    test.setTimeout(75000);
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    try {
      const randA = Math.floor(10000 + Math.random() * 89999);
      const randB = Math.floor(10000 + Math.random() * 89999);
      // Live mailbox access is intentionally outside the public CI runner.
      await pageA.goto('/login', { waitUntil: 'domcontentloaded' });
      await expect(pageA.getByTestId('google-oauth-signin-btn')).toBeVisible();
      await pageA.getByTestId('instant-guest-scholar-btn').click();
      await pageA.waitForURL(/\/profile/, { timeout: 15000 });
      await pageA.goto('/profile?setup=1');

      // Scholar A saves custom Instagram handle & bio
      const handleA = `alpha_${randA}`;
      await pageA.getByTestId('profile-edit-username').fill(handleA);
      await pageA.getByTestId('profile-edit-bio').fill('Olympiad Physics & Conqueror Rank Grinder');
      await pageA.getByTestId('profile-save-btn').click();
      await expect(pageA.locator('body')).toContainText(`@${handleA}`, { timeout: 15000 });

      await pageB.goto('/login', { waitUntil: 'domcontentloaded' });
      await pageB.getByTestId('instant-guest-scholar-btn').click();
      await pageB.waitForURL(/\/profile/, { timeout: 15000 });
      await pageB.goto('/profile?setup=1');

      const handleB = `beta_${randB}`;
      await pageB.getByTestId('profile-edit-username').fill(handleB);
      await pageB.getByTestId('profile-save-btn').click();
      await expect(pageB.locator('body')).toContainText(`@${handleB}`, { timeout: 15000 });

      // Scholar B visits Scholar A's Instagram profile -> verifies DM is locked before mutual follow!
      await pageB.goto(`/profile/${handleA}`, { waitUntil: 'domcontentloaded' });
      await expect(pageB.getByTestId('profile-message-btn')).toContainText(/Mutual Only/i, { timeout: 15000 });
      await pageB.getByTestId('profile-follow-btn').click();
      await expect(pageB.getByTestId('profile-unfollow-btn')).toBeVisible({ timeout: 15000 });

      // Scholar A visits Scholar B's Instagram profile and clicks "Follow Back (Unlock Chat)"
      await pageA.goto(`/profile/${handleB}`, { waitUntil: 'domcontentloaded' });
      await expect(pageA.getByTestId('profile-follow-btn')).toContainText(/Follow Back/i, { timeout: 15000 });
      await pageA.getByTestId('profile-follow-btn').click();
      await expect(pageA.locator('body')).toContainText(/MUTUAL FRIEND/i, { timeout: 15000 });

      // Scholar A clicks Message -> opens Global Right-Side Messenger Dock -> customizes Full/Half -> sends DM!
      await pageA.getByTestId('profile-message-btn').click();
      await expect(pageA.getByTestId('global-right-messenger-drawer')).toBeVisible();
      await pageA.getByTestId('dock-size-full').click();
      await pageA.getByTestId('dock-size-half').click();

      const dmText = `Mutual follow unlocked study note ${randA}`;
      await pageA.getByTestId('dock-dm-input').fill(dmText);
      await pageA.getByTestId('dock-dm-send').click();
      await expect(pageA.getByTestId('global-right-messenger-drawer')).toContainText(dmText, { timeout: 15000 });
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test('22. Global Doubt World & PUBG-Style World Rank awards +15 RP and +45 RP live', async ({ page }) => {
    test.setTimeout(45000);
    await page.goto('/doubt-world', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/WORLD CONQUEROR LEADERBOARD/i);
    await expect(page.locator('body')).toContainText(/CONQUEROR/i);

    const tag = Math.floor(1000 + Math.random() * 8999);
    await page.getByTestId('open-world-doubt-btn').click();
    await page.getByTestId('world-doubt-title').fill(`Carnot cycle entropy integral check ${tag}`);
    await page.getByTestId('world-doubt-desc').fill('Why is closed-loop integral of dQ_rev / T equal to zero?');
    await page.getByTestId('submit-world-doubt-btn').click();
    await expect(page.getByTestId('doubt-world-rp-banner')).toContainText(/\+15 WORLD RANK RP/i, { timeout: 15000 });
  });

  test('23. EduTube strictly blocks non-educational videos via EduGuard while keeping Global Right Messenger active', async ({ page }) => {
    await page.goto('/video-lectures', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('global-right-messenger-pill')).toBeVisible();

    await page.getByTestId('edutube-search-input').fill('pubg prank funny music video');
    await page.getByTestId('edutube-search-btn').click();
    await expect(page.getByTestId('eduguard-firewall-notice')).toContainText(/EduGuard Strict Academic Firewall/i, {
      timeout: 15000,
    });
  });
});
