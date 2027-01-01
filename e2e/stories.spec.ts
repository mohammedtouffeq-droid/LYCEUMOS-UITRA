import { expect, test } from '@playwright/test';
import { stories } from '../apps/web/app/stories/lessons';
import { RESOURCE_REGISTRY } from '../apps/web/lib/resourceRegistry';

test.use({ serviceWorkers:'block' });
test('Eight unique lessons, fresh retries and curated resources only', () => {
  expect(new Set(stories.map(s=>s.slug)).size).toBe(8);
  for (const s of stories) {
    expect(s.checks[0][0]).not.toBe(s.checks[1][0]);
    for (const [,options,answer] of s.checks) {
      expect(new Set(options).size).toBe(3);
      expect(options[answer]).toBeTruthy();
    }
    for(const id of s.videos) {
      const video = RESOURCE_REGISTRY.find(v=>v.id===id);
      expect(video?.youtubeId).toMatch(/^[a-zA-Z0-9_-]{11}$/);
      expect(video?.verificationStatus).toBe('metadata_verified');
      expect(video?.embedAvailability).toBe('permitted_iframe');
    }
  }
});

test('Wrong answer, new question, correct answer and clearing a shared device', async ({ page })=>{
  await page.goto('/');
  await page.locator('main a[href="/stories"]').first().click();
  const panel = page.getByRole('region',{name:'Quick check'});
  await panel.getByRole('button',{name:/A\s*11/}).click();
  await expect(panel.getByRole('status')).toContainText('Try this approach');
  await panel.getByText('Try another question').click();
  await panel.getByRole('button',{name:/A\s*−7/}).click();
  await expect(panel.getByRole('status')).toContainText('Correct!');
  await page.reload();
  await expect(page.locator('main footer')).toContainText('1 correct / 1 attempted');
  await page.goto('/');
  await expect(page.locator('#main-content[data-hydrated="true"]')).toBeVisible();
  await expect(page.locator('#main-content')).toHaveCount(1);
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByTestId('clear-guest-data-btn')).toHaveCount(1);
  await page.getByTestId('clear-guest-data-btn').click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('lyceum_story_checks_v1'))).toBeNull();
});

test('Teacher can compare two anonymous hand counts without saving them as personal scores',async({page})=>{
  await page.goto('/stories');
  await page.getByText('Teach this lesson').click();
  await page.getByLabel('Votes for A').fill('4');
  await page.getByLabel('Votes for B').fill('6');
  await page.getByText(/Reveal answer/).click();
  await expect(page.getByRole('region',{name:'Quick check'})).toContainText('6 of 10 correct (60%)');
  await page.getByText('Try another question').click();
  await page.getByLabel('Votes for A').fill('9');
  await page.getByLabel('Votes for C').fill('1');
  await page.getByText(/Reveal answer/).click();
  await expect(page.locator('main')).toContainText('9 of 10 correct (90%)');
  await expect(page.locator('main')).toContainText('First poll · 6 of 10 correct');
  await page.getByText('Student mode',{exact:true}).click();
  await expect(page.locator('main footer')).toContainText('0 correct / 0 attempted');
  expect(await page.evaluate(()=>localStorage.getItem('lyceum_story_checks_v1'))).toBeNull();
});

test('Mobile story with language change, saved lecture, embedded player and private share link',async({page,context})=>{
  await page.setViewportSize({width:375,height:820});
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.route('https://www.youtube-nocookie.com/**',r=>r.abort());
  await page.goto('/stories?lesson=trig&student=example');
  await expect(page.getByRole('heading',{name:'Look across the angle'})).toBeVisible();
  await page.getByText('Roman Hindi',{exact:true}).click();
  await expect(page.locator('article')).toContainText('saamne');
  await page.getByLabel('Related lecture').selectOption('1');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('button',{name:'Saved',exact:true})).toBeVisible();
  await page.getByText(/Watch lecture/).first().click();
  await expect(page.locator('article iframe')).toHaveAttribute('src',/^https:\/\/www\.youtube-nocookie\.com\/embed\//);
  await page.getByText('Copy lesson link').click();
  await expect(page.locator('article [role=status]')).toContainText('copied');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(new URL('/stories?lesson=trig',page.url()).href);
  await page.getByRole('button',{name:'Next story',exact:true}).click();
  await expect(page.locator('article iframe')).toHaveCount(0);
  await expect(page).toHaveURL(/lesson=energy$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('Worksheet has two distinct sets with separate teacher solutions', async ({page})=>{
  await page.goto('/stories?mode=teacher');
  await expect(page.getByRole('heading',{name:'Classroom poll'})).toBeVisible();
  await page.getByRole('link',{name:'Worksheet'}).click();
  await expect(page.locator('li')).toHaveCount(8);
  await expect(page.locator('li').first()).toContainText('[[4, 3]');
  await expect(page.locator('li').first()).not.toContainText('8 − 3');
  await page.getByText('Switch to set B').click();
  await expect(page.locator('li').first()).toContainText('[[2, 5]');
  await page.getByText('Teacher key').click();
  await expect(page.locator('li').first()).toContainText('8 − 15 = −7');
  await page.emulateMedia({media:'print'});
  await expect(page.locator('nav')).toBeHidden();
  await expect(page.locator('li').last()).toBeVisible();
});
