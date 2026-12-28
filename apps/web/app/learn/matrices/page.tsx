'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import LearningContextBar from '../../../components/LearningContextBar';
import {
  computeMatricesCompletionPercent,
  DIAGNOSTIC_ITEMS,
  emptyMatricesProgress,
  getReviewedMatricesExplanation,
  GUIDED_PRACTICE_ITEMS,
  INDEPENDENT_QUESTION,
  INDEPENDENT_RETRY_QUESTION,
  isMatricesMasteryEarned,
  loadMatricesProgress,
  MATRICES_META,
  MATRICES_SECTIONS,
  MATRICES_WALKTHROUGH_OUTLINE,
  saveMatricesProgress,
  type MatricesJourneyProgress,
} from '../../../lib/matricesJourney';
import { buildContextHref, loadStudentProfile, saveLearningContext } from '../../../lib/studentProfile';
import { addFlashcardToDeck, logStudyActivity, recordPracticeResult } from '../../../lib/masteryStore';

interface TutorExchange {
  question: string;
  title: string;
  body: string;
  sourceLabel: string;
}

const QUICK_QUESTIONS = [
  'Why is matrix multiplication not commutative (AB ≠ BA)?',
  'How do I check if a matrix has an inverse?',
  'Explain transpose and the reversal law (AB)ᵀ = Bᵀ Aᵀ',
];

