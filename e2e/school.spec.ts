import {test, expect, type Page} from '@playwright/test';

test('school login, enrollment, work, private Q&A and teacher report across sessions', async ({browser, baseURL})=>{
  test.setTimeout(90000);
  const password = process.env.LYCEUM_FIXTURE_PASSWORD;
  test.skip(!password || !baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL), 'Isolated school fixture required');
  const teacher = await browser.newPage({baseURL, viewport:{width:1350,height:940}});
  const student = await browser.newPage({baseURL, viewport:{width:375,height:812}});
  const click = (page:Page,name:string)=>page.getByRole('button',{name,exact:true}).click();
  const see = (page:Page,text:string)=>expect(page.getByText(text,{exact:true}).first()).toBeVisible();
  async function login(page:Page,user:string) {
    await page.goto('/school');
    await page.getByLabel('School user ID').fill(user);
    await page.getByLabel('Password',{exact:true}).fill(password!);
    const pending = page.waitForResponse(r=>r.url().endsWith('/api/school/login'));
    await click(page,'Sign in to school');
    const loginResponse = await pending;
    expect(await loginResponse.json()).toEqual({signedIn:true});
    await see(page,'No assigned sections');
    const session = (await page.context().cookies()).find(c=>c.name==='lyceum_school_session');
    expect(session?.httpOnly).toBe(true);
  }
  try {
    await login(teacher,'sc_teacher');
    await login(student,'sc_sam');
    await teacher.locator('summary').filter({hasText:'Create a section'}).click();
    await teacher.getByLabel('Section name').fill('MPC 1');
    await teacher.getByLabel('Subject',{exact:true}).fill('Maths');
    await click(teacher,'Create section');
    await click(teacher,'Roster');
    await teacher.getByLabel('Student ID',{exact:true}).fill('sc_sam');
    await click(teacher,'Enroll student');
    await see(teacher,'Student enrolled.');
    await click(teacher,'Assignments');
    await teacher.getByLabel('Assignment title').fill('Signed products');
    await teacher.getByLabel('Instructions',{exact:true}).fill('Calculate 3 × (−2).');
    await click(teacher,'Publish assignment');
    await see(teacher,'Assignment published.');
    await click(student,'Refresh');
    await student.getByLabel('Your answer').fill('−6');
    await click(student,'Save draft');
    await see(student,'Private draft saved to your school account.');
    await student.reload();
    await expect(student.getByLabel('Your answer')).toHaveValue('−6');
    await click(teacher,'Refresh');
    await see(teacher,'0/1 submitted');
    await expect(teacher.getByLabel('Score out of 100')).toHaveCount(0);
    await click(student,'Submit answer');
    await see(student,'Awaiting teacher feedback');
    await click(student,'Private questions');
    await student.getByLabel('Ask your teacher').fill('Can I reverse the factors?');
    await click(student,'Send question');
    await see(student,'Waiting for a reply');
    await click(teacher,'Refresh');
    await teacher.getByLabel('Score out of 100').fill('100');
    await teacher.getByLabel('Feedback',{exact:true}).fill('Correct sign.');
    await click(teacher,'Return grade');
    await see(teacher,'Feedback returned.');
    await click(teacher,'Private questions');
    await teacher.getByLabel('Your reply').fill('Yes, for these two numbers.');
    await click(teacher,'Send reply');
    await see(teacher,'Reply sent.');
    await click(teacher,'Report');
    await see(teacher,'1/1 submitted · 1 graded · 100.0% mean');
    await student.reload();
    await see(student,'Correct sign.');
    await see(student,'Score · 100/100');
    expect(await student.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if (process.env.TODAY_SHOT_DIR) {
      for (const [id,page] of [['report',teacher],['mobile',student]] as const)
        await page.screenshot({path:process.env.TODAY_SHOT_DIR+'/school-'+id+'.png',fullPage:true});
    }
    await click(student,'Private questions');
    await see(student,'Yes, for these two numbers.');
    await click(teacher,'Assignments');
    await teacher.getByText('Matrices · ready-to-review activities').click();
    const selector=teacher.getByLabel('Activity and language');
    await selector.selectOption({label:'B · Español'});
    await expect(teacher.getByText(/Multiplica la fila/)).toBeVisible();
    await selector.selectOption({label:'A · Roman Hindi'});
    await teacher.getByLabel(/I checked the question/).check();
    await click(teacher,'Assign to section');
    await see(teacher,'Activity published.');
    await click(student,'Assignments');
    await click(student,'Refresh');
    await expect(student.getByText(/Row ko column/)).toBeVisible();
    await student.getByLabel('Your answer').fill('8,15,23,1x1');
    await click(student,'Submit answer');
    await see(student,'Answer submitted.');
    await click(teacher,'Refresh');
    await click(teacher,'Report');
    await expect(teacher.getByText(/Sign mismatch 1/)).toBeVisible();
    await expect(teacher.getByText(/Five-minute warm-up/)).toBeVisible();
    await click(student,'Sign out of school');
    await see(student,'School sign in');
    await student.reload();
    await see(student,'School sign in');
  } finally {
    await teacher.close();
    await student.close();
  }
});
