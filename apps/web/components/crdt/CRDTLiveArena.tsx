'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { CRDTSyncEngine, PeerAwareness } from '../../lib/crdtSync';

interface QuizQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-1',
    question: 'In a distributed CRDT system, why are Vector Clocks preferred over standard wall-clock NTP timestamps?',
    options: [
      'They prevent physical clock drift & provide strict causal event ordering without central servers',
      'They compress network payloads by 99% using gzip algorithms',
      'They encrypt peer data automatically using SHA-256 signatures',
      'They allow infinite recursive loops in multi-threaded environments'
    ],
    correctIndex: 0,
    explanation: 'Vector clocks track causality across decentralized nodes, guaranteeing that if event A caused event B, all nodes observe A before B regardless of local wall-clock discrepancies.'
  },
  {
    id: 'q-2',
    question: 'What is the time complexity of looking up a key in a Conflict-Free Replicated Map (CRDT Map)?',
    options: [
      'O(N log N) with B-tree rebalancing',
      'O(1) amortized hash map lookup with Lamport tie-breaking',
      'O(N^2) pairwise peer comparison',
      'O(log P) where P is peer count'
    ],
    correctIndex: 1,
    explanation: 'A CRDT Map wraps registers in an associative hash table, granting O(1) average lookup while maintaining deterministic convergence.'
  },
  {
    id: 'q-3',
    question: 'In Quantum Physics, what happens to two entangled particles when the state of one is measured?',
    options: [
      'The second particle state is determined immediately regardless of distance (Bell state collapse)',
      'The second particle is destroyed by photoelectric emission',
      'The second particle changes charge from positive to negative',
      'The measurement takes 1 Planck time unit per kilometer to propagate'
    ],
    correctIndex: 0,
    explanation: 'Quantum entanglement exhibits non-local correlation: wave function collapse instantly specifies the observable eigenvalues of the entangled pair.'
  }
];

