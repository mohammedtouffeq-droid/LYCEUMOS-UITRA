'use client';

import React, { useState } from 'react';
import type { LearningBlock } from './types';

export function VideoStreamBlock({ block }: { block: LearningBlock }) {
  const { video_url, poster_url, duration_seconds, caption_tracks } = block.payload;
  return (
    <div
      style={{
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: '#000000',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%', backgroundColor: '#05070e' }}>
        <video
          controls
          poster={poster_url}
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        >
          {video_url && <source src={video_url} type="video/mp4" />}
          {caption_tracks?.map((track: any, idx: number) => (
            <track
              key={idx}
              kind="captions"
              src={track.src}
              srcLang={track.srclang || 'en'}
              label={track.label || 'English'}
              default={idx === 0}
            />
          ))}
          Your browser does not support HTML5 video streaming.
        </video>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          backgroundColor: 'rgba(255, 255, 255, 0.03)',
        }}
      >
        <div>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
            HLS ADAPTIVE VIDEO STREAM
          </span>
          <p style={{ margin: '2px 0 0 0', fontSize: '0.9rem', color: '#f8fafc', fontWeight: 700 }}>
            {block.title || 'Instructional Video'}
          </p>
        </div>
        {duration_seconds && (
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            Duration: {Math.round(duration_seconds / 60)} min
          </span>
        )}
      </div>
    </div>
  );
}

export function AudioExplanationBlock({ block }: { block: LearningBlock }) {
  const { audio_url, speaker, duration_seconds } = block.payload;
  const [speed, setSpeed] = useState(1.0);

  return (
    <div
      style={{
        padding: '16px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(99, 102, 241, 0.06)',
        border: '1px solid rgba(99, 102, 241, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#818cf8', textTransform: 'uppercase' }}>
            AUDIO LECTURE & EXPLANATION
          </span>
          <h4 style={{ margin: '2px 0 0 0', fontSize: '1rem', color: '#ffffff' }}>
            {block.title || 'Audio Companion'}
          </h4>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[1.0, 1.25, 1.5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              style={{
                padding: '3px 8px',
                borderRadius: 4,
                border: 'none',
                backgroundColor: speed === s ? '#6366f1' : 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      <audio controls style={{ width: '100%' }}>
        {audio_url && <source src={audio_url} type="audio/mp4" />}
        Your browser does not support HTML5 audio playback.
      </audio>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94a3b8' }}>
        <span>Speaker: {speaker || 'Lyceum Faculty Voice'}</span>
        {duration_seconds && <span>Est. {Math.round(duration_seconds / 60)} min</span>}
      </div>
    </div>
  );
}

export function InteractiveTranscriptBlock({ block }: { block: LearningBlock }) {
  const { chapters, full_text } = block.payload;
  const [activeChapter, setActiveChapter] = useState(0);

  return (
    <div
      style={{
        padding: '16px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
          SYNCHRONIZED TRANSCRIPT & CHAPTERS
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>WebVTT Standard</span>
      </div>

      {chapters && chapters.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {chapters.map((ch: any, idx: number) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveChapter(idx)}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                border: '1px solid',
                borderColor: activeChapter === idx ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)',
                backgroundColor: activeChapter === idx ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                color: activeChapter === idx ? '#38bdf8' : '#cbd5e1',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              {ch.title}
            </button>
          ))}
        </div>
      )}

      <div
        style={{
          padding: '12px',
          borderRadius: 8,
          backgroundColor: 'rgba(0, 0, 0, 0.25)',
          maxHeight: 200,
          overflowY: 'auto',
          color: '#cbd5e1',
          fontSize: '0.85rem',
          lineHeight: 1.6,
        }}
      >
        {full_text || (chapters && chapters[activeChapter]?.title) || 'Transcript available for this learning session.'}
      </div>
    </div>
  );
}
