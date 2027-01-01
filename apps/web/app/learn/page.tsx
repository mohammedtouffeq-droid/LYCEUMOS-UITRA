'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import PackExplorer from '../../components/PackExplorer';
import {
  addLectureTimestampNote,
  addTimestampBookmark,
  CURATED_LECTURES,
  deleteLectureTimestampNote,
  getPersonalizedLectureRecommendations,
  loadLectureTimestampNotes,
  loadSavedConcepts,
  loadSavedLectureIds,
  loadTimestampBookmarks,
  loadWatchHistory,
  recordWatchHistory,
  saveConceptItem,
  toggleSavedLectureId,
  type CuratedLecture,
  type DifficultyLevel,
  type DurationBucket,
  type SavedConcept,
  type TimestampBookmark,
  type TimestampNote,
  type WatchHistoryEntry,
} from '../../lib/lectureExperience';
import {
  buildContextHref,
  CURRICULUM_CATALOG,
  loadStudentProfile,
  saveLearningContext,
  type StudentProfile,
} from '../../lib/studentProfile';
import {
  addFlashcardToDeck,
  loadMasteryState,
  logStudyActivity,
  type MasteryState,
} from '../../lib/masteryStore';
import { CHAPTER_JOURNEYS } from '../../lib/chapterJourneys';

