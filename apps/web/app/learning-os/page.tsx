'use client';
import {useEffect,useState} from 'react';
import {api} from '../../lib/api';
import {VerticalLearningSlice} from '../../lib/learning/VerticalLearningSlice';
type AnyObj=Record<string,any>;
export default function LearningOSPage(){
 const [showLegacyModules,setShowLegacyModules]=useState(true);
 const [overview,setOverview]=useState<AnyObj|null>(null),[goal,setGoal]=useState('Score 95%+ in Class 10 Board Exam'),[role,setRole]=useState('software engineer'),[mode,setMode]=useState('explain'),[prompt,setPrompt]=useState('Teach me how Quadratic Equations work in real life with simple examples.'),[tutor,setTutor]=useState<AnyObj|null>(null),[assessment,setAssessment]=useState<AnyObj|null>(null),[answers,setAnswers]=useState<string[]>([]),[career,setCareer]=useState<AnyObj|null>(null),[busy,setBusy]=useState(''),[message,setMessage]=useState('');
 const load=async()=>{try{setOverview(await api<any>('/api/os/overview'))}catch(e:any){setMessage(e.message||'Sign in to use the Learning OS.')}};useEffect(()=>{load()},[]);
 const run=async(label:string,fn:()=>Promise<any>)=>{setBusy(label);setMessage('');try{return await fn()}catch(e:any){setMessage(e.message||'Action failed.')}finally{setBusy('')}};
 const buildGoal=()=>run('goal',async()=>{const r:any=await api<any>('/api/os/goal',{method:'POST',body:JSON.stringify({goal,target_role:role,current_skills:[],weekly_minutes:300,language:'en'})});setOverview((o:any)=>({...o,goal:r.goal,plan:r.plan}));setGoal('');setMessage('Learning path built successfully! Scroll down to see roadmap.');return r});
 const runTutor=()=>run('tutor',async()=>setTutor(await api<any>('/api/os/tutor',{method:'POST',body:JSON.stringify({mode,prompt,level:'intermediate',language:'en'})})));
 const generateAssessment=()=>run('assessment',async()=>{const r:any=await api<any>('/api/os/assessment/generate',{method:'POST',body:JSON.stringify({topic:role,count:6,skill_level:5})});setAssessment(r);setAnswers(Array(r?.questions?.length||0).fill(''));return r});
 const submitAssessment=()=>run('submit',async()=>{if(!assessment)return;const r:any=await api<any>('/api/os/assessment/submit',{method:'POST',body:JSON.stringify({assessment_id:assessment.id,answers,elapsed_seconds:120})});setMessage(`Assessment scored ${r.score}%. Next: ${r.next_step}.`);return r});
 const makeCareer=()=>run('career',async()=>setCareer(await api<any>('/api/os/career/plan',{method:'POST',body:JSON.stringify({target_role:role,current_skills:[]})})));
 const mission=()=>run('mission',async()=>{const r:any=await api<any>('/api/os/universe/mission',{method:'POST',body:JSON.stringify({mission_id:'focus-25'})});setMessage(`Mission complete: +${r.awarded_xp} XP.`);return r});
 return <main style={{maxWidth:1240,margin:'0 auto',padding:'20px 16px 60px'}}>
   {/* Hero Cockpit */}
   <div style={{
     background:'linear-gradient(135deg, rgba(30, 27, 75, 0.85) 0%, rgba(15, 23, 42, 0.98) 100%)',
     border:'1px solid rgba(99, 102, 241, 0.35)',
     borderRadius:'20px',
     padding:'28px',
     marginBottom:'24px',
     boxShadow:'0 12px 40px rgba(0, 0, 0, 0.4)'
   }}>
     <div style={{display:'inline-flex',alignItems:'center',gap:'8px',padding:'4px 14px',background:'rgba(99,102,241,0.2)',border:'1px solid rgba(99,102,241,0.4)',borderRadius:'999px',fontSize:'12px',fontWeight:700,color:'#a5b4fc',marginBottom:'12px'}}>
       <span>🚀</span> AUTONOMOUS LEARNING OS • V23 GLOBAL ENGINE
     </div>
     <h1 style={{fontSize:'32px',fontWeight:800,color:'#ffffff',margin:'0 0 10px 0'}}>
       Global Learning Operating System
     </h1>
     <p style={{fontSize:'15px',color:'#cbd5e1',margin:'0 0 20px 0',lineHeight:1.6,maxWidth:850}}>
       <strong>Yeh kya hai?</strong> Yeh ek complete study brain hai jo aapke liye personalized study path banata hai, learning gaps detect karta hai, Socratic AI se sawalon ke jawab deta hai, aur aapko foundation se lekar career tak guide karta hai!
     </p>

     {/* Quick 4 Feature Pills */}
     <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))',gap:'12px'}}>
       <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'12px',padding:'12px 14px'}}>
         <b style={{color:'#38bdf8',display:'block',fontSize:'13px'}}>🎯 1. Personalized Goal</b>
         <span style={{fontSize:'12px',color:'#94a3b8'}}>Daily minutes & target exam roadmap</span>
       </div>
       <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'12px',padding:'12px 14px'}}>
         <b style={{color:'#34d399',display:'block',fontSize:'13px'}}>🧠 2. Socratic AI Tutor</b>
         <span style={{fontSize:'12px',color:'#94a3b8'}}>10 teaching modes & instant clarity</span>
       </div>
       <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'12px',padding:'12px 14px'}}>
         <b style={{color:'#fbbf24',display:'block',fontSize:'13px'}}>📊 3. Gap Detection</b>
         <span style={{fontSize:'12px',color:'#94a3b8'}}>Prerequisite repair before moving ahead</span>
       </div>
       <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'12px',padding:'12px 14px'}}>
         <b style={{color:'#f472b6',display:'block',fontSize:'13px'}}>💼 4. Career OS</b>
         <span style={{fontSize:'12px',color:'#94a3b8'}}>Map skills to real jobs & portfolios</span>
       </div>
     </div>
   </div>

   <VerticalLearningSlice />

   <section style={{maxWidth:1200,margin:'30px auto',padding:'0 4px'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',paddingBottom:12,borderBottom:'1px solid rgba(255,255,255,0.1)'}}>
       <span style={{fontSize:'0.85rem',fontWeight:800,color:'#38bdf8',textTransform:'uppercase',letterSpacing:'0.05em'}}>
         ⚡ Interactive Learning Subsystems Cockpit
       </span>
       <button className="btn btn-ghost" style={{fontSize:'0.8rem'}} onClick={()=>setShowLegacyModules(!showLegacyModules)}>
         {showLegacyModules?'▲ Collapse Subsystems':'▼ Expand All Subsystems'}
       </button>
     </div>
   </section>
   {showLegacyModules&&(<>
   {message&&<div className="notice" style={{margin:'12px 16px'}}>{message}</div>}
 <section className="grid grid-2" style={{gap:16}}><article className="card"><div className="eyebrow">1 · GOAL ENGINE</div><h3>Build a personalized path</h3><input className="input" value={goal} onChange={e=>setGoal(e.target.value)} placeholder="e.g. Become a software engineer"/><select className="input" value={role} onChange={e=>setRole(e.target.value)} style={{marginTop:10}}><option>software engineer</option><option>cybersecurity engineer</option><option>data scientist</option><option>teacher</option></select><button className="btn btn-brand" style={{marginTop:10}} disabled={!!busy||!goal.trim()} onClick={buildGoal}>{busy==='goal'?'Building…':'Build my learning path'}</button>{overview?.plan&&<div className="list" style={{marginTop:14}}>{overview.plan.phases?.map((p:any)=><div className="row" key={p.phase}><span><b>Phase {p.phase}: {p.name}</b><small className="muted" style={{display:'block'}}>{(p.skills||[]).join(' · ')||'Goal-aligned mastery'}</small></span><span className="badge">{p.weeks}w</span></div>)}</div>}</article>
 <article className="card"><div className="eyebrow">2 · PERSONAL LEARNING TWIN</div><h3>Your learning profile</h3><div className="grid grid-2"><div><b>{overview?.learning_twin?.preferences?.preferred_explanation||'mixed'}</b><small className="muted" style={{display:'block'}}>explanation style</small></div><div><b>{overview?.learning_twin?.preferences?.confidence??50}%</b><small className="muted" style={{display:'block'}}>confidence</small></div><div><b>{overview?.learning_twin?.preferences?.study_minutes_per_day??30}</b><small className="muted" style={{display:'block'}}>minutes/day</small></div><div><b>{overview?.learning_twin?.interests?.length??0}</b><small className="muted" style={{display:'block'}}>interests</small></div></div><p className="muted" style={{marginTop:12}}>Goals, practice evidence, revision, preferences and gaps feed recommendations.</p></article></section>
 <section className="card" style={{marginTop:16}}><div className="eyebrow">3 · AI TEACHING SYSTEM</div><h3>One tutor, ten teaching modes</h3><div className="grid grid-2"><select className="input" value={mode} onChange={e=>setMode(e.target.value)}>{['explain','socratic','feynman','debate','examiner','interviewer','project_mentor','debugger','teacher','researcher'].map(x=><option key={x}>{x}</option>)}</select><input className="input" value={prompt} onChange={e=>setPrompt(e.target.value)}/></div><button className="btn btn-brand" style={{marginTop:10}} disabled={!!busy||!prompt.trim()} onClick={runTutor}>{busy==='tutor'?'Teaching…':'Run teaching mode'}</button>{tutor&&<div className="resource" style={{marginTop:12}}><b>{tutor.mode} · {tutor.provider}</b><p style={{whiteSpace:'pre-wrap'}}>{tutor.response}</p></div>}</section>
 <section className="grid grid-2" style={{gap:16,marginTop:16}}><article className="card"><div className="eyebrow">4 · ADAPTIVE ASSESSMENT</div><h3>Assessment that reacts to evidence</h3><button className="btn btn-brand" disabled={!!busy} onClick={generateAssessment}>{busy==='assessment'?'Generating…':'Generate assessment'}</button>{assessment&&<div className="list" style={{marginTop:12}}>{assessment.questions.map((q:any,i:number)=><div key={q.id}><b>{i+1}. {q.prompt}</b><textarea className="input" rows={2} value={answers[i]||''} onChange={e=>setAnswers(a=>a.map((v,ix)=>ix===i?e.target.value:v))} style={{marginTop:6}} placeholder="Show your reasoning…"/></div>)}<button className="btn btn-ghost" style={{marginTop:12}} disabled={!!busy} onClick={submitAssessment}>{busy==='submit'?'Submitting…':'Submit + update mastery'}</button></div>}</article><article className="card"><div className="eyebrow">5 · LEARNING UNIVERSE</div><h3>Mastery-first gamification</h3><p className="muted">Missions reward completed learning actions.</p><button className="btn btn-brand" disabled={!!busy} onClick={mission}>{busy==='mission'?'Saving…':'Complete focus mission'}</button><div style={{marginTop:14}}><b>Skill tree:</b> foundation → practice → mastery → build → career</div></article></section>
 <section className="card" style={{marginTop:16}}><div className="eyebrow">6 · CAREER OS</div><h3>Education → portfolio → career</h3><div className="grid grid-2"><input className="input" value={role} onChange={e=>setRole(e.target.value)}/><button className="btn btn-brand" disabled={!!busy} onClick={makeCareer}>{busy==='career'?'Mapping…':'Map career path'}</button></div>{career&&<div className="grid grid-2" style={{marginTop:12}}><div><b>Skill gaps</b><p>{career.skill_gaps?.join(' · ')||'None'}</p></div><div><b>Portfolio projects</b>{career.projects?.map((p:any)=><div className="row" key={p.title}><span>{p.title}</span><span className="badge">evidence</span></div>)}</div></div>}</section>
 <section className="grid grid-2" style={{gap:16,marginTop:16}}><article className="card"><div className="eyebrow">7 · GLOBAL + OFFLINE</div><h3>Curriculum + languages + weak connectivity</h3><p className="muted">Curriculum mapping, language preferences and deterministic sync share one learner state.</p><div className="row"><span>Curriculum mapping</span><b>Active</b></div><div className="row"><span>Offline sync</span><b>Active</b></div><div className="row"><span>Multilingual interface</span><b>Active</b></div></article><article className="card"><div className="eyebrow">8 · TRUST & SAFETY</div><h3>Evidence and control</h3><p className="muted">Safety actions are audited; credentials are hash-verifiable; high-impact automation has review boundaries.</p><div className="row"><span>Safety controls</span><b>Active</b></div><div className="row"><span>Credential proof</span><b>SHA-256</b></div><div className="row"><span>AI provider fallback</span><b>Active</b></div></article></section>
    </>)}
  </main>
}
