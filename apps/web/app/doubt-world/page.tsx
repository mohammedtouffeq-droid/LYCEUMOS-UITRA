'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ui from '../home.module.css';
import { isClientDemoModeFlagged } from '../../lib/localDemoGuard';
import LearningContextBar from '../../components/LearningContextBar';
import {
  findSimilarDoubts,
  loadLocalDoubtActor,
  loadSavedDoubtIds,
  saveLocalDoubtActor,
  toggleSavedDoubtId,
  validateDoubtImageFile,
  type DoubtActor,
  type DoubtAnswer,
  type DoubtQuestion,
  type DoubtRole,
} from '../../lib/doubtWorldClient';
import { RESOURCE_REGISTRY } from '../../lib/resourceRegistry';
import { generateGroundedTutorReply } from '../../lib/tutorKnowledgeEngine';
import { addFlashcardToDeck, logStudyActivity } from '../../lib/masteryStore';
import { buildContextHref, loadStudentProfile } from '../../lib/studentProfile';

const SUBJECT_OPTIONS = ['All', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'];
const CURRICULUM_OPTIONS = [
  'All',
  'Telangana Intermediate (TSBIE) — MPC',
  'Telangana SSC (BSE Telangana)',
  'CBSE (NCERT)',
];
const GRADE_OPTIONS = ['All', 'Class 10', 'First Year', 'Second Year', 'Class 11–12'];

export default function AdvancedDoubtWorldPage() {
  const [tutorHref, setTutorHref] = useState('/tutor');
  if (isClientDemoModeFlagged()) return <DoubtDemo />;
  return (
    <div className={ui.home}>
      <LearningContextBar currentModule="doubt-world" onContextReady={ctx => setTutorHref(buildContextHref('/tutor', ctx))} />
      <header>
        <h1>Doubt World</h1>
        <p>Stuck on a step? Ask for a hint or bring your question to class.</p>
      </header>
      <section className={ui.lesson}>
        <h2>Work through it</h2>
        <p>Open your current topic in Tutor. Share the step you tried and ask for a hint before checking the answer.</p>
        <div className={ui.actions}>
          <Link className={ui.setup} href={tutorHref}>Ask Tutor</Link>
          <Link href="/learn">Review a lesson</Link>
        </div>
      </section>
      <section>
        <h2>Ask your school</h2>
        <p>Class discussions require a connected school account. If your school is offline, you can still use Tutor.</p>
        <div className={ui.actions}>
          <Link href="/school">School sign-in</Link>
          <Link href="/arena">Open discussions</Link>
        </div>
      </section>
    </div>
  );
}

function DoubtDemo() {
  const [actor, setActor] = useState<DoubtActor | null>(null);
  const [loginName, setLoginName] = useState('');
  const [loginRole, setLoginRole] = useState<DoubtRole>('student');
  const [loginInst, setLoginInst] = useState('ts-demo-college');

  const [doubts, setDoubts] = useState<DoubtQuestion[]>([]);
  const [persistenceMode, setPersistenceMode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [noticeMsg, setNoticeMsg] = useState<string>('');
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Discovery filters
  const [tab, setTab] = useState<'latest' | 'unanswered' | 'resolved' | 'mine' | 'saved'>('latest');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [chapterFilter, setChapterFilter] = useState<string>('');
  const [curriculumFilter, setCurriculumFilter] = useState<string>('All');
  const [gradeFilter, setGradeFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Composer state
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [attemptedSolution, setAttemptedSolution] = useState<string>('');
  const [subject, setSubject] = useState<string>('Mathematics');
  const [chapter, setChapter] = useState<string>('Matrices');
  const [curriculum, setCurriculum] = useState<string>('Telangana Intermediate (TSBIE) — MPC');
  const [grade, setGrade] = useState<string>('First Year');
  const [lectureId, setLectureId] = useState<string>('');
  const [lectureTimestamp, setLectureTimestamp] = useState<string>('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);

  // Selected doubt & collaboration state
  const [activeDoubtId, setActiveDoubtId] = useState<string | null>(null);
  const [answerBody, setAnswerBody] = useState<string>('');
  const [answerStepsText, setAnswerStepsText] = useState<string>('');
  const [followUpInputs, setFollowUpInputs] = useState<Record<string, string>>({});
  const [reportTarget, setReportTarget] = useState<{ doubtId: string; answerId?: string } | null>(null);
  const [reportReason, setReportReason] = useState<string>('');

  // AI Hint Assistance state (hint first, never fabricated verification)
  const [aiAssist, setAiAssist] = useState<{ mode: 'hint' | 'step-by-step'; text: string; label: string } | null>(null);

  useEffect(() => {
    setSavedIds(loadSavedDoubtIds());
    const existingActor = loadLocalDoubtActor();
    if (existingActor) {
      setActor(existingActor);
    }
    const profile = loadStudentProfile();
    if (profile) {
      if (profile.board) setCurriculum(profile.board);
      if (profile.gradeOrYear) setGrade(profile.gradeOrYear);
      if (profile.subjects[0]) setSubject(profile.subjects[0]);
    }
  }, []);

  function actorHeaders(a: DoubtActor): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'x-lyceum-actor-id': a.actorId,
      'x-lyceum-actor-name': a.displayName,
      'x-lyceum-actor-role': a.role,
      'x-lyceum-institution-id': a.institutionId,
      'x-lyceum-institution-name': a.institutionName,
    };
  }

  async function fetchDoubts(currentActor: DoubtActor | null = actor) {
    if (!currentActor) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/doubts', {
        headers: actorHeaders(currentActor),
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not load doubts.');
      } else {
        setDoubts(Array.isArray(data.doubts) ? data.doubts : []);
        setPersistenceMode(String(data.persistenceMode || 'isolated-local-server'));
      }
    } catch {
      setErrorMsg('Unable to reach local doubt server.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (actor) fetchDoubts(actor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor]);

  function handleJoinSession(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = loginName.trim();
    const cleanInst = loginInst.trim() || 'ts-demo-college';
    if (cleanName.length < 2) {
      setErrorMsg('Enter a display name (at least 2 characters).');
      return;
    }
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const nextActor: DoubtActor = {
      actorId: `${loginRole}-${slug}-${cleanInst}`,
      displayName: cleanName,
      role: loginRole,
      institutionId: cleanInst,
      institutionName: cleanInst,
    };
    saveLocalDoubtActor(nextActor);
    setActor(nextActor);
    setErrorMsg('');
  }

  function handleSignOutSession() {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('lyceum_doubt_actor_v1');
      } catch {}
    }
    setActor(null);
    setDoubts([]);
    setActiveDoubtId(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateDoubtImageFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(typeof reader.result === 'string' ? reader.result : null);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  }

  async function handlePublishDoubt() {
    if (!actor) return;
    setErrorMsg('');
    const lec = RESOURCE_REGISTRY.find(r => r.id === lectureId);
    const res = await fetch('/api/doubts', {
      method: 'POST',
      headers: actorHeaders(actor),
      body: JSON.stringify({
        action: 'create_doubt',
        title,
        description,
        attemptedSolution,
        subject,
        chapter,
        curriculum,
        grade,
        lectureId: lec?.id || '',
        lectureTitle: lec?.title || '',
        lectureTimestamp,
        imageDataUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Could not publish doubt.');
      return;
    }
    setDoubts(prev => [data.doubt, ...prev]);
    setActiveDoubtId(data.doubt.id);
    setComposerOpen(false);
    setPreviewMode(false);
    setTitle('');
    setDescription('');
    setAttemptedSolution('');
    setLectureId('');
    setLectureTimestamp('');
    setImageDataUrl(null);
    setNoticeMsg('Doubt published to your private institution workspace.');
    logStudyActivity('Doubt Clinic', `Posted doubt: ${data.doubt.title.slice(0, 50)}`);
  }

  async function runDoubtAction(payload: Record<string, unknown>, successText?: string) {
    if (!actor) return null;
    setErrorMsg('');
    const res = await fetch('/api/doubts', {
      method: 'POST',
      headers: actorHeaders(actor),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Action failed.');
      return null;
    }
    if (data.doubt) {
      setDoubts(prev => prev.map(d => (d.id === data.doubt.id ? data.doubt : d)));
    }
    if (data.deleted && data.doubtId) {
      setDoubts(prev => prev.filter(d => d.id !== data.doubtId));
      setActiveDoubtId(null);
    }
    if (successText) setNoticeMsg(successText);
    return data;
  }

  async function handleSubmitAnswer(e: React.FormEvent, doubtId: string) {
    e.preventDefault();
    const steps = answerStepsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const ok = await runDoubtAction(
      { action: 'add_answer', doubtId, body: answerBody, steps },
      'Answer posted.'
    );
    if (ok) {
      setAnswerBody('');
      setAnswerStepsText('');
      logStudyActivity('Doubt Clinic', 'Contributed a step-by-step doubt solution');
    }
  }

  function handleRequestAiAssistance(doubt: DoubtQuestion, mode: 'hint' | 'step-by-step') {
    const reply = generateGroundedTutorReply({
      query: `${doubt.title} ${doubt.description}`,
      mode,
      language: 'English',
      curriculumLabel: `${doubt.curriculum} · ${doubt.grade}`,
    });
    setAiAssist({
      mode,
      text: reply.answer,
      label:
        mode === 'hint'
          ? 'AI Hint Assistance (Automated · Answer Withheld · Not Educator-Verified)'
          : 'AI Step-by-Step Assistance (Automated · Not Educator-Verified)',
    });
  }

  function handleSaveForRevision(doubt: DoubtQuestion, answer?: DoubtAnswer) {
    addFlashcardToDeck(
      doubt.subject,
      `${doubt.chapter}: ${doubt.title}`,
      answer ? `${answer.body}${answer.steps.length ? `\nSteps: ${answer.steps.join(' -> ')}` : ''}` : doubt.description
    );
    setNoticeMsg('Saved doubt and solution as an SM-2 revision flashcard.');
  }

  const similarDoubts = useMemo(() => findSimilarDoubts(title, doubts), [title, doubts]);

  const filteredDoubts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const ch = chapterFilter.trim().toLowerCase();
    return doubts.filter(d => {
      if (tab === 'unanswered' && d.answers.length > 0) return false;
      if (tab === 'resolved' && d.status !== 'resolved') return false;
      if (tab === 'mine' && d.authorId !== actor?.actorId) return false;
      if (tab === 'saved' && !savedIds.includes(d.id)) return false;
      if (subjectFilter !== 'All' && d.subject !== subjectFilter) return false;
      if (curriculumFilter !== 'All' && d.curriculum !== curriculumFilter) return false;
      if (gradeFilter !== 'All' && d.grade !== gradeFilter) return false;
      if (ch && !d.chapter.toLowerCase().includes(ch)) return false;
      if (q && !`${d.title} ${d.description} ${d.subject} ${d.chapter}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [doubts, tab, actor, savedIds, subjectFilter, curriculumFilter, gradeFilter, chapterFilter, searchQuery]);

  const activeDoubt = useMemo(
    () => doubts.find(d => d.id === activeDoubtId) || null,
    [doubts, activeDoubtId]
  );

  const cardStyle: React.CSSProperties = {
    padding: '18px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '12px',
  };

  const btnStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-primary)',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'none',
  };

  const primaryBtnStyle: React.CSSProperties = {
    ...btnStyle,
    border: '1px solid var(--text-primary)',
    background: 'var(--text-primary)',
    color: 'var(--bg-primary)',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 11px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    fontSize: '13px',
  };

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '1120px',
        margin: '0 auto',
        padding: '20px 16px 96px',
        display: 'grid',
        gap: '16px',
      }}
    >
      <LearningContextBar
        currentModule="doubt-world"
        onContextReady={ctx => {
          if (ctx.subject && SUBJECT_OPTIONS.includes(ctx.subject)) setSubject(ctx.subject);
          if (ctx.chapter) setChapter(ctx.chapter);
        }}
      />

      {/* Header */}
      <header style={cardStyle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <p style={{ margin: '0 0 4px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Local demo • fictional accounts • temporary data ·{' '}
              {persistenceMode === 'isolated-local-server' ? 'Local Server Persistence' : 'Sign In Required'}
            </p>
            <h1 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: 700 }}>Lyceum Doubt World</h1>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Ask curriculum-linked academic doubts, share your attempted steps, get AI hints before full solutions, and
              collaborate safely within your institution (no public contact exposure or stranger messaging).{' '}
              <Link href="/school" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                Open Teacher &amp; Section A Demo
              </Link>
            </p>
          </div>
          {actor && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {actor.displayName} ({actor.role}) · {actor.institutionName}
              </span>
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(prev => !prev);
                  setAiAssist(null);
                }}
                data-testid="doubt-open-composer-btn"
                style={primaryBtnStyle}
              >
                {composerOpen ? 'Close Composer' : 'Ask a Doubt'}
              </button>
              <button type="button" onClick={handleSignOutSession} data-testid="doubt-signout-btn" style={btnStyle}>
                Switch Account
              </button>
            </div>
          )}
        </div>
      </header>

      {errorMsg && (
        <div role="alert" data-testid="doubt-error-banner" style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #ef4444', background: 'rgba(239,68,68,0.1)', fontSize: '13px' }}>
          {errorMsg}
        </div>
      )}

      {noticeMsg && (
        <div role="status" data-testid="doubt-notice-banner" style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', fontSize: '13px' }}>
          {noticeMsg}
        </div>
      )}

      {/* Session Sign-In Gate (Required — Never Bypasses Auth) */}
      {!actor ? (
        <section aria-label="Institution session sign in" data-testid="doubt-auth-gate" style={{ ...cardStyle, maxWidth: '520px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Sign in to Your Institution Doubt Room</h2>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
            Discussions are private to your institution by default. No email, phone number, or public contact profile is shared.
          </p>
          <form onSubmit={handleJoinSession} style={{ display: 'grid', gap: '10px' }}>
            <input
              type="text"
              value={loginName}
              onChange={e => setLoginName(e.target.value)}
              placeholder="Display name (e.g., Aarav S. or Ms. Rao)"
              aria-label="Display name"
              data-testid="doubt-login-name"
              style={inputStyle}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <select
                value={loginRole}
                onChange={e => setLoginRole(e.target.value as DoubtRole)}
                aria-label="Account role"
                data-testid="doubt-login-role"
                style={inputStyle}
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher (Authorized Verifier)</option>
              </select>
              <input
                type="text"
                value={loginInst}
                onChange={e => setLoginInst(e.target.value)}
                placeholder="Institution code"
                aria-label="Institution code"
                data-testid="doubt-login-inst"
                style={inputStyle}
              />
            </div>
            <button type="submit" data-testid="doubt-login-submit" style={primaryBtnStyle}>
              Enter Institution Doubt World
            </button>
          </form>
        </section>
      ) : (
        <>
          {/* Ask a Doubt Composer */}
          {composerOpen && (
            <section aria-label="Ask a doubt composer" data-testid="doubt-composer" style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Ask an Academic Doubt</h2>
                <button
                  type="button"
                  onClick={() => setPreviewMode(p => !p)}
                  data-testid="doubt-preview-toggle"
                  style={btnStyle}
                >
                  {previewMode ? 'Back to Edit' : 'Preview Before Publishing'}
                </button>
              </div>

              {previewMode ? (
                <div data-testid="doubt-preview-card" style={{ padding: '14px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'grid', gap: '8px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    PREVIEW · {curriculum} · {grade} · {subject} · {chapter} · Institution-Private
                  </span>
                  <h3 style={{ margin: 0, fontSize: '17px' }}>{title || '(Untitled question)'}</h3>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13px' }}>{description}</pre>
                  {attemptedSolution && (
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      <strong>My Attempt:</strong> {attemptedSolution}
                    </div>
                  )}
                  {lectureId && (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Linked Lecture: {RESOURCE_REGISTRY.find(r => r.id === lectureId)?.title} {lectureTimestamp ? `@ ${lectureTimestamp}` : ''}
                    </div>
                  )}
                  <div>
                    <button type="button" onClick={handlePublishDoubt} data-testid="doubt-publish-btn" style={primaryBtnStyle}>
                      Publish Doubt
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Question title (e.g., How to find inverse of [[1,2],[3,4]]?)"
                    data-testid="doubt-title-input"
                    style={inputStyle}
                  />

                  {similarDoubts.length > 0 && (
                    <div data-testid="similar-doubts-box" style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-primary)', fontSize: '12px' }}>
                      <strong>Similar existing doubts in your institution:</strong>
                      <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                        {similarDoubts.map(sd => (
                          <li key={sd.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDoubtId(sd.id);
                                setComposerOpen(false);
                              }}
                              style={{ background: 'transparent', border: 0, color: 'var(--text-primary)', textDecoration: 'underline', cursor: 'pointer', padding: 0, fontSize: '12px' }}
                            >
                              {sd.title} ({sd.status})
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Describe your question clearly (supports math notation like [[1,2],[3,4]], x² - 5x + 6 = 0)..."
                    data-testid="doubt-desc-input"
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />

                  <textarea
                    value={attemptedSolution}
                    onChange={e => setAttemptedSolution(e.target.value)}
                    rows={2}
                    placeholder="Your attempted solution / where you got stuck (recommended)..."
                    data-testid="doubt-attempt-input"
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
                    <select value={subject} onChange={e => setSubject(e.target.value)} aria-label="Subject" style={inputStyle}>
                      {SUBJECT_OPTIONS.filter(s => s !== 'All').map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input type="text" value={chapter} onChange={e => setChapter(e.target.value)} placeholder="Chapter" aria-label="Chapter" style={inputStyle} />
                    <select value={curriculum} onChange={e => setCurriculum(e.target.value)} aria-label="Curriculum" style={inputStyle}>
                      {CURRICULUM_OPTIONS.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select value={grade} onChange={e => setGrade(e.target.value)} aria-label="Grade" style={inputStyle}>
                      {GRADE_OPTIONS.filter(g => g !== 'All').map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                    <select value={lectureId} onChange={e => setLectureId(e.target.value)} aria-label="Relevant lecture" style={inputStyle}>
                      <option value="">Link a lecture (optional)</option>
                      {RESOURCE_REGISTRY.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.subject}: {r.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={lectureTimestamp}
                      onChange={e => setLectureTimestamp(e.target.value)}
                      placeholder="Lecture timestamp (e.g., 04:20)"
                      aria-label="Lecture timestamp"
                      style={inputStyle}
                    />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      aria-label="Attach question image"
                      style={{ ...inputStyle, padding: '6px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button type="button" onClick={handlePublishDoubt} data-testid="doubt-publish-btn" style={primaryBtnStyle}>
                      Publish Doubt
                    </button>
                    <button type="button" onClick={() => setPreviewMode(true)} style={btnStyle}>
                      Preview
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Discovery Controls */}
          <section style={cardStyle}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {([
                  ['latest', `Latest (${doubts.length})`],
                  ['unanswered', 'Unanswered'],
                  ['resolved', 'Resolved'],
                  ['mine', 'My Doubts'],
                  ['saved', `Saved (${savedIds.length})`],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    data-testid={`doubt-tab-${key}`}
                    onClick={() => setTab(key)}
                    style={tab === key ? primaryBtnStyle : btnStyle}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search doubts, chapters, formulas..."
                aria-label="Search doubts"
                data-testid="doubt-search-input"
                style={{ ...inputStyle, maxWidth: '260px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
              <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)} aria-label="Filter subject" style={inputStyle}>
                {SUBJECT_OPTIONS.map(s => <option key={s} value={s}>Subject: {s}</option>)}
              </select>
              <input type="text" value={chapterFilter} onChange={e => setChapterFilter(e.target.value)} placeholder="Filter chapter..." aria-label="Filter chapter" style={inputStyle} />
              <select value={curriculumFilter} onChange={e => setCurriculumFilter(e.target.value)} aria-label="Filter curriculum" style={inputStyle}>
                {CURRICULUM_OPTIONS.map(c => <option key={c} value={c}>Curriculum: {c}</option>)}
              </select>
              <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)} aria-label="Filter grade" style={inputStyle}>
                {GRADE_OPTIONS.map(g => <option key={g} value={g}>Grade: {g}</option>)}
              </select>
            </div>
          </section>

          {/* Feed + Selected Detail */}
          <div style={{ display: 'grid', gridTemplateColumns: activeDoubt ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', gap: '16px', alignItems: 'start' }}>
            <section aria-label="Doubt feed" data-testid="doubt-feed" style={{ display: 'grid', gap: '10px' }}>
              {loading ? (
                <div style={cardStyle}>Loading institution doubts...</div>
              ) : filteredDoubts.length === 0 ? (
                <div style={cardStyle} data-testid="doubt-empty-state">
                  <strong>No doubts match this filter yet.</strong>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                    Lyceum does not display fabricated users or fake Q&amp;A activity. Click &ldquo;Ask a Doubt&rdquo; to post a real question.
                  </p>
                </div>
              ) : (
                filteredDoubts.map(d => {
                  const isSaved = savedIds.includes(d.id);
                  return (
                    <article
                      key={d.id}
                      data-testid={`doubt-card-${d.id}`}
                      style={{
                        ...cardStyle,
                        border: activeDoubtId === d.id ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {d.subject} · {d.chapter} · {d.grade}
                        </span>
                        <span
                          data-testid={`doubt-status-${d.id}`}
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            border: '1px solid var(--border)',
                          }}
                        >
                          {d.status === 'resolved' ? 'Resolved' : 'Open'} · {d.answers.length} answer{d.answers.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{d.title}</h3>
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>{d.description}</p>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        Asked by {d.authorName} ({d.authorRole}) · Private to {d.institutionId}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDoubtId(d.id);
                            setAiAssist(null);
                          }}
                          data-testid={`open-doubt-${d.id}`}
                          style={primaryBtnStyle}
                        >
                          Open Discussion
                        </button>
                        <button
                          type="button"
                          onClick={() => setSavedIds(toggleSavedDoubtId(d.id))}
                          style={btnStyle}
                        >
                          {isSaved ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </section>

            {/* Active Doubt Discussion */}
            {activeDoubt && (
              <section aria-label="Doubt discussion" data-testid="doubt-detail" style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {activeDoubt.curriculum} · {activeDoubt.subject} · {activeDoubt.chapter}
                    </span>
                    <h2 style={{ margin: '4px 0 0', fontSize: '19px', fontWeight: 700 }}>{activeDoubt.title}</h2>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {activeDoubt.authorId === actor.actorId && (
                      <button
                        type="button"
                        onClick={() => runDoubtAction({ action: 'delete_doubt', doubtId: activeDoubt.id }, 'Doubt deleted.')}
                        style={btnStyle}
                      >
                        Delete
                      </button>
                    )}
                    <button type="button" onClick={() => setActiveDoubtId(null)} style={btnStyle}>
                      Close
                    </button>
                  </div>
                </div>

                <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13.5px', lineHeight: 1.55 }}>
                  {activeDoubt.description}
                </pre>

                {activeDoubt.attemptedSolution && (
                  <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-primary)', fontSize: '12.5px' }}>
                    <strong>Student&apos;s Attempted Solution:</strong> {activeDoubt.attemptedSolution}
                  </div>
                )}

                {activeDoubt.lectureTitle && (
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Linked Lecture: <strong>{activeDoubt.lectureTitle}</strong>{' '}
                    {activeDoubt.lectureTimestamp ? `@ ${activeDoubt.lectureTimestamp}` : ''} ·{' '}
                    <Link href="/learn" style={{ color: 'var(--text-primary)' }}>Open Learn</Link>
                  </div>
                )}

                {/* AI Doubt Assistance (Hint First!) */}
                <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'grid', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <strong style={{ fontSize: '13px' }}>AI Doubt Assistance (Hint First)</strong>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleRequestAiAssistance(activeDoubt, 'hint')}
                        data-testid="doubt-ai-hint-btn"
                        style={btnStyle}
                      >
                        Get AI Hint
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestAiAssistance(activeDoubt, 'step-by-step')}
                        style={btnStyle}
                      >
                        Show Full AI Steps
                      </button>
                      <Link
                        href={buildContextHref('/tutor', {
                          subject: activeDoubt.subject,
                          chapter: activeDoubt.chapter,
                          curriculumLabel: activeDoubt.curriculum,
                        })}
                        style={btnStyle}
                      >
                        Open in Tutor
                      </Link>
                    </div>
                  </div>
                  {aiAssist && (
                    <div data-testid="doubt-ai-assist-output" style={{ fontSize: '12.5px', display: 'grid', gap: '4px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>{aiAssist.label}</span>
                      <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: 'var(--text-secondary)' }}>
                        {aiAssist.text}
                      </pre>
                    </div>
                  )}
                </div>

                {/* Answers List */}
                <div style={{ display: 'grid', gap: '10px' }} data-testid="doubt-answers-list">
                  <strong style={{ fontSize: '14px' }}>Answers ({activeDoubt.answers.length})</strong>
                  {activeDoubt.answers.map(ans => {
                    const isAccepted = activeDoubt.acceptedAnswerId === ans.id;
                    return (
                      <div
                        key={ans.id}
                        data-testid={`answer-card-${ans.id}`}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: isAccepted ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                          background: 'var(--bg-primary)',
                          display: 'grid',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', fontSize: '12px' }}>
                          <strong>
                            {ans.authorName} ({ans.authorRole})
                          </strong>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {isAccepted && <span data-testid="accepted-solution-badge" style={{ fontWeight: 700 }}>Accepted Solution</span>}
                            {ans.teacherReviewed && (
                              <span data-testid="teacher-reviewed-badge" style={{ fontWeight: 700 }}>
                                Teacher-Reviewed ({ans.teacherReviewerName})
                              </span>
                            )}
                          </div>
                        </div>

                        <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13px' }}>{ans.body}</pre>
                        {ans.steps.length > 0 && (
                          <ol style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                            {ans.steps.map((st, idx) => <li key={idx}>{st}</li>)}
                          </ol>
                        )}

                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => runDoubtAction({ action: 'vote_helpful', doubtId: activeDoubt.id, answerId: ans.id })}
                            data-testid={`vote-answer-${ans.id}`}
                            style={btnStyle}
                          >
                            Helpful ({ans.helpfulVoterIds.length})
                          </button>

                          {activeDoubt.authorId === actor.actorId && !isAccepted && (
                            <button
                              type="button"
                              onClick={() => runDoubtAction({ action: 'accept_answer', doubtId: activeDoubt.id, answerId: ans.id }, 'Solution accepted and doubt marked resolved.')}
                              data-testid={`accept-answer-${ans.id}`}
                              style={primaryBtnStyle}
                            >
                              Accept Solution
                            </button>
                          )}

                          {actor.role === 'teacher' && !ans.teacherReviewed && (
                            <button
                              type="button"
                              onClick={() => runDoubtAction({ action: 'teacher_verify', doubtId: activeDoubt.id, answerId: ans.id }, 'Answer marked Teacher-Reviewed.')}
                              data-testid={`teacher-verify-${ans.id}`}
                              style={btnStyle}
                            >
                              Verify as Teacher
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleSaveForRevision(activeDoubt, ans)}
                            style={btnStyle}
                          >
                            Save for Revision
                          </button>

                          <button
                            type="button"
                            onClick={() => setReportTarget({ doubtId: activeDoubt.id, answerId: ans.id })}
                            data-testid={`report-answer-${ans.id}`}
                            style={btnStyle}
                          >
                            Report ({ans.reportsCount})
                          </button>
                        </div>

                        {/* Follow-ups */}
                        {ans.followUps.length > 0 && (
                          <div style={{ paddingLeft: '12px', borderLeft: '2px solid var(--border)', display: 'grid', gap: '4px', fontSize: '12px' }}>
                            {ans.followUps.map(fu => (
                              <div key={fu.id}>
                                <strong>{fu.authorName}:</strong> {fu.text}
                              </div>
                            ))}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <input
                            type="text"
                            value={followUpInputs[ans.id] || ''}
                            onChange={e => setFollowUpInputs(prev => ({ ...prev, [ans.id]: e.target.value }))}
                            placeholder="Ask a follow-up question..."
                            style={{ ...inputStyle, padding: '6px 8px', fontSize: '12px' }}
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await runDoubtAction({
                                action: 'add_followup',
                                doubtId: activeDoubt.id,
                                answerId: ans.id,
                                text: followUpInputs[ans.id] || '',
                              });
                              if (ok) setFollowUpInputs(prev => ({ ...prev, [ans.id]: '' }));
                            }}
                            style={{ ...btnStyle, padding: '6px 10px', fontSize: '12px' }}
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Report Inline Box */}
                {reportTarget && (
                  <div data-testid="doubt-report-box" style={{ padding: '12px', borderRadius: '10px', border: '1px solid #ef4444', background: 'var(--bg-primary)', display: 'grid', gap: '8px' }}>
                    <strong style={{ fontSize: '13px' }}>Report Incorrect or Inappropriate Content</strong>
                    <input
                      type="text"
                      value={reportReason}
                      onChange={e => setReportReason(e.target.value)}
                      placeholder="Describe the mathematical error or concern..."
                      data-testid="doubt-report-reason"
                      style={inputStyle}
                    />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await runDoubtAction(
                            { action: 'report', doubtId: reportTarget.doubtId, answerId: reportTarget.answerId, reason: reportReason },
                            'Report submitted for institution moderation.'
                          );
                          if (ok) {
                            setReportTarget(null);
                            setReportReason('');
                          }
                        }}
                        data-testid="doubt-report-submit"
                        style={primaryBtnStyle}
                      >
                        Submit Report
                      </button>
                      <button type="button" onClick={() => setReportTarget(null)} style={btnStyle}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Write Answer Composer */}
                <form onSubmit={e => handleSubmitAnswer(e, activeDoubt.id)} style={{ display: 'grid', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: '14px' }}>Write an Answer</strong>
                  <textarea
                    value={answerBody}
                    onChange={e => setAnswerBody(e.target.value)}
                    rows={3}
                    placeholder="Explain the solution clearly..."
                    data-testid="doubt-answer-input"
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                  <textarea
                    value={answerStepsText}
                    onChange={e => setAnswerStepsText(e.target.value)}
                    rows={2}
                    placeholder="Optional step-by-step lines (one step per line)..."
                    data-testid="doubt-answer-steps-input"
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                  <div>
                    <button type="submit" data-testid="doubt-answer-submit" style={primaryBtnStyle}>
                      Post Answer
                    </button>
                  </div>
                </form>
              </section>
            )}
          </div>
        </>
      )}
    </main>
  );
}
