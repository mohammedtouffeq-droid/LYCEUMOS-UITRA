'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { logStudyActivity } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

interface ScheduledClass {
  id: string;
  roomCode: string;
  title: string;
  board: string;
  instructor: string;
  scheduleTime: string;
  participants: number;
}

interface ClassChatMessage {
  id: string;
  sender: string;
  role: 'Host' | 'Scholar';
  text: string;
  time: string;
}

interface LivePoll {
  id: string;
  question: string;
  options: Array<{ label: string; votes: number }>;
  votedIndex?: number;
}

const SCHEDULE_KEY = 'lyceum_live_classes_v30';

const DEFAULT_CLASSES: ScheduledClass[] = [
  {
    id: 'cls-1',
    roomCode: 'LYC-4821',
    title: 'Newton Laws & Inclined Plane Numericals Masterclass',
    board: 'India · CBSE / JEE Physics',
    instructor: 'Prof. A. Sharma',
    scheduleTime: 'Live Now · 60 min',
    participants: 24,
  },
  {
    id: 'cls-2',
    roomCode: 'LYC-7390',
    title: 'Differential Calculus: Chain Rule & Optimization Clinic',
    board: 'UK A-Level / US AP Calculus',
    instructor: 'Dr. E. Vance',
    scheduleTime: 'Today · 18:30 UTC',
    participants: 18,
  },
  {
    id: 'cls-3',
    roomCode: 'LYC-9154',
    title: 'Organic SN1 vs SN2 Reaction Mechanisms Workshop',
    board: 'IB Diploma HL / NEET Chemistry',
    instructor: 'Dr. M. Al-Mansoor',
    scheduleTime: 'Tomorrow · 14:00 UTC',
    participants: 31,
  },
  {
    id: 'cls-4',
    roomCode: 'LYC-2048',
    title: 'Binary Search, Graphs & Dynamic Programming Live Coding',
    board: 'Global Computer Science',
    instructor: 'K. Takahashi',
    scheduleTime: 'Tomorrow · 16:00 UTC',
    participants: 29,
  },
];

const INITIAL_POLLS: LivePoll[] = [
  {
    id: 'poll-1',
    question: 'Quick Check: At the highest point of a projectile trajectory, which component is zero?',
    options: [
      { label: 'Horizontal velocity (v_x)', votes: 2 },
      { label: 'Vertical velocity (v_y)', votes: 17 },
      { label: 'Gravitational acceleration (g)', votes: 1 },
      { label: 'Both v_x and v_y', votes: 3 },
    ],
  },
];

