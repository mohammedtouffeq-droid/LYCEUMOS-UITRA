'use client';
import {useEffect, useState} from 'react';
import {api} from '../../lib/api';
import {EmptyState} from '../../components/PageState';

type Course = {id:number; title:string; subject?:string; teacher_id?:string};
type Assignment = {id:number; title:string; instructions?:string; due_date:string; submission_count?:number; graded_count?:number; average_score?:number|null};

export default function Teacher(){
  const [tab,setTab]=useState<'overview'|'assignments'|'students'>('overview');
  const [courses,setCourses]=useState<Course[]>([]);
  const [courseId,setCourseId]=useState('');
  const [assignments,setAssignments]=useState<Assignment[]>([]);
  const [students,setStudents]=useState<any[]>([]);
  const [title,setTitle]=useState('');
  const [instructions,setInstructions]=useState('');
  const [dueDate,setDueDate]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState(''); const [copilotObjective,setCopilotObjective]=useState(''); const [copilot,setCopilot]=useState<any>(null); const [liveTitle,setLiveTitle]=useState(''); const [liveLink,setLiveLink]=useState('');

  const loadCourses=async()=>{
    try{
      const rows=await api<Course[]>('/api/courses');
      setCourses(rows||[]);
      if(!courseId && rows?.length) setCourseId(String(rows[0].id));
    }catch(e:any){setMessage(e.message||'Unable to load courses.')}
  };
  const loadCourseData=async(id=courseId)=>{
    if(!id) return;
    try{
      const [a,s]=await Promise.all([
        api<Assignment[]>(`/api/v9/courses/${encodeURIComponent(id)}/assignment-dashboard`),
        api<any[]>(`/api/v9/courses/${encodeURIComponent(id)}/students`)
      ]);
      setAssignments(a||[]); setStudents(s||[]);
    }catch(e:any){setMessage(e.message||'Unable to load course data.')}
  };
  useEffect(()=>{loadCourses()},[]);
  useEffect(()=>{if(courseId) loadCourseData(courseId)},[courseId]);

  const createAssignment=async()=>{
    if(!courseId || !title.trim() || !dueDate) return;
    setBusy(true); setMessage('');
    try{
      await api(`/api/v9/courses/${encodeURIComponent(courseId)}/assignments`,{method:'POST',body:JSON.stringify({title:title.trim(),instructions:instructions.trim(),due_date:dueDate})});
      setTitle(''); setInstructions(''); setDueDate('');
      await loadCourseData(courseId);
      setTab('assignments'); setMessage('Assignment created successfully.');
    }catch(e:any){setMessage(e.message||'Assignment creation failed.')}finally{setBusy(false)}
  };

  return <>
    <section className="hero">
      <div><span className="badge">TEACHER WORKSPACE</span><h2>Plan, assign and understand progress.</h2><p>Real course, roster and assignment data comes from the authenticated backend. Use the local classroom demo for a fictional MPC Section A walkthrough.</p></div>
      <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
        <a className="btn btn-primary" href="/classroom">Open Matrices Classroom Demo</a>
        <button className="btn btn-ghost" onClick={()=>{setTab('assignments');window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'})}}>+ New assignment</button>
      </div>
    </section>

    <div className="section card live-class-card">
      <div className="section-head"><div><span className="eyebrow">LYCEUM LIVE</span><h3>Start a private live class</h3></div><span className="privacy-dot">Mutual-follow protected</span></div>
      <div className="grid grid-2"><input className="input" value={liveTitle} onChange={e=>setLiveTitle(e.target.value)} placeholder="e.g. Physics — Waves masterclass"/><button className="btn btn-primary" disabled={busy||!liveTitle.trim()} onClick={async()=>{setBusy(true);try{const r:any=await api('/api/calls/classes',{method:'POST',body:JSON.stringify({title:liveTitle.trim()})});setLiveLink(`${window.location.origin}/call/${r.call_id}`);setLiveTitle('');}catch(e:any){setMessage(e.message||'Could not create live class.')}finally{setBusy(false)}}}>Create live classroom</button></div>
      {liveLink&&<div className="resource notice" style={{marginTop:12}}><b>Class link:</b> {liveLink}<button className="btn btn-ghost" style={{marginLeft:10}} onClick={()=>navigator.clipboard?.writeText(liveLink)}>Copy</button></div>}
    </div>

    <div className="section card">
      <div className="section-head"><div><span className="eyebrow">COURSE</span><h3>Select a course</h3></div><button className="btn btn-ghost" onClick={()=>loadCourseData()}>Refresh</button></div>
      {courses.length?<select className="select" value={courseId} onChange={e=>setCourseId(e.target.value)}>{courses.map(c=><option key={c.id} value={c.id}>{c.title}{c.subject?` · ${c.subject}`:''}</option>)}</select>:<EmptyState title="No courses found" body="Create a teacher-owned course first; this page will then load it automatically."/>}
      {message&&<div className="resource notice" role="status" style={{marginTop:12}}>{message}</div>}
    </div>

    <div className="tabs section" role="tablist">{(['overview','assignments','students'] as const).map(t=><button className={tab===t?'tab active-tab':'tab'} key={t} onClick={()=>setTab(t)}>{t[0].toUpperCase()+t.slice(1)}</button>)}</div>

    {tab==='overview'&&<section className="section card"><div className="section-head"><div><span className="eyebrow">TEACHER COPILOT</span><h3>Generate a connected lesson plan</h3></div></div><div className="grid grid-2"><input className="input" value={copilotObjective} onChange={e=>setCopilotObjective(e.target.value)} placeholder="Lesson objective, e.g. solve quadratic equations"/><button className="btn btn-primary" disabled={busy||!copilotObjective.trim()} onClick={async()=>{setBusy(true);try{setCopilot(await api('/api/completion/teacher/plan',{method:'POST',body:JSON.stringify({objective:copilotObjective,level:'intermediate',duration_minutes:45})}))}catch(e:any){setMessage(e.message)}finally{setBusy(false)}}}>Build lesson + quiz + rubric</button></div>{copilot&&<pre className="resource" style={{whiteSpace:'pre-wrap',marginTop:12}}>{JSON.stringify(copilot,null,2)}</pre>}</section>}

    {tab==='overview'&&<><section className="grid grid-4"><div className="card stat"><small>ACTIVE LEARNERS</small><strong>{students.length}</strong><span className="muted">Authenticated course roster</span></div><div className="card stat"><small>ASSIGNMENTS</small><strong>{assignments.length}</strong><span className="muted">Backend records</span></div><div className="card stat"><small>SUBMISSIONS</small><strong>{assignments.reduce((n,a)=>n+(a.submission_count||0),0)}</strong><span className="muted">Across assignments</span></div><div className="card stat"><small>GRADED</small><strong>{assignments.reduce((n,a)=>n+(a.graded_count||0),0)}</strong><span className="muted">Teacher-reviewed</span></div></section><section className="section grid grid-2"><div className="card"><h3>Class roster</h3>{students.length?<div className="list">{students.slice(0,10).map((s:any)=><div className="row" key={s.student_id||s.user_id}><span>{s.name||s.student_id||s.user_id}</span><span className="badge">Enrolled</span></div>)}</div>:<EmptyState title="No learners enrolled" body="The roster will populate when authenticated learners enroll in this course."/>}</div><div className="card"><h3>Assignment performance</h3>{assignments.length?<div className="list">{assignments.slice(0,10).map(a=><div className="row" key={a.id}><div><b>{a.title}</b><div className="muted">Due {a.due_date}</div></div><span>{a.average_score==null?'—':`${a.average_score}%`}</span></div>)}</div>:<EmptyState title="No assignments yet" body="Use New assignment to create the first one through the backend."/>}</div></section></>}

    {tab==='assignments'&&<section className="section grid grid-2"><div className="card"><h3>Create assignment</h3><div className="form"><label className="label">Title</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Quadratic equations practice"/><label className="label">Instructions</label><textarea className="input textarea" rows={6} value={instructions} onChange={e=>setInstructions(e.target.value)} placeholder="What should learners complete?"/><label className="label">Due date</label><input className="input" type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/><button className="btn btn-brand" disabled={busy||!courseId||!title.trim()||!dueDate} onClick={createAssignment}>{busy?'Creating…':'Create assignment'}</button></div></div><div className="card"><h3>Current assignments</h3>{assignments.length?<div className="list">{assignments.map(a=><div className="row" key={a.id}><div><b>{a.title}</b><div className="muted">Due {a.due_date} · {a.submission_count||0} submissions · {a.graded_count||0} graded</div></div><span>{a.average_score==null?'—':`${a.average_score}%`}</span></div>)}</div>:<EmptyState title="No assignments yet" body="Create an assignment using the form on the left."/>}</div></section>}

    {tab==='students'&&<section className="card"><h3>Enrolled learners</h3>{students.length?<div className="list">{students.map((s:any)=><div className="row" key={s.student_id||s.user_id}><div><b>{s.name||s.student_id||s.user_id}</b><div className="muted">{s.email||'Authenticated learner'}</div></div><span className="badge">Active enrollment</span></div>)}</div>:<EmptyState title="No learner roster connected" body="Only authenticated enrollments belonging to the selected course appear here."/>}</section>}
  </>;
}
