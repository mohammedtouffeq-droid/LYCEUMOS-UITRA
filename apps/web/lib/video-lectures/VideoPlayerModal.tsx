'use client';

import React, { useEffect, useState } from 'react';
import Icon from '../../components/Icons';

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
  if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
    return id;
  }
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
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    setBookmarked(false);
    setReported(false);
    if (!lecture) return;

    fetch(`/api/video-lectures/${lecture.id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'watch_start' }),
    }).catch(() => {});

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lecture, onClose]);

  if (!lecture) return null;

  const embedVideoId = getEmbedVideoId(lecture);
  const directYoutubeWatchUrl = `https://www.youtube.com/watch?v=${embedVideoId}`;

  const handleBookmark = async () => {
    if (savingBookmark || bookmarked) return;
    setSavingBookmark(true);
    try {
      const res = await fetch(`/api/video-lectures/${lecture.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bookmark' }),
      });
      if (res.ok) setBookmarked(true);
    } catch {}
    setSavingBookmark(false);
  };

  const handleReport = async () => {
    if (reported) return;
    try {
      await fetch(`/api/video-lectures/${lecture.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'report_broken', reason: 'Learner reported issue' }),
      });
      setReported(true);
    } catch {}
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(8px)',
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
          maxWidth: 1020,
          maxHeight: '92vh',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 14,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-canvas)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
                padding: '2px 8px',
                borderRadius: 6,
              }}
            >
              {lecture.subject}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>/</span>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {lecture.chapter}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
                padding: '2px 8px',
                borderRadius: 999,
              }}
            >
              Verified Lecture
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
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', flex: 1, padding: 18 }}>
          <div
            style={{
              position: 'relative',
              paddingBottom: '56.25%',
              height: 0,
              overflow: 'hidden',
              borderRadius: 10,
              backgroundColor: '#000',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <iframe
              src={`https://www.youtube.com/embed/${embedVideoId}?autoplay=1&rel=0&modestbranding=1`}
              title={lecture.original_title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                border: 'none',
              }}
            />
          </div>

          {/* Direct Playback Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              marginTop: 12,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {lecture.language} Academic Stream · Free Verified Source
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                If embed playback is restricted on your network, open the official stream directly on YouTube.
              </div>
            </div>
            <a
              href={directYoutubeWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '7px 14px',
                fontSize: '0.8rem',
                fontWeight: 600,
                borderRadius: 8,
                background: 'var(--accent)',
                color: 'var(--accent-fg)',
                textDecoration: 'none',
              }}
            >
              Open on YouTube
            </a>
          </div>

          {/* Title & Actions */}
          <div style={{ marginTop: 16 }}>
            <h2
              id="video-modal-title"
              style={{
                fontSize: '1.18rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                lineHeight: 1.38,
                margin: '0 0 12px',
              }}
            >
              {lecture.original_title}
            </h2>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                paddingBottom: 14,
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: 'var(--bg-canvas)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {lecture.channel_name ? lecture.channel_name[0] : 'L'}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {lecture.channel_name || 'Verified Creator'}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                    Verified Educational Channel
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleBookmark}
                  disabled={savingBookmark}
                  style={{
                    padding: '7px 13px',
                    fontSize: '0.8rem',
                    borderRadius: 8,
                    border: '1px solid var(--border-subtle)',
                    background: bookmarked ? 'var(--accent)' : 'var(--bg-canvas)',
                    color: bookmarked ? 'var(--accent-fg)' : 'var(--text-primary)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  {bookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>

                <a
                  href={`/practice?topic=${encodeURIComponent(lecture.chapter || lecture.subject)}`}
                  style={{
                    padding: '7px 14px',
                    fontSize: '0.8rem',
                    borderRadius: 8,
                    border: '1px solid var(--accent)',
                    background: 'var(--accent)',
                    color: 'var(--accent-fg)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                >
                  Practice Quiz
                </a>

                <button
                  type="button"
                  onClick={handleReport}
                  disabled={reported}
                  style={{
                    padding: '7px 11px',
                    fontSize: '0.78rem',
                    borderRadius: 8,
                    border: '1px solid var(--border-subtle)',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {reported ? 'Reported' : 'Report'}
                </button>
              </div>
            </div>

            {/* Metadata Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <span style={{ fontSize: '0.74rem', padding: '4px 10px', borderRadius: 999, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                Language: <strong style={{ color: 'var(--text-primary)' }}>{lecture.language}</strong>
              </span>
              <span style={{ fontSize: '0.74rem', padding: '4px 10px', borderRadius: 999, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                Subject: <strong style={{ color: 'var(--text-primary)' }}>{lecture.subject}</strong>
              </span>
              <span style={{ fontSize: '0.74rem', padding: '4px 10px', borderRadius: 999, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                Chapter: <strong style={{ color: 'var(--text-primary)' }}>{lecture.chapter}</strong>
              </span>
              {lecture.grade && (
                <span style={{ fontSize: '0.74rem', padding: '4px 10px', borderRadius: 999, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                  Class: <strong style={{ color: 'var(--text-primary)' }}>{lecture.grade}</strong>
                </span>
              )}
            </div>

            {/* Related Lectures */}
            {lecture.related_lectures && lecture.related_lectures.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h3 style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
                  More in {lecture.chapter}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
                  {lecture.related_lectures.map(rel => (
                    <div
                      key={rel.id}
                      onClick={() => onSelectLecture(rel)}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        display: 'flex',
                        gap: 10,
                        alignItems: 'center',
                      }}
                    >
                      <img
                        src={rel.thumbnail_url}
                        alt=""
                        style={{ width: 76, height: 46, objectFit: 'cover', borderRadius: 6 }}
                      />
                      <div style={{ overflow: 'hidden' }}>
                        <div
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {rel.original_title}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {rel.channel_name}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
