import {expect,test} from '@playwright/test';
import {blank,calendar,conflict,due,quietAt,segments,validBlock,type Block} from '../apps/web/lib/planner';
import {exercise} from '../apps/web/app/quest/engine';
import {selectedPacks,selectedExamples} from '../apps/web/lib/curriculum/expansion';

test.use({timezoneId:'Asia/Kolkata',serviceWorkers:'block'});
const b:Block={id:'a',title:'Study, revise; '+ 'गणित'.repeat(9),days:[6],start:1380,end:60,kind:'Study',link:'Practice',remind:true};
test('Overnight plans, week boundary, reminder windows and calendar encoding',()=>{
  expect(validBlock(b)).toBeTruthy();
  expect(validBlock({...b,start:60})).toBeFalsy();
  expect(segments([b],0)).toEqual([{b,left:0,right:60,carry:true}]);
  expect(conflict([b],{...b,id:'b',days:[0],start:59,end:80})).toContain('Sun');
  expect(conflict([b],{...b,id:'b',days:[0],start:60,end:80})).toBe('');
  const p={...blank,blocks:[b],alerts:true};
  expect(quietAt(p,419)).toBeTruthy();
  expect(quietAt(p,420)).toBeFalsy();
  const t=new Date(2027,0,2,23,0,29);
  expect(due(p,t)).toBeUndefined();
  const awake={...p,quiet:false};
  expect(due(awake,t)?.b).toEqual(b);
  expect(due(awake,new Date(2027,0,2,23,1))).toBeUndefined();
  const start=new Date(2027,0,1);
  expect(calendar(p,start)).not.toContain('VALARM');
  const ics=calendar(awake,start);
  expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(4);
  expect(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75)).toBeTruthy();
  expect(ics.replace(/\r\n /g,'')).toContain('SUMMARY:Study\\, revise\\; '+ 'गणित'.repeat(9));
});
test('300 generated coding drills checked with independent array slicing',()=>{
  for(let level=0;level<12;level++)for(let run=0;run<25;run++){
    const {lo,hi,code,values,answer}=exercise(level,run);
    let a=values.slice();
    const index=Number(code.match(/\d+/)?.[0]);
    const target=Number(code.match(/target = (\d+)/)?.[1]);
    const mid=Math.floor((lo+hi)/2);
    let probes=0;
    if(level>=9)while(a.length){
      probes++;
      const i=Math.ceil(a.length/2)-1;
      if(a[i]===target)break;
      a=target<a[i]?a.slice(0,i):a.slice(i+1);
    }
    const expected=[values.length-1,values[index],values.indexOf(index),mid,mid,mid,mid+1,mid-1,mid+1,probes,probes,probes];
    expect(Number(answer)).toBe(expected[level]);
  }
});
test('Selected packs have a source and an original check for each topic',()=>{
  expect(selectedPacks).toHaveLength(6);
  for(const p of selectedPacks){
    expect(new URL(p.source).protocol).toBe('https:');
    for(const topic of p.subjects[0].units[0].topics){
      const e=selectedExamples[p.id+':'+topic.toLowerCase().replaceAll(' ','-')];
      expect(e.check_in.choices[e.check_in.correct_index]).toBeTruthy();
      expect(e.solved_example).toContain('\n');
    }
  }
});
test('Phone timetable saves, detects overlap, reminds once and records check-ins',async({page})=>{
  await page.setViewportSize({width:320,height:780});
  await page.clock.install({time:new Date('2027-01-04T04:29:01Z')});
  await page.goto('/settings/timetable',{waitUntil:'domcontentloaded'});
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
  await click('+ Add activity');
  await page.getByLabel('Activity name').fill('Algebra');
  await page.getByLabel('Start time').fill('10:00');
  await page.getByLabel('End time').fill('10:30');
  await click('Weekdays');
  await click('Save activity');
  await click('+ Add activity');
  await page.getByLabel('Activity name').fill('Second activity');
  await page.getByLabel('Start time').fill('10:20');
  await page.getByLabel('End time').fill('11:20');
  await click('Save activity');
  await expect(page.getByText(/Overlap · Mon/).first()).toBeVisible();
  await page.reload({waitUntil:'domcontentloaded'});
  await click('Reminders · Off');
  await page.getByLabel(/In-app alerts at/).check();
  const file=page.waitForEvent('download');
  await page.getByRole('button',{name:/Download calendar/}).click();
  expect((await file).suggestedFilename()).toContain('.ics');
  await page.clock.fastForward(61000);
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  const notice=page.getByRole('complementary',{name:'Timetable reminder'});
  await expect(notice).toContainText('Algebra');
  await notice.getByText('Dismiss').click();
  await page.reload({waitUntil:'domcontentloaded'});
  await click('Done');
  await expect(notice).toHaveCount(0);
  await click('Undo');
  await click('Skip');
  await expect(page.getByText('Skipped',{exact:true}).first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await click('Delete');
  await click('Delete all repeats & check-ins');
  await expect(page.getByText('Algebra',{exact:true})).toHaveCount(0);
});
test('Hint, fresh retry, persistent XP, no repeat farming',async({page})=>{
  await page.setViewportSize({width:375,height:800});
  await page.goto('/quest',{waitUntil:'domcontentloaded'});
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  const solve=async (value:string)=>{
    await page.getByLabel('Your answer').fill(value);
    await button('Check answer').click();
  };
  await button('Show hint').click();
  await solve('5');
  await expect(page.getByText('Correct with help',{exact:true})).toBeVisible();
  await expect(page.getByText('0 / 120 XP',{exact:true})).toBeVisible();
  await button('Fresh retry').click();
  await solve('7');
  await expect(page.getByText('10 / 120 XP',{exact:true})).toBeVisible();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.getByText('10 / 120 XP',{exact:true})).toBeVisible();
  await button('Challenge 1').click();
  await expect(button('Challenge 1')).toHaveAttribute('aria-pressed','true');
  const challenge=page.locator('#main-content #challenge');
  await expect(challenge.getByText('last = len(A) − 1',{exact:true})).toBeVisible();
  const values=challenge.getByLabel('Array positions and values').locator('b');
  await expect(values.last()).toBeVisible();
  await solve(String(await values.count()-1));
  await expect(page.getByText('Correct again',{exact:true})).toBeVisible();
  await expect(page.getByText('10 / 120 XP',{exact:true})).toBeVisible();
  await expect(page.getByText('Revision queue · 0')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
test('Syllabus search to timetable to the same worked example',async({page})=>{
  await page.goto('/learn#topics',{waitUntil:'domcontentloaded'});
  await page.getByLabel('Find a syllabus').fill('Singapore');
  await page.getByRole('button',{name:'Singapore · Secondary 1'}).click();
  await page.getByLabel('Syllabus topic').selectOption('lowest-common-multiple');
  await page.getByText('Schedule this topic',{exact:true}).click();
  await expect(page.getByLabel('Activity name')).toHaveValue('Lowest common multiple');
  await page.getByText('Save activity',{exact:true}).click();
  await page.getByRole('link',{name:'Open',exact:true}).click();
  await expect(page.getByLabel('Syllabus topic')).toHaveValue('lowest-common-multiple');
  await page.getByRole('button',{name:'24 min',exact:true}).click();
  await expect(page.getByText(/Correct. 6 × 4/)).toBeVisible();
});
test('48-hour check compares a fresh, unaided attempt and preserves the pair',async({page})=>{
  await page.clock.install({time:new Date('2027-01-04T04:30:00Z')});
  await page.goto('/quest',{waitUntil:'domcontentloaded'});
  const input=page.getByLabel('Your answer');
  const check=page.getByRole('button',{name:'Check answer'});
  await input.fill('99');
  await check.click();
  await expect(page.getByText(/Challenge 1 · Ready/)).toBeVisible();
  const recheck=page.getByRole('button',{name:'Recheck challenge 1',exact:true});
  await page.clock.fastForward(47*3600000);
  await expect(recheck).toHaveCount(0);
  await page.clock.fastForward(2*3600000);
  await recheck.click();
  const size=await page.getByLabel('Array positions and values').locator('b').count();
  expect(size).not.toBe(6);
  await input.fill(String(size-1));
  await check.click();
  await expect(page.getByText('Challenge 1 · Incorrect → Correct')).toBeVisible();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.getByText('Challenge 1 · Incorrect → Correct')).toBeVisible();
});
test('A recurring skip suggests a shorter session without silently changing the plan',async({page})=>{
  await page.clock.install({time:new Date('2027-01-04T04:30:00Z')});
  await page.addInitScript(()=>{
    const key='lyceum_plan_v1';
    if(localStorage.getItem(key))return;
    const activity={id:'rev',title:'Vectors',days:[0,1,2],start:540,end:600,link:'Practice',kind:'Study',remind:true};
    const history=['2027-01-03','2027-01-04'].map(date=>({date,id:'rev',kind:'Study',duration:60,state:'skip'}));
    localStorage.setItem(key,JSON.stringify({blocks:[activity],history,alerts:false,desktop:false,quiet:true,from:1320,until:420}));
  });
  await page.goto('/settings/timetable',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Preview 20 minutes'}).click();
  await expect(page.getByLabel('End time')).toHaveValue('09:20');
  const end=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lyceum_plan_v1')!).blocks[0].end);
  expect(await end()).toBe(600);
  await page.getByRole('button',{name:'Save activity'}).click();
  expect(await end()).toBe(560);
  await page.getByRole('button',{name:'Erase timetable'}).click();
  await page.getByRole('button',{name:'Confirm erase'}).click();
  expect(await page.evaluate(()=>localStorage.getItem('lyceum_plan_v1'))).toBeNull();
});
test('A declined device notification leaves in-app reminders under user control',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'Notification',{value:{requestPermission:async()=>'denied'}}));
  await page.goto('/settings/timetable',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Reminders · Off'}).click();
  await page.getByRole('button',{name:/Enable device alerts/}).click();
  await expect(page.getByText(/Device reminders are off/)).toBeVisible();
  await expect(page.getByLabel(/In-app alerts at/)).not.toBeChecked();
});
