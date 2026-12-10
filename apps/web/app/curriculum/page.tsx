'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  WORLD_SYLLABUS_ATLAS,
  WORLD_REGIONS,
  type WorldRegion,
  type CountryBoardCurriculum,
  type ChapterBreakdown,
} from '../../lib/globalSyllabusAtlas';
import { RichAcademicMarkdown } from '../../lib/richMarkdown';
import { downloadTextFile } from '../../lib/workspaceBackup';
import { addFlashcardToDeck, logStudyActivity } from '../../lib/masteryStore';

const COMPLETED_CHAPTERS_KEY = 'lyceum_global_syllabus_completed_v30';

export default function GlobalSyllabusPage() {
  const [region, setRegion] = useState<WorldRegion>('All World');
  const [search, setSearch] = useState('');
  const [selectedBoardId, setSelectedBoardId] = useState<string>('in-cbse');
  const [selectedSubjectIdx, setSelectedSubjectIdx] = useState<number>(0);
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number>(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [savedCardNotice, setSavedCardNotice] = useState<string>('');

  // Deep AI Breakdown state
  const [aiBreakdown, setAiBreakdown] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  // Custom Any-Country / Any-Book On-Demand Breakdown
  const [customCountry, setCustomCountry] = useState('');
  const [customBoard, setCustomBoard] = useState('');
  const [customBook, setCustomBook] = useState('');
  const [customChapter, setCustomChapter] = useState('');
  const [customResult, setCustomResult] = useState<string>('');
  const [customLoading, setCustomLoading] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_CHAPTERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {}
  }, []);

  const filteredBoards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORLD_SYLLABUS_ATLAS.filter(b => {
      const matchRegion = region === 'All World' || b.region === region;
      const matchSearch =
        !q ||
        `${b.country} ${b.boardName} ${b.officialExam} ${b.region} ${b.textbooks.map(t => `${t.subject} ${t.bookTitle}`).join(' ')}`
          .toLowerCase()
          .includes(q);
      return matchRegion && matchSearch;
    });
  }, [region, search]);

  const activeBoard: CountryBoardCurriculum = useMemo(() => {
    return (
      filteredBoards.find(b => b.id === selectedBoardId) ||
      WORLD_SYLLABUS_ATLAS.find(b => b.id === selectedBoardId) ||
      filteredBoards[0] ||
      WORLD_SYLLABUS_ATLAS[0]
    );
  }, [filteredBoards, selectedBoardId]);

  const activeBook = activeBoard.textbooks[selectedSubjectIdx] || activeBoard.textbooks[0];
  const activeChapter: ChapterBreakdown | undefined =
    activeBook?.chapters[selectedChapterIdx] || activeBook?.chapters[0];

  const totalAtlasChapters = useMemo(
    () =>
      WORLD_SYLLABUS_ATLAS.reduce(
        (sum, b) => sum + b.textbooks.reduce((s2, tb) => s2 + tb.chapters.length, 0),
        0
      ),
    []
  );

  const boardCompletedCount = useMemo(() => {
    const ids = new Set(completedIds);
    return activeBoard.textbooks.reduce(
      (sum, tb) => sum + tb.chapters.filter(c => ids.has(c.id)).length,
      0
    );
  }, [activeBoard, completedIds]);

  const boardTotalCount = useMemo(
    () => activeBoard.textbooks.reduce((sum, tb) => sum + tb.chapters.length, 0),
    [activeBoard]
  );

  function toggleChapterDone(ch: ChapterBreakdown) {
    setCompletedIds(prev => {
      const exists = prev.includes(ch.id);
      const next = exists ? prev.filter(x => x !== ch.id) : [...prev, ch.id];
      try {
        localStorage.setItem(COMPLETED_CHAPTERS_KEY, JSON.stringify(next));
      } catch {}
      if (!exists) {
        logStudyActivity(
          'Global Syllabus',
          `Mastered ${activeBoard.country} · ${ch.title.slice(0, 32)}`,
          2
        );
      }
      return next;
    });
  }

  function saveChapterFormulas(ch: ChapterBreakdown) {
    let added = 0;
    ch.keyFormulas.forEach((formula, i) => {
      const ok = addFlashcardToDeck(
        `${activeBoard.boardName.split(' ')[0]} · ${activeBook.subject}`,
        `${ch.title} — Key Formula #${i + 1}`,
        `${formula}\n\nConcept: ${ch.keyConcepts[i] || ch.summary}`
      );
      if (ok) added += 1;
    });
    setSavedCardNotice(
      added > 0
        ? `Saved ${added} formula cards to SM-2 Flashcards.`
        : 'Formulas already in your Flashcards deck.'
    );
    setTimeout(() => setSavedCardNotice(''), 2600);
  }

  async function runDeepBookBreakdown(
    country: string,
    board: string,
    subject: string,
    bookTitle: string,
    chapterTitle: string,
    isCustom = false
  ) {
    if (isCustom) {
      setCustomLoading(true);
      setCustomResult('');
    } else {
      setAiLoading(true);
      setAiBreakdown('');
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const resp = await fetch('/api/syllabus/breakdown', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          country,
          board,
          subject,
          bookTitle,
          chapterTitle,
        }),
      });
      const data = await resp.json();
      const md = String(data.breakdown || data.reply || 'Unable to generate chapter breakdown.');
      if (isCustom) {
        setCustomResult(md);
      } else {
        setAiBreakdown(md);
      }
      logStudyActivity('Textbook Breakdown', `${country}: ${chapterTitle.slice(0, 34)}`, 2);
    } catch {
      const fallback = 'Unable to reach breakdown engine right now. Please retry.';
      if (isCustom) setCustomResult(fallback);
      else setAiBreakdown(fallback);
    } finally {
      if (isCustom) setCustomLoading(false);
      else setAiLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero Header */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              GLOBAL WORLD SYLLABUS &amp; OFFICIAL TEXTBOOK BREAKDOWN ATLAS
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Every Country. Every Official Board. Every Textbook Chapter.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Browse {WORLD_SYLLABUS_ATLAS.length} official national and international curricula across 6 world regions — with official textbook mappings, chapter-by-chapter derivations, exam weightage, examiner traps, and instant AI breakdowns for any book on Earth.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="card" style={{ padding: '10px 14px', minWidth: 110 }}>
              <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>BOARDS</div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>{WORLD_SYLLABUS_ATLAS.length}</div>
            </div>
            <div className="card" style={{ padding: '10px 14px', minWidth: 110 }}>
              <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>CHAPTERS</div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>{totalAtlasChapters}+</div>
            </div>
            <div className="card" style={{ padding: '10px 14px', minWidth: 120 }}>
              <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>MASTERED</div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>
                {boardCompletedCount}/{boardTotalCount}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '10px 14px', fontSize: 12, alignSelf: 'center' }}
              onClick={() => {
                downloadTextFile(
                  `lyceum-syllabus-${activeBoard.id}.json`,
                  JSON.stringify({ format: 'lyceum-offline-syllabus-pack-v1', board: activeBoard }, null, 2),
                  'application/json'
                );
              }}
            >
              Download Offline Board Pack (.json)
            </button>
          </div>
        </div>

        {/* Region Filter + Global Search */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {WORLD_REGIONS.map(r => (
              <button
                key={r}
                type="button"
                className={region === r ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={() => setRegion(r)}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            className="input"
            style={{ minWidth: 260, maxWidth: 340, padding: '7px 12px', fontSize: 12.5 }}
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search country, board, exam, or textbook..."
          />
        </div>
      </section>

      {/* Main 3-Pane Atlas Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 290px) minmax(0, 1fr)', gap: 14, alignItems: 'start' }}>
        {/* Left Pane: World Countries & Official Boards */}
        <aside className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 780, overflowY: 'auto' }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', padding: '2px 4px' }}>
            COUNTRIES &amp; OFFICIAL BOARDS ({filteredBoards.length})
          </div>
          {filteredBoards.map(b => {
            const active = b.id === activeBoard.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBoardId(b.id);
                  setSelectedSubjectIdx(0);
                  setSelectedChapterIdx(0);
                  setAiBreakdown('');
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 11px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: active ? 'var(--ly-color-surface-active)' : 'transparent',
                  border: active ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-subtle)',
                  color: 'var(--ly-color-text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 13 }}>{b.country}</strong>
                  <span style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--ly-color-border-default)', color: 'var(--ly-color-text-muted)' }}>
                    {b.countryCode}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)', fontWeight: 500 }}>{b.boardName}</div>
                <div style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>
                  {b.grades} · {b.region}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Pane: Official Textbooks + Deep Chapter Breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          {/* Selected Country Board Header */}
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', letterSpacing: '0.08em' }}>
                  {activeBoard.country.toUpperCase()} · {activeBoard.region.toUpperCase()} · {activeBoard.grades.toUpperCase()}
                </div>
                <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {activeBoard.boardName}
                </h2>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
                  {activeBoard.overview}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link
                  href={`/exams?board=${encodeURIComponent(activeBoard.id)}`}
                  className="btn btn-primary"
                  style={{ padding: '8px 14px', fontSize: 12, textDecoration: 'none' }}
                >
                  Past &amp; 2027 Predicted Papers
                </Link>
                <Link
                  href={`/roadmap`}
                  className="btn btn-ghost"
                  style={{ padding: '8px 14px', fontSize: 12, textDecoration: 'none' }}
                >
                  Build Exam Roadmap
                </Link>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: 'var(--ly-color-text-muted)', borderTop: '1px solid var(--ly-color-border-subtle)', paddingTop: 10 }}>
              <span><strong style={{ color: 'var(--ly-color-text-primary)' }}>Official Exam:</strong> {activeBoard.officialExam}</span>
              <span><strong style={{ color: 'var(--ly-color-text-primary)' }}>Next Window:</strong> {activeBoard.nextExamWindow}</span>
              <span><strong style={{ color: 'var(--ly-color-text-primary)' }}>Languages:</strong> {activeBoard.languages.join(', ')}</span>
            </div>

            {/* Subject / Textbook Tabs */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {activeBoard.textbooks.map((tb, idx) => (
                <button
                  key={tb.id}
                  type="button"
                  className={idx === selectedSubjectIdx ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '7px 13px', fontSize: 12.5 }}
                  onClick={() => {
                    setSelectedSubjectIdx(idx);
                    setSelectedChapterIdx(0);
                    setAiBreakdown('');
                  }}
                >
                  {tb.subject} ({tb.chapters.length} Ch.)
                </button>
              ))}
            </div>
          </section>

          {/* Official Textbook Card & Chapter Selector */}
          {activeBook && (
            <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                    OFFICIAL TEXTBOOK · {activeBook.publisher}
                  </div>
                  <h3 style={{ margin: '3px 0 0', fontSize: 16, fontWeight: 700 }}>{activeBook.bookTitle}</h3>
                </div>
                <span className="badge">{activeBook.gradeRange}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                {activeBook.chapters.map((ch, cIdx) => {
                  const isSel = cIdx === selectedChapterIdx;
                  const isDone = completedIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setSelectedChapterIdx(cIdx);
                        setAiBreakdown('');
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: 10,
                        cursor: 'pointer',
                        background: isSel ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                        border: isSel ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                        color: 'var(--ly-color-text-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                        <span>{ch.chapterNo} · {ch.weightagePct}% Weight</span>
                        <span>{isDone ? 'MASTERED' : ch.pastPaperFreq}</span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.35 }}>{ch.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
                        {ch.difficulty} · ~{ch.estHours} hrs
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Deep Chapter Breakdown Workspace */}
          {activeChapter && activeBook && (
            <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {activeBook.bookTitle} · {activeChapter.chapterNo} · EXAM WEIGHTAGE {activeChapter.weightagePct}%
                  </div>
                  <h3 className="ly-serif" style={{ margin: '4px 0 6px', fontSize: 24, fontWeight: 500 }}>
                    {activeChapter.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.6 }}>
                    {activeChapter.summary}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={completedIds.includes(activeChapter.id) ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ padding: '8px 14px', fontSize: 12 }}
                    onClick={() => toggleChapterDone(activeChapter)}
                  >
                    {completedIds.includes(activeChapter.id) ? 'Chapter Mastered' : 'Mark Mastered (+20 XP)'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '8px 14px', fontSize: 12 }}
                    disabled={aiLoading}
                    onClick={() =>
                      runDeepBookBreakdown(
                        activeBoard.country,
                        activeBoard.boardName,
                        activeBook.subject,
                        activeBook.bookTitle,
                        activeChapter.title,
                        false
                      )
                    }
                  >
                    {aiLoading ? 'Synthesizing Breakdown...' : 'Deep AI Book Breakdown'}
                  </button>
                </div>
              </div>

              {/* Weightage & Progress Bar */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  <span>PAST EXAM FREQUENCY: {activeChapter.pastPaperFreq.toUpperCase()}</span>
                  <span>ESTIMATED SYLLABUS WEIGHT: {activeChapter.weightagePct}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden', border: '1px solid var(--ly-color-border-subtle)' }}>
                  <div style={{ width: `${Math.min(100, activeChapter.weightagePct * 4)}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
                </div>
              </div>

              {/* 2-Col Concepts + Formulas */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div style={{ padding: 14, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', marginBottom: 8 }}>
                    SYLLABUS CONCEPTS &amp; OUTCOMES
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
                    {activeChapter.keyConcepts.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ padding: 14, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                      KEY FORMULAS &amp; LAWS
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '3px 9px', fontSize: 11 }}
                      onClick={() => saveChapterFormulas(activeChapter)}
                    >
                      Save to Flashcards
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {activeChapter.keyFormulas.map((f, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 7,
                          background: 'var(--ly-color-bg-canvas)',
                          border: '1px solid var(--ly-color-border-default)',
                          fontFamily: 'var(--ly-font-family-mono)',
                          fontSize: 12,
                        }}
                      >
                        {f}
                      </div>
                    ))}
                  </div>
                  {savedCardNotice && (
                    <div style={{ marginTop: 8, fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)' }}>
                      {savedCardNotice}
                    </div>
                  )}
                </div>
              </div>

              {/* Worked Textbook Example + Examiner Traps */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div style={{ padding: 14, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', marginBottom: 8 }}>
                    WORKED TEXTBOOK EXAMPLE
                  </div>
                  <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, lineHeight: 1.5 }}>
                    {activeChapter.workedExample.problem}
                  </p>
                  <ol style={{ margin: '0 0 10px', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
                    {activeChapter.workedExample.solutionSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  <div style={{ padding: '7px 10px', borderRadius: 7, background: 'var(--ly-color-bg-canvas)', border: '1px solid var(--ly-color-border-strong)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, fontWeight: 600 }}>
                    Result: {activeChapter.workedExample.finalAnswer}
                  </div>
                </div>

                <div style={{ padding: 14, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', marginBottom: 8 }}>
                      COMMON EXAMINER TRAPS TO AVOID
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
                      {activeChapter.examTraps.map((trap, i) => (
                        <li key={i}>{trap}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Connected Studio Actions */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
                    <Link
                      href={`/tutor?q=${encodeURIComponent(`Teach me ${activeChapter.title} for ${activeBoard.country} ${activeBoard.boardName} (${activeBook.bookTitle}) step by step with exam questions`)}`}
                      className="btn btn-primary"
                      style={{ padding: '6px 11px', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      Ask AI Tutor
                    </Link>
                    <Link
                      href={`/exams?board=${encodeURIComponent(activeBoard.id)}&subject=${encodeURIComponent(activeBook.subject)}`}
                      className="btn btn-ghost"
                      style={{ padding: '6px 11px', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      Past &amp; Predicted Paper
                    </Link>
                    <Link
                      href={`/video-lectures?q=${encodeURIComponent(activeChapter.title.split(',')[0])}`}
                      className="btn btn-ghost"
                      style={{ padding: '6px 11px', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      Watch Lectures
                    </Link>
                    <Link
                      href="/labs"
                      className="btn btn-ghost"
                      style={{ padding: '6px 11px', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      STEM Visual Lab
                    </Link>
                  </div>
                </div>
              </div>

              {/* AI Deep Chapter Breakdown Output */}
              {aiBreakdown && (
                <div style={{ padding: 16, borderRadius: 12, background: 'var(--ly-color-bg-canvas)', border: '1px solid var(--ly-color-border-strong)' }}>
                  <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', marginBottom: 8 }}>
                    DEEP TEXTBOOK CHAPTER SYNTHESIS · {activeBoard.country.toUpperCase()} · {activeBook.bookTitle}
                  </div>
                  <RichAcademicMarkdown content={aiBreakdown} />
                </div>
              )}
            </section>
          )}

          {/* Universal On-Demand Any-Country / Any-Textbook Breakdown Engine */}
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                UNIVERSAL BOOK BREAKDOWN ENGINE · ALL 195 COUNTRIES
              </div>
              <h3 style={{ margin: '4px 0 4px', fontSize: 17, fontWeight: 700 }}>
                Break Down Any Country&apos;s Syllabus, Textbook, or University Chapter
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)' }}>
                Studying a regional state board, local language textbook, or university course not listed above? Enter it below for an instant structured chapter breakdown, formulas, worked derivations, and probable exam questions.
              </p>
            </div>
            <form
              onSubmit={e => {
                e.preventDefault();
                if (!customChapter.trim()) return;
                runDeepBookBreakdown(
                  customCountry.trim() || 'Global',
                  customBoard.trim() || 'National Curriculum',
                  customBook.trim() || 'Core Textbook',
                  customBook.trim() || 'Official Textbook',
                  customChapter.trim(),
                  true
                );
              }}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}
            >
              <input className="input" value={customCountry} onChange={e => setCustomCountry(e.target.value)} placeholder="Country (e.g. India, Brazil, Japan)" />
              <input className="input" value={customBoard} onChange={e => setCustomBoard(e.target.value)} placeholder="Board / Exam (e.g. Telangana IPE, IB)" />
              <input className="input" value={customBook} onChange={e => setCustomBook(e.target.value)} placeholder="Official Textbook (e.g. NCERT Class 11)" />
              <input className="input" value={customChapter} onChange={e => setCustomChapter(e.target.value)} placeholder="Chapter / Topic (e.g. Rotational Motion)" required />
              <button type="submit" className="btn btn-primary" disabled={customLoading} style={{ padding: '9px 14px', fontSize: 12.5 }}>
                {customLoading ? 'Breaking Down...' : 'Break Down Book Chapter'}
              </button>
            </form>
            {customResult && (
              <div style={{ padding: 16, borderRadius: 12, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-strong)' }}>
                <RichAcademicMarkdown content={customResult} />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
