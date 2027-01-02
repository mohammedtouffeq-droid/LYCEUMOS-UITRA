import {test,expect,type Page} from '@playwright/test';
import {exercise,grade,combine,plan,topics,type Attempt} from '../apps/web/features/review/model';

test.use({serviceWorkers:'block'});
test('Evidence, distinct retries, hints, scheduling and deterministic merge',()=>{
  const now=Date.now()-86400000*4;
  const row:Attempt={id:crypto.randomUUID(),kind:'review',topic:'energy',correct:false,assisted:false,at:now,variant:0};
  const assisted={...row,id:crypto.randomUUID(),at:now+1,correct:true,assisted:true};
  const solo={...assisted,id:crypto.randomUUID(),at:now+2,assisted:false};
  expect(plan([row])[0].story.slug).toBe('energy');
  expect(plan([assisted])[0].priority).toBe(0);
  expect(plan([solo],now+10).find(e=>e.story.slug==='energy')?.priority).toBe(3);
  expect(plan([solo])[0].priority).toBe(1);
  expect(plan([solo,{...solo,at:now+3}])[0].streak).toBe(1);
  expect(combine([solo,row],[row,assisted])).toEqual([row,assisted,solo]);
  expect(()=>combine([solo],[{...solo,correct:false}])).toThrow(/Conflicting/);
  for(const topic of topics){
    for(let n=0;n<32;n++){
      const q=exercise(topic,n);
      expect(q.prompt).not.toBe(exercise(topic,n+1).prompt);
      expect(grade(q,q.answer)?.correct).toBeTruthy();
      expect(grade(q,'1/0')).toBeNull();
      expect(grade(q,' ')).toBeNull();
    }
  }
  expect(grade(exercise('trig',0),'8/10')?.correct).toBe(true);
  expect(grade(exercise('determinants',0),'11')?.reason).toContain('added');
});
test('Phone review explains a sign error, changes the problem and distinguishes hints',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/review');
  const check=async(value:string)=>{
    await page.getByLabel('Your answer').fill(value);
    await page.getByRole('button',{name:'Check answer'}).click();
  };
  await check('11');
  await expect(page.getByText(/added the two diagonal/)).toBeVisible();
  await page.getByText('Try a fresh example').click();
  await expect(page.getByText('Find det [[3, 3], [2, 5]].')).toBeVisible();
  await page.getByText('Give me a hint').click();
  await check('9');
  await expect(page.getByText('Correct with a hint')).toBeVisible();
  await expect(page.getByText(/2 attempts · 0 review/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/You used a hint/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto('/');
  const guestAttempts=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('lyceum_checks_v1:guest:event:')).length);
  expect(await guestAttempts()).toBe(2);
  await page.getByTestId('clear-guest-data-btn').click();
  await expect.poll(guestAttempts).toBe(0);
  await page.goto('/review');
  await emptyHistory(page);
});

async function emptyHistory(page:Page,account?:string){
  // Wait for identity and local state before checking the counter. The server renders zero first.
  const main=page.locator('#main-content');
  await expect(main.getByLabel('Your answer')).toBeEditable();
  await expect(main.getByText(account?'checks for @'+account+' on this browser':'Guest checks stay on this device')).toBeVisible();
  await expect(main.getByText('0 attempts · 0 review answers correct without hints',{exact:true})).toBeVisible();
}

test('Guest and missing request header cannot reach study actions',async({page,request})=>{
  await page.goto('/connections');
  await expect(page.getByText('Use your Lyceum student account')).toBeVisible();
  const data={action:'contacts',actor:'example'};
  expect((await request.post('/api/study',{data})).status()).toBe(403);
  expect((await request.post('/api/study',{data,headers:{'X-Lyceum-Study':'1'}})).status()).toBe(401);
});