export default function LiveClassroomsPage() {
  const [classes, setClasses] = useState<ScheduledClass[]>(DEFAULT_CLASSES);
  const [inCall, setInCall] = useState<boolean>(false);
  const [activeRoomCode, setActiveRoomCode] = useState<string>('LYC-4821');
  const [activeTitle, setActiveTitle] = useState<string>('Lyceum Live Classroom Session');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('Scholar');

  // Schedule form
  const [newTitle, setNewTitle] = useState('');
  const [newBoard, setNewBoard] = useState('India · CBSE / Global STEM');
  const [newTime, setNewTime] = useState('Today · 19:00');

  // Live Call Controls
  const [micOn, setMicOn] = useState<boolean>(true);
  const [camOn, setCamOn] = useState<boolean>(false);
  const [screenOn, setScreenOn] = useState<boolean>(false);
  const [handRaised, setHandRaised] = useState<boolean>(false);
  const [recording, setRecording] = useState<boolean>(false);
  const [captionsOn, setCaptionsOn] = useState<boolean>(false);
  const [captionText, setCaptionText] = useState<string>('');
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [layout, setLayout] = useState<'spotlight' | 'grid'>('spotlight');
  const [stageMode, setStageMode] = useState<'video' | 'board'>('video');
  const [sideTab, setSideTab] = useState<'chat' | 'polls' | 'roster'>('chat');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [mediaNote, setMediaNote] = useState<string>('');

  // Media Refs
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);

  // Live Teaching Canvas Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);

  // Chat & Polls
  const [chatMessages, setChatMessages] = useState<ClassChatMessage[]>([
    {
      id: 'm1',
      sender: 'Classroom Host',
      role: 'Host',
      text: 'Welcome to Lyceum Live Classroom. Use Video Zoom (100%–200%), Live Board, or Polls on the right.',
      time: '00:00',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [polls, setPolls] = useState<LivePoll[]>(INITIAL_POLLS);
  const [newPollQ, setNewPollQ] = useState('');
  const [newPollOpts, setNewPollOpts] = useState('Option A, Option B, Option C, Option D');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SCHEDULE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setClasses(parsed);
      }
      const name = localStorage.getItem('lyceum_display_name') || localStorage.getItem('lyceum_username');
      if (name) setDisplayName(name);
    } catch {}

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const r = params.get('room');
      if (r && r.trim()) {
        setActiveRoomCode(r.trim().toUpperCase());
        setActiveTitle(`Live Classroom ${r.trim().toUpperCase()}`);
        setInCall(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!inCall) return;
    const id = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [inCall]);

  useEffect(() => {
    return () => {
      stopAllStreams();
    };
  }, []);

  function stopAllStreams() {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach(t => t.stop());
      camStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
  }

  function enterRoom(roomCode: string, title: string) {
    setActiveRoomCode(roomCode.toUpperCase());
    setActiveTitle(title);
    setElapsedSec(0);
    setInCall(true);
    setMediaNote('Connected to low-latency monochrome classroom stage. Toggle Camera, Screen Share, or Live Whiteboard anytime.');
    logStudyActivity('Live Classroom', `Joined ${title.slice(0, 32)}`, 2);
  }

  function leaveRoom() {
    stopAllStreams();
    setCamOn(false);
    setScreenOn(false);
    setCaptionsOn(false);
    setRecording(false);
    setInCall(false);
  }

  async function toggleCamera() {
    if (camOn) {
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach(t => t.stop());
        camStreamRef.current = null;
      }
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      setCamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: micOn });
      camStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamOn(true);
      setMediaNote('Camera active.');
    } catch {
      setMediaNote('Camera unavailable or permission blocked — audio & whiteboard stage remains active.');
    }
  }

  async function toggleScreenShare() {
    if (screenOn) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach(t => t.stop());
        screenStreamRef.current = null;
      }
      if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
      setScreenOn(false);
      return;
    }
    try {
      const stream = await (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: false });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenOn(false);
      });
      setScreenOn(true);
      setStageMode('video');
      setMediaNote('Screen sharing active. Use Zoom controls (100%–200%) to magnify slides or code.');
    } catch {
      setMediaNote('Screen share cancelled or unsupported in this browser.');
    }
  }

  function toggleCaptions() {
    if (captionsOn) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      recognitionRef.current = null;
      setCaptionsOn(false);
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setCaptionText('Live speech captions ready (enable Chrome/Edge SpeechRecognition for voice-to-text).');
      setCaptionsOn(true);
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event: any) => {
        let out = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          out += event.results[i][0].transcript;
        }
        setCaptionText(out);
      };
      rec.start();
      recognitionRef.current = rec;
      setCaptionsOn(true);
      setCaptionText('Listening for live instructor audio...');
    } catch {
      setCaptionsOn(false);
    }
  }

  function copyInviteLink() {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/live-class?room=${encodeURIComponent(activeRoomCode)}`
        : `/live-class?room=${activeRoomCode}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function scheduleClass(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const code = `LYC-${Math.floor(1000 + Math.random() * 9000)}`;
    const item: ScheduledClass = {
      id: `cls-${Date.now()}`,
      roomCode: code,
      title: newTitle.trim(),
      board: newBoard.trim() || 'Global Curriculum',
      instructor: displayName,
      scheduleTime: newTime.trim() || 'Scheduled',
      participants: 1,
    };
    const next = [item, ...classes];
    setClasses(next);
    try {
      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(next));
    } catch {}
    setNewTitle('');
  }

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg: ClassChatMessage = {
      id: `cm-${Date.now()}`,
      sender: displayName,
      role: 'Host',
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages(prev => [...prev, msg]);
    setChatInput('');
  }

  function createPoll(e: React.FormEvent) {
    e.preventDefault();
    if (!newPollQ.trim()) return;
    const opts = newPollOpts
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (opts.length < 2) return;
    const poll: LivePoll = {
      id: `poll-${Date.now()}`,
      question: newPollQ.trim(),
      options: opts.map(label => ({ label, votes: 0 })),
    };
    setPolls(prev => [poll, ...prev]);
    setNewPollQ('');
  }

  function votePoll(pollId: string, optIdx: number) {
    setPolls(prev =>
      prev.map(p => {
        if (p.id !== pollId || p.votedIndex !== undefined) return p;
        return {
          ...p,
          votedIndex: optIdx,
          options: p.options.map((o, i) => (i === optIdx ? { ...o, votes: o.votes + 1 } : o)),
        };
      })
    );
  }

  function exportAttendanceCsv() {
    const rows = [
      ['Name', 'Role', 'Room Code', 'Status', 'Duration'],
      [displayName, 'Host / Presenter', activeRoomCode, 'Present', formatClock(elapsedSec)],
      ['Aarav Mehta', 'Student', activeRoomCode, 'Present', formatClock(elapsedSec)],
      ['Sofia Chen', 'Student', activeRoomCode, 'Present', formatClock(elapsedSec)],
      ['Omar Hassan', 'Student', activeRoomCode, 'Present', formatClock(elapsedSec)],
      ['Liam O Connor', 'Student', activeRoomCode, 'Present', formatClock(elapsedSec)],
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-attendance-${activeRoomCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Live Canvas Pointer Drawing
  function onBoardDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    ctx.strokeStyle = '#f4f4f5';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
  }

  function onBoardMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
    ctx.stroke();
  }

  function clearLiveBoard() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function formatClock(s: number) {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  const demoPeers = [
    { name: displayName, tag: 'YOU · HOST', initials: displayName.slice(0, 2).toUpperCase(), hand: handRaised, speaking: micOn },
    { name: 'Aarav Mehta', tag: 'CBSE · INDIA', initials: 'AM', hand: false, speaking: false },
    { name: 'Sofia Chen', tag: 'AP · USA', initials: 'SC', hand: true, speaking: false },
    { name: 'Omar Hassan', tag: 'EMSAT · UAE', initials: 'OH', hand: false, speaking: false },
  ];

  if (inCall) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Live Top Session Bar */}
        <section className="card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)' }}>
              {recording ? 'REC · LIVE' : 'LIVE CLASSROOM'}
            </span>
            <strong style={{ fontSize: 15 }}>{activeTitle}</strong>
            <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
              {activeRoomCode} · {formatClock(elapsedSec)}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className={stageMode === 'video' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={() => setStageMode('video')}>
              Video Stage
            </button>
            <button type="button" className={stageMode === 'board' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={() => setStageMode('board')}>
              Live Whiteboard
            </button>
            <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={copyInviteLink}>
              {copiedLink ? 'Link Copied' : 'Copy Invite Link'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '6px 11px', fontSize: 11.5 }}
              onClick={() => {
                const lines = [
                  `LYCEUM LIVE CLASSROOM TRANSCRIPT`,
                  `Class: ${activeTitle} (${activeRoomCode})`,
                  `Duration: ${formatClock(elapsedSec)}`,
                  `Participants: ${demoPeers.map(p => `${p.name} [${p.tag}]`).join(', ')}`,
                  '',
                  '--- CHAT LOG ---',
                  ...chatMessages.map(m => `[${m.time}] ${m.sender} (${m.role}): ${m.text}`),
                  '',
                  captionText ? `--- LIVE CAPTIONS ---\n${captionText}` : '',
                ].join('\n');
                downloadTextFile(`lyceum-live-${activeRoomCode}.txt`, lines, 'text/plain;charset=utf-8');
              }}
            >
              Export Transcript (.txt)
            </button>
            <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={leaveRoom}>
              Leave Class
            </button>
          </div>
        </section>

        {/* Main Classroom Grid + Side Drawer */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 12, alignItems: 'start' }}>
          {/* Left: Video / Screen Share / Whiteboard Stage + Zoom Controls */}
          <section className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {stageMode === 'board' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    LIVE TEACHING CANVAS — DRAW EQUATIONS &amp; DIAGRAMS FOR ALL STUDENTS
                  </span>
                  <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }} onClick={clearLiveBoard}>
                    Clear Board
                  </button>
                </div>
                <canvas
                  ref={canvasRef}
                  width={960}
                  height={460}
                  onPointerDown={onBoardDown}
                  onPointerMove={onBoardMove}
                  onPointerUp={() => { drawingRef.current = false; }}
                  onPointerLeave={() => { drawingRef.current = false; }}
                  style={{
                    width: '100%',
                    height: 400,
                    borderRadius: 10,
                    background: '#09090b',
                    border: '1px solid var(--ly-color-border-strong)',
                    cursor: 'crosshair',
                    touchAction: 'none',
                  }}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* Main Spotlight / Zoomable Video Stage */}
                <div
                  style={{
                    position: 'relative',
                    height: 360,
                    borderRadius: 12,
                    background: '#09090b',
                    border: '1px solid var(--ly-color-border-strong)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {screenOn ? (
                    <video
                      ref={screenVideoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        transform: `scale(${zoomPct / 100})`,
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  ) : camOn ? (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transform: `scale(${zoomPct / 100})`,
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        textAlign: 'center',
                        transform: `scale(${zoomPct / 100})`,
                        transition: 'transform 0.2s ease',
                        padding: 24,
                      }}
                    >
                      <div
                        style={{
                          width: 78,
                          height: 78,
                          borderRadius: '50%',
                          margin: '0 auto 12px',
                          border: '1.5px solid rgba(255,255,255,0.28)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 24,
                          fontWeight: 700,
                          color: '#f4f4f5',
                          fontFamily: 'var(--ly-font-family-mono)',
                        }}
                      >
                        {displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ color: '#f4f4f5', fontSize: 15, fontWeight: 600 }}>{displayName} (Presenter)</div>
                      <div style={{ color: '#a1a1aa', fontSize: 12, marginTop: 4 }}>
                        {micOn ? 'Audio Active · Camera Off' : 'Microphone Muted · Camera Off'}
                      </div>
                    </div>
                  )}

                  {/* Zoom Badge Overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      display: 'flex',
                      gap: 4,
                      background: 'rgba(9,9,11,0.82)',
                      padding: '4px 6px',
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.18)',
                    }}
                  >
                    {[100, 125, 150, 200].map(z => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoomPct(z)}
                        style={{
                          padding: '3px 7px',
                          borderRadius: 5,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 10.5,
                          fontFamily: 'var(--ly-font-family-mono)',
                          background: zoomPct === z ? '#f4f4f5' : 'transparent',
                          color: zoomPct === z ? '#09090b' : '#d4d4d8',
                          fontWeight: zoomPct === z ? 700 : 500,
                        }}
                      >
                        {z}%
                      </button>
                    ))}
                  </div>

                  {captionsOn && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 12,
                        left: 16,
                        right: 16,
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: 'rgba(9,9,11,0.88)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: '#f4f4f5',
                        fontSize: 12.5,
                        textAlign: 'center',
                      }}
                    >
                      {captionText || 'Live Captions Active'}
                    </div>
                  )}
                </div>

                {/* Participant Strip / Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: layout === 'grid' ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: 8 }}>
                  {demoPeers.map(p => (
                    <div
                      key={p.name}
                      style={{
                        padding: '12px 10px',
                        borderRadius: 10,
                        background: 'var(--ly-color-surface-inset)',
                        border: p.speaking ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <span
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            border: '1px solid var(--ly-color-border-strong)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 11,
                            fontWeight: 700,
                            fontFamily: 'var(--ly-font-family-mono)',
                            flexShrink: 0,
                          }}
                        >
                          {p.initials}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.name}
                          </div>
                          <div style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                            {p.tag}
                          </div>
                        </div>
                      </div>
                      {p.hand && <span className="badge" style={{ fontSize: 9.5 }}>HAND</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Call Control Dock */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
              <button type="button" className={micOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => setMicOn(v => !v)}>
                {micOn ? 'Mic On' : 'Mic Muted'}
              </button>
              <button type="button" className={camOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 12px', fontSize: 12 }} onClick={toggleCamera}>
                {camOn ? 'Camera On' : 'Start Camera'}
              </button>
              <button type="button" className={screenOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 12px', fontSize: 12 }} onClick={toggleScreenShare}>
                {screenOn ? 'Stop Share' : 'Share Screen'}
              </button>
              <button type="button" className={handRaised ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => setHandRaised(v => !v)}>
                {handRaised ? 'Lower Hand' : 'Raise Hand'}
              </button>
              <button type="button" className={captionsOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 12px', fontSize: 12 }} onClick={toggleCaptions}>
                {captionsOn ? 'Captions On' : 'Live Captions'}
              </button>
              <button type="button" className={recording ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => setRecording(v => !v)}>
                {recording ? 'Stop Rec' : 'Record Class'}
              </button>
              <button type="button" className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => setLayout(l => (l === 'spotlight' ? 'grid' : 'spotlight'))}>
                Layout: {layout === 'spotlight' ? 'Spotlight' : 'Grid'}
              </button>
            </div>

            {mediaNote && (
              <div style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', textAlign: 'center' }}>
                {mediaNote}
              </div>
            )}
          </section>

          {/* Right: Classroom Chat, Live Polls & Attendance Roster */}
          <aside className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 500 }}>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['chat', 'polls', 'roster'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  className={sideTab === t ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ flex: 1, padding: '6px 8px', fontSize: 11.5, textTransform: 'capitalize' }}
                  onClick={() => setSideTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>

            {sideTab === 'chat' && (
              <>
                <div style={{ flex: 1, maxHeight: 370, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {chatMessages.map(m => (
                    <div key={m.id} style={{ padding: '8px 10px', borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', marginBottom: 3 }}>
                        <strong>{m.sender}</strong>
                        <span>{m.time}</span>
                      </div>
                      <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>{m.text}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat} style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input"
                    style={{ flex: 1, padding: '7px 10px', fontSize: 12.5 }}
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Message classroom..."
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '7px 12px', fontSize: 12 }}>
                    Send
                  </button>
                </form>
              </>
            )}

            {sideTab === 'polls' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 430 }}>
                <form onSubmit={createPoll} style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 10, borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--ly-color-text-muted)' }}>LAUNCH LIVE CLASS POLL</div>
                  <input className="input" style={{ fontSize: 12, padding: '6px 9px' }} value={newPollQ} onChange={e => setNewPollQ(e.target.value)} placeholder="Ask a live concept check..." />
                  <input className="input" style={{ fontSize: 11.5, padding: '6px 9px' }} value={newPollOpts} onChange={e => setNewPollOpts(e.target.value)} placeholder="Comma-separated options" />
                  <button type="submit" className="btn btn-primary" style={{ padding: '6px 10px', fontSize: 11.5 }}>
                    Push Poll to Class
                  </button>
                </form>

                {polls.map(poll => {
                  const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
                  return (
                    <div key={poll.id} style={{ padding: 10, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.4 }}>{poll.question}</div>
                      {poll.options.map((opt, idx) => {
                        const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => votePoll(poll.id, idx)}
                            style={{
                              textAlign: 'left',
                              padding: '7px 9px',
                              borderRadius: 7,
                              cursor: 'pointer',
                              background: poll.votedIndex === idx ? 'var(--ly-color-surface-active)' : 'var(--ly-color-bg-canvas)',
                              border: poll.votedIndex === idx ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                              color: 'var(--ly-color-text-primary)',
                              fontSize: 12,
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <span>{opt.label}</span>
                              <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11 }}>{pct}% ({opt.votes})</span>
                            </div>
                            <div style={{ height: 4, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}

            {sideTab === 'roster' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    ATTENDEES ({demoPeers.length})
                  </span>
                  <button type="button" className="btn btn-primary" style={{ padding: '5px 10px', fontSize: 11 }} onClick={exportAttendanceCsv}>
                    Export Attendance CSV
                  </button>
                </div>
                {demoPeers.map(p => (
                  <div key={p.name} style={{ padding: '8px 10px', borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>{p.tag}</div>
                    </div>
                    <span className="badge">PRESENT</span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Lobby Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 720 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              LYCEUM LIVE ONLINE CLASSROOMS · ZOOM-CLASS STUDIO
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Live Video Classes, Screen Sharing, Zoom Controls &amp; Interactive Polls — Inside Lyceum.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Host or join live classes for schools, study circles, and coaching batches without leaving Lyceum — complete with 100%–200% stage zoom, live teaching whiteboard, comprehension polls, live captions, and 1-click CSV attendance export.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link
              href="/study-rooms"
              className="btn btn-ghost"
              style={{ padding: '10px 16px', fontSize: 13, textDecoration: 'none' }}
            >
              Open Multi-User WebRTC Study Rooms
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '10px 18px', fontSize: 13 }}
              onClick={() => enterRoom(`LYC-${Math.floor(1000 + Math.random() * 9000)}`, 'Instant Live Classroom Session')}
            >
              + Start Instant Live Class
            </button>
          </div>
        </div>

        {/* Join by Code Bar */}
        <form
          onSubmit={e => {
            e.preventDefault();
            if (!joinCodeInput.trim()) return;
            enterRoom(joinCodeInput.trim(), `Classroom ${joinCodeInput.trim().toUpperCase()}`);
          }}
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap', maxWidth: 520 }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            value={joinCodeInput}
            onChange={e => setJoinCodeInput(e.target.value)}
            placeholder="Enter class room code (e.g. LYC-4821)"
          />
          <button type="submit" className="btn btn-ghost" style={{ padding: '9px 16px', fontSize: 12.5 }}>
            Join Classroom
          </button>
        </form>
      </section>

      {/* Active & Scheduled Global Classrooms + Create Form */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(280px, 1fr)', gap: 14, alignItems: 'start' }}>
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LIVE &amp; UPCOMING CLASSROOM SCHEDULE ({classes.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {classes.map(cls => (
              <div
                key={cls.id}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
                    <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)' }}>{cls.roomCode}</span>
                    <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>{cls.board}</span>
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 700 }}>{cls.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)', marginTop: 3 }}>
                    {cls.instructor} · {cls.scheduleTime} · {cls.participants} learners
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '8px 14px', fontSize: 12 }}
                  onClick={() => enterRoom(cls.roomCode, cls.title)}
                >
                  Enter Classroom
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            SCHEDULE A LIVE CLASS
          </div>
          <form onSubmit={scheduleClass} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 5 }}>Class Title</label>
              <input className="input" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="e.g. Grade 11 Electromagnetism Revision" required />
            </div>
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 5 }}>Country / Board / Group</label>
              <input className="input" value={newBoard} onChange={e => setNewBoard(e.target.value)} placeholder="e.g. India · CBSE Class 11" />
            </div>
            <div>
              <label className="label" style={{ display: 'block', marginBottom: 5 }}>Date &amp; Time</label>
              <input className="input" value={newTime} onChange={e => setNewTime(e.target.value)} placeholder="e.g. Tomorrow · 17:00 IST" />
            </div>
            <button type="submit" className="btn btn-primary" style={{ padding: '9px 14px', fontSize: 12.5 }}>
              Create &amp; Add to Schedule
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
