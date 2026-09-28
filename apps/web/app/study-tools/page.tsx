'use client';
import {useEffect, useState} from 'react';
import {api} from '../../lib/api';

type Card = {id:number; subject:string; front:string; back:string; interval_days:number; reps:number; next_due:string};
type Formula = {id:number; subject:string; formula:string; description:string|null};
type ChecklistItem = {id:number; subject:string; topic:string; confidence:number};
type Chapter = {id:number; subject:string; chapter:string; status:string};
type PYQ = {id:number; subject:string; topic:string; question_text:string; answer_text:string|null; year:number|null};
type Quiz = {id:number; title:string; subject:string|null; time_limit_minutes:number|null};
type QuizDetail = Quiz & {questions:{id:number; question_text:string; options:string[]}[]};
type Mistake = {id:number; subject:string|null; question_text:string; your_answer:string|null; correct_answer:string|null; resolved:number};
type NoteResult = {id:number; title:string; content:string; course_title:string; subject:string; tags:string[]};
type PomodoroSession = {id:number; planned_seconds:number; actual_seconds:number; status:string; started_at:string};

const TABS = [
 ['flashcards','Flashcards'],
 ['formulas','Formula Sheets'],
 ['checklist','Topic Checklist'],
 ['chapters','Chapter Progress'],
 ['pyq','PYQ Bank'],
 ['quizzes','Quiz Builder'],
 ['mistakes','Mistake Notebook'],
 ['notes','My Notes'],
 ['pomodoro','Focus Log'],
] as const;

export default function StudyToolsPage(){
 const [tab,setTab]=useState<string>('flashcards');
 return <main className="page-pad">
  <section className="hero card">
   <h1>Study Tools</h1>
   <p className="muted">Ten free tools — flashcards, formulas, checklists, mock tests and more. No AI needed for any of these.</p>
  </section>
  <nav className="section" style={{display:'flex',flexWrap:'wrap',gap:8}}>
   {TABS.map(([id,label])=>
    <button key={id} className={tab===id?'btn btn-brand':'btn'} onClick={()=>setTab(id)}>{label}</button>
   )}
  </nav>
  <section className="section">
   {tab==='flashcards' && <FlashcardsPanel/>}
   {tab==='formulas' && <FormulasPanel/>}
   {tab==='checklist' && <ChecklistPanel/>}
   {tab==='chapters' && <ChaptersPanel/>}
   {tab==='pyq' && <PyqPanel/>}
   {tab==='quizzes' && <QuizzesPanel/>}
   {tab==='mistakes' && <MistakesPanel/>}
   {tab==='notes' && <NotesPanel/>}
   {tab==='pomodoro' && <PomodoroPanel/>}
  </section>
 </main>;
}

function Field({label,children}:{label:string; children:React.ReactNode}){
 return <div><label className="label">{label}</label>{children}</div>;
}