if(process.env.LYCEUM_ISOLATED_E2E==='1'){
  test.beforeEach(({baseURL})=>{
    if(!baseURL?.startsWith('http://127.0.0.1:')||process.env.LYCEUM_BACKEND_URL!=='http://127.0.0.1:8728'||process.env.LYCEUM_BACKEND_URL_OVERRIDE)
      throw new Error('Requires isolated loopback services');
  });
  const headers={'X-Lyceum-School':'1'};
  const auth=async(page:Page,user_id:string,password:string,create=true)=>{
    const r=await page.request.post('/api/school/'+(create?'signup':'login'),{data:{user_id,password,name:'Test Learner'},headers});
    expect(r.status()).toBe(200);
  };
  const api=(p:Page,actor:string,action:string,values:object={})=>p.request.post('/api/study',{data:{actor,action,...values},headers:{'X-Lyceum-Study':'1'}});
  test('Two devices, offline reconnect, separate owners, and no guest import',async({page,browser})=>{
    test.setTimeout(100000);
    const second=await browser.newPage({serviceWorkers:'block'});
    const name='learner'+Date.now(),pwd=crypto.randomUUID();
    await page.goto('/stories');
    await page.getByRole('button',{name:/A\s*11/}).click();
    await auth(page,name,pwd);
    await page.goto('/review');
    await emptyHistory(page,name);
    await page.getByText('Enable check sync').click();
    await expect(page.getByText('Saved to account')).toBeVisible({timeout:20000});
    await page.context().setOffline(true);
    await page.getByLabel('Your answer').fill('11');
    await page.getByText('Check answer').click();
    await expect(page.getByText(/Offline · saved/)).toBeVisible();
    await page.context().setOffline(false);
    await expect(page.getByText('Saved to account')).toBeVisible({timeout:20000});
    await auth(second,name,pwd,false);
    await second.goto('/review');
    await second.getByText('Enable check sync').click();
    await expect(second.getByText(/1 attempt · 0 review/)).toBeVisible({timeout:15000});
    await second.getByLabel('Your answer').fill('9');
    await second.getByText('Check answer').click();
    await expect(second.getByText('Saved to account')).toBeVisible({timeout:20000});
    await page.getByText('Sync now').click();
    await expect(page.getByText(/2 attempts · 1 review/)).toBeVisible();
    await page.getByText('Pause sync').click();
    await page.getByText('Shared browser').click();
    await page.getByText('Remove synced copies here').click();
    await expect(page.getByText('Removed 2 local copies.',{exact:false})).toBeVisible();
    await page.reload();
    await emptyHistory(page,name);
    await page.getByText('Enable check sync').click();
    await expect(page.getByText(/2 attempts · 1 review/)).toBeVisible();
    await page.request.post('/api/school/logout',{headers,data:{}});
    await auth(page,name+'b',pwd);
    expect((await api(page,name,'pull')).status()).toBe(409);
    await page.goto('/review');
    await emptyHistory(page,name+'b');
    await second.close();
  });
  test('Two classmates, consent, DM, unfollow, circle membership and block',async({page,browser})=>{
    test.setTimeout(115000);
    const other=await browser.newPage({serviceWorkers:'block'});
    const a='classa'+Date.now(),b='classb'+Date.now(),secret=crypto.randomUUID();
    await auth(page,a,secret);
    await auth(other,b,secret);
    const packet={target:b,topic:'energy',prompt:1};
    expect((await api(page,a,'send',packet)).status()).toBe(403);
    await page.goto('/connections');
    await page.getByLabel('Classmate username').fill(b);
    await page.getByText('Request to follow').click();
    await expect(page.getByText('Pending · @'+b)).toBeVisible();
    await other.goto('/connections');
    await other.getByText('Accept',{exact:true}).click();
    await expect(other.getByText('Message @'+a)).toBeVisible();
    await page.getByText('Refresh',{exact:true}).click();
    await page.getByText('Message @'+b).click();
    await page.getByText('Send prompt').click();
    await expect(page.getByText('Prompt sent.')).toBeVisible();
    await other.getByText('Message @'+a).click();
    await expect(other.getByRole('region',{name:'Study messages'}).getByRole('link',{name:/Follow the diagonals/})).toBeVisible();
    await page.getByText('Unfollow @'+b).click();
    await expect(page.getByText('Mutual followers · 0')).toBeVisible();
    expect((await api(other,b,'direct',{target:a})).status()).toBe(403);
    const topic='energy';
    const create=await api(page,a,'create',{topic});
    expect(create.status()).toBe(200);
    const {id}=await create.json();
    expect((await api(other,b,'thread',{topic,id})).status()).toBe(403);
    await other.setViewportSize({width:375,height:790});
    await other.getByRole('button',{name:'Topic circles'}).click();
    await other.getByLabel('Circle topic').selectOption(topic);
    await other.getByRole('button',{name:'Join circle'}).click();
    await other.getByText('View discussion').click();
    await expect(other.getByRole('region',{name:'Study messages'})).toBeVisible();
    expect(await other.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    expect((await api(other,b,'post',{topic,id,prompt:1})).status()).toBe(200);
    expect((await (await api(page,a,'thread',{topic,id})).json())[0].prompt).toBe(1);
    await other.getByRole('button',{name:'Leave circle'}).click();
    await expect(other.getByText('Join circle')).toBeVisible();
    expect((await api(other,b,'post',{topic,id,prompt:1})).status()).toBe(403);
    expect((await api(page,a,'report',{target:b})).status()).toBe(200);
    expect((await api(page,a,'block',{target:b})).status()).toBe(200);
    expect((await api(page,a,'follow',{target:b})).status()).toBe(422);
    await other.close();
  });
}
