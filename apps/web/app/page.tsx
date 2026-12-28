'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  computeCurrentStreak,
  getDueFlashcardCount,
  loadMasteryState,
  type MasteryState,
} from '../lib/masteryStore';
import {
  buildContextHref,
  clearAllGuestLearningData,
  daysUntilDate,
  getCurriculumById,
  loadLearningContext,
  loadStudentProfile,
  saveLearningContext,
  type LearningContext,
  type StudentProfile,
} from '../lib/studentProfile';
import {
  computeMatricesCompletionPercent,
  loadMatricesProgress,
  MATRICES_META,
  type MatricesJourneyProgress,
} from '../lib/matricesJourney';
import { LOCAL_DEMO_NOTICE } from '../lib/localDemoGuard';

export default function PersonalizedHomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [context, setContext] = useState<LearningContext | null>(null);
  const [mastery, setMastery] = useState<MasteryState | null>(null);
  const [matrices, setMatrices] = useState<MatricesJourneyProgress | null>(null);
  const [dueCards, setDueCards] = useState(0);

  useEffect(() => {
    setProfile(loadStudentProfile());
    setContext(loadLearningContext());
    setMastery(loadMasteryState());
    setMatrices(loadMatricesProgress());
    setDueCards(getDueFlashcardCount());
    setHydrated(true);
  }, []);

  const curriculumMeta = useMemo(
    () => (profile ? getCurriculumById(profile.curriculumId) : null),
    [profile]
  );

  const activeCtx = useMemo<LearningContext>(() => {
    if (context && (context.subject || context.curriculumLabel)) return context;
    if (profile) {
      const primarySubject = profile.difficultSubjects[0] || profile.subjects[0] || 'Mathematics';
      return {
        curriculumId: profile.curriculumId,
        curriculumLabel: `${profile.board} · ${profile.gradeOrYear}`,
        gradeOrYear: profile.gradeOrYear,
        subject: primarySubject,
        chapter:
          profile.curriculumId === 'ts-inter-mpc' && primarySubject === 'Mathematics'
            ? 'Matrices'
            : '',
        language: profile.language,
        lessonSlug:
          profile.curriculumId === 'ts-inter-mpc' && primarySubject === 'Mathematics'
            ? MATRICES_META.lessonSlug
            : '',
        lessonTitle:
          profile.curriculumId === 'ts-inter-mpc' && primarySubject === 'Mathematics'
            ? MATRICES_META.lessonTitle
            : '',
        updatedAt: profile.updatedAt,
      };
    }
    return {
      curriculumId: MATRICES_META.curriculumId,
      curriculumLabel: MATRICES_META.curriculumLabel,
      gradeOrYear: MATRICES_META.gradeOrYear,
      subject: MATRICES_META.subject,
      chapter: MATRICES_META.chapter,
      language: 'English',
      lessonSlug: MATRICES_META.lessonSlug,
      lessonTitle: MATRICES_META.lessonTitle,
      updatedAt: '',
    };
  }, [context, profile]);

  const matricesPercent = useMemo(
    () => (matrices ? computeMatricesCompletionPercent(matrices) : 0),
    [matrices]
  );

  const streakDays = useMemo(
    () => (mastery ? computeCurrentStreak(mastery.heatmap) : 0),
    [mastery]
  );

  const totalRecordedEvents = mastery?.events?.length ?? 0;
  const daysToExam = profile?.examDate ? daysUntilDate(profile.examDate) : null;

  const areasForImprovement = useMemo(() => {
    const items: Array<{ label: string; reason: string; href: string }> = [];
    if (profile?.difficultSubjects?.length) {
      for (const subj of profile.difficultSubjects) {
        items.push({
          label: subj,
          reason: 'Marked as a priority subject in your study plan',
          href: buildContextHref('/practice', { ...activeCtx, subject: subj }),
        });
      }
    }
    if (mastery?.subjects) {
      for (const [subj, stat] of Object.entries(mastery.subjects)) {
        if (stat.attempted > 0) {
          const acc = Math.round((stat.correct / stat.attempted) * 100);
          if (acc < 70 && !items.some(i => i.label === subj)) {
            items.push({
              label: subj,
              reason: `Recorded accuracy ${acc}% across ${stat.attempted} attempts`,
              href: buildContextHref('/practice', { ...activeCtx, subject: subj }),
            });
          }
        }
      }
    }
    return items;
  }, [profile, mastery, activeCtx]);

  function activateSubjectContext(subject: string) {
    const chapter =
      profile?.curriculumId === 'ts-inter-mpc' && subject === 'Mathematics' ? 'Matrices' : '';
    const updated = saveLearningContext({
      curriculumId: activeCtx.curriculumId,
      curriculumLabel: activeCtx.curriculumLabel,
      gradeOrYear: activeCtx.gradeOrYear,
      subject,
      chapter,
      language: activeCtx.language,
    });
    setContext(updated);
  }

  function handleClearGuestData() {
    clearAllGuestLearningData();
    setProfile(null);
    setContext(null);
    setMastery(loadMasteryState());
    setMatrices(loadMatricesProgress());
    setDueCards(0);
  }

  const surfaceStyle: React.CSSProperties = {
    padding: '20px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '12px',
  };

  const secondaryBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '10px 15px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    color: 'var(--text-primary)',
    textDecoration: 'none',
    fontSize: '14px',
    fontWeight: 600,
    background: 'var(--bg-primary)',
    minHeight: '42px',
    cursor: 'pointer',
  };

  const primaryBtnStyle: React.CSSProperties = {
    ...secondaryBtnStyle,
    border: '1px solid var(--text-primary)',
    background: 'var(--text-primary)',
    color: 'var(--bg-primary)',
  };

  const secondaryTools = [
    {
      label: 'Recommended Lectures',
      detail: `${activeCtx.subject || 'MPC'} · ${activeCtx.language}`,
      href: buildContextHref('/video-lectures', activeCtx),
    },
    {
      label: 'Ask AI Tutor',
      detail: 'Hints, step checks & scratchpad',
      href: buildContextHref('/tutor', activeCtx),
    },
    {
      label: 'Post a Doubt',
      detail: 'Class Q&A thread',
      href: buildContextHref('/doubt-world', activeCtx),
    },
    {
      label: 'Study Rooms',
      detail: 'Private class groups',
      href: buildContextHref('/study-rooms', activeCtx),
    },
    {
      label: 'Practice & Revision',
      detail: dueCards > 0 ? `${dueCards} card${dueCards === 1 ? '' : 's'} due` : 'Targeted checks',
      href: buildContextHref('/practice', activeCtx),
    },
  ];

  return (
    <main
      id="main-content"
      data-hydrated={hydrated ? 'true' : 'false'}
      style={{
        maxWidth: '960px',
        margin: '0 auto',
        padding: '20px 16px 88px',
        display: 'grid',
        gap: '18px',
      }}
    >
      {/* 1. Compact Welcome Bar */}
      <header
        aria-label="Personalized welcome"
        data-testid="home-welcome"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'grid', gap: '4px' }}>
          <p
            style={{
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              margin: 0,
            }}
          >
            Lyceum Personalized Learning ·{' '}
            {profile?.storageScope === 'authenticated' ? 'Synced Account' : 'Device-Local Guest Progress'}
          </p>
          <h1 style={{ fontSize: '26px', fontWeight: 700, margin: 0, color: 'var(--text-primary)', lineHeight: 1.25 }}>
            {profile ? `${profile.board} · ${profile.gradeOrYear}` : 'Your Next Study Step'}
          </h1>
          <p style={{ margin: 0, fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {profile
              ? `${profile.subjects.join(', ')} · ${profile.language} · ${profile.dailyMinutes} min/day target`
              : 'Focus on one verified topic at a time, or set up your syllabus preferences in under a minute.'}
          </p>
          {curriculumMeta?.coverageStatus === 'partial' && (
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
              {curriculumMeta.coverageNote}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Link
            href="/onboarding"
            data-testid="home-onboarding-cta"
            style={profile ? secondaryBtnStyle : primaryBtnStyle}
          >
            {profile ? 'Edit Preferences' : 'Start Onboarding'}
          </Link>
          {profile && (
            <button
              type="button"
              onClick={handleClearGuestData}
              data-testid="clear-guest-data-btn"
              style={secondaryBtnStyle}
            >
              Clear Guest Data
            </button>
          )}
        </div>
      </header>

      {/* 2. ONE Clear Primary Next Action & Resume */}
      <section
        aria-label="Continue learning"
        data-testid="home-continue-learning"
        style={{
          ...surfaceStyle,
          padding: '22px',
          borderWidth: '1.5px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Continue Learning · Next Action
          </span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {matricesPercent > 0 ? `${matricesPercent}% complete` : 'Ready to start'}
          </span>
        </div>

        <div style={{ display: 'grid', gap: '6px' }}>
          <h2 style={{ margin: 0, fontSize: '21px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Telangana Intermediate 1st Year MPC · Matrices
          </h2>
          <p style={{ margin: 0, fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.55, maxWidth: '68ch' }}>
            {matricesPercent > 0
              ? 'Pick up where you left off with guided sign checks, independent retry, and spaced revision.'
              : 'Reviewed Paper 1A walkthrough, offline contextual tutor, guided practice, and independent exit check.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '4px' }}>
          <Link href="/learn/matrices" data-testid="home-start-matrices" style={primaryBtnStyle}>
            {matricesPercent > 0 ? 'Resume Matrices Journey' : 'Start Matrices Journey'}
          </Link>
          <Link href="/school" style={secondaryBtnStyle}>My school</Link>
          <Link href="/classroom" data-testid="home-open-classroom-demo" style={secondaryBtnStyle}>
            Teacher &amp; Class Demo
          </Link>
          <Link href={buildContextHref('/learn', activeCtx)} style={secondaryBtnStyle}>
            Browse Chapters
          </Link>
        </div>

        <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-muted)' }}>
          {LOCAL_DEMO_NOTICE} — open Teacher &amp; Class Demo for the fictional MPC Section A activity and report.
        </p>
      </section>

      {/* 3. Compact Secondary Tools Strip */}
      <section aria-label="Secondary study tools" style={{ display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>Study Tools</h2>
          {profile && profile.subjects.length > 0 && (
            <div data-testid="home-subjects" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {profile.subjects.map(subj => (
                <Link
                  key={subj}
                  href={
                    profile.curriculumId === 'ts-inter-mpc' && subj === 'Mathematics'
                      ? '/learn/matrices'
                      : buildContextHref('/curriculum', { ...activeCtx, subject: subj })
                  }
                  onClick={() => activateSubjectContext(subj)}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                  }}
                >
                  {subj}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '10px',
          }}
        >
          {secondaryTools.map(tool => (
            <Link
              key={tool.label}
              href={tool.href}
              style={{
                padding: '13px 14px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                background: 'var(--bg-elevated)',
                textDecoration: 'none',
                color: 'var(--text-primary)',
                display: 'grid',
                gap: '3px',
                minHeight: '44px',
              }}
            >
              <strong style={{ fontSize: '14px' }}>{tool.label}</strong>
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{tool.detail}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Compact Genuine Status Summary (Plan · Progress · Exam & Weak Areas) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '12px',
        }}
      >
        <section aria-label="Today's study plan" data-testid="home-today-plan" style={surfaceStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Today&apos;s Study Plan</h2>
            {profile && <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>{profile.dailyMinutes} min</span>}
          </div>
          {!profile ? (
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Complete onboarding to tailor your daily subjects and focus block.
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Focus: {profile.curriculumId === 'ts-inter-mpc' ? 'Matrices guided + independent check' : profile.difficultSubjects[0] || profile.subjects[0]}.{' '}
              {dueCards > 0 ? `${dueCards} revision card(s) due.` : 'No flashcards due right now.'}
            </p>
          )}
        </section>

        <section aria-label="Learning progress" data-testid="home-progress" style={surfaceStyle}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Learning Progress</h2>
          {totalRecordedEvents === 0 && matricesPercent === 0 ? (
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              No study activity recorded on this device yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '4px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
              <div>
                <strong>Matrices Journey:</strong> {matricesPercent}% complete
              </div>
              <div>
                <strong>Study Events:</strong> {totalRecordedEvents} · <strong>Streak:</strong> {streakDays}d
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Device-local progress only.</span>
            </div>
          )}
        </section>

        <section aria-label="Upcoming examinations" data-testid="home-exams" style={surfaceStyle}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Exam &amp; Focus Areas</h2>
          {profile?.examDate && daysToExam !== null ? (
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong>{daysToExam > 0 ? `${daysToExam} days left` : 'Exam date reached'}</strong> — target {profile.examDate}.
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              No exam date set yet.
            </p>
          )}
          <div data-testid="home-improvements" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {areasForImprovement.length > 0 ? (
              <span>
                Priority:{' '}
                {areasForImprovement.map((item, idx) => (
                  <React.Fragment key={item.label}>
                    {idx > 0 ? ', ' : ''}
                    <Link href={item.href} style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                      {item.label}
                    </Link>
                  </React.Fragment>
                ))}
              </span>
            ) : (
              <span>Weak areas appear once you record practice attempts.</span>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