// ---------------- 1. Flashcards ----------------
function FlashcardsPanel(){
 const [cards,setCards]=useState<Card[]>([]);
 const [subject,setSubject]=useState(''); const [front,setFront]=useState(''); const [back,setBack]=useState('');
 const [dueOnly,setDueOnly]=useState(false);
 const [flipped,setFlipped]=useState<Record<number,boolean>>({});
 const [err,setErr]=useState('');

 function load(due=dueOnly){
  api<{cards:Card[]}>(`/api/study/flashcards${due?'?due_only=true':''}`).then(d=>setCards(d.cards)).catch(e=>setErr(e.message));
 }
 useEffect(()=>{load()},[]);

 async function add(){
  if(!subject||!front||!back) return;
  try{ await api('/api/study/flashcards',{method:'POST',body:JSON.stringify({subject,front,back})}); setSubject('');setFront('');setBack(''); load(); }
  catch(e:any){ setErr(e.message); }
 }
 async function review(id:number, quality:number){
  try{ await api(`/api/study/flashcards/${id}/review`,{method:'POST',body:JSON.stringify({quality})}); load(); }
  catch(e:any){ setErr(e.message); }
 }
 async function del(id:number){
  try{ await api(`/api/study/flashcards/${id}`,{method:'DELETE'}); load(); }
  catch(e:any){ setErr(e.message); }
 }

 return <div className="card">
  <h2>Flashcards</h2>
  <p className="muted">Rate how well you recalled each card — cards you know well come back less often (spaced repetition).</p>
  {err && <p className="muted">{err}</p>}
  <div className="grid grid-3">
   <Field label="Subject"><input className="input" value={subject} onChange={e=>setSubject(e.target.value)}/></Field>
   <Field label="Front"><input className="input" value={front} onChange={e=>setFront(e.target.value)}/></Field>
   <Field label="Back"><input className="input" value={back} onChange={e=>setBack(e.target.value)}/></Field>
  </div>
  <button className="btn btn-brand" onClick={add} style={{marginTop:10}}>Add card</button>
  <label style={{display:'block',marginTop:16}}><input type="checkbox" checked={dueOnly} onChange={e=>{setDueOnly(e.target.checked); load(e.target.checked);}}/> Show due-for-review only</label>
  <div className="grid grid-3" style={{marginTop:12}}>
   {cards.map(c=>
    <div key={c.id} className="resource" onClick={()=>setFlipped(f=>({...f,[c.id]:!f[c.id]}))} style={{cursor:'pointer'}}>
     <span className="badge">{c.subject}</span>
     <p>{flipped[c.id] ? c.back : c.front}</p>
     <p className="muted">Next due: {new Date(c.next_due).toLocaleDateString()} · {c.reps} reps</p>
     <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
      {[0,2,3,4,5].map(q=><button key={q} className="btn" onClick={(e)=>{e.stopPropagation(); review(c.id,q);}}>{q===0?'Forgot':q}</button>)}
      <button className="btn" onClick={(e)=>{e.stopPropagation(); del(c.id);}}>Delete</button>
     </div>
    </div>
   )}
   {cards.length===0 && <p className="muted">No cards yet — add your first one above.</p>}
  </div>
 </div>;
}

// ---------------- 4. Formula sheets ----------------
function FormulasPanel(){
 const [items,setItems]=useState<Formula[]>([]);
 const [subject,setSubject]=useState(''); const [formula,setFormula]=useState(''); const [description,setDescription]=useState('');
 const [q,setQ]=useState('');
 function load(){ api<{formulas:Formula[]}>(`/api/study/formulas${q?`?q=${encodeURIComponent(q)}`:''}`).then(d=>setItems(d.formulas)); }
 useEffect(()=>{load()},[]);
 async function add(){ if(!subject||!formula) return; await api('/api/study/formulas',{method:'POST',body:JSON.stringify({subject,formula,description:description||null})}); setSubject('');setFormula('');setDescription(''); load(); }
 async function del(id:number){ await api(`/api/study/formulas/${id}`,{method:'DELETE'}); load(); }
 return <div className="card">
  <h2>Formula Sheets</h2>
  <div className="grid grid-3">
   <Field label="Subject"><input className="input" value={subject} onChange={e=>setSubject(e.target.value)}/></Field>
   <Field label="Formula"><input className="input" value={formula} onChange={e=>setFormula(e.target.value)}/></Field>
   <Field label="Note (optional)"><input className="input" value={description} onChange={e=>setDescription(e.target.value)}/></Field>
  </div>
  <button className="btn btn-brand" onClick={add} style={{marginTop:10}}>Add formula</button>
  <div style={{marginTop:16,display:'flex',gap:8}}>
   <input className="input" placeholder="Search formulas…" value={q} onChange={e=>setQ(e.target.value)}/>
   <button className="btn" onClick={load}>Search</button>
  </div>
  <div className="grid grid-3" style={{marginTop:12}}>
   {items.map(f=><div key={f.id} className="resource">
    <span className="badge">{f.subject}</span>
    <p><b>{f.formula}</b></p>
    {f.description && <p className="muted">{f.description}</p>}
    <button className="btn" onClick={()=>del(f.id)}>Delete</button>
   </div>)}
   {items.length===0 && <p className="muted">No formulas saved yet.</p>}
  </div>
 </div>;
}

