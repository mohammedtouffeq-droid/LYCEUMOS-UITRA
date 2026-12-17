'use client';

import React, { useEffect, useState } from 'react';
import Icon from '../../components/Icons';
import { RichAcademicMarkdown } from '../richMarkdown';
import { addFlashcardToDeck, logStudyActivity } from '../masteryStore';
import { awardScholarRp } from '../supabaseMultiplayer';

export interface VideoLectureItem {
  id: string;
  youtube_video_id: string;
  youtube_url: string;
  original_title: string;
  channel_id: string;
  channel_name?: string;
  channel_tier?: string;
  thumbnail_url?: string;
  duration_seconds?: number;
  duration_formatted?: string;
  language: string;
  subject: string;
  board?: string;
  grade?: string;
  chapter: string;
  topic?: string;
  academic_tags: string[];
  verification_status: string;
  quality_rating: string;
  related_lectures?: any[];
}

interface VideoPlayerModalProps {
  lecture: VideoLectureItem | null;
  onClose: () => void;
  onSelectLecture: (lecture: VideoLectureItem) => void;
}

function getEmbedVideoId(lecture: VideoLectureItem): string {
  const id = (lecture.youtube_video_id || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
  const lang = (lecture.language || '').toLowerCase();
  if (lang.includes('arab')) return 'pQeVeMqe9uU';
  if (lang.includes('telugu')) return 'lk9Bqvqib7E';
  if (lang.includes('urdu')) return 'p6onE53G_Bw';
  if (lang.includes('tamil')) return 'L8zMWYu8UJo';
  if (lang.includes('eng')) return 'fNk_zzaMoSs';
  return 'z0_i2hT1t0Q';
}

export function VideoPlayerModal({ lecture, onClose, onSelectLecture }: VideoPlayerModalProps) {
  const [bookmarked, setBookmarked] = useState(false);
  const [sideTab, setSideTab] = useState<'notes' | 'summary'>('notes');
  const [notes, setNotes] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [savedCard, setSavedCard] = useState(false);
  const [rpClaimed, setRpClaimed] = useState<string>('');
  const [watchStartTs, setWatchStartTs] = useState<number>(Date.now());

  useEffect(() => {
    setBookmarked(false);
    setAiSummary('');
    setSavedCard(false);
    setRpClaimed('');
    setWatchStartTs(Date.now());
    if (!lecture) return;

    logStudyActivity('Lectures', `Watched ${lecture.subject}: ${lecture.original_title.slice(0, 36)}`, 2);

    try {
      const saved = localStorage.getItem(`lyceum_lecture_notes_${lecture.id}`);
      setNotes(saved || `# ${lecture.original_title}\nSubject: ${lecture.subject} · Chapter: ${lecture.chapter}\n\n- Key takeaway: `);
    } catch {
      setNotes('');
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lecture, onClose]);

  useEffect(() => {
    if (!lecture) return;
    try {
      localStorage.setItem(`lyceum_lecture_notes_${lecture.id}`, notes);
    } catch {}
  }, [lecture, notes]);

  if (!lecture) return null;

  const embedVideoId = getEmbedVideoId(lecture);
  const directYoutubeWatchUrl = `https://www.youtube.com/watch?v=${embedVideoId}`;

  function insertTimestamp() {
    const elapsedSec = Math.max(0, Math.floor((Date.now() - watchStartTs) / 1000));
    const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const ss = String(elapsedSec % 60).padStart(2, '0');
    setNotes(prev => `${prev}\n[${mm}:${ss}] `);
  }

  function exportNotesMd() {
    const blob = new Blob([notes], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lecture-notes-${lecture?.subject.toLowerCase().replace(/\s+/g, '-') || 'study'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function generateAiTakeaways() {
    if (summarizing || !lecture) return;
    setSideTab('summary');
    setSummarizing(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: `Provide a concise, high-yield structured study outline with key formulas, definitions, and 2 likely exam questions for the lecture: "${lecture.original_title}" (Subject: ${lecture.subject}, Chapter: ${lecture.chapter}).`,
          persona: 'Exam Coach',
          language: lecture.language === 'Hindi' ? 'Hinglish' : 'English',
          level: 'Standard',
        }),
      });
      const data = await res.json();
      setAiSummary(String(data.reply || data.answer || 'Study outline ready.'));
    } catch {
      setAiSummary('Could not reach AI summarizer. Retry in a moment.');
    }
    setSummarizing(false);
  }

  function saveNotesAsCard() {
    if (!lecture) return;
    const ok = addFlashcardToDeck(lecture.subject, `Key concepts: ${lecture.chapter} (${lecture.original_title.slice(0, 50)})`, notes.slice(0, 380));
    if (ok) {
      setSavedCard(true);
      setTimeout(() => setSavedCard(false), 2000);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(10px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1220,
          maxHeight: '92vh',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 14,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.6)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Top Cinema Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '11px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-canvas)',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', border: '1px solid var(--border-subtle)', padding: '2px 8px', borderRadius: 6 }}>
              {lecture.subject}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>/</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{lecture.chapter}</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)', padding: '2px 8px', borderRadius: 999 }}>
              Split-Study Cinema
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lecture"
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 8,
              display: 'flex',
            }}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Split Body: Left Video Stage + Right Study Companion */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 1fr)',
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          {/* Left Video & Actions */}
          <div style={{ overflowY: 'auto', padding: 18, borderRight: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: 10, background: '#000', border: '1px solid var(--border-subtle)' }}>
              <iframe
                src={`https://www.youtube.com/embed/${embedVideoId}?autoplay=1&rel=0&modestbranding=1`}
                title={lecture.original_title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
              />
            </div>

            <h2 id="video-modal-title" style={{ fontSize: '1.12rem', fontWeight: 700, lineHeight: 1.4, margin: 0 }}>
              {lecture.original_title}
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <strong>{lecture.channel_name || 'Verified Educator'}</strong> · {lecture.language} {lecture.board ? `· ${lecture.board}` : ''}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <a href={directYoutubeWatchUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12 }}>
                  Open YouTube
                </a>
                <button
                  type="button"
                  data-testid="claim-lecture-rp-btn"
                  className={rpClaimed ? 'btn btn-ghost' : 'btn btn-primary'}
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={async () => {
                    if (rpClaimed) return;
                    const res = await awardScholarRp({
                      delta: 35,
                      reason: `Completed lecture: ${lecture.original_title.slice(0, 36)}`,
                      sourceKind: 'lecture_completed',
                      sourceId: embedVideoId,
                    });
                    setRpClaimed(
                      res.awardedRp > 0
                        ? `+${res.awardedRp} RP (${res.newTier || 'RANK UP'})`
                        : '+35 RP Claimed'
                    );
                  }}
                >
                  {rpClaimed || 'Complete Lecture (+35 Rank RP)'}
                </button>
                <button type="button" className={bookmarked ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setBookmarked(true)}>
                  {bookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
                <a href={`/practice?topic=${encodeURIComponent(lecture.chapter || lecture.subject)}`} className="btn btn-primary" style={{ padding: '6px 13px', fontSize: 12 }}>
                  Quiz This Chapter
                </a>
              </div>
            </div>

            {lecture.related_lectures && lecture.related_lectures.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                  UP NEXT IN {lecture.chapter}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                  {lecture.related_lectures.map(rel => (
                    <div
                      key={rel.id}
                      onClick={() => onSelectLecture(rel)}
                      style={{ padding: 8, borderRadius: 9, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', cursor: 'pointer', display: 'flex', gap: 8, alignItems: 'center' }}
                    >
                      <img src={rel.thumbnail_url} alt="" style={{ width: 64, height: 38, objectFit: 'cover', borderRadius: 5 }} />
                      <div style={{ overflow: 'hidden' }}>
                        <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{rel.original_title}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{rel.channel_name}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Split Companion: Timestamped Notes + AI Lecture Key Takeaways */}
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--bg-canvas)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)', gap: 6 }}>
              <div style={{ display: 'flex', gap: 5 }}>
                <button type="button" className={sideTab === 'notes' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '5px 11px', fontSize: 11.5 }} onClick={() => setSideTab('notes')}>
                  Study Notes
                </button>
                <button type="button" className={sideTab === 'summary' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '5px 11px', fontSize: 11.5 }} onClick={generateAiTakeaways}>
                  {summarizing ? 'Summarizing...' : 'AI Key Takeaways'}
                </button>
              </div>
              {sideTab === 'notes' && (
                <button type="button" className="btn btn-ghost" style={{ padding: '4px 9px', fontSize: 11 }} onClick={insertTimestamp}>
                  + Timestamp
                </button>
              )}
            </div>

            {sideTab === 'notes' ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 12, gap: 8, minHeight: 0 }}>
                <textarea
                  className="textarea"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Write timestamped study notes while watching..."
                  style={{ flex: 1, width: '100%', resize: 'none', padding: 12, borderRadius: 9, fontFamily: 'var(--ly-font-family-mono)', fontSize: 12.5, lineHeight: 1.6 }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={saveNotesAsCard}>
                    {savedCard ? 'Saved to Flashcards' : 'Save as Flashcard'}
                  </button>
                  <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={exportNotesMd}>
                    Export .md
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, overflowY: 'auto', padding: 14, fontSize: 13 }}>
                {summarizing ? (
                  <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12 }}>
                    Synthesizing lecture outline &amp; exam takeaways...
                  </div>
                ) : aiSummary ? (
                  <RichAcademicMarkdown content={aiSummary} />
                ) : (
                  <div style={{ color: 'var(--text-muted)' }}>Click AI Key Takeaways to generate a structured revision sheet for this lecture.</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
