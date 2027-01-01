import {test,expect} from '@playwright/test';
import {destination} from '../apps/web/features/accounts/access';

test.use({serviceWorkers:'block'});
test('Resume accepts study routes only',()=>{
  expect(destination('/quest')).toBe('/quest');
  for(const value of ['https://example.invalid','//example.invalid','/login','/api/school/session','/learn?code=1','/unknown'])
    expect(destination(value)).toBeNull();
});
test('Guest profile is not a verified session',async({page})=>{
  await page.addInitScript(()=>{localStorage.setItem('lyceum_username','Guest display value')});
  await page.goto('/account');
  await expect(page.getByRole('link',{name:'Sign in to Lyceum'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Sign out of Lyceum'})).toHaveCount(0);
  await expect(page.locator('header.topbar a[href="/login"]')).toBeVisible();
  expect((await page.request.get('/api/school/session')).status()).toBe(401);
});
test('Mobile password entry and recovery are separate from Study Rooms',async({page})=>{
  await page.setViewportSize({width:320,height:790});
  await page.goto('/login');
  await expect(page.getByTestId('login-username-input')).toBeVisible();
  await expect(page.getByTestId('login-password-input')).toHaveAttribute('type','password');
  await page.getByText('Show password',{exact:true}).click();
  await expect(page.getByTestId('login-password-input')).toHaveAttribute('type','text');
  await page.getByRole('button',{name:'Study Rooms',exact:true}).click();
  await expect(page.getByTestId('login-password-input')).toHaveAttribute('type','password');
  await page.getByRole('button',{name:'Lyceum',exact:true}).click();
  await page.getByText('Forgot password?').click();
  await expect(page.getByText(/No email will be sent/)).toBeVisible();
  await page.getByText('Back to sign in').click();
  await page.getByText('Create a new account').click();
  await expect(page.getByTestId('login-password-input')).toHaveAttribute('minlength','8');
  await expect(page.getByLabel('Confirm password')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test('An unconfirmed email send stays on the email form',async({page})=>{
  await page.route('**/api/auth/otp',route=>route.fulfill({json:{ok:true,smtpSent:false}}));
  await page.goto('/login');
  await page.getByTestId('otp-email-input').fill('learner@example.invalid');
  await page.getByTestId('send-otp-btn').click();
  await expect(page.getByTestId('auth-status-msg')).toContainText('not confirmed');
  await expect(page.getByTestId('otp-code-input')).toHaveCount(0);
});

if(process.env.LYCEUM_ISOLATED_E2E==='1'){
  test('Disposable FastAPI account, resume after sign-out, change password and sign in again',async({page,baseURL})=>{
    test.setTimeout(60000);
    if(!baseURL?.startsWith('http://127.0.0.1:')||process.env.LYCEUM_BACKEND_URL!=='http://127.0.0.1:8728')
      throw new Error('The account creation case requires isolated loopback services.');
    const id='qa_'+Date.now();
    const first=crypto.randomUUID(),second=crypto.randomUUID();
    await page.goto('/login');
    await page.getByText('Create a new account').click();
    await page.getByLabel('Display name').fill('Synthetic Student');
    await page.getByTestId('login-username-input').fill(id);
    await page.getByTestId('login-password-input').fill(first);
    await page.getByLabel('Confirm password').fill(second);
    await page.getByTestId('auth-submit-btn').click();
    await expect(page.getByRole('status').filter({hasText:'Passwords do not match.'})).toBeVisible();
    await page.getByLabel('Confirm password').fill(first);
    await page.getByTestId('auth-submit-btn').click();
    await expect(page.getByText(/Verified session/)).toBeVisible();
    const me=await page.request.get('/api/school/session');
    expect(await me.json()).toEqual({username:id,name:'Synthetic Student',role:'student'});
    expect(await page.evaluate(()=>localStorage.getItem('lyceum_session_token'))).toBeNull();
    await page.getByText('Change password',{exact:true}).click();
    await page.getByLabel('Current password').fill(first);
    await page.getByLabel('New password',{exact:true}).fill(second);
    await page.getByLabel('Repeat new password').fill(second);
    await page.getByText('Update password',{exact:true}).click();
    await expect(page.getByText(/Password changed/)).toBeVisible();
    await page.goto('/quest');
    await expect(page.locator('.topbar').getByText('@'+id)).toBeVisible();
    await page.locator('.topbar a[href="/account"]').click();
    await expect(page.getByRole('link',{name:/Resume last page/})).toHaveAttribute('href','/quest');
    await page.getByText('Sign out of Lyceum').click();
    await expect(page).toHaveURL(/\/login$/);
    expect((await page.request.get('/api/school/session')).status()).toBe(401);
    await page.getByTestId('login-username-input').fill(id);
    await page.getByTestId('login-password-input').fill(second);
    await page.getByTestId('auth-submit-btn').click();
    await expect(page).toHaveURL(/\/quest$/);
    await expect(page.locator('.topbar').getByText('@'+id)).toBeVisible();
  });
}

test('Server route selection preserves the previous configuration and requires an HTTPS origin',async()=>{
  const {backendOrigin}=await import('../apps/web/lib/backendOrigin');
  const key='LYCEUM_BACKEND_URL_OVERRIDE';
  const before=process.env[key];
  try{
    delete process.env[key];
    expect(backendOrigin()).toBe(process.env.LYCEUM_BACKEND_URL);
    process.env[key]='https://api.example.invalid/';
    expect(backendOrigin()).toBe('https://api.example.invalid');
    for(const invalid of ['http://api.example.invalid','https://api.example.invalid/api','https://api.example.invalid/?q=1']){
      process.env[key]=invalid;
      expect(()=>backendOrigin()).toThrow();
    }
  }finally{
    if(before===undefined)delete process.env[key];
    else process.env[key]=before;
  }
});