// ---------------- 5. Topic checklist ----------------
function ChecklistPanel(){
 const [items,setItems]=useState<ChecklistItem[]>([]);
 const [subject,setSubject]=useState(''); const [topic,setTopic]=useState('');
 function load(){ api<{items:ChecklistItem[]}>('/api/study/checklist').then(d=>setItems(d.items)); }
 useEffect(()=>{load()},[]);
 async function setConf(s:string,t:string,confidence:number){ await api('/api/study/checklist',{method:'PUT',body:JSON.stringify({subject:s,topic:t,confidence})}); load(); }
 async function add(){ if(!subject||!topic) return; await setConf(subject,topic,1); setSubject('');setTopic(''); }
 return <div className="card">
  <h2>Topic Checklist</h2>
  <p className="muted">Rate your confidence per topic, 1 (shaky) to 5 (solid).</p>
  <div className="grid grid-3">
   <Field label="Subject"><input className="input" value={subject} onChange={e=>setSubject(e.target.value)}/></Field>
   <Field label="Topic"><input className="input" value={topic} onChange={e=>setTopic(e.target.value)}/></Field>
   <div style={{alignSelf:'end'}}><button className="btn btn-brand" onClick={add}>Add topic</button></div>
  </div>
  <div className="grid grid-3" style={{marginTop:12}}>
   {items.map(it=><div key={it.id} className="resource">
    <span className="badge">{it.subject}</span>
    <p><b>{it.topic}</b></p>
    <div style={{display:'flex',gap:6}}>
     {[1,2,3,4,5].map(n=><button key={n} className={it.confidence===n?'btn btn-brand':'btn'} onClick={()=>setConf(it.subject,it.topic,n)}>{n}</button>)}
    </div>
   </div>)}
   {items.length===0 && <p className="muted">No topics tracked yet.</p>}
  </div>
 </div>;
}

// ---------------- 6. Chapter progress ----------------
function ChaptersPanel(){
 const [data,setData]=useState<{items:Chapter[];percent:number;done:number;total:number}>({items:[],percent:0,done:0,total:0});
 const [subject,setSubject]=useState(''); const [chapter,setChapter]=useState('');
 function load(){ api<any>('/api/study/chapters').then(setData); }
 useEffect(()=>{load()},[]);
 async function setStatus(s:string,c:string,status:string){ await api('/api/study/chapters',{method:'PUT',body:JSON.stringify({subject:s,chapter:c,status})}); load(); }
 async function add(){ if(!subject||!chapter) return; await setStatus(subject,chapter,'not_started'); setSubject('');setChapter(''); }
 return <div className="card">
  <h2>Chapter Progress</h2>
  <p className="muted">{data.done}/{data.total} chapters done ({data.percent}%)</p>
  <div className="grid grid-3">
   <Field label="Subject"><input className="input" value={subject} onChange={e=>setSubject(e.target.value)}/></Field>
   <Field label="Chapter"><input className="input" value={chapter} onChange={e=>setChapter(e.target.value)}/></Field>
   <div style={{alignSelf:'end'}}><button className="btn btn-brand" onClick={add}>Add chapter</button></div>
  </div>
  <div className="grid grid-3" style={{marginTop:12}}>
   {data.items.map(c=><div key={c.id} className="resource">
    <span className="badge">{c.subject}</span>
    <p><b>{c.chapter}</b></p>
    <select className="select" value={c.status} onChange={e=>setStatus(c.subject,c.chapter,e.target.value)}>
     <option value="not_started">Not started</option>
     <option value="in_progress">In progress</option>
     <option value="done">Done</option>
    </select>
   </div>)}
  </div>
 </div>;
}

