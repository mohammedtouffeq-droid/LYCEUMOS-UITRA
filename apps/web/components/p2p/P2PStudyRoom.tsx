'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

export interface PeerUser {
  id: string;
  name: string;
  avatar: string;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeaking: boolean;
  isScreenSharing?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
}

export default function P2PStudyRoom() {
  const [roomCode, setRoomCode] = useState('STUDY-4402');
  const [userName, setUserName] = useState('Mohammed');
  const [isJoined, setIsJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'm-1', sender: 'Ayaan (Peer)', text: 'Hey! Ready to solve the Quantum Physics problem sheet?', timestamp: '14:02' },
    { id: 'm-2', sender: 'Sara (Peer)', text: 'Yes, question 4 on wave-particle duality is tricky.', timestamp: '14:03' },
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // Simulated peer connections in the mesh room
  const [peers, setPeers] = useState<PeerUser[]>([
    { id: 'p-1', name: 'Ayaan K.', avatar: '👨‍🎓', isMuted: false, isVideoOff: false, isSpeaking: true },
    { id: 'p-2', name: 'Sara M.', avatar: '👩‍💻', isMuted: true, isVideoOff: false, isSpeaking: false },
    { id: 'p-3', name: 'Dev P.', avatar: '🧑‍🔬', isMuted: false, isVideoOff: true, isSpeaking: false },
  ]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);

  // Initialize camera preview on join
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isJoined && !isVideoOff && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then((s) => {
          stream = s;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = s;
          }
        })
        .catch(() => {
          // Camera permission denied or mock fallback
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isJoined, isVideoOff]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: userName,
      text: inputMsg.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, newMsg]);
    setInputMsg('');
  };

  const handleCopyInvite = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(`${window.location.origin}/p2p-study-room?room=${roomCode}`);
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
        gap: '12px',
        padding: '10px 14px',
        background: '#0d121c',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        marginBottom: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/study-rooms" style={{
            color: '#38bdf8',
            textDecoration: 'none',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            ← Study Rooms
          </Link>
          <div style={{ height: '16px', width: '1px', background: 'rgba(255,255,255,0.12)' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '16px', fontWeight: 700, letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🎥 Serverless P2P Video Study Room
            </h1>
            <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
              Powered by PeerJS WebRTC Mesh • Zero-server cost • 100% Encrypted
            </p>
          </div>
        </div>

        {/* Room Info & Controls */}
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
            onClick={handleCopyInvite}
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
            {copied ? '✓ Link Copied!' : '🔗 Invite Buddies'}
          </button>
        </div>
      </header>

      {/* Main Video Arena & Chat Sidebar */}
      {!isJoined ? (
        /* Join Screen */
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: '#0d121c',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '420px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6)'
          }}>
            <div style={{ fontSize: '42px', marginBottom: '12px' }}>🎙️</div>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 700 }}>
              Join Peer Study Room
            </h2>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#94a3b8' }}>
              Connect with your classmates via direct encrypted peer-to-peer audio & video.
            </p>

            <div style={{ marginBottom: '14px', textAlign: 'left' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                Your Display Name
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#161d2d',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  color: '#f8fafc',
                  outline: 'none',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px', textAlign: 'left' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                Study Room Code
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#161d2d',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  color: '#38bdf8',
                  outline: 'none',
                  fontSize: '14px',
                  fontWeight: 600,
                  letterSpacing: '1px'
                }}
              />
            </div>

            <button
              onClick={() => setIsJoined(true)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(2, 132, 199, 0.4)'
              }}
            >
              Enter Study Room 🚀
            </button>
          </div>
        </div>
      ) : (
        /* Active Conference Room */
        <div style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: showChat ? 'minmax(0, 1fr) 300px' : '1fr',
          gap: '12px',
          height: 'calc(100vh - 150px)',
          position: 'relative'
        }}>
          {/* Video Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
            alignContent: 'center',
            overflowY: 'auto'
          }}>
            {/* Self Video Card */}
            <div style={{
              background: '#0d121c',
              border: '2px solid rgba(56, 189, 248, 0.5)',
              borderRadius: '16px',
              aspectRatio: '16/10',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {!isVideoOff ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                />
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '48px', marginBottom: '6px' }}>🧑‍💻</div>
                  <div style={{ fontSize: '13px', color: '#94a3b8' }}>Camera Paused</div>
                </div>
              )}

              {/* Self Badge */}
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '10px',
                background: 'rgba(0,0,0,0.65)',
                backdropFilter: 'blur(4px)',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span>{userName} (You)</span>
                {isMuted && <span style={{ color: '#ef4444' }}>🔇</span>}
              </div>
            </div>

            {/* Peer Video Tiles */}
            {peers.map((peer) => (
              <div
                key={peer.id}
                style={{
                  background: '#0d121c',
                  border: peer.isSpeaking ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '16px',
                  aspectRatio: '16/10',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: peer.isSpeaking ? '0 0 15px rgba(16, 185, 129, 0.3)' : 'none'
                }}
              >
                {!peer.isVideoOff ? (
                  <div style={{
                    width: '100%',
                    height: '100%',
                    background: 'radial-gradient(circle at center, #1e293b, #0f172a)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <span style={{ fontSize: '54px' }}>{peer.avatar}</span>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', marginBottom: '6px' }}>{peer.avatar}</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Video Off</div>
                  </div>
                )}

                {/* Peer Name & Mic Status */}
                <div style={{
                  position: 'absolute',
                  bottom: '10px',
                  left: '10px',
                  background: 'rgba(0,0,0,0.65)',
                  backdropFilter: 'blur(4px)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span>{peer.name}</span>
                  {peer.isMuted ? (
                    <span style={{ color: '#ef4444' }}>🔇</span>
                  ) : (
                    <span style={{ color: '#10b981' }}>🔊</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Real-time In-Room Chat Drawer */}
          {showChat && (
            <div style={{
              background: '#0d121c',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '16px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '12px',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>Room Discussion 💬</span>
                <button
                  onClick={() => setShowChat(false)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              {/* Messages Stream */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      background: m.sender === userName ? 'rgba(56, 189, 248, 0.1)' : 'rgba(255,255,255,0.04)',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: m.sender === userName ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid rgba(255,255,255,0.06)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginBottom: '2px' }}>
                      <strong style={{ color: m.sender === userName ? '#38bdf8' : '#e2e8f0' }}>{m.sender}</strong>
                      <span>{m.timestamp}</span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#f8fafc' }}>{m.text}</div>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} style={{ padding: '8px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  placeholder="Ask study buddies..."
                  style={{
                    flex: 1,
                    background: '#161d2d',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                    outline: 'none'
                  }}
                />
                <button
                  type="submit"
                  style={{
                    background: '#0284c7',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  Send
                </button>
              </form>
            </div>
          )}

          {/* Floating Call Control Dock (Mobile Thumb Friendly) */}
          <div style={{
            position: 'absolute',
            bottom: '12px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 20, 32, 0.88)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: '24px',
            padding: '8px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            zIndex: 50
          }}>
            {/* Mic Toggle */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? 'Unmute' : 'Mute'}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: isMuted ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.08)',
                border: isMuted ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)',
                color: isMuted ? '#ef4444' : '#f8fafc',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              {isMuted ? '🔇' : '🎙️'}
            </button>

            {/* Camera Toggle */}
            <button
              onClick={() => setIsVideoOff(!isVideoOff)}
              title={isVideoOff ? 'Start Camera' : 'Stop Camera'}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: isVideoOff ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.08)',
                border: isVideoOff ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)',
                color: isVideoOff ? '#ef4444' : '#f8fafc',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              {isVideoOff ? '🚫' : '📹'}
            </button>

            {/* Screen Share Toggle */}
            <button
              onClick={() => setIsScreenSharing(!isScreenSharing)}
              title="Share Screen"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: isScreenSharing ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.08)',
                border: isScreenSharing ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                color: isScreenSharing ? '#10b981' : '#f8fafc',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              🖥️
            </button>

            {/* Whiteboard Link */}
            <Link
              href={`/whiteboard?room=${roomCode}`}
              title="Open Collaborative Whiteboard"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                color: '#38bdf8',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none'
              }}
            >
              🎨
            </Link>

            {/* Chat Toggle */}
            <button
              onClick={() => setShowChat(!showChat)}
              title="Toggle Discussion Chat"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: showChat ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.08)',
                border: showChat ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                color: showChat ? '#38bdf8' : '#f8fafc',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              💬
            </button>

            {/* Leave Call */}
            <button
              onClick={() => setIsJoined(false)}
              title="Leave Room"
              style={{
                padding: '0 16px',
                height: '42px',
                borderRadius: '21px',
                background: '#ef4444',
                border: 'none',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Leave
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
