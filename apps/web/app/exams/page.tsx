'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { WORLD_SYLLABUS_ATLAS } from '../../lib/globalSyllabusAtlas';
import {
  buildStructuredExamPaper,
  type StructuredExamPaper,
} from '../../lib/globalExamPapers';
import {
  EXAM_MARKING_SCHEMES,
  evaluateTimedExam,
  type ExamMarkingScheme,
  type TimedExamEvaluation,
} from '../../lib/timedExamEngine';
import { RichAcademicMarkdown } from '../../lib/richMarkdown';
import { addFlashcardToDeck, logStudyActivity } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

const SUBJECTS = ['Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science'];

interface GradedItem {
  qId: string;
  qNo: number;
  awarded: number;
  max: number;
  status: 'FULL MARKS' | 'PARTIAL CREDIT' | 'NEEDS REVIEW';
  feedback: string;
}

export default function GlobalExamsPage() {
  const [boardId, setBoardId] = useState<string>('in-cbse');
  const [subject, setSubject] = useState<string>('Physics');
  const yearLabel = 'Practice';
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [markingSchemeId, setMarkingSchemeId] = useState<ExamMarkingScheme['id']>('board');
  const [graded, setGraded] = useState<GradedItem[] | null>(null);
  const [timedEval, setTimedEval] = useState<TimedExamEvaluation | null>(null);
  const [showAllRubrics, setShowAllRubrics] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string>('');

  // Live Countdown Timer
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(45 * 60);

  // AI Custom Paper Generator
  const [customTopic, setCustomTopic] = useState<string>('');
  const [aiPaperMd, setAiPaperMd] = useState<string>('');
  const [aiPaperLoading, setAiPaperLoading] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    const b = p.get('board');
    const s = p.get('subject');
    if (b && WORLD_SYLLABUS_ATLAS.some(x => x.id === b)) setBoardId(b);
    if (s && SUBJECTS.includes(s)) setSubject(s);
  }, []);

  const paper: StructuredExamPaper = useMemo(
    () => buildStructuredExamPaper(boardId, subject, yearLabel),
    [boardId, subject, yearLabel]
  );

  const deadline = React.useRef<number | null>(null);
  const submitted = React.useRef(false);
  function resetAttempt() {
    submitted.current = false;
    deadline.current = null;
    setSavedNotice('');
    setShowAllRubrics(false);
    setMcqAnswers({});
    setTextAnswers({});
    setGraded(null);
    setTimedEval(null);
    setTimerRunning(false);
    setSecondsLeft(paper.durationMinutes * 60);
    setAiPaperMd('');
  }

  useEffect(resetAttempt, [paper.id, paper.durationMinutes]);

  function toggleClock() {
    if (deadline.current !== null) {
      setSecondsLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
      deadline.current = null;
      setTimerRunning(false);
    } else if (secondsLeft > 0 && !submitted.current) {
      deadline.current = Date.now() + secondsLeft * 1000;
      setTimerRunning(true);
    }
  }

  useEffect(() => {
    if (!timerRunning) return;
    function tick() {
      if (deadline.current !== null) {
        setSecondsLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
      }
    }
    const id = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [timerRunning]);

  useEffect(() => {
    if (secondsLeft === 0 && !graded) submitAndGrade();
  }, [secondsLeft, graded]);

  function acceptsAnswers() {
    return !submitted.current && (deadline.current === null || Date.now() < deadline.current);
  }

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function submitAndGrade() {
    if (submitted.current) return;
    submitted.current = true;
    deadline.current = null;
    const evalOut = evaluateTimedExam(paper, mcqAnswers, textAnswers, markingSchemeId);
    setTimedEval(evalOut);
    const results: GradedItem[] = evalOut.items.map((it) => ({
      qId: it.qId,
      qNo: it.qNo,
      awarded: it.awarded,
      max: it.max,
      status: it.status === 'FULL MARKS' ? 'FULL MARKS' : it.status === 'PARTIAL CREDIT' ? 'PARTIAL CREDIT' : 'NEEDS REVIEW',
      feedback: it.feedback,
    }));

    setGraded(results);
    setTimerRunning(false);
    logStudyActivity(
      'Exam Paper',
      `${paper.country} ${paper.subject} (${evalOut.scheme.id}): ${evalOut.totalEarned}/${evalOut.totalMax} (${evalOut.percentage}%)`,
      4
    );
  }

  function saveMissesToFlashcards() {
    if (!graded) return;
    let added = 0;
    for (const g of graded) {
      if (g.awarded < g.max) {
        const q = paper.questions.find(x => x.id === g.qId);
        if (!q) continue;
        const ok = addFlashcardToDeck(
          `${paper.country} · ${paper.subject} Exam`,
          q.question,
          q.markingScheme
        );
        if (ok) added += 1;
      }
    }
    setSavedNotice(
      added > 0
        ? `Added ${added} missed exam question(s) to SM-2 Flashcards.`
        : 'All questions already mastered or saved in Flashcards.'
    );
    setTimeout(() => setSavedNotice(''), 2800);
  }

  async function generateCustomPracticePaper(e: React.FormEvent) {
    e.preventDefault();
    setAiPaperLoading(true);
    setAiPaperMd('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const resp = await fetch('/api/exams/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          country: paper.country,
          board: paper.boardName,
          officialExam: paper.officialExam,
          subject,
          yearLabel,
          focusTopic: customTopic.trim() || 'General revision',
        }),
      });
      const data = await resp.json();
      setAiPaperMd(String(data.paper || data.reply || 'Unable to generate paper.'));
      if (resp.ok) logStudyActivity('Exam Paper', `Generated ${paper.country} ${subject} ${yearLabel}`, 2);
    } catch {
      setAiPaperMd('Could not reach exam generator right now. Please retry.');
    } finally {
      setAiPaperLoading(false);
    }
  }

  const totalObtained = graded ? graded.reduce((s, r) => s + r.awarded, 0) : 0;
  const totalPct = graded ? Math.round((totalObtained / Math.max(1, paper.maxMarks)) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Header */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              LYCEUM PRACTICE PAPERS
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Practise under a timer and review your answers.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              {EXAM_MARKING_SCHEMES[markingSchemeId].honestSourceNote} Written feedback uses rubric keyword checks and may miss valid alternate methods.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>
                Marking Pattern:{' '}
                <select
                  disabled={!!graded || timerRunning} aria-label="Exam marking pattern"
                  value={markingSchemeId}
                  onChange={(e) => {
                    setMarkingSchemeId(e.target.value as ExamMarkingScheme['id']);
                    setGraded(null);
                    setTimedEval(null);
                  }}
                  style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-bg-canvas)', color: 'var(--ly-color-text-primary)', fontSize: 12 }}
                >
                  <option value="board">Board Model (TSBIE / SSC / CBSE · No Negative)</option>
                  <option value="jee_nta">JEE Main NTA (+4 Correct / −1 Wrong MCQ)</option>
                  <option value="neet_nta">NEET UG NTA (+4 Correct / −1 Wrong MCQ)</option>
                </select>
              </label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="card" style={{ padding: '9px 14px', textAlign: 'center', minWidth: 112 }}>
              <div style={{ fontSize: 9.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>EXAM CLOCK</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>{formatTime(secondsLeft)}</div>
            </div>
            <button
              type="button"
              className={timerRunning ? 'btn btn-ghost' : 'btn btn-primary'}
              style={{ padding: '9px 14px', fontSize: 12 }}
              disabled={!!graded} onClick={toggleClock}
            >
              {timerRunning ? 'Pause Timer' : 'Start Timed Exam'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() => typeof window !== 'undefined' && window.print()}
            >
              Print / Save PDF
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() =>
                downloadTextFile(
                  `lyceum-exam-${paper.country.toLowerCase().replace(/\s+/g, '-')}-${subject.toLowerCase()}.json`,
                  JSON.stringify({ format: 'lyceum-offline-exam-v1', paper }, null, 2),
                  'application/json'
                )
              }
            >
              Offline Pack (.json)
            </button>
            <Link href="/scanner" className="btn btn-ghost" style={{ padding: '9px 14px', fontSize: 12, textDecoration: 'none' }}>
              Scan Handwritten Answer
            </Link>
          </div>
        </div>

        {/* Country/Board, Subject, Year Selectors */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          <div>
            <label className="label" style={{ display: 'block', marginBottom: 5 }}>Country &amp; Official Board</label>
            <select className="select" value={boardId} onChange={e => setBoardId(e.target.value)}>
              {WORLD_SYLLABUS_ATLAS.map(b => (
                <option key={b.id} value={b.id}>
                  {b.country} — {b.boardName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" style={{ display: 'block', marginBottom: 5 }}>Subject</label>
            <select className="select" value={subject} onChange={e => setSubject(e.target.value)}>
              {SUBJECTS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Topic Weightage & Upcoming Exam Probability Matrix (Monochrome SVG Bars) */}
      <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              MARKS IN THIS PRACTICE SET
            </div>
            <h2 style={{ margin: '3px 0 0', fontSize: 17, fontWeight: 700 }}>
              {paper.country} · {paper.officialExam} — {paper.subject} ({paper.year})
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="badge">{paper.maxMarks} MARKS</span>
            <span className="badge">{paper.durationMinutes} MIN</span>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '5px 10px', fontSize: 11.5 }}
              onClick={() => setShowAllRubrics(v => !v)}
            >
              {showAllRubrics ? 'Hide Marking Scheme' : 'Show Marking Scheme'}
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          {paper.topicWeights.map(tw => (
            <div key={tw.chapter} style={{ padding: 10, borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                <span>{tw.chapter}</span>
                <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11 }}>{tw.sharePct}% of marks</span>
              </div>
              <div style={{ height: 5, borderRadius: 999, background: 'var(--ly-color-bg-canvas)', overflow: 'hidden', marginBottom: 5 }}>
                <div style={{ width: `${tw.sharePct}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
                {tw.expectedMarks} / {paper.maxMarks} marks
              </div>
            </div>
          ))}
        </div>

        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
          {paper.instructions.map((ins, i) => (
            <li key={i}>{ins}</li>
          ))}
        </ul>
      </section>

      {/* Graded Result Summary Banner */}
      {graded && (
        <section className="card" style={{ padding: 18, border: '1.5px solid var(--ly-color-border-strong)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
              PRACTICE REVIEW · ESTIMATED SCORE
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)', marginTop: 4 }}>
              {timedEval ? `${timedEval.totalEarned} / ${timedEval.totalMax} Marks (${timedEval.percentage}%)` : `${totalObtained} / ${paper.maxMarks} Marks (${totalPct}%)`}
            </div>
            {timedEval && (
              <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 4 }}>
                MCQs: <strong>{timedEval.mcqCorrect}</strong> correct · <strong>{timedEval.mcqWrong}</strong> wrong · <strong>{timedEval.mcqUnattempted}</strong> skipped
                {timedEval.negativeMarksDeducted > 0 && ` · Negative marks deducted: −${timedEval.negativeMarksDeducted}`}
              </div>
            )}
            <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 2 }}>
              Review your written answers against the suggested solutions. Keyword matches do not verify each step.
            </div>
          </div>
          {timedEval && timedEval.chapterHeatmap.length > 0 && (
            <div style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8, marginTop: 6 }}>
              {timedEval.chapterHeatmap.map((ch) => (
                <div key={ch.chapter} style={{ padding: 10, borderRadius: 9, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-inset)', display: 'grid', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                    <span>{ch.chapter}</span>
                    <span>{ch.band} ({ch.accuracyPct}%)</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
                    Score: {ch.earned} / {ch.max}
                  </div>
                  {ch.recoveryHref && (
                    <Link href={ch.recoveryHref} style={{ fontSize: 12, fontWeight: 600 }}>
                      Fix in Adaptive Mastery →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }} onClick={saveMissesToFlashcards}>
              Save Missed Qs to Flashcards
            </button>
            <Link href={`/curriculum`} className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12, textDecoration: 'none' }}>
              Review Textbook Breakdown
            </Link>
          </div>
          {savedNotice && (
            <div style={{ width: '100%', fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)' }}>
              {savedNotice}
            </div>
          )}
        </section>
      )}

      {/* Exam Question Paper Sheet */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {paper.questions.map(q => {
          const evalRow = graded?.find(g => g.qId === q.id);
          return (
            <article key={q.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, fontWeight: 700 }}>Q{q.qNo}.</span>
                  <span className="badge">{q.section}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>{q.chapter}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                    [{q.marks} Marks]
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 14, lineHeight: 1.6, fontWeight: 500 }}>{q.question}</div>

              {q.options ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                  {q.options.map((opt, idx) => {
                    const picked = mcqAnswers[q.id] === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!!graded} aria-pressed={picked} onClick={() => acceptsAnswers() && setMcqAnswers(prev => ({ ...prev, [q.id]: idx }))}
                        style={{
                          textAlign: 'left',
                          padding: '9px 12px',
                          borderRadius: 9,
                          cursor: 'pointer',
                          background: picked ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                          border: picked ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                          color: 'var(--ly-color-text-primary)',
                          fontSize: 13,
                        }}
                      >
                        <strong style={{ fontFamily: 'var(--ly-font-family-mono)', marginRight: 8 }}>
                          {String.fromCharCode(65 + idx)}.
                        </strong>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  className="input"
                  rows={4}
                  value={textAnswers[q.id] || ''}
                  readOnly={!!graded} onChange={e => acceptsAnswers() && setTextAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Write your full step-by-step derivation, formula, substitution, and final units here for examiner rubric grading..."
                  style={{ width: '100%', fontFamily: 'var(--ly-font-family-sans)', fontSize: 13, lineHeight: 1.55 }}
                />
              )}

              {(evalRow || showAllRubrics) && (
                <div style={{ padding: 12, borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontSize: 12.5, lineHeight: 1.55 }}>
                  {evalRow && (
                    <div style={{ fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700, marginBottom: 4 }}>
                      {evalRow.status} · {evalRow.awarded} / {evalRow.max} Marks
                    </div>
                  )}
                  <div style={{ color: 'var(--ly-color-text-secondary)' }}>
                    <strong style={{ color: 'var(--ly-color-text-primary)' }}>Examiner Marking Scheme:</strong>{' '}
                    {evalRow ? evalRow.feedback : q.markingScheme}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Submit Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
          Compare answers with the practice key.
        </div>
        <button type="button" className="btn btn-primary" style={{ padding: '10px 22px', fontSize: 13.5 }} onClick={graded ? resetAttempt : submitAndGrade}>
          {graded ? "Start new attempt" : "Review my answers"}
        </button>
      </div>

      {/* On-Demand Custom Upcoming Exam Paper Generator */}
      <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            CUSTOM PRACTICE
          </div>
          <h3 style={{ margin: '4px 0 4px', fontSize: 17, fontWeight: 700 }}>
            Request a practice set for {paper.subject}
          </h3>
        </div>
        <form onSubmit={generateCustomPracticePaper} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 240 }}
            value={customTopic}
            onChange={e => setCustomTopic(e.target.value)}
            placeholder="Chapters or focus (e.g. Rotational Motion + Optics, or Full Mock Paper Set B)"
          />
          <button type="submit" className="btn btn-primary" disabled={aiPaperLoading} style={{ padding: '9px 18px', fontSize: 12.5 }}>
            {aiPaperLoading ? 'Generating Exam Paper...' : 'Generate Fresh Paper + Answer Key'}
          </button>
        </form>
        {aiPaperMd && (
          <div style={{ padding: 16, borderRadius: 12, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-strong)' }}>
            <RichAcademicMarkdown content={aiPaperMd} />
          </div>
        )}
      </section>
    </div>
  );
}