// ---------------- 7. PYQ bank ----------------
function PyqPanel(){
 const [results,setResults]=useState<PYQ[]>([]);
 const [q,setQ]=useState('');
 function search(){ api<{results:PYQ[]}>(`/api/study/pyq?q=${encodeURIComponent(q)}`).then(d=>setResults(d.results)); }
 useEffect(()=>{search()},[]);
 return <div className="card">
  <h2>Previous-Year Question Bank</h2>
  <p className="muted">Search by keyword. Teachers can add questions from the API — a bulk-upload screen can come in a later batch.</p>
  <div style={{display:'flex',gap:8}}>
   <input className="input" placeholder="Search questions…" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&search()}/>
   <button className="btn btn-brand" onClick={search}>Search</button>
  </div>
  <div className="grid grid-3" style={{marginTop:12}}>
   {results.map(p=><div key={p.id} className="resource">
    <span className="badge">{p.subject}{p.year?` · ${p.year}`:''}</span>
    <p><b>{p.topic}</b></p>
    <p>{p.question_text}</p>
    {p.answer_text && <p className="muted">Answer: {p.answer_text}</p>}
   </div>)}
   {results.length===0 && <p className="muted">No questions found — try a different search.</p>}
  </div>
 </div>;
}

// ---------------- 8 & 9. Quiz builder + timed mock test ----------------
function QuizzesPanel(){
 const [quizzes,setQuizzes]=useState<Quiz[]>([]);
 const [active,setActive]=useState<QuizDetail|null>(null);
 const [attemptId,setAttemptId]=useState<number|null>(null);
 const [answers,setAnswers]=useState<Record<number,number>>({});
 const [result,setResult]=useState<{score:number;total:number}|null>(null);
 const [secondsLeft,setSecondsLeft]=useState<number|null>(null);
 const [building,setBuilding]=useState(false);
 const [title,setTitle]=useState(''); const [subject,setSubject]=useState(''); const [timeLimit,setTimeLimit]=useState('');
 const [qs,setQs]=useState<{question_text:string;options:string[];correct_index:number}[]>([]);

 function load(){ api<{quizzes:Quiz[]}>('/api/study/quizzes').then(d=>setQuizzes(d.quizzes)); }
 useEffect(()=>{load()},[]);

 useEffect(()=>{
  if(secondsLeft===null) return;
  if(secondsLeft<=0){ submit(); return; }
  const t=setTimeout(()=>setSecondsLeft(s=>s!==null?s-1:null),1000);
  return ()=>clearTimeout(t);
 },[secondsLeft]);

 async function openQuiz(id:number){
  const detail = await api<QuizDetail>(`/api/study/quizzes/${id}`);
  setActive(detail); setAnswers({}); setResult(null);
  const start = await api<{attempt_id:number}>(`/api/study/quizzes/${id}/attempts`,{method:'POST'});
  setAttemptId(start.attempt_id);
  setSecondsLeft(detail.time_limit_minutes ? detail.time_limit_minutes*60 : null);
 }
 async function submit(){
  if(!active || attemptId===null) return;
  const ordered = active.questions.map(q=>answers[q.id] ?? null);
  const res = await api<{score:number;total:number}>(`/api/study/attempts/${attemptId}/submit`,{method:'POST',body:JSON.stringify({answers:ordered})});
  setResult(res); setSecondsLeft(null);
 }

 function addQuestion(){ setQs(v=>[...v,{question_text:'',options:['','',''],correct_index:0}]); }
 async function saveQuiz(){
  if(!title||qs.length===0) return;
  await api('/api/study/quizzes',{method:'POST',body:JSON.stringify({
   title, subject:subject||null, time_limit_minutes: timeLimit?Number(timeLimit):null, questions: qs,
  })});
  setBuilding(false); setTitle('');setSubject('');setTimeLimit('');setQs([]); load();
 }

 if(active){
  return <div className="card">
   <h2>{active.title}</h2>
   {secondsLeft!==null && <p className="badge">Time left: {Math.floor(secondsLeft/60)}:{String(secondsLeft%60).padStart(2,'0')}</p>}
   {result ? <div><p><b>Score: {result.score}/{result.total}</b></p><button className="btn" onClick={()=>setActive(null)}>Back to quizzes</button></div> : <>
    {active.questions.map(q=><div key={q.id} className="resource">
     <p><b>{q.question_text}</b></p>
     {q.options.map((o,i)=><label key={i} style={{display:'block'}}><input type="radio" name={`q${q.id}`} checked={answers[q.id]===i} onChange={()=>setAnswers(a=>({...a,[q.id]:i}))}/> {o}</label>)}
    </div>)}
    <button className="btn btn-brand" onClick={submit} style={{marginTop:10}}>Submit</button>
   </>}
  </div>;
 }

 if(building){
  return <div className="card">
   <h2>New Quiz</h2>
   <div className="grid grid-3">
    <Field label="Title"><input className="input" value={title} onChange={e=>setTitle(e.target.value)}/></Field>
    <Field label="Subject"><input className="input" value={subject} onChange={e=>setSubject(e.target.value)}/></Field>
    <Field label="Time limit (minutes, optional)"><input className="input" value={timeLimit} onChange={e=>setTimeLimit(e.target.value)}/></Field>
   </div>
   {qs.map((q,qi)=><div key={qi} className="resource">
    <Field label={`Question ${qi+1}`}><input className="input" value={q.question_text} onChange={e=>setQs(v=>v.map((x,i)=>i===qi?{...x,question_text:e.target.value}:x))}/></Field>
    {q.options.map((o,oi)=><div key={oi} style={{display:'flex',gap:6,alignItems:'center'}}>
     <input type="radio" checked={q.correct_index===oi} onChange={()=>setQs(v=>v.map((x,i)=>i===qi?{...x,correct_index:oi}:x))}/>
     <input className="input" placeholder={`Option ${oi+1}`} value={o} onChange={e=>setQs(v=>v.map((x,i)=>i===qi?{...x,options:x.options.map((op,j)=>j===oi?e.target.value:op)}:x))}/>
    </div>)}
   </div>)}
   <div style={{display:'flex',gap:8,marginTop:10}}>
    <button className="btn" onClick={addQuestion}>+ Add question</button>
    <button className="btn btn-brand" onClick={saveQuiz}>Save quiz</button>
    <button className="btn" onClick={()=>setBuilding(false)}>Cancel</button>
   </div>
  </div>;
 }

 return <div className="card">
  <h2>Quiz Builder &amp; Mock Tests</h2>
  <button className="btn btn-brand" onClick={()=>setBuilding(true)}>+ Build a new quiz</button>
  <div className="grid grid-3" style={{marginTop:12}}>
   {quizzes.map(q=><div key={q.id} className="resource">
    <span className="badge">{q.subject||'General'}</span>
    <p><b>{q.title}</b></p>
    <p className="muted">{q.time_limit_minutes ? `${q.time_limit_minutes} min timed` : 'Untimed'}</p>
    <button className="btn" onClick={()=>openQuiz(q.id)}>Start</button>
   </div>)}
   {quizzes.length===0 && <p className="muted">No quizzes yet — build the first one.</p>}
  </div>
 </div>;
}