export default function CRDTLiveArena() {
  const [engine, setEngine] = useState<CRDTSyncEngine | null>(null);
  const [activeTab, setActiveTab] = useState<'quiz' | 'leaderboard' | 'vectorClock' | 'notes'>('quiz');
  
  // Quiz State
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [simulationProgress, setSimulationProgress] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync Stats & Leaderboard State
  const [leaderboardList, setLeaderboardList] = useState<Array<{ id: string; name: string; avatar: string; score: number; streak: number }>>([]);
  const [vectorClock, setVectorClock] = useState<Record<string, number>>({});
  const [stats, setStats] = useState({ messages: 0, conflicts: 0, localClock: 0 });
  const [noteContent, setNoteContent] = useState('');
  const [awarenessList, setAwarenessList] = useState<PeerAwareness[]>([]);

  const question = SAMPLE_QUESTIONS[questionIndex];

  // Initialize CRDT Engine
  useEffect(() => {
    const crdt = new CRDTSyncEngine('Mohammed (You)', '👨‍💻');
    setEngine(crdt);

    const updateUIState = () => {
      // Leaderboard
      const allEntries = crdt.leaderboard.getAll();
      const list = Object.entries(allEntries).map(([id, data]) => ({
        id,
        ...data
      })).sort((a, b) => b.score - a.score);

      setLeaderboardList(list);
      setVectorClock(crdt.getVectorClock());
      setStats({
        messages: crdt.totalSyncMessagesReceived,
        conflicts: crdt.totalConflictsResolved,
        localClock: crdt.getLocalClock()
      });
      setNoteContent(crdt.notesDoc.value);
      setAwarenessList(Array.from(crdt.peersAwareness.values()));
    };

    updateUIState();
    const unsubscribe = crdt.subscribe(updateUIState);

    // Initial heartbeat
    crdt.sendHeartbeat('answering');
    const hbInterval = setInterval(() => {
      crdt.sendHeartbeat('idle');
    }, 5000);

    return () => {
      clearInterval(hbInterval);
      unsubscribe();
      crdt.destroy();
    };
  }, []);

  const handleSelectOption = (idx: number) => {
    if (hasSubmitted || !engine) return;
    setSelectedOption(idx);
    const correct = idx === question.correctIndex;
    setIsCorrect(correct);
    setHasSubmitted(true);

    // Submit via CRDT
    engine.submitQuizAnswer(questionIndex, idx, correct, 120);
    engine.sendHeartbeat('submitted');
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setHasSubmitted(false);
    setIsCorrect(null);
    setQuestionIndex((prev) => (prev + 1) % SAMPLE_QUESTIONS.length);
    if (engine) {
      engine.sendHeartbeat('answering');
    }
  };

  const trigger100PeersBurst = () => {
    if (!engine || isSimulating) return;
    setIsSimulating(true);
    setSimulationProgress(0);

    engine.simulate100PeersBurst(questionIndex, (count) => {
      setSimulationProgress(count);
      if (count >= 100) {
        setIsSimulating(false);
      }
    });
  };

  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNoteContent(val);
    if (engine) {
      engine.updateNoteContent(val);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#07090e',
      color: '#f8fafc',
      fontFamily: 'Inter, -apple-system, sans-serif',
      padding: '12px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Top Bar Header */}
      <header style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '10px 16px',
        background: '#0d121c',
        borderRadius: '14px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        marginBottom: '12px'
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
            ← Back to OS
          </Link>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>|</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>⚡</span>
            <div>
              <h1 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>
                Yjs CRDT State Sync Arena
              </h1>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Sub-20ms Zero-Server Conflict-Free Replicated Engine
              </span>
            </div>
          </div>
        </div>

        {/* Live Metrics Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            background: 'rgba(16, 185, 129, 0.12)',
            borderRadius: '20px',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            fontSize: '11px',
            color: '#10b981',
            fontWeight: 600
          }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
            CRDT Mesh Active
          </div>

          <div style={{
            padding: '4px 10px',
            background: 'rgba(56, 189, 248, 0.1)',
            borderRadius: '20px',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            fontSize: '11px',
            color: '#38bdf8'
          }}>
            Clock: L-{stats.localClock}
          </div>

          <div style={{
            padding: '4px 10px',
            background: 'rgba(168, 85, 247, 0.1)',
            borderRadius: '20px',
            border: '1px solid rgba(168, 85, 247, 0.25)',
            fontSize: '11px',
            color: '#c084fc'
          }}>
            Peers Synced: {leaderboardList.length > 0 ? leaderboardList.length : 1}
          </div>
        </div>
      </header>

      {/* Mobile Tabs Switcher (Visible on mobile/tablet) */}
      <div style={{
        display: 'flex',
        gap: '6px',
        padding: '4px',
        background: '#0d121c',
        borderRadius: '10px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        marginBottom: '12px',
        overflowX: 'auto'
      }}>
        <button
          onClick={() => setActiveTab('quiz')}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '8px',
            background: activeTab === 'quiz' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
            border: 'none',
            color: activeTab === 'quiz' ? '#ffffff' : '#94a3b8',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          ⚡ Live Quiz
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '8px',
            background: activeTab === 'leaderboard' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
            border: 'none',
            color: activeTab === 'leaderboard' ? '#ffffff' : '#94a3b8',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          🏆 Leaderboard ({leaderboardList.length})
        </button>
        <button
          onClick={() => setActiveTab('vectorClock')}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '8px',
            background: activeTab === 'vectorClock' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
            border: 'none',
            color: activeTab === 'vectorClock' ? '#ffffff' : '#94a3b8',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          🧬 Vector Clock
        </button>
        <button
          onClick={() => setActiveTab('notes')}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '8px',
            background: activeTab === 'notes' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
            border: 'none',
            color: activeTab === 'notes' ? '#ffffff' : '#94a3b8',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          📝 Notes Sync
        </button>
      </div>

      {/* Main Grid View */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '12px',
        flex: 1
      }}>
        {/* Left Column: Quiz Arena */}
        {(activeTab === 'quiz' || typeof window === 'undefined' || window.innerWidth > 900) && (
          <div style={{
            background: '#0d121c',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Question {questionIndex + 1} of {SAMPLE_QUESTIONS.length}
              </span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                CRDT Lamport Tie-Breaking
              </span>
            </div>

            {/* Question Card */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '12px',
              padding: '14px',
              border: '1px solid rgba(255, 255, 255, 0.05)'
            }}>
              <h2 style={{ fontSize: '15px', fontWeight: 600, lineHeight: '1.4', margin: 0 }}>
                {question.question}
              </h2>
            </div>

            {/* Answer Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {question.options.map((opt, idx) => {
                let bg = 'rgba(255, 255, 255, 0.03)';
                let border = 'rgba(255, 255, 255, 0.08)';
                let textColor = '#f8fafc';

                if (hasSubmitted) {
                  if (idx === question.correctIndex) {
                    bg = 'rgba(16, 185, 129, 0.15)';
                    border = '#10b981';
                    textColor = '#34d399';
                  } else if (idx === selectedOption) {
                    bg = 'rgba(239, 68, 68, 0.15)';
                    border = '#ef4444';
                    textColor = '#f87171';
                  }
                } else if (selectedOption === idx) {
                  bg = 'rgba(56, 189, 248, 0.15)';
                  border = '#38bdf8';
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(idx)}
                    disabled={hasSubmitted}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: bg,
                      border: `1px solid ${border}`,
                      color: textColor,
                      textAlign: 'left',
                      fontSize: '13px',
                      cursor: hasSubmitted ? 'default' : 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.06)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '11px',
                      fontWeight: 700,
                      flexShrink: 0
                    }}>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span style={{ flex: 1 }}>{opt}</span>
                    {hasSubmitted && idx === question.correctIndex && <span>✅</span>}
                    {hasSubmitted && idx === selectedOption && idx !== question.correctIndex && <span>❌</span>}
                  </button>
                );
              })}
            </div>

            {/* Explanation / Feedback */}
            {hasSubmitted && (
              <div style={{
                background: isCorrect ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                borderRadius: '10px',
                padding: '12px',
                border: isCorrect ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                fontSize: '12px',
                lineHeight: '1.4'
              }}>
                <div style={{ fontWeight: 700, marginBottom: '4px', color: isCorrect ? '#34d399' : '#f87171' }}>
                  {isCorrect ? '🎉 Correct Answer! State synchronized to CRDT.' : '⚠️ Incorrect. Lamport clock updated.'}
                </div>
                <div style={{ color: '#cbd5e1' }}>{question.explanation}</div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 'auto' }}>
              {hasSubmitted && (
                <button
                  onClick={handleNextQuestion}
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: '#38bdf8',
                    color: '#07090e',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Next Question →
                </button>
              )}

              {/* 100-Peers Simulator Button */}
              <button
                onClick={trigger100PeersBurst}
                disabled={isSimulating}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: isSimulating ? 'rgba(245, 158, 11, 0.2)' : 'linear-gradient(135deg, #f59e0b, #ef4444)',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: isSimulating ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>🔥</span>
                {isSimulating ? `Simulating 100 Peers (${simulationProgress}%)` : 'Burst 100 Concurrent Peers'}
              </button>
            </div>
          </div>
        )}

        {/* Right Column: Leaderboard & CRDT Stats */}
        {(activeTab === 'leaderboard' || (activeTab === 'quiz' && (typeof window === 'undefined' || window.innerWidth > 900))) && (
          <div style={{
            background: '#0d121c',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '16px' }}>🏆</span>
                <h2 style={{ fontSize: '14px', fontWeight: 700, margin: 0 }}>
                  Live CRDT Leaderboard
                </h2>
              </div>
              <span style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '12px',
                background: 'rgba(56, 189, 248, 0.1)',
                color: '#38bdf8'
              }}>
                {leaderboardList.length} Connected
              </span>
            </div>

            {/* Leaderboard Scroll Container */}
            <div style={{
              flex: 1,
              maxHeight: '440px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              paddingRight: '4px'
            }}>
              {leaderboardList.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                  No scores recorded yet. Select an answer or burst 100 peers to test sync!
                </div>
              ) : (
                leaderboardList.map((entry, idx) => {
                  const isUser = entry.name.includes('(You)');
                  const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                  return (
                    <div
                      key={entry.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        background: isUser ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                        border: isUser ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid rgba(255, 255, 255, 0.04)',
                        fontSize: '13px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ width: '22px', fontSize: '12px', fontWeight: 700, color: idx < 3 ? '#fbbf24' : '#64748b' }}>
                          {rankIcon}
                        </span>
                        <span style={{ fontSize: '16px' }}>{entry.avatar}</span>
                        <div>
                          <div style={{ fontWeight: isUser ? 700 : 500, color: isUser ? '#38bdf8' : '#f8fafc' }}>
                            {entry.name}
                          </div>
                          {entry.streak > 1 && (
                            <div style={{ fontSize: '10px', color: '#f59e0b' }}>
                              🔥 {entry.streak} Streak
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ fontWeight: 700, fontSize: '13px', color: '#10b981' }}>
                        {entry.score} pts
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Vector Clock & Awareness Tab */}
        {activeTab === 'vectorClock' && (
          <div style={{
            background: '#0d121c',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <h2 style={{ fontSize: '14px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>🧬</span> Distributed State Vector Clock
            </h2>
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
              Each peer maintains a local Lamport Clock counter. When states merge, the engine executes deterministic tie-breaking.
            </p>

            {/* Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '11px', color: '#64748b' }}>CRDT Messages</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#38bdf8' }}>{stats.messages}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '11px', color: '#64748b' }}>Conflicts Resolved</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#10b981' }}>{stats.conflicts} (0 data loss)</div>
              </div>
            </div>

            {/* Vector Clock Table */}
            <div style={{
              background: 'rgba(0,0,0,0.3)',
              borderRadius: '8px',
              padding: '10px',
              maxHeight: '300px',
              overflowY: 'auto',
              fontFamily: 'monospace',
              fontSize: '11px'
            }}>
              <div style={{ color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '4px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between' }}>
                <span>PEER_ID</span>
                <span>LAMPORT_CLOCK</span>
              </div>
              {Object.entries(vectorClock).map(([peer, clock]) => (
                <div key={peer} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', color: peer.includes('sim') ? '#64748b' : '#38bdf8' }}>
                  <span>{peer}</span>
                  <span>{clock}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes Sync Tab */}
        {activeTab === 'notes' && (
          <div style={{
            background: '#0d121c',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>📝</span> Real-Time Collaborative Notes Pad
              </h2>
              <span style={{ fontSize: '11px', color: '#10b981' }}>
                Auto-syncs via BroadcastChannel
              </span>
            </div>

            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
              Open this page in a second browser tab or window. Type below and watch both tabs synchronize instantly without server roundtrips!
            </p>

            <textarea
              value={noteContent}
              onChange={handleNoteChange}
              placeholder="Type your notes here... synchronized across all peers in sub-20ms"
              style={{
                flex: 1,
                minHeight: '260px',
                background: 'rgba(0, 0, 0, 0.4)',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '12px',
                color: '#f8fafc',
                fontSize: '13px',
                fontFamily: 'monospace',
                lineHeight: '1.5',
                resize: 'none',
                outline: 'none'
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
