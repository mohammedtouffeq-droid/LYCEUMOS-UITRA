'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from '../../components/Icons';
import { VideoPlayerModal, type VideoLectureItem } from '../../lib/video-lectures/VideoPlayerModal';
import { downloadTextFile } from '../../lib/workspaceBackup';
import LearningContextBar from '../../components/LearningContextBar';

const QUICK_CHIPS = [
  { label: 'English STEM', action: 'lang', value: 'English', subject: '' },
  { label: 'Hindi Medium', action: 'lang', value: 'Hindi', subject: '' },
  { label: 'Arabic Grammar & Exam', action: 'lang', value: 'Arabic', subject: '' },
  { label: 'Telugu STEM', action: 'lang', value: 'Telugu', subject: '' },
  { label: 'Urdu Medium', action: 'lang', value: 'Urdu', subject: '' },
  { label: 'CBSE', action: 'board', value: 'CBSE', subject: '' },
  { label: 'ICSE & ISC', action: 'board', value: 'ICSE', subject: '' },
  { label: 'Physics', action: 'query', value: 'physics', subject: '' },
  { label: 'Trigonometry', action: 'query', value: 'trigonometry', subject: '' },
  { label: 'Python & DSA', action: 'query', value: 'dsa', subject: '' },
  { label: 'JEE & NEET', action: 'query', value: 'jee', subject: '' },
];

