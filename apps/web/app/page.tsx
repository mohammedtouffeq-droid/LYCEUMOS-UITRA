'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {ReviewLink} from '../features/review/ReviewLink';
import { NextActivity } from '../components/PlanClock';
import ui from './home.module.css';
import Icon from '../components/Icons';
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

  const secondaryTools = [
    {
      label: 'Recommended Lectures',
      detail: `${activeCtx.subject || 'MPC'} · ${activeCtx.language}`,
      href: buildContextHref('/learn', activeCtx),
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

  const icons = ['video', 'sparkles', 'message', 'users', 'layers'];
  return (
    <main id="main-content" tabIndex={-1} className={ui.home} data-hydrated={hydrated}>
      <header className={ui.row} data-testid="home-welcome">
        <div>
          <h1>{profile ? `${profile.board} · ${profile.gradeOrYear}` : 'Your study space'}</h1>
          <p>{profile ? `${profile.language} · ${profile.dailyMinutes} min/day` : 'Personalized Learning'} · {'Progress saved on this device'}</p>
          {curriculumMeta?.coverageStatus === 'partial' && <p>{curriculumMeta.coverageNote}</p>}
        </div>
        <div className={ui.actions}>
          <Link href="/stories"><Icon name="video" size={17}/> Study Stories</Link>
          <Link className={ui.setup} href="/onboarding" data-testid="home-onboarding-cta">
            {profile ? 'Edit Preferences' : 'Start Onboarding'}
          </Link>
          
        </div>
      </header>
      <NextActivity />
      <section className={ui.lesson} aria-label="Continue learning" data-testid="home-continue-learning">
        <div className={ui.kicker}><Icon name="book" size={16}/> Continue Learning</div>
        <h2>Matrices</h2>
        <p>Telangana Intermediate 1st Year MPC · Paper 1A</p>
        {matricesPercent > 0 && <div className={ui.meter}>
          <progress value={matricesPercent} max={100} aria-label="Matrices progress"/> {matricesPercent}% complete
        </div>}
        <div className={ui.actions}>
          <Link href="/learn/matrices" data-testid="home-start-matrices" className={ui.start}>
            <svg aria-hidden="true" width="13" height="14" viewBox="0 0 13 14"><path fill="currentColor" d="M1 0L13 7L1 14Z"/></svg>
            {matricesPercent > 0 ? 'Resume Matrices Journey' : 'Start Matrices Journey'}
          </Link>
          <Link href={buildContextHref('/learn', activeCtx)}>Browse Chapters</Link>
        </div>
      </section>
      <ReviewLink />
      <section className={ui.shortcuts} aria-label="Secondary study tools">
        <div className={ui.row}>
          <h2>Study Tools</h2>
          <Link className={ui.planLink} href="/settings/timetable"><Icon name="clock" size={17}/>Timetable</Link>
          {profile && profile.subjects.length > 0 && (
            <div data-testid="home-subjects" className={ui.actions}>
              {profile.subjects.map(subj => (
                <Link key={subj} href={profile.curriculumId === 'ts-inter-mpc' && subj === 'Mathematics'
                  ? '/learn/matrices' : buildContextHref('/learn', { ...activeCtx, subject: subj, chapter: '', lessonSlug: '', lessonTitle: '' })}
                  onClick={() => activateSubjectContext(subj)}>{subj}</Link>
              ))}
            </div>
          )}
        </div>
        <div className={ui.tools}>
          {secondaryTools.map((tool, index) => (
            <Link key={tool.label} href={tool.href}>
              <span><Icon name={icons[index]} size={21}/></span>
              <strong>{tool.label}</strong>
              <small>{tool.detail}</small>
            </Link>
          ))}
        </div>
      </section>
      <div className={ui.summary}>
        <section aria-label="Today's study plan" data-testid="home-today-plan">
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
          <Link className={ui.planLink} href="/today">Today &amp; Galti Notebook →</Link>
        </section>

        <section aria-label="Learning progress" data-testid="home-progress">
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
          <Link className={ui.planLink} href="/progress">See progress →</Link>
        </section>

        <section aria-label="Upcoming examinations" data-testid="home-exams">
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
      <aside className={ui.resources}>
        <div className={ui.actions}>
          <Link href="/quest">Coding quest</Link>
          <Link href="/knowledge-world">Knowledge World</Link>
          <Link href="/exams">Mock exams</Link>
          <Link href="/learn/journeys">Chapter journeys</Link>
        </div>
        <div className={ui.actions}>
          <Link href="/school"><Icon name="cap" size={19}/>My school</Link>
          {process.env.NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE === 'true'
            ? <Link href="/classroom" data-testid="home-open-classroom-demo">Teacher &amp; Class Demo</Link>
            : <Link href="/arena">Arena &amp; Channels</Link>}
        </div>
        <small>{process.env.NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE === 'true' ? LOCAL_DEMO_NOTICE : 'School tools require a connected school account.'}</small>
      </aside>
      <footer className={ui.row}>
        <small>Lyceum · Study workspace {process.env.NEXT_PUBLIC_LYCEUM_BUILD}</small>
        <div className={ui.actions}>
          {hydrated && <button type="button" onClick={handleClearGuestData} data-testid="clear-guest-data-btn">Clear Guest Data</button>}
        </div>
      </footer>
    </main>
  );
}
