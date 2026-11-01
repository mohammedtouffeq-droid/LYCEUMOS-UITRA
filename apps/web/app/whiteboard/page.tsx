'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import ExcaliCanvas from '../../components/whiteboard/ExcaliCanvas';

export default function WhiteboardPage() {
  const [roomCode, setRoomCode] = useState('STUDY-771');
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(`${window.location.origin}/whiteboard?room=${roomCode}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#07090e',
      color: '#f8fafc',
      padding: '12px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Inter, -apple-system, sans-serif'
    }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '8px 12px',
        background: '#0d121c',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        marginBottom: '10px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{
            color: '#38bdf8',
            textDecoration: 'none',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            ← Home
          </Link>
          <div style={{ height: '16px', width: '1px', background: 'rgba(255,255,255,0.12)' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '17px', fontWeight: 700, letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🎨 Collaborative Infinite Whiteboard
            </h1>
            <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
              Inspired by Excalidraw • Real-time geometry, math equations & diagrams
            </p>
          </div>
        </div>

        {/* Room Code & Invite Link */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            fontSize: '12px',
            color: '#94a3b8',
            background: 'rgba(255,255,255,0.04)',
            padding: '5px 10px',
            borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.08)'
          }}>
            Room: <strong style={{ color: '#38bdf8' }}>{roomCode}</strong>
          </div>

          <button
            onClick={handleCopyLink}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              background: copied ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.15)',
              border: copied ? '1px solid #10b981' : '1px solid rgba(56, 189, 248, 0.4)',
              color: copied ? '#34d399' : '#38bdf8',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {copied ? '✓ Link Copied!' : '🔗 Invite Peer'}
          </button>
        </div>
      </header>

      {/* Full-Height Infinite Canvas */}
      <div style={{ flex: 1, position: 'relative' }}>
        <ExcaliCanvas roomCode={roomCode} height="calc(100vh - 90px)" />
      </div>
    </div>
  );
}
