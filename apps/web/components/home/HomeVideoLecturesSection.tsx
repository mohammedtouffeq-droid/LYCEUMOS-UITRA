'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { VideoPlayerModal, type VideoLectureItem } from '../../lib/video-lectures/VideoPlayerModal';

const POPULAR_SUBJECTS = [
  { id: 'Mathematics', label: '🧮 Mathematics', query: 'Mathematics' },
  { id: 'Physics', label: '⚡ Physics', query: 'Physics' },
  { id: 'Chemistry', label: '🧪 Chemistry', query: 'Chemistry' },
  { id: 'Biology', label: '🧬 Biology', query: 'Biology' },
  { id: 'Computer Science', label: '💻 Python & CS', query: 'Computer Science' },
  { id: 'English', label: '📖 English', query: 'English' },
];

export function HomeVideoLecturesSection() {
  const [selectedSubject, setSelectedSubject] = useState('Mathematics');
  const [lectures, setLectures] = useState<VideoLectureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeLecture, setActiveLecture] = useState<VideoLectureItem | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.append('language', 'Hindi');
    params.append('subject', selectedSubject);
    params.append('limit', '6');

    fetch(`/api/video-lectures?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        setLectures(data.items || []);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [selectedSubject]);

  function handleOpenLecture(lec: VideoLectureItem) {
    setActiveLecture(lec);
    try {
      const existing = localStorage.getItem('lyceum_video_watch_history');
      let hist: VideoLectureItem[] = existing ? JSON.parse(existing) : [];
      hist = [lec, ...hist.filter(h => h.id !== lec.id)].slice(0, 40);
      localStorage.setItem('lyceum_video_watch_history', JSON.stringify(hist));
    } catch {}
  }

  return (
    <section
      style={{
        margin: '28px 0',
        padding: '24px',
        borderRadius: '18px',
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.9))',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.5)',
      }}
    >
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: '1.25rem' }}>📺</span>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
              Live Educational Video Classroom & Lectures
            </h2>
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 6,
              background: 'rgba(34, 197, 94, 0.2)',
              color: '#86efac',
              border: '1px solid rgba(34, 197, 94, 0.4)'
            }}>
              100% Free Hindi Streams
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
            CBSE & NCERT full chapters, formulas & exercises with verified video teachers. Tap any video to watch instantly.
          </p>
        </div>

        <Link
          href="/video-lectures"
          style={{
            padding: '8px 16px',
            borderRadius: 10,
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            color: '#38bdf8',
            fontSize: '0.84rem',
            fontWeight: 700,
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>Explore All 7,800+ Videos</span>
          <span>→</span>
        </Link>
      </div>

      {/* Subject Filter Pills */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8, marginBottom: 18 }}>
        {POPULAR_SUBJECTS.map(subj => {
          const isActive = selectedSubject === subj.id;
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSelectedSubject(subj.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '20px',
                background: isActive ? '#0284c7' : 'rgba(255, 255, 255, 0.05)',
                border: isActive ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.1)',
                color: isActive ? '#ffffff' : '#cbd5e1',
                fontSize: '0.82rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {subj.label}
            </button>
          );
        })}
      </div>

      {/* Video Grid */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
          Loading verified lectures...
        </div>
      ) : lectures.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>
          No lectures found for this subject. Check out{' '}
          <Link href="/video-lectures" style={{ color: '#38bdf8' }}>
            the full video catalog
          </Link>
          .
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {lectures.map(lec => (
            <article
              key={lec.id}
              onClick={() => handleOpenLecture(lec)}
              style={{
                backgroundColor: '#0a0f1d',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s ease, border-color 0.2s ease',
              }}
            >
              {/* Thumbnail Container */}
              <div
                style={{
                  position: 'relative',
                  paddingBottom: '56.25%',
                  backgroundColor: '#000',
                }}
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
                    backgroundColor: 'rgba(0,0,0,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '50%',
                      backgroundColor: 'rgba(234, 88, 12, 0.9)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      fontSize: 16,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                    }}
                  >
                    ▶
                  </div>
                </div>

                {lec.duration_formatted && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 6,
                      right: 6,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(0,0,0,0.85)',
                      color: '#fff',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {lec.duration_formatted}
                  </span>
                )}
                {lec.board && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      left: 6,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(15, 23, 42, 0.85)',
                      color: '#38bdf8',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                    }}
                  >
                    {lec.board} {lec.grade ? `• Class ${lec.grade}` : ''}
                  </span>
                )}
              </div>

              {/* Title & Metadata */}
              <div style={{ padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <h3
                  style={{
                    margin: '0 0 8px 0',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: '#f8fafc',
                    lineHeight: 1.4,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {lec.original_title}
                </h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#94a3b8' }}>
                  <span>{lec.channel_name || 'Verified Educational Stream'}</span>
                  <span style={{ color: '#22c55e', fontWeight: 600 }}>Active Class</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Video Modal Player */}
      {activeLecture && (
        <VideoPlayerModal
          lecture={activeLecture}
          onClose={() => setActiveLecture(null)}
          onSelectLecture={l => setActiveLecture(l)}
        />
      )}
    </section>
  );
}
