'use client';

import {useChecks} from '../../features/review/Checks';
import {useSession} from '../../features/accounts/Session';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { RESOURCE_REGISTRY } from '../../lib/resourceRegistry';
import { loadSavedLectureIds, toggleSavedLectureId } from '../../lib/lectureExperience';
import { buildContextHref } from '../../lib/studentProfile';
import { stories, type Story } from './lessons';
import Diagram from './Diagram';
import css from './stories.module.css';

const KEY = 'lyceum_story_checks_v1';
const palette = ['#7064ff','#0c829a','#9b4ea7','#2b8576','#5962c8','#b14a70','#097891','#7958b4'];
const videos = RESOURCE_REGISTRY.filter(v => v.youtubeId && v.verificationStatus === 'metadata_verified' && v.embedAvailability === 'permitted_iframe');
const letters = ['A','B','C'];

function Challenge({story, teacher, onResult}: {story: Story; teacher: boolean; onResult: (correct:boolean,round:number)=>void}) {
  const {ready}=useChecks();
  const [round, setRound] = useState(0);
  const [choice, pick] = useState<number | null>(null);
  const [votes, setVotes] = useState(['','','']);
  const [first, setFirst] = useState<string>('');
  const [question, options, answer, working] = story.checks[round];
  const total = votes.reduce((sum,v)=>sum+Number(v),0);
  const score = Number(votes[answer]);
  const revealed = choice !== null;
  const summary = total ? score + ' of ' + total + ' correct (' + Math.round(100*score/total) + '%)' : '';
  return <section className={css.check} aria-label="Quick check">
    <span className={css.tag}>{teacher ? 'Class poll' : 'Quick check'} · {round+1} / 2</span>
    <h2>{question}</h2>
    {teacher && <p>Ask for a show of hands. Enter counts here, or reveal without a tally. Counts disappear when you leave this activity.</p>}
    {options.map((opt,i)=>{
      const result = revealed && i === answer ? 'yes' : !teacher && choice === i ? 'no' : '';
      const label = <><b>{letters[i]}</b><span>{opt}</span>{result && <small>{result==='yes'?'Correct':'Your pick'}</small>}</>;
      return teacher ? <label className={css.row} data-result={result} key={i}>{label}
        <input type="text" inputMode="numeric" aria-label={'Votes for '+letters[i]} value={votes[i]} placeholder="0" disabled={revealed}
          onChange={e=>{const val=e.target.value; if (/^\d{0,4}$/.test(val)) setVotes(votes.map((v,k)=>k===i?val:v))}}/></label>
        : <button key={i} type="button" className={css.row} data-result={result} disabled={revealed||!ready} onClick={()=>{pick(i);onResult(i===answer,round)}}>{label}</button>;
    })}
    {teacher && !revealed && <button className={css.accent} onClick={()=>pick(answer)}>Reveal answer{total>0?' · '+total+' votes':''}</button>}
    {revealed && <div role="status" className={css.feedback}>
      <strong>{teacher ? (summary || 'Answer '+letters[answer]) : choice===answer?'Correct!':'Try this approach'}</strong>
      <p>{working}</p>
      {teacher && total>0 && <p>{score*5<total*4?'Model the steps once more, then ask for a new vote.':'Ask a student to explain the reasoning.'}</p>}
    </div>}
    {first && <small>First poll · {first}</small>}
    {revealed && <button className={css.accent} onClick={()=>{
      setFirst(round ? '' : teacher ? summary : ''); setVotes(['','','']); pick(null); setRound(1-round);
    }}>{round?'Start again':'Try another question'}</button>}
    {!teacher && <Link className={css.tutor} href={buildContextHref('/tutor',{subject:story.subject,chapter:videos.find(v=>v.id===story.videos[0])?.chapter || story.title,lessonTitle:story.title})}>Ask Tutor about this topic →</Link>}
  </section>
}

function Card({story, index, teacher, roman, onResult}: {story:Story;index:number;teacher:boolean;roman:boolean;onResult:(correct:boolean,round:number)=>void}) {
  const list = story.videos.map(id=>videos.find(v=>v.id===id)).filter(v=>v!==undefined);
  const [playing,setPlaying] = useState(false);
  const [selected,select] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [notice,setNotice] = useState('');
  const video = list[selected];
  useEffect(()=>setSaved(loadSavedLectureIds()),[]);
  async function copy(){
    const url = location.origin+'/stories?lesson='+story.slug;
    try {await navigator.clipboard.writeText(url);setNotice('Lesson link copied. Your results stay private.')}
    catch {setNotice(url)}
  }
  return <div className={css.grid} key={story.slug}>
    <article className={css.poster} style={{background:'radial-gradient(ellipse at 90% 12%, '+palette[index]+'91, transparent 66%), #10152e'}}>
      <div className={css.top}><span className={css.tag}>{story.subject}</span><button onClick={copy}>Copy lesson link</button></div>
      {notice && <div role="status" className={css.notice}>{notice}</div>}
      <h2>{story.title}</h2>
      {playing && video ? <div className={css.player}>
        <iframe title={video.title} src={'https://www.youtube-nocookie.com/embed/'+video.youtubeId+'?rel=0'} allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
        <a href={video.officialUrl} target="_blank" rel="noreferrer">Video unavailable? Open on YouTube ↗</a>
      </div> : <div className={css.art}><Diagram slug={story.slug}/></div>}
      <strong className={css.rule}>{story.rule}</strong>
      <p lang={roman?'hi-Latn':'en'}>{roman?story.hindi:story.cue}</p>
      {video && <div className={css.media}>
        <span>Related lecture · {video.educator}</span>
        <strong>{video.title}</strong>
        <div className={css.controls}>
          <button className={css.watch} onClick={()=>setPlaying(!playing)}>{playing?'Show diagram':'▶ Watch lecture'}</button>
          {list.length>1 && <select aria-label="Related lecture" value={selected} onChange={e=>{select(Number(e.target.value));setPlaying(false)}}>
            {list.map((v,i)=><option key={v.id} value={i}>{v.language}{list.some(other=>other!==v&&other.language===v.language)?' · '+v.topic:''}</option>)}
          </select>}
          <button aria-pressed={saved.includes(video.id)} onClick={()=>{
            toggleSavedLectureId(video.id);const next=loadSavedLectureIds();setSaved(next);
            setNotice(next.includes(video.id)===saved.includes(video.id)?'Device storage unavailable.':next.includes(video.id)?'Saved in Learn on this device.':'Removed from saved lectures.');
          }}>{saved.includes(video.id)?'Saved':'Save'}</button>
        </div>
      </div>}
    </article>
    <Challenge key={String(teacher)} story={story} teacher={teacher} onResult={onResult}/>
  </div>
}

