'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {usePlan,deviceAlert} from '../../../components/PlanClock';
import {calendar,changePlan,clock,conflict,dateKey,dayAt,DAYS,duration,kinds,minuteOf,minutes,pad,PLAN,PING,pretty,quietAt,routes,segments,target,validBlock,type Block,type Plan} from '../../../lib/planner';
import {downloadTextFile} from '../../../lib/workspaceBackup';
import ui from './plan.module.css';

function fresh(day:number):Block {
  return {id:'',title:'',start:1020,end:1050,days:[day],link:'No link',kind:'Study',remind:true};
}
const tones=['#9586ff','#46c9be','#68acf8','#ffbc68','#7f8fa6','#f394bb'];
const tone=(b:Block)=>tones[kinds.indexOf(b.kind)];
export default function Timetable(){
  const {plan,now,problem}=usePlan();
  const [offset,selectDay]=useState(0);
  const [draft,setDraft]=useState<Block|null>(null);
  const [message,say]=useState('');
  const [error,fail]=useState('');
  const [remove,ask]=useState('');
  const [showPrefs,prefs]=useState(false);
  const form=useRef<HTMLFormElement>(null);
  const title=useRef<HTMLInputElement>(null);
  function edit(b:Block){
    setDraft(b);fail('');say('');ask('');
    requestAnimationFrame(()=>{form.current?.scrollIntoView({block:'nearest'});title.current?.focus({preventScroll:true})});
  }
  useEffect(()=>{
    const p=new URLSearchParams(location.search);
    if(p.get('task')){
      const pack=p.get('pack')||undefined,topic=p.get('topic')||undefined;
      edit({...fresh(new Date().getDay()),title:p.get('task')!.slice(0,64),link:p.get('task')==='Coding quest'?'Coding quest':'Syllabus',pack,topic});
    }
  },[]);
  function save(fn:(p:Plan)=>Plan,notice:string){
    try {changePlan(fn);say(notice);fail('');return true}
    catch(e){fail(e instanceof Error&&e.message.startsWith('Overlap')?e.message:'Could not save. Check your browser storage or refresh the page.');return false}
  }
  function submit(e:FormEvent){
    e.preventDefault();
    if(!draft)return;
    const next={...draft,title:draft.title.trim(),id:draft.id||crypto.randomUUID()};
    if(!validBlock(next))return fail('Give the activity a name, choose at least one day and set different start and end times.');
    if(save(p=>{
      const clash=conflict(p.blocks,next);
      if(clash)throw Error('Overlap · '+clash);
      if(draft.id&&!p.blocks.some(b=>b.id===next.id))throw Error('Removed');
      return {...p,blocks:[...p.blocks.filter(b=>b.id!==next.id),next]};
    },'Saved on this device.')){
      if(!next.days.includes(dayAt(new Date(),offset).getDay()))selectDay(Math.min(...next.days.map(d=>(d-new Date().getDay()+7)%7)));
      setDraft(null);
    }
  }
  async function enableDevice(){
    try{
      if(!('Notification' in window))throw Error();
      const permission=await Notification.requestPermission();
      if(permission!=='granted'){say('Device reminders are off. You can use in-app alerts or download a calendar instead.');return}
      await deviceAlert(true);
      save(p=>({...p,alerts:true,desktop:true}),'Test alert sent. Device reminders enabled.');
    }catch{say('Device alerts are unavailable here. Try in-app reminders or your phone calendar.')}
  }
  if(!now)return <p>Loading your timetable…</p>;
  const selected=dayAt(now,offset),day=selected.getDay(),items=segments(plan.blocks,day);
  const planned=items.reduce((a,x)=>a+x.right-x.left,0);
  const learning=items.filter(x=>['Study','Revision'].includes(x.b.kind));
  const studyMinutes=learning.reduce((a,x)=>a+x.right-x.left,0);
  const history=plan.history.filter(h=>h.date>=dateKey(dayAt(now,-6))&&h.date<=dateKey(now));
  const done=history.filter(x=>x.state==='done');
  const skipped=history.filter(x=>x.state==='skip');
  const hours=done.filter(h=>['Study','Revision'].includes(h.kind)).reduce((a,h)=>a+h.duration,0);
  const weekday=(n:number)=>DAYS[dayAt(now,n).getDay()];
  const adjust=(change:Partial<Block>)=>draft&&setDraft({...draft,...change});
  const present=minuteOf(now);
  const settings=(change:Partial<Plan>)=>save(p=>({...p,...change}),'Reminder preferences saved.');
  const byActivity=plan.blocks.filter(b=>['Study','Revision'].includes(b.kind)).map(b=>({
    b,completed:done.filter(e=>e.id===b.id).length,skips:skipped.filter(e=>e.id===b.id).length
  })).filter(x=>x.skips>=2&&x.skips>x.completed).sort((a,b)=>b.skips-a.skips)[0];
  const prompt=learning.find(x=>x.right-x.left>90);
  const status=<> {error&&<p role="alert" className={ui.warn}>{error}</p>}{message&&<p role="status">{message}</p>}</>;
  return <div className={ui.page}>
    <div className={ui.top}>
      <div><Link href="/settings">← Settings</Link><h1>My timetable</h1>
      <p>{Intl.DateTimeFormat().resolvedOptions().timeZone} · {clock(present)} · Saved on this device</p></div>
      <div className={ui.row}>
        <button onClick={()=>prefs(!showPrefs)} aria-expanded={showPrefs}>Reminders · {plan.alerts?'On':'Off'}</button>
        <button className={ui.primary} onClick={()=>edit(fresh(day))}>+ Add activity</button>
      </div>
    </div>
    {problem&&<p role="alert">Your saved timetable could not be loaded. Local storage may be blocked or contain an invalid plan.</p>}
    {showPrefs&&<section className={ui.card}>
      <h2>Reminder settings</h2>
      <label><input type="checkbox" checked={plan.alerts} onChange={e=>settings({alerts:e.target.checked,desktop:e.target.checked&&plan.desktop})}/> In-app alerts at the start of selected activities</label>
      <div className={ui.row}>
        {plan.desktop?<button onClick={()=>settings({desktop:false})}>Turn off device alerts</button>:<button onClick={enableDevice}>Enable device alerts &amp; send test</button>}
        <label><input type="checkbox" checked={plan.quiet} onChange={e=>settings({quiet:e.target.checked})}/> Quiet hours</label>
        {plan.quiet&&<>
          <label>From <input type="time" value={clock(plan.from)} onChange={e=>e.target.value&&settings({from:minutes(e.target.value)})}/></label>
          <label>Until <input type="time" value={clock(plan.until)} onChange={e=>e.target.value&&settings({until:minutes(e.target.value)})}/></label>
        </>}
      </div>
      {plan.quiet&&plan.from===plan.until&&<p>Matching times mute the entire day.</p>}
      <p>Keep Lyceum open for alerts. A sleeping browser can miss them. Device alerts hide activity titles. You can turn reminders off at any time.</p>
      <h3>When Lyceum is closed</h3>
      <p>Import the next 28 days into your calendar. The file includes activity titles and alarms for checked activities outside quiet hours, even if in-app alerts are off. Calendar apps control delivery. Later edits or deletion here won’t update imported events.</p>
      <div><button disabled={!plan.blocks.length} onClick={()=>downloadTextFile('Lyceum-timetable.ics',calendar(plan,new Date()),'text/calendar;charset=utf-8')}>Download calendar (.ics)</button></div>
    </section>}
    {draft&&<form ref={form} onSubmit={submit} className={ui.card}>
      <h2>{draft.id?'Edit weekly activity':'New weekly activity'}</h2>
      <div className={ui.fields}>
        <label>Activity name<input required ref={title} maxLength={64} value={draft.title} placeholder="e.g. Revise vectors" onChange={e=>adjust({title:e.target.value})}/></label>
        <label>Type<select value={draft.kind} onChange={e=>adjust({kind:e.target.value as Block['kind']})}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
        <label>Start time<input required type="time" value={Number.isFinite(draft.start)?clock(draft.start):''} onChange={e=>adjust({start:minutes(e.target.value)})}/></label>
        <label>End time<input required type="time" value={Number.isFinite(draft.end)?clock(draft.end):''} onChange={e=>adjust({end:minutes(e.target.value)})}/></label>
      </div>
      {draft.end<draft.start&&<small>Ends the following day · {pretty(duration(draft))}</small>}
      <div className={ui.row} role="group" aria-label="Repeat days">
        {DAYS.map((d,i)=><button key={d} type="button" aria-pressed={draft.days.includes(i)} onClick={()=>adjust({days:draft.days.includes(i)?draft.days.filter(x=>x!==i):[...draft.days,i]})}>{d}</button>)}
        <button type="button" onClick={()=>adjust({days:[1,2,3,4,5]})}>Weekdays</button>
        <button type="button" onClick={()=>adjust({days:[0,1,2,3,4,5,6]})}>Every day</button>
      </div>
      <div className={ui.row}>
        <label>Open activity <select value={draft.link} onChange={e=>adjust({link:e.target.value as Block['link']})}>{Object.keys(routes).map(k=><option key={k}>{k}</option>)}</select></label>
        <label><input type="checkbox" checked={draft.remind} onChange={e=>adjust({remind:e.target.checked})}/> Remind me</label>
      </div>
      {draft.remind&&<p>{quietAt(plan,draft.start)?'This starts during quiet hours.':plan.alerts?'An alert is scheduled at the start time.':'Turn on Reminders above for in-app alerts.'}</p>}
      {status}
      <div className={ui.row}><button className={ui.primary}>Save activity</button>
        <button type="button" onClick={()=>{setDraft(null);fail('')}}>Cancel</button></div>
    </form>}
    {!draft&&status}
    <section className={ui.card}>
      <div className={ui.days}>{Array.from({length:7},(_,i)=><button key={i} aria-pressed={i===offset} onClick={()=>{selectDay(i);ask('')}}>
        <small>{i===0?'Today':weekday(i)}</small><strong>{dayAt(now,i).getDate()}</strong>
      </button>)}</div>
      <div className={ui.top}><h2>{selected.toLocaleDateString('en',{weekday:'long',day:'numeric',month:'short'})}</h2>
        <span>{pretty(studyMinutes)} study · {pretty(1440-planned)} unplanned</span></div>
      <div className={ui.bar} aria-label="24-hour schedule">
        {items.map(x=><span key={x.b.id+String(x.carry)} title={x.b.title} style={{left:x.left/14.4+'%',width:(x.right-x.left)/14.4+'%',background:tone(x.b)}}/>)}
        {!offset&&<i style={{left:present/14.4+'%'}}/>}
      </div>
      <div className={ui.hours}>{[0,4,8,12,16,20,24].map(n=><small key={n}>{pad(n)}:00</small>)}</div>
      {!items.length&&<div className={ui.empty}><h3>What should fit into your day?</h3>
        <p>Block time for classes, revision, breaks and sleep. Choose a starting point and adjust it before saving.</p>
        <div className={ui.row}>{['Coding quest','Study stories','Flashcards'].map((label,i)=><button key={label} onClick={()=>edit({...fresh(day),title:label,start:1020+i*60,end:1040+i*60,link:label as Block['link'],kind:i===2?'Revision':'Study'})}>{label} · 20m</button>)}</div>
      </div>}
      {items.map(({b,left,right,carry})=>{
        const date=dateKey(dayAt(selected,carry?-1:0));
        const entry=plan.history.find(h=>h.date===date&&h.id===b.id);
        function mark(state:'done'|'skip'|'undo'){
          save(p=>{
            const list=p.history.filter(h=>h.date!==date||h.id!==b.id);
            if(state!=='undo')list.push({date,id:b.id,state,duration:duration(b),kind:b.kind});
            return {...p,history:list};
          },state==='undo'?'Check-in removed.':'Check-in saved.');
        }
        return <div key={date+b.id} className={ui.slot} style={{borderLeftColor:tone(b)}}>
          <div><strong>{clock(b.start)} – {clock(b.end)}</strong>
            <small>{carry?'From yesterday':b.end<b.start?'Ends tomorrow':pretty(duration(b))} · {b.kind}</small></div>
          <div><strong>{b.title}</strong><small>{entry?(entry.state==='done'?'Completed':'Skipped'):!offset&&present>=left&&present<right?'Now':b.days.map(i=>DAYS[i]).join(' ')}</small></div>
          <div className={ui.row}>
            {target(b)&&<Link href={target(b)}>Open</Link>}
            {entry?<button onClick={()=>mark('undo')}>Undo</button>:(!offset&&present>=left)&&<>
              <button onClick={()=>mark('done')}>Done</button><button onClick={()=>mark('skip')}>Skip</button></>}
            <button onClick={()=>edit(b)}>Edit</button>
            {remove===b.id?<><button onClick={()=>{
              if(save(p=>({...p,blocks:p.blocks.filter(x=>x.id!==b.id),history:p.history.filter(x=>x.id!==b.id)}),'Activity and check-ins deleted.')){ask('');if(draft?.id===b.id)setDraft(null)}
            }}>Delete all repeats &amp; check-ins</button><button onClick={()=>ask('')}>Keep</button></>:<button onClick={()=>ask(b.id)}>Delete</button>}
          </div>
        </div>
      })}
      {prompt&&<p>“{prompt.b.title}” is longer than 90 minutes. Consider splitting it into two blocks with a break.</p>}
    </section>
    <section className={ui.card}>
      <h2>Your last 7 days</h2>
      <div className={ui.stats}>
        <div><b>{done.length}</b>Completed</div><div><b>{skipped.length}</b>Skipped</div>
        <div><b>{pretty(hours)}</b>Study marked done</div>
      </div>
      <p>{!history.length?'Tap Done or Skip after an activity starts. Unmarked activities are not counted as missed.':skipped.length>done.length?'More skips than completions. Try shortening one block or moving it to a better time.':'Review what worked before planning your next week.'}</p>
      {byActivity&&<div className={ui.empty}>
        <strong>{byActivity.b.title} · {byActivity.skips} skips, {byActivity.completed} completed</strong>
        <p>Try a {duration(byActivity.b)>20?'shorter 20-minute session':'different time'}. Review the change before saving it for all repeats.</p>
        <button onClick={()=>edit({...byActivity.b,end:duration(byActivity.b)>20?(byActivity.b.start+20)%1440:byActivity.b.end})}>
          {duration(byActivity.b)>20?'Preview 20 minutes':'Adjust time'}
        </button>
      </div>}
      <small>Based on your check-ins and scheduled durations, not screen time. Overnight blocks count on their start date. History is trimmed to 28 days on save.</small>
      <div className={ui.row}>
        <button onClick={()=>downloadTextFile('Lyceum-plan.json',JSON.stringify(plan,null,2),'application/json')}>Export my plan</button>
        {remove==='*'?<><button onClick={()=>{try{localStorage.removeItem(PLAN);localStorage.removeItem(PING);window.dispatchEvent(new Event(PLAN));setDraft(null);ask('');say('Timetable cleared.');fail('')}catch{fail('Storage unavailable.')}}}>Confirm erase</button><button onClick={()=>ask('')}>Keep</button></>:<button onClick={()=>ask('*')}>Erase timetable</button>}
      </div>
    </section>
  </div>;
}
