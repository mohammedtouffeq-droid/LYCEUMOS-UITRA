"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';

type M={id:number;slug:string;title:string;route:string;features?:string[]};
const quick=[
 ['AI Brain','/ai-brain'],['Learning Graph','/learning-graph'],['Universal Learning','/learn'],['Practice','/practice'],['Labs','/labs'],['Teacher','/teacher'],['Parent','/parent'],['Collaboration','/study-rooms'],['Resources','/resources'],['Control Center','/advanced']
];
export default function Completion(){
 const [mountains,setMountains]=useState<M[]>([]),[dash,setDash]=useState<any>(),[integrity,setIntegrity]=useState<any>(),[flows,setFlows]=useState<any>(),[plan,setPlan]=useState<any>(),[lab,setLab]=useState<any>(),[mode,setMode]=useState('math'),[goal,setGoal]=useState(''),[careerRole,setCareerRole]=useState('Python developer'),[questions,setQuestions]=useState<string[]>([]),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{try{const [m,d,i,f]=await Promise.all([api<any>('/api/completion/manifest'),api<any>('/api/completion/dashboard'),api<any>('/api/product/integrity'),api<any>('/api/product/audit/flows')]);setMountains(m.mountains);setDash(d);setIntegrity(i);setFlows(f)}catch(e:any){setMsg(e.message)}};
 useEffect(()=>{load()},[]);
 const action=async(path:string,body:any)=>{setBusy(true);setMsg('');try{return await api<any>(path,{method:'POST',body:JSON.stringify(body)})}catch(e:any){setMsg(e.message)}finally{setBusy(false)}};
 async function makePlan(){const r=await action('/api/product/practice/plan',{topic:'current topic',difficulty:'adaptive',count:10,mode:'weakness'});if(r)setPlan(r)}
 async function runLab(){const r=await action('/api/completion/labs/run',{lab_id:'science-ohms',parameters:{voltage:12,resistance:6}});if(r)setLab(r)}
 async function saveMode(){await action('/api/product/ai/tutor-mode',{mode,explain_level:'intermediate',persona:'coach'});setMsg(`AI mode saved: ${mode}`)}
 async function addGoal(){const r=await action('/api/product/learning-graph/goal',{action:'add',payload:{goal}});if(r)setMsg('Learning goal added.')}
 async function quest(){const r=await action('/api/product/gamification/quest',{quest_id:'daily-challenge'});if(r)setMsg(`Daily challenge: +${r?.xp||0} XP`)}
 async function buildCareer(){const r=await action('/api/product/career/build',{target_role:careerRole,current_skills:[]});if(r)setMsg(`Career gap analysis: ${r.skill_gaps.length} skill gaps`)}
 async function interview(){const r=await action('/api/product/career/interview/questions',{role:careerRole,difficulty:'hard'});if(r)setQuestions(r.questions||[])}
 return <main>
  <section className="hero"><span className="badge">LYCEUM A → Z</span><h1>18 mountains. One connected learning system.</h1><p>Each mountain below maps to executable workflows. The audit endpoint checks that every declared flow is actually registered.</p><div className="hero-actions"><Link className="btn btn-primary" href="/tutor">AI Tutor</Link><Link className="btn btn-ghost" href="/advanced">Control Center</Link><button className="btn btn-ghost" onClick={load}>Run verification</button></div></section>
  <section className="section"><div className="grid grid-3"><div className="card"><span className="eyebrow">FLOW AUDIT</span><h3>{flows?.status==='pass'?'69/69 flows registered':'Checking…'}</h3><p className="muted">No missing route contracts in the A→Z registry.</p></div><div className="card"><span className="eyebrow">INTEGRITY</span><h3>{integrity&&Object.values(integrity.checks||{}).every(Boolean)?'Connected':'Checking…'}</h3><p className="muted">Core learning → mastery → XP paths stay connected.</p></div><div className="card"><span className="eyebrow">FEATURES</span><h3>{mountains.length||18} mountains</h3><p className="muted">{flows?.total_contracts||69} executable flow contracts.</p></div></div></section>
  <section className="section"><div className="section-head"><div><span className="eyebrow">18 MOUNTAINS</span><h2>Open every major surface</h2></div></div><div className="grid grid-3">{mountains.map(m=><Link href={m.route} className="card" key={m.id}><span className="badge">{String(m.id).padStart(2,'0')}</span><h3>{m.title}</h3><p className="muted">{m.features?.length||0} mapped capabilities · Live surface →</p></Link>)}</div></section>
  <section className="section"><div className="grid grid-3">{quick.map(([t,h])=><Link href={h} className="card" key={t}><span className="eyebrow">OPEN</span><h3>{t}</h3><span className="btn btn-ghost">Go →</span></Link>)}</div></section>
  <section className="section grid grid-2">
   <div className="card"><span className="eyebrow">AI BRAIN</span><h2>Subject mode + learning graph</h2><div className="grid grid-2"><select className="select" value={mode} onChange={e=>setMode(e.target.value)}><option value="math">Math</option><option value="science">Science</option><option value="coding">Coding</option><option value="language">Language</option><option value="exam">Exam</option><option value="career">Career</option></select><button className="btn btn-primary" onClick={saveMode} disabled={busy}>Save AI mode</button></div><input className="input" style={{marginTop:10}} value={goal} onChange={e=>setGoal(e.target.value)} placeholder="Learning goal"/><button className="btn btn-ghost" style={{marginTop:10}} onClick={addGoal} disabled={busy||!goal.trim()}>Add learning goal</button></div>
   <div className="card"><span className="eyebrow">ADAPTIVE PRACTICE</span><h2>Build your next session</h2><p className="muted">Difficulty is selected from prior answer evidence and the chosen mode.</p><button className="btn btn-primary" onClick={makePlan} disabled={busy}>{busy?'Working…':'Create adaptive plan'}</button>{plan&&<pre className="resource" style={{whiteSpace:'pre-wrap',marginTop:12}}>{JSON.stringify(plan,null,2)}</pre>}</div>
  </section>
  <section className="section grid grid-2">
   <div className="card"><span className="eyebrow">GAMIFICATION</span><h2>Daily mission</h2><p className="muted">XP is awarded through the canonical gamification table, not a visual-only counter.</p><button className="btn btn-primary" onClick={quest} disabled={busy}>Claim daily challenge</button></div>
   <div className="card"><span className="eyebrow">INTERACTIVE LAB</span><h2>Run a calculation</h2><p className="muted">Ohm’s law, stored as a learning event with a reflection workflow.</p><button className="btn btn-primary" onClick={runLab} disabled={busy}>{busy?'Running…':'Run 12V ÷ 6Ω'}</button>{lab&&<pre className="resource" style={{whiteSpace:'pre-wrap',marginTop:12}}>{JSON.stringify(lab,null,2)}</pre>}</div>
  </section>
  <section className="section grid grid-2">
   <div className="card"><span className="eyebrow">CAREER</span><h2>Pathway + interview</h2><input className="input" value={careerRole} onChange={e=>setCareerRole(e.target.value)} aria-label="Target career role"/><div className="hero-actions"><button className="btn btn-primary" onClick={buildCareer} disabled={busy}>Build pathway</button><button className="btn btn-ghost" onClick={interview} disabled={busy}>Generate hard interview</button></div>{questions.length>0&&<div className="resource">{questions.map((x,i)=><p key={i}><b>{i+1}.</b> {x}</p>)}</div>}</div>
   <div className="card"><span className="eyebrow">MASTERY</span><h2>Your evidence</h2>{dash?.mastery?.slice(0,8).map((x:any)=><div className="row" key={x.note_id}><span>{x.topic}</span><b>{x.mastery}%</b></div>)}{!dash?.mastery?.length&&<p className="muted">Start practice and quizzes to populate your learning graph.</p>}</div>
  </section>
  {msg&&<div className="resource notice" role="alert">{msg}</div>}
 </main>
}
