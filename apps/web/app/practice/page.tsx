'use client';

import React, {useState, useEffect, Suspense} from 'react';
import {useSearchParams, useRouter} from 'next/navigation';
import {api} from '../../lib/api';
import {StatusBadge} from '../../lib/experience/StatusBadge';
import {SectionHeader} from '../../lib/experience/SectionHeader';
import {MetricCard} from '../../lib/experience/MetricCard';

interface Question {
  id: string;
  prompt: string;
  format: 'mcq' | 'multi_select' | 'short_answer';
  choices?: string[];
  difficulty: string;
  explanation?: string;
}

interface PracticeSession {
  id: string;
  topic: string;
  mode: string;
  difficulty: string;
  count: number;
  questions: Question[];
  status: string;
}

interface AnswerFeedback {
  correct: boolean;
  correct_index?: number;
  explanation: string;
  mistake?: any;
  mastery_signal: number;
}

interface FinishResult {
  session_id: string;
  accuracy: number;
  correct: number;
  total: number;
  xp?: {
    xp_gained: number;
    total_xp: number;
  };
  state: 'mastered' | 'developing' | 'repair';
  next_review: string;
}

const CANONICAL_TOPICS = [
  "Euclid's division lemma",
  "Fundamental Theorem of Arithmetic",
  "Chemical reactions and equations",
  "Acids, bases and salts",
  "Life processes - Nutrition & Respiration",
  "Light - Reflection & Refraction",
  "Electricity - Ohm's law & circuits",
  "Human eye and colourful world",
];

function PracticeInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [topic, setTopic] = useState<string>("Euclid's division lemma");
  const [mode, setMode] = useState<'practice' | 'timed' | 'exam' | 'weakness' | 'mistakes' | 'spaced'>('practice');
  const [difficulty, setDifficulty] = useState<'adaptive' | 'easy' | 'medium' | 'hard'>('adaptive');
  const [count, setCount] = useState(5);

  const [session, setSession] = useState<PracticeSession | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<string, any>>({});
  const [confidence, setConfidence] = useState<Record<string, number>>({});
  const [checkedFeedback, setCheckedFeedback] = useState<Record<string, AnswerFeedback>>({});
  const [checkingQuestionId, setCheckingQuestionId] = useState<string | null>(null);
  const [finishResult, setFinishResult] = useState<FinishResult | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync topic from query param if available & auto-start if requested
  useEffect(() => {
    const qTopic = searchParams.get('topic');
    const auto = searchParams.get('autoStart') === 'true';
    if (qTopic) {
      const trimmed = qTopic.trim();
      setTopic(trimmed);
      if (auto) {
        setBusy(true);
        setError(null);
        api<PracticeSession>('/api/product/practice/session', {
          method: 'POST',
          body: JSON.stringify({
            topic: trimmed,
            mode: 'practice',
            difficulty: 'adaptive',
            count: 5,
          }),
        })
          .then((data) => {
            if (data && Array.isArray(data.questions) && data.questions.length > 0) {
              setSession(data);
            }
          })
          .catch((err: any) => {
            setError(err?.message || 'Unable to build auto-practice session.');
          })
          .finally(() => {
            setBusy(false);
          });
      }
    }
  }, [searchParams]);

  async function handleStart() {
    if (!topic.trim()) {
      setError('Please enter or select a topic to begin practice.');
      return;
    }
    setError(null);
    setBusy(true);
    setFinishResult(null);
    setCheckedFeedback({});
    setUserAnswers({});
    setConfidence({});

    try {
      const data = await api<PracticeSession>('/api/product/practice/session', {
        method: 'POST',
        body: JSON.stringify({
          topic: topic.trim(),
          mode,
          difficulty,
          count: Number(count),
        }),
      });
      if (data && Array.isArray(data.questions) && data.questions.length > 0) {
        setSession(data);
      } else {
        throw new Error((data as any)?.detail || (data as any)?.message || 'Practice questions could not be generated. Please try another topic.');
      }
    } catch (err: any) {
      if (err.message?.includes('Login required') || err.message?.includes('401')) {
        setError('Please sign in to start adaptive practice and record your mastery progress.');
      } else {
        setError(err.message || 'Unable to build practice session. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckQuestion(q: Question) {
    if (!session) return;
    const ans = userAnswers[q.id];
    if (ans === undefined || ans === null || (typeof ans === 'string' && !ans.trim())) {
      setError(`Please provide an answer for Question before checking.`);
      return;
    }
    setError(null);
    setCheckingQuestionId(q.id);

    try {
      const fb = await api<AnswerFeedback>('/api/product/practice/answer', {
        method: 'POST',
        body: JSON.stringify({
          session_id: session.id,
          question_id: q.id,
          answer: ans,
          confidence: confidence[q.id] || 3,
          elapsed_seconds: 15,
        }),
      });
      setCheckedFeedback((prev) => ({...prev, [q.id]: fb}));
    } catch (err: any) {
      setError(err.message || 'Unable to verify answer.');
    } finally {
      setCheckingQuestionId(null);
    }
  }

  async function handleFinishSession() {
    if (!session) return;
    setBusy(true);
    setError(null);

    try {
      // First ensure any unchecked answers are recorded
      for (const q of (session.questions || [])) {
        if (!checkedFeedback[q.id] && userAnswers[q.id] !== undefined) {
          try {
            await api('/api/product/practice/answer', {
              method: 'POST',
              body: JSON.stringify({
                session_id: session.id,
                question_id: q.id,
                answer: userAnswers[q.id] ?? null,
                confidence: confidence[q.id] || 3,
                elapsed_seconds: 10,
              }),
            });
          } catch {}
        }
      }

      const res = await api<FinishResult>(`/api/product/practice/session/${session.id}/finish`, {
        method: 'POST',
      });
      setFinishResult(res);
      setSession(null);
    } catch (err: any) {
      setError(err.message || 'Unable to finalize practice session.');
    } finally {
      setBusy(false);
    }
  }

  function handleSelectOption(qId: string, choiceIndex: number, isMulti: boolean) {
    if (isMulti) {
      const curr: number[] = userAnswers[qId] || [];
      const updated = curr.includes(choiceIndex)
        ? curr.filter((x) => x !== choiceIndex)
        : [...curr, choiceIndex];
      setUserAnswers({...userAnswers, [qId]: updated});
    } else {
      setUserAnswers({...userAnswers, [qId]: choiceIndex});
    }
  }

  return (
    <div style={{maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24}}>
      {/* Hero Header */}
      <section
        style={{
          padding: '28px 32px',
          borderRadius: 16,
          background: 'radial-gradient(ellipse at 80% 20%, rgba(82,118,245,0.18) 0%, rgba(10,14,26,0.92) 100%)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10}}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#818cf8',
            }}
          >
            CANONICAL EVALUATION ENGINE · ADAPTIVE MASTERY
          </span>
          <StatusBadge intent="accent">Real BKT Tracking</StatusBadge>
        </div>
        <h1 style={{margin: '0 0 10px 0', fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc'}}>
          Practice for Mastery, Not Just Marks
        </h1>
        <p style={{margin: 0, maxWidth: 680, fontSize: '0.95rem', lineHeight: 1.6, color: '#94a3b8'}}>
          Adaptive item difficulty, Bayesian Knowledge Tracing, and instant evidence-backed feedback.
          Every verified attempt reinforces your personal learning trajectory.
        </p>
      </section>

      {/* Error alert if any */}
      {error && (
        <div
          role="alert"
          style={{
            padding: '14px 18px',
            borderRadius: 12,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#fca5a5',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span>{error}</span>
          <div style={{display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto'}}>
            {error.toLowerCase().includes('sign in') && (
              <a
                href="/login"
                className="btn btn-primary"
                style={{padding: '6px 14px', fontSize: '0.82rem'}}
              >
                Sign In Now →
              </a>
            )}
            <button
              type="button"
              onClick={() => setError(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#fca5a5',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 1. Setup Cockpit (Shown when no active session and no finish screen) */}
      {!session && !finishResult && (
        <section
          style={{
            padding: 24,
            borderRadius: 16,
            background: 'rgba(16,22,38,0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <SectionHeader
            title="Configure Practice Session"
            description="Select a curriculum topic and execution mode to generate tailored diagnostic questions."
          />

          {/* Quick topic picker chips */}
          <div>
            <span style={{fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', display: 'block', marginBottom: 8}}>
              Recommended Canonical Topics
            </span>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>
              {CANONICAL_TOPICS.map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setTopic(ct)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 20,
                    fontSize: '0.8rem',
                    fontWeight: topic === ct ? 700 : 500,
                    background: topic === ct ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.04)',
                    color: topic === ct ? '#c7d2fe' : '#cbd5e1',
                    border: topic === ct ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.08)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {ct}
                </button>
              ))}
            </div>
          </div>

          {/* Input grid */}
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16}}>
            <div>
              <label style={{display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 6}}>
                Target Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Euclid's division lemma"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'rgba(5,8,16,0.7)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                  fontSize: '0.9rem',
                }}
              />
            </div>

            <div>
              <label style={{display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 6}}>
                Practice Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'rgba(5,8,16,0.7)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                  fontSize: '0.9rem',
                }}
              >
                <option value="practice">Adaptive Mastery (Standard)</option>
                <option value="timed">Timed Challenge (90s / item)</option>
                <option value="exam">Exam Simulation</option>
                <option value="weakness">Weakness Remediation</option>
                <option value="mistakes">Mistake Revision</option>
                <option value="spaced">Spaced Review</option>
              </select>
            </div>

            <div>
              <label style={{display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 6}}>
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'rgba(5,8,16,0.7)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                  fontSize: '0.9rem',
                }}
              >
                <option value="adaptive">Adaptive (Auto-tunes)</option>
                <option value="easy">Foundational (Easy)</option>
                <option value="medium">Standard (Medium)</option>
                <option value="hard">Advanced (Hard)</option>
              </select>
            </div>

            <div>
              <label style={{display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 6}}>
                Question Count
              </label>
              <input
                type="number"
                min={3}
                max={20}
                value={count}
                onChange={(e) => setCount(Math.max(3, Math.min(20, Number(e.target.value))))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'rgba(5,8,16,0.7)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                  fontSize: '0.9rem',
                }}
              />
            </div>
          </div>

          <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 8}}>
            <button
              type="button"
              onClick={handleStart}
              disabled={busy || !topic.trim()}
              style={{
                padding: '12px 28px',
                borderRadius: 10,
                background: busy ? 'rgba(99,102,241,0.4)' : 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.95rem',
                border: 'none',
                cursor: busy ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 14px rgba(79,70,229,0.3)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {busy ? 'Generating Diagnostic Session…' : 'Start Practice Session →'}
            </button>
          </div>
        </section>
      )}

      {/* 2. Active Practice Session */}
      {session && Array.isArray(session.questions) && session.questions.length > 0 && (
        <section style={{display: 'flex', flexDirection: 'column', gap: 20}}>
          {/* Session Banner */}
          <div
            style={{
              padding: '16px 20px',
              borderRadius: 14,
              background: 'rgba(20,25,45,0.8)',
              border: '1px solid rgba(99,102,241,0.25)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div>
              <span style={{fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8'}}>
                Active Session · {session.mode.toUpperCase()}
              </span>
              <h2 style={{margin: '2px 0 0 0', fontSize: '1.25rem', color: '#f8fafc'}}>
                {session.topic}
              </h2>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
              <span style={{fontSize: '0.82rem', color: '#94a3b8'}}>
                {Object.keys(checkedFeedback).length} of {(session.questions || []).length} checked
              </span>
              <button
                type="button"
                onClick={handleFinishSession}
                disabled={busy}
                style={{
                  padding: '8px 18px',
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  border: 'none',
                  cursor: busy ? 'not-allowed' : 'pointer',
                }}
              >
                {busy ? 'Evaluating…' : 'Finish & View Mastery →'}
              </button>
            </div>
          </div>

          {/* Question List */}
          <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            {(session.questions || []).map((q, idx) => {
              const fb = checkedFeedback[q.id];
              const isChecking = checkingQuestionId === q.id;

              return (
                <article
                  key={q.id}
                  style={{
                    padding: 22,
                    borderRadius: 14,
                    background: fb
                      ? fb.correct
                        ? 'rgba(16,185,129,0.06)'
                        : 'rgba(239,68,68,0.06)'
                      : 'rgba(15,20,35,0.7)',
                    border: fb
                      ? fb.correct
                        ? '1px solid rgba(16,185,129,0.35)'
                        : '1px solid rgba(239,68,68,0.35)'
                      : '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    transition: 'all 0.2s ease',
                  }}
                >
                  {/* Question header */}
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                    <div>
                      <span style={{fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8'}}>
                        Question {idx + 1} · {q.format.replace('_', ' ').toUpperCase()}
                      </span>
                      <p style={{margin: '6px 0 0 0', fontSize: '1rem', fontWeight: 600, color: '#f8fafc', lineHeight: 1.5}}>
                        {q.prompt}
                      </p>
                    </div>
                    {fb && (
                      <StatusBadge intent={fb.correct ? 'success' : 'danger'}>
                        {fb.correct ? 'Correct' : 'Needs Repair'}
                      </StatusBadge>
                    )}
                  </div>

                  {/* Multiple Choice Options */}
                  {q.choices && q.choices.length > 0 ? (
                    <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                      {q.choices.map((choice, cIdx) => {
                        const isMulti = q.format === 'multi_select';
                        const isSelected = isMulti
                          ? (userAnswers[q.id] || []).includes(cIdx)
                          : userAnswers[q.id] === cIdx;

                        const isCorrectChoice = fb && fb.correct_index === cIdx;
                        const isWrongSelection = fb && !fb.correct && isSelected;

                        let bg = 'rgba(255,255,255,0.03)';
                        let border = '1px solid rgba(255,255,255,0.06)';
                        let color = '#cbd5e1';

                        if (fb) {
                          if (isCorrectChoice) {
                            bg = 'rgba(16, 185, 129, 0.14)';
                            border = '1.5px solid #10b981';
                            color = '#34d399';
                          } else if (isWrongSelection) {
                            bg = 'rgba(239, 68, 68, 0.14)';
                            border = '1.5px solid #ef4444';
                            color = '#f87171';
                          } else {
                            bg = 'rgba(255,255,255,0.01)';
                            border = '1px solid rgba(255,255,255,0.04)';
                            color = '#64748b';
                          }
                        } else if (isSelected) {
                          bg = 'rgba(99,102,241,0.18)';
                          border = '1px solid #6366f1';
                          color = '#f8fafc';
                        }

                        return (
                          <label
                            key={cIdx}
                            onClick={() => !fb && handleSelectOption(q.id, cIdx, isMulti)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              padding: '12px 16px',
                              borderRadius: 10,
                              background: bg,
                              border,
                              cursor: fb ? 'default' : 'pointer',
                              color,
                              fontSize: '0.92rem',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                              <input
                                type={isMulti ? 'checkbox' : 'radio'}
                                name={`question-${q.id}`}
                                checked={isSelected}
                                disabled={!!fb}
                                onChange={() => {}}
                                style={{
                                  accentColor: fb
                                    ? isCorrectChoice
                                      ? '#10b981'
                                      : isWrongSelection
                                      ? '#ef4444'
                                      : '#6366f1'
                                    : '#6366f1',
                                }}
                              />
                              <span style={{fontWeight: isSelected || isCorrectChoice ? 600 : 400}}>
                                {choice}
                              </span>
                            </div>

                            {/* Status Pills */}
                            {fb && isCorrectChoice && (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  color: '#34d399',
                                  background: 'rgba(16,185,129,0.15)',
                                  border: '1px solid rgba(16,185,129,0.3)',
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                ✓ {isSelected ? 'Your Answer (Correct)' : 'Correct Answer'}
                              </span>
                            )}
                            {fb && isWrongSelection && (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  color: '#f87171',
                                  background: 'rgba(239,68,68,0.15)',
                                  border: '1px solid rgba(239,68,68,0.3)',
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                ✗ Your Answer (Incorrect)
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    /* Short Answer Input */
                    <div>
                      <textarea
                        value={userAnswers[q.id] || ''}
                        disabled={!!fb}
                        onChange={(e) => setUserAnswers({...userAnswers, [q.id]: e.target.value})}
                        placeholder="Write your explanation or formula solution here…"
                        rows={3}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: 10,
                          background: 'rgba(5,8,16,0.7)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          color: '#fff',
                          fontSize: '0.9rem',
                          fontFamily: 'inherit',
                          resize: 'vertical',
                        }}
                      />
                    </div>
                  )}

                  {/* Confidence and Check Answer Row */}
                  {!fb && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        paddingTop: 10,
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                        <span style={{fontSize: '0.78rem', color: '#94a3b8', fontWeight: 600}}>
                          Confidence:
                        </span>
                        <select
                          value={confidence[q.id] || 3}
                          onChange={(e) =>
                            setConfidence({...confidence, [q.id]: Number(e.target.value)})
                          }
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: 'rgba(255,255,255,0.06)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            color: '#e2e8f0',
                            fontSize: '0.78rem',
                          }}
                        >
                          <option value={1}>1 · Guess</option>
                          <option value={2}>2 · Uncertain</option>
                          <option value={3}>3 · Moderately Sure</option>
                          <option value={4}>4 · High Confidence</option>
                          <option value={5}>5 · Absolute Certainty</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCheckQuestion(q)}
                        disabled={isChecking || userAnswers[q.id] === undefined}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 8,
                          background: 'rgba(99,102,241,0.25)',
                          color: '#c7d2fe',
                          border: '1px solid #6366f1',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          cursor: userAnswers[q.id] === undefined ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isChecking ? 'Checking…' : 'Check Question →'}
                      </button>
                    </div>
                  )}

                  {/* Verified Explanation (If checked) */}
                  {fb && (
                    <div
                      style={{
                        padding: '12px 16px',
                        borderRadius: 10,
                        background: fb.correct
                          ? 'rgba(16,185,129,0.12)'
                          : 'rgba(239,68,68,0.12)',
                        borderLeft: fb.correct ? '4px solid #10b981' : '4px solid #ef4444',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          color: fb.correct ? '#34d399' : '#f87171',
                        }}
                      >
                        {fb.correct ? 'Verified Explanation' : 'Remediation Feedback'}
                      </span>
                      <p style={{margin: 0, fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.5}}>
                        {fb.explanation}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Bottom Action */}
          <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 12}}>
            <button
              type="button"
              onClick={handleFinishSession}
              disabled={busy}
              style={{
                padding: '12px 28px',
                borderRadius: 10,
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.95rem',
                border: 'none',
                cursor: busy ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 14px rgba(16,185,129,0.3)',
              }}
            >
              {busy ? 'Computing Mastery...' : 'Submit Session for Mastery Score →'}
            </button>
          </div>
        </section>
      )}

      {/* 3. Mastery Result Cockpit */}
      {finishResult && (
        <section
          style={{
            padding: 30,
            borderRadius: 16,
            background: 'radial-gradient(ellipse at 50% 0%, rgba(16,185,129,0.15) 0%, rgba(10,15,28,0.95) 100%)',
            border: '1px solid rgba(16,185,129,0.3)',
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            boxShadow: '0 12px 36px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#34d399',
                }}
              >
                EVALUATION COMPLETED · REAL BKT LOGGED
              </span>
              <h2 style={{margin: '6px 0 0 0', fontSize: '1.8rem', fontWeight: 800, color: '#f8fafc'}}>
                Practice Diagnostic Summary
              </h2>
            </div>
            <StatusBadge
              intent={
                finishResult.state === 'mastered'
                  ? 'success'
                  : finishResult.state === 'developing'
                  ? 'warning'
                  : 'danger'
              }
            >
              {finishResult.state.toUpperCase()}
            </StatusBadge>
          </div>

          {/* Metric Grid */}
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16}}>
            <MetricCard
              label="Evaluation Accuracy"
              value={`${finishResult.accuracy}%`}
              note={`${finishResult.correct} of ${finishResult.total} questions verified correct`}
            />
            <MetricCard
              label="XP Awarded"
              value={`+${finishResult.xp?.xp_gained ?? 20} XP`}
              note="Activity points credited to gamification ledger"
            />
            <MetricCard
              label="Bayesian Knowledge State"
              value={finishResult.state === 'mastered' ? 'Mastered' : finishResult.state === 'developing' ? 'Developing' : 'Remediation'}
              note="Calculated mastery transition"
            />
            <MetricCard
              label="Spaced Review Interval"
              value={finishResult.next_review}
              note="Scheduled for optimal long-term memory retention"
            />
          </div>

          {/* Action Row */}
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8}}>
            <button
              type="button"
              onClick={() => {
                setFinishResult(null);
                setSession(null);
              }}
              style={{
                padding: '10px 20px',
                borderRadius: 8,
                background: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Practice Another Topic
            </button>
            <button
              type="button"
              onClick={() => router.push('/curriculum')}
              style={{
                padding: '10px 20px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.06)',
                color: '#e2e8f0',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: '1px solid rgba(255,255,255,0.12)',
                cursor: 'pointer',
              }}
            >
              Back to Global Curriculum Explorer
            </button>
            <button
              type="button"
              onClick={() => router.push('/learning-os')}
              style={{
                padding: '10px 20px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.06)',
                color: '#e2e8f0',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: '1px solid rgba(255,255,255,0.12)',
                cursor: 'pointer',
              }}
            >
              View Learning Graph OS
            </button>
          </div>
        </section>
      )}

      {/* Feature capabilities info */}
      <section style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16}}>
        <article
          style={{
            padding: 18,
            borderRadius: 12,
            background: 'rgba(15,20,35,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{margin: '0 0 6px 0', fontSize: '0.95rem', color: '#f8fafc'}}>Timed & Exam Modes</h3>
          <p style={{margin: 0, fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5}}>
            Exam mode simulates real CBSE/Cambridge board conditions with strictly enforced durations and structured step marking.
          </p>
        </article>
        <article
          style={{
            padding: 18,
            borderRadius: 12,
            background: 'rgba(15,20,35,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{margin: '0 0 6px 0', fontSize: '0.95rem', color: '#f8fafc'}}>Weakness Remediation</h3>
          <p style={{margin: 0, fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5}}>
            Identifies conceptual gaps in prerequisite chains and generates focused drills until foundational mastery is restored.
          </p>
        </article>
        <article
          style={{
            padding: 18,
            borderRadius: 12,
            background: 'rgba(15,20,35,0.6)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{margin: '0 0 6px 0', fontSize: '0.95rem', color: '#f8fafc'}}>Spaced Memory Scheduling</h3>
          <p style={{margin: 0, fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5}}>
            Every completed practice trial updates your forgetting curve interval, scheduling proactive reviews before retention decays.
          </p>
        </article>
      </section>
    </div>
  );
}

export default function Practice() {
  return (
    <Suspense
      fallback={
        <div style={{padding: 40, textAlign: 'center', color: '#94a3b8'}}>
          Loading Practice Engine…
        </div>
      }
    >
      <PracticeInner />
    </Suspense>
  );
}
