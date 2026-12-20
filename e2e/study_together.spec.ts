import { expect, test } from '@playwright/test';
import { focusPost, readFocus, timeLeft, roomMatches } from '../apps/web/lib/roomFocus';

test.use({ serviceWorkers: 'block' });

test('A shared goal uses the original timestamp, even after a reload', () => {
  const post = { id: 'p', channel_id: 'math', created_at: '2026-03-12T09:00:00Z',
    is_deleted: false, body: focusPost('  Solve   triangles  ', 25) };
  const session = readFocus(post, 'math')!;
  expect(session.goal).toBe('Solve triangles');
  expect(timeLeft(session.end, session.seconds, Date.parse('2026-03-12T09:05:00Z'))).toBe(1200);
  expect(timeLeft(session.end, session.seconds, session.end + 1)).toBe(0);
  expect(readFocus(post, 'other')).toBeNull();
  expect(readFocus({ ...post, is_deleted: true }, 'math')).toBeNull();
  expect(readFocus({ ...post, body: '[Focus 88m] fake' }, 'math')).toBeNull();
  expect(() => focusPost(' '.repeat(3), 15)).toThrow();
  expect(roomMatches({ name: 'Hyderabad', subject: 'Physics', board: 'SSC' }, 'ssc PHYS')).toBe(true);
});

test('Email and Google sign-in cannot succeed without a delivery service', async ({ request }) => {
  test.skip(Boolean(process.env.RESEND_API_KEY), 'Never send real codes from CI');
  for (const [route, data] of [
    ['otp', { action: 'send', email: 'offline@example.invalid' }],
    ['otp', { action: 'verify', code: '123456', email: 'offline@example.invalid' }],
    ['google', { requireOtpStep: false }],
  ] as const) {
    const result = await request.post('/api/auth/' + route, { data });
    expect(result.status()).toBe(503);
    expect(await result.text()).not.toMatch(/instantCode|token|otpHint|codePreview|\d{6}/i);
  }
});

test('Email screen waits for an inbox code and does not pre-fill it', async ({ page }) => {
  await page.route('**/api/auth/otp', route => route.fulfill({
    json: { ok: true, smtpSent: true, message: 'Check your inbox.' },
  }));
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('otp-email-input').fill('learner@example.invalid');
  await page.getByTestId('send-otp-btn').click();
  await expect(page.getByTestId('otp-code-input')).toHaveValue('');
  await expect(page.getByTestId('verify-otp-btn')).toBeDisabled();
  await expect(page.getByTestId('instant-otp-code-box')).toHaveCount(0);
});

test('Written answers are ungraded and unknown inputs do not get unrelated questions', async ({ request }) => {
  const submit = (data: object) => request.post('/api/exam/evaluate-submission', { data });
  expect((await submit({})).status()).toBe(422);
  expect(await (await submit({ raw_submission_text: 'My proof' })).json()).toMatchObject({
    status: 'needs_review', percentage: null, total_marks_obtained: null,
  });
  expect((await request.post('/api/exam/generate-mcqs', { data: { topic: 'zzzzunknown' } })).status()).toBe(422);
  const unknown = await request.post('/api/edutube', { data: { youtubeUrl: 'https://youtu.be/zzzzzzzzzzz' } });
  expect((await unknown.json()).blocked).toBe(true);
});

test('A lesson has its own worked example and a different simpler retry', async ({ request }) => {
  const ask = async (prompt: string) => (await request.post('/api/tutor/chat', {
    data: { prompt, lesson: { pack: 'in-telangana-ssc-10', topic: 'current' } },
  })).json();
  const answer = await ask('Explain');
  expect(answer.answer).toContain('3 A');
  expect(answer.sources[0].topic).toBe('current');
  const simple = await ask('Explain in simpler steps');
  expect(simple.answer).toContain('6 s');
  expect(simple.answer).not.toBe(answer.answer);
});

for (const width of [375, 1366]) {
  test('Choose a syllabus, practise and resume on ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto('/curriculum', { waitUntil: 'domcontentloaded' });
    const panel = page.locator('#topics');
    await expect(panel).toContainText('35 of 35');
    await panel.getByRole('checkbox').check();
    await panel.getByLabel('Syllabus topic').selectOption('current');
    await panel.getByText('Worked example', { exact: true }).click();
    await expect(panel.getByText(/12 C passes/)).toBeVisible();
    await panel.getByRole('button', { name: '12 C', exact: true }).click();
    await expect(panel.getByRole('status')).toContainText('Correct');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(panel.getByLabel('Syllabus topic')).toHaveValue('current');
    await expect(panel).toContainText(/1 topics? answered correctly/);
    await expect(panel.getByRole('link', { name: 'Study together' })).toHaveAttribute('href', /study-rooms\?goal=/);
    expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await panel.getByLabel('Curriculum pack').selectOption('in-icse-10');
    await panel.getByLabel('Syllabus topic').selectOption('inference');
    await expect(panel).toContainText('Only the syllabus outline');
    await expect(panel.getByText('Worked example', { exact: true })).toHaveCount(0);
  });
}