export default function UnifiedLearnPage() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [mastery, setMastery] = useState<MasteryState | null>(null);

  // Intelligent Discovery Filters
  const [curriculumFilter, setCurriculumFilter] = useState<string>('All');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [chapterFilter, setChapterFilter] = useState<string>('All');
  const [educatorFilter, setEducatorFilter] = useState<string>('All');
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [durationFilter, setDurationFilter] = useState<'All' | DurationBucket>('All');
  const [examFilter, setExamFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewTab, setViewTab] = useState<'browse' | 'saved' | 'history'>('browse');

  // Player & Modes
  const [activeLecture, setActiveLecture] = useState<CuratedLecture | null>(null);
  const [theatreMode, setTheatreMode] = useState<boolean>(false);
  const [distractionFree, setDistractionFree] = useState<boolean>(false);
  const [lowBandwidth, setLowBandwidth] = useState<boolean>(false);
  const [panelTab, setPanelTab] = useState<'notes' | 'concepts' | 'actions'>('notes');
  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  // Persisted User Study Data
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>([]);
  const [notes, setNotes] = useState<TimestampNote[]>([]);
  const [bookmarks, setBookmarks] = useState<TimestampBookmark[]>([]);
  const [savedConcepts, setSavedConcepts] = useState<SavedConcept[]>([]);

  // Form Inputs
  const [noteTime, setNoteTime] = useState<string>('01:30');
  const [noteInput, setNoteInput] = useState<string>('');
  const [conceptTitle, setConceptTitle] = useState<string>('');
  const [conceptExplanation, setConceptExplanation] = useState<string>('');
  const [flashcardNotice, setFlashcardNotice] = useState<string>('');

  useEffect(() => {
    const p = loadStudentProfile();
    setProfile(p);
    setMastery(loadMasteryState());
    setSavedIds(loadSavedLectureIds());
    setWatchHistory(loadWatchHistory());
    setSavedConcepts(loadSavedConcepts());
    if (p) {
      const defaultSubj = p.difficultSubjects[0] || p.subjects[0];
      if (defaultSubj && CURATED_LECTURES.some(l => l.subject === defaultSubj)) {
        setSubjectFilter(defaultSubj);
      }
      if (p.language && CURATED_LECTURES.some(l => l.language === p.language)) {
        setLanguageFilter(p.language);
      }
    }
    setHydrated(true);
  }, []);

  // Accessible Keyboard Controls when Lecture Player is open
  useEffect(() => {
    if (!activeLecture) return;
    function onKeyDown(e: KeyboardEvent) {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setTheatreMode(prev => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setDistractionFree(prev => !prev);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setLowBandwidth(prev => !prev);
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        if (activeLecture) setSavedIds(toggleSavedLectureId(activeLecture.id));
      } else if (e.key === 'Escape') {
        setActiveLecture(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLecture]);

  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(CURATED_LECTURES.map(l => l.subject)))],
    []
  );
  const chapters = useMemo(() => {
    const pool =
      subjectFilter === 'All'
        ? CURATED_LECTURES
        : CURATED_LECTURES.filter(l => l.subject === subjectFilter);
    return ['All', ...Array.from(new Set(pool.map(l => l.chapter)))];
  }, [subjectFilter]);
  const educators = useMemo(
    () => ['All', ...Array.from(new Set(CURATED_LECTURES.map(l => l.educator)))],
    []
  );
  const examTypes = useMemo(
    () => ['All', ...Array.from(new Set(CURATED_LECTURES.flatMap(l => l.examTypes)))],
    []
  );

  const recommendations = useMemo(
    () => getPersonalizedLectureRecommendations(profile, mastery, watchHistory),
    [profile, mastery, watchHistory]
  );

  const filteredLectures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let pool = CURATED_LECTURES;
    if (viewTab === 'saved') {
      pool = pool.filter(l => savedIds.includes(l.id));
    } else if (viewTab === 'history') {
      const order = watchHistory.map(h => h.lectureId);
      pool = order
        .map(id => CURATED_LECTURES.find(l => l.id === id))
        .filter((x): x is CuratedLecture => Boolean(x));
    }
    return pool.filter(l => {
      if (curriculumFilter !== 'All' && !l.curriculumIds.includes(curriculumFilter)) return false;
      if (subjectFilter !== 'All' && l.subject !== subjectFilter) return false;
      if (chapterFilter !== 'All' && l.chapter !== chapterFilter) return false;
      if (educatorFilter !== 'All' && l.educator !== educatorFilter) return false;
      if (languageFilter !== 'All' && l.language !== languageFilter) return false;
      if (difficultyFilter !== 'All' && l.difficulty !== difficultyFilter) return false;
      if (durationFilter !== 'All' && l.durationBucket !== durationFilter) return false;
      if (examFilter !== 'All' && !l.examTypes.includes(examFilter)) return false;
      if (q) {
        const hay = `${l.title} ${l.subject} ${l.chapter} ${l.topic} ${l.educator} ${l.description} ${l.examTypes.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    viewTab,
    savedIds,
    watchHistory,
    curriculumFilter,
    subjectFilter,
    chapterFilter,
    educatorFilter,
    languageFilter,
    difficultyFilter,
    durationFilter,
    examFilter,
    searchQuery,
  ]);

  const continueWatchingLecture = useMemo(() => {
    if (watchHistory.length === 0) return null;
    return CURATED_LECTURES.find(l => l.id === watchHistory[0].lectureId) || null;
  }, [watchHistory]);

  const nextLecture = useMemo(() => {
    if (!activeLecture?.nextLectureId) return null;
    return CURATED_LECTURES.find(l => l.id === activeLecture.nextLectureId) || null;
  }, [activeLecture]);

  const relatedLectures = useMemo(() => {
    if (!activeLecture) return [];
    return CURATED_LECTURES.filter(
      l => l.id !== activeLecture.id && (l.chapter === activeLecture.chapter || l.subject === activeLecture.subject)
    ).slice(0, 3);
  }, [activeLecture]);

  function openLecture(lecture: CuratedLecture) {
    setActiveLecture(lecture);
    setNotes(loadLectureTimestampNotes(lecture.id));
    setBookmarks(loadTimestampBookmarks(lecture.id));
    setWatchHistory(recordWatchHistory(lecture.id, 0));
    setFlashcardNotice('');
    saveLearningContext({
      curriculumId: profile?.curriculumId || lecture.curriculumIds[0] || 'ts-inter-mpc',
      curriculumLabel: profile ? `${profile.board} · ${profile.gradeOrYear}` : lecture.gradeOrYear,
      gradeOrYear: profile?.gradeOrYear || lecture.gradeOrYear,
      subject: lecture.subject,
      chapter: lecture.chapter,
      language: lecture.language,
      lessonSlug: lecture.id,
      lessonTitle: lecture.title,
    });
    logStudyActivity('Lectures', `Opened lecture: ${lecture.subject} · ${lecture.title}`);
  }

  function handleToggleSave(lectureId: string) {
    setSavedIds(toggleSavedLectureId(lectureId));
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLecture || !noteInput.trim()) return;
    setNotes(addLectureTimestampNote(activeLecture.id, noteTime, noteInput));
    setNoteInput('');
  }

  function handleAddTimestampBookmark() {
    if (!activeLecture) return;
    setBookmarks(addTimestampBookmark(activeLecture.id, noteTime, noteInput.trim() || `${activeLecture.topic} checkpoint`));
  }

  function handleSaveConcept(alsoCreateFlashcard: boolean) {
    if (!activeLecture || !conceptTitle.trim() || !conceptExplanation.trim()) return;
    setSavedConcepts(
      saveConceptItem({
        lectureId: activeLecture.id,
        subject: activeLecture.subject,
        chapter: activeLecture.chapter,
        concept: conceptTitle.trim(),
        explanation: conceptExplanation.trim(),
      })
    );
    if (alsoCreateFlashcard) {
      addFlashcardToDeck(activeLecture.subject, conceptTitle.trim(), conceptExplanation.trim());
      setFlashcardNotice('Saved concept and added revision flashcard to your SM-2 queue.');
    } else {
      setFlashcardNotice('Saved concept to this device.');
    }
    setConceptTitle('');
    setConceptExplanation('');
  }

  function handleFullscreen() {
    const el = playerContainerRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {});
    }
  }

  function resetAllFilters() {
    setCurriculumFilter('All');
    setSubjectFilter('All');
    setChapterFilter('All');
    setEducatorFilter('All');
    setLanguageFilter('All');
    setDifficultyFilter('All');
    setDurationFilter('All');
    setExamFilter('All');
    setSearchQuery('');
    setViewTab('browse');
  }

  const activeCtx = activeLecture
    ? {
        curriculumLabel: profile ? `${profile.board} · ${profile.gradeOrYear}` : activeLecture.gradeOrYear,
        subject: activeLecture.subject,
        chapter: activeLecture.chapter,
        language: activeLecture.language,
        lessonTitle: activeLecture.title,
      }
    : {
        curriculumLabel: profile ? `${profile.board} · ${profile.gradeOrYear}` : '',
        subject: subjectFilter !== 'All' ? subjectFilter : 'Mathematics',
        chapter: chapterFilter !== 'All' ? chapterFilter : 'Matrices',
        language: profile?.language || 'English',
      };

  const cardStyle: React.CSSProperties = {
    padding: '18px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '12px',
  };

  const btnStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-primary)',
    fontSize: '12.5px',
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

  const selectStyle: React.CSSProperties = {
    padding: '8px 10px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    fontSize: '12.5px',
  };

  if (!hydrated) {
    return (
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '24px 16px' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading video learning system...</p>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      style={{
        maxWidth: theatreMode || distractionFree ? '1240px' : '1120px',
        margin: '0 auto',
        padding: '24px 16px 72px',
        display: 'grid',
        gap: '18px',
      }}
    >
      {/* Hierarchy Breadcrumb */}
      {!distractionFree && (
        <nav
          aria-label="Learning hierarchy"
          data-testid="learn-hierarchy"
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}
        >
          <span>{profile?.educationLevel || 'Higher Secondary / Intermediate'}</span>
          <span>→</span>
          <span>{profile?.board || 'Telangana Intermediate (TSBIE) — MPC'}</span>
          <span>→</span>
          <span>{profile?.gradeOrYear || 'First Year'}</span>
          <span>→</span>
          <strong style={{ color: 'var(--text-primary)' }}>
            {activeLecture?.subject || (subjectFilter !== 'All' ? subjectFilter : 'All Subjects')}
          </strong>
          {(activeLecture?.chapter || chapterFilter !== 'All') && (
            <>
              <span>→</span>
              <strong style={{ color: 'var(--text-primary)' }}>{activeLecture?.chapter || chapterFilter}</strong>
            </>
          )}
          {activeLecture && (
            <>
              <span>→</span>
              <span>{activeLecture.topic}</span>
            </>
          )}
        </nav>
      )}

      {/* Header */}
      {!distractionFree && (
        <header style={cardStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Lecture library
              </p>
              <h1 style={{ margin: '0 0 6px', fontSize: '28px', fontWeight: 700 }}>
                Learn: Chapters, Lectures &amp; Guided Journeys
              </h1>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Discover verified English, Hindi &amp; Telugu lectures for Telangana SSC, Intermediate MPC/BiPC, CBSE, JEE &amp; NEET.
                Take timestamped notes, save flashcards, and test mastery through independent FSRS practice.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px', alignItems: 'center' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)' }}>Interactive Mastery Journeys:</span>
                <Link href="/learn/matrices" style={{ ...btnStyle, padding: '5px 10px', fontSize: '12px' }}>Matrices</Link>
                {CHAPTER_JOURNEYS.map((c) => (
                  <Link key={c.id} href={`/learn/${c.id}`} style={{ ...btnStyle, padding: '5px 10px', fontSize: '12px' }}>
                    {c.subject}: {c.title.split(':')[0]}
                  </Link>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link href="/learn/matrices" data-testid="learn-open-matrices" style={primaryBtnStyle}>
                Matrices Recovery Journey
              </Link>
              <a href="#topics" style={btnStyle}>Study by syllabus</a>
              <Link href="/stories" style={btnStyle}>Study Stories</Link>
            </div>
          </div>
        </header>
      )}

      {/* Premium Cinematic Lecture Player */}
      {activeLecture && (
        <section
          aria-label="Lecture player"
          data-testid="lecture-player-section"
          data-theatre={theatreMode ? 'on' : 'off'}
          style={cardStyle}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {activeLecture.subject} · {activeLecture.chapter} · {activeLecture.difficulty} · {activeLecture.durationMinutes} min · {activeLecture.language}
              </span>
              <h2 style={{ margin: '4px 0 0', fontSize: '20px', fontWeight: 700 }}>{activeLecture.title}</h2>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Source: {activeLecture.sourceOrg}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setTheatreMode(prev => !prev)}
                data-testid="player-theatre-btn"
                style={theatreMode ? primaryBtnStyle : btnStyle}
              >
                {theatreMode ? 'Exit Theatre' : 'Theatre Mode'}
              </button>
              <button
                type="button"
                onClick={() => handleToggleSave(activeLecture.id)}
                data-testid="player-bookmark-btn"
                style={btnStyle}
              >
                {savedIds.includes(activeLecture.id) ? 'Saved for Later' : 'Save for Later'}
              </button>
              <button
                type="button"
                onClick={() => setLowBandwidth(prev => !prev)}
                data-testid="player-low-bandwidth-btn"
                style={btnStyle}
              >
                {lowBandwidth ? 'Show Video Player' : 'Low-Bandwidth Mode'}
              </button>
              <button
                type="button"
                onClick={() => setDistractionFree(prev => !prev)}
                data-testid="player-distraction-free-btn"
                style={btnStyle}
              >
                {distractionFree ? 'Exit Focus Mode' : 'Distraction-Free'}
              </button>
              <button type="button" onClick={handleFullscreen} style={btnStyle}>
                Fullscreen
              </button>
              <button type="button" onClick={() => setActiveLecture(null)} style={btnStyle}>
                Close
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: theatreMode || distractionFree ? '1fr' : 'minmax(0, 1.55fr) minmax(280px, 1fr)',
              gap: '16px',
            }}
          >
            {/* Video Stage */}
            <div ref={playerContainerRef} style={{ display: 'grid', gap: '10px' }}>
              {!lowBandwidth && activeLecture.youtubeId ? (
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    paddingTop: theatreMode ? '48%' : '56.25%',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    border: '1px solid var(--border)',
                    background: '#000',
                  }}
                >
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${activeLecture.youtubeId}?rel=0`}
                    title={activeLecture.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                  />
                </div>
              ) : (
                <div
                  data-testid="low-bandwidth-outline"
                  style={{
                    padding: '16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-primary)',
                    display: 'grid',
                    gap: '8px',
                  }}
                >
                  <strong style={{ fontSize: '14px' }}>
                    {lowBandwidth ? 'Low-Bandwidth Study Outline' : 'Video Embed Unavailable'}
                  </strong>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: 'var(--text-secondary)', display: 'grid', gap: '6px' }}>
                    {activeLecture.lowBandwidthOutline.map(line => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <a
                    href={activeLecture.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}
                  >
                    Open official lecture source externally
                  </a>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                <span data-testid="player-provider-notice">
                  Playback speed &amp; captions: use the YouTube player settings gear (cross-origin embed security).{' '}
                  {activeLecture.transcriptAvailable
                    ? 'Authorized transcript loaded.'
                    : 'No authorized transcript attached — Lyceum never fabricates video summaries or unseen content.'}
                </span>
                <span>Keys: T Theatre · F Focus · L Low-bandwidth · B Save · Esc Close</span>
              </div>

              {/* Chapter Navigation & Next Lesson */}
              {nextLecture && (
                <div
                  style={{
                    padding: '12px',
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
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>NEXT IN CHAPTER SEQUENCE</span>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{nextLecture.title}</div>
                  </div>
                  <button type="button" onClick={() => openLecture(nextLecture)} style={btnStyle}>
                    Next Lesson
                  </button>
                </div>
              )}

              {relatedLectures.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>RELATED:</span>
                  {relatedLectures.map(rel => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => openLecture(rel)}
                      style={{ ...btnStyle, padding: '5px 10px', fontSize: '11.5px' }}
                    >
                      {rel.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Integrated Learn While Watching Panel */}
            <aside
              aria-label="Learn while watching panel"
              data-testid="learn-while-watching-panel"
              style={{
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-primary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {([
                  ['notes', 'Notes & Bookmarks'],
                  ['concepts', 'Concept / Flashcard'],
                  ['actions', 'Tutor & Practice'],
                ] as const).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`panel-tab-${tab}`}
                    onClick={() => setPanelTab(tab)}
                    style={panelTab === tab ? primaryBtnStyle : { ...btnStyle, padding: '6px 10px', fontSize: '12px' }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {panelTab === 'notes' && (
                <div style={{ display: 'grid', gap: '10px' }}>
                  <form onSubmit={handleAddNote} style={{ display: 'grid', gap: '8px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={noteTime}
                        onChange={e => setNoteTime(e.target.value)}
                        aria-label="Timestamp"
                        placeholder="02:15"
                        data-testid="note-timestamp-input"
                        style={{ ...selectStyle, width: '78px' }}
                      />
                      <input
                        type="text"
                        value={noteInput}
                        onChange={e => setNoteInput(e.target.value)}
                        aria-label="Lecture note"
                        placeholder="Write a concept note or checkpoint..."
                        data-testid="note-text-input"
                        style={{ ...selectStyle, flex: 1 }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="submit" data-testid="note-save-btn" style={primaryBtnStyle}>
                        Save Timestamp Note
                      </button>
                      <button
                        type="button"
                        onClick={handleAddTimestampBookmark}
                        data-testid="add-ts-bookmark-btn"
                        style={btnStyle}
                      >
                        Bookmark Timestamp
                      </button>
                    </div>
                  </form>

                  {bookmarks.length > 0 && (
                    <div data-testid="ts-bookmarks-list" style={{ display: 'grid', gap: '6px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>TIMESTAMP BOOKMARKS</span>
                      {bookmarks.map(bm => (
                        <div key={bm.id} style={{ fontSize: '12px', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                          <strong>[{bm.timestamp}]</strong> {bm.label}
                        </div>
                      ))}
                    </div>
                  )}

                  {notes.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
                      No notes saved for this lecture yet.
                    </p>
                  ) : (
                    <ul data-testid="lecture-notes-list" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
                      {notes.map(n => (
                        <li
                          key={n.id}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            background: 'var(--bg-elevated)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '8px',
                            fontSize: '12px',
                          }}
                        >
                          <div>
                            <strong style={{ marginRight: '6px' }}>[{n.timestamp}]</strong>
                            <span>{n.text}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setNotes(deleteLectureTimestampNote(activeLecture.id, n.id))}
                            style={{ background: 'transparent', border: 0, color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px' }}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {panelTab === 'concepts' && (
                <div style={{ display: 'grid', gap: '8px' }}>
                  <input
                    type="text"
                    value={conceptTitle}
                    onChange={e => setConceptTitle(e.target.value)}
                    placeholder="Concept / formula question (e.g., Condition for AB)"
                    data-testid="concept-title-input"
                    style={selectStyle}
                  />
                  <textarea
                    value={conceptExplanation}
                    onChange={e => setConceptExplanation(e.target.value)}
                    placeholder="Key explanation or formula..."
                    rows={3}
                    data-testid="concept-body-input"
                    style={{ ...selectStyle, resize: 'vertical' }}
                  />
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleSaveConcept(true)}
                      data-testid="save-concept-flashcard-btn"
                      style={primaryBtnStyle}
                    >
                      Save Concept + Flashcard
                    </button>
                    <button type="button" onClick={() => handleSaveConcept(false)} style={btnStyle}>
                      Save Concept Only
                    </button>
                  </div>
                  {flashcardNotice && (
                    <div role="status" data-testid="concept-saved-notice" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {flashcardNotice}
                    </div>
                  )}
                  {savedConcepts.filter(c => c.lectureId === activeLecture.id).length > 0 && (
                    <div style={{ display: 'grid', gap: '6px', marginTop: '4px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>SAVED CONCEPTS</span>
                      {savedConcepts
                        .filter(c => c.lectureId === activeLecture.id)
                        .map(c => (
                          <div key={c.id} style={{ padding: '8px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '12px' }}>
                            <strong>{c.concept}</strong>
                            <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>{c.explanation}</div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {panelTab === 'actions' && (
                <div style={{ display: 'grid', gap: '8px' }}>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Carry your active context ({activeLecture.subject} · {activeLecture.chapter}) directly into another learning studio:
                  </p>
                  <Link href={buildContextHref('/tutor', activeCtx)} style={primaryBtnStyle}>
                    Ask AI Tutor about {activeLecture.chapter}
                  </Link>
                  <Link href={buildContextHref('/doubt-world', activeCtx)} style={btnStyle}>
                    Post Contextual Doubt
                  </Link>
                  <Link href={buildContextHref('/practice', activeCtx)} style={btnStyle}>
                    Practice Related Questions
                  </Link>
                  {activeLecture.relatedJourneyHref && (
                    <Link href={activeLecture.relatedJourneyHref} style={btnStyle}>
                      Open Matrices Recovery Check
                    </Link>
                  )}
                </div>
              )}
            </aside>
          </div>
        </section>
      )}

      {/* Recently Opened (Honest label — cross-origin YouTube iframes do not expose automatic playback position) */}
      {!distractionFree && continueWatchingLecture && !activeLecture && (
        <section style={cardStyle} data-testid="continue-watching-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Recently Opened
              </span>
              <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>{continueWatchingLecture.title}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {continueWatchingLecture.subject} · {continueWatchingLecture.chapter} · {continueWatchingLecture.educator}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Automatic playback position is unavailable for cross-origin YouTube embeds; use Timestamp Bookmarks to save your resume point.
              </div>
            </div>
            <button type="button" onClick={() => openLecture(continueWatchingLecture)} style={primaryBtnStyle}>
              Reopen Lecture
            </button>
          </div>
        </section>
      )}

      {/* Personalized Recommendations (with explicit reasons) */}
      {!distractionFree && !activeLecture && recommendations.length > 0 && (
        <section aria-label="Personalized lecture recommendations" data-testid="personalized-recommendations" style={cardStyle}>
          <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>Recommended for Your Study Plan</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {recommendations.map(({ lecture, reason }) => (
              <article
                key={lecture.id}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {lecture.subject} · {lecture.chapter} · {lecture.durationMinutes} min
                </span>
                <strong style={{ fontSize: '14px' }}>{lecture.title}</strong>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{reason}</p>
                <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                  <button type="button" onClick={() => openLecture(lecture)} style={btnStyle}>
                    Open Lecture
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Intelligent Discovery Filters & Catalog */}
      {!distractionFree && (
        <section style={cardStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {([
                ['browse', `All Lectures (${CURATED_LECTURES.length})`],
                ['saved', `Saved (${savedIds.length})`],
                ['history', `Watch History (${watchHistory.length})`],
              ] as const).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  data-testid={`learn-tab-${tab}`}
                  onClick={() => setViewTab(tab)}
                  style={viewTab === tab ? primaryBtnStyle : btnStyle}
                >
                  {label}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search topic, chapter, exam, or educator..."
              aria-label="Search lectures"
              data-testid="learn-search-input"
              style={{ ...selectStyle, minWidth: '220px', flex: '0 1 280px' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '8px' }}>
            <select
              aria-label="Filter by curriculum"
              data-testid="filter-curriculum"
              value={curriculumFilter}
              onChange={e => setCurriculumFilter(e.target.value)}
              style={selectStyle}
            >
              <option value="All">Curriculum: All</option>
              {CURRICULUM_CATALOG.map(c => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={e => {
                setSubjectFilter(e.target.value);
                setChapterFilter('All');
              }}
              style={selectStyle}
            >
              {subjects.map(s => (
                <option key={s} value={s}>
                  Subject: {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by chapter"
              value={chapterFilter}
              onChange={e => setChapterFilter(e.target.value)}
              style={selectStyle}
            >
              {chapters.map(c => (
                <option key={c} value={c}>
                  Chapter: {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by educator"
              value={educatorFilter}
              onChange={e => setEducatorFilter(e.target.value)}
              style={selectStyle}
            >
              {educators.map(ed => (
                <option key={ed} value={ed}>
                  Educator: {ed}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by duration"
              data-testid="filter-duration"
              value={durationFilter}
              onChange={e => setDurationFilter(e.target.value as 'All' | DurationBucket)}
              style={selectStyle}
            >
              {(['All', 'Short (<10m)', 'Medium (10–25m)', 'Deep (>25m)'] as const).map(d => (
                <option key={d} value={d}>
                  Duration: {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by exam type"
              data-testid="filter-exam"
              value={examFilter}
              onChange={e => setExamFilter(e.target.value)}
              style={selectStyle}
            >
              {examTypes.map(ex => (
                <option key={ex} value={ex}>
                  Exam: {ex}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={e => setLanguageFilter(e.target.value)}
              style={selectStyle}
            >
              {['All', 'English', 'Telugu', 'Hindi'].map(lang => (
                <option key={lang} value={lang}>
                  Language: {lang}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={e => setDifficultyFilter(e.target.value as 'All' | DifficultyLevel)}
              style={selectStyle}
            >
              {(['All', 'Foundation', 'Standard', 'Exam'] as const).map(d => (
                <option key={d} value={d}>
                  Difficulty: {d}
                </option>
              ))}
            </select>
          </div>

          {filteredLectures.length === 0 ? (
            <div
              data-testid="learn-empty-state"
              style={{
                padding: '18px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-primary)',
                display: 'grid',
                gap: '8px',
              }}
            >
              <strong>No verified lecture matches this filter yet.</strong>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                Lyceum does not invent unavailable lectures. Reset filters or open our reviewed study materials below.
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" onClick={resetAllFilters} style={btnStyle}>
                  Reset Filters
                </button>
                <Link href="/learn/matrices" style={primaryBtnStyle}>
                  Open Reviewed Matrices Material
                </Link>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
              {filteredLectures.map(lec => {
                const isSaved = savedIds.includes(lec.id);
                return (
                  <article
                    key={lec.id}
                    data-testid={`lecture-card-${lec.id}`}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-primary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                        {lec.subject} · {lec.chapter} · {lec.durationMinutes} min
                      </span>
                      <span style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '999px', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                        {lec.difficulty}
                      </span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, lineHeight: 1.35 }}>{lec.title}</h3>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {lec.description}
                    </p>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {lec.educator} · {lec.language} · {lec.examTypes.join(', ')}
                    </div>
                    <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        data-testid={`open-lecture-${lec.id}`}
                        onClick={() => openLecture(lec)}
                        style={primaryBtnStyle}
                      >
                        {lec.youtubeId ? 'Watch Lecture' : 'Open Study Guide'}
                      </button>
                      <button
                        type="button"
                        data-testid={`save-lecture-${lec.id}`}
                        onClick={() => handleToggleSave(lec.id)}
                        style={btnStyle}
                      >
                        {isSaved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
      {!activeLecture && <PackExplorer />}
    </main>
  );
}
