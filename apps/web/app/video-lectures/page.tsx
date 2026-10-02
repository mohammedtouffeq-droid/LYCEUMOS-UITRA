'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '../../lib/shell/AppShell';
import { PageHeader } from '../../lib/shell/PageHeader';
import { ContentContainer } from '../../lib/shell/ContentContainer';
import { StatusBadge } from '../../lib/experience/StatusBadge';
import Icon from '../../components/Icons';
import { VideoPlayerModal, type VideoLectureItem } from '../../lib/video-lectures/VideoPlayerModal';

export default function VideoLecturesPage() {
  const [languages, setLanguages] = useState<{ language: string; count: number }[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('Hindi');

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

  // 1. Fetch available languages and boards
  useEffect(() => {
    fetch('/api/video-lectures/languages')
      .then(r => r.json())
      .then(data => {
        if (data.languages && data.languages.length > 0) {
          setLanguages(data.languages);
        }
      })
      .catch(() => {});

    fetch('/api/video-lectures/boards')
      .then(r => r.json())
      .then(data => {
        if (data.boards && data.boards.length > 0) {
          setBoards(data.boards);
        }
      })
      .catch(() => {});
  }, []);

  // 2. Fetch subjects based on language selection
  useEffect(() => {
    setSelectedSubject('');
    setSelectedChapter('');
    const langParam = selectedLanguage ? `?language=${encodeURIComponent(selectedLanguage)}` : '';
    fetch(`/api/video-lectures/subjects${langParam}`)
      .then(r => r.json())
      .then(data => {
        setSubjects(data.subjects || []);
      })
      .catch(() => {});

    fetch(`/api/video-lectures/channels${langParam}`)
      .then(r => r.json())
      .then(data => {
        setChannels(data.channels || []);
      })
      .catch(() => {});
  }, [selectedLanguage]);

  // 3. Fetch chapters when subject changes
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
      .then(data => {
        setChapters(data.chapters || []);
      })
      .catch(() => {});
  }, [selectedLanguage, selectedSubject]);

  // 4. Fetch lectures based on all filters + search query
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedLanguage) params.append('language', selectedLanguage);
    if (selectedBoard) params.append('board', selectedBoard);
    if (selectedSubject) params.append('subject', selectedSubject);
    if (selectedChapter) params.append('chapter', selectedChapter);
    if (selectedChannel) params.append('channel_id', selectedChannel);
    if (searchQuery.trim()) params.append('q', searchQuery.trim());
    params.append('limit', '48');

    fetch(`/api/video-lectures?${params.toString()}`)
      .then(r => r.json())
      .then(data => {
        setLectures(data.items || []);
        setTotalCount(data.total || 0);
        setCorrectedQuery(data.corrected_query || null);
        setFallbackUsed(data.fallback_used || false);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedLanguage, selectedBoard, selectedSubject, selectedChapter, selectedChannel, searchQuery]);

  const quickFilter = (text: string, boardVal?: string) => {
    setSearchQuery(text);
    if (boardVal !== undefined) setSelectedBoard(boardVal);
  };

  return (
    <AppShell
      title="Video Lectures"
      eyebrow="GLOBAL EDUCATIONAL VIDEO CATALOG"
      statusText="Verified Academic Library"
    >
      <ContentContainer size="full">
        <PageHeader
          eyebrow="Lyceum Multilingual Video Library"
          title="Curated All-India Educational Lectures"
          description="Explore over 7,800 authentic academic lectures across CBSE, ICSE, SSC, State Boards, and competitive exams. Multi-language verified sources with exact chapter and topic taxonomy."
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <StatusBadge intent="success">
                <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981', marginRight: '4px' }} />
                7,800+ Verified Lectures
              </StatusBadge>
              <button
                type="button"
                onClick={() => {
                  const text = encodeURIComponent("Bhai, ye check kar! Lyceum par sari NCERT & State Board video classes aur AI Tutor 100% free hai: " + (typeof window !== 'undefined' ? window.location.origin : '') + "/video-lectures");
                  window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: '#25D366',
                  color: '#ffffff',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <span>📲</span> Share to WhatsApp
              </button>
              <a
                href="/patron"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: 'rgba(234, 179, 8, 0.15)',
                  color: '#facc15',
                  border: '1px solid rgba(234, 179, 8, 0.4)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <span>💛</span> Support Lyceum
              </a>
            </div>
          }
        />

        {/* Quick Topic Chips */}
        <div style={{ margin: '14px 0 6px 0', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginRight: '4px' }}>
            🔥 Popular:
          </span>
          <button
            type="button"
            onClick={() => { setShowHistoryOnly(false); setSelectedLanguage('Arabic'); setSelectedSubject(''); setSearchQuery(''); setSelectedBoard(''); }}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: (!showHistoryOnly && selectedLanguage === 'Arabic') ? '#059669' : '#1e293b',
              border: (!showHistoryOnly && selectedLanguage === 'Arabic') ? '1px solid #34d399' : '1px solid rgba(52, 211, 153, 0.4)',
              color: '#ffffff',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            🇸🇦 اللغة العربية (Arabic Exam & Grammar)
          </button>
          <button
            type="button"
            onClick={() => { setShowHistoryOnly(false); setSelectedLanguage('Telugu'); setSelectedSubject(''); setSearchQuery(''); setSelectedBoard(''); }}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: (!showHistoryOnly && selectedLanguage === 'Telugu') ? '#0d9488' : '#1e293b',
              border: (!showHistoryOnly && selectedLanguage === 'Telugu') ? '1px solid #2dd4bf' : '1px solid rgba(45, 212, 191, 0.4)',
              color: '#ffffff',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            🇮🇳 తెలుగు మాధ్యమం (Telugu Medium STEM)
          </button>
          <button
            type="button"
            onClick={() => { setSelectedLanguage('English'); setSelectedSubject('English Grammar'); setSearchQuery(''); setSelectedBoard(''); }}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: (selectedLanguage === 'English' && selectedSubject === 'English Grammar') ? '#0284c7' : '#1e293b',
              border: (selectedLanguage === 'English' && selectedSubject === 'English Grammar') ? '1px solid #38bdf8' : '1px solid rgba(56, 189, 248, 0.4)',
              color: '#ffffff',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            📖 English Grammar & Literature
          </button>
          <button
            type="button"
            onClick={() => { setSelectedLanguage('English'); setSelectedSubject(''); setSearchQuery(''); setSelectedBoard(''); }}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: (selectedLanguage === 'English' && selectedSubject === '') ? '#2563eb' : '#1e293b',
              border: (selectedLanguage === 'English' && selectedSubject === '') ? '1px solid #60a5fa' : '1px solid rgba(59, 130, 246, 0.4)',
              color: '#ffffff',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            🇬🇧 English Medium STEM (1,520+ Videos)
          </button>
          <button
            type="button"
            onClick={() => setShowHistoryOnly(!showHistoryOnly)}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: showHistoryOnly ? '#8b5cf6' : 'rgba(139, 92, 246, 0.18)',
              border: showHistoryOnly ? '1px solid #c084fc' : '1px solid rgba(139, 92, 246, 0.45)',
              color: '#ffffff',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>🕒 Recently Watched</span>
            <span
              style={{
                background: showHistoryOnly ? '#5b21b6' : 'rgba(255,255,255,0.2)',
                padding: '1px 7px',
                borderRadius: '10px',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}
            >
              {watchHistory.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setShowHistoryOnly(false); setSelectedLanguage('Hindi'); setSearchQuery(''); setSelectedBoard(''); }}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              backgroundColor: !showHistoryOnly && selectedLanguage === 'Hindi' ? '#ea580c' : '#1e293b',
              border: !showHistoryOnly && selectedLanguage === 'Hindi' ? '1px solid #fb923c' : '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontSize: '0.82rem',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            🇮🇳 Hindi Medium (4,460+ Videos)
          </button>
          <button
            type="button"
            onClick={() => quickFilter('trigonometry')}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              color: '#93c5fd',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            📐 Trigonometry
          </button>
          <button
            type="button"
            onClick={() => { setSelectedBoard('CBSE'); setSearchQuery(''); }}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            🏫 CBSE Classes 6–12
          </button>
          <button
            type="button"
            onClick={() => { setSelectedBoard('ICSE'); setSearchQuery(''); }}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            🏛️ ICSE & ISC
          </button>
          <button
            type="button"
            onClick={() => { setSelectedBoard('Maharashtra SSC'); setSearchQuery(''); }}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            🚩 Maharashtra SSC
          </button>
          <button
            type="button"
            onClick={() => { setSelectedLanguage('Urdu'); setSearchQuery(''); }}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            📖 Urdu Medium
          </button>
          <button
            type="button"
            onClick={() => quickFilter('physics')}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            ⚛️ Physics
          </button>
          <button
            type="button"
            onClick={() => quickFilter('jee')}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            🎯 IIT-JEE & NEET
          </button>
          <button
            type="button"
            onClick={() => quickFilter('dsa')}
            style={{
              padding: '5px 12px',
              borderRadius: '20px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            💻 Python & DSA
          </button>
        </div>

        {/* Top Control Bar: Search & Selectors */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
            margin: '14px 0',
            padding: '16px',
            backgroundColor: '#0f172a',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '12px',
          }}
        >
          {/* Search Input with Typo Tolerance */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{ position: 'absolute', left: '12px', color: '#64748b' }}>
              <Icon name="search" size={18} />
            </span>
            <input
              type="text"
              placeholder="Search lectures (e.g. Trigonometry, Physics, ICSE, Urdu)..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px 10px 38px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                backgroundColor: '#1e293b',
                color: '#f8fafc',
                fontSize: '0.9rem',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Board Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
              Board:
            </label>
            <select
              value={selectedBoard}
              onChange={e => setSelectedBoard(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                backgroundColor: '#1e293b',
                color: '#f8fafc',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="">📚 All Educational Boards</option>
              {boards.map(b => (
                <option key={b.board} value={b.board}>
                  {b.board} ({b.count})
                </option>
              ))}
            </select>
          </div>

          {/* Language Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
              Language:
            </label>
            <select
              value={selectedLanguage}
              onChange={e => setSelectedLanguage(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                backgroundColor: '#1e293b',
                color: '#f8fafc',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="">🌍 All Languages (Global)</option>
              {languages.map(l => (
                <option key={l.language} value={l.language}>
                  {l.language} ({l.count})
                </option>
              ))}
            </select>
          </div>

          {/* Channel Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
              Channel:
            </label>
            <select
              value={selectedChannel}
              onChange={e => setSelectedChannel(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                backgroundColor: '#1e293b',
                color: '#f8fafc',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="">All Channels</option>
              {channels.map(c => (
                <option key={c.id} value={c.id}>
                  {c.channel_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Smart Typo Correction & Fallback Notification Banner */}
        {correctedQuery && (
          <div
            style={{
              padding: '10px 16px',
              backgroundColor: 'rgba(59, 130, 246, 0.12)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              borderRadius: '8px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.88rem',
              color: '#93c5fd',
            }}
          >
            <span>
              ✨ Showing verified results for <strong>&quot;{correctedQuery}&quot;</strong> (Auto-corrected from &quot;{searchQuery}&quot;)
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery(correctedQuery)}
              style={{
                background: 'none',
                border: 'none',
                color: '#60a5fa',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.8rem',
                textDecoration: 'underline',
              }}
            >
              Keep this query
            </button>
          </div>
        )}

        {fallbackUsed && (
          <div
            style={{
              padding: '10px 16px',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '8px',
              marginBottom: '14px',
              fontSize: '0.85rem',
              color: '#6ee7b7',
            }}
          >
            🌐 Searched across all educational boards and languages to find the best matching lectures.
          </div>
        )}

        {/* Subject Filter Pills */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', fontWeight: 600 }}>
            Subjects {selectedLanguage ? `in ${selectedLanguage}` : '(All Languages)'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setSelectedSubject('')}
              style={{
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '0.82rem',
                fontWeight: 500,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: !selectedSubject ? '#3b82f6' : '#1e293b',
                color: !selectedSubject ? '#ffffff' : '#cbd5e1',
                transition: 'all 0.15s ease',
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
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 500,
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: active ? '#3b82f6' : '#1e293b',
                    color: active ? '#ffffff' : '#cbd5e1',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {s.subject}
                  <span
                    style={{
                      fontSize: '0.72rem',
                      padding: '2px 5px',
                      borderRadius: '10px',
                      backgroundColor: active ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)',
                    }}
                  >
                    {s.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapter Filter Pills (if subject selected) */}
        {chapters.length > 0 && (
          <div
            style={{
              marginBottom: '20px',
              padding: '12px',
              backgroundColor: 'rgba(30, 41, 59, 0.4)',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.05)',
            }}
          >
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', fontWeight: 600 }}>
              Syllabus Chapters ({selectedSubject})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setSelectedChapter('')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '14px',
                  fontSize: '0.78rem',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: !selectedChapter ? '#0284c7' : '#0f172a',
                  color: !selectedChapter ? '#fff' : '#94a3b8',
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
                      padding: '5px 10px',
                      borderRadius: '14px',
                      fontSize: '0.78rem',
                      border: 'none',
                      cursor: 'pointer',
                      backgroundColor: active ? '#0284c7' : '#0f172a',
                      color: active ? '#fff' : '#94a3b8',
                    }}
                  >
                    {c.chapter} ({c.count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Header Results Summary */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ fontSize: '0.88rem', color: '#94a3b8' }}>
            {showHistoryOnly ? (
              <span>
                🕒 <strong>Recently Watched Lectures</strong> ({watchHistory.length} saved on device)
              </span>
            ) : (
              <span>
                Showing <strong>{lectures.length}</strong> of <strong>{totalCount}</strong> verified lectures
                {selectedBoard && <span> for <strong>{selectedBoard}</strong></span>}
                {selectedSubject && <span> in <strong>{selectedSubject}</strong></span>}
                {selectedChapter && <span> • <strong>{selectedChapter}</strong></span>}
              </span>
            )}
          </div>
          {showHistoryOnly ? (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {watchHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearWatchHistory}
                  style={{
                    fontSize: '0.8rem',
                    color: '#f87171',
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  🗑️ Clear Watch History
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowHistoryOnly(false)}
                style={{
                  fontSize: '0.8rem',
                  color: '#93c5fd',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Back to All Lectures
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
                fontSize: '0.8rem',
                color: '#60a5fa',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Clear All Filters
            </button>
          )}
        </div>

        {/* Lectures Card Grid */}
        {loading && !showHistoryOnly ? (
          <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>
            Loading verified lectures from catalog...
          </div>
        ) : (showHistoryOnly ? watchHistory : lectures).length === 0 ? (
          <div
            style={{
              padding: '60px 20px',
              textAlign: 'center',
              backgroundColor: '#0f172a',
              borderRadius: '16px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px' }}>
              {showHistoryOnly ? 'No recently watched videos yet' : 'No video lectures found'}
            </div>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 16px auto' }}>
              {showHistoryOnly
                ? 'Videos you click and watch will automatically be saved here so you can rewatch them anytime!'
                : 'Try searching with another keyword or resetting the board/subject filters.'}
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
                setSelectedLanguage('Hindi');
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                backgroundColor: '#3b82f6',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              {showHistoryOnly ? 'Browse All Lectures' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '18px',
              marginBottom: '40px',
            }}
          >
            {(showHistoryOnly ? watchHistory : lectures).map(lec => (
              <article
                key={lec.id}
                style={{
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s ease, border-color 0.2s ease',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
              >
                {/* Thumbnail Container */}
                <div
                  style={{
                    position: 'relative',
                    paddingBottom: '56.25%',
                    backgroundColor: '#000',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleSelectLecture(lec)}
                >
                  <img
                    src={lec.thumbnail_url || `https://i.ytimg.com/vi/${lec.youtube_video_id}/hqdefault.jpg`}
                    alt={lec.original_title}
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://i.ytimg.com/vi/kKKM8Y-u7ds/hqdefault.jpg';
                    }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                  {/* Play Overlay Badge */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(0,0,0,0.25)',
                    }}
                  >
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(59, 130, 246, 0.9)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                      }}
                    >
                      ▶
                    </div>
                  </div>

                  {/* Board / Grade Badge */}
                  {lec.board && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        backgroundColor: 'rgba(15, 23, 42, 0.85)',
                        color: '#38bdf8',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: '4px',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                      }}
                    >
                      {lec.board} {lec.grade ? `• Class ${lec.grade}` : ''}
                    </span>
                  )}

                  {/* Duration Badge */}
                  {lec.duration_formatted && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '8px',
                        right: '8px',
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        color: '#f8fafc',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      {lec.duration_formatted}
                    </span>
                  )}
                </div>

                {/* Content Details */}
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {/* Channel Attribution & Language */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.78rem', color: '#38bdf8', fontWeight: 600 }}>
                      {lec.channel_name || 'Verified Creator'}
                    </span>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        color: '#cbd5e1',
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      {lec.language}
                    </span>
                  </div>

                  {/* Exact YouTube Title */}
                  <h3
                    style={{
                      fontSize: '0.94rem',
                      fontWeight: 600,
                      color: '#f8fafc',
                      lineHeight: 1.4,
                      margin: '0 0 10px 0',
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

                  {/* Academic Taxonomy Line */}
                  <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '10px' }}>
                      <strong style={{ color: '#e2e8f0' }}>{lec.subject}</strong> • {lec.chapter}
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      onClick={() => handleSelectLecture(lec)}
                      style={{
                        width: '100%',
                        padding: '9px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      ▶ Watch Lecture
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Modal Player */}
        {activeLecture && (
          <VideoPlayerModal
            lecture={activeLecture}
            onClose={() => setActiveLecture(null)}
            onSelectLecture={lec => setActiveLecture(lec)}
          />
        )}
      </ContentContainer>
    </AppShell>
  );
}
