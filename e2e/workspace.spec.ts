import { expect, test } from '@playwright/test';

test.use({serviceWorkers:'block'});
test('Navigation rail, hidden mode, reload and mobile drawer keep the same routes',async({page})=>{
  await page.goto('/');
  await expect(page.getByTestId('home-welcome')).toBeVisible();
  const nav = page.locator('#primary-navigation');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await expect(nav).toHaveCSS('width','248px');
  await button('Collapse sidebar').click();
  await expect(nav).toHaveCSS('width','68px');
  await nav.getByRole('link',{name:'Learn',exact:true}).click();
  await expect(page).toHaveURL(/\/learn$/);
  await page.reload();
  await expect(nav).toHaveCSS('width','68px');
  await button('Focus').click();
  await expect(nav).toBeHidden();
  await page.setViewportSize({width:375,height:760});
  await page.locator('.menu-btn').click();
  await expect(nav).toBeVisible();
  await nav.getByText('Explore & labs').click();
  await expect(nav.getByRole('link',{name:'Coding Quest'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await page.setViewportSize({width:1200,height:810});
  await button('Show sidebar').click();
  await expect(nav).toHaveCSS('width','248px');
});
test('Header controls fit on one line with a narrow phone',async({page})=>{
  await page.goto('/');
  await expect(page.locator('[data-hydrated="true"]').first()).toBeVisible();
  for(const width of [320,375,480,768,901,1280]){
    await page.setViewportSize({width,height:760});
    const bar=page.locator('.topbar');
    await expect(bar).toBeVisible();
    expect(await bar.evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(94);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