// ---------------- 10. Mistake notebook ----------------
function MistakesPanel(){
 const [items,setItems]=useState<Mistake[]>([]);
 const [showResolved,setShowResolved]=useState(false);
 function load(){ api<{mistakes:Mistake[]}>(`/api/study/mistakes${showResolved?'':'?resolved=false'}`).then(d=>setItems(d.mistakes)); }
 useEffect(()=>{load()},[showResolved]);
 async function resolve(id:number){ await api(`/api/study/mistakes/${id}/resolve`,{method:'POST'}); load(); }
 return <div className="card">
  <h2>Mistake Notebook</h2>
  <p className="muted">Wrong answers from your quiz attempts land here automatically.</p>
  <label><input type="checkbox" checked={showResolved} onChange={e=>setShowResolved(e.target.checked)}/> Show ones I've already learned</label>
  <div className="grid grid-3" style={{marginTop:12}}>
   {items.map(m=><div key={m.id} className="resource">
    {m.subject && <span className="badge">{m.subject}</span>}
    <p><b>{m.question_text}</b></p>
    {m.your_answer && <p className="muted">Your answer: {m.your_answer}</p>}
    {m.correct_answer && <p className="muted">Correct: {m.correct_answer}</p>}
    {!m.resolved && <button className="btn" onClick={()=>resolve(m.id)}>Mark as learned</button>}
   </div>)}
   {items.length===0 && <p className="muted">No mistakes logged — nice, or take a quiz to build this up.</p>}
  </div>
 </div>;
}

