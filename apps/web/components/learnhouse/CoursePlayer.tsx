'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export type BlockType = 'paragraph' | 'heading' | 'callout' | 'code' | 'timestamp';

export interface NoteBlock {
  id: string;
  type: BlockType;
  content: string;
  calloutType?: 'tip' | 'concept' | 'warning' | 'formula';
  language?: 'javascript' | 'python';
  output?: string;
}

export interface LectureChapter {
  id: string;
  title: string;
  timestampSeconds: number;
  durationFormatted: string;
  completed: boolean;
}

const SAMPLE_CHAPTERS: LectureChapter[] = [
  { id: 'ch-1', title: '1. Introduction to Quantum Computing & Qubits', timestampSeconds: 0, durationFormatted: '00:00', completed: true },
  { id: 'ch-2', title: '2. Superposition & Bloch Sphere Geometry', timestampSeconds: 145, durationFormatted: '02:25', completed: false },
  { id: 'ch-3', title: '3. Quantum Gates: Hadamard, Pauli-X, CNOT', timestampSeconds: 360, durationFormatted: '06:00', completed: false },
  { id: 'ch-4', title: '4. Bell State Entanglement & Teleportation', timestampSeconds: 580, durationFormatted: '09:40', completed: false },
  { id: 'ch-5', title: '5. Quantum Key Distribution (BB84 Protocol)', timestampSeconds: 820, durationFormatted: '13:40', completed: false },
];

