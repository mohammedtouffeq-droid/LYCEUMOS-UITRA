'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  applyCloudSnapshotToDevice,
  fetchCloudLearningSync,
  pushCloudLearningSync,
} from '../../lib/cloudSync';
import css from './school.module.css';

type School = { id: number; name: string; role: 'teacher'|'student'|'institution_admin' };
type Group = School & { institution_id: number; subject: string };
type Identity = { user: string; name: string; schools: School[]; sections: Group[] };
type Workspace = {
  templates: {language:string; form:string; title:string; prompt:string}[];
  diagnostics: {id:number; title:string; counts:Record<string, number>; missing:number; key:string}[];
  id: number; role: 'teacher'|'student';
  roster: {student: string; name: string}[];
  tasks: {id: number; title: string; prompt: string}[];
  drafts: {task_id: number; version: number; answer: string}[];
  work: {task_id: number; student: string; answer: string; score: number|null; feedback: string|null}[];
  questions: {id: number; student: string; question: string; reply: string|null}[];
  report: { assigned: number; submitted: number; graded: number; mean: number|null };
};

class SchoolError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function request<T>(path: string, body?: object, actor?: string): Promise<T> {
  const headers = new Headers({'Content-Type':'application/json','X-Lyceum-School':'1'});
  if (actor) headers.set('X-School-Actor', actor);
  const res = await fetch('/api/school/' + path, {
    method:body ? 'POST' : 'GET', headers, body:body ? JSON.stringify(body) : undefined,
    cache:'no-store', credentials:'same-origin',
  });
  const data = await res.json();
  if (!res.ok) throw new SchoolError(data.detail || 'Request failed.', res.status);
  return data;
}