// ---------------- 3. Typed notes organizer ----------------
function NotesPanel(){
 const [results,setResults]=useState<NoteResult[]>([]);
 const [q,setQ]=useState('');
 const [tagInput,setTagInput]=useState<Record<number,string>>({});
 function search(){ api<{notes:NoteResult[]}>(`/api/study/notes/search?q=${encodeURIComponent(q)}`).then(d=>setResults(d.notes)); }
 useEffect(()=>{search()},[]);
 async function addTag(id:number){ const t=tagInput[id]; if(!t) return; await api(`/api/study/notes/${id}/tags`,{method:'POST',body:JSON.stringify({tag:t})}); setTagInput(v=>({...v,[id]:''})); search(); }
 return <div className="card">
  <h2>My Notes</h2>
  <p className="muted">Search your notes by title or tag, and tag them for quick recall.</p>
  <div style={{display:'flex',gap:8}}>
   <input className="input" placeholder="Search notes or a tag…" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&search()}/>
   <button className="btn btn-brand" onClick={search}>Search</button>
  </div>
  <div className="grid grid-3" style={{marginTop:12}}>
   {results.map(n=><div key={n.id} className="resource">
    <span className="badge">{n.subject}</span>
    <p><b>{n.title}</b></p>
    <p className="muted">{n.course_title}</p>
    <div>{n.tags.map(t=><span key={t} className="badge" style={{marginRight:4}}>{t}</span>)}</div>
    <div style={{display:'flex',gap:6,marginTop:6}}>
     <input className="input" placeholder="Add tag" value={tagInput[n.id]||''} onChange={e=>setTagInput(v=>({...v,[n.id]:e.target.value}))}/>
     <button className="btn" onClick={()=>addTag(n.id)}>Tag</button>
    </div>
   </div>)}
   {results.length===0 && <p className="muted">No notes found.</p>}
  </div>
 </div>;
}

// ---------------- 2. Pomodoro session log ----------------
function PomodoroPanel(){
 const [sessions,setSessions]=useState<PomodoroSession[]>([]);
 useEffect(()=>{ api<{sessions:PomodoroSession[]}>('/api/study/pomodoro/log').then(d=>setSessions(d.sessions)); },[]);
 return <div className="card">
  <h2>Focus Session Log</h2>
  <p className="muted">Start a Pomodoro from the Control Center — completed sessions show up here.</p>
  <div className="grid grid-3">
   {sessions.map(s=><div key={s.id} className="resource">
    <span className="badge">{s.status}</span>
    <p>{Math.round(s.actual_seconds/60)} min (planned {Math.round(s.planned_seconds/60)} min)</p>
    <p className="muted">{new Date(s.started_at).toLocaleString()}</p>
   </div>)}
   {sessions.length===0 && <p className="muted">No focus sessions logged yet.</p>}
  </div>
 </div>;
}
