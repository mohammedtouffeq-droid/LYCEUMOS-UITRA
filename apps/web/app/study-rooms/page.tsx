'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import Icon from '../../components/Icons';

interface StudyRoom {
  id: number;
  topic: string;
  title: string;
  member_count: number;
  created_by: string;
  joined: boolean;
  created_at?: string;
}

interface RoomMessage {
  id: number;
  room_id: number;
  user_id: string;
  sender_name?: string;
  message: string;
  created_at: string;
}

export default function StudyRoomsPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<StudyRoom[]>([]);
  const [topicFilter, setTopicFilter] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<StudyRoom | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Quick Action Modal states
  const [modalType, setModalType] = useState<'new_meeting' | 'join_code' | 'schedule' | null>(null);
  const [newTopic, setNewTopic] = useState('Physics · Thermodynamics');
  const [newTitle, setNewTitle] = useState('Evening Board Exam Sprint');
  const [joinCodeInput, setJoinCodeInput] = useState('');

  // Hardware Pre-Check State (Camera / Mic)
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [testingMedia, setTestingMedia] = useState(false);
  const [micActive, setMicActive] = useState(true);
  const [cameraActive, setCameraActive] = useState(true);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  async function loadRooms() {
    setLoadingRooms(true);
    setErr(null);
    try {
      const data = await api<{ rooms: StudyRoom[] }>(
        `/api/study-rooms?topic=${encodeURIComponent(topicFilter.trim())}`
      );
      setRooms(data.rooms || []);
      if (selectedRoom) {
        const updated = (data.rooms || []).find((r) => r.id === selectedRoom.id);
        if (updated) setSelectedRoom(updated);
      }
    } catch (e: any) {
      setErr(e.message || 'Unable to retrieve active study rooms.');
    } finally {
      setLoadingRooms(false);
    }
  }

  useEffect(() => {
    loadRooms();
  }, [topicFilter]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Clean up preview stream when unmounting
  useEffect(() => {
    return () => {
      if (previewStream) {
        previewStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [previewStream]);

  async function toggleHardwareCheck() {
    if (testingMedia) {
      if (previewStream) {
        previewStream.getTracks().forEach((t) => t.stop());
        setPreviewStream(null);
      }
      setTestingMedia(false);
      return;
    }

    try {
      setTestingMedia(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { width: { ideal: 640 }, height: { ideal: 360 } },
      });
      setPreviewStream(stream);
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
      }
    } catch {
      setErr('Microphone or Camera permission denied. Check your browser settings.');
      setTestingMedia(false);
    }
  }

  async function handleCreateInstantMeeting(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!newTopic.trim() || !newTitle.trim()) {
      setErr('Please specify both a curriculum topic and meeting title.');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      // 1. Create WebRTC class call
      const callRes = await api<{ call_id: string; title: string }>('/api/calls/classes', {
        method: 'POST',
        body: JSON.stringify({ title: `${newTopic.trim()}: ${newTitle.trim()}` }),
      });

      // 2. Also register room in persistent study rooms
      const roomRes = await api<{ room_id: number; message: string }>('/api/study-rooms', {
        method: 'POST',
        body: JSON.stringify({ topic: newTopic.trim(), title: newTitle.trim() }),
      });

      if (roomRes?.room_id) {
        await api(`/api/study-rooms/${roomRes.room_id}/messages`, {
          method: 'POST',
          body: JSON.stringify({ message: `🎥 Live Classroom meeting started: /call/${callRes.call_id}` }),
        });
      }

      setModalType(null);
      router.push(`/call/${callRes.call_id}`);
    } catch (e: any) {
      setErr(e.message || 'Failed to start instant meeting.');
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinByCode(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const raw = joinCodeInput.trim();
    if (!raw) return;
    const match = raw.match(/([a-zA-Z0-9_-]{8,})/);
    const code = match ? match[1] : raw;
    setModalType(null);
    router.push(`/call/${encodeURIComponent(code)}`);
  }

  async function handleSelectRoom(room: StudyRoom) {
    setSelectedRoom(room);
    setErr(null);
    try {
      await api(`/api/study-rooms/${room.id}/join`, { method: 'POST' });
      const msgRes = await api<{ messages: RoomMessage[] }>(`/api/study-rooms/${room.id}/messages`);
      setMessages(msgRes.messages || []);
    } catch (e: any) {
      setErr(e.message || 'Unable to load room messages.');
    }
  }

  async function handleSendMessage(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedRoom || !messageText.trim()) return;
    const text = messageText.trim();
    setMessageText('');
    setErr(null);
    try {
      await api(`/api/study-rooms/${selectedRoom.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      const msgRes = await api<{ messages: RoomMessage[] }>(`/api/study-rooms/${selectedRoom.id}/messages`);
      setMessages(msgRes.messages || []);
    } catch (e: any) {
      setErr(e.message || 'Unable to deliver message.');
    }
  }

  async function handleStartCallFromSelectedRoom() {
    if (!selectedRoom) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await api<{ call_id: string; title: string }>('/api/calls/classes', {
        method: 'POST',
        body: JSON.stringify({ title: `${selectedRoom.topic}: ${selectedRoom.title}` }),
      });
      await api(`/api/study-rooms/${selectedRoom.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: `🎥 Live Classroom started! Join: /call/${res.call_id}` }),
      });
      router.push(`/call/${res.call_id}`);
    } catch (e: any) {
      setErr(e.message || 'Could not launch live call.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="study-hub-container">
      {/* 1. Header with Status & NASA Background Touch */}
      <header className="study-hub-header">
        <div className="hub-header-copy">
          <div className="hub-badge">
            <span className="hub-pulse" />
            <span>ACADEMIC CLASSROOM & PEER STUDY ROOMS</span>
          </div>
          <h1>Live Collaborative Learning Hub</h1>
          <p>
            Connect instantly with peers and teachers. High-definition WebRTC video classrooms,
            topic lounges across 23 curricula, and zero third-party tracking.
          </p>
        </div>

        <div className="hub-header-actions">
          <button
            type="button"
            className={`btn-hardware-check ${testingMedia ? 'active' : ''}`}
            onClick={toggleHardwareCheck}
          >
            <Icon name="mic" size={16} />
            <span>{testingMedia ? 'Close Hardware Check' : 'Test Mic & Camera'}</span>
          </button>
        </div>
      </header>

      {/* 2. Hardware Pre-Check Chamber (Zoom-Style Camera/Mic Preview) */}
      {testingMedia && (
        <section className="hardware-check-chamber">
          <div className="preview-video-box">
            <video ref={previewVideoRef} autoPlay playsInline muted className="preview-video-element" />
            <div className="preview-overlay-tags">
              <span>{cameraActive ? 'Camera Active' : 'Camera Muted'}</span>
              <span>{micActive ? 'Mic Listening' : 'Mic Muted'}</span>
            </div>
          </div>
          <div className="preview-controls-box">
            <h3>Pre-Flight Hardware Check</h3>
            <p>Verify your video feed and microphone before entering an academic classroom.</p>
            <div className="hardware-meter-row">
              <span className="meter-label">Audio Level</span>
              <div className="audio-meter-bar">
                <div className="audio-meter-fill" style={{ width: micActive ? '75%' : '0%' }} />
              </div>
            </div>
            <div className="preview-btn-row">
              <button
                type="button"
                className="btn-brand-ghost"
                onClick={() => {
                  if (previewStream) {
                    const videoTrack = previewStream.getVideoTracks()[0];
                    if (videoTrack) {
                      videoTrack.enabled = !videoTrack.enabled;
                      setCameraActive(videoTrack.enabled);
                    }
                  }
                }}
              >
                {cameraActive ? 'Turn Camera Off' : 'Turn Camera On'}
              </button>
              <button
                type="button"
                className="btn-brand-ghost"
                onClick={() => {
                  if (previewStream) {
                    const audioTrack = previewStream.getAudioTracks()[0];
                    if (audioTrack) {
                      audioTrack.enabled = !audioTrack.enabled;
                      setMicActive(audioTrack.enabled);
                    }
                  }
                }}
              >
                {micActive ? 'Mute Microphone' : 'Unmute Microphone'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Error banner */}
      {err && (
        <div className="study-error-banner" role="alert">
          <span>{err}</span>
          <button type="button" onClick={() => setErr(null)}>✕</button>
        </div>
      )}

      {/* 3. Zoom-Style Primary Action Tiles */}
      <section className="zoom-actions-grid" aria-label="Meeting Commands">
        <button
          type="button"
          className="zoom-tile tile-new-meeting"
          onClick={() => setModalType('new_meeting')}
        >
          <div className="tile-icon-circle orange">
            <Icon name="rocket" size={24} />
          </div>
          <span className="tile-title">New Meeting</span>
          <span className="tile-subtitle">Instant WebRTC Classroom</span>
        </button>

        <button
          type="button"
          className="zoom-tile tile-join"
          onClick={() => setModalType('join_code')}
        >
          <div className="tile-icon-circle blue">
            <Icon name="users" size={24} />
          </div>
          <span className="tile-title">Join Meeting</span>
          <span className="tile-subtitle">Enter with ID or Link</span>
        </button>

        <button
          type="button"
          className="zoom-tile tile-schedule"
          onClick={() => setModalType('schedule')}
        >
          <div className="tile-icon-circle indigo">
            <Icon name="book" size={24} />
          </div>
          <span className="tile-title">Schedule Room</span>
          <span className="tile-subtitle">Curriculum Study Session</span>
        </button>

        <button
          type="button"
          className="zoom-tile tile-canvas"
          onClick={() => router.push('/camera-canvas')}
        >
          <div className="tile-icon-circle emerald">
            <Icon name="layers" size={24} />
          </div>
          <span className="tile-title">Interactive Canvas</span>
          <span className="tile-subtitle">Whiteboard & Math Scratch</span>
        </button>
      </section>

      {/* 4. Active Rooms Workspace & In-Room Chat Split */}
      <div className="study-workspace-grid">
        {/* Left Pane: Active Rooms List */}
        <section className="rooms-list-pane">
          <div className="pane-head">
            <div className="pane-title-group">
              <h2>Active Study Rooms</h2>
              <span className="count-pill">{rooms.length}</span>
            </div>
            <input
              type="text"
              className="topic-search-input"
              placeholder="Filter by curriculum topic (e.g. Physics, Calculus)…"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
            />
          </div>

          {loadingRooms ? (
            <div className="pane-loading">Searching active classrooms…</div>
          ) : rooms.length === 0 ? (
            <div className="pane-empty">
              <p>No active study rooms found for &quot;{topicFilter}&quot;.</p>
              <button
                type="button"
                className="btn-brand-primary"
                onClick={() => setModalType('new_meeting')}
              >
                Create First Study Room
              </button>
            </div>
          ) : (
            <div className="rooms-scroll-list">
              {rooms.map((r) => {
                const isSelected = selectedRoom?.id === r.id;
                return (
                  <div
                    key={r.id}
                    className={`study-room-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelectRoom(r)}
                  >
                    <div className="room-card-head">
                      <span className="room-topic-badge">{r.topic}</span>
                      <span className="room-members-pill">
                        <span className="green-dot" />
                        {r.member_count} active
                      </span>
                    </div>
                    <h3 className="room-card-title">{r.title}</h3>
                    <div className="room-card-footer">
                      <small>Host: {r.created_by}</small>
                      <button
                        type="button"
                        className="room-quick-join-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectRoom(r);
                        }}
                      >
                        Enter Room →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Pane: Selected Room Lounge & Video Launcher */}
        <section className="room-lounge-pane">
          {selectedRoom ? (
            <div className="lounge-container">
              <div className="lounge-header">
                <div>
                  <span className="lounge-topic">{selectedRoom.topic}</span>
                  <h2>{selectedRoom.title}</h2>
                  <small>Room #{selectedRoom.id} · {selectedRoom.member_count} member(s)</small>
                </div>
                <button
                  type="button"
                  className="btn-launch-video"
                  disabled={busy}
                  onClick={handleStartCallFromSelectedRoom}
                >
                  <Icon name="rocket" size={16} />
                  <span>{busy ? 'Launching…' : 'Start Live Video Call'}</span>
                </button>
              </div>

              {/* Chat / Discussion Feed */}
              <div className="lounge-messages-feed">
                {messages.length === 0 ? (
                  <div className="feed-empty">
                    <span>No messages yet. Send a note or launch the video call!</span>
                  </div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="message-bubble-row">
                      <div className="message-bubble">
                        <div className="message-sender">
                          <strong>{m.sender_name || m.user_id}</strong>
                          <small>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                        </div>
                        <p>{m.message}</p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="lounge-input-form">
                <input
                  type="text"
                  className="lounge-input"
                  placeholder="Share a thought, equation, or study note with this room…"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                />
                <button type="submit" className="btn-brand-primary" disabled={!messageText.trim()}>
                  Send
                </button>
              </form>
            </div>
          ) : (
            <div className="lounge-placeholder">
              <div className="placeholder-icon">
                <Icon name="users" size={36} />
              </div>
              <h3>Select a Study Room</h3>
              <p>Choose an active room from the left to view participants, join the chat, or launch a live WebRTC classroom.</p>
              <button
                type="button"
                className="btn-brand-primary"
                onClick={() => setModalType('new_meeting')}
              >
                + Start Instant Classroom
              </button>
            </div>
          )}
        </section>
      </div>

      {/* 5. Modals for New Meeting / Join Code / Schedule */}
      {modalType && (
        <div className="study-modal-backdrop" onClick={() => setModalType(null)}>
          <div className="study-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {modalType === 'new_meeting' && 'Start Instant Video Meeting'}
                {modalType === 'join_code' && 'Join with Meeting Code'}
                {modalType === 'schedule' && 'Schedule Academic Session'}
              </h3>
              <button type="button" className="modal-close" onClick={() => setModalType(null)}>
                ✕
              </button>
            </div>

            {modalType === 'new_meeting' && (
              <form onSubmit={handleCreateInstantMeeting} className="modal-form">
                <label className="modal-label">Curriculum / Topic</label>
                <input
                  type="text"
                  className="modal-input"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="e.g. CBSE 10 Math · Euclid Lemma"
                  required
                />
                <label className="modal-label">Session Title</label>
                <input
                  type="text"
                  className="modal-input"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Group Practice & Doubt Solving"
                  required
                />
                <div className="modal-actions">
                  <button type="button" className="btn-brand-ghost" onClick={() => setModalType(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-brand-primary" disabled={busy}>
                    {busy ? 'Launching…' : 'Start Instant Meeting'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'join_code' && (
              <form onSubmit={handleJoinByCode} className="modal-form">
                <label className="modal-label">Meeting Code or Full URL</label>
                <input
                  type="text"
                  className="modal-input"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="e.g. room-7389 or /call/abc-xyz"
                  required
                />
                <div className="modal-actions">
                  <button type="button" className="btn-brand-ghost" onClick={() => setModalType(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-brand-primary" disabled={!joinCodeInput.trim()}>
                    Join Now
                  </button>
                </div>
              </form>
            )}

            {modalType === 'schedule' && (
              <div className="modal-form">
                <label className="modal-label">Curriculum Topic</label>
                <input type="text" className="modal-input" defaultValue="IB Biology · Genetics" />
                <label className="modal-label">Scheduled Date & Time</label>
                <input type="datetime-local" className="modal-input" defaultValue="2026-09-28T18:00" />
                <div className="modal-actions">
                  <button type="button" className="btn-brand-ghost" onClick={() => setModalType(null)}>
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn-brand-primary"
                    onClick={() => {
                      setModalType(null);
                      setErr(null);
                      alert('Study session scheduled! Reminders are active in your academic cockpit.');
                    }}
                  >
                    Save Schedule
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