export default function Stories() {
  const [index,setIndex]=useState(0);
  const [teacher,setTeacher]=useState(false);
  const [roman,setRoman]=useState(false);
  const {user}=useSession();
  const {events,ready,record,status}=useChecks();
  const [guestResults,setResults]=useState<Record<string,boolean>>({});
  const [persistent,setPersistent]=useState(true);
  const touch=useRef<{x:number;y:number}|null>(null);
  const top=useRef<HTMLDivElement>(null);
  const story=stories[index];
  useEffect(()=>{
    const slug=new URLSearchParams(location.search).get('lesson');
    const i=stories.findIndex(s=>s.slug===slug);
    if(i>=0)setIndex(i);
    if(new URLSearchParams(location.search).get('mode')==='teacher')setTeacher(true);
    try {
      const stored=JSON.parse(localStorage.getItem(KEY)||'{}');
      setResults(Object.fromEntries(stories.filter(s=>typeof stored?.[s.slug]==='boolean').map(s=>[s.slug,stored[s.slug]])));
    } catch {setPersistent(false)}
  },[]);
  function go(i:number) {
    if(i===index || i<0 || i>=stories.length)return;
    setIndex(i);
    window.history.replaceState(null,'','/stories?lesson='+stories[i].slug+(teacher?'&mode=teacher':''));
    top.current?.scrollIntoView({block:'start'});
  }
  const results=!ready?{}:user?Object.fromEntries(events.filter(e=>e.kind==='story').map(e=>[e.topic,e.correct])):guestResults;
  const retry=stories.findIndex(s=>results[s.slug]===false);
  return <div className={css.page}>
    <header className={css.top}>
      <div><h1>{teacher ? "Classroom poll" : "One idea, two questions"}</h1><p>Swipe sideways or use the arrows.</p></div>
      <div className={css.controls}>
        <Link className={css.sheet} href="/stories/worksheet">Worksheet</Link>
        <button onClick={()=>setRoman(!roman)} aria-pressed={roman}>{roman?'English':'Roman Hindi'}</button>
        <button className={css.accent} aria-pressed={teacher} onClick={()=>{window.history.replaceState(null,'','/stories?lesson='+story.slug+(teacher?'':'&mode=teacher'));setTeacher(!teacher)}}>{teacher?'Student mode':'Teach this lesson'}</button>
      </div>
    </header>
    <div ref={top} className={css.reader} onTouchStart={e=>{
      const t=e.touches[0]; touch.current=e.touches.length===1&&!(e.target as Element).closest('select,input,button,a')?{x:t.clientX,y:t.clientY}:null;
    }} onTouchCancel={()=>{touch.current=null}} onTouchEnd={e=>{
      const t=e.changedTouches[0],start=touch.current;touch.current=null;
      if(!start||!t||e.touches.length)return;
      const dx=t.clientX-start.x;
      if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(t.clientY-start.y)*1.6)go(index+(dx<0?1:-1));
    }}>
      <nav className={css.top} aria-label="Story navigation">
        <button aria-label="Previous story" disabled={!index} onClick={()=>go(index-1)}>←</button>
        <div className={css.rail}>{stories.map((s,i)=><button key={s.slug} title={s.title} aria-label={s.title} aria-current={index===i?'step':undefined} onClick={()=>go(i)} />)}</div>
        <span aria-live="polite">{index+1} / {stories.length}</span>
        <button aria-label="Next story" disabled={index===stories.length-1} onClick={()=>go(index+1)}>→</button>
      </nav>
      <Card key={[story.slug,user?.username].join(':')} story={story} index={index} roman={roman} teacher={teacher} onResult={(correct,round)=>{
        record({kind:'story',correct,topic:story.slug,variant:round,assisted:true});
        if(user||!ready)return;
        const next={...guestResults,[story.slug]:correct}; setResults(next);
        try{localStorage.setItem(KEY,JSON.stringify(next));setPersistent(true)}catch{setPersistent(false)}
      }}/>
    </div>
    <footer className={css.top}>
      {teacher ? <span>Teacher mode · Show of hands only. No remote submissions.</span> :
        <span>Latest checks · {Object.values(results).filter(Boolean).length} correct / {Object.keys(results).length} attempted · {user||!ready?status:persistent?'This device':'This visit only'}</span>}
      {!teacher&&<Link href={'/review?topic='+story.slug}>Practise a fresh example</Link>}
      {!teacher && retry!==-1 && <button onClick={()=>go(retry)} disabled={retry===index}>{retry===index?'Review this story':'Review a mistake'}</button>}
      <button className={css.accent} onClick={()=>go((index+1)%stories.length)}>{index===stories.length-1?'Back to first story':'Next story →'}</button>
    </footer>
  </div>
}
