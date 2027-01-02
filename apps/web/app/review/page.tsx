'use client';

import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {stories} from '../stories/lessons';
import {exercise,grade,plan} from '../../features/review/model';
import {useChecks} from '../../features/review/Checks';
import {useSession} from '../../features/accounts/Session';
import css from '../../features/review/study.module.css';

function Question({entry,advance}:{entry:ReturnType<typeof plan>[number];advance:(slug?:string)=>void}){
  const {record}=useChecks();
  const [{story,variant,reason}]=useState(entry);
  const [hint,reveal]=useState(false);
  const [result,setResult]=useState<ReturnType<typeof grade>>(null);
  const [roman,translate]=useState(false);
  const [error,setError]=useState('');
  const question=exercise(story.slug,variant);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(result)return;
    const value=String(new FormData(e.currentTarget).get('answer')??'');
    const checked=grade(question,value);
    if(!checked)return setError(story.slug==='dna'?'Use four letters from A, T, G and C.':'Enter a number or a fraction such as 3/5, without units.');
    setError('');setResult(checked);
    record({kind:'review',topic:story.slug,variant,correct:checked.correct,assisted:hint});
  }
  return <article className={css.hero}>
    <div className={css.row}><span className={css.tag}>{story.subject} · {story.title}</span><small>Check {variant+1}</small></div>
    <p>{reason}</p>
    <h2>{question.prompt}</h2>
    <form onSubmit={submit}>
      <label>Your answer<input autoComplete="off" name="answer" maxLength={48} required readOnly={!!result}/></label>
      {error&&<p role="alert">{error}</p>}
      {!result&&<div className={css.actions}>
        <button className={css.primary}>Check answer</button>
        {!hint&&<button type="button" onClick={()=>reveal(true)}>Give me a hint</button>}
      </div>}
    </form>
    {hint&&!result&&<div className={css.note}><strong>{story.rule}</strong><p>{roman?story.hindi:story.cue}</p>
        <button type="button" onClick={()=>translate(!roman)}>{roman?'English hint':'Roman Hindi hint'}</button><small>This attempt will count as guided practice.</small></div>}
    {result&&<>
      <div role="status" className={css.note} data-success={result.correct}>
        <strong>{result.correct?hint?'Correct with a hint':'Correct without a hint':'Try a different approach'}</strong>
        {!result.correct&&<p>{result.reason||story.cue}</p>}
        <p>{question.work}</p>
        {!result.correct&&<details><summary>Explain in Roman Hindi</summary><p>{story.hindi}</p></details>}
      </div>
      <div className={css.actions}>
        <button className={css.primary} onClick={()=>advance(!result.correct||hint?story.slug:undefined)}>
          {!result.correct||hint?'Try a fresh example':'Next recommendation'}</button>
        <Link href={'/stories?lesson='+story.slug}>See the lesson</Link>
      </div>
    </>}
  </article>;
}

