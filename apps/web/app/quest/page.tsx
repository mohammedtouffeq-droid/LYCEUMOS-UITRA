'use client';
import Link from 'next/link';
import {useState,useEffect} from 'react';
import {exercise,levels,skills,readRecall,remember,type Recall} from './engine';
import {QUEST} from '../../lib/planner';
import ui from '../settings/timetable/plan.module.css';
import s from './quest.module.css';

type Book={wins:number[];review:number[];nextRun:number;recall:Recall};
const empty:Book={wins:[],review:[],nextRun:0,recall:{}};
function loadBook():Book{
  const stored=JSON.parse(localStorage.getItem(QUEST)||'null');
  const ids=(a:unknown)=>Array.isArray(a)?Array.from(new Set<number>(a.filter(v=>Number.isInteger(v)&&v>=0&&v<levels))):[];
  return {wins:ids(stored?.wins),review:ids(stored?.review),recall:readRecall(stored?.recall),nextRun:Number.isSafeInteger(stored?.nextRun)&&stored.nextRun>=0?stored.nextRun%97:0};
}
export default function Quest(){
  const [book,setBook]=useState<Book>(empty);
  const [now,tick]=useState(0);
  const [level,setLevel]=useState(0);
  const [run,setRun]=useState(0);
  const [input,enter]=useState('');
  const [hint,reveal]=useState(false);
  const [result,setResult]=useState('');
  const [step,change]=useState(-1);
  const [memory,setMemory]=useState(true);
  const [tag,label]=useState('');
  const [copied,copy]=useState('');
  useEffect(()=>{
    tick(Date.now());
    const timer=setInterval(()=>tick(Date.now()),30000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    try{
      const b=loadBook();setBook(b);setRun(b.nextRun);
      setLevel(b.review[0]??Array.from({length:levels},(_,i)=>i).find(i=>!b.wins.includes(i))??0);
    }catch{setMemory(false)}
  },[]);
  const q=exercise(level,run),skill=skills[q.skill],probe=q.trace[step];
  function start(next:number){
    setLevel(next);setRun(n=>{
      const pair=book.recall[next],variant=(n+1)%97;
      return pair&&pair.variant===variant?(variant+1)%97:variant;
    });enter('');reveal(false);setResult('');change(-1);label('');copy('');
  }
  function help(){
    reveal(true);
    try{
      const old=loadBook();
      const b={...old,nextRun:(run+1)%97,review:[...new Set([...old.review,level])]};
      localStorage.setItem(QUEST,JSON.stringify(b));
      setBook(b);
    }catch{setMemory(false)}
  }
  function grade(){
    if(result||!/^\d+$/.test(input.trim()))return;
    const correct=Number(input)===Number(q.answer),earned=correct&&!hint;
    let old=book;
    try{old=loadBook()}catch{setMemory(false)}
    const wins=earned?[...new Set([...old.wins,level])]:old.wins;
    const review=earned?old.review.filter(i=>i!==level):[...new Set([...old.review,level])];
    const recall={...old.recall};
    if(!hint)recall[level]=remember(recall[level],correct,run,Date.now());
    const b={wins,review,recall,nextRun:(run+1)%97};
    setBook(b);
    try{localStorage.setItem(QUEST,JSON.stringify(b))}catch{setMemory(false)}
    setResult(!correct?'Let’s rewind':hint?'Correct with help':old.wins.includes(level)?'Correct again':'Independent solve · +10 XP');
    if(q.trace.length)change(0);
  }
  const pairs=Object.entries(book.recall);
  const upcoming=pairs.filter(([,p])=>p.later===undefined).sort((a,b)=>a[1].due-b[1].due);
  const solved=result.startsWith('Independent')||result==='Correct again';
  const next=Array.from({length:levels},(_,i)=>(level+1+i)%levels).find(l=>!book.wins.includes(l));
  const text='Please help me with '+skill.name+'. '+q.code+'. Array ['+q.values.join(', ')+']. '+q.question+' I got stuck on '+(tag||skill.trap)+'.';
  return <div className={ui.page}>
    <div className={ui.top}>
      <div><Link href="/codex">Coding lab</Link><h1>Binary search quest</h1>
      <p>Four skills · 12 challenges · Sorted arrays with zero-based indexing</p></div>
      <Link href="/settings/timetable?task=Coding%20quest" className={s.schedule}>Schedule practice →</Link>
    </div>
    <section className={s.hero} aria-label="Quest progress">
      <div className={ui.top}><strong>{book.wins.length*10} / 120 XP</strong><span>{book.wins.length} of 12 solved independently</span></div>
      <div className={s.track}>{skills.map((a,i)=><div key={a.name}>
        <b>{a.name}</b>
        <div>{[0,1,2].map(n=>{
          const id=3*i+n;
          return <button key={n} aria-label={'Challenge '+(id+1)} aria-pressed={id===level} data-win={book.wins.includes(id)}
            onClick={()=>start(id)}>{book.wins.includes(id)?'✓ ':''}{id+1}</button>
        })}</div>
      </div>)}</div>
      <small>Earn 10 XP once per independent solve. Hints unlock practice, with a fresh retry for XP. {memory?'Progress stays on this device.':'Device storage unavailable.'}</small>
    </section>
    {upcoming.some(([,p])=>p.due<=now)&&<a href="#recall" className={s.schedule}>Your 48-hour check is ready ↓</a>}
    <section id="challenge" className={ui.card}>
      <div className={ui.top}><h2>{level+1}. {skill.name}</h2><small>{skill.goal}</small></div>
      <code>{q.code}</code>
      <div className={s.array} style={{gridTemplateColumns:'repeat('+q.values.length+', minmax(0,1fr))'}} aria-label="Array positions and values">
        {q.values.map((v,i)=><div key={i} data-active={i>=(probe?.lo??q.lo)&&i<=(probe?.hi??q.hi)} data-mid={i===probe?.mid}>
          <small>{i}</small><b>{v}</b>
        </div>)}
      </div>
      <small>Top row = index · Bottom row = value</small>
      <form className={ui.row} onSubmit={e=>{e.preventDefault();grade()}}>
        <label className={s.answer}>{q.question}
          <input aria-label="Your answer" inputMode="numeric" required pattern="[0-9]+" maxLength={5} disabled={!!result} placeholder="Enter a number" value={input} onChange={e=>enter(e.target.value)}/>
        </label>
        {!result&&<><button className={ui.primary}>Check answer</button><button type="button" onClick={help}>Show hint</button></>}
      </form>
      {(hint||result)&&<div className={s.why}><strong>{skill.trap}</strong><p>{skill.hint}</p><p lang="hi-Latn">{skill.hi}</p></div>}
      {result&&<>
        <div role="status"><h3>{result}</h3><p>{q.why}</p></div>
        {probe&&<div className={ui.row}>
          <button disabled={!step} onClick={()=>change(step-1)}>Back</button>
          <span>Probe {step+1}/{q.trace.length} · {probe.text}</span>
          <button disabled={step===q.trace.length-1} onClick={()=>change(step+1)}>Next probe</button>
        </div>}
        {!solved&&<>
          <div className={ui.row}><span>What got in the way?</span>{[skill.trap,'Calculation','Rushed','Guess'].map(t=><button key={t} aria-pressed={t===tag} onClick={()=>{label(t);copy('')}}>{t}</button>)}</div>
          <details><summary>Ask in class</summary><p>{text}</p>
            <button onClick={async()=>{try{await navigator.clipboard.writeText(text);copy('Copied for you. Nothing sent.')}catch{copy('Select the question above and copy it.')}}}>Copy question</button> {copied}
          </details>
        </>}
        <div className={ui.row}>
          {solved&&next!==undefined&&<button className={ui.primary} onClick={()=>start(next)}>Next challenge →</button>}
          <button className={solved?'':ui.primary} onClick={()=>start(level)}>Fresh retry</button>
          {!solved&&q.skill>0&&<button onClick={()=>start((q.skill-1)*3)}>Review prerequisite</button>}
        </div>
      </>}
    </section>
    <section className={ui.card}>
      <h2 id="recall">48-hour check</h2>
      <p>Try a new array two days later. Compare your first answer without hints with your first fresh, unaided answer after 48 hours. This check gives no extra XP for a repeat win.</p>
      {!pairs.length&&<small>Submit without a hint to schedule your first check on this device.</small>}
      {upcoming.map(([id,p])=>p.due>now?
        <small key={id}>Challenge {Number(id)+1} · Ready {new Date(p.due).toLocaleString()}</small>:
        <button key={id} onClick={()=>{start(Number(id));document.getElementById('challenge')?.scrollIntoView({block:'center'})}}>Recheck challenge {Number(id)+1}</button>)}
      {pairs.filter(([,p])=>p.later!==undefined).map(([id,p])=>
        <strong key={id}>Challenge {Number(id)+1} · {p.first?'Correct':'Incorrect'} → {p.later?'Correct':'Incorrect'}</strong>)}
    </section>
    <section className={ui.card}>
      <h2>Revision queue · {book.review.length}</h2>
      {book.review.length===0?<p>Questions you missed or solved with a hint will appear here.</p>:
        <div className={ui.row}>{book.review.map(l=><button key={l} onClick={()=>start(l)}>Retry {l+1} · {skills[Math.floor(l/3)].trap}</button>)}</div>}
      <p>Teach it back. Why can you discard the middle item after an unsuccessful comparison? What would go wrong on an unsorted list?</p>
      <details><summary>Check your reasoning</summary><p>All values on the discarded side are at least as far in the wrong direction as the midpoint. An unsorted list breaks that guarantee. Advancing past mid also prevents an infinite loop.</p></details>
      <a href="https://cs50.harvard.edu/x/weeks/3/" target="_blank" rel="noreferrer">Further study · Harvard CS50, Algorithms ↗</a>
      <small>Original Lyceum exercises. XP measures these challenges only. Clear Guest Data on Home resets the queue and XP.</small>
    </section>
  </div>
}
