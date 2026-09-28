'use client';
import {useEffect,useState} from 'react';
import {api} from '../../lib/api';
export default function LearningJourney(){
 const [j,setJ]=useState<any>(null); const [err,setErr]=useState('');
 useEffect(()=>{api('/api/ai-tutor/pedagogy/memory/journey').then(setJ).catch((e:any)=>setErr(e.message||'Unable to load journey'));},[]);
 if(err)return <div className="card"><h2>Learning Journey</h2><p className="muted">{err}</p></div>;
 if(!j)return <div className="card"><h2>Learning Journey</h2><p className="muted">Loading your learning memory…</p></div>;
 return <div className="grid" style={{gap:16}}><div className="hero" style={{padding:'28px 30px'}}><div><div className="eyebrow">LYCEUM AI · LEVEL 4</div><h2>Your Learning Journey</h2><p>Your mastery, review timing, repeated errors and learning preferences stay connected across sessions.</p></div><div style={{textAlign:'right'}}><div className="badge" style={{fontSize:22}}>{Math.round((j.overall_mastery||0)*100)}%</div><div className="muted" style={{fontSize:12,marginTop:5}}>overall mastery estimate</div></div></div>
 <div className="grid grid-2"><div className="card"><div className="eyebrow">MICRO-SKILLS</div><div className="list" style={{marginTop:12}}>{(j.skills||[]).slice(0,15).map((s:any)=><div className="row" key={s.skill_key}><span><b>{s.label}</b><small className="muted" style={{display:'block'}}>{s.syllabus_path||'Lyceum skill'} · {s.attempts} attempts</small></span><span className="badge">{Math.round(Number(s.mastery)*100)}%</span></div>)}</div></div>
 <div className="card"><div className="eyebrow">MEMORY SIGNALS</div><div className="list" style={{marginTop:12}}><div className="row"><b>Due reviews</b><span className="badge">{j.due_reviews?.length||0}</span></div><div className="row"><b>Active misconceptions</b><span className="badge">{j.misconceptions?.length||0}</span></div>{(j.errors||[]).slice(0,5).map((e:any)=><div className="row" key={e.archetype}><span>{String(e.archetype).replaceAll('_',' ')}</span><span className="badge">×{e.count}</span></div>)}</div></div></div>
 <div className="card"><div className="eyebrow">SPACED REVIEW</div><div className="list" style={{marginTop:12}}>{(j.due_reviews||[]).slice(0,8).map((s:any)=><div className="row" key={s.skill_key}><span><b>{s.label}</b><small className="muted" style={{display:'block'}}>Next review {s.next_review_at||'scheduled'}</small></span><span className="badge">{Math.round(Number(s.mastery)*100)}%</span></div>)}{!(j.due_reviews||[]).length&&<p className="muted">Nothing is overdue right now. Keep learning and Lyceum will schedule the next recall window.</p>}</div></div>
 </div>;
}
