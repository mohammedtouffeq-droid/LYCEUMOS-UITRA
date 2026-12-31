'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CHAPTER_JOURNEYS,
  evaluateChapterAnswer,
  getChapterJourney,
} from '../../../lib/chapterJourneys';
import {
  computeExamReadiness,
  loadFsrsMasteryGraph,
  recordFsrsChapterAttempt,
} from '../../../lib/fsrsMasteryEngine';

export default function ChapterJourneyPage() {
  const params = useParams();
  const chapterId = String(params?.chapterId || '');
  const spec = useMemo(() => getChapterJourney(chapterId), [chapterId]);

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [retryInputs, setRetryInputs] = useState<Record<string, string>>({});
  const [hintOpened, setHintOpened] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, { correct: boolean; diagnosis: string }>>({});
  const [practice, setPractice] = useState<Record<string, boolean>>({});
  const [retryResults, setRetryResults] = useState<Record<string, { correct: boolean; diagnosis: string }>>({});
  const [readinessSnapshot, setReadinessSnapshot] = useState(() =>
    computeExamReadiness(loadFsrsMasteryGraph())
  );

  if (!spec) {
    return (
      <main id="main-content" style={{ maxWidth: '880px', margin: '0 auto', padding: '28px 16px', display: 'grid', gap: '16px' }}>
        <h1>Choose a Reviewed Mastery Journey</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Every journey below uses diagnostic mistake detection, guided correction, independent retries with different values, and FSRS-4.5 forgetting-curve scheduling.
        </p>
        <div style={{ display: 'grid', gap: '10px' }}>
          <Link href="/learn/matrices" style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit' }}>
            <strong>Mathematics · Matrices (Telangana Inter 1st Year MPC)</strong>
          </Link>
          {CHAPTER_JOURNEYS.map((c) => (
            <Link key={c.id} href={`/learn/${c.id}`} style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit' }}>
              <strong>{c.subject} · {c.title}</strong>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>{c.curricula.join(' · ')}</div>
            </Link>
          ))}
        </div>
      </main>
    );
  }

  function handleCheckDiagnostic(qId: string) {
    if (!spec || results[qId] || !inputs[qId]?.trim()) return;
    const q = spec.questions.find((item) => item.id === qId);
    if (!q) return;
    const evalRes = evaluateChapterAnswer(q, inputs[qId] || '', false);
    setResults((prev) => ({ ...prev, [qId]: evalRes }));
    const usedHint = Boolean(hintOpened[qId]);
    const nextGraph = recordFsrsChapterAttempt(
      { chapterId: spec.id, subject: spec.subject, title: spec.title, curriculumId: spec.curricula[0] || 'general' },
      evalRes.correct ? (usedHint ? 2 : 3) : 1,
      { independent: !usedHint, errorTag: evalRes.correct ? undefined : q.concept }
    );
    setReadinessSnapshot(computeExamReadiness(nextGraph));
  }

  function handleRevealHint(qId: string) {
    if (!spec || hintOpened[qId]) return;
    setHintOpened((prev) => ({ ...prev, [qId]: true }));

  }

  function handleCheckIndependentRetry(qId: string) {
    if (!spec || retryResults[qId] || !retryInputs[qId]?.trim()) return;
    const q = spec.questions.find((item) => item.id === qId);
    if (!q) return;
    const evalRes = evaluateChapterAnswer(q, retryInputs[qId] || '', true);
    setRetryResults((prev) => ({ ...prev, [qId]: evalRes }));
    if (practice[qId]) return;
    const nextGraph = recordFsrsChapterAttempt(
      { chapterId: spec.id, subject: spec.subject, title: spec.title, curriculumId: spec.curricula[0] || 'general' },
      evalRes.correct ? 4 : 1,
      { independent: true, errorTag: evalRes.correct ? undefined : q.concept }
    );
    setReadinessSnapshot(computeExamReadiness(nextGraph));
  }

  const chapterMetric = readinessSnapshot.chapterMetrics.find((m) => m.chapterId === spec.id);

  return (
    <main id="main-content" style={{ maxWidth: '920px', margin: '0 auto', padding: '24px 16px 72px', display: 'grid', gap: '18px' }}>
      <header style={{ padding: '20px', borderRadius: '14px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
            {spec.subject} · {spec.classLabel} · Reviewed Mastery Journey
          </span>
          <Link href="/learn" style={{ fontSize: '13px' }}>← All Learn Chapters</Link>
        </div>
        <h1 style={{ margin: 0, fontSize: '26px' }}>{spec.title}</h1>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>{spec.overview}</p>
        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Curricula: <strong>{spec.curricula.join(' · ')}</strong>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
          <Link href={`/tutor?subject=${encodeURIComponent(spec.subject)}&chapter=${encodeURIComponent(spec.title)}`} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', fontSize: '13px', fontWeight: 600 }}>
            Ask Socratic AI Tutor about {spec.title}
          </Link>
          <Link href="/progress" style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', fontSize: '13px', fontWeight: 600 }}>
            FSRS Mastery: {chapterMetric ? `${chapterMetric.effectiveMasteryPct}% (S=${chapterMetric.stabilityDays}d)` : 'Not yet assessed'}
          </Link>
        </div>
      </header>

      <section style={{ padding: '18px', borderRadius: '14px', border: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
        <h2 style={{ margin: '0 0 10px', fontSize: '16px' }}>Core Formulas &amp; Rules</h2>
        <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px' }}>
          {spec.keyFormulas.map((f) => (
            <li key={f} style={{ fontSize: '14px' }}>{f}</li>
          ))}
        </ul>
      </section>

      {spec.questions.map((q, idx) => {
        const res = results[q.id];
        const retryRes = retryResults[q.id];
        return (
          <article key={q.id} style={{ padding: '20px', borderRadius: '14px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', display: 'grid', gap: '12px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
              DIAGNOSTIC {idx + 1} · {q.concept}
            </div>
            <p style={{ margin: 0, fontWeight: 600 }}>{q.prompt}</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                aria-label={`Answer for ${q.concept}`}
                readOnly={Boolean(res)} value={inputs[q.id] || ''}
                onChange={(e) => setInputs((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Enter your answer..."
                style={{ flex: '1 1 220px', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)' }}
              />
              <button type="button" disabled={Boolean(results[q.id] || !inputs[q.id]?.trim())} onClick={() => handleCheckDiagnostic(q.id)} style={{ padding: '10px 16px', borderRadius: '8px', fontWeight: 600 }}>
                Check Diagnostic
              </button>
              <button type="button" disabled={Boolean(hintOpened[q.id])} onClick={() => handleRevealHint(q.id)} style={{ padding: '10px 14px', borderRadius: '8px' }}>
                Guided Hint (Assisted)
              </button>
            </div>
            {hintOpened[q.id] && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px' }}>
                <strong>Guided Hint (marked Assisted — does not inflate independent mastery):</strong> {q.hint}
              </div>
            )}
            {res && (
              <div role="status" style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '14px' }}>
                <strong>{res.correct ? 'Diagnostic Passed:' : 'Misconception Identified:'}</strong> {res.diagnosis}
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', display: 'grid', gap: '8px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                INDEPENDENT RETRY (FRESH VALUES · COUNTS TOWARD FSRS EXAM READINESS)
              </div>
              <p style={{ margin: 0, fontSize: '14px' }}>{q.retryVariant.prompt}</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  aria-label={`Independent retry for ${q.concept}`}
                  readOnly={Boolean(retryRes)} value={retryInputs[q.id] || ''}
                  onChange={(e) => setRetryInputs((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Solve independently..."
                  style={{ flex: '1 1 220px', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)' }}
                />
                <button type="button" disabled={Boolean(retryResults[q.id] || !retryInputs[q.id]?.trim())} onClick={() => handleCheckIndependentRetry(q.id)} style={{ padding: '10px 16px', borderRadius: '8px', fontWeight: 600 }}>
                  {practice[q.id] ? 'Check practice answer' : 'Verify Independent Mastery'}
                </button>
              </div>
              {retryRes && (
                <div role="status" style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '14px' }}>
                  <button type="button" onClick={() => {
                    setPractice(prev => ({ ...prev, [q.id]: true }));
                    setRetryInputs(prev => ({ ...prev, [q.id]: '' }));
                    setRetryResults(prev => {
                      const next = { ...prev };
                      delete next[q.id];
                      return next;
                    });
                  }}>Practice again without changing readiness</button>
                  <strong>{retryRes.correct ? (practice[q.id] ? 'Correct in practice:' : 'Independent Mastery Confirmed:') : 'Retry Needs Review:'}</strong> {retryRes.diagnosis}
                </div>
              )}
            </div>
          </article>
        );
      })}

      <section style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <strong style={{ width: '100%', fontSize: '14px' }}>Explore Other Reviewed Mastery Journeys:</strong>
        <Link href="/learn/matrices">Matrices</Link>
        {CHAPTER_JOURNEYS.filter((c) => c.id !== spec.id).map((c) => (
          <Link key={c.id} href={`/learn/${c.id}`}>{c.title}</Link>
        ))}
      </section>
    </main>
  );
}
