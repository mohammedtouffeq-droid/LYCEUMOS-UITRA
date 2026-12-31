'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ui from '../home.module.css';
import { isClientDemoModeFlagged } from '../../lib/localDemoGuard';
import { TransferPractice, TransferReport } from '../../components/TransferReview';
import type { TransferView, classEvidence } from '../../lib/transferReview';
import {
  DEMO_SECTIONS,
  type ClassroomStageId,
  type DemoPersona,
} from '../../lib/matricesClassroomActivity';
import { LOCAL_DEMO_NOTICE, LOCAL_DEMO_STORAGE_DISCLAIMER } from '../../lib/localDemoGuard';
import { generateGroundedTutorReply } from '../../lib/tutorKnowledgeEngine';
import type { DoubtQuestion } from '../../lib/doubtWorldClient';

const PERSONA_STORAGE_KEY = 'lyceum_classroom_demo_persona_v1';

interface ApiActivityStage {
  id: ClassroomStageId;
  title: string;
  stageLabel: string;
  learnerPrompt: string;
  teacherKey?: string;
  isIndependentExit?: boolean;
  isFollowUp48h?: boolean;
  isClassDoubt?: boolean;
}

interface ClassroomApiState {
  demoMode: boolean;
  demoNotice: string;
  storageNotice: string;
  institutionId: string;
  institutionName: string;
  sectionId: string;
  sectionName: string;
  actor: DemoPersona;
  published: boolean;
  publishedAt: string | null;
  publishedBy: string | null;
  activity: {
    id: string;
    title: string;
    curriculum: string;
    subject: string;
    chapter: string;
    lessonTitle: string;
    objective: string;
    stages: ApiActivityStage[];
  };
  myProgress: any | null;
  transfer: TransferView | null;
  teacherReport: {
    transfer: ReturnType<typeof classEvidence>;
    assigned: number;
    started: number;
    missing: number;
    assisted: number;
    independentSubmitted: number;
    independentCorrect: number;
    pendingReview: number;
    confirmedSignErrors: number;
    ambiguousExitChecks: number;
    followup48hAttempted: number;
    suggestedReteach: string;
    reteachEvidence: string[];
    anonymizedRows: Array<{
      anonymousId: string;
      status: string;
      firstGuidedResult: string;
      assistanceRequested: string;
      independentExitResult: string;
      reviewStatus: string;
      followup48hStatus: string;
    }>;
  } | null;
  teacherRosterProgress: any[] | null;
}

function makeSubId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function PrivateClassroomDemoPage() {
  if (isClientDemoModeFlagged()) return <ClassroomDemo />;
  return (
    <div className={ui.home}>
      <header>
        <h1>Classroom</h1>
        <p>Use your school account to open your classes and assignments.</p>
      </header>
      <div className={ui.actions}>
        <Link className={ui.setup} href="/school">Open school workspace</Link>
        <Link href="/learn">Study independently</Link>
      </div>
    </div>
  );
}