export default function Review(){
  const {user}=useSession();
  return <ReviewWorkspace key={user?.username||''}/>;
}
function ReviewWorkspace(){
  const {events,ready,canSync,enabled,toggle,status,refresh,removeCopies}=useChecks();
  const [removal,inform]=useState('');
  const {user}=useSession();
  const [selected,select]=useState('');
  const [round,setRound]=useState(0);
  const [,refreshClock]=useState(0);
  useEffect(()=>{
    const update=()=>refreshClock(n=>n+1);
    const timer=setInterval(update,60000);
    document.addEventListener('visibilitychange',update);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)};
  },[]);
  const rows=plan(events);
  const due=rows.filter(r=>r.memory.state==='due');
  const measured=rows.filter(r=>r.memory.followUp);
  const retained=measured.filter(r=>r.memory.state==='retained');
  const pending=rows.filter(r=>r.memory.state==='waiting').sort((a,b)=>a.memory.dueAt-b.memory.dueAt);
  const [filter,chooseFilter]=useState('all');
  const filtered=rows.filter(r=>filter==='all'||filter==='due'&&r.priority===1||filter==='retry'&&r.priority===0);
  const current=rows.find(e=>e.story.slug===selected)||rows[0];
  const [pinned,pin]=useState('');
  useEffect(()=>{
    const slug=new URLSearchParams(location.search).get('topic');
    if(stories.some(s=>s.slug===slug))select(slug!);
  },[]);
  const waiting=enabled&&status==='Checking cloud…'&&!events.length;
  const active=rows.find(e=>e.story.slug===(selected||pinned))||current;
  useEffect(()=>{if(ready&&!waiting&&!pinned)pin(current.story.slug)},[ready,waiting,pinned,current.story.slug]);
  function advance(slug?:string){
    const next=slug||rows[0].story.slug;
    select(next);pin(next);setRound(n=>n+1);
    history.replaceState(null,'','/review?topic='+next);
  }
  const independent=events.filter(a=>a.correct&&!a.assisted&&a.kind==='review').length;
  return <div className={css.stage}>
    <header className={css.row}>
      <div><span className={css.tag}>Learning plan</span><h1>My review</h1></div>
      <Link href="/connections">Study together →</Link>
    </header>
    <div className={css.grid}>
      <div className={css.stack}>
        {ready&&!waiting?<Question key={[user?.username,active.story.slug,round].join(':')} entry={active} advance={advance}/>:<p>{status}</p>}
        <section className={css.panel} aria-label="48-hour recall">
          <div className={css.row}><h2>48-hour recall</h2><small>{due.length} ready</small></div>
          <p>Can you solve a different question two days later? Your first correct answer without a hint starts the clock for that topic.</p>
          {ready&&<><div className={css.track} aria-label="Recall by topic">
            {rows.map(r=><span key={r.story.slug} data-state={r.memory.state} title={r.story.title+' · '+r.memory.state}/>)}
          </div>
          <small>{measured.length?retained.length+' of '+measured.length+' delayed checks correct':'No delayed checks yet'} · {pending.length} waiting</small>
          {due.map(r=><button key={r.story.slug} onClick={()=>advance(r.story.slug)}>Recall · {r.story.title}</button>)}
          {pending.length>0&&<p>Next up · {pending[0].story.title} · {new Date(pending[0].memory.dueAt).toLocaleString()}</p>}
          {!!measured.length&&<details><summary>First delayed answers</summary>{measured.map(r=><p key={r.story.slug}>{r.story.title} · {r.memory.followUp?.correct?'Correct':'Missed'} · {new Date(r.memory.followUp!.at).toLocaleDateString()}</p>)}</details>}</>}
          <small>Only independent My review answers count. The first different question answered without a hint after 48 hours sets the result. Timing follows your device clock.</small>
        </section>
        <section className={css.panel}>
          <div className={css.row}><h2>Check history</h2><small role="status">{status}</small></div>
          <p>{events.length} {events.length===1?'attempt':'attempts'} · {independent} review {independent===1?'answer':'answers'} correct without hints</p>
          {events.length>0&&<Link href={'/stories?lesson='+events[events.length-1].topic}>Reopen last lesson →</Link>}
          {events.length>0&&<details><summary>Recent attempts</summary>
            {events.slice(-8).reverse().map(e=><p key={e.id}>{stories.find(s=>s.slug===e.topic)?.title} · {e.kind} · {e.correct?'Correct':'Missed'}{e.assisted?' · guided':''} · {new Date(e.at).toLocaleDateString()}</p>)}
          </details>}
          {canSync?<><p>Sync Study Stories and review checks for @{user?.username} on this browser. This includes past checks for this account, topics, times, hint use and results. Typed answers stay private. Turning sync off keeps existing copies.</p>
            <div className={css.actions}><button onClick={()=>{inform('');if(!enabled)pin('');toggle()}}>{enabled?'Pause sync':'Enable check sync'}</button>
            {enabled&&<button onClick={refresh}>Sync now</button>}</div>
            {!enabled&&events.length>0&&<details><summary>Shared browser</summary>
              <p>Local check history stays on this device after sign out. Remove only checks already confirmed on the server.</p>
              <button onClick={async()=>inform(await removeCopies())}>Remove synced copies here</button>
            </details>}
            {removal&&<p role="status">{removal}</p>}</>:
            !user&&<p>Guest checks stay on this device. <Link href="/login?next=/review">Sign in</Link> for a separate history.</p>}
        </section>
      </div>
      <section className={css.panel}>
        <h2>What to practise</h2>
        <p>Missed or guided questions come first, then due reviews. Successful checks are spaced 1, 3, 7 and 14 days apart.</p>
        <div className={css.actions} aria-label="Practice filters">
          {['all','retry','due'].map(f=><button key={f} className={filter===f?css.primary:''} aria-pressed={filter===f} onClick={()=>chooseFilter(f)}>{f==='all'?'All topics':f==='retry'?'Needs practice':'Due now'}</button>)}
        </div>
        {!filtered.length&&<p>No topics in this view. Select All topics to keep practising.</p>}
        <div className={css.list}>{filtered.map(r=><button key={r.story.slug} className={css.topic} aria-pressed={r.story.slug===active.story.slug} onClick={()=>advance(r.story.slug)}>
          {r.story.title}<small>{['Retry','Due','New','Later'][r.priority]}</small>
        </button>)}</div>
        <Link href="/progress">All progress →</Link>
      </section>
    </div>
  </div>;
}
