'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {ReviewLink} from '../../features/review/ReviewLink';
import Link from 'next/link';
import {
  computeCurrentStreak,
  getDueFlashcardCount,
  loadMasteryState,
  type MasteryState,
} from '../../lib/masteryStore';
import { loadStudentProfile, type StudentProfile } from '../../lib/studentProfile';
import {
  getMatricesSummary,
  loadMatricesProgress,
  type MatricesJourneyProgress,
} from '../../lib/matricesJourney';
import {
  computeExamReadiness,
  loadFsrsMasteryGraph,
  type ExamReadinessReport,
} from '../../lib/fsrsMasteryEngine';
import { CHAPTER_JOURNEYS } from '../../lib/chapterJourneys';

export default function ProgressPage() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [mastery, setMastery] = useState<MasteryState | null>(null);
  const [matrices, setMatrices] = useState<MatricesJourneyProgress | null>(null);
  const [readiness, setReadiness] = useState<ExamReadinessReport | null>(null);
  const [dueCards, setDueCards] = useState(0);

  useEffect(() => {
    setProfile(loadStudentProfile());
    setMastery(loadMasteryState());
    setMatrices(loadMatricesProgress());
    setReadiness(computeExamReadiness(loadFsrsMasteryGraph()));
    setDueCards(getDueFlashcardCount());
    setHydrated(true);
  }, []);

  const matricesSummary = useMemo(
    () => (matrices ? getMatricesSummary(matrices) : null),
    [matrices]
  );

  const streakDays = useMemo(
    () => (mastery ? computeCurrentStreak(mastery.heatmap) : 0),
    [mastery]
  );

  const subjectEntries = useMemo(
    () => (mastery ? Object.values(mastery.subjects).filter(s => s.attempted > 0) : []),
    [mastery]
  );

  const cardStyle: React.CSSProperties = {
    padding: '20px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '10px',
  };

  if (!hydrated) {
    return (
      <main id="main-content" style={{ maxWidth: '980px', margin: '0 auto', padding: '24px 16px' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading recorded progress...</p>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '980px',
        margin: '0 auto',
        padding: '24px 16px 72px',
        display: 'grid',
        gap: '18px',
      }}
    >
      <header style={cardStyle}>
        <p style={{ margin: 0, fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
          Honest Academic Progress · Device-Local Guest State
        </p>
        <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 700 }}>Learning Progress &amp; Revision</h1>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {profile
            ? `${profile.board} · ${profile.gradeOrYear} (${profile.language}). Mastery is awarded only from verified independent answers — never from watching a lecture alone.`
            : 'Complete onboarding or study a lesson to record genuine progress on this device.'}
        </p>
      </header>
      <ReviewLink/>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <section style={cardStyle}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Matrices Journey Completion</span>
          <strong data-testid="progress-matrices-pct" style={{ fontSize: '24px' }}>{matricesSummary?.completionPercent ?? 0}%</strong>
          <span data-testid="progress-matrices-mastery" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {matricesSummary?.independentStatusLabel || 'Independent Check Pending'}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Assisted guided practice: {matricesSummary?.assistedCorrect ?? 0}/{matricesSummary?.assistedTotal ?? 2}
          </span>
        </section>

        <section style={cardStyle}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Recorded Study Events</span>
          <strong style={{ fontSize: '24px' }}>{mastery?.events?.length ?? 0}</strong>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Active streak: {streakDays} day{streakDays === 1 ? '' : 's'}
          </span>
        </section>

        <section style={cardStyle}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>FSRS Exam Readiness (Independent Only)</span>
          <strong data-testid="progress-exam-readiness" style={{ fontSize: '24px' }}>
            {readiness?.assessed ? `${readiness.readinessPercent}%` : '0%'}
          </strong>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {readiness?.assessed
              ? `${readiness.totalChaptersTracked} chapter(s) assessed · ${readiness.dueNowCount} due now`
              : 'Not yet assessed — complete an independent retry'}
          </span>
        </section>

        <section style={cardStyle}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Revision Due</span>
          <strong style={{ fontSize: '24px' }}>{dueCards}</strong>
          <Link href="/flashcards" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Open Revision Queue
          </Link>
        </section>
      </div>

      <section style={cardStyle}>
        <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>FSRS-4.5 Adaptive Mastery Graph &amp; Forgetting-Curve Schedule</h2>
        {!readiness || !readiness.assessed ? (
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
            No independent FSRS assessments recorded yet. Watching videos or viewing hints never inflates Exam Readiness. Start any reviewed chapter mastery journey below:
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '10px' }}>
            {readiness.chapterMetrics.map((m) => (
              <div
                key={m.chapterId}
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div>
                  <strong style={{ fontSize: '14px' }}>{m.subject} · {m.title}</strong>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Independent accuracy {m.independentAccuracyPct}% · Retrievability R(t,S) {m.retrievabilityPct}% · Stability {m.stabilityDays}d · Assisted {m.assistedAttempts}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <strong style={{ fontSize: '15px' }}>{m.effectiveMasteryPct}%</strong>
                  <Link href={`/learn/${m.chapterId}`} style={{ fontSize: '12px', fontWeight: 600 }}>
                    {m.dueNow ? 'Review Now' : 'Practice'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
          <Link href="/learn/matrices" style={{ fontSize: '12px', fontWeight: 600 }}>Matrices</Link>
          {CHAPTER_JOURNEYS.map((c) => (
            <Link key={c.id} href={`/learn/${c.id}`} style={{ fontSize: '12px', fontWeight: 600 }}>
              {c.title}
            </Link>
          ))}
        </div>
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>Subject Accuracy (Verified Attempts)</h2>
        {subjectEntries.length === 0 ? (
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
            No practice attempts recorded yet. Complete guided or independent checks in{' '}
            <Link href="/learn/matrices" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              Matrices
            </Link>{' '}
            or{' '}
            <Link href="/practice" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              Practice
            </Link>{' '}
            to populate genuine accuracy metrics.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '10px' }}>
            {subjectEntries.map(stat => {
              const pct = Math.round((stat.correct / stat.attempted) * 100);
              return (
                <div
                  key={stat.subject}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-primary)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '14px' }}>{stat.subject}</strong>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {stat.correct} / {stat.attempted} correct
                    </div>
                  </div>
                  <strong style={{ fontSize: '16px' }}>{pct}%</strong>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>Recent Activity Log</h2>
        {!mastery || mastery.events.length === 0 ? (
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
            No activity logged yet on this device.
          </p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            {mastery.events.slice(0, 10).map(ev => (
              <li key={ev.id}>
                <strong>{ev.studio}:</strong> {ev.summary}
              </li>
            ))}
          </ul>
        )}
        <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>
          Device-local progress only. Not presented as an institutional academic record.
        </p>
      </section>
    </main>
  );
}
