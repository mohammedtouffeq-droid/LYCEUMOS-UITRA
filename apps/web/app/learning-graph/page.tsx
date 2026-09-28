'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';

type Node={id:string;note_id:number|null;topic:string;subject:string;mastery:number|null;accuracy:number|null;attempts:number;confidence:number;status:string;interest_alignment:number;average_time_seconds:number|null};
type Graph={nodes:Node[];edges:any[];weak_topics:Node[];mastered_topics:Node[];gaps:Node[];interests:string[];goals:any[];recommendations:any[];learning_loop:string[];explanation:string;generated_at:string};

export default function LearningGraph(){
 const [data,setData]=useState<Graph|null>(null); const [selected,setSelected]=useState<Node|null>(null); const [err,setErr]=useState('');
 useEffect(()=>{api<Graph>('/api/learning-graph').then(setData).catch(e=>setErr(e.message||'Could not load learning graph.'))},[]);
 const visible=useMemo(()=>data?.nodes?.slice(0,18)||[],[data]);
 const maxMastery=visible.reduce((m,n)=>Math.max(m,n.mastery||0),1);
 if(err)return <section className="card"><h2>Learning Graph</h2><p className="muted">{err}</p></section>;
 if(!data)return <div className="home-loading"><div className="loader-orbit"/><span>Building your learning graph…</span></div>;
 return <div className="learning-graph-page">
   <section className="card universe-hero">
    <div><span className="eyebrow">PERSONAL LEARNING GRAPH · PHASE 2</span><h2>See how Lyceum understands your learning.</h2><p className="muted">Your graph connects evidence from practice, quizzes, revision, interests and goals to choose the next useful step.</p><div className="hero-actions"><Link className="btn btn-primary" href="/practice">Practice next gap</Link><Link className="btn btn-ghost" href="/ai-brain">Open AI Brain</Link></div></div>
    <div className="hero-orbit"><div className="orbit-ring ring-a"/><div className="orbit-ring ring-b"/><div className="orbit-core">G</div><span className="orbit-dot d1"/><span className="orbit-dot d2"/><span className="orbit-dot d3"/></div>
   </section>
   <section className="metric-grid"><Metric label="Topics tracked" value={String(data.nodes.length)} note="Knowledge map"/><Metric label="Repair targets" value={String(data.gaps.length)} note="Current gaps"/><Metric label="Mastered" value={String(data.mastered_topics.length)} note="Strong evidence"/><Metric label="Next actions" value={String(data.recommendations.length)} note="Adaptive routing"/></section>
   <section className="section grid grid-2">
    <article className="card"><div className="section-head"><div><span className="eyebrow">KNOWLEDGE MAP</span><h3>Topic graph</h3></div></div><div className="graph-list">{visible.map(n=><button className={`graph-node ${n.status}`} key={n.id} onClick={()=>setSelected(n)}><span className="node-dot"/><span className="node-copy"><b>{n.topic}</b><small>{n.subject||'Topic'} · {n.attempts ? `${n.attempts} attempts` : 'Not attempted'}</small></span><strong>{n.mastery===null?'—':`${n.mastery}%`}</strong><i style={{width:`${n.mastery===null?8:Math.max(8,(n.mastery/maxMastery)*100)}%`}}/></button>)}</div></article>
    <article className="card"><span className="eyebrow">WHY THIS NEXT?</span><h3>Adaptive route</h3>{data.recommendations.length?<div className="stack-list">{data.recommendations.slice(0,8).map((r,i)=><div className="event-row" key={`${r.action}-${r.note_id}-${i}`}><div><b>{r.topic}</b><small>{r.reason}</small></div><span>{r.action.replaceAll('-',' ')}</span></div>)}</div>:<div className="empty-inline">Answer a few questions and Lyceum will build evidence.</div>}
      <div className="resource"><b>Learning loop</b><p className="muted">{data.learning_loop.map((x,i)=><span key={x}>{i?' → ':''}{x}</span>)}</p></div>
    </article>
   </section>
   <section className="section grid grid-3"><Insight title="Weaknesses" items={data.weak_topics.map(x=>`${x.topic} · ${x.mastery}%`)}/><Insight title="Mastered" items={data.mastered_topics.map(x=>`${x.topic} · ${x.mastery}%`)}/><Insight title="Goals" items={data.goals.map(g=>`${g.title} · ${g.target_date}`)}/></section>
   <section className="section card"><span className="eyebrow">EXPLAINABILITY</span><h3>How Lyceum decides</h3><p className="muted">{data.explanation}</p><p className="muted">Interests are matched only by explicit learner-entered keywords. No hidden personality or sensitive-trait inference is used.</p></section>
   {selected&&<div className="resource" style={{position:'sticky',bottom:16}}><div className="section-head"><div><span className="eyebrow">SELECTED TOPIC</span><h3>{selected.topic}</h3></div><button className="btn btn-ghost" onClick={()=>setSelected(null)}>Close</button></div><p>{selected.mastery===null?'No evidence yet.':`Mastery ${selected.mastery}% · accuracy ${selected.accuracy}% · confidence ${selected.confidence}%`}</p>{selected.note_id&&<Link className="btn btn-primary" href={`/practice?note=${selected.note_id}`}>Practice this topic</Link>}</div>}
 </div>
}
function Metric({label,value,note}:{label:string;value:string;note:string}){return <article className="metric-card card"><small>{label}</small><strong>{value}</strong><span>{note}</span></article>}
function Insight({title,items}:{title:string;items:string[]}){return <article className="card"><span className="eyebrow">GRAPH SIGNAL</span><h3>{title}</h3>{items.length?<div className="stack-list">{items.slice(0,6).map((x,i)=><div className="event-row" key={`${x}-${i}`}><b>{x}</b></div>)}</div>:<div className="empty-inline">Nothing here yet.</div>}</article>}
