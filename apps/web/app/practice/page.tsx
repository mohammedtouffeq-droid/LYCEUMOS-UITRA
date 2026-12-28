'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { PRACTICE_BANK, getAllPracticeQuestions, type DifficultyTier, type PracticeQuestion } from '../../lib/practiceBank';
import { addFlashcardToDeck, logStudyActivity, recordPracticeResult } from '../../lib/masteryStore';
import LearningContextBar from '../../components/LearningContextBar';

export default function PracticePage() {
  const [quizNotice, setQuizNotice] = useState('');
  const subjects = Object.keys(PRACTICE_BANK);
  const [selectedSubject, setSelectedSubject] = useState<string>('Physics');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyTier>('All');
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');

  const [customTopic, setCustomTopic] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);

  const [questions, setQuestions] = useState<PracticeQuestion[]>(PRACTICE_BANK.Physics);
  const [idx, setIdx] = useState<number>(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [savedFlashcard, setSavedFlashcard] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [completedTotal, setCompletedTotal] = useState<number>(0);

  const urlInitRef = useRef(false);

  useEffect(() => {
    try {
      setCompletedTotal(Number(localStorage.getItem('lyceum_practice_completed') || '0'));
    } catch {}
  }, []);

  // Support URL deep-links: /practice?subject=Physics or /practice?topic=Thermodynamics
  useEffect(() => {
    if (urlInitRef.current || typeof window === 'undefined') return;
    urlInitRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const subjParam = params.get('subject');
    const topicParam = params.get('topic');
    if (subjParam && PRACTICE_BANK[subjParam]) {
      startBank(subjParam, 'All', 'practice');
    } else if (topicParam && topicParam.trim()) {
      setCustomTopic(topicParam.trim());
      triggerCustomQuiz(topicParam.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown timer in Mock Exam mode
  useEffect(() => {
    if (mode !== 'exam' || finished) return;
    const t = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          finishQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, finished]);

  function startBank(subj: string, diff: 'All' | DifficultyTier = difficultyFilter, nextMode: 'practice' | 'exam' = mode) {
    setQuizNotice("");
    setSelectedSubject(subj);
    setDifficultyFilter(diff);
    setMode(nextMode);
    let pool = subj === 'Full STEM Mock' ? getAllPracticeQuestions() : PRACTICE_BANK[subj] || PRACTICE_BANK.Physics;
    if (diff !== 'All') {
      const filtered = pool.filter(q => q.difficulty === diff);
      if (filtered.length > 0) pool = filtered;
    }
    if (nextMode === 'exam') {
      // Shuffle & cap to 15 realistic exam questions
      pool = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(15, pool.length));
      setSecondsLeft(pool.length * 60);
    }
    setQuestions(pool);
    setIdx(0);
    setPicked({});
    setFlagged({});
    setFinished(false);
  }

  async function triggerCustomQuiz(topicRaw: string) {
    const topic = topicRaw.trim();
    if (!topic || generating) return;
    setGenerating(true);
    setQuizNotice("");
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const resp = await fetch('/api/practice/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ topic, count: 6 }),
      });
      const data = await resp.json();
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        const mapped: PracticeQuestion[] = data.questions.map((q: any, i: number) => ({
          id: String(q.id || `custom_${Date.now()}_${i}`),
          subject: String(q.subject || topic),
          topic,
          difficulty: 'Standard',
          prompt: String(q.prompt || ''),
          choices: Array.isArray(q.choices) ? q.choices : [],
          correctIndex: Number(q.correctIndex || 0),
          explanation: String(q.explanation || ''),
        }));
        setSelectedSubject(`Custom: ${topic}`);
        setQuestions(mapped);
        setIdx(0);
        setPicked({});
        setFlagged({});
        setFinished(false);
        setCustomTopic('');
      } else setQuizNotice(data.detail || 'No matching quiz available. Your previous quiz is still open.');
    } catch { setQuizNotice('Could not load this quiz. Your previous quiz is still open.'); }
    setGenerating(false);
  }

  function selectOption(q: PracticeQuestion, choiceIndex: number) {
    if (mode === 'practice' && picked[q.id] !== undefined) return;
    setPicked(prev => ({ ...prev, [q.id]: choiceIndex }));
    if (mode === 'practice') {
      const ok = choiceIndex === q.correctIndex;
      recordPracticeResult(q.subject, ok, q.topic);
    }
  }

  function finishQuiz() {
    if (finished) return;
    setFinished(true);
    if (mode === 'exam') {
      questions.forEach(q => {
        if (picked[q.id] !== undefined) {
          recordPracticeResult(q.subject, picked[q.id] === q.correctIndex, q.topic);
        }
      });
    }
    const correct = questions.filter(q => picked[q.id] === q.correctIndex).length;
    logStudyActivity('Practice', `Completed ${selectedSubject} (${correct}/${questions.length})`, Math.max(2, Math.ceil(questions.length / 2)));
    const next = completedTotal + 1;
    setCompletedTotal(next);
    try {
      localStorage.setItem('lyceum_practice_completed', String(next));
    } catch {}
  }

  function sendToFlashcards(q: PracticeQuestion) {
    const ok = addFlashcardToDeck(
      q.subject,
      q.prompt,
      `Correct Answer: ${q.choices[q.correctIndex]}\n\nWhy: ${q.explanation}`
    );
    if (ok) {
      setSavedFlashcard(prev => ({ ...prev, [q.id]: true }));
    }
  }

  const current = questions[idx];
  const userChoice = current ? picked[current.id] : undefined;
  const correctCount = questions.filter(q => picked[q.id] === q.correctIndex).length;
  const answeredCount = Object.keys(picked).length;
  const accuracy = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const topicBreakdown = useMemo(() => {
    const map: Record<string, { topic: string; correct: number; total: number }> = {};
    questions.forEach(q => {
      const k = q.topic || q.subject;
      if (!map[k]) map[k] = { topic: k, correct: 0, total: 0 };
      map[k].total += 1;
      if (picked[q.id] === q.correctIndex) map[k].correct += 1;
    });
    return Object.values(map);
  }, [questions, picked]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1080, margin: '0 auto' }}>
      <LearningContextBar currentModule="practice" />
      {/* Top Control Deck */}
      <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              ADAPTIVE PRACTICE &amp; MOCK EXAM ENGINE 2.0 · {getAllPracticeQuestions().length} VERIFIED STEM QUESTIONS
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={mode === 'practice' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => startBank(selectedSubject.startsWith('Custom:') ? 'Physics' : selectedSubject, difficultyFilter, 'practice')}
            >
              Adaptive Practice
            </button>
            <button
              type="button"
              className={selectedSubject === 'Interleaved Sprint' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => {
                const all = getAllPracticeQuestions();
                const shuffled = [...all].sort(() => Math.random() - 0.5).slice(0, 12);
                setSelectedSubject('Interleaved Sprint');
                setMode('practice');
                setQuestions(shuffled);
                setIdx(0);
                setPicked({});
                setFinished(false);
              }}
            >
              Interleaved Mix (12-Q)
            </button>
            <button
              type="button"
              className={mode === 'exam' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => startBank('Full STEM Mock', difficultyFilter, 'exam')}
            >
              {mode === 'exam' && !finished ? `Mock Exam · ${mins}:${secs}` : 'Start 15-Q Mock Exam'}
            </button>
            <span className="badge" style={{ fontSize: 11 }}>
              Completed: {completedTotal}
            </span>
          </div>
        </div>

        {/* Subject Pills */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {subjects.map(subj => (
            <button
              key={subj}
              type="button"
              className={selectedSubject === subj ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => startBank(subj, difficultyFilter, mode)}
            >
              {subj} ({PRACTICE_BANK[subj].length})
            </button>
          ))}
        </div>

        {/* Difficulty + Custom AI Topic Generator */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginRight: 4 }}>
              Difficulty:
            </span>
            {(['All', 'Foundation', 'Standard', 'Olympiad'] as const).map(tier => (
              <button
                key={tier}
                type="button"
                className={difficultyFilter === tier ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '4px 10px', fontSize: 11.5 }}
                onClick={() => startBank(selectedSubject.startsWith('Custom:') ? 'Physics' : selectedSubject, tier, mode)}
              >
                {tier}
              </button>
            ))}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              triggerCustomQuiz(customTopic);
            }}
            style={{ display: 'flex', gap: 6, flex: 1, minWidth: 260, maxWidth: 440 }}
          >
            <input
              className="input"
              style={{ flex: 1, padding: '7px 11px', fontSize: 12.5, borderRadius: 9 }}
              value={customTopic}
              onChange={e => setCustomTopic(e.target.value)}
              placeholder="Generate AI quiz on any topic (e.g. Organic Chemistry)..."
            />
            <button type="submit" className="btn btn-primary" disabled={generating} style={{ padding: '7px 14px', fontSize: 12 }}>
              {generating ? 'Building...' : 'Generate'}
            </button>
          </form>
        </div>
      </section>

      {quizNotice && <p role="status">{quizNotice}</p>}
      {/* Active Quiz or Diagnostic Score Report */}
      {finished ? (
        <section className="card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                DIAGNOSTIC PERFORMANCE REPORT · {selectedSubject}
              </div>
              <h2 style={{ fontSize: 30, fontWeight: 700, margin: '6px 0 4px' }}>
                {correctCount} / {questions.length} Correct ({accuracy}%)
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ly-color-text-secondary)' }}>
                {accuracy >= 85
                  ? 'Mastery verified. Your Mastery Graph on Command Home has been updated.'
                  : 'Review missed items below and click "Save to Flashcards" to lock them into your SM-2 review queue.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => window.print()}>
                Print Report
              </button>
              <button type="button" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 12 }} onClick={() => startBank(selectedSubject.startsWith('Custom:') ? 'Physics' : selectedSubject, difficultyFilter, mode)}>
                New Session
              </button>
            </div>
          </div>

          {/* Topic Accuracy Bars */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {topicBreakdown.map(tb => {
              const pct = Math.round((tb.correct / Math.max(1, tb.total)) * 100);
              return (
                <div key={tb.topic} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-inset)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                    <span>{tb.topic}</span>
                    <span style={{ fontFamily: 'var(--ly-font-family-mono)' }}>{pct}%</span>
                  </div>
                  <div style={{ height: 5, borderRadius: 999, background: 'var(--ly-color-surface-default)', marginTop: 8, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--ly-color-primary-base)' }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Itemized Mistake Review + Flashcard Sync */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              FULL QUESTION REVIEW
            </div>
            {questions.map((q, qi) => {
              const chosen = picked[q.id];
              const isOk = chosen === q.correctIndex;
              return (
                <div key={q.id} style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                      Q{qi + 1} · {isOk ? 'CORRECT' : 'MISSED'} · {q.topic} ({q.difficulty})
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => sendToFlashcards(q)}>
                        {savedFlashcard[q.id] ? 'Saved to Flashcards' : 'Save to Flashcards'}
                      </button>
                      <Link href={`/tutor?q=${encodeURIComponent(`Explain this problem step by step: ${q.prompt}`)}`} className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }}>
                        Ask AI Tutor
                      </Link>
                    </div>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{q.prompt}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                    Correct: <strong>{q.choices[q.correctIndex]}</strong>
                    {!isOk && chosen !== undefined && <> · Your choice: {q.choices[chosen]}</>}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-muted)', lineHeight: 1.55 }}>{q.explanation}</div>
                </div>
              );
            })}
          </div>
        </section>
      ) : current ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 230px', gap: 16, alignItems: 'start' }}>
          {/* Main Question Card */}
          <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                <span>QUESTION {idx + 1} OF {questions.length}</span>
                <span>·</span>
                <span>{current.topic.toUpperCase()}</span>
                <span>·</span>
                <span className="badge" style={{ padding: '2px 8px', fontSize: 10.5 }}>{current.difficulty}</span>
              </div>
              <button
                type="button"
                className={flagged[current.id] ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '4px 10px', fontSize: 11 }}
                onClick={() => setFlagged(prev => ({ ...prev, [current.id]: !prev[current.id] }))}
              >
                {flagged[current.id] ? 'Flagged' : 'Flag for Review'}
              </button>
            </div>

            <div style={{ height: 4, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
              <div style={{ width: `${Math.round(((idx + 1) / questions.length) * 100)}%`, height: '100%', background: 'var(--ly-color-primary-base)', transition: 'width 0.2s' }} />
            </div>

            <h2 style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.45, margin: 0 }}>{current.prompt}</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {current.choices.map((choice, ci) => {
                const isSelected = userChoice === ci;
                const reveal = mode === 'practice' && userChoice !== undefined;
                const isCorrect = ci === current.correctIndex;
                return (
                  <button
                    key={ci}
                    type="button"
                    onClick={() => selectOption(current, ci)}
                    style={{
                      textAlign: 'left',
                      padding: '13px 16px',
                      borderRadius: 11,
                      cursor: reveal ? 'default' : 'pointer',
                      border:
                        reveal && isCorrect
                          ? '2px solid var(--ly-color-primary-base)'
                          : isSelected
                          ? '2px solid var(--ly-color-border-strong)'
                          : '1px solid var(--ly-color-border-default)',
                      background: isSelected ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                      color: 'var(--ly-color-text-primary)',
                      fontSize: 14,
                      fontWeight: isSelected || (reveal && isCorrect) ? 600 : 400,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <span>
                      <strong style={{ marginRight: 10, fontFamily: 'var(--ly-font-family-mono)', opacity: 0.7 }}>
                        {String.fromCharCode(65 + ci)}.
                      </strong>
                      {choice}
                    </span>
                    {reveal && isCorrect && <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>CORRECT</span>}
                    {reveal && isSelected && !isCorrect && <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', opacity: 0.75 }}>YOUR CHOICE</span>}
                  </button>
                );
              })}
            </div>

            {/* Instant First-Principles Explanation in Adaptive Practice Mode */}
            {mode === 'practice' && userChoice !== undefined && (
              <div style={{ padding: 14, borderRadius: 11, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    {userChoice === current.correctIndex ? 'Correct — First-Principles Verification' : 'Review Concept — Step-by-Step'}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => sendToFlashcards(current)}>
                      {savedFlashcard[current.id] ? 'Saved to Flashcards' : 'Save to Flashcards'}
                    </button>
                    <Link href={`/tutor?q=${encodeURIComponent(`Explain this problem deeply: ${current.prompt}`)}`} className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }}>
                      Ask AI Tutor
                    </Link>
                  </div>
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>{current.explanation}</div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <button type="button" className="btn btn-ghost" disabled={idx === 0} style={{ padding: '8px 15px', fontSize: 12.5 }} onClick={() => setIdx(i => Math.max(0, i - 1))}>
                Previous
              </button>
              {idx < questions.length - 1 ? (
                <button type="button" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: 12.5 }} onClick={() => setIdx(i => Math.min(questions.length - 1, i + 1))}>
                  Next Question
                </button>
              ) : (
                <button type="button" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: 12.5 }} onClick={finishQuiz}>
                  Submit &amp; View Diagnostic Report
                </button>
              )}
            </div>
          </section>

          {/* Right Question Palette Navigator */}
          <aside className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              QUESTION PALETTE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              {questions.map((q, qi) => {
                const isCur = qi === idx;
                const isAns = picked[q.id] !== undefined;
                const isFlg = flagged[q.id];
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setIdx(qi)}
                    style={{
                      padding: '7px 0',
                      borderRadius: 7,
                      fontFamily: 'var(--ly-font-family-mono)',
                      fontSize: 12,
                      fontWeight: isCur ? 700 : 500,
                      cursor: 'pointer',
                      background: isCur
                        ? 'var(--ly-color-primary-base)'
                        : isAns
                        ? 'var(--ly-color-surface-active)'
                        : 'var(--ly-color-surface-inset)',
                      color: isCur ? 'var(--ly-color-primary-contrast)' : 'var(--ly-color-text-primary)',
                      border: isFlg ? '2px dashed var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
                    }}
                  >
                    {qi + 1}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div>Answered: {answeredCount} / {questions.length}</div>
              <div>Flagged: {Object.values(flagged).filter(Boolean).length}</div>
            </div>
            <button type="button" className="btn btn-ghost" style={{ padding: '7px 10px', fontSize: 11.5 }} onClick={finishQuiz}>
              Finish &amp; Grade Now
            </button>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