export default function MatricesLearningJourneyPage() {
  const [progress, setProgress] = useState<MatricesJourneyProgress>(emptyMatricesProgress());
  const [hydrated, setHydrated] = useState(false);

  // Tutor section state
  const [aiDisabledMode, setAiDisabledMode] = useState(true);
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorBusy, setTutorBusy] = useState(false);
  const [exchanges, setExchanges] = useState<TutorExchange[]>([]);

  // Guided practice state
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});
  const [guidedSelection, setGuidedSelection] = useState<Record<string, number>>({});

  // Independent question & retry state
  const [independentChoice, setIndependentChoice] = useState<number | null>(null);
  const [retryChoice, setRetryChoice] = useState<number | null>(null);

  useEffect(() => {
    const profile = loadStudentProfile();
    saveLearningContext({
      curriculumId: MATRICES_META.curriculumId,
      curriculumLabel: MATRICES_META.curriculumLabel,
      gradeOrYear: MATRICES_META.gradeOrYear,
      subject: MATRICES_META.subject,
      chapter: MATRICES_META.chapter,
      language: profile?.language || 'English',
      lessonSlug: MATRICES_META.lessonSlug,
      lessonTitle: MATRICES_META.lessonTitle,
    });
    const saved = loadMatricesProgress();
    setProgress(saved);
    if (saved.independentSelectedIndex !== null) {
      setIndependentChoice(saved.independentSelectedIndex);
    }
    if (saved.retrySelectedIndex !== null) {
      setRetryChoice(saved.retrySelectedIndex);
    }
    setHydrated(true);
  }, []);

  const completionPct = useMemo(() => computeMatricesCompletionPercent(progress), [progress]);

  const sharedCtx = useMemo(
    () => ({
      curriculumId: MATRICES_META.curriculumId,
      curriculumLabel: MATRICES_META.curriculumLabel,
      gradeOrYear: MATRICES_META.gradeOrYear,
      subject: MATRICES_META.subject,
      chapter: MATRICES_META.chapter,
      language: 'English',
      lessonSlug: MATRICES_META.lessonSlug,
      lessonTitle: MATRICES_META.lessonTitle,
    }),
    []
  );

  function updateProgress(updater: (prev: MatricesJourneyProgress) => MatricesJourneyProgress) {
    setProgress(prev => {
      const next = saveMatricesProgress(updater(prev));
      return next;
    });
  }

  function handleMarkMaterialReviewed() {
    updateProgress(p => ({ ...p, materialReviewed: true }));
    logStudyActivity('Global Syllabus', 'Reviewed TSBIE 1st Year MPC Mathematics: Matrices material');
  }

  function handleMarkLectureReviewed() {
    updateProgress(p => ({ ...p, lectureReviewed: true }));
    logStudyActivity('Lectures', 'Completed Matrices structured walkthrough (TSBIE 1st Year MPC)');
  }

  async function handleAskTutor(rawQuestion?: string) {
    const q = (rawQuestion ?? tutorQuestion).trim();
    if (!q) return;
    setTutorBusy(true);
    setTutorQuestion('');

    let answer: TutorExchange | null = null;

    if (!aiDisabledMode) {
      try {
        const res = await fetch('/api/tutor/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `[Telangana Intermediate 1st Year MPC · Mathematics · Matrices] ${q}`,
            explain_level: 'intermediate',
          }),
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.answer) {
            answer = {
              question: q,
              title: 'Live Tutor Response',
              body: String(data.answer),
              sourceLabel: 'Live Backend Tutor',
            };
          }
        }
      } catch {
        // Fall through cleanly to reviewed educational explanation
      }
    }

    if (!answer) {
      const reviewed = getReviewedMatricesExplanation(q);
      answer = {
        question: q,
        title: reviewed.title,
        body: reviewed.body,
        sourceLabel: reviewed.sourceLabel,
      };
    }

    setExchanges(prev => [...prev, answer!]);
    updateProgress(p => ({
      ...p,
      tutorAsked: true,
      tutorQuestionsCount: p.tutorQuestionsCount + 1,
    }));
    logStudyActivity('AI Tutor', `Asked contextual Matrices question: ${q.slice(0, 60)}`);
    setTutorBusy(false);
  }

  function handleGuidedAnswer(itemId: string, optionIdx: number, correctIdx: number) {
    setGuidedSelection(prev => ({ ...prev, [itemId]: optionIdx }));
    const isCorrect = optionIdx === correctIdx;
    updateProgress(p => {
      const completed = Array.from(new Set([...p.guidedCompletedIds, itemId]));
      const correct = isCorrect
        ? Array.from(new Set([...p.guidedCorrectIds, itemId]))
        : p.guidedCorrectIds.filter(id => id !== itemId);
      return { ...p, guidedCompletedIds: completed, guidedCorrectIds: correct };
    });
    recordPracticeResult('Mathematics', isCorrect, isCorrect ? undefined : 'Matrices Guided Practice');
  }

  function handleSubmitIndependent() {
    if (independentChoice === null) return;
    const isCorrect = independentChoice === INDEPENDENT_QUESTION.correctIndex;
    updateProgress(p => ({
      ...p,
      independentSubmitted: true,
      independentCorrect: isCorrect,
      independentSelectedIndex: independentChoice,
    }));
    recordPracticeResult('Mathematics', isCorrect, isCorrect ? undefined : 'Matrix Inverse (2x2)');
    logStudyActivity(
      'Practice',
      `Completed Matrices independent check (${isCorrect ? 'correct' : 'needs review'})`
    );
  }

  function handleDiagnosticAnswer(itemId: string, optIdx: number) {
    const item = DIAGNOSTIC_ITEMS.find(d => d.id === itemId);
    const chosen = item?.options[optIdx];
    updateProgress(p => {
      const nextAnswers = { ...p.diagnosticAnswers, [itemId]: optIdx };
      const mistakes = new Set(p.diagnosedMistakes);
      if (chosen && !chosen.isCorrect && chosen.mistakeTitle) {
        mistakes.add(chosen.mistakeTitle);
      }
      return {
        ...p,
        diagnosticAnswers: nextAnswers,
        diagnosedMistakes: Array.from(mistakes),
      };
    });
  }

  function handleSubmitRetry() {
    if (retryChoice === null) return;
    const isCorrect = retryChoice === INDEPENDENT_RETRY_QUESTION.correctIndex;
    updateProgress(p => ({
      ...p,
      retrySubmitted: true,
      retryCorrect: isCorrect,
      retrySelectedIndex: retryChoice,
    }));
    recordPracticeResult('Mathematics', isCorrect, isCorrect ? undefined : 'Matrix Inverse Retry (2x2)');
    logStudyActivity(
      'Practice',
      `Completed Matrices independent retry (${isCorrect ? 'verified' : 'needs review'})`
    );
  }

  function handleScheduleRevision() {
    const hasMistake = progress.diagnosedMistakes.length > 0 || (progress.independentSubmitted && !progress.independentCorrect);
    const daysOffset = hasMistake ? 1 : 3;
    const target = new Date(Date.now() + daysOffset * 86400000);
    const iso = target.toISOString().slice(0, 10);
    addFlashcardToDeck(
      'Mathematics',
      'For a 2×2 matrix A = [[a, b], [c, d]], state |A|, adj(A), and the condition for A⁻¹ to exist.',
      '|A| = ad − bc. adj(A) = [[d, −b], [−c, a]]. A⁻¹ = (1/|A|)·adj(A) exists if and only if |A| ≠ 0.'
    );
    updateProgress(p => ({ ...p, revisionScheduledFor: iso }));
    logStudyActivity('Flashcards', `Scheduled Matrices follow-up revision for ${iso}`);
  }

  function handleResetJourney() {
    const clean = saveMatricesProgress(emptyMatricesProgress());
    setProgress(clean);
    setExchanges([]);
    setGuidedSelection({});
    setIndependentChoice(null);
    setRetryChoice(null);
  }

  const masteryEarned = isMatricesMasteryEarned(progress);
  const recommendationReason = progress.diagnosedMistakes.length > 0
    ? `Selected because your diagnostic identified: ${progress.diagnosedMistakes[0]}.`
    : masteryEarned
      ? 'Selected because you passed an independent unassisted inverse check.'
      : 'Selected because lecture/material review alone does not earn mastery — an independent check is required.';

  const cardStyle: React.CSSProperties = {
    padding: '20px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '12px',
  };

  const btnStyle: React.CSSProperties = {
    padding: '9px 14px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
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

  if (!hydrated) {
    return (
      <main id="main-content" style={{ maxWidth: '960px', margin: '0 auto', padding: '24px 16px' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading Matrices learning journey...</p>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '960px',
        margin: '0 auto',
        padding: '24px 16px 72px',
        display: 'grid',
        gap: '20px',
      }}
    >
      <LearningContextBar currentModule="matrices" />

      {/* Header */}
      <header style={cardStyle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {MATRICES_META.curriculumLabel} · {MATRICES_META.paper}
            </p>
            <h1 style={{ margin: '0 0 6px', fontSize: '28px', fontWeight: 700 }}>
              Chapter 3: Matrices — Complete Guided Journey
            </h1>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
              {MATRICES_META.reviewLabel} · Est. {MATRICES_META.estimatedMinutes} min · Works 100% without paid AI APIs
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div data-testid="matrices-completion-pct" style={{ fontSize: '24px', fontWeight: 700 }}>
              {completionPct}%
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Device-local progress</span>
          </div>
        </div>
        <div
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Matrices journey completion"
          style={{ height: '6px', borderRadius: '999px', background: 'var(--border)', overflow: 'hidden' }}
        >
          <div style={{ width: `${completionPct}%`, height: '100%', background: 'var(--text-primary)', transition: 'width 0.25s ease' }} />
        </div>
      </header>

      {/* Step 0: Initial Diagnostic & Mistake Recovery */}
      <section aria-label="Initial Diagnostic and Mistake Identification" data-testid="matrices-diagnostic" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>0. Quick Diagnostic (Pinpoint Specific Mistakes)</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {Object.keys(progress.diagnosticAnswers).length}/{DIAGNOSTIC_ITEMS.length} checked · Assisted diagnosis
          </span>
        </div>

        <div style={{ display: 'grid', gap: '12px' }}>
          {DIAGNOSTIC_ITEMS.map(item => {
            const pickedIdx = progress.diagnosticAnswers[item.id];
            const chosen = pickedIdx !== undefined ? item.options[pickedIdx] : null;
            return (
              <div
                key={item.id}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <strong style={{ fontSize: '14px' }}>{item.prompt}</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {item.options.map((opt, idx) => (
                    <button
                      key={opt.label}
                      type="button"
                      data-testid={`diag-${item.id}-opt-${idx}`}
                      onClick={() => handleDiagnosticAnswer(item.id, idx)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: pickedIdx === idx ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                        background: pickedIdx === idx ? 'var(--bg-muted)' : 'transparent',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {chosen && (
                  <div
                    role="status"
                    data-testid={`diag-feedback-${item.id}`}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-elevated)',
                      fontSize: '13px',
                      display: 'grid',
                      gap: '6px',
                    }}
                  >
                    {chosen.isCorrect ? (
                      <strong>Correct — prerequisite verified.</strong>
                    ) : (
                      <>
                        <strong>Identified Mistake: {chosen.mistakeTitle}</strong>
                        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                          <strong>Prerequisite Explanation:</strong> {chosen.prerequisiteExplanation}
                        </p>
                        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                          <strong>Guided Correction (Assisted):</strong> {chosen.guidedCorrection}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 1: Reviewed Learning Material */}
      <section aria-label="Step 1 Reviewed Learning Material" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>1. Reviewed Learning Material</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {progress.materialReviewed ? 'Completed' : 'Not yet completed'}
          </span>
        </div>

        <div style={{ display: 'grid', gap: '12px' }}>
          {MATRICES_SECTIONS.map(sec => (
            <article
              key={sec.id}
              style={{
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-primary)',
                display: 'grid',
                gap: '8px',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>{sec.title}</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{sec.summary}</p>
              <pre
                style={{
                  margin: 0,
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  fontSize: '12px',
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font-mono, monospace)',
                }}
              >
                {sec.formulaBlock}
              </pre>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5 }}>
                <strong>Worked Example:</strong> {sec.workedExample}
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
                <strong>Exam Note:</strong> {sec.examTip}
              </p>
            </article>
          ))}
        </div>

        <div>
          <button
            type="button"
            onClick={handleMarkMaterialReviewed}
            data-testid="matrices-mark-material"
            style={progress.materialReviewed ? btnStyle : primaryBtnStyle}
          >
            {progress.materialReviewed ? 'Material Reviewed' : 'Mark Material Reviewed'}
          </button>
        </div>
      </section>

      {/* Step 2: Lecture & Clearly Labelled Walkthrough */}
      <section aria-label="Step 2 Lecture and Structured Walkthrough" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>2. Lecture &amp; Structured Walkthrough</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {progress.lectureReviewed ? 'Completed' : 'Clearly labelled reviewed walkthrough'}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Review the structured Matrices walkthrough below, or open educator lectures in the Video Lectures library with
          your Mathematics · Matrices context preserved.
        </p>

        <div style={{ display: 'grid', gap: '8px' }}>
          {MATRICES_WALKTHROUGH_OUTLINE.map(item => (
            <div
              key={item.step}
              style={{
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-primary)',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                {item.step} · Reviewed Walkthrough Segment
              </span>
              <div style={{ fontSize: '14px', fontWeight: 600, marginTop: '2px' }}>{item.title}</div>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>{item.note}</p>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            onClick={handleMarkLectureReviewed}
            data-testid="matrices-mark-lecture"
            style={progress.lectureReviewed ? btnStyle : primaryBtnStyle}
          >
            {progress.lectureReviewed ? 'Walkthrough Completed' : 'Mark Walkthrough Completed'}
          </button>
          <Link href={buildContextHref('/video-lectures', sharedCtx)} style={btnStyle}>
            Browse Related Video Lectures
          </Link>
        </div>
      </section>

      {/* Step 3: Contextual Tutor Question (AI-Disabled Safe) */}
      <section aria-label="Step 3 Contextual Tutor Question" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>3. Ask a Contextual Matrices Question</h2>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={aiDisabledMode}
              onChange={e => setAiDisabledMode(e.target.checked)}
              data-testid="matrices-ai-disabled-toggle"
            />
            AI-disabled mode (use reviewed explanations only)
          </label>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {QUICK_QUESTIONS.map(q => (
            <button
              key={q}
              type="button"
              onClick={() => handleAskTutor(q)}
              style={{ ...btnStyle, fontSize: '12px', fontWeight: 500 }}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            handleAskTutor();
          }}
          style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            value={tutorQuestion}
            onChange={e => setTutorQuestion(e.target.value)}
            placeholder="Ask about multiplication order, inverse, determinant, or Cramer's rule..."
            aria-label="Ask a contextual Matrices question"
            data-testid="matrices-tutor-input"
            style={{
              flex: '1 1 240px',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              fontSize: '13px',
            }}
          />
          <button
            type="submit"
            disabled={tutorBusy}
            data-testid="matrices-tutor-submit"
            style={primaryBtnStyle}
          >
            {tutorBusy ? 'Checking...' : 'Ask'}
          </button>
          <Link href={buildContextHref('/tutor', sharedCtx)} style={btnStyle}>
            Open Full Tutor
          </Link>
        </form>

        {exchanges.length > 0 && (
          <div style={{ display: 'grid', gap: '10px' }} data-testid="matrices-tutor-responses">
            {exchanges.map((ex, i) => (
              <div
                key={i}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  display: 'grid',
                  gap: '6px',
                }}
              >
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Question: {ex.question}</div>
                <strong style={{ fontSize: '14px' }}>{ex.title}</strong>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13px', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                  {ex.body}
                </pre>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>{ex.sourceLabel}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 4: Guided Practice */}
      <section aria-label="Step 4 Guided Practice" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>4. Guided Practice</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {progress.guidedCompletedIds.length}/{GUIDED_PRACTICE_ITEMS.length} answered
          </span>
        </div>

        <div style={{ display: 'grid', gap: '14px' }}>
          {GUIDED_PRACTICE_ITEMS.map((item, idx) => {
            const picked = guidedSelection[item.id];
            const answered = picked !== undefined || progress.guidedCompletedIds.includes(item.id);
            const isCorrect =
              picked !== undefined ? picked === item.correctIndex : progress.guidedCorrectIds.includes(item.id);
            return (
              <div
                key={item.id}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 600 }}>
                  Q{idx + 1}. {item.prompt}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowHint(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                    style={{ ...btnStyle, padding: '5px 10px', fontSize: '12px' }}
                  >
                    {showHint[item.id] ? 'Hide Hint' : 'Show Hint'}
                  </button>
                  {showHint[item.id] && (
                    <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Hint: {item.hint}
                    </p>
                  )}
                </div>

                <div style={{ display: 'grid', gap: '8px' }}>
                  {item.options.map((opt, optIdx) => {
                    const selected = picked === optIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        data-testid={`guided-${item.id}-opt-${optIdx}`}
                        onClick={() => handleGuidedAnswer(item.id, optIdx, item.correctIndex)}
                        style={{
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: selected ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                          background: selected ? 'var(--bg-muted)' : 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div
                    role="status"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-elevated)',
                      fontSize: '13px',
                    }}
                  >
                    <strong>{isCorrect ? 'Correct.' : 'Review the step:'}</strong> {item.stepByStepSolution}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 5: Independent Question */}
      <section aria-label="Step 5 Independent Exam Question" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>5. Independent Check</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {progress.independentSubmitted
              ? progress.independentCorrect
                ? 'Solved accurately'
                : 'Submitted — review feedback'
              : 'No hints — test yourself'}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>{INDEPENDENT_QUESTION.prompt}</p>

        <div style={{ display: 'grid', gap: '8px' }}>
          {INDEPENDENT_QUESTION.options.map((opt, idx) => {
            const selected = independentChoice === idx;
            return (
              <button
                key={opt}
                type="button"
                data-testid={`independent-opt-${idx}`}
                onClick={() => setIndependentChoice(idx)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: selected ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                  background: selected ? 'var(--bg-muted)' : 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <div>
          <button
            type="button"
            disabled={independentChoice === null}
            onClick={handleSubmitIndependent}
            data-testid="independent-submit-btn"
            style={independentChoice === null ? { ...btnStyle, opacity: 0.5, cursor: 'not-allowed' } : primaryBtnStyle}
          >
            Submit Independent Answer
          </button>
        </div>

        {progress.independentSubmitted && (
          <div
            role="status"
            data-testid="independent-feedback"
            style={{
              padding: '14px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              background: 'var(--bg-primary)',
              fontSize: '13px',
              lineHeight: 1.55,
            }}
          >
            <strong style={{ display: 'block', marginBottom: '6px' }}>
              {progress.independentCorrect
                ? 'Correct — full TSBIE method verified.'
                : 'Not quite — review the exact TSBIE solution steps:'}
            </strong>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: 'var(--text-secondary)' }}>
              {INDEPENDENT_QUESTION.rubricFeedback}
            </pre>
          </div>
        )}

        {/* Independent Retry with Different Question Values */}
        <div
          data-testid="independent-retry-box"
          style={{
            marginTop: '8px',
            padding: '14px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--bg-primary)',
            display: 'grid',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <strong style={{ fontSize: '14px' }}>Independent Retry (New Matrix Values)</strong>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Unassisted · Verifies transfer</span>
          </div>
          <p style={{ margin: 0, fontSize: '13px' }}>{INDEPENDENT_RETRY_QUESTION.prompt}</p>
          <div style={{ display: 'grid', gap: '8px' }}>
            {INDEPENDENT_RETRY_QUESTION.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                data-testid={`retry-opt-${idx}`}
                onClick={() => setRetryChoice(idx)}
                style={{
                  textAlign: 'left',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: retryChoice === idx ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                  background: retryChoice === idx ? 'var(--bg-muted)' : 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                {opt}
              </button>
            ))}
          </div>
          <div>
            <button
              type="button"
              disabled={retryChoice === null}
              onClick={handleSubmitRetry}
              data-testid="retry-submit-btn"
              style={retryChoice === null ? { ...btnStyle, opacity: 0.5, cursor: 'not-allowed' } : primaryBtnStyle}
            >
              Submit Independent Retry
            </button>
          </div>
          {progress.retrySubmitted && (
            <div role="status" data-testid="retry-feedback" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              <strong>{progress.retryCorrect ? 'Independent Retry Verified!' : 'Needs another review:'}</strong>{' '}
              {INDEPENDENT_RETRY_QUESTION.rubricFeedback}
            </div>
          )}
        </div>
      </section>

      {/* Step 6: Genuine Progress & Next Recommended Activity */}
      <section aria-label="Progress and Next Step" data-testid="matrices-next-step" style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>6. Genuine Progress, Mastery &amp; Revision</h2>
          <button type="button" onClick={handleResetJourney} style={{ ...btnStyle, fontSize: '12px', padding: '6px 10px' }}>
            Reset Journey Progress
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Journey Steps</div>
            <div style={{ fontSize: '20px', fontWeight: 700 }}>{completionPct}%</div>
          </div>
          <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Assisted Practice</div>
            <div style={{ fontSize: '20px', fontWeight: 700 }}>
              {progress.guidedCorrectIds.length}/{GUIDED_PRACTICE_ITEMS.length}
            </div>
          </div>
          <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Independent Mastery</div>
            <div data-testid="matrices-mastery-status" style={{ fontSize: '15px', fontWeight: 700, marginTop: '4px' }}>
              {masteryEarned ? 'Mastery Earned (Independent)' : 'Not Yet Mastered'}
            </div>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          <strong>Why this recommendation was selected:</strong> {recommendationReason}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleScheduleRevision}
            data-testid="matrices-schedule-revision-btn"
            style={primaryBtnStyle}
          >
            {progress.revisionScheduledFor
              ? `Revision Scheduled (${progress.revisionScheduledFor})`
              : 'Schedule Follow-Up Revision'}
          </button>
          <Link href={buildContextHref('/practice', sharedCtx)} style={btnStyle}>
            Continue to Mathematics Practice
          </Link>
          <Link href="/progress" style={btnStyle}>
            View Progress Dashboard
          </Link>
        </div>

        <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>
          Assisted answers and lecture completion never award mastery alone. Progress is stored device-locally for guest learners.
        </p>
      </section>
    </main>
  );
}
