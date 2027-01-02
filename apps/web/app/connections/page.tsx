'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useSession} from '../../features/accounts/Session';
import {study,prompts,type ConnectionList,type Message,type Room,type StudyAction,type StudyBody} from '../../features/review/protocol';
import {stories} from '../stories/lessons';
import css from '../../features/review/study.module.css';

export default function Connections(){
  const {user,checking,unavailable}=useSession();
  return <div className={css.stage}>
    <header className={css.row}><div><span className={css.tag}>Study together</span><h1>Study connections</h1></div>
      <Link href="/study-rooms">Separate Study Rooms account →</Link>
    </header>
    {checking?<p>Checking your account…</p>:user?.role==='student'?<Workspace key={user.username} actor={user.username}/>:
      <section className={css.panel}><h2>{unavailable?'Reconnect to confirm your account':'Use your Lyceum student account'}</h2>
        <p>Connect by username. Both learners must agree before they can exchange study prompts.</p>
        <Link href="/login?next=/connections">Sign in to Lyceum</Link></section>}
  </div>
}

function Workspace({actor}:{actor:string}){
  const [contactFilter,filter]=useState('');
  const [contacts,show]=useState<ConnectionList>();
  const [rooms,list]=useState<Room[]>();
  const [topic,select]=useState(stories[0].slug);
  const [peer,open]=useState('');
  const [discussion,setDiscussion]=useState(0);
  const [messages,display]=useState<Message[]>([]);
  const [busy,wait]=useState(false);
  const [notice,say]=useState('');
  const [safety,confirmSafety]=useState(0);
  const [choice,choose]=useState(0);
  const [groups,switchView]=useState(false);
  const generation=useRef(0);
  const threadKey=groups?'room:'+topic+':'+discussion:'peer:'+peer;
  const [loadedKey,markLoaded]=useState('');
  const lock=useRef(false);
  const lesson=stories.find(s=>s.slug===topic)!;
  const partner=groups?'':peer;
  const room=groups?discussion:0;

  async function load(){
    const id=++generation.current;
    try{
      if(groups){
        const rows=await study<Room[]>(actor,'rooms',{topic});
        if(id!==generation.current)return;
        list(rows);
        if(!rows.some(r=>r.id===room&&r.joined)){setDiscussion(0);display([]);return}
        const chat=await study<Message[]>(actor,'thread',{topic,id:room});
        if(id===generation.current){display(chat);markLoaded(threadKey)}
      }else{
        const people=await study<ConnectionList>(actor,'contacts');
        if(id!==generation.current)return;
        show(people);
        if(!people.connected.includes(partner)){open('');display([]);return}
        const chat=await study<Message[]>(actor,'direct',{target:partner});
        if(id===generation.current){display(chat);markLoaded(threadKey)}
      }
    }catch{
      if(id===generation.current){
        say('Unable to confirm access. Refresh to try again.');
        display([]);show(undefined);list(undefined);
      }
    }
  }
  useEffect(()=>{
    display([]);markLoaded('');confirmSafety(0);say('');show(undefined);list(undefined);
    void load();
    function refresh(){if(!lock.current&&document.visibilityState==='visible')void load()}
    window.addEventListener('focus',refresh);
    const timer=setInterval(refresh,45000);
    return ()=>{++generation.current;clearInterval(timer);window.removeEventListener('focus',refresh)};
  },[groups,partner,room,actor,groups?topic:'']);
  async function act(action:StudyAction,data:StudyBody,confirmation:string){
    if(lock.current)return;
    lock.current=true;wait(true);say('');
    ++generation.current;
    try{
      await study(actor,action,data);
      confirmSafety(0);say(confirmation);
      await load();
    }catch(e){
      say(e instanceof Error&&e.name==='Error'?e.message:'Could not confirm. Refresh before trying again.');
      display([]);
      await load();
    }finally{lock.current=false;wait(false)}
  }
  const visibleContacts=contacts?.connected.filter(n=>n.toLowerCase().includes(contactFilter.trim().toLowerCase().replace(/^@/,'')));
  const thread=groups?rooms?.some(r=>r.id===room&&r.joined):contacts?.connected.includes(partner);
  return <>
    <div className={css.row}>
      <div className={css.actions}>
        <button disabled={busy} className={!groups?css.primary:''} aria-pressed={!groups} onClick={()=>switchView(false)}>Classmates</button>
        <button disabled={busy} className={groups?css.primary:''} aria-pressed={groups} onClick={()=>switchView(true)}>Topic circles</button>
      </div>
      <button disabled={busy} onClick={()=>{say('');void load()}}>Refresh</button>
    </div>
    <div className={css.stack}>
      <p role="status">{busy?'Checking with Lyceum…':notice}</p>
      <div className={css.grid}>
        <div className={css.stack}>
          <section className={css.panel}>
            <h2>{groups?'Open topic circles':'Find a classmate'}</h2>
            {groups?<><p>These circles are open to other accounts. Joining records your membership. Other members may see your username through the room service. Only members can read or post. This view shows lesson prompts only. Never share personal details.</p>
              <label>Circle topic<select value={topic} disabled={busy} onChange={e=>{select(e.target.value);list(undefined);setDiscussion(0)}}>
                {stories.map(s=><option key={s.slug} value={s.slug}>{s.title}</option>)}</select></label>
              {rooms?.length===0&&<button disabled={busy} onClick={()=>act('create',{topic},'Circle created. You are a member.')}>Create open circle</button>}
              {rooms?.map(r=><div className={css.row} key={r.id}>
                <p>Circle {r.id} · {r.count} {r.count===1?'member':'members'}</p>
                <div className={css.actions}>
                  {r.joined&&<button disabled={busy} onClick={()=>setDiscussion(r.id)}>View discussion</button>}
                  <button disabled={busy} onClick={()=>act(r.joined?'leave':'join',{topic,id:r.id},r.joined?'You left the circle.':'Circle joined.')}>{r.joined?'Leave circle':'Join circle'}</button>
                </div>
              </div>)}</>:
              <><p>Use a username you already know. Accepting a request makes you mutual followers. Unfollow ends the connection for both people.</p>
                <form onSubmit={e=>{
                  e.preventDefault();
                  const target=String(new FormData(e.currentTarget).get('peer')).trim().replace(/^@/,'');
                  if(target===actor)return say('Choose a different username.');
                  void act('follow',{target},'Request recorded. Check pending requests below.');
                }}>
                  <label>Classmate username<input required autoComplete="off" name="peer" maxLength={51}/></label>
                  <button className={css.primary} disabled={!contacts||busy}>Request to follow</button>
                </form>
                {contacts?.incoming.map(req=><div key={req.id} className={css.note}><strong>@{req.from} wants to connect</strong>
                  <div className={css.actions}>
                    <button disabled={busy} onClick={()=>act('accept',{id:req.id},'Connected.')}>Accept</button>
                    <button disabled={busy} onClick={()=>act('report',{target:req.from},'Report recorded.')}>Report request</button>
                    <button disabled={busy} onClick={()=>act('decline',{id:req.id},'Declined.')}>Decline</button>
                    <button disabled={busy} onClick={()=>act('block',{target:req.from},'Blocked in Study connections.')}>Block</button>
                  </div></div>)}
                {contacts?.pending.map(name=><p key={name}>Pending · @{name}</p>)}
                {contacts&&<h2>Mutual followers · {contacts.connected.length}</h2>}
                {!!contacts?.connected.length&&<label>Find a connection<input value={contactFilter} maxLength={51} onChange={e=>filter(e.target.value)} autoComplete="off"/></label>}
                {!!contacts?.connected.length&&visibleContacts?.length===0&&<p>No matching connections.</p>}
                {visibleContacts?.map(name=><div className={css.row} key={name}>
                  <button className={partner===name?css.primary:''} disabled={busy} onClick={()=>open(name)}>Message @{name}</button>
                  <button disabled={busy} onClick={()=>act('unfollow',{target:name},'Connection removed.')}>Unfollow @{name}</button>
                </div>)}
                {contacts?.blocked.map(name=><p key={name}>Blocked here · @{name}</p>)}
              </>}
          </section>
        </div>
        <div className={css.stack}>
          {thread?<section className={css.panel} aria-label="Study messages">
            <h2>{groups?'Circle '+room:'@'+partner}</h2>
            <p>Only study prompts appear here. Your answers and scores stay private.</p>
            <div className={css.list} aria-live="polite">
              {loadedKey!==threadKey?<p>Loading discussion…</p>:!messages.length&&<p>No study prompts yet.</p>}
              {loadedKey===threadKey&&messages.slice(-20).map(m=><div key={m.id} className={css.reply} data-own={m.own}>
                <small>{m.own?'You':groups?'Member':'@'+partner} · {new Date(m.at).toLocaleString()}</small>
                <span>{prompts[m.prompt]}</span>
                <Link href={'/stories?lesson='+m.topic}>{stories.find(s=>s.slug===m.topic)?.title} →</Link>
                <Link href={'/review?topic='+m.topic}>Practise privately →</Link>
                {groups&&!m.own&&<div>
                  <button disabled={busy} aria-expanded={safety===m.id} onClick={()=>confirmSafety(safety===m.id?0:m.id)}>Message safety</button>
                  {safety===m.id&&<div className={css.stack}>
                    <p>Report sends the circle and message reference for review. Blocking hides this sender here and ends a mutual connection. Other services may still show your posts. There is no undo here.</p>
                    <div className={css.actions}>
                      <button disabled={busy} onClick={()=>act('reportMessage',{topic,id:room,messageId:m.id},'Message reported.')}>Report message</button>
                      <button className={css.danger} disabled={busy} onClick={()=>act('blockMember',{topic,id:room,messageId:m.id},'Sender blocked.')}>Block sender</button>
                    </div>
                  </div>}
                </div>}
              </div>)}
            </div>
            {!groups&&<label>Lesson<select disabled={busy} value={topic} onChange={e=>select(e.target.value)}>{stories.map(s=><option key={s.slug} value={s.slug}>{s.title}</option>)}</select></label>}
            <label>Study prompt<select disabled={busy} value={choice} onChange={e=>choose(Number(e.target.value))}>{prompts.map((p,i)=><option key={p} value={i}>{p}</option>)}</select></label>
            <p>{prompts[choice]}</p>
            <button className={css.primary} disabled={busy||loadedKey!==threadKey} onClick={()=>act(groups?'post':'send',{topic,prompt:choice,...(groups?{id:room}:{target:partner})},'Prompt sent.')}>Send prompt</button>
            {!groups&&<details><summary>Safety controls</summary>
              <p>Block hides this contact here and ends your connection. Reporting sends the username for review.</p>
              <div className={css.actions}><button disabled={busy} onClick={()=>act('report',{target:partner},'Report recorded.')}>Report</button>
              <button className={css.danger} disabled={busy} onClick={()=>act('block',{target:partner},'Blocked in Study connections.')}>Block @{partner}</button></div>
            </details>}
          </section>:<section className={css.hero}>
            <span className={css.tag}>Lesson to discuss</span><h2>{lesson.title}</h2>
            <p>{lesson.cue}</p><Link href={'/stories?lesson='+topic}>Open study story →</Link>
          </section>}
        </div>
      </div>
    </div>
  </>;
}