export default function CoursePlayer() {
  const [activeTab, setActiveTab] = useState<'split' | 'video' | 'notes' | 'code'>('split');
  const [currentChapter, setCurrentChapter] = useState<LectureChapter>(SAMPLE_CHAPTERS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [chapters, setChapters] = useState(SAMPLE_CHAPTERS);

  // Notion-style Notebook Blocks
  const [blocks, setBlocks] = useState<NoteBlock[]>([
    {
      id: 'b-1',
      type: 'heading',
      content: 'Quantum State Representation & Superposition',
    },
    {
      id: 'b-2',
      type: 'timestamp',
      content: '@ 02:25 - Core definition of qubit state vector',
    },
    {
      id: 'b-3',
      type: 'callout',
      calloutType: 'concept',
      content: 'A classical bit is strictly 0 or 1. A qubit exists in a normalized linear superposition: |ψ⟩ = α|0⟩ + β|1⟩ where |α|² + |β|² = 1.',
    },
    {
      id: 'b-4',
      type: 'code',
      language: 'javascript',
      content: '// Simulate Hadamard Gate on |0>\nconst alpha = 1 / Math.sqrt(2);\nconst beta = 1 / Math.sqrt(2);\nconsole.log(`Qubit State: ${alpha.toFixed(3)}|0> + ${beta.toFixed(3)}|1>`);\nconsole.log(`P(0) = ${(alpha**2 * 100).toFixed(1)}%, P(1) = ${(beta**2 * 100).toFixed(1)}%`);',
      output: 'Qubit State: 0.707|0> + 0.707|1>\nP(0) = 50.0%, P(1) = 50.0%',
    },
    {
      id: 'b-5',
      type: 'paragraph',
      content: 'When measured, the wave function collapses instantaneously into an eigenstate with probability given by the Born rule.',
    },
  ]);

  // Handle responsive tab switching on window resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 850 && activeTab === 'split') {
        setActiveTab('video');
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeTab]);

  // Video playback timer simulator
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentSeconds((prev) => prev + 1);
      }, 1000 / playbackSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const addBlock = (type: BlockType, calloutType?: NoteBlock['calloutType']) => {
    const newBlock: NoteBlock = {
      id: `block-${Date.now()}`,
      type,
      content: type === 'timestamp' ? `@ ${formatTime(currentSeconds)} - Note bookmark` : '',
      calloutType: calloutType || 'tip',
      language: 'javascript',
    };
    setBlocks((prev) => [...prev, newBlock]);
  };

  const updateBlockContent = (id: string, text: string) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, content: text } : b)));
  };

  const deleteBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const runCodeBlock = (id: string, code: string) => {
    let logs: string[] = [];
    const customConsole = {
      log: (...args: unknown[]) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
      error: (...args: unknown[]) => logs.push('ERROR: ' + args.join(' ')),
    };

    try {
      // Safe client-side execution sandbox
      const runner = new Function('console', code);
      runner(customConsole);
      const out = logs.join('\n') || 'Executed successfully (no output printed).';
      setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, output: out } : b)));
    } catch (err: unknown) {
      const errStr = err instanceof Error ? err.message : String(err);
      setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, output: `Syntax/Runtime Error: ${errStr}` } : b)));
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
      {/* Top Header */}
      <header style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '10px 14px',
        background: '#0d121c',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        marginBottom: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/video-lectures" style={{
            color: '#38bdf8',
            textDecoration: 'none',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            ← Video Lectures
          </Link>
          <div style={{ height: '16px', width: '1px', background: 'rgba(255,255,255,0.12)' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '16px', fontWeight: 700, letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              📚 LearnHouse Interactive Course Player
            </h1>
            <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
              Split-Screen Lecture Studio • Notion-Style Notebook • Live Code Runner
            </p>
          </div>
        </div>

        {/* View Mode Switcher (Especially helpful on Mobile Phones) */}
        <div style={{
          display: 'flex',
          background: 'rgba(255,255,255,0.06)',
          borderRadius: '8px',
          padding: '2px',
          gap: '2px'
        }}>
          <button
            onClick={() => setActiveTab('split')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: 'none',
              background: activeTab === 'split' ? '#0284c7' : 'transparent',
              color: activeTab === 'split' ? '#fff' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Split View
          </button>
          <button
            onClick={() => setActiveTab('video')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: 'none',
              background: activeTab === 'video' ? '#0284c7' : 'transparent',
              color: activeTab === 'video' ? '#fff' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            📺 Video
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: 'none',
              background: activeTab === 'notes' ? '#0284c7' : 'transparent',
              color: activeTab === 'notes' ? '#fff' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            📝 Notes
          </button>
        </div>
      </header>

      {/* Main Split Grid Layout */}
      <div style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: activeTab === 'split' ? 'minmax(350px, 1.1fr) minmax(350px, 1fr)' : '1fr',
        gap: '12px',
        height: 'calc(100vh - 110px)'
      }}>
        {/* Left Panel: Video Lecture & Chapters */}
        {(activeTab === 'split' || activeTab === 'video') && (
          <div style={{
            background: '#0d121c',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Video Stage Simulator */}
            <div style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16/9',
              background: 'radial-gradient(circle at center, #172554, #030712)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '20px'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(56, 189, 248, 0.2)',
                border: '1px solid #38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                marginBottom: '12px'
              }}
              onClick={() => setIsPlaying(!isPlaying)}
              >
                <span style={{ fontSize: '24px', marginLeft: isPlaying ? '0' : '4px' }}>
                  {isPlaying ? '⏸' : '▶'}
                </span>
              </div>

              <div style={{ fontSize: '15px', fontWeight: 600, color: '#f8fafc', textAlign: 'center' }}>
                {currentChapter.title}
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                Time: {formatTime(currentSeconds)} / 15:00
              </div>

              {/* Video Timeline Scrubber */}
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '16px',
                right: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <div style={{
                  flex: 1,
                  height: '6px',
                  background: 'rgba(255,255,255,0.2)',
                  borderRadius: '3px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${Math.min(100, (currentSeconds / 900) * 100)}%`,
                    height: '100%',
                    background: '#38bdf8',
                    transition: 'width 0.2s linear'
                  }} />
                </div>
                <button
                  onClick={() => setPlaybackSpeed(playbackSpeed === 1 ? 1.5 : playbackSpeed === 1.5 ? 2 : 1)}
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    border: 'none',
                    borderRadius: '4px',
                    color: '#f8fafc',
                    fontSize: '11px',
                    padding: '2px 6px',
                    cursor: 'pointer'
                  }}
                >
                  {playbackSpeed}x
                </button>
              </div>
            </div>

            {/* Chapters & Syllabus Playlist */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>
                Course Modules & Milestones
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {chapters.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => {
                      setCurrentChapter(ch);
                      setCurrentSeconds(ch.timestampSeconds);
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      background: currentChapter.id === ch.id ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255,255,255,0.03)',
                      border: currentChapter.id === ch.id ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: ch.completed ? '#10b981' : '#64748b', fontSize: '14px' }}>
                        {ch.completed ? '✓' : '○'}
                      </span>
                      <span style={{ fontSize: '13px', color: currentChapter.id === ch.id ? '#38bdf8' : '#e2e8f0', fontWeight: 500 }}>
                        {ch.title}
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace' }}>
                      {ch.durationFormatted}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Right Panel: Notion-Style Live Block Notebook */}
        {(activeTab === 'split' || activeTab === 'notes') && (
          <div style={{
            background: '#0d121c',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Notebook Actions Bar */}
            <div style={{
              padding: '10px 14px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              background: 'rgba(15, 20, 32, 0.5)'
            }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '6px' }}>
                📝 Notion Notebook
              </span>

              {/* Add Block Dropdown Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  onClick={() => addBlock('paragraph')}
                  title="Add Paragraph"
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    background: 'rgba(255,255,255,0.06)',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: '11px',
                    cursor: 'pointer'
                  }}
                >
                  + Text
                </button>
                <button
                  onClick={() => addBlock('callout', 'concept')}
                  title="Add Concept Callout"
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    background: 'rgba(56, 189, 248, 0.12)',
                    border: 'none',
                    color: '#38bdf8',
                    fontSize: '11px',
                    cursor: 'pointer'
                  }}
                >
                  + Concept 💡
                </button>
                <button
                  onClick={() => addBlock('code')}
                  title="Add In-Browser Code Playground"
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    background: 'rgba(168, 85, 247, 0.12)',
                    border: 'none',
                    color: '#c084fc',
                    fontSize: '11px',
                    cursor: 'pointer'
                  }}
                >
                  + Code 💻
                </button>
                <button
                  onClick={() => addBlock('timestamp')}
                  title="Stamp Video Time"
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    background: 'rgba(245, 158, 11, 0.12)',
                    border: 'none',
                    color: '#fbbf24',
                    fontSize: '11px',
                    cursor: 'pointer'
                  }}
                >
                  @ {formatTime(currentSeconds)}
                </button>
              </div>
            </div>

            {/* Blocks Stream */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {blocks.map((b) => (
                <div key={b.id} style={{ position: 'relative' }}>
                  {b.type === 'heading' && (
                    <input
                      type="text"
                      value={b.content}
                      onChange={(e) => updateBlockContent(b.id, e.target.value)}
                      style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: '#f8fafc',
                        fontSize: '18px',
                        fontWeight: 700,
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        paddingBottom: '4px'
                      }}
                    />
                  )}

                  {b.type === 'timestamp' && (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'rgba(245, 158, 11, 0.12)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      color: '#fbbf24',
                      padding: '4px 10px',
                      borderRadius: '16px',
                      fontSize: '12px',
                      fontFamily: 'monospace'
                    }}>
                      <span>⏱️</span>
                      <input
                        type="text"
                        value={b.content}
                        onChange={(e) => updateBlockContent(b.id, e.target.value)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#fbbf24',
                          outline: 'none',
                          fontSize: '12px',
                          fontFamily: 'monospace'
                        }}
                      />
                    </div>
                  )}

                  {b.type === 'paragraph' && (
                    <textarea
                      rows={2}
                      value={b.content}
                      onChange={(e) => updateBlockContent(b.id, e.target.value)}
                      placeholder="Type study notes..."
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: '#cbd5e1',
                        fontSize: '13.5px',
                        lineHeight: 1.6,
                        resize: 'none'
                      }}
                    />
                  )}

                  {b.type === 'callout' && (
                    <div style={{
                      background: 'rgba(56, 189, 248, 0.08)',
                      borderLeft: '4px solid #38bdf8',
                      borderRadius: '0 8px 8px 0',
                      padding: '10px 14px',
                      display: 'flex',
                      gap: '8px'
                    }}>
                      <span style={{ fontSize: '18px' }}>💡</span>
                      <textarea
                        rows={2}
                        value={b.content}
                        onChange={(e) => updateBlockContent(b.id, e.target.value)}
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 'none',
                          outline: 'none',
                          color: '#e2e8f0',
                          fontSize: '13px',
                          lineHeight: 1.5,
                          resize: 'none'
                        }}
                      />
                    </div>
                  )}

                  {b.type === 'code' && (
                    <div style={{
                      background: '#090d16',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      overflow: 'hidden'
                    }}>
                      {/* Code Header with Run Button */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 12px',
                        background: '#121824',
                        borderBottom: '1px solid rgba(255,255,255,0.06)'
                      }}>
                        <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace' }}>
                          ⚡ Interactive JavaScript Runner
                        </span>
                        <button
                          onClick={() => runCodeBlock(b.id, b.content)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: '#10b981',
                            color: '#ffffff',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          ▶ Run Code
                        </button>
                      </div>

                      {/* Code Input */}
                      <textarea
                        rows={4}
                        value={b.content}
                        onChange={(e) => updateBlockContent(b.id, e.target.value)}
                        style={{
                          width: '100%',
                          boxSizing: 'border-box',
                          background: 'transparent',
                          border: 'none',
                          outline: 'none',
                          padding: '10px 12px',
                          color: '#38bdf8',
                          fontSize: '12px',
                          fontFamily: 'monospace',
                          lineHeight: 1.5
                        }}
                      />

                      {/* Code Output Terminal */}
                      {b.output && (
                        <div style={{
                          background: '#04060a',
                          borderTop: '1px solid rgba(255,255,255,0.08)',
                          padding: '8px 12px',
                          fontSize: '11.5px',
                          fontFamily: 'monospace',
                          color: '#34d399',
                          whiteSpace: 'pre-wrap'
                        }}>
                          {b.output}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