export default function VideoLecturesPage() {
  const [languages, setLanguages] = useState<{ language: string; count: number }[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('English');

  const [boards, setBoards] = useState<{ board: string; count: number }[]>([]);
  const [selectedBoard, setSelectedBoard] = useState<string>('');

  const [subjects, setSubjects] = useState<{ subject: string; count: number }[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  const [chapters, setChapters] = useState<{ chapter: string; count: number }[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<string>('');

  const [channels, setChannels] = useState<any[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<string>('');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [correctedQuery, setCorrectedQuery] = useState<string | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState<boolean>(false);

  const [lectures, setLectures] = useState<VideoLectureItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  const [activeLecture, setActiveLecture] = useState<VideoLectureItem | null>(null);
  const [watchHistory, setWatchHistory] = useState<VideoLectureItem[]>([]);
  const [showHistoryOnly, setShowHistoryOnly] = useState<boolean>(false);

  // EduTube Global Educational YouTube Engine & EduGuard Firewall
  const [eduYoutubeQuery, setEduYoutubeQuery] = useState<string>('');
  const [eduYoutubeUrl, setEduYoutubeUrl] = useState<string>('');
  const [eduResults, setEduResults] = useState<VideoLectureItem[]>([]);
  const [eduBusy, setEduBusy] = useState<boolean>(false);
  const [eduFirewallNotice, setEduFirewallNotice] = useState<string>('');

  async function handleEduTubeLiveSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!eduYoutubeQuery.trim()) return;
    setEduBusy(true);
    setEduFirewallNotice('');
    try {
      const res = await fetch(
        `/api/edutube?q=${encodeURIComponent(eduYoutubeQuery.trim())}&language=${encodeURIComponent(selectedLanguage || 'English')}`
      );
      const data = await res.json();
      if (data.blocked) {
        setEduResults([]);
        setEduFirewallNotice(data.reason || 'Blocked by EduGuard.');
      } else {
        setEduResults(data.items || []);
        if (!data.items || data.items.length === 0) {
          setEduFirewallNotice('No matching lecture in this collection. Try a broader subject.');
          setSearchQuery(eduYoutubeQuery.trim());
        } else {
          setEduFirewallNotice(`Found ${data.items.length} educational YouTube lectures.`);
        }
      }
    } catch {
      setSearchQuery(eduYoutubeQuery.trim());
    } finally {
      setEduBusy(false);
    }
  }

  async function handleValidateAndOpenYoutubeUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!eduYoutubeUrl.trim()) return;
    setEduBusy(true);
    setEduFirewallNotice('');
    try {
      const res = await fetch('/api/edutube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ youtubeUrl: eduYoutubeUrl.trim() }),
      });
      const data = await res.json();
      if (data.blocked || !data.lecture) {
        setEduFirewallNotice(
          data.reason || 'EduGuard Rejected: Only verified educational & academic lectures are permitted.'
        );
      } else {
        setEduFirewallNotice(`EduGuard Approved: "${data.lecture.original_title}" — opening in Split-Study Cinema.`);
        setEduYoutubeUrl('');
        handleSelectLecture(data.lecture);
      }
    } catch {
      setEduFirewallNotice('Could not validate YouTube URL.');
    } finally {
      setEduBusy(false);
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lyceum_video_watch_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setWatchHistory(parsed);
      }
    } catch {}

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlLang = urlParams.get('language') || urlParams.get('lang');
      if (urlLang) setSelectedLanguage(urlLang);
      const urlSubj = urlParams.get('subject');
      if (urlSubj) setSelectedSubject(urlSubj);
      const urlQ = urlParams.get('q');
      if (urlQ) setSearchQuery(urlQ);
    }
  }, []);

  function handleSelectLecture(lecture: VideoLectureItem) {
    setActiveLecture(lecture);
    try {
      const existing = localStorage.getItem('lyceum_video_watch_history');
      let hist: VideoLectureItem[] = existing ? JSON.parse(existing) : [];
      hist = [lecture, ...hist.filter(h => h.id !== lecture.id)].slice(0, 40);
      localStorage.setItem('lyceum_video_watch_history', JSON.stringify(hist));
      setWatchHistory(hist);
    } catch {}
  }

  function clearWatchHistory() {
    try {
      localStorage.removeItem('lyceum_video_watch_history');
      setWatchHistory([]);
      setShowHistoryOnly(false);
    } catch {}
  }

  useEffect(() => {
    fetch('/api/video-lectures/languages')
      .then(r => r.json())
      .then(data => {
        if (data.languages && data.languages.length > 0) setLanguages(data.languages);
      })
      .catch(() => {});

    fetch('/api/video-lectures/boards')
      .then(r => r.json())
      .then(data => {
        if (data.boards && data.boards.length > 0) setBoards(data.boards);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSelectedSubject('');
    setSelectedChapter('');
    setSelectedChannel('');
    const langParam = selectedLanguage ? `?language=${encodeURIComponent(selectedLanguage)}` : '';
    fetch(`/api/video-lectures/subjects${langParam}`)
      .then(r => r.json())
      .then(data => setSubjects(data.subjects || []))
      .catch(() => {});

    fetch(`/api/video-lectures/channels${langParam}`)
      .then(r => r.json())
      .then(data => setChannels(data.channels || []))
      .catch(() => {});
  }, [selectedLanguage]);

  useEffect(() => {
    if (!selectedSubject) {
      setChapters([]);
      setSelectedChapter('');
      return;
    }
    const params = new URLSearchParams();
    if (selectedLanguage) params.append('language', selectedLanguage);
    params.append('subject', selectedSubject);

    fetch(`/api/video-lectures/chapters?${params.toString()}`)
      .then(r => r.json())
      .then(data => setChapters(data.chapters || []))
      .catch(() => {});
  }, [selectedLanguage, selectedSubject]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedLanguage) params.append('language', selectedLanguage);
    if (selectedBoard) params.append('board', selectedBoard);
    if (selectedSubject) params.append('subject', selectedSubject);
    if (selectedChapter) params.append('chapter', selectedChapter);
    if (selectedChannel) params.append('channel_id', selectedChannel);
    if (searchQuery.trim()) params.append('q', searchQuery.trim());
    params.append('limit', '100');
    const controller = new AbortController();

    fetch(`/api/video-lectures?${params.toString()}`, { signal: controller.signal })
      .then(r => r.json())
      .then(data => {
        setLectures(data.items || []);
        setTotalCount(data.total || 0);
        setCorrectedQuery(data.corrected_query || null);
        setFallbackUsed(data.fallback_used || false);
        setLoading(false);
      })
      .catch(() => { if (!controller.signal.aborted) { setLectures([]); setTotalCount(0); setLoading(false); } });
    return () => controller.abort();
  }, [selectedLanguage, selectedBoard, selectedSubject, selectedChapter, selectedChannel, searchQuery]);

  const displayedLectures = showHistoryOnly ? watchHistory : lectures;

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 12px',
    borderRadius: 8,
    border: '1px solid var(--border-subtle)',
    background: 'var(--bg-canvas)',
    color: 'var(--text-primary)',
    fontSize: '0.84rem',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <LearningContextBar
        currentModule="video-lectures"
        onContextReady={ctx => {
          if (ctx.subject) setSelectedSubject(ctx.subject);
          if (ctx.language) setSelectedLanguage(ctx.language);
          if (ctx.chapter) setSearchQuery(ctx.chapter);
        }}
      />
      <section
        className="card"
        style={{
          padding: '20px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ maxWidth: 660 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            MULTILINGUAL VIDEO CATALOG
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 700, margin: '6px 0 6px', letterSpacing: '-0.025em' }}>
            Curated Academic Lectures
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
            Browse lectures by subject, language or channel. Check each video against your current syllabus.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-canvas)',
              color: 'var(--text-secondary)',
            }}
          >
            {totalCount > 0 ? `${totalCount.toLocaleString()} Indexed` : 'Lecture catalog'}
          </span>
          <button
            type="button"
            onClick={() => setShowHistoryOnly(v => !v)}
            style={{
              padding: '7px 14px',
              borderRadius: 999,
              border: showHistoryOnly ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
              background: showHistoryOnly ? 'var(--accent)' : 'var(--bg-canvas)',
              color: showHistoryOnly ? 'var(--accent-fg)' : 'var(--text-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>Recently Watched</span>
            <span style={{ opacity: 0.75, fontSize: '0.74rem' }}>({watchHistory.length})</span>
          </button>
          <Link
            href="/academy"
            style={{
              padding: '7px 14px',
              borderRadius: 999,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Open Faculty Courses
          </Link>
          {watchHistory.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const md = [
                  '# Lyceum Watched Video Lectures Log',
                  ...watchHistory.map(
                    (h, idx) => `${idx + 1}. **${h.original_title}** (${h.subject} · ${h.language}) — https://youtu.be/${h.youtube_video_id}`
                  ),
                ].join('\n');
                downloadTextFile('lyceum-watched-lectures.md', md, 'text/markdown;charset=utf-8');
              }}
              style={{
                padding: '7px 12px',
                borderRadius: 999,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Export Log (.md)
            </button>
          )}
        </div>
      </section>

      {/* EDUTUBE: FULL STRICTLY-EDUCATIONAL YOUTUBE ENGINE + EDUGUARD FIREWALL */}
      <section className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              EDUTUBE · STUDY CATALOG
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Search the study catalog or paste a YouTube link already in the catalog.
            </div>
          </div>
          <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 10.5 }}>
            EDUCATION
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
          <form onSubmit={handleEduTubeLiveSearch} style={{ display: 'flex', gap: 6 }}>
            <input
              data-testid="edutube-search-input"
              style={{ ...inputStyle, flex: 1 }}
              value={eduYoutubeQuery}
              onChange={e => setEduYoutubeQuery(e.target.value)}
              placeholder="Find a topic or educator"
            />
            <button
              type="submit"
              data-testid="edutube-search-btn"
              className="btn btn-primary"
              disabled={eduBusy}
              style={{ padding: '8px 14px', fontSize: 12, whiteSpace: 'nowrap' }}
            >
              {eduBusy ? 'Scanning...' : 'Search catalog'}
            </button>
          </form>

          <form onSubmit={handleValidateAndOpenYoutubeUrl} style={{ display: 'flex', gap: 6 }}>
            <input
              data-testid="edutube-url-input"
              style={{ ...inputStyle, flex: 1 }}
              value={eduYoutubeUrl}
              onChange={e => setEduYoutubeUrl(e.target.value)}
              placeholder="Paste a catalog YouTube link"
            />
            <button
              type="submit"
              data-testid="edutube-url-btn"
              className="btn btn-ghost"
              disabled={eduBusy}
              style={{ padding: '8px 14px', fontSize: 12, whiteSpace: 'nowrap' }}
            >
              Verify &amp; Watch
            </button>
          </form>
        </div>

        {eduFirewallNotice && (
          <div
            data-testid="eduguard-firewall-notice"
            style={{
              padding: '9px 12px',
              borderRadius: 9,
              fontSize: 12.5,
              border: '1px solid var(--ly-color-border-strong)',
              background: 'var(--bg-canvas)',
            }}
          >
            {eduFirewallNotice}
          </div>
        )}

        {eduResults.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10, paddingTop: 4 }}>
            {eduResults.map(item => (
              <div
                key={item.id}
                className="card"
                style={{ padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}
              >
                <div>
                  <img
                    src={item.thumbnail_url || `https://i.ytimg.com/vi/${item.youtube_video_id}/hqdefault.jpg`}
                    alt={item.original_title}
                    style={{ width: '100%', height: 132, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--text-muted)', marginBottom: 4 }}>
                    <span>EDUGUARD VERIFIED</span>
                    <span>{item.duration_formatted || 'LECTURE'}</span>
                  </div>
                  <strong style={{ fontSize: 13, lineHeight: 1.35, display: 'block' }}>{item.original_title}</strong>
                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{item.channel_name}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '7px 12px', fontSize: 12, width: '100%' }}
                  onClick={() => handleSelectLecture(item)}
                >
                  Watch Lecture
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Continue Watching Shelf */}
      {!showHistoryOnly && watchHistory.length > 0 && (
        <section style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Continue Watching ({watchHistory.length})
            </span>
            <button type="button" onClick={() => setShowHistoryOnly(true)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.76rem', cursor: 'pointer', textDecoration: 'underline' }}>
              View All
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
            {watchHistory.slice(0, 4).map(item => (
              <div
                key={`cw_${item.id}`}
                onClick={() => handleSelectLecture(item)}
                style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 8, borderRadius: 9, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}
              >
                <img
                  src={item.thumbnail_url || `https://i.ytimg.com/vi/${item.youtube_video_id}/hqdefault.jpg`}
                  alt=""
                  style={{ width: 72, height: 42, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.original_title}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {item.subject} · {item.language}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Topic & Language Chips */}
        <div style={{ margin: '12px 0 14px', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginRight: 4 }}>
            Quick Filters
          </span>
          {QUICK_CHIPS.map(chip => {
            const isActive =
              !showHistoryOnly &&
              ((chip.action === 'lang' && selectedLanguage === chip.value && !selectedBoard && !searchQuery) ||
                (chip.action === 'board' && selectedBoard === chip.value) ||
                (chip.action === 'query' && searchQuery.toLowerCase() === chip.value));
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setShowHistoryOnly(false);
                  if (chip.action === 'lang') {
                    setSelectedLanguage(chip.value);
                    setSelectedBoard('');
                    setSelectedSubject(chip.subject);
                    setSearchQuery('');
                  } else if (chip.action === 'board') {
                    setSelectedBoard(chip.value);
                    setSearchQuery('');
                  } else {
                    setSearchQuery(chip.value);
                  }
                }}
                style={{
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: isActive ? 'var(--accent)' : 'var(--bg-surface)',
                  border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                  color: isActive ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  fontSize: '0.78rem',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.14s ease',
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Control Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 10,
            marginBottom: 14,
            padding: 14,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{ position: 'absolute', left: 11, color: 'var(--text-muted)', display: 'flex' }}>
              <Icon name="search" size={16} />
            </span>
            <input
              type="text"
              placeholder="Search lectures, chapters, or boards..."
              value={searchQuery}
              onChange={e => {
                setShowHistoryOnly(false);
                setSearchQuery(e.target.value);
              }}
              style={{ ...inputStyle, paddingLeft: 34, paddingRight: searchQuery ? 28 : 12 }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: 8,
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                }}
              >
                Clear
              </button>
            )}
          </div>

          <select
            aria-label="Board filter"
            value={selectedBoard}
            onChange={e => {
              setShowHistoryOnly(false);
              setSelectedBoard(e.target.value);
            }}
            style={inputStyle}
          >
            <option value="">All Boards</option>
            {boards.map(b => (
              <option key={b.board} value={b.board}>
                {b.board}
              </option>
            ))}
          </select>

          <select
            aria-label="Language filter"
            value={selectedLanguage}
            onChange={e => {
              setShowHistoryOnly(false);
              setSelectedLanguage(e.target.value);
            }}
            style={inputStyle}
          >
            <option value="">All Languages</option>
            {languages.map(l => (
              <option key={l.language} value={l.language}>
                {l.language}
              </option>
            ))}
          </select>

          <select
            aria-label="Channel filter"
            value={selectedChannel}
            onChange={e => {
              setShowHistoryOnly(false);
              setSelectedChannel(e.target.value);
            }}
            style={inputStyle}
          >
            <option value="">All Channels</option>
            {channels.map(c => (
              <option key={c.id || c.channel_id} value={c.id || c.channel_id}>
                {c.channel_name}
              </option>
            ))}
          </select>
        </div>

        {correctedQuery && (
          <div
            style={{
              padding: '9px 14px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: 8,
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              Showing verified results for <strong style={{ color: 'var(--text-primary)' }}>&quot;{correctedQuery}&quot;</strong>
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery(correctedQuery)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.8rem',
                textDecoration: 'underline',
              }}
            >
              Use query
            </button>
          </div>
        )}

        {fallbackUsed && (
          <div
            style={{
              padding: '9px 14px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              marginBottom: 12,
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
            }}
          >
            Expanded search across all boards and languages for the closest matching lectures.
          </div>
        )}

        {/* Subject Pills */}
        {!showHistoryOnly && subjects.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 7, fontWeight: 600 }}>
              Subjects {selectedLanguage ? `· ${selectedLanguage}` : '· All Languages'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                type="button"
                onClick={() => setSelectedSubject('')}
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  fontSize: '0.78rem',
                  fontWeight: !selectedSubject ? 600 : 500,
                  border: !selectedSubject ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  background: !selectedSubject ? 'var(--accent)' : 'var(--bg-surface)',
                  color: !selectedSubject ? 'var(--accent-fg)' : 'var(--text-secondary)',
                }}
              >
                All Subjects
              </button>
              {subjects.map(s => {
                const active = selectedSubject === s.subject;
                return (
                  <button
                    key={s.subject}
                    type="button"
                    onClick={() => setSelectedSubject(s.subject)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      fontSize: '0.78rem',
                      fontWeight: active ? 600 : 500,
                      border: active ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      background: active ? 'var(--accent)' : 'var(--bg-surface)',
                      color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <span>{s.subject}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chapter Pills */}
        {!showHistoryOnly && chapters.length > 0 && (
          <div
            style={{
              marginBottom: 16,
              padding: 12,
              background: 'var(--bg-surface)',
              borderRadius: 10,
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 7, fontWeight: 600 }}>
              Chapters · {selectedSubject}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                type="button"
                onClick={() => setSelectedChapter('')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: '0.76rem',
                  border: !selectedChapter ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  background: !selectedChapter ? 'var(--accent)' : 'var(--bg-canvas)',
                  color: !selectedChapter ? 'var(--accent-fg)' : 'var(--text-secondary)',
                }}
              >
                All Chapters
              </button>
              {chapters.map(c => {
                const active = selectedChapter === c.chapter;
                return (
                  <button
                    key={c.chapter}
                    type="button"
                    onClick={() => setSelectedChapter(c.chapter)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: '0.76rem',
                      border: active ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      background: active ? 'var(--accent)' : 'var(--bg-canvas)',
                      color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    }}
                  >
                    {c.chapter}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Results Meta */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            {showHistoryOnly ? (
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>Recently Watched</strong> · {watchHistory.length} saved locally
              </span>
            ) : (
              <span>
                Showing <strong style={{ color: 'var(--text-primary)' }}>{lectures.length}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{totalCount}</strong> lectures
                {selectedBoard && <> · {selectedBoard}</>}
                {selectedSubject && <> · {selectedSubject}</>}
                {selectedChapter && <> · {selectedChapter}</>}
              </span>
            )}
          </div>
          {showHistoryOnly ? (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {watchHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearWatchHistory}
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    padding: '4px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  Clear History
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowHistoryOnly(false)}
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-primary)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  textDecoration: 'underline',
                }}
              >
                Back to Catalog
              </button>
            </div>
          ) : (selectedBoard || selectedSubject || selectedChapter || selectedChannel || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedBoard('');
                setSelectedSubject('');
                setSelectedChapter('');
                setSelectedChannel('');
                setSelectedLanguage('');
              }}
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-primary)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                textDecoration: 'underline',
              }}
            >
              Reset All Filters
            </button>
          )}
        </div>

        {/* Lecture Cards Grid */}
        {loading && !showHistoryOnly ? (
          <div style={{ padding: 56, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Loading lectures...
          </div>
        ) : displayedLectures.length === 0 ? (
          <div
            style={{
              padding: '52px 20px',
              textAlign: 'center',
              background: 'var(--bg-surface)',
              borderRadius: 14,
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              {showHistoryOnly ? 'No recently watched lectures yet' : 'No matching lectures found'}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', maxWidth: 420, margin: '0 auto 16px' }}>
              {showHistoryOnly
                ? 'Lectures you open are saved on this device for quick revision.'
                : 'Try another keyword or reset your board and language filters.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setShowHistoryOnly(false);
                setSearchQuery('');
                setSelectedBoard('');
                setSelectedSubject('');
                setSelectedChapter('');
                setSelectedChannel('');
                setSelectedLanguage('English');
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                background: 'var(--accent)',
                color: 'var(--accent-fg)',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.82rem',
              }}
            >
              {showHistoryOnly ? 'Browse All Lectures' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 16,
              marginBottom: 40,
            }}
          >
            {displayedLectures.map(lec => (
              <article
                key={lec.id}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'border-color 0.16s ease, transform 0.16s ease',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    paddingBottom: '56.25%',
                    background: '#000',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleSelectLecture(lec)}
                >
                  <img
                    src={lec.thumbnail_url || `https://i.ytimg.com/vi/${lec.youtube_video_id}/hqdefault.jpg`}
                    alt={lec.original_title}
                    loading="lazy"
                    onError={e => {
                      (e.target as HTMLImageElement).src = 'https://i.ytimg.com/vi/kKKM8Y-u7ds/hqdefault.jpg';
                    }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(0,0,0,0.22)',
                    }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: 'rgba(9, 9, 11, 0.85)',
                        border: '1px solid rgba(255,255,255,0.28)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="7,4 20,12 7,20" />
                      </svg>
                    </div>
                  </div>

                  {lec.board && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        background: 'rgba(9, 9, 11, 0.82)',
                        color: '#f4f4f5',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: 4,
                        border: '1px solid rgba(255,255,255,0.16)',
                      }}
                    >
                      {lec.board} {lec.grade ? `· Class ${lec.grade}` : ''}
                    </span>
                  )}

                  {lec.duration_formatted && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        background: 'rgba(9, 9, 11, 0.84)',
                        color: '#f4f4f5',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}
                    >
                      {lec.duration_formatted}
                    </span>
                  )}
                </div>

                <div style={{ padding: 14, display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {lec.channel_name || 'Creator'}
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border-subtle)',
                        padding: '1px 6px',
                        borderRadius: 4,
                      }}
                    >
                      {lec.language}
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '0.92rem',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      lineHeight: 1.4,
                      margin: '0 0 10px',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                    onClick={() => handleSelectLecture(lec)}
                    title={lec.original_title}
                  >
                    {lec.original_title}
                  </h3>

                  <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                      <strong style={{ color: 'var(--text-secondary)' }}>{lec.subject}</strong> · {lec.chapter}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectLecture(lec)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: 'var(--accent)',
                        color: 'var(--accent-fg)',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Watch Lecture
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {activeLecture && (
          <VideoPlayerModal
            lecture={activeLecture}
            onClose={() => setActiveLecture(null)}
            onSelectLecture={lec => setActiveLecture(lec)}
          />
        )}
    </div>
  );
}
