'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import Icon from '../../components/Icons';

type Person = {
  user_id: string;
  name?: string;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
};

type Social = {
  following: string[];
  followers: string[];
  connected: string[];
  follow_requests_incoming: any[];
  follow_requests_outgoing: any[];
  blocks: string[];
  mutes: string[];
};

export default function SocialPage() {
  const router = useRouter();
  const [social, setSocial] = useState<Social>({
    following: [],
    followers: [],
    connected: [],
    follow_requests_incoming: [],
    follow_requests_outgoing: [],
    blocks: [],
    mutes: [],
  });

  const [results, setResults] = useState<Person[]>([]);
  const [q, setQ] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [notes, setNotes] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<'chats' | 'discover' | 'requests'>('chats');
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const incomingIds = useMemo(() => new Set((social?.follow_requests_incoming || []).map((x) => x.sender_id)), [social]);
  const outgoingIds = useMemo(() => new Set((social?.follow_requests_outgoing || []).map((x) => x.receiver_id)), [social]);
  const connected = useMemo(() => new Set(social?.connected || []), [social]);

  async function refresh() {
    try {
      const r = await api<Social>('/api/advanced/social');
      setSocial(r);
      if (!selectedUser && r.connected?.length > 0) {
        openChat(r.connected[0]);
      }
    } catch {}
  }

  async function search() {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    try {
      const r = await api<{ results: Person[] }>(`/api/identity/users/search?q=${encodeURIComponent(q.trim())}`);
      setResults(r.results || []);
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  useEffect(() => {
    refresh();
    api<any>('/api/advanced/notifications?limit=12')
      .then((r) => setNotes(r.notifications || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    chatScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function follow(id: string) {
    setBusy(true);
    setMsg('');
    try {
      const r: any = await api('/api/advanced/social/follow', {
        method: 'POST',
        body: JSON.stringify({ target_id: id }),
      });
      setMsg(r.status === 'pending' ? 'Follow request sent.' : r.status === 'connected' ? 'Connected!' : 'Already following.');
      await refresh();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function respond(id: number, status: 'accepted' | 'declined') {
    setBusy(true);
    try {
      await api('/api/advanced/social/follow-request/respond', {
        method: 'POST',
        body: JSON.stringify({ request_id: id, status }),
      });
      await refresh();
      const n: any = await api('/api/advanced/notifications?limit=12');
      setNotes(n.notifications || []);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function startCall(id: string, isVideo = true) {
    setBusy(true);
    setMsg(`Initiating ${isVideo ? 'video' : 'audio'} call with @${id}…`);
    try {
      const r: any = await api('/api/calls/direct', {
        method: 'POST',
        body: JSON.stringify({ target_user_id: id, is_video: isVideo }),
      });
      const callId = r.call_id || `direct-${id}-${Date.now()}`;
      window.location.href = `/call/${encodeURIComponent(callId)}?video=${isVideo ? '1' : '0'}`;
    } catch (e: any) {
      const fallbackId = `direct-${id}-${Date.now()}`;
      window.location.href = `/call/${encodeURIComponent(fallbackId)}?video=${isVideo ? '1' : '0'}`;
    }
  }

function formatMessageTime(val?: any): string {
  if (!val) return 'Just now';
  if (typeof val === 'string') {
    if (val.includes('AM') || val.includes('PM')) return val;
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return val;
  }
  return 'Just now';
}

  async function openChat(id: string) {
    setSelectedUser(id);
    setMsg('');
    try {
      const r = await api<any>(`/api/advanced/dm/${encodeURIComponent(id)}`);
      setMessages(r.messages || []);
    } catch (e: any) {
      setMessages([]);
      setMsg(e.message || 'Could not load messages.');
    }
  }

  async function send() {
    if (!selectedUser || !text.trim()) return;
    const bodyText = text.trim();
    setText('');
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const optimisticMsg = {
      id: `msg-${Date.now()}`,
      sender_id: 'me',
      receiver_id: selectedUser,
      body: bodyText,
      text: bodyText,
      created_at: nowTime,
    };
    setMessages(prev => [...prev, optimisticMsg]);
    try {
      await api('/api/advanced/dm', {
        method: 'POST',
        body: JSON.stringify({ receiver_id: selectedUser, body: bodyText, kind: 'text' }),
      });
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  return (
    <div className="social-page" style={{ maxWidth: 1200, margin: '20px auto', padding: '0 16px' }}>
      {/* Top Banner */}
      <section
        className="social-hero card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          padding: '24px 28px',
          background: 'linear-gradient(135deg, rgba(16, 24, 48, 0.8), rgba(24, 38, 75, 0.6))',
          borderRadius: 16,
          border: '1px solid rgba(255, 255, 255, 0.1)',
          marginBottom: 20,
        }}
      >
        <div>
          <span className="eyebrow" style={{ color: '#818cf8', fontWeight: 600 }}>LYCEUM COMMUNICATOR</span>
          <h2 style={{ fontSize: '1.8rem', margin: '4px 0 8px' }}>WhatsApp-Style Study Messaging & Calling</h2>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            Direct 1-on-1 study messaging, end-to-end follow requests, and instant WebRTC video calling. No algorithmic distractions.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <div className="metric-card card" style={{ padding: '10px 16px', textAlign: 'center', minWidth: 90 }}>
            <small style={{ display: 'block', fontSize: 11, opacity: 0.7 }}>Connections</small>
            <strong style={{ fontSize: 20, color: '#38bdf8' }}>{social.connected.length}</strong>
          </div>
          <div className="metric-card card" style={{ padding: '10px 16px', textAlign: 'center', minWidth: 90 }}>
            <small style={{ display: 'block', fontSize: 11, opacity: 0.7 }}>Requests</small>
            <strong style={{ fontSize: 20, color: '#f59e0b' }}>{social.follow_requests_incoming.length}</strong>
          </div>
        </div>
      </section>

      {/* WhatsApp Interface Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '340px 1fr',
          minHeight: '680px',
          background: '#0b0f1d',
          borderRadius: 16,
          border: '1px solid rgba(255, 255, 255, 0.12)',
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
        }}
      >
        {/* Left Column: WhatsApp Chats Sidebar */}
        <aside
          style={{
            borderRight: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(11, 15, 29, 0.95)',
          }}
        >
          {/* Header tabs */}
          <div
            style={{
              padding: '16px 14px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              gap: 8,
            }}
          >
            <button
              className={`btn ${activeTab === 'chats' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 13 }}
              onClick={() => setActiveTab('chats')}
            >
              Chats ({social.connected.length})
            </button>
            <button
              className={`btn ${activeTab === 'discover' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 13 }}
              onClick={() => setActiveTab('discover')}
            >
              Discover
            </button>
            <button
              className={`btn ${activeTab === 'requests' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 13 }}
              onClick={() => setActiveTab('requests')}
            >
              Requests ({social.follow_requests_incoming.length})
            </button>
          </div>

          {/* Search Box */}
          <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                style={{ fontSize: 13, padding: '8px 12px', flex: 1 }}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && search()}
                placeholder="Search @username or name…"
              />
              <button className="btn btn-primary" style={{ padding: '8px 12px' }} onClick={search}>
                🔍
              </button>
            </div>
          </div>

          {/* List Content */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {activeTab === 'chats' && (
              <div>
                {social.connected.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', opacity: 0.6, fontSize: 13 }}>
                    <p>No active chats yet.</p>
                    <button
                      className="btn btn-ghost"
                      style={{ fontSize: 12, marginTop: 8 }}
                      onClick={() => setActiveTab('discover')}
                    >
                      Search & Connect with Scholars
                    </button>
                  </div>
                ) : (
                  social.connected.map((id) => (
                    <div
                      key={id}
                      onClick={() => openChat(id)}
                      style={{
                        padding: '14px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        cursor: 'pointer',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                        background: selectedUser === id ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                        borderLeft: selectedUser === id ? '3px solid #818cf8' : '3px solid transparent',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: 16,
                          flexShrink: 0,
                        }}
                      >
                        {id.slice(0, 1).toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <b style={{ fontSize: 14, color: '#f1f5f9' }}>@{id}</b>
                          <small style={{ fontSize: 11, opacity: 0.5 }}>Active</small>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: 12, opacity: 0.6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          Tap to open WhatsApp conversation
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'discover' && (
              <div style={{ padding: 12 }}>
                {results.length === 0 ? (
                  <p style={{ textAlign: 'center', padding: 20, opacity: 0.6, fontSize: 13 }}>
                    Search a username above to find other scholars globally.
                  </p>
                ) : (
                  results.map((p) => {
                    const id = p.user_id;
                    const isConn = connected.has(id);
                    const pendingOut = outgoingIds.has(id);
                    const pendingIn = incomingIds.has(id);
                    return (
                      <div
                        key={id}
                        style={{
                          padding: 12,
                          marginBottom: 8,
                          borderRadius: 10,
                          background: 'rgba(255, 255, 255, 0.04)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div>
                          <b style={{ display: 'block', fontSize: 13 }}>{p.display_name || p.name || id}</b>
                          <small style={{ color: '#818cf8', fontSize: 12 }}>@{id}</small>
                        </div>
                        <div>
                          {isConn ? (
                            <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => openChat(id)}>
                              Chat
                            </button>
                          ) : pendingIn ? (
                            <span style={{ fontSize: 11, color: '#f59e0b' }}>Pending</span>
                          ) : pendingOut ? (
                            <span style={{ fontSize: 11, opacity: 0.6 }}>Requested</span>
                          ) : (
                            <button
                              className="btn btn-ghost"
                              style={{ padding: '4px 10px', fontSize: 12 }}
                              disabled={busy}
                              onClick={() => follow(id)}
                            >
                              + Follow
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'requests' && (
              <div style={{ padding: 12 }}>
                {social.follow_requests_incoming.length === 0 ? (
                  <p style={{ textAlign: 'center', padding: 20, opacity: 0.6, fontSize: 13 }}>
                    No pending follow requests.
                  </p>
                ) : (
                  social.follow_requests_incoming.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        padding: 12,
                        marginBottom: 8,
                        borderRadius: 10,
                        background: 'rgba(255, 255, 255, 0.04)',
                      }}
                    >
                      <b style={{ fontSize: 13 }}>@{r.sender_id}</b>
                      <p style={{ fontSize: 12, margin: '2px 0 8px', opacity: 0.7 }}>wants to connect and study with you</p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="btn btn-primary"
                          style={{ flex: 1, padding: '5px 0', fontSize: 12 }}
                          onClick={() => respond(r.id, 'accepted')}
                          disabled={busy}
                        >
                          Accept
                        </button>
                        <button
                          className="btn btn-ghost"
                          style={{ flex: 1, padding: '5px 0', fontSize: 12 }}
                          onClick={() => respond(r.id, 'declined')}
                          disabled={busy}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Right Column: WhatsApp Chat & Calling Canvas */}
        <main style={{ display: 'flex', flexDirection: 'column', background: '#070a14' }}>
          {selectedUser ? (
            <>
              {/* WhatsApp Active Contact Header */}
              <div
                style={{
                  padding: '14px 20px',
                  background: 'rgba(16, 24, 48, 0.85)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 18,
                    }}
                  >
                    {selectedUser.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15, color: '#f8fafc' }}>@{selectedUser}</h3>
                    <small style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#34d399' }} />
                      Online Scholar
                    </small>
                  </div>
                </div>

                {/* Calling Buttons: Audio Call & Video Classroom */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    className="btn btn-ghost"
                    onClick={() => startCall(selectedUser, false)}
                    disabled={busy}
                    title="Start 1-on-1 Audio Call"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8 }}
                  >
                    <span>📞</span>
                    <span style={{ fontSize: 13 }}>Audio Call</span>
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => startCall(selectedUser, true)}
                    disabled={busy}
                    title="Start WebRTC Video Classroom"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, background: '#4f46e5' }}
                  >
                    <span>📹</span>
                    <span style={{ fontSize: 13 }}>Video Call</span>
                  </button>
                </div>
              </div>

              {/* Chat Message Stream */}
              <div
                style={{
                  flex: 1,
                  padding: '20px 24px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', margin: 'auto', opacity: 0.5 }}>
                    <div style={{ fontSize: 40, marginBottom: 8 }}>💬</div>
                    <p style={{ margin: 0 }}>Start your focused study conversation with @{selectedUser}.</p>
                    <small>Messages are encrypted and direct.</small>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMe = m.sender_id !== selectedUser;
                    return (
                      <div
                        key={m.id}
                        style={{
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          maxWidth: '75%',
                          padding: '10px 14px',
                          borderRadius: isMe ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                          background: isMe ? '#1e3a8a' : '#1e293b',
                          color: '#f8fafc',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                          fontSize: 14,
                          lineHeight: 1.5,
                        }}
                      >
                        <div>{m.body}</div>
                        <div
                          style={{
                            fontSize: 10,
                            opacity: 0.6,
                            marginTop: 4,
                            textAlign: 'right',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 4,
                          }}
                        >
                          <span>{formatMessageTime(m.created_at)}</span>
                          {isMe && <span style={{ color: '#38bdf8' }}>✓✓</span>}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatScrollRef} />
              </div>

              {/* Bottom Message Input Bar */}
              <div
                style={{
                  padding: '14px 20px',
                  background: 'rgba(16, 24, 48, 0.95)',
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <input
                  className="input"
                  style={{
                    flex: 1,
                    padding: '11px 16px',
                    borderRadius: 24,
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#fff',
                    fontSize: 14,
                  }}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder="Type a message to study together…"
                />
                <button
                  className="btn btn-primary"
                  style={{
                    borderRadius: '50%',
                    width: 42,
                    height: 42,
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#4f46e5',
                  }}
                  disabled={!text.trim()}
                  onClick={send}
                >
                  ➤
                </button>
              </div>
            </>
          ) : (
            <div style={{ margin: 'auto', textAlign: 'center', padding: 40, opacity: 0.6 }}>
              <div style={{ fontSize: 50, marginBottom: 12 }}>💬</div>
              <h3 style={{ fontSize: 18, color: '#f8fafc', marginBottom: 6 }}>Lyceum WhatsApp Messenger</h3>
              <p style={{ maxWidth: 360, fontSize: 13, margin: '0 auto' }}>
                Select a mutual scholar connection from the left panel to message, or click Audio/Video to start a realtime classroom call.
              </p>
            </div>
          )}
        </main>
      </div>

      {msg && (
        <div className="resource notice" style={{ marginTop: 14 }} role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
