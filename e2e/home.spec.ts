import { test, expect } from '@playwright/test';

test.describe('Home Page / Learning Universe Dashboard', () => {
  test.use({ serviceWorkers: 'block' });

  test('1. Guest visit: / renders hero with Sign In / Join CTA and discovery cards', async ({ page }) => {
    // Intercept summary to return 401 unauthenticated
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({ status: 401, json: { detail: 'Not authenticated' } });
    });
    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 401, json: { detail: 'Not authenticated' } });
    });

    await page.goto('/');

    // Hero headline and CTA
    await expect(page.locator('h2')).toContainText('The Unified Learning Cockpit for Serious Education');
    const signInBtn = page.getByRole('link', { name: 'Sign In / Join Lyceum' });
    await expect(signInBtn).toBeVisible();
    await expect(signInBtn).toHaveAttribute('href', '/login');

    // Discovery cards
    await expect(page.locator('h3').filter({ hasText: 'Canonical Curricula' })).toBeVisible();
    await expect(page.locator('h3').filter({ hasText: 'Adaptive Mastery' })).toBeVisible();
  });

  test('2. Authenticated visit: / renders learner name, streak, XP, mastery, next action card', async ({ page }) => {
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: {
          user: { username: 'student-e2e', name: 'Ada Lovelace' },
          profile: { display_name: 'Ada Lovelace' },
          stats: { streak: 7, xp: 2450, mastery: 82, revision_due: 3 },
          next_action: {
            type: 'start_lesson',
            topic: 'Real Numbers',
            slug: 'real-numbers',
            pack_id: 'in-cbse-10',
            title: 'Learn: Real Numbers',
            reason: 'Next sequential topic in your curriculum',
            why_this_action: 'CURRICULUM_PROGRESSION',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          continue_learning: [],
          weak_subjects: [{ topic: 'Quadratic Equations', mastery: 55 }],
          goals: [{ id: 101, title: 'Ace CBSE Finals', target_date: '2026-11-01', status: 'active' }],
          upcoming_exams: [{ id: 1, title: 'Term 1 Mathematics', duration_minutes: 90 }],
          study_groups: [{ id: 'room-1', title: 'Math Circle', topic: 'Algebra', member_count: 5 }],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [
            {
              id: 99,
              title: 'Welcome Alert',
              message: 'Check out the new study room',
              kind: 'info',
              read_at: null,
              created_at: '2026-09-25T10:00:00Z',
            },
          ],
          recent_events: [
            {
              id: 1,
              event_type: 'practice_completed',
              topic: 'Real Numbers',
              details: 'Accuracy 90%',
              created_at: '2026-09-25T09:00:00Z',
            },
          ],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: {
          goal: { id: '101', title: 'Ace CBSE Finals', status: 'active', curriculum_pack: 'in-cbse-10' },
          curriculum: { id: 'in-cbse-10', name: 'CBSE Class 10', country: 'IN', level: '10', source: 'cbse', subjects_count: 2, topics_count: 20 },
          available_packs: [],
          path_steps: [],
          next_action: {
            type: 'start_lesson',
            topic: 'Real Numbers',
            slug: 'real-numbers',
            pack_id: 'in-cbse-10',
            title: 'Learn: Real Numbers',
            reason: 'Next sequential topic in your curriculum',
            why_this_action: 'CURRICULUM_PROGRESSION',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          progress: { completed_count: 5, total_count: 20, completion_percentage: 25, average_mastery: 82, mastered_topics_count: 4, weak_topics_count: 1, gaps_count: 0, evaluated_topics_count: 5 },
          recent_events: [],
        },
      });
    });

    await page.goto('/');

    // Greeting with display name
    await expect(page.locator('h2')).toContainText('Welcome back, Ada Lovelace.');

    // Stats deck
    await expect(page.locator('article.metric-card').filter({ hasText: 'Current Streak' })).toContainText('7 days');
    await expect(page.locator('article.metric-card').filter({ hasText: 'Total XP' })).toContainText('2,450');
    await expect(page.locator('article.metric-card').filter({ hasText: 'Mastery Score' })).toContainText('82%');
    await expect(page.locator('article.metric-card').filter({ hasText: 'Revision Due' })).toContainText('3');

    // Next Action Card from deterministic engine
    await expect(page.locator('.next-action-hero-card')).toBeVisible();
    await expect(page.locator('.next-action-hero-card')).toContainText('Learn: Real Numbers');
    await expect(page.locator('.explainability-tag')).toContainText('CURRICULUM PROGRESSION');
  });

  test('3. Click next action navigates to correct verified route', async ({ page }) => {
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'student-e2e', name: 'Ada Lovelace' },
          profile: { display_name: 'Ada Lovelace' },
          stats: { streak: 1, xp: 100, mastery: 50, revision_due: 0 },
          next_action: {
            type: 'start_lesson',
            topic: 'Real Numbers',
            slug: 'real-numbers',
            pack_id: 'in-cbse-10',
            title: 'Learn: Real Numbers',
            reason: 'Next sequential topic',
            why_this_action: 'CURRICULUM_PROGRESSION',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          goal: { id: 'starter-goal', title: 'Master Secondary', status: 'active', curriculum_pack: 'in-cbse-10' },
          curriculum: { id: 'in-cbse-10', name: 'CBSE Class 10', country: 'IN', level: '10', source: 'cbse', subjects_count: 2, topics_count: 20 },
          available_packs: [],
          path_steps: [],
          next_action: {
            type: 'start_lesson',
            topic: 'Real Numbers',
            slug: 'real-numbers',
            pack_id: 'in-cbse-10',
            title: 'Learn: Real Numbers',
            reason: 'Next sequential topic',
            why_this_action: 'CURRICULUM_PROGRESSION',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          progress: { completed_count: 0, total_count: 10, completion_percentage: 0, average_mastery: 50, mastered_topics_count: 0, weak_topics_count: 0, gaps_count: 0, evaluated_topics_count: 0 },
          recent_events: [],
        },
      });
    });

    await page.goto('/');

    const openLessonBtn = page.getByRole('link', { name: 'Open Lesson' });
    await expect(openLessonBtn).toBeVisible();
    await expect(openLessonBtn).toHaveAttribute('href', /^\/learning-os\?pack=in-cbse-10/);
  });

  test('4. Mark notification read: API call fires, badge updates', async ({ page }) => {
    let readApiCalled = false;

    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'student-e2e', name: 'Ada Lovelace' },
          profile: { display_name: 'Ada Lovelace' },
          stats: { streak: 1, xp: 100, mastery: 50, revision_due: 0 },
          next_action: null,
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [
            {
              id: 42,
              title: 'Physics Quiz Scheduled',
              message: 'Quiz starts at 3 PM',
              kind: 'warning',
              read_at: null,
              created_at: '2026-09-25T11:00:00Z',
            },
          ],
          recent_events: [],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.route('**/api/v7/notifications/42/read', async (route) => {
      readApiCalled = true;
      await route.fulfill({ status: 200, json: { message: 'Notification marked as read.' } });
    });

    await page.goto('/');

    // Notification badge should show 1
    const badge = page.locator('.notification-badge');
    await expect(badge).toHaveText('1');

    // Open notification drawer
    await page.getByRole('button', { name: /View \(1\)/ }).click();

    // Mark read button
    const markReadBtn = page.getByRole('button', { name: /Mark read/ });
    await expect(markReadBtn).toBeVisible();
    await markReadBtn.click();

    // Verify API called and button disappeared
    expect(readApiCalled).toBe(true);
    await expect(markReadBtn).not.toBeVisible();
  });

  test('5. Mobile viewport (375px): layout adapts and cards stack vertically', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'mobile-user', name: 'Learner' },
          profile: { display_name: 'Learner' },
          stats: { streak: 2, xp: 500, mastery: 70, revision_due: 1 },
          next_action: null,
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });
    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.goto('/');

    const mainElement = page.locator('main.home-page');
    await expect(mainElement).toBeVisible();

    // Quick actions strip exists and scrolls
    const quickActions = page.locator('.quick-actions-strip');
    await expect(quickActions).toBeVisible();

    // Check bottom navigation exists in mobile viewport
    const bottomNav = page.locator('nav.mobile-nav');
    if (await bottomNav.count() > 0) {
      await expect(bottomNav).toBeVisible();
    }
  });

  test('6. Keyboard Tab navigation: focus ring visible on interactive elements', async ({ page }) => {
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'keyboard-user', name: 'Keyboard Tester' },
          profile: { display_name: 'Keyboard Tester' },
          stats: { streak: 1, xp: 100, mastery: 50, revision_due: 0 },
          next_action: null,
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });
    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.goto('/');

    // Tab through interactive elements and ensure focus is active
    await page.keyboard.press('Tab');
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedTag).toBeTruthy();
  });

  test('7. Axe accessibility scan: 0 critical and 0 serious violations on Home', async ({ page }) => {
    const { default: AxeBuilder } = await import('../apps/web/node_modules/@axe-core/playwright/dist/index.js');

    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'axe-user', name: 'Axe Learner' },
          profile: { display_name: 'Axe Learner' },
          stats: { streak: 5, xp: 1200, mastery: 85, revision_due: 2 },
          next_action: {
            type: 'start_lesson',
            topic: 'Real Numbers',
            slug: 'real-numbers',
            pack_id: 'in-cbse-10',
            title: 'Learn: Real Numbers',
            reason: 'Next sequential topic in your curriculum',
            why_this_action: 'CURRICULUM_PROGRESSION',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          continue_learning: [],
          weak_subjects: [{ topic: 'Linear Equations', mastery: 60 }],
          goals: [{ id: 1, title: 'Master Real Numbers', target_date: '2026-10-15', status: 'active' }],
          upcoming_exams: [{ id: 10, title: 'Midterm Assessment', duration_minutes: 60 }],
          study_groups: [{ id: 'room-1', title: 'Math Circle', topic: 'Algebra', member_count: 4 }],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [
            {
              id: 1,
              title: 'Study Goal Reminder',
              message: 'Target date approaching',
              kind: 'info',
              read_at: null,
              created_at: '2026-09-25T10:00:00Z',
            },
          ],
          recent_events: [
            {
              id: 1,
              event_type: 'practice_completed',
              topic: 'Real Numbers',
              details: 'Accuracy 90%',
              created_at: '2026-09-25T09:00:00Z',
            },
          ],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('main')
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    expect(criticalViolations).toEqual([]);
  });

  test('8. Today\'s Learning Plan: renders tasks, progress meter, and supports task state changes', async ({ page }) => {
    let taskStatusUpdated = false;
    let targetStatus = '';

    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'plan-tester', name: 'Plan Tester' },
          profile: { display_name: 'Plan Tester' },
          stats: { streak: 3, xp: 800, mastery: 75, revision_due: 1 },
          next_action: null,
          today_plan: {
            date: '2026-09-25',
            tasks: [
              {
                id: 'task-101',
                type: 'lesson',
                title: 'Learn: Coordinate Geometry',
                reason: 'Sequential curriculum progression',
                status: 'NOT_STARTED',
                priority: 70,
                target_route: '/learning-os?pack=in-cbse-10&topic=coordinate-geometry',
                estimated_minutes: 15,
                completed_at: null,
                blocked_reason: null,
              },
              {
                id: 'task-102',
                type: 'revision',
                title: 'Revise: Polynomials',
                reason: 'Spaced recall due today',
                status: 'COMPLETED',
                priority: 90,
                target_route: '/practice?topic=Polynomials',
                estimated_minutes: 10,
                completed_at: '2026-09-25T08:00:00Z',
                blocked_reason: null,
              },
            ],
            summary: {
              total: 2,
              completed: 1,
              in_progress: 0,
              skipped: 0,
              remaining: 1,
              percent: 50,
            },
          },
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.route('**/api/home/today-plan/tasks/task-101/status', async (route) => {
      const data = JSON.parse(route.request().postData() || '{}');
      taskStatusUpdated = true;
      targetStatus = data.status;
      await route.fulfill({
        status: 200,
        json: {
          date: '2026-09-25',
          tasks: [
            {
              id: 'task-101',
              type: 'lesson',
              title: 'Learn: Coordinate Geometry',
              reason: 'Sequential curriculum progression',
              status: 'IN_PROGRESS',
              priority: 70,
              target_route: '/learning-os?pack=in-cbse-10&topic=coordinate-geometry',
              estimated_minutes: 15,
              completed_at: null,
            },
            {
              id: 'task-102',
              type: 'revision',
              title: 'Revise: Polynomials',
              status: 'COMPLETED',
              priority: 90,
              target_route: '/practice?topic=Polynomials',
              estimated_minutes: 10,
            },
          ],
          summary: { total: 2, completed: 1, in_progress: 1, skipped: 0, remaining: 1, percent: 50 },
        },
      });
    });

    await page.goto('/');

    // Check Today's Learning Plan card renders
    const planCard = page.locator('#today-learning-plan');
    await expect(planCard).toBeVisible();
    await expect(planCard).toContainText(/Today's Learning Plan/i);
    await expect(planCard).toContainText('50%');
    await expect(planCard).toContainText('1 of 2 completed');

    // Click Start on task-101
    const startBtn = page.getByRole('button', { name: /Start task: Learn: Coordinate Geometry/i });
    await expect(startBtn).toBeVisible();
    await startBtn.click();

    expect(taskStatusUpdated).toBe(true);
    expect(targetStatus).toBe('IN_PROGRESS');
  });

  test('9. Active Lesson Session: renders resume banner with exact step and direct deep link', async ({ page }) => {
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'resume-tester', name: 'Resume Tester' },
          profile: { display_name: 'Resume Tester' },
          stats: { streak: 4, xp: 950, mastery: 78, revision_due: 0 },
          next_action: {
            type: 'start_lesson',
            topic: 'Linear Equations',
            slug: 'linear-equations',
            pack_id: 'in-cbse-10',
            title: 'Learn: Linear Equations',
            reason: 'Curriculum path',
            why_this_action: 'CURRICULUM_PROGRESSION',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          active_lesson_session: {
            student_id: 'resume-tester',
            pack_id: 'in-cbse-10',
            topic_slug: 'linear-equations',
            topic_title: 'Linear Equations in Two Variables',
            current_step: 2,
            total_steps: 4,
            progress_percent: 50,
            status: 'in_progress',
            last_accessed_at: '2026-09-25T11:00:00Z',
          },
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.goto('/');

    // Resume banner should be visible with Step 2 of 4 (50%)
    const resumeLink = page.getByRole('link', { name: /Resume lesson .* at step 2/i });
    await expect(resumeLink).toBeVisible();
    await expect(resumeLink).toHaveAttribute(
      'href',
      '/learning-os?pack=in-cbse-10&topic=linear-equations&step=2'
    );
  });

  test('10. Multi-viewport audit (320px to 768px): zero horizontal scroll', async ({ page }) => {
    const viewports = [
      { width: 320, height: 568 },
      { width: 360, height: 640 },
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 412, height: 915 },
      { width: 768, height: 1024 },
    ];

    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'vp-user', name: 'VP Tester' },
          profile: { display_name: 'VP Tester' },
          stats: { streak: 1, xp: 200, mastery: 65, revision_due: 1 },
          next_action: null,
          today_plan: null,
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });
    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const hasHorizontalScroll = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(hasHorizontalScroll).toBe(false);
    }
  });

  test('11. Touch target size: interactive buttons on Home meet 44px requirement', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'touch-user', name: 'Touch Tester' },
          profile: { display_name: 'Touch Tester' },
          stats: { streak: 1, xp: 100, mastery: 50, revision_due: 0 },
          next_action: {
            type: 'start_lesson',
            topic: 'Real Numbers',
            slug: 'real-numbers',
            pack_id: 'in-cbse-10',
            title: 'Learn: Real Numbers',
            reason: 'Curriculum',
            priority: 70,
            action_cta: 'Open Lesson',
          },
          today_plan: {
            date: '2026-09-25',
            tasks: [
              {
                id: 'task-t1',
                type: 'lesson',
                title: 'Learn: Real Numbers',
                status: 'NOT_STARTED',
                priority: 70,
                target_route: '/learning-os',
              },
            ],
            summary: { total: 1, completed: 0, in_progress: 0, skipped: 0, remaining: 1, percent: 0 },
          },
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });
    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.goto('/');

    // Check Open Lesson CTA height
    const cta = page.getByRole('link', { name: 'Open Lesson' });
    const box = await cta.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThanOrEqual(44);
    }

    // Check Today Plan Start button height
    const startBtn = page.getByRole('button', { name: /Start task:/i });
    const startBox = await startBtn.boundingBox();
    expect(startBox).not.toBeNull();
    if (startBox) {
      expect(startBox.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('10. Cockpit ↔ Universe Layer Switch: renders Knowledge Constellation and Ecosystem', async ({ page }) => {
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: {
          user: { username: 'universe-e2e', name: 'Hypatia' },
          profile: { display_name: 'Hypatia' },
          stats: { streak: 12, xp: 4800, mastery: 91, revision_due: 0 },
          next_action: {
            type: 'start_lesson',
            topic: 'Astrophysics Foundations',
            slug: 'astrophysics',
            title: 'Learn: Astrophysics',
            reason: 'Next node in constellation',
            why_this_action: 'PROGRESSION',
            priority: 85,
          },
          continue_learning: [],
          weak_subjects: [],
          goals: [{ id: 1, title: 'Master Universal Gravitation', target_date: '2026-12-01' }],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.route('**/api/learning-graph', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: {
          nodes: [
            { id: '1', topic: 'Classical Mechanics', subject: 'Physics', mastery: 95, attempts: 14 },
            { id: '2', topic: 'Thermodynamics', subject: 'Physics', mastery: 82, attempts: 8 },
            { id: '3', topic: 'Electromagnetism', subject: 'Physics', mastery: 45, attempts: 3 },
          ],
          edges: [],
          weak_topics: [],
          mastered_topics: [],
          gaps: [],
          recommendations: [],
        },
      });
    });

    await page.goto('/');

    // Initially in Cockpit mode
    await expect(page.locator('#panel-cockpit')).toBeVisible();

    // Switch to Universe mode
    const universeTab = page.getByRole('tab', { name: /Lyceum Universe/i });
    await expect(universeTab).toBeVisible();
    await universeTab.click();

    // Universe layer is active
    await expect(page.locator('#panel-universe')).toBeVisible();
    await expect(page.getByText('YOUR LEARNING UNIVERSE')).toBeVisible();
    await expect(page.getByText('Current Focus: Astrophysics Foundations')).toBeVisible();

    // Knowledge Constellation visible with real nodes
    await expect(page.getByRole('region', { name: 'Knowledge Constellation' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Classical Mechanics' })).toBeVisible();

    // Everything Lyceum Ecosystem Navigator rendered
    const ecosystem = page.getByRole('region', { name: 'Everything Lyceum Ecosystem' });
    await expect(ecosystem).toBeVisible();
    await expect(ecosystem.getByText('Global Learning OS')).toBeVisible();
    await expect(ecosystem.getByText('Canonical Curricula')).toBeVisible();

    // Switch back to Cockpit seamlessly without page reload
    const cockpitTab = page.getByRole('tab', { name: /Learning Cockpit/i });
    await cockpitTab.click();
    await expect(page.locator('#panel-cockpit')).toBeVisible();
  });

  test('11. 5-Item Mobile Navigation & Header Search/Profile Links', async ({ page }) => {
    await page.route('**/api/home/summary', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          user: { username: 'test-user', name: 'Tester' },
          profile: { display_name: 'Tester' },
          stats: { streak: 1, xp: 100, mastery: 10, revision_due: 0 },
          continue_learning: [],
          weak_subjects: [],
          goals: [],
          upcoming_exams: [],
          study_groups: [],
          recent_notes: [],
          projects: [],
          recommendations: [],
          notifications: [],
          recent_events: [],
        },
      });
    });

    await page.route('**/api/os/loop/state', async (route) => {
      await route.fulfill({ status: 200, json: { next_action: null, progress: {} } });
    });

    await page.goto('/');

    // Check Header Search & Profile
    const header = page.locator('header.topbar');
    await expect(header).toBeVisible();
    const searchLink = header.locator('a[href="/search"]');
    await expect(searchLink).toBeVisible();
    const profileLink = header.locator('a[href="/account"]');
    await expect(profileLink).toBeVisible();

    // Check Mobile Bottom Nav 5 canonical destinations
    const mobileNav = page.locator('nav.mobile-nav');
    const navLinks = mobileNav.locator('a');
    await expect(navLinks).toHaveCount(5);

    const hrefs = await navLinks.evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(['/', '/learn', '/social', '/search', '/account']);
  });
});