function ClassroomDemo() {
  const [, setReviewClock] = useState(0);
  const currentActor = useRef<string | null>(null);
  const readVersion = useRef(0);
  const [selectedSectionIdx, setSelectedSectionIdx] = useState<number>(0);
  const [activePersona, setActivePersona] = useState<DemoPersona | null>(null);
  const [state, setState] = useState<ClassroomApiState | null>(null);
  const [doubts, setDoubts] = useState<DoubtQuestion[]>([]);
  const [demoDisabledMsg, setDemoDisabledMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [noticeMsg, setNoticeMsg] = useState<string>('');

  // Teacher tab & anonymized print view
  const [teacherTab, setTeacherTab] = useState<'activity' | 'doubts' | 'report'>('activity');
  const [showAnonymizedPrintPreview, setShowAnonymizedPrintPreview] = useState<boolean>(false);

  // Learner stage drafts
  const [stageInputs, setStageInputs] = useState<Record<string, string>>({});
  const [exitResultInput, setExitResultInput] = useState<string>('');
  const [exitDimsInput, setExitDimsInput] = useState<string>('');
  const [exitFirstProductInput, setExitFirstProductInput] = useState<string>('');
  const [activeHint, setActiveHint] = useState<{ language: 'English' | 'Roman Hindi'; text: string } | null>(null);
  const [lastStageFeedback, setLastStageFeedback] = useState<Record<string, string>>({});

  // Reused Class Doubt composer & reply state (backed by /api/doubts)
  const [doubtTitle, setDoubtTitle] = useState<string>('Matrices: Why does the second product reduce the total?');
  const [doubtDesc, setDoubtDesc] = useState<string>(
    'In [3, -2] multiplied by [4, 5]^T, why does (-2)(5) subtract from 12 instead of adding?'
  );
  const [doubtAttempt, setDoubtAttempt] = useState<string>('');
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [aiDoubtHint, setAiDoubtHint] = useState<Record<string, string>>({});

  const reviewStart = state?.myProgress?.independentExit?.submittedAt;
  useEffect(() => {
    if (!reviewStart) return;
    const due = Date.parse(reviewStart) + 48 * 3600_000;
    const timer = window.setTimeout(() => setReviewClock(Date.now()), Math.max(0, due - Date.now() + 25));
    return () => window.clearTimeout(timer);
  }, [reviewStart]);

  const currentSection = DEMO_SECTIONS[selectedSectionIdx] || DEMO_SECTIONS[0];
  const allSectionPersonas = useMemo(
    () => [currentSection.instructor, ...currentSection.learners],
    [currentSection]
  );

  const buildHeaders = useCallback((p: DemoPersona): Record<string, string> => {
    return {
      'Content-Type': 'application/json',
      'x-lyceum-actor-id': p.actorId,
      'x-lyceum-actor-name': p.displayName,
      'x-lyceum-actor-role': p.role,
      'x-lyceum-institution-id': p.institutionId,
      'x-lyceum-institution-name': p.institutionName,
      'x-lyceum-section-id': p.sectionId,
    };
  }, []);

  const refreshAll = useCallback(
    async (persona: DemoPersona) => {
      if (persona.actorId !== currentActor.current) return;
      const version = ++readVersion.current;
      setLoading(true);
      setErrorMsg('');
      setDemoDisabledMsg('');
      try {
        const headers = buildHeaders(persona);
        const [clsRes, dbtRes] = await Promise.all([
          fetch('/api/classroom-demo', { headers, cache: 'no-store' }),
          fetch(`/api/doubts?sectionId=${encodeURIComponent(persona.sectionId)}`, { headers, cache: 'no-store' }),
        ]);

        const clsData = await clsRes.json();
        if (version !== readVersion.current) return;
        if (clsRes.status === 403 && clsData?.code === 'LOCAL_DEMO_DISABLED') {
          setDemoDisabledMsg(clsData.error || 'Local demo API is disabled.');
          setState(null);
          setDoubts([]);
          return;
        }
        if (!clsRes.ok) {
          setErrorMsg(clsData?.error || 'Could not load classroom section.');
        } else {
          setState(clsData);
        }

        if (dbtRes.ok) {
          const dbtData = await dbtRes.json();
          if (version !== readVersion.current) return;
          setDoubts(Array.isArray(dbtData?.doubts) ? dbtData.doubts : []);
        }
      } catch {
        if (version === readVersion.current) setErrorMsg('Unable to connect to local classroom demo API.');
      } finally {
        if (version === readVersion.current) setLoading(false);
      }
    },
    [buildHeaders]
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PERSONA_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as DemoPersona;
        const secIdx = DEMO_SECTIONS.findIndex(
          s => s.institutionId === parsed.institutionId && s.sectionId === parsed.sectionId
        );
        if (secIdx >= 0) {
          setSelectedSectionIdx(secIdx);
          const group = DEMO_SECTIONS[secIdx];
          const member = [group.instructor,...group.learners].find(entry => entry.actorId === parsed.actorId);
          if (!member) return;
          currentActor.current = member.actorId;
          setActivePersona(member);
          return;
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!activePersona) return;
    refreshAll(activePersona);
    const onFocus = () => {
      void refreshAll(activePersona);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [activePersona, refreshAll]);

  function selectPersona(p: DemoPersona) {
    currentActor.current = p.actorId;
    readVersion.current++;
    setTeacherTab('activity');
    setShowAnonymizedPrintPreview(false);
    setDoubtTitle('Matrices: Why does the second product reduce the total?');
    setDoubtDesc('In [3, -2] multiplied by [4, 5]^T, why does (-2)(5) subtract from 12 instead of adding?');
    setState(null);
    setDoubts([]);
    setStageInputs({});
    setLastStageFeedback({});
    setExitResultInput('');
    setExitDimsInput('');
    setExitFirstProductInput('');
    setDoubtAttempt('');
    setReplyInputs({});
    setAiDoubtHint({});
    setActivePersona(p);
    setActiveHint(null);
    setNoticeMsg('');
    setErrorMsg('');
    try {
      localStorage.setItem(PERSONA_STORAGE_KEY, JSON.stringify(p));
    } catch {}
  }

  function signOutDemoPersona() {
    currentActor.current = null;
    readVersion.current++;
    setLoading(false);
    setActivePersona(null);
    setState(null);
    setDoubts([]);
    try {
      localStorage.removeItem(PERSONA_STORAGE_KEY);
    } catch {}
  }

  async function postClassroom(payload: Record<string, any>, successMsg?: string) {
    if (!activePersona) return null;
    setErrorMsg('');
    setNoticeMsg('');
    const actorId = activePersona.actorId;
    try {
      const res = await fetch('/api/classroom-demo', {
        method: 'POST',
        headers: buildHeaders(activePersona),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (actorId !== currentActor.current) return null;
      if (!res.ok) {
        setErrorMsg(data?.error || 'Action failed.');
        return null;
      }
      setState(data);
      if (successMsg) setNoticeMsg(successMsg);
      await refreshAll(activePersona);
      return actorId === currentActor.current ? data : null;
    } catch {
      if (actorId === currentActor.current) setErrorMsg('Could not confirm submission. Refresh before retrying.');
      return null;
    }
  }

  async function handlePublishActivity() {
    await postClassroom({ action: 'publish_activity' }, 'Activity published for the selected section.');
  }

  async function handleResetDemo() {
    await postClassroom({ action: 'reset_demo' }, 'Scoped section demo reset cleanly.');
    setStageInputs({});
    setExitResultInput('');
    setExitDimsInput('');
    setExitFirstProductInput('');
    setActiveHint(null);
    setLastStageFeedback({});
  }

  async function handleSubmitStage(stageId: ClassroomStageId) {
    const answer = (stageInputs[stageId] || '').trim();
    if (!answer) {
      setErrorMsg('Please type your answer before submitting.');
      return;
    }
    const data = await postClassroom({
      action: 'submit_stage',
      stageId,
      answer,
      submissionId: makeSubId(stageId),
    });
    if (data?.stageFeedback?.feedback) {
      setLastStageFeedback(prev => ({ ...prev, [stageId]: data.stageFeedback.feedback }));
    }
  }

  async function handleRequestHint(language: 'English' | 'Roman Hindi') {
    const data = await postClassroom({
      action: 'request_hint',
      stageId: 'guided_practice',
      language,
      submissionId: makeSubId(`hint_${language}`),
    });
    if (data?.hintText) {
      setActiveHint({ language, text: data.hintText });
    }
  }

  async function handleSubmitExit() {
    const data = await postClassroom({
      action: 'submit_exit',
      resultAnswer: exitResultInput.trim(),
      dimensionsAnswer: exitDimsInput.trim(),
      submissionId: makeSubId('exit'),
    });
    if (data?.exitEvaluation?.feedback) {
      setLastStageFeedback(prev => ({ ...prev, independent_exit: data.exitEvaluation.feedback }));
    }
  }

  async function handleSubmitExitFollowUp() {
    const data = await postClassroom({
      action: 'submit_exit_followup',
      firstProductFollowUp: exitFirstProductInput.trim(),
      submissionId: makeSubId('exit_fu'),
    });
    if (data?.exitEvaluation?.feedback) {
      setLastStageFeedback(prev => ({ ...prev, independent_exit: data.exitEvaluation.feedback }));
    }
  }

  async function handlePostClassDoubt(e: React.FormEvent) {
    e.preventDefault();
    if (!activePersona) return;
    setErrorMsg('');
    const res = await fetch('/api/doubts', {
      method: 'POST',
      headers: buildHeaders(activePersona),
      body: JSON.stringify({
        action: 'create_doubt',
        title: doubtTitle.trim(),
        description: doubtDesc.trim(),
        attemptedSolution: doubtAttempt.trim() || stageInputs.guided_practice || '',
        subject: 'Mathematics',
        chapter: 'Matrices',
        curriculum: 'Telangana Intermediate (TSBIE) — MPC',
        grade: 'First Year',
        lectureTitle: 'Matrix Multiplication & Sign Accuracy',
        sectionId: activePersona.sectionId,
        activityId: state?.activity.id,
        activityStage: 'class_doubt',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Could not post class doubt.');
      return;
    }
    setNoticeMsg('Class doubt posted to private section thread (reusing Doubt World API).');
    await refreshAll(activePersona);
  }

  async function handlePostDoubtReply(doubtId: string) {
    if (!activePersona) return;
    const body = (replyInputs[doubtId] || '').trim();
    if (body.length < 5) {
      setErrorMsg('Please write at least 5 characters for your reply.');
      return;
    }
    const res = await fetch('/api/doubts', {
      method: 'POST',
      headers: buildHeaders(activePersona),
      body: JSON.stringify({ action: 'add_answer', doubtId, body }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Reply failed.');
      return;
    }
    setReplyInputs(prev => ({ ...prev, [doubtId]: '' }));
    setNoticeMsg('Peer explanation posted to section thread.');
    await refreshAll(activePersona);
  }

  async function handleAcceptDoubtAnswer(doubtId: string, answerId: string) {
    if (!activePersona) return;
    const res = await fetch('/api/doubts', {
      method: 'POST',
      headers: buildHeaders(activePersona),
      body: JSON.stringify({ action: 'accept_answer', doubtId, answerId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Could not accept answer.');
      return;
    }
    setNoticeMsg('Author accepted peer explanation.');
    await refreshAll(activePersona);
  }

  async function handleTeacherVerifyDoubtAnswer(doubtId: string, answerId: string) {
    if (!activePersona) return;
    const res = await fetch('/api/doubts', {
      method: 'POST',
      headers: buildHeaders(activePersona),
      body: JSON.stringify({ action: 'teacher_verify', doubtId, answerId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Teacher verification failed.');
      return;
    }
    setNoticeMsg('Teacher verification recorded separately from author acceptance.');
    await refreshAll(activePersona);
  }

  function handleRequestDoubtAiHint(d: DoubtQuestion) {
    // Strictly hint mode — never leaks final numeric answer
    const reply = generateGroundedTutorReply({
      query: `${d.title} ${d.description}`,
      mode: 'hint',
      language: 'English',
      curriculumLabel: `${d.curriculum} · ${d.subject} — ${d.chapter}`,
    });
    setAiDoubtHint(prev => ({ ...prev, [d.id]: `${reply.answer}\n(${reply.sourceLabel})` }));
  }

  const cardStyle: React.CSSProperties = {
    padding: '18px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '12px',
  };

  const btnStyle: React.CSSProperties = {
    padding: '9px 14px',
    borderRadius: '9px',
    border: '1px solid var(--border)',
    background: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    fontSize: '13.5px',
    fontWeight: 600,
    cursor: 'pointer',
    minHeight: '40px',
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const primaryBtnStyle: React.CSSProperties = {
    ...btnStyle,
    border: '1px solid var(--text-primary)',
    background: 'var(--text-primary)',
    color: 'var(--bg-primary)',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    fontSize: '14px',
  };

  const isTeacher = activePersona?.role === 'teacher';

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '1080px',
        margin: '0 auto',
        padding: '20px 16px 88px',
        display: 'grid',
        gap: '16px',
      }}
    >
      {/* Mandatory Local Demo Banner (Hidden when printing anonymized 1-page report) */}
      <div
        className="no-print"
        data-testid="classroom-demo-banner"
        style={{
          padding: '12px 16px',
          borderRadius: '12px',
          border: '1.5px solid var(--border)',
          background: 'var(--bg-elevated)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div>
          <strong style={{ fontSize: '14px', display: 'block' }}>{LOCAL_DEMO_NOTICE}</strong>
          <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            {LOCAL_DEMO_STORAGE_DISCLAIMER}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/" style={btnStyle}>
            Home
          </Link>
          <Link href="/doubt-world" style={btnStyle}>
            Doubt World
          </Link>
          {activePersona && (
            <button type="button" onClick={signOutDemoPersona} data-testid="demo-switch-persona-btn" style={btnStyle}>
              Switch Demo Account
            </button>
          )}
        </div>
      </div>

      {/* Fail-Closed Notice if LYCEUM_LOCAL_DEMO_MODE !== 'true' */}
      {demoDisabledMsg && (
        <section
          role="alert"
          data-testid="demo-disabled-notice"
          style={{ ...cardStyle, borderColor: 'var(--text-primary)' }}
        >
          <h1 style={{ margin: 0, fontSize: '20px' }}>Private Study Group Demo Disabled</h1>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>{demoDisabledMsg}</p>
          <Link href="/school">Sign in to your school workspace</Link>
        </section>
      )}

      {errorMsg && (
        <div role="alert" data-testid="classroom-error" style={{ ...cardStyle, borderColor: '#f87171', padding: '12px 14px' }}>
          <strong style={{ fontSize: '13.5px' }}>{errorMsg}</strong>
        </div>
      )}

      {noticeMsg && (
        <div role="status" data-testid="classroom-notice" style={{ ...cardStyle, padding: '12px 14px' }}>
          <strong style={{ fontSize: '13.5px' }}>{noticeMsg}</strong>
        </div>
      )}

      {/* Explicit Demo Entry Point (Fictional Accounts Selector) */}
      {!activePersona && (
        <section className="no-print" data-testid="demo-entry-gate" style={cardStyle}>
          <div>
            <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Explicit Demo Entry Point · Private Section Workflow
            </p>
            <h1 style={{ margin: 0, fontSize: '24px' }}>Private Study Group &amp; Teacher Classroom Demo</h1>
            <p style={{ margin: '6px 0 0', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Choose a fictional account to experience the teacher-led Matrices activity, section-private doubt thread,
              independent exit check, and anonymized one-page class report.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {DEMO_SECTIONS.map((sec, idx) => (
              <button
                key={sec.sectionId}
                type="button"
                data-testid={`select-section-${sec.sectionId}`}
                onClick={() => setSelectedSectionIdx(idx)}
                style={idx === selectedSectionIdx ? primaryBtnStyle : btnStyle}
              >
                {sec.institutionName} · {sec.sectionName}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {allSectionPersonas.map(persona => (
              <button
                key={persona.actorId}
                type="button"
                data-testid={`enter-persona-${persona.actorId}`}
                onClick={() => selectPersona(persona)}
                style={{
                  ...cardStyle,
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: '14px',
                  background: 'var(--bg-primary)',
                }}
              >
                <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {persona.role === 'teacher' ? 'Instructor' : 'Learner'}
                </span>
                <strong style={{ fontSize: '15px', color: 'var(--text-primary)' }}>{persona.displayName}</strong>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{persona.note}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Active Session Workspace */}
      {activePersona && state && (
        <>
          <header className="no-print" style={cardStyle}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {state.institutionName} · {state.sectionName}
                </p>
                <h1 style={{ margin: 0, fontSize: '22px' }}>
                  {activePersona.displayName} ({isTeacher ? 'Teacher View' : 'Learner View'})
                </h1>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => refreshAll(activePersona)}
                  disabled={loading}
                  style={btnStyle}
                >
                  {loading ? 'Refreshing…' : 'Refresh'}
                </button>
                {isTeacher && (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    data-testid="teacher-reset-demo-btn"
                    style={btnStyle}
                  >
                    Reset Section Demo
                  </button>
                )}
              </div>
            </div>

            {isTeacher && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="teacher-tab-activity"
                  onClick={() => {
                    setTeacherTab('activity');
                    if (activePersona) void refreshAll(activePersona);
                  }}
                  style={teacherTab === 'activity' ? primaryBtnStyle : btnStyle}
                >
                  1. Activity Preview &amp; Publish
                </button>
                <button
                  type="button"
                  data-testid="teacher-tab-doubts"
                  onClick={() => {
                    setTeacherTab('doubts');
                    if (activePersona) void refreshAll(activePersona);
                  }}
                  style={teacherTab === 'doubts' ? primaryBtnStyle : btnStyle}
                >
                  2. Section Doubts ({doubts.length})
                </button>
                <button
                  type="button"
                  data-testid="teacher-tab-report"
                  onClick={() => {
                    setTeacherTab('report');
                    if (activePersona) void refreshAll(activePersona);
                  }}
                  style={teacherTab === 'report' ? primaryBtnStyle : btnStyle}
                >
                  3. Class Report &amp; Print
                </button>
              </div>
            )}
          </header>

          {/* ================= TEACHER VIEW ================= */}
          {isTeacher && teacherTab === 'activity' && (
            <section className="no-print" data-testid="teacher-activity-preview" style={cardStyle}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '19px' }}>{state.activity.title}</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    <strong>Objective:</strong> {state.activity.objective}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="teacher-publish-btn"
                  onClick={handlePublishActivity}
                  disabled={state.published}
                  style={state.published ? btnStyle : primaryBtnStyle}
                >
                  {state.published ? 'Published to Section' : 'Publish Activity to Section'}
                </button>
              </div>

              <div style={{ display: 'grid', gap: '10px' }}>
                {state.activity.stages.map(st => (
                  <div
                    key={st.id}
                    style={{
                      padding: '14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-primary)',
                      display: 'grid',
                      gap: '6px',
                    }}
                  >
                    <strong style={{ fontSize: '14.5px' }}>{st.title}</strong>
                    <div style={{ fontSize: '14px', color: 'var(--text-primary)' }}>
                      <strong>Learner Prompt:</strong> {st.learnerPrompt}
                    </div>
                    {st.teacherKey && (
                      <div
                        data-testid={`teacher-key-${st.id}`}
                        style={{
                          fontSize: '13.5px',
                          color: 'var(--text-secondary)',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: '1px dashed var(--border)',
                        }}
                      >
                        <strong>Teacher Key (Instructor View Only):</strong> {st.teacherKey}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ================= TEACHER REPORT & ANONYMIZED PRINT VIEW ================= */}
          {isTeacher && teacherTab === 'report' && state.teacherReport && (
            <section style={{ display: 'grid', gap: '16px' }}>
              <div className="no-print" data-testid="teacher-report-panel" style={cardStyle}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <h2 style={{ margin: 0, fontSize: '19px' }}>Section Class Report (Computed From Demo Actions)</h2>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      data-testid="toggle-anonymized-print-btn"
                      onClick={() => setShowAnonymizedPrintPreview(p => !p)}
                      style={btnStyle}
                    >
                      {showAnonymizedPrintPreview ? 'Hide Anonymized Print View' : 'Preview 1-Page Anonymized Report'}
                    </button>
                    <button
                      type="button"
                      data-testid="print-anonymized-report-btn"
                      onClick={() => {
                        setShowAnonymizedPrintPreview(true);
                        setTimeout(() => window.print(), 80);
                      }}
                      style={primaryBtnStyle}
                    >
                      Print 1-Page Report
                    </button>
                  </div>
                </div>

                {/* Live Class Totals */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                    gap: '10px',
                  }}
                >
                  <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Assigned</span>
                    <strong data-testid="report-assigned" style={{ display: 'block', fontSize: '24px' }}>
                      {state.teacherReport.assigned}
                    </strong>
                  </div>
                  <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Started</span>
                    <strong data-testid="report-started" style={{ display: 'block', fontSize: '24px' }}>
                      {state.teacherReport.started}
                    </strong>
                  </div>
                  <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Missing</span>
                    <strong data-testid="report-missing" style={{ display: 'block', fontSize: '24px' }}>
                      {state.teacherReport.missing}
                    </strong>
                  </div>
                  <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Assisted (Hint)</span>
                    <strong data-testid="report-assisted" style={{ display: 'block', fontSize: '24px' }}>
                      {state.teacherReport.assisted}
                    </strong>
                  </div>
                  <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Independent Exit</span>
                    <strong data-testid="report-independent" style={{ display: 'block', fontSize: '24px' }}>
                      {state.teacherReport.independentCorrect} of {state.teacherReport.independentSubmitted}
                    </strong>
                  </div>
                  <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Pending Review</span>
                    <strong data-testid="report-pending" style={{ display: 'block', fontSize: '24px' }}>
                      {state.teacherReport.pendingReview}
                    </strong>
                  </div>
                </div>

                {/* Suggested Reteach Action + Supporting Evidence */}
                <div
                  data-testid="report-reteach-card"
                  style={{
                    padding: '14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-primary)',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <strong style={{ fontSize: '14.5px' }}>Suggested Next Reteach Action</strong>
                  <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                    {state.teacherReport.suggestedReteach}
                  </p>
                  {state.teacherReport.reteachEvidence.length > 0 && (
                    <ul style={{ margin: '4px 0 0', paddingLeft: '18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {state.teacherReport.reteachEvidence.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {state.teacherReport.transfer && <TransferReport data={state.teacherReport.transfer} />}
                {/* Teacher Roster Breakdown (with review button) */}
                {state.teacherRosterProgress && (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                          <th style={{ padding: '8px' }}>Learner (Demo)</th>
                          <th style={{ padding: '8px' }}>First Guided Answer</th>
                          <th style={{ padding: '8px' }}>Hints Requested</th>
                          <th style={{ padding: '8px' }}>Independent Exit</th>
                          <th style={{ padding: '8px' }}>Review</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.teacherRosterProgress.map((lr: any) => (
                          <tr key={lr.actorId} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '8px', fontWeight: 600 }}>{lr.displayName}</td>
                            <td style={{ padding: '8px' }}>
                              {lr.firstAnswers?.guided_practice
                                ? `${lr.firstAnswers.guided_practice.answer} (${lr.firstAnswers.guided_practice.review ? 'Needs teacher review' : lr.firstAnswers.guided_practice.correct ? 'Correct' : lr.firstAnswers.guided_practice.signErrorConfirmed ? 'Wrong sign' : 'Incorrect'})`
                                : '—'}
                            </td>
                            <td style={{ padding: '8px' }}>
                              {lr.assistanceRequests?.length
                                ? lr.assistanceRequests.map((h: any) => h.language).join(', ')
                                : 'None'}
                            </td>
                            <td style={{ padding: '8px' }}>
                              {lr.independentExit
                                ? `${lr.independentExit.resultAnswer} (${lr.independentExit.dimensionsAnswer}) — ${lr.independentExit.correct ? 'Correct' : lr.independentExit.signErrorStatus}`
                                : 'Missing'}
                            </td>
                            <td style={{ padding: '8px' }}>
                              {lr.pendingReview ? (
                                <button
                                  type="button"
                                  data-testid={`mark-reviewed-${lr.actorId}`}
                                  onClick={() => postClassroom({ action: 'mark_reviewed', learnerId: lr.actorId })}
                                  style={{ ...btnStyle, padding: '5px 10px', minHeight: '32px', fontSize: '12px' }}
                                >
                                  Mark Reviewed
                                </button>
                              ) : lr.reviewedAt ? (
                                'Reviewed'
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Dedicated 1-Page Anonymized Print Report (NO names, NO private conversations!) */}
              <article
                className="lyceum-printable-report"
                data-testid="anonymized-print-report"
                style={{
                  ...cardStyle,
                  display: showAnonymizedPrintPreview ? 'grid' : 'none',
                  background: '#ffffff',
                  color: '#111827',
                  borderColor: '#d1d5db',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid #d1d5db', paddingBottom: '8px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '18px', color: '#111827' }}>
                      Lyceum One-Page Classroom Summary (Anonymized)
                    </h2>
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#4b5563' }}>
                      {state.activity.title} · {state.sectionName} · {LOCAL_DEMO_NOTICE}
                    </p>
                  </div>
                  <span style={{ fontSize: '11.5px', color: '#4b5563' }}>No Learner Names · No Private Threads</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '8px', fontSize: '13px' }}>
                  <div><strong>Assigned:</strong> {state.teacherReport.assigned}</div>
                  <div><strong>Started:</strong> {state.teacherReport.started}</div>
                  <div><strong>Missing:</strong> {state.teacherReport.missing}</div>
                  <div><strong>Assisted:</strong> {state.teacherReport.assisted}</div>
                  <div>
                    <strong>Indep. Correct:</strong> {state.teacherReport.independentCorrect} of {state.teacherReport.independentSubmitted}
                  </div>
                </div>

                <div style={{ padding: '10px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '13px' }}>
                  <div data-testid="print-transfer-summary" style={{marginBottom:6}}>
                    Fresh practice · {state.teacherReport.transfer.tried} tried · {state.teacherReport.transfer.recovered} first missed, latest correct.
                    {' '}48-hour checks · {state.teacherReport.transfer.held} both correct · {state.teacherReport.transfer.improved} later correct only · {state.teacherReport.transfer.slipped} exit correct only · {state.teacherReport.transfer.revisit} both missed · {state.teacherReport.transfer.due} due.
                  </div>
                  <strong>Suggested 5-Minute Reteach:</strong> {state.teacherReport.suggestedReteach}
                  {state.teacherReport.reteachEvidence.length > 0 && (
                    <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                      {state.teacherReport.reteachEvidence.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #9ca3af', textAlign: 'left' }}>
                      <th style={{ padding: '6px' }}>Anonymized ID</th>
                      <th style={{ padding: '6px' }}>Status</th>
                      <th style={{ padding: '6px' }}>First Guided Check</th>
                      <th style={{ padding: '6px' }}>Assistance</th>
                      <th style={{ padding: '6px' }}>Independent Exit</th>
                      <th style={{ padding: '6px' }}>48h Follow-up</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.teacherReport.anonymizedRows.map(row => (
                      <tr key={row.anonymousId} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td style={{ padding: '6px', fontWeight: 600 }}>{row.anonymousId}</td>
                        <td style={{ padding: '6px' }}>{row.status}</td>
                        <td style={{ padding: '6px' }}>{row.firstGuidedResult}</td>
                        <td style={{ padding: '6px' }}>{row.assistanceRequested}</td>
                        <td style={{ padding: '6px' }}>{row.independentExitResult}</td>
                        <td style={{ padding: '6px' }}>{row.followup48hStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
            </section>
          )}

          {/* ================= LEARNER VIEW ================= */}
          {!isTeacher && (
            <section className="no-print" data-testid="learner-workspace" style={{ display: 'grid', gap: '14px' }}>
              {!state.published ? (
                <div style={cardStyle} data-testid="learner-waiting-publish">
                  <h2 style={{ margin: 0, fontSize: '18px' }}>No Assigned Activity Yet</h2>
                  <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
                    Your instructor ({currentSection.instructor.displayName}) has not published the Matrices activity to{' '}
                    {state.sectionName} yet. Switch to Teacher View and click Publish Activity.
                  </p>
                </div>
              ) : (
                <>
                  {/* Assigned Activity Stages (Teacher Key is NEVER present here!) */}
                  <div style={cardStyle}>
                    <div>
                      <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        Assigned Activity · {state.activity.subject} → {state.activity.chapter}
                      </p>
                      <h2 style={{ margin: 0, fontSize: '19px' }}>{state.activity.title}</h2>
                      <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--text-secondary)' }}>
                        {state.activity.objective}
                      </p>
                    </div>

                    {/* Stage 1 & 2: Baseline & Check Rule */}
                    {state.activity.stages
                      .filter(st => st.id === 'baseline' || st.id === 'check_rule')
                      .map(st => {
                        const saved = state.myProgress?.latestAnswers?.[st.id];
                        return (
                          <div
                            key={st.id}
                            style={{
                              padding: '14px',
                              borderRadius: '10px',
                              border: '1px solid var(--border)',
                              background: 'var(--bg-primary)',
                              display: 'grid',
                              gap: '8px',
                            }}
                          >
                            <strong style={{ fontSize: '14.5px' }}>{st.title}</strong>
                            <p style={{ margin: 0, fontSize: '14px' }}>{st.learnerPrompt}</p>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <input
                                type="text"
                                data-testid={`stage-input-${st.id}`}
                                value={stageInputs[st.id] ?? saved?.answer ?? ''}
                                onChange={e => setStageInputs(prev => ({ ...prev, [st.id]: e.target.value }))}
                                placeholder="Enter your answer..."
                                style={{ ...inputStyle, flex: '1 1 240px' }}
                              />
                              <button
                                type="button"
                                data-testid={`stage-submit-${st.id}`}
                                onClick={() => handleSubmitStage(st.id)}
                                style={primaryBtnStyle}
                              >
                                Submit
                              </button>
                            </div>
                            {(lastStageFeedback[st.id] || saved?.feedback) && (
                              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                                {lastStageFeedback[st.id] || saved?.feedback}
                              </p>
                            )}
                          </div>
                        );
                      })}

                    {/* Stage 3: Guided Practice + English & Roman Hindi Hints */}
                    {(() => {
                      const st = state.activity.stages.find(s => s.id === 'guided_practice');
                      if (!st) return null;
                      const savedFirst = state.myProgress?.firstAnswers?.guided_practice;
                      return (
                        <div
                          data-testid="stage-card-guided_practice"
                          style={{
                            padding: '14px',
                            borderRadius: '10px',
                            border: '1px solid var(--border)',
                            background: 'var(--bg-primary)',
                            display: 'grid',
                            gap: '10px',
                          }}
                        >
                          <strong style={{ fontSize: '14.5px' }}>{st.title}</strong>
                          <p style={{ margin: 0, fontSize: '14px' }}>{st.learnerPrompt}</p>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <input
                              type="text"
                              data-testid="stage-input-guided_practice"
                              value={stageInputs.guided_practice ?? ''}
                              onChange={e => setStageInputs(prev => ({ ...prev, guided_practice: e.target.value }))}
                              placeholder="First product + second product = total"
                              style={{ ...inputStyle, flex: '1 1 240px' }}
                            />
                            <button
                              type="button"
                              data-testid="stage-submit-guided_practice"
                              onClick={() => handleSubmitStage('guided_practice')}
                              style={primaryBtnStyle}
                            >
                              Submit Guided Attempt
                            </button>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              data-testid="hint-english-btn"
                              onClick={() => handleRequestHint('English')}
                              style={btnStyle}
                            >
                              Request Hint (English)
                            </button>
                            <button
                              type="button"
                              data-testid="hint-roman-hindi-btn"
                              onClick={() => handleRequestHint('Roman Hindi')}
                              style={btnStyle}
                            >
                              Request Hint (Roman Hindi)
                            </button>
                          </div>

                          {activeHint && (
                            <div
                              role="status"
                              data-testid="guided-hint-box"
                              style={{
                                padding: '10px 12px',
                                borderRadius: '8px',
                                border: '1px dashed var(--border)',
                                fontSize: '13.5px',
                              }}
                            >
                              <strong>Hint ({activeHint.language} · Answer Withheld):</strong> {activeHint.text}
                            </div>
                          )}

                          {(lastStageFeedback.guided_practice || savedFirst?.feedback) && (
                            <p data-testid="guided-feedback" style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                              {lastStageFeedback.guided_practice || savedFirst?.feedback}
                              {savedFirst && (
                                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                  First recorded answer: &ldquo;{savedFirst.answer}&rdquo;
                                </span>
                              )}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {/* Stage 5: Independent Exit (NO answer revealed beforehand; 23 triggers first-product follow-up!) */}
                    {(() => {
                      const st = state.activity.stages.find(s => s.id === 'independent_exit');
                      if (!st) return null;
                      const exitRec = state.myProgress?.independentExit;
                      return (
                        <div
                          data-testid="stage-card-independent_exit"
                          style={{
                            padding: '16px',
                            borderRadius: '10px',
                            border: '1.5px solid var(--border)',
                            background: 'var(--bg-primary)',
                            display: 'grid',
                            gap: '10px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                            <strong style={{ fontSize: '15px' }}>{st.title} (Unassisted · No Answer Shown Before Submit)</strong>
                            {exitRec && (
                              <span data-testid="exit-status-badge" style={{ fontSize: '12.5px', fontWeight: 700 }}>
                                {exitRec.correct ? 'Verified Correct' : 'Needs Review'}
                              </span>
                            )}
                          </div>
                          <p style={{ margin: 0, fontSize: '14.5px' }}>{st.learnerPrompt}</p>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                            <input
                              type="text"
                              disabled={Boolean(exitRec)} data-testid="exit-result-input"
                              value={exitResultInput}
                              onChange={e => setExitResultInput(e.target.value)}
                              placeholder="Numeric result"
                              aria-label="Independent exit numeric result"
                              style={inputStyle}
                            />
                            <input
                              type="text"
                              disabled={Boolean(exitRec)} data-testid="exit-dims-input"
                              value={exitDimsInput}
                              onChange={e => setExitDimsInput(e.target.value)}
                              placeholder="Rows × columns"
                              aria-label="Independent exit output dimensions"
                              style={inputStyle}
                            />
                            <button
                              type="button"
                              disabled={Boolean(exitRec)} data-testid="exit-submit-btn"
                              onClick={handleSubmitExit}
                              style={primaryBtnStyle}
                            >
                              Submit Independent Exit
                            </button>
                          </div>

                          {exitRec?.feedback && (
                            <p data-testid="exit-feedback" style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                              {exitRec.feedback}
                            </p>
                          )}

                          {/* Section 4 exact rule: If answer is 23, ask for first product before assigning sign error */}
                          {exitRec?.signErrorStatus === 'ambiguous_needs_first_product' && (
                            <div
                              data-testid="exit-23-followup-box"
                              style={{
                                padding: '12px',
                                borderRadius: '8px',
                                border: '1px dashed var(--text-primary)',
                                display: 'grid',
                                gap: '8px',
                              }}
                            >
                              <strong style={{ fontSize: '13.5px' }}>{exitRec.followUpPrompt}</strong>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <input
                                  type="text"
                                  data-testid="exit-first-product-input"
                                  value={exitFirstProductInput}
                                  onChange={e => setExitFirstProductInput(e.target.value)}
                                  placeholder="What did you get for (−2 × 4)?"
                                  style={{ ...inputStyle, flex: '1 1 200px' }}
                                />
                                <button
                                  type="button"
                                  data-testid="exit-first-product-submit"
                                  onClick={handleSubmitExitFollowUp}
                                  style={primaryBtnStyle}
                                >
                                  Submit First Product
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {state.transfer && <TransferPractice key={state.actor.actorId} view={state.transfer}
                      send={async values => Boolean(await postClassroom({
                        action: 'submit_transfer', ...values, submissionId: makeSubId('transfer')
                      }))} />}
                    {/* Stage 6: Optional 48-Hour Follow-Up (Recorded ONLY once attempted) */}
                    {(() => {
                      const st = state.activity.stages.find(s => s.id === 'followup_48h');
                      if (!st) return null;
                      const saved = state.myProgress?.followup48h;
                      const exitTime = Date.parse(state.myProgress?.independentExit?.submittedAt ?? '');
                      const due = exitTime + 48 * 3600_000;
                      if (!saved && (!Number.isFinite(due) || Date.now() < due)) {
                        return <p>{Number.isFinite(due)
                          ? 'Review opens ' + new Date(due).toLocaleString() + '. Keep this page open to begin then.'
                          : 'Review opens 48 hours after the independent exit.'}</p>;
                      }
                      return (
                        <div
                          style={{
                            padding: '14px',
                            borderRadius: '10px',
                            border: '1px solid var(--border)',
                            background: 'var(--bg-primary)',
                            display: 'grid',
                            gap: '8px',
                          }}
                        >
                          <strong style={{ fontSize: '14.5px' }}>{st.title}</strong>
                          <p style={{ margin: 0, fontSize: '14px' }}>{st.learnerPrompt}</p>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <input
                              type="text"
                              disabled={Boolean(saved)} data-testid="stage-input-followup_48h"
                              value={stageInputs.followup_48h ?? saved?.answer ?? ''}
                              onChange={e => setStageInputs(prev => ({ ...prev, followup_48h: e.target.value }))}
                              placeholder="Optional after 48 hours (only recorded once attempted)..."
                              style={{ ...inputStyle, flex: '1 1 240px' }}
                            />
                            <button
                              type="button"
                              disabled={Boolean(saved)} data-testid="stage-submit-followup_48h"
                              onClick={() => handleSubmitStage('followup_48h')}
                              style={btnStyle}
                            >
                              Record 48h Attempt
                            </button>
                          </div>
                          {saved && (
                            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                              {saved.feedback}
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </>
              )}
            </section>
          )}

          {/* ================= SHARED SECTION CLASS DOUBT THREAD (REUSING /api/doubts) ================= */}
          {(!isTeacher || teacherTab === 'doubts') && (
            <section className="no-print" data-testid="classroom-doubt-section" style={cardStyle}>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Private Class Doubt Thread · Reusing Doubt World API ({state.sectionName})
                </p>
                <h2 style={{ margin: 0, fontSize: '19px' }}>Stage 4: Class Doubt — Matrix Sign Rules</h2>
              </div>

              {!isTeacher && state.published && (
                <form onSubmit={handlePostClassDoubt} data-testid="class-doubt-form" style={{ display: 'grid', gap: '8px', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                  <strong style={{ fontSize: '14px' }}>Post a Class Doubt (Carries Matrices Lesson Context)</strong>
                  <input
                    type="text"
                    data-testid="class-doubt-title"
                    value={doubtTitle}
                    onChange={e => setDoubtTitle(e.target.value)}
                    style={inputStyle}
                  />
                  <textarea
                    rows={2}
                    data-testid="class-doubt-desc"
                    value={doubtDesc}
                    onChange={e => setDoubtDesc(e.target.value)}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    data-testid="class-doubt-attempt"
                    value={doubtAttempt}
                    onChange={e => setDoubtAttempt(e.target.value)}
                    placeholder="My attempted step (optional)"
                    style={inputStyle}
                  />
                  <div>
                    <button type="submit" data-testid="class-doubt-post-btn" style={primaryBtnStyle}>
                      Post Doubt to {state.sectionName}
                    </button>
                  </div>
                </form>
              )}

              {doubts.length === 0 ? (
                <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
                  No doubts posted in {state.sectionName} yet. Private threads are isolated from other classes and institutions.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {doubts.map(d => (
                    <article
                      key={d.id}
                      data-testid={`class-doubt-card-${d.id}`}
                      style={{
                        padding: '14px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-primary)',
                        display: 'grid',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                        <div>
                          <strong style={{ fontSize: '15px' }}>{d.title}</strong>
                          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                            Asked by {d.authorName} · {d.subject} → {d.chapter} · {d.lectureTitle || 'Matrices Lesson'}
                          </div>
                        </div>
                        <span
                          data-testid={`class-doubt-status-${d.id}`}
                          style={{ fontSize: '12px', fontWeight: 700, padding: '3px 9px', borderRadius: '999px', border: '1px solid var(--border)' }}
                        >
                          {d.status === 'resolved' ? 'Resolved (Author Accepted)' : 'Open'}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>{d.description}</p>
                      {d.attemptedSolution && (
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                          <strong>Attempted step:</strong> {d.attemptedSolution}
                        </div>
                      )}

                      <div>
                        <button
                          type="button"
                          data-testid={`class-doubt-ai-hint-${d.id}`}
                          onClick={() => handleRequestDoubtAiHint(d)}
                          style={{ ...btnStyle, padding: '6px 11px', minHeight: '34px', fontSize: '12.5px' }}
                        >
                          Get AI Hint (Answer Withheld)
                        </button>
                      </div>
                      {aiDoubtHint[d.id] && (
                        <pre
                          data-testid={`class-doubt-ai-hint-output-${d.id}`}
                          style={{
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                            fontFamily: 'inherit',
                            fontSize: '13px',
                            padding: '10px',
                            borderRadius: '8px',
                            border: '1px dashed var(--border)',
                          }}
                        >
                          {aiDoubtHint[d.id]}
                        </pre>
                      )}

                      {/* Replies */}
                      {d.answers.length > 0 && (
                        <div style={{ display: 'grid', gap: '8px', paddingLeft: '12px', borderLeft: '2px solid var(--border)' }}>
                          {d.answers.map(ans => (
                            <div key={ans.id} data-testid={`class-answer-${ans.id}`} style={{ display: 'grid', gap: '6px' }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', fontSize: '12.5px' }}>
                                <strong>{ans.authorName}</strong>
                                <span style={{ color: 'var(--text-muted)' }}>({ans.authorRole})</span>
                                {d.acceptedAnswerId === ans.id && (
                                  <span data-testid="class-answer-accepted-badge" style={{ fontWeight: 700, padding: '2px 7px', borderRadius: '999px', border: '1px solid var(--text-primary)' }}>
                                    Accepted by Author
                                  </span>
                                )}
                                {ans.teacherReviewed && (
                                  <span data-testid="class-answer-teacher-verified-badge" style={{ fontWeight: 700, padding: '2px 7px', borderRadius: '999px', border: '1px solid var(--border)' }}>
                                    Teacher Verified ({ans.teacherReviewerName || 'Instructor'})
                                  </span>
                                )}
                              </div>
                              <p style={{ margin: 0, fontSize: '14px' }}>{ans.body}</p>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {d.authorId === activePersona.actorId && d.acceptedAnswerId !== ans.id && (
                                  <button
                                    type="button"
                                    data-testid={`class-accept-answer-${ans.id}`}
                                    onClick={() => handleAcceptDoubtAnswer(d.id, ans.id)}
                                    style={{ ...primaryBtnStyle, padding: '5px 10px', minHeight: '34px', fontSize: '12.5px' }}
                                  >
                                    Accept Peer Answer
                                  </button>
                                )}
                                {isTeacher && !ans.teacherReviewed && (
                                  <button
                                    type="button"
                                    data-testid={`class-teacher-verify-${ans.id}`}
                                    onClick={() => handleTeacherVerifyDoubtAnswer(d.id, ans.id)}
                                    style={{ ...primaryBtnStyle, padding: '5px 10px', minHeight: '34px', fontSize: '12.5px' }}
                                  >
                                    Teacher Verify Separately
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Reply Composer */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          data-testid={`class-reply-input-${d.id}`}
                          value={replyInputs[d.id] || ''}
                          onChange={e => setReplyInputs(prev => ({ ...prev, [d.id]: e.target.value }))}
                          placeholder="Write a peer or teacher explanation..."
                          style={{ ...inputStyle, flex: '1 1 220px' }}
                        />
                        <button
                          type="button"
                          data-testid={`class-reply-submit-${d.id}`}
                          onClick={() => handlePostDoubtReply(d.id)}
                          style={btnStyle}
                        >
                          Reply
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
