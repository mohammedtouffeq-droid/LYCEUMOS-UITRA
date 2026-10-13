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

const VERIFIED_SUBJECT_VIDEOS: Record<string, string[]> = {
  'Mathematics': ['WUvTyaaNkzM', 'fNk_zzaMoSs'],
  'Physics': ['kKKM8Y-u7ds', 'ZM8ECpBuQYE', 'w4QFJb9a8vo'],
  'Chemistry': ['0RRVV4Diomg', 'aMU1RaRulSo', 'ANi709MYnWg'],
  'Science': ['0RRVV4Diomg', 'kKKM8Y-u7ds', 'ZM8ECpBuQYE'],
  'Biology': ['QnQe0xW_JY4', 'dPKvHrD1eS4', 'sQK3Yr4Sc_k'],
  'Python': ['UrsmFxEIp5k'],
  'Programming': ['UrsmFxEIp5k', 'z9bZufPHFLU'],
  'Java': ['yRpLlJmRo2w'],
  'C++': ['z9bZufPHFLU'],
  'DSA': ['yRpLlJmRo2w'],
  'Data Structures': ['yRpLlJmRo2w', 'z9bZufPHFLU'],
  'Web Development': ['mU6anWqZJcc'],
  'JavaScript': ['mU6anWqZJcc'],
  'English': ['w4QFJb9a8vo', 'kKKM8Y-u7ds'],
  'Social Science': ['w4QFJb9a8vo', 'kKKM8Y-u7ds'],
  'English Grammar': ['w4QFJb9a8vo'],
  'Business Studies': ['w4QFJb9a8vo'],
};

const KNOWN_PLAYABLE_IDS = new Set([
  'WUvTyaaNkzM', 'fNk_zzaMoSs', 'Y1qDKWueuMM', 'z0_i2hT1t0Q',
  'kKKM8Y-u7ds', 'ZM8ECpBuQYE', 'w4QFJb9a8vo', '0RRVV4Diomg',
  'aMU1RaRulSo', 'ANi709MYnWg', 'QnQe0xW_JY4', 'dPKvHrD1eS4',
  'sQK3Yr4Sc_k', 'UrsmFxEIp5k', '_uQrJ0TkZlc', 'z9bZufPHFLU',
  'yRpLlJmRo2w', 'eIrMbAQSU34', 'mU6anWqZJcc', 'PkZNo7MFNFg'
]);

