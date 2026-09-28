'use client';

import React, { useState, useEffect } from 'react';
import { useLearningLoop } from './useLearningLoop';
import { api } from '../api';
import { BlockRenderer, type CompositeLesson } from '../content';
import { PageIntro } from '../experience/PageIntro';
import { SectionHeader } from '../experience/SectionHeader';
import { MetricCard } from '../experience/MetricCard';
import { StatusBadge } from '../experience/StatusBadge';
import { CosmicBackdrop } from '../experience/CosmicBackdrop';
import { ReadabilityOverlay } from '../experience/ReadabilityOverlay';
import { LoadingState, ErrorState, EmptyState } from '../experience/ExperienceStates';

/**
 * First Real Learning OS Vertical Slice:
 * Goal -> Curriculum -> Learning Path -> Next Action -> Lesson -> Practice -> Assessment -> Mastery -> Progress.
 */
export function VerticalLearningSlice() {
  const {
    loading,
    error,
    goal,
    curriculum,
    availablePacks,
    pathSteps,
    nextAction,
    progress,
    activeLesson,
    lessonLoading,
    activePractice,
    practiceAnswers,
    practiceConfidence,
    practiceResult,
    practiceSubmitting,
    selectCurriculumPack,
    updateGoal,
    openLesson,
    completeLesson,
    startPractice,
    submitPractice,
    setPracticeAnswers,
    setPracticeConfidence,
    closeLesson,
    closePractice,
    fetchLoopState,
  } = useLearningLoop();

  const [editingGoal, setEditingGoal] = useState(false);
  const [goalTitleInput, setGoalTitleInput] = useState('');
  const [selectedPackInput, setSelectedPackInput] = useState('');
  const [compositeLesson, setCompositeLesson] = useState<CompositeLesson | null>(null);
  const [loadingComposite, setLoadingComposite] = useState(false);
  const [currentLessonStep, setCurrentLessonStep] = useState<number>(1);

  // Auto-activate lesson and step from URL search parameters if passed
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const packParam = urlParams.get('pack');
      const topicParam = urlParams.get('topic');
      const stepParam = urlParams.get('step');
      if (packParam && topicParam && !activeLesson) {
        openLesson(packParam, topicParam);
      }
      if (stepParam) {
        const stepNum = parseInt(stepParam, 10);
        if (!isNaN(stepNum) && stepNum >= 1) {
          setCurrentLessonStep(stepNum);
        }
      }
    }
  }, [openLesson, activeLesson]);

  const handleStepSelect = async (stepNum: number) => {
    setCurrentLessonStep(stepNum);
    if (activeLesson) {
      try {
        await api('/api/os/lesson/session', {
          method: 'POST',
          body: JSON.stringify({
            pack_id: activeLesson.pack_id,
            topic_slug: activeLesson.slug,
            topic_title: activeLesson.topic,
            current_step: stepNum,
            total_steps: activeLesson.lesson.outline?.length || 4,
            status: 'in_progress',
          }),
        });
      } catch {
        // Non-blocking
      }
    }
  };

  useEffect(() => {
    if (activeLesson) {
      let cancelled = false;
      setLoadingComposite(true);
      api<CompositeLesson>(`/api/content/lessons/${activeLesson.pack_id}/${activeLesson.slug}`)
        .then((res) => {
          if (!cancelled) setCompositeLesson(res);
        })
        .catch((err) => {
          console.warn('Fallback to outline view:', err);
          if (!cancelled) setCompositeLesson(null);
        })
        .finally(() => {
          if (!cancelled) setLoadingComposite(false);
        });
      return () => {
        cancelled = true;
      };
    } else {
      setCompositeLesson(null);
    }
  }, [activeLesson?.pack_id, activeLesson?.slug]);

  if (loading && !goal) {
    return <LoadingState label="Connecting to your personal learning universe..." />;
  }

  if (error && !goal) {
    return <ErrorState message={error} onRetry={fetchLoopState} />;
  }

  const handleStartGoalEdit = () => {
    setGoalTitleInput(goal?.title || '');
    setSelectedPackInput(curriculum?.id || 'in-cbse-10');
    setEditingGoal(true);
  };

  const handleSaveGoal = async () => {
    if (!goalTitleInput.trim()) return;
    await updateGoal(goalTitleInput.trim(), selectedPackInput);
    setEditingGoal(false);
  };

  return (
    <div className="vertical-learning-slice" style={{ position: 'relative', width: '100%', minHeight: '100vh' }}>
      <CosmicBackdrop density="normal" showStars={true} />
      <ReadabilityOverlay opacity={0.65} />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: '1200px',
          margin: '0 auto',
          padding: 'var(--space-xl, 32px) var(--space-md, 16px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-xl, 32px)',
        }}
      >
        {/* Hero Header */}
        <PageIntro
          eyebrow="Universal Learning OS · Phase 1 Vertical Slice"
          title="Your Active Learning Trajectory"
          description="Every goal, curriculum node, lesson, practice attempt, and mastery score connects into a single continuous learning loop."
        />

        {/* 1. Goal & Curriculum Selector */}
        <section
          style={{
            padding: 'var(--space-lg, 24px)',
            borderRadius: 'var(--radius-xl, 16px)',
            backgroundColor: 'var(--color-surface, rgba(20,25,38,0.75))',
            border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.1))',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span style={{ fontSize: 'var(--font-size-xs, 0.75rem)', fontWeight: 700, color: 'var(--color-primary-light, #a5b4fc)', textTransform: 'uppercase' }}>
                Active Goal & Curriculum Horizon
              </span>
              <h2 style={{ margin: '6px 0', fontSize: 'var(--font-size-xl, 1.25rem)' }}>
                {goal?.title || 'No active goal set'}
              </h2>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm, 0.875rem)', color: 'var(--color-text-secondary, #94a3b8)' }}>
                Curriculum Pack: <strong>{curriculum?.name}</strong> ({curriculum?.country} · {curriculum?.level}) · {curriculum?.topics_count} total syllabus topics
              </p>
            </div>

            <button
              type="button"
              onClick={editingGoal ? () => setEditingGoal(false) : handleStartGoalEdit}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-md, 8px)',
                backgroundColor: 'var(--color-surface-hover, rgba(255,255,255,0.1))',
                border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.15))',
                color: 'var(--color-text-primary, #f8fafc)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm, 0.875rem)',
                fontWeight: 600,
              }}
            >
              {editingGoal ? 'Cancel' : 'Change Goal or Board'}
            </button>
          </div>

          {editingGoal && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--color-border-subtle, rgba(255,255,255,0.1))', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 'var(--font-size-xs, 0.75rem)', fontWeight: 600, marginBottom: 6, color: 'var(--color-text-secondary, #94a3b8)' }}>
                  Learner Goal Description
                </label>
                <input
                  type="text"
                  value={goalTitleInput}
                  onChange={(e) => setGoalTitleInput(e.target.value)}
                  placeholder="e.g. Master High School Mathematics & Physics"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.2))',
                    backgroundColor: 'rgba(0,0,0,0.3)',
                    color: '#fff',
                    fontSize: '0.875rem',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 'var(--font-size-xs, 0.75rem)', fontWeight: 600, marginBottom: 6, color: 'var(--color-text-secondary, #94a3b8)' }}>
                  Authoritative Curriculum Pack (23 International Syllabi Available)
                </label>
                <select
                  value={selectedPackInput}
                  onChange={(e) => setSelectedPackInput(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.2))',
                    backgroundColor: '#151b28',
                    color: '#fff',
                    fontSize: '0.875rem',
                  }}
                >
                  {availablePacks.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.country}] {p.name} ({p.level})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={handleSaveGoal}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-primary, #6366f1)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save Learning Horizon
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 2. Deterministic Next Best Learning Action */}
        {nextAction && (
          <section
            style={{
              padding: 'var(--space-lg, 24px)',
              borderRadius: 'var(--radius-xl, 16px)',
              backgroundColor: 'rgba(99,102,241,0.08)',
              border: '1px solid var(--color-primary, #6366f1)',
              boxShadow: '0 0 24px rgba(99,102,241,0.15)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-md, 16px)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--color-primary, #6366f1)',
                    color: '#fff',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                  }}
                >
                  Next Best Learning Action
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    color: 'var(--color-text-secondary, #cbd5e1)',
                  }}
                >
                  Rule: {nextAction.why_this_action}
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary, #94a3b8)' }}>
                Deterministic · Evidence-Grounded
              </span>
            </div>

            <div>
              <h3 style={{ margin: '4px 0 8px 0', fontSize: 'var(--font-size-xl, 1.25rem)', color: '#fff' }}>
                {nextAction.title}
              </h3>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm, 0.875rem)', color: 'var(--color-text-secondary, #cbd5e1)', lineHeight: 1.5 }}>
                {nextAction.reason}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  if (nextAction.type === 'start_lesson') {
                    openLesson(nextAction.pack_id, nextAction.slug);
                  } else {
                    startPractice(nextAction.topic);
                  }
                }}
                style={{
                  padding: '12px 24px',
                  borderRadius: 'var(--radius-md, 8px)',
                  backgroundColor: 'var(--color-primary, #6366f1)',
                  color: '#fff',
                  border: 'none',
                  fontSize: 'var(--font-size-base, 1rem)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>{nextAction.action_cta}</span> →
              </button>

              <button
                type="button"
                onClick={() => startPractice(nextAction.topic)}
                style={{
                  padding: '12px 20px',
                  borderRadius: 'var(--radius-md, 8px)',
                  backgroundColor: 'transparent',
                  color: 'var(--color-text-primary, #f8fafc)',
                  border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.2))',
                  fontSize: 'var(--font-size-sm, 0.875rem)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Direct Practice Session
              </button>
            </div>
          </section>
        )}

        {/* 3. Active Lesson Viewer Modal / Box */}
        {activeLesson && (
          <section
            style={{
              padding: 'var(--space-lg, 24px)',
              borderRadius: 'var(--radius-xl, 16px)',
              backgroundColor: 'var(--color-surface, rgba(17,24,39,0.95))',
              border: '1px solid var(--color-primary-light, #818cf8)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-primary-light, #818cf8)', textTransform: 'uppercase' }}>
                  Lesson Unit · {activeLesson.subject} · {activeLesson.unit}
                </span>
                <h3 style={{ margin: '4px 0', fontSize: '1.25rem' }}>{activeLesson.topic}</h3>
              </div>
              <button
                type="button"
                onClick={closeLesson}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {activeLesson.is_blocked && (
              <div style={{ padding: 12, borderRadius: 8, backgroundColor: 'rgba(239,68,68,0.15)', borderLeft: '4px solid #ef4444' }}>
                <strong style={{ color: '#ef4444', display: 'block' }}>Prerequisite Gap Advisory</strong>
                <span style={{ fontSize: '0.85rem', color: '#fca5a5' }}>{activeLesson.blocking_reason}</span>
              </div>
            )}

            {loadingComposite && (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--color-primary-light, #a5b4fc)', fontSize: '0.9rem' }}>
                Loading interactive multimodal content...
              </div>
            )}

            {compositeLesson && compositeLesson.blocks && compositeLesson.blocks.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border-subtle, rgba(255,255,255,0.1))', paddingBottom: 8 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary-light, #a5b4fc)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Multimodal Learning Sequence ({compositeLesson.blocks.length} Blocks · ~{compositeLesson.estimated_minutes} min)
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted, #94a3b8)', fontFamily: 'monospace' }}>
                    Hash: {compositeLesson.content_hash.substring(0, 8)}
                  </span>
                </div>
                {compositeLesson.blocks.map((block) => (
                  <BlockRenderer
                    key={block.id}
                    block={block}
                    packId={activeLesson.pack_id}
                    topicSlug={activeLesson.slug}
                  />
                ))}
              </div>
            ) : (
              <>
                {activeLesson.lesson.outline && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                      <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-text-secondary, #94a3b8)' }}>
                        Pedagogical Outline · Step {currentLessonStep} of {activeLesson.lesson.outline.length}
                      </h4>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary-light, #a5b4fc)' }}>
                        {Math.round((currentLessonStep / activeLesson.lesson.outline.length) * 100)}% Complete
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                      {activeLesson.lesson.outline.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleStepSelect(idx + 1)}
                          style={{
                            flex: 1,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: idx + 1 <= currentLessonStep ? 'var(--color-primary, #6366f1)' : 'rgba(255, 255, 255, 0.12)',
                            border: 'none',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                          aria-label={`Jump to lesson step ${idx + 1}`}
                        />
                      ))}
                    </div>

                    <ul style={{ margin: 0, paddingLeft: 20, color: '#e2e8f0', fontSize: '0.875rem', lineHeight: 1.6 }}>
                      {activeLesson.lesson.outline.map((item, idx) => (
                        <li
                          key={idx}
                          onClick={() => handleStepSelect(idx + 1)}
                          style={{
                            color: idx + 1 === currentLessonStep ? '#fff' : '#94a3b8',
                            fontWeight: idx + 1 === currentLessonStep ? 700 : 400,
                            cursor: 'pointer',
                            padding: '3px 0',
                          }}
                        >
                          {item} {idx + 1 === currentLessonStep && ' 👈 (Current)'}
                        </li>
                      ))}
                    </ul>

                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                      <button
                        type="button"
                        disabled={currentLessonStep <= 1}
                        onClick={() => handleStepSelect(Math.max(1, currentLessonStep - 1))}
                        className="btn btn-ghost"
                        style={{ padding: '6px 12px', fontSize: 12, opacity: currentLessonStep <= 1 ? 0.4 : 1 }}
                      >
                        ← Prev Step
                      </button>
                      <button
                        type="button"
                        disabled={currentLessonStep >= (activeLesson.lesson.outline?.length || 4)}
                        onClick={() => handleStepSelect(Math.min(activeLesson.lesson.outline?.length || 4, currentLessonStep + 1))}
                        className="btn btn-ghost"
                        style={{ padding: '6px 12px', fontSize: 12, opacity: currentLessonStep >= (activeLesson.lesson.outline?.length || 4) ? 0.4 : 1 }}
                      >
                        Next Step →
                      </button>
                    </div>
                  </div>
                )}

                {activeLesson.solved_example && (
                  <div style={{ padding: 14, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--color-primary-light, #a5b4fc)' }}>Worked Pedagogical Method:</strong>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.875rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                      {activeLesson.solved_example}
                    </p>
                  </div>
                )}
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => completeLesson(activeLesson.pack_id, activeLesson.slug)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 8,
                    backgroundColor: 'var(--color-success, #10b981)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✓ Mark Lesson as Studied
                </button>
                <button
                  type="button"
                  onClick={() => startPractice(activeLesson.topic)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 8,
                    backgroundColor: 'var(--color-primary, #6366f1)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Proceed to Practice
                </button>
              </div>

              {activeLesson.downloads.notes && (
                <a
                  href={activeLesson.downloads.notes}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '0.8rem', color: 'var(--color-primary-light, #818cf8)', textDecoration: 'underline' }}
                >
                  Download Official Notes (.md)
                </a>
              )}
            </div>
          </section>
        )}

        {/* 4. Active Practice Session */}
        {activePractice && (
          <section
            style={{
              padding: 'var(--space-lg, 24px)',
              borderRadius: 'var(--radius-xl, 16px)',
              backgroundColor: 'var(--color-surface, rgba(17,24,39,0.95))',
              border: '1px solid var(--color-warning, #f59e0b)',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-warning, #f59e0b)', textTransform: 'uppercase' }}>
                  Targeted Deliberate Practice Session
                </span>
                <h3 style={{ margin: '4px 0', fontSize: '1.25rem' }}>
                  {activePractice.topic} ({activePractice.difficulty})
                </h3>
              </div>
              <button
                type="button"
                onClick={closePractice}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {activePractice.questions.map((q, idx) => (
              <div
                key={q.id}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <strong style={{ fontSize: '0.95rem' }}>
                    {idx + 1}. {q.prompt}
                  </strong>
                  <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)' }}>
                    {q.format}
                  </span>
                </div>

                {q.choices && q.choices.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {q.choices.map((choice, cIdx) => (
                      <label
                        key={cIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 12px',
                          borderRadius: 6,
                          backgroundColor: practiceAnswers[q.id] === cIdx ? 'rgba(99,102,241,0.2)' : 'transparent',
                          cursor: 'pointer',
                          fontSize: '0.875rem',
                        }}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={practiceAnswers[q.id] === cIdx}
                          onChange={() => setPracticeAnswers((prev) => ({ ...prev, [q.id]: cIdx }))}
                        />
                        <span>{choice}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={2}
                    value={(practiceAnswers[q.id] as string) || ''}
                    onChange={(e) => setPracticeAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Provide your explanation..."
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 6,
                      border: '1px solid rgba(255,255,255,0.15)',
                      backgroundColor: 'rgba(0,0,0,0.3)',
                      color: '#fff',
                      fontSize: '0.85rem',
                    }}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Confidence:</span>
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPracticeConfidence((prev) => ({ ...prev, [q.id]: lvl }))}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 4,
                        fontSize: '0.75rem',
                        border: 'none',
                        backgroundColor: (practiceConfidence[q.id] || 3) === lvl ? 'var(--color-primary, #6366f1)' : 'rgba(255,255,255,0.1)',
                        color: '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button
                type="button"
                onClick={submitPractice}
                disabled={practiceSubmitting}
                style={{
                  padding: '12px 24px',
                  borderRadius: 8,
                  backgroundColor: 'var(--color-warning, #f59e0b)',
                  color: '#000',
                  fontWeight: 800,
                  border: 'none',
                  cursor: practiceSubmitting ? 'not-allowed' : 'pointer',
                }}
              >
                {practiceSubmitting ? 'Evaluating Evidence...' : 'Submit Answers & Update Mastery'}
              </button>
            </div>

            {practiceResult && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 8,
                  backgroundColor: 'rgba(16,185,129,0.1)',
                  border: '1px solid #10b981',
                  marginTop: 10,
                }}
              >
                <h4 style={{ margin: '0 0 6px 0', color: '#10b981' }}>
                  Mastery Updated: {practiceResult.mastery_score}% ({practiceResult.state.toUpperCase()})
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#e2e8f0' }}>
                  Scored {practiceResult.correct} of {practiceResult.graded} correct ({practiceResult.accuracy}%).
                  Next recommendation: {practiceResult.next_step}.
                </p>
              </div>
            )}
          </section>
        )}

        {/* 5. Real Progress Analytics (Zero Fake Stats) */}
        {progress && (
          <section>
            <SectionHeader
              title="Empirical Learning Trajectory"
              description="All metrics derived directly from verified evaluation evidence in your personal learning graph."
            />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 'var(--space-md, 16px)',
                marginTop: 'var(--space-md, 16px)',
              }}
            >
              <MetricCard
                label="Curriculum Progress"
                value={`${progress.completed_count} / ${progress.total_count}`}
                note={`${progress.completion_percentage}% of curriculum syllabus completed`}
              />
              <MetricCard
                label="Average Mastery Score"
                value={progress.average_mastery !== null ? `${progress.average_mastery}%` : 'Unrated'}
                note="Weighted BKT accuracy across evaluated concepts"
              />
              <MetricCard
                label="Mastered Topics"
                value={String(progress.mastered_topics_count)}
                note="Proven retention across repeated evaluation trials"
              />
              <MetricCard
                label="Prerequisite Gaps"
                value={String(progress.gaps_count)}
                note="Foundations flagged for remedial reinforcement"
              />
            </div>
          </section>
        )}

        {/* 6. Learning Path Sequence Rail */}
        <section>
          <SectionHeader
            title="Curriculum Learning Path Sequence"
            description={`Sequential topics for ${curriculum?.name || 'your curriculum'}. Click any node to study or practice.`}
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 'var(--space-md, 16px)',
              marginTop: 'var(--space-md, 16px)',
            }}
          >
            {pathSteps.map((step) => (
              <article
                key={step.id}
                onClick={() => openLesson(curriculum?.id || 'in-cbse-10', step.slug)}
                style={{
                  padding: 'var(--space-md, 16px)',
                  borderRadius: 'var(--radius-lg, 12px)',
                  backgroundColor: 'var(--color-surface, rgba(20,25,38,0.7))',
                  border: step.completed
                    ? '1px solid rgba(16,185,129,0.3)'
                    : '1px solid var(--color-border-subtle, rgba(255,255,255,0.08))',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                    Step {step.sequence} · {step.subject}
                  </span>
                  <StatusBadge
                    intent={step.completed ? 'success' : step.status === 'gap' ? 'danger' : 'neutral'}
                  >
                    {step.completed ? 'completed' : step.status}
                  </StatusBadge>
                </div>

                <h4 style={{ margin: '2px 0', fontSize: '0.95rem' }}>{step.title}</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary, #64748b)' }}>
                  Unit: {step.unit}
                </span>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 8,
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                  }}
                >
                  <span style={{ color: '#94a3b8' }}>{step.attempts} attempts</span>
                  <strong>{step.mastery !== null && step.mastery !== undefined ? `${step.mastery}%` : '—'}</strong>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