export default function School() {
  const [identity, setIdentity] = useState<Identity|null>(null);
  const [space, setSpace] = useState<Workspace|null>(null);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Assignments');
  const [syncInfo, setSyncInfo] = useState<{ version: number; updated_at: string | null } | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [inviteCodeOut, setInviteCodeOut] = useState('');
  const version = useRef(0);
  const lock = useRef(false);
  const broadcast = useRef<BroadcastChannel|null>(null);
  const teacher = space?.role === 'teacher';
  const section = identity?.sections.find(g=>g.id === space?.id);
  const url = 'sections/' + space?.id;
  const report = space?.report;

  function clear() {
    ++version.current;
    lock.current = false;
    setBusy(false);
    setIdentity(null);
    setSpace(null);
    setSyncInfo(null);
    setInviteCodeOut('');
    setTab('Assignments');
    setNotice('');
    setError('');
  }

  async function load(id?: number, initial = false, actor?: string) {
    const ticket = ++version.current;
    setBusy(true);
    setError('');
    try {
      const account = await request<Identity>('me', undefined, actor);
      const selected = account.sections.find(g=>g.id === id) ?? account.sections[0];
      const group = selected ? await request<Workspace>('sections/' + selected.id, undefined, account.user) : null;
      if (ticket !== version.current) return;
      setIdentity(account);
      setSpace(group);
      if (group?.id !== space?.id) setTab('Assignments');
      void fetchCloudLearningSync(account.user)
        .then((snap) => setSyncInfo({ version: snap.version, updated_at: snap.updated_at }))
        .catch(() => {});
    } catch (err) {
      if (ticket !== version.current) return;
      clear();
      if (!(initial && err instanceof SchoolError && err.status === 401))
        setError(err instanceof Error ? err.message : 'Could not load the school workspace.');
    } finally {
      if (ticket === version.current) setBusy(false);
    }
  }

  useEffect(()=>{
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('lyceum-school') : null;
    broadcast.current = channel;
    function changed() { clear(); void load(undefined,true); }
    function restored(ev: PageTransitionEvent) { if (ev.persisted) changed(); }
    if (channel) channel.onmessage = changed;
    window.addEventListener('pageshow', restored);
    void load(undefined,true);
    return () => {
      ++version.current;
      channel?.close();
      window.removeEventListener('pageshow', restored);
    };
  },[]);

  async function send(path: string, payload: object, message: string, form?: HTMLFormElement) {
    if (busy || lock.current) return;
    lock.current = true;
    const ticket = ++version.current;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const result = await request<{id?:number}>(path,payload,identity?.user);
      if (ticket !== version.current) return;
      if (!path.endsWith('/draft')) form?.reset();
      if (path.startsWith('institutions/') && form?.parentElement instanceof HTMLDetailsElement)
        form.parentElement.open = false;
      if (['login','logout','otp-verify'].includes(path)) {
        broadcast.current?.postMessage('session');
        window.dispatchEvent(new Event('lyceum-session'));
      }
      if (path === 'logout') { clear(); return; }
      setNotice(message);
      await load(path.startsWith('institutions/') ? result.id : space?.id, false, identity?.user);
    } catch (err) {
      if (ticket !== version.current) return;
      if (path === 'logout' || (err instanceof SchoolError && ([401,403].includes(err.status) || err.message.startsWith('Account changed')))) {
        clear();
        if (path === 'logout') broadcast.current?.postMessage('session');
      }
      setError(path === 'logout' ? 'Sign-out could not be confirmed. Reconnect and try again before leaving this device.' :
        (err instanceof Error ? err.message : 'Refresh to check whether the change was saved.'));
    } finally {
      lock.current = false;
      if (ticket === version.current) setBusy(false);
    }
  }

  function action(path: string, message: string, extra: object = {}) {
    return (ev: FormEvent<HTMLFormElement>) => {
      ev.preventDefault();
      const form = ev.currentTarget;
      const fields: Record<string, string|number> = {};
      new FormData(form).forEach((value,key)=>{ fields[key] = key === 'score' || key === 'max_uses' || key === 'expires_hours' ? Number(value) : String(value); });
      const draft = (ev.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'draft';
      void send(draft ? path.replace(/submit$/, 'draft') : path,{...fields,...extra},
        draft ? 'Private draft saved to your school account.' : message,form);
    };
  }

  async function handlePushSync() {
    if (!identity || syncBusy) return;
    setSyncBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await pushCloudLearningSync(syncInfo?.version ?? 0, identity.user);
      setSyncInfo(saved);
      setNotice(`Cloud learning progress saved (v${saved.version}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save cloud progress.');
    } finally {
      setSyncBusy(false);
    }
  }

  async function handlePullSync() {
    if (!identity || syncBusy) return;
    setSyncBusy(true);
    setError('');
    setNotice('');
    try {
      const snap = await fetchCloudLearningSync(identity.user);
      applyCloudSnapshotToDevice(snap.payload);
      setSyncInfo({ version: snap.version, updated_at: snap.updated_at });
      setNotice(
        snap.version > 0
          ? `Restored cloud progress (v${snap.version}) to this device.`
          : 'No cloud learning progress saved yet for this account.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not restore cloud progress.');
    } finally {
      setSyncBusy(false);
    }
  }

  async function handlePublicRecovery(ev: FormEvent<HTMLFormElement>, path: string, okMessage: string) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const fields: Record<string, string> = {};
    new FormData(form).forEach((value, key) => { fields[key] = String(value); });
    setError('');
    setNotice('');
    try {
      const res = await request<{ message?: string }>(path, fields);
      form.reset();
      setNotice(res.message || okMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery request failed.');
    }
  }

  async function handleExportMyData() {
    if (!identity) return;
    setError('');
    setNotice('');
    try {
      const payload = await request<Record<string, unknown>>('privacy/export', undefined, identity.user);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `lyceum-personal-data-${identity.user}.json`;
      a.click();
      URL.revokeObjectURL(href);
      setNotice('Personal data export downloaded (.json).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export personal data.');
    }
  }

  async function handleDeleteMyAccount(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!identity) return;
    const form = ev.currentTarget;
    const fields: Record<string, string> = {};
    new FormData(form).forEach((value, key) => { fields[key] = String(value); });
    setError('');
    setNotice('');
    try {
      const res = await request<{ deleted: boolean; receipt_hash?: string; message?: string }>(
        'privacy/delete-account',
        fields,
        identity.user
      );
      form.reset();
      try { localStorage.clear(); } catch {}
      broadcast.current?.postMessage('session');
      clear();
      setNotice(
        res.message
          ? `${res.message} (Receipt: ${res.receipt_hash ?? 'recorded'})`
          : 'Your account and personal records have been deleted.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
    }
  }

  async function handleCreateInvite(ev: FormEvent<HTMLFormElement>, institutionId: number) {
    ev.preventDefault();
    if (!identity) return;
    const form = ev.currentTarget;
    const fields: Record<string, string | number> = {};
    new FormData(form).forEach((value, key) => {
      fields[key] = key === 'max_uses' || key === 'expires_hours' ? Number(value) : String(value);
    });
    setError('');
    setNotice('');
    try {
      const res = await request<{ code: string; role: string }>(`institutions/${institutionId}/invites`, fields, identity.user);
      form.reset();
      setInviteCodeOut(res.code);
      setNotice(`Invite code generated for ${res.role}: ${res.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate invite code.');
    }
  }

  return <div className={css.school} aria-busy={busy}>
    <header className={css.top}>
      <div><Link href="/">Lyceum</Link> / My school</div>
      {identity && <div className={css.row}><span>{identity.name}</span>
        <button disabled={busy} onClick={()=>void send('logout',{},'')}>Sign out of school</button></div>}
    </header>
    {error && <div role="alert" className={css.error}>{error}</div>}
    <div role="status">{busy ? 'Checking school records…' : notice}</div>
    {!identity ? !busy && <div className={css.entry}>
      <div><span className={css.kicker}>School workspace</span>
        <h1>Your class, in one place.</h1>
        <p>Open assignments, ask your teacher a private question and read feedback from any device.</p>
        <Link href="/learn">Continue studying as a guest →</Link>
      </div>
      <div className={css.stack}>
        <form className={css.card} onSubmit={action('login','')}>
          <h2>School sign in</h2>
          <p>Use the Lyceum account your school enrolled. Your school determines which classes you can open.</p>
          <label>School user ID<input name="user_id" required autoComplete="username" maxLength={150}/></label>
          <label>Password<input type="password" required name="password" autoComplete="current-password" maxLength={128}/></label>
          <button className={css.primary}>Sign in to school</button>
        </form>
        <details className={css.card}>
          <summary>Sign in with 6-digit email code (OTP)</summary>
          <form onSubmit={(ev) => void handlePublicRecovery(ev, 'otp-request', 'If email delivery is active, a 6-digit code was sent to your inbox.')}>
            <label>Email address<input type="email" name="email" required maxLength={254} placeholder="student@school.edu"/></label>
            <button>Send 6-digit code</button>
          </form>
          <form onSubmit={action('otp-verify', 'Email verified and signed in.')}>
            <label>Email address<input type="email" name="email" required maxLength={254}/></label>
            <label>6-digit code<input name="code" required pattern="\d{6}" maxLength={6} placeholder="123456"/></label>
            <button className={css.primary}>Verify code & sign in</button>
          </form>
          <p><Link href="/login?next=/school">Open Lyceum account options →</Link></p>
        </details>
        <details className={css.card}>
          <summary>Account recovery</summary>
          <form onSubmit={(ev) => void handlePublicRecovery(ev, 'recovery/request', 'Request received. Email delivery depends on your school configuration.')}>
            <label>Account email<input type="email" name="email" required maxLength={200} placeholder="student@school.edu"/></label>
            <button>Request recovery token</button>
          </form>
          <form onSubmit={(ev) => void handlePublicRecovery(ev, 'recovery/confirm', 'Password updated. Sign in with your new password.')}>
            <label>Recovery token<input name="token" required minLength={16} maxLength={200}/></label>
            <label>New password<input type="password" name="new_password" required minLength={8} maxLength={128}/></label>
            <button className={css.primary}>Reset password</button>
          </form>
        </details>
      </div>
    </div> : <fieldset disabled={busy}>
      <div className={css.row}>
        {identity.sections.length > 0 && <label>My sections
          <select value={space?.id} onChange={e=>{setNotice(''); void load(Number(e.target.value),false,identity.user);}}>
            {identity.sections.map(s=><option key={s.id} value={s.id}>
              {identity.schools.find(i=>i.id===s.institution_id)?.name} · {s.name} · {s.subject}
            </option>)}
          </select>
        </label>}
        <button onClick={()=>{setNotice('');void load(space?.id,false,identity.user);}}>Refresh</button>
      </div>
      <details className={css.card}>
        <summary>Cloud learning progress sync · {syncInfo && syncInfo.version > 0 ? `v${syncInfo.version}` : 'Not synced yet'}</summary>
        <p>Sync your Matrices recovery progress, student profile, lecture bookmarks, watch history, saved concepts and flashcards across devices.</p>
        {syncInfo?.updated_at && <p>Last synced: {new Date(syncInfo.updated_at).toLocaleString()}</p>}
        <div className={css.row}>
          <button type="button" className={css.primary} disabled={syncBusy} onClick={() => void handlePushSync()}>
            {syncBusy ? 'Syncing…' : 'Save local progress to cloud'}
          </button>
          <button type="button" disabled={syncBusy} onClick={() => void handlePullSync()}>
            Restore cloud progress
          </button>
        </div>
      </details>
      <details className={css.card}>
        <summary>Institutional onboarding & invite codes</summary>
        <form onSubmit={action('onboarding/redeem', 'Institution invite redeemed.')}>
          <label>Redeem invite code<input name="code" required maxLength={64} placeholder="LYC-XXXX-XXXX"/></label>
          <button className={css.primary}>Join institution</button>
        </form>
        <form onSubmit={action('onboarding/request', 'Institution verification request submitted for platform review.')}>
          <label>Request new institution name<input name="institution_name" required minLength={3} maxLength={140} placeholder="Telangana Model Junior College"/></label>
          <label>Board or curriculum<input name="board" required minLength={2} maxLength={100} placeholder="Telangana Intermediate (TSBIE)"/></label>
          <label>City<input name="city" required minLength={2} maxLength={80} placeholder="Hyderabad"/></label>
          <button>Submit onboarding request</button>
        </form>
        {identity.schools.filter(i => i.role === 'institution_admin').map(i => (
          <form key={'inv-' + i.id} onSubmit={(ev) => void handleCreateInvite(ev, i.id)}>
            <p>Generate invite code · <strong>{i.name}</strong></p>
            <label>Role
              <select name="role" defaultValue="student">
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </label>
            <label>Max uses<input type="number" name="max_uses" min={1} max={500} defaultValue={25} required/></label>
            <label>Expires (hours)<input type="number" name="expires_hours" min={1} max={720} defaultValue={168} required/></label>
            <button className={css.primary}>Generate invite code</button>
          </form>
        ))}
        {inviteCodeOut && <p>Latest generated invite code: <strong>{inviteCodeOut}</strong></p>}
      </details>
      <details className={css.card}>
        <summary>Privacy, data export & account deletion (GDPR / DPDP)</summary>
        <p>Download a complete copy of your account, cloud learning sync, school records and memberships, or permanently erase your account.</p>
        <div className={css.row}>
          <button type="button" onClick={() => void handleExportMyData()}>Export my data (.json)</button>
        </div>
        <form onSubmit={(ev) => void handleDeleteMyAccount(ev)}>
          <label>Type <strong>DELETE MY ACCOUNT</strong> to confirm<input name="confirm_phrase" required maxLength={64} placeholder="DELETE MY ACCOUNT"/></label>
          <label>Current password<input type="password" name="password" required maxLength={128}/></label>
          <button>Permanently delete my account</button>
        </form>
      </details>
      {!space && <div className={css.card}><h2>No assigned sections</h2>
        <p>Ask your school to confirm active membership and section enrollment for <strong>{identity.user}</strong>. Refresh after enrollment.</p></div>}
      {identity.schools.filter(i=>i.role!=='student').map(i=>
        <details key={i.id} className={css.card}><summary>Create a section · {i.name}</summary>
          <form onSubmit={action('institutions/'+i.id+'/sections','Section created.')}>
            <label>Section name<input required name="name" maxLength={90} placeholder="MPC · Section A"/></label>
            <label>Subject<input required name="subject" maxLength={80} placeholder="Mathematics"/></label>
            {i.role==='institution_admin' && <label>Assigned teacher ID<input required name="teacher" maxLength={150}/></label>}
            <button className={css.primary}>Create section</button>
          </form>
        </details>)}
      {space && section && report && <div className={css.stack} key={identity.user+':'+space.id}>
        <div><span className={css.kicker}>{teacher ? 'Teacher' : 'Student'} · {section.subject}</span><h1>{section.name}</h1></div>
        <div className={css.metrics}>
          {Object.entries({'Assigned':report.assigned,'Submitted':report.submitted,'Graded':report.graded,
            'Mean score':report.mean === null ? '—' : report.mean+'%'}).map(([key,value])=>
            <div key={key}><strong>{value}</strong>{key}</div>)}
        </div>
        <p>{report.assigned - report.submitted} awaiting submission · {report.submitted-report.graded} awaiting feedback. Only graded work counts toward the mean.</p>
        <nav className={css.row} aria-label="School tools">
          {['Assignments','Private questions',...(teacher?['Roster','Report']:[])].map(t=>
            <button key={t} aria-pressed={tab===t} onClick={()=>{setNotice('');setTab(t);}}>{t}</button>)}
        </nav>
        {tab==='Roster' && <div className={css.card}>
          <h2>Enrolled students · {space.roster.length}</h2>
          <form onSubmit={action(url+'/enroll','Student enrolled.')}>
            <label>Student ID<input name="student" required maxLength={150}/></label>
            <button className={css.primary}>Enroll student</button>
          </form>
          <p>Students gain access to all assignments in this section. Removing access preserves submitted work.</p>
          {space.roster.map(p=><div key={p.student} className={css.row}>{p.name} · {p.student}
            <button onClick={()=>{if(window.confirm('Remove section access for '+p.name+'?')) void send(url+'/remove',{student:p.student},'Section access removed.');}}>Remove</button>
          </div>)}
        </div>}
        {tab==='Report' && <div className={css.card}>
          <h2>Class report</h2>
          {space.diagnostics?.map(item=><div key={item.id} className={css.answer}>
            <strong>{item.title} · #{item.id}</strong>
            <p>Teacher key · {item.key}</p>
            <p>Correct {item.counts.correct ?? 0} · Sign mismatch {item.counts.sign ?? 0} · Product mismatch {item.counts.products ?? 0} · Sum error {item.counts.sum ?? 0} · Shape error {item.counts.shape ?? 0} · Review {item.counts.review ?? 0} · Missing {item.missing}</p>
            <p>First mismatch only. Check the working before grading.</p>
            {(item.counts.sign ?? 0)>0 && <p>Five-minute warm-up · Predict both signs before multiplying. Move the negative to the other position and try again.</p>}
          </div>)}
          {space.roster.length===0 && <p>Enroll a student to start the report.</p>}
          {space.roster.map(p=>{
            const work = space.work.filter(w=>w.student===p.student);
            const marks = work.filter(w=>w.score!==null);
            return <div className={css.answer} key={p.student}><strong>{p.name} · {p.student}</strong>
              <p>{work.length}/{space.tasks.length} submitted · {marks.length} graded · {marks.length ?
                (marks.reduce((n,w)=>n+w.score!,0)/marks.length).toFixed(1)+'% mean' : 'No scores yet'}</p></div>;
          })}
        </div>}
        {tab==='Assignments' && <>
          {teacher && space.templates?.length>0 && <details className={css.card}>
            <summary>Matrices · ready-to-review activities</summary>
            <p>Preview the wording and check the language before publishing. Use A first. Assign B manually two days later. These are practice prompts, not certified assessments.</p>
            <MatrixPublisher key={space.id+':'+space.tasks.length} space={space}
              publish={body=>void send(url+'/tasks',body,'Activity published.')}/>
          </details>}
          {teacher && <form className={css.card} onSubmit={action(url+'/tasks','Assignment published.')}>
            <h2>New assignment</h2>
            <label>Assignment title<input name="title" required maxLength={140}/></label>
            <label>Instructions<textarea name="prompt" required maxLength={4000}/></label>
            <button className={css.primary}>Publish assignment</button>
          </form>}
          {!space.tasks.length && <p>No assignments published yet.</p>}
          {space.tasks.map(task=>{
            const draft = space.drafts.find(d=>d.task_id===task.id);
            const submitted = space.work.filter(w=>w.task_id===task.id);
            const path = url+'/tasks/'+task.id;
            return <article className={css.card} key={task.id}>
              <h2>{task.title}</h2><p>{task.prompt}</p>
              {teacher && <strong>{submitted.length}/{space.roster.length} submitted</strong>}
              {!teacher && !submitted.length && <form onSubmit={action(path+'/submit','Answer submitted.',{version:draft?.version ?? 0})}>
                <label>Your answer<textarea key={draft?.version ?? 0} name="answer" required maxLength={8000} defaultValue={draft?.answer ?? ''}/></label>
                <p>{draft ? 'A draft is saved. ' : ''}Save before leaving to continue on another device. Your teacher sees only the final submission.</p>
                <div className={css.row}><button value="draft">Save draft</button>
                  <button className={css.primary} value="submit">Submit answer</button></div>
                <p>Check your work before submitting. You can submit once.</p>
              </form>}
              {submitted.map(w=><div key={w.student} className={css.answer}>
                <strong>{teacher ? w.student : 'Your submission'}</strong><p>{w.answer}</p>
                {w.score!==null ? <><strong>Score · {w.score}/100</strong><p>{w.feedback}</p></> :
                  teacher ? <form onSubmit={action(path+'/grade','Feedback returned.',{student:w.student})}>
                    <label>Score out of 100<input type="number" min={0} max={100} required name="score"/></label>
                    <label>Feedback<textarea name="feedback" required maxLength={2500}/></label>
                    <button className={css.primary}>Return grade</button>
                  </form> : <span>Awaiting teacher feedback</span>}
              </div>)}
            </article>;
          })}
        </>}
        {tab==='Private questions' && <>
          {!teacher && <form className={css.card} onSubmit={action(url+'/questions','Question sent to your teacher.')}>
            <label>Ask your teacher<textarea name="text" required maxLength={1500}/></label>
            <button className={css.primary}>Send question</button>
          </form>}
          {!space.questions.length && <p>No questions yet.</p>}
          {space.questions.map(q=><article className={css.card} key={q.id}>
            <strong>{teacher?q.student:'Your question'}</strong><p>{q.question}</p>
            {q.reply ? <div className={css.answer}><strong>Teacher reply</strong><p>{q.reply}</p></div> :
              teacher ? <form onSubmit={action(url+'/questions/'+q.id+'/reply','Reply sent.')}>
                <label>Your reply<textarea name="text" required maxLength={1500}/></label>
                <button className={css.primary}>Send reply</button>
              </form> : <span>Waiting for a reply</span>}
          </article>)}
        </>}
      </div>}
    </fieldset>}
  </div>;
}


function MatrixPublisher({space,publish}:{space:Workspace;publish:(body:{title:string;prompt:string})=>void}) {
  const [index,setIndex]=useState(0);
  const item=space.templates[index];
  const exists=space.tasks.some(t=>t.title===item.title && t.prompt===item.prompt);
  return <form key={index} onSubmit={e=>{
    e.preventDefault();
    if (!exists) publish({title:item.title,prompt:item.prompt});
  }}>
    <label>Activity and language
      <select value={index} onChange={e=>setIndex(Number(e.target.value))}>
        {space.templates.map((v,i)=><option key={v.title} value={i}>{v.form} · {v.language}</option>)}
      </select>
    </label>
    <strong>{item.title}</strong>
    <p lang={item.language==='Español'?'es':item.language==='Roman Hindi'?'hi-Latn':'en'}>{item.prompt}</p>
    {exists ? <p>Already published in this section.</p> : <>
      <label className={css.review}><input type="checkbox" required/>I checked the question and language for my class.</label>
      <button className={css.primary}>Assign to section</button>
    </>}
  </form>;
}