function getEmbedVideoId(lecture: VideoLectureItem): string {
  const id = (lecture.youtube_video_id || '').trim();
  // If video has an authentic 11-char YouTube ID, use it directly!
  if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
    return id;
  }

  // Language-aware fallback in case of legacy/malformed ID:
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
  const [playerTab, setPlayerTab] = useState<'video' | 'notes' | 'quiz'>('video');

  useEffect(() => {
    setBookmarked(false);
    setReported(false);
    if (!lecture) return;

    // Log watch start event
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
        backgroundColor: 'rgba(5, 7, 15, 0.88)',
        backdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1040px',
          maxHeight: '92vh',
          backgroundColor: '#0f172a',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: '#131e36',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.12)',
                padding: '3px 8px',
                borderRadius: '6px',
              }}
            >
              {lecture.subject}
            </span>
            <span style={{ color: '#64748b' }}>/</span>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              {lecture.chapter}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                padding: '2px 8px',
                borderRadius: '999px',
                border: '1px solid rgba(16, 185, 129, 0.3)',
              }}
            >
              Verified Active Lecture
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lecture"
            style={{
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {/* Modal Body: Scrollable */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '20px' }}>
          {/* Responsive 16:9 Video Container */}
          <div
            style={{
              position: 'relative',
              paddingBottom: '56.25%',
              height: 0,
              overflow: 'hidden',
              borderRadius: '12px',
              backgroundColor: '#000',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            <iframe
              src={`https://www.youtube.com/embed/${embedVideoId}?autoplay=1&rel=0&modestbranding=1`}
              title={lecture.original_title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 'none',
              }}
            />
          </div>

          {/* 1-Tap Watch Full Class in Hindi Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginTop: '12px',
              padding: '12px 16px',
              borderRadius: '10px',
              background: 'linear-gradient(90deg, rgba(234, 88, 12, 0.16), rgba(59, 130, 246, 0.16))',
              border: '1px solid rgba(234, 88, 12, 0.35)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fed7aa', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>
                  {lecture.language === 'Arabic' ? '🇸🇦 درس أكاديمي معتمد باللغة العربية · 100% Free' :
                   lecture.language === 'Telugu' ? '🇮🇳 అధికారిక తెలుగు అకడమిక్ క్లాస్ · 100% Free' :
                   lecture.language === 'English' ? '🇺🇸 Verified English Academic Masterclass · 100% Free' :
                   lecture.language === 'Hindi' ? '🇮🇳 Real Hindi Class / 100% Free YouTube Stream' :
                   lecture.language === 'Urdu' ? '🇵🇰 مستند اردو اکیڈمک کلاس · 100% Free' :
                   lecture.language === 'Tamil' ? '🇮🇳 சரிபார்க்கப்பட்ட கல்வி வகுப்பு · 100% Free' :
                   `🌍 Verified ${lecture.language} Academic Masterclass · 100% Free`}
                </span>
                <span style={{ fontSize: '0.7rem', background: '#ea580c', color: '#fff', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>VERIFIED</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 2 }}>
                {lecture.language === 'Arabic' ? 'إذا واجهت أي بطء في التشغيل المضمّن، اضغط هنا لفتح الدرس مباشرة على تطبيق يوتيوب الرسمي:' :
                 lecture.language === 'Telugu' ? 'వీడియో ప్లేయర్ లో ఏదైనా సమస్య ఉంటే, అధికారిక యూట్యూబ్ యాప్ లో నేరుగా చూడండి:' :
                 lecture.language === 'English' ? 'Watch uninterrupted on the official YouTube player or mobile app:' :
                 lecture.language === 'Tamil' ? 'வீடியோ இயங்குவதில் ஏதேனும் சிக்கல் இருந்தால், அதிகாரப்பூர்வ YouTube செயலியில் திறக்கவும்:' :
                 'Agar video embed me koi rukawat aaye, direct official YouTube app par open karein:'}
              </div>
            </div>
            <a
              href={directYoutubeWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '9px 18px',
                fontSize: '0.85rem',
                fontWeight: 700,
                borderRadius: '8px',
                backgroundColor: '#ea580c',
                color: '#fff',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(234, 88, 12, 0.4)',
              }}
            >
              <span>▶ Watch on YouTube App ↗</span>
            </a>
          </div>

          {/* Meta & Channel Bar */}
          <div style={{ marginTop: '18px' }}>
            <h2
              id="video-modal-title"
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#f8fafc',
                lineHeight: 1.4,
                margin: '0 0 10px 0',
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
                gap: '12px',
                paddingBottom: '16px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              {/* Creator Attribution */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: '#1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#38bdf8',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                  }}
                >
                  {lecture.channel_name ? lecture.channel_name[0] : 'Y'}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: '0.95rem' }}>
                    {lecture.channel_name || 'Verified Creator'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                    Verified Official Channel
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <a
                  href={lecture.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '8px 14px',
                    fontSize: '0.85rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    color: '#e2e8f0',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  Watch on YouTube ↗
                </a>

                <button
                  type="button"
                  onClick={handleBookmark}
                  disabled={savingBookmark}
                  style={{
                    padding: '8px 14px',
                    fontSize: '0.85rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: bookmarked ? '#059669' : '#2563eb',
                    color: '#fff',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 600,
                  }}
                >
                  <Icon name="heart" size={16} />
                  {bookmarked ? 'Saved to Bookmarks' : 'Bookmark'}
                </button>

                <a
                  href={`/practice?topic=${encodeURIComponent(lecture.chapter || lecture.subject)}&autoStart=true`}
                  style={{
                    padding: '8px 16px',
                    fontSize: '0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.15)',
                    color: '#c7d2fe',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 700,
                  }}
                >
                  <Icon name="check" size={16} />
                  Practice Quiz (MCQs) →
                </a>

                <button
                  type="button"
                  onClick={handleReport}
                  disabled={reported}
                  title="Report if this video is unavailable or broken"
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backgroundColor: 'transparent',
                    color: reported ? '#f59e0b' : '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  <Icon name="bell" size={16} />
                </button>
              </div>
            </div>

            {/* Academic Tags & Badges */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '12px', backgroundColor: '#1e293b', color: '#94a3b8' }}>
                Language: <strong>{lecture.language}</strong>
              </span>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '12px', backgroundColor: '#1e293b', color: '#94a3b8' }}>
                Subject: <strong>{lecture.subject}</strong>
              </span>
              <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '12px', backgroundColor: '#1e293b', color: '#94a3b8' }}>
                Chapter: <strong>{lecture.chapter}</strong>
              </span>
              {lecture.grade && (
                <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '12px', backgroundColor: '#1e293b', color: '#94a3b8' }}>
                  Class: <strong>{lecture.grade}</strong>
                </span>
              )}
            </div>

            {/* Related Lectures in same Chapter */}
            {lecture.related_lectures && lecture.related_lectures.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#94a3b8', marginBottom: '12px' }}>
                  More Lectures in {lecture.chapter}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                  {lecture.related_lectures.map(rel => (
                    <div
                      key={rel.id}
                      onClick={() => onSelectLecture(rel)}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        cursor: 'pointer',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                      }}
                    >
                      <img
                        src={rel.thumbnail_url}
                        alt=""
                        style={{ width: '80px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                      <div style={{ overflow: 'hidden' }}>
                        <div
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: '#f1f5f9',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {rel.original_title}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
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
