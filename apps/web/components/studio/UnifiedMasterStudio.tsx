'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import CoursePlayer from '../learnhouse/CoursePlayer';
import ExcaliCanvas from '../whiteboard/ExcaliCanvas';
import P2PStudyRoom from '../p2p/P2PStudyRoom';
import CRDTLiveArena from '../crdt/CRDTLiveArena';
import FlashcardEngine from '../flashcards/FlashcardEngine';

export type StudioTab = 'course' | 'whiteboard' | 'call' | 'crdt' | 'flashcards';

interface UnifiedMasterStudioProps {
  initialTab?: StudioTab;
}

export default function UnifiedMasterStudio({ initialTab = 'course' }: UnifiedMasterStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [splitMode, setSplitMode] = useState<boolean>(false);
  const [splitRightTab, setSplitRightTab] = useState<StudioTab>('whiteboard');
  const [roomCode, setRoomCode] = useState('LYCEUM-STUDIO-889');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as StudioTab;
      if (tabParam && ['course', 'whiteboard', 'call', 'crdt', 'flashcards'].includes(tabParam)) {
        setActiveTab(tabParam);
      }
      const roomParam = params.get('room');
      if (roomParam) {
        setRoomCode(roomParam);
      }
    }
  }, []);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/studio?tab=${activeTab}&room=${roomCode}`;
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const renderModule = (tab: StudioTab) => {
    switch (tab) {
      case 'course':
        return <CoursePlayer />;
      case 'whiteboard':
        return <ExcaliCanvas />;
      case 'call':
        return <P2PStudyRoom />;
      case 'crdt':
        return <CRDTLiveArena />;
      case 'flashcards':
        return <FlashcardEngine isEmbedded={true} />;
      default:
        return <CoursePlayer />;
    }
  };

  const tabsConfig = [
    { id: 'course' as StudioTab, label: 'Course Studio', shortLabel: 'Course', icon: '📺', badge: 'LearnHouse' },
    { id: 'whiteboard' as StudioTab, label: 'Whiteboard', shortLabel: 'Board', icon: '🎨', badge: 'Excalidraw' },
    { id: 'call' as StudioTab, label: 'P2P Video Call', shortLabel: 'Call', icon: '📹', badge: 'PeerJS' },
    { id: 'crdt' as StudioTab, label: 'CRDT Live Sync', shortLabel: 'Quiz Sync', icon: '⚡', badge: 'Yjs' },
    { id: 'flashcards' as StudioTab, label: 'SM-2 Memory', shortLabel: 'Cards', icon: '🗂️', badge: 'Anki' },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#07090e',
      color: '#f8fafc',
      fontFamily: 'Inter, -apple-system, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      {/* Top Master Studio Command Bar */}
      <header style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '10px 16px',
        background: '#0d121c',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        zIndex: 50
      }}>
        {/* Left: Branding & Back link */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{
            color: '#38bdf8',
            textDecoration: 'none',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            ← OS Home
          </Link>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>|</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>⚡</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h1 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
                  LyceumOS Unified Master Studio
                </h1>
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0284c7, #8b5cf6)',
                  color: '#fff'
                }}>
                  5-IN-1
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center: Desktop Master Tabs Switcher */}
        <nav style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          background: 'rgba(255, 255, 255, 0.03)',
          padding: '4px',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.06)'
        }} className="desktop-studio-tabs">
          {tabsConfig.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  background: isActive ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
                  border: 'none',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Split Screen Toggle & Copy Invite */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Split Mode Switcher (Desktop/Tablet) */}
          <button
            onClick={() => setSplitMode(!splitMode)}
            title="Toggle Split Dual View (Study & Take Notes Simultaneously)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '8px',
              background: splitMode ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.04)',
              border: splitMode ? '1px solid #10b981' : '1px solid rgba(255, 255, 255, 0.08)',
              color: splitMode ? '#34d399' : '#94a3b8',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <span>{splitMode ? '🪟 Dual Split: ON' : '🪟 Split View'}</span>
          </button>

          {/* Copy Universal Link */}
          <button
            onClick={handleCopyLink}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              background: copied ? '#10b981' : '#38bdf8',
              border: 'none',
              color: '#07090e',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <span>{copied ? '✓ Copied' : '🔗 Share Link'}</span>
          </button>
        </div>
      </header>

      {/* Main Studio Viewport */}
      <main style={{
        flex: 1,
        display: 'flex',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* If Split Mode is active */}
        {splitMode ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            width: '100%',
            height: 'calc(100vh - 60px)',
            gap: '2px',
            background: 'rgba(255,255,255,0.05)'
          }}>
            {/* Left Pane */}
            <div style={{ height: '100%', overflowY: 'auto', background: '#07090e' }}>
              <div style={{
                padding: '6px 12px',
                background: '#0d121c',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                fontSize: '11px',
                fontWeight: 700,
                color: '#38bdf8',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>LEFT PANE: {activeTab.toUpperCase()}</span>
                <select
                  value={activeTab}
                  onChange={(e) => setActiveTab(e.target.value as StudioTab)}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    padding: '2px 6px'
                  }}
                >
                  {tabsConfig.map(t => <option key={t.id} value={t.id} style={{ background: '#0d121c' }}>{t.label}</option>)}
                </select>
              </div>
              <div style={{ height: 'calc(100% - 32px)', overflowY: 'auto' }}>
                {renderModule(activeTab)}
              </div>
            </div>

            {/* Right Pane */}
            <div style={{ height: '100%', overflowY: 'auto', background: '#07090e' }}>
              <div style={{
                padding: '6px 12px',
                background: '#0d121c',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                fontSize: '11px',
                fontWeight: 700,
                color: '#10b981',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>RIGHT PANE: {splitRightTab.toUpperCase()}</span>
                <select
                  value={splitRightTab}
                  onChange={(e) => setSplitRightTab(e.target.value as StudioTab)}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    padding: '2px 6px'
                  }}
                >
                  {tabsConfig.map(t => <option key={t.id} value={t.id} style={{ background: '#0d121c' }}>{t.label}</option>)}
                </select>
              </div>
              <div style={{ height: 'calc(100% - 32px)', overflowY: 'auto' }}>
                {renderModule(splitRightTab)}
              </div>
            </div>
          </div>
        ) : (
          /* Single Full Viewport */
          <div style={{
            width: '100%',
            height: 'calc(100vh - 60px)',
            overflowY: 'auto',
            background: '#07090e'
          }}>
            {renderModule(activeTab)}
          </div>
        )}
      </main>

      {/* Mobile Ergonomic Bottom Navigation Bar */}
      <footer style={{
        display: 'none',
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: '#0d121c',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '6px 8px',
        justifyContent: 'space-around',
        alignItems: 'center',
        zIndex: 100,
        boxShadow: '0 -4px 20px rgba(0,0,0,0.5)'
      }} className="mobile-studio-dock">
        {tabsConfig.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                background: 'transparent',
                border: 'none',
                color: isActive ? '#38bdf8' : '#64748b',
                padding: '4px 8px',
                cursor: 'pointer'
              }}
            >
              <span style={{ fontSize: '18px' }}>{tab.icon}</span>
              <span style={{ fontSize: '10px', fontWeight: isActive ? 700 : 500 }}>{tab.shortLabel}</span>
            </button>
          );
        })}
      </footer>

      {/* Global CSS for Mobile Responsiveness */}
      <style jsx global>{`
        @media (max-width: 768px) {
          .desktop-studio-tabs {
            display: none !important;
          }
          .mobile-studio-dock {
            display: flex !important;
          }
          main {
            padding-bottom: 56px !important;
          }
        }
      `}</style>
    </div>
  );
}
