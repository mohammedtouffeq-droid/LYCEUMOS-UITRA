'use client';

import React, { useState, useEffect } from 'react';

interface Channel {
  id: string;
  name: string;
  description: string;
}

interface ChatMessage {
  id: string;
  channel_id: string;
  sender_name: string;
  sender_role: string;
  sender_avatar: string;
  text: string;
  timestamp: string;
  reactions: Record<string, number>;
  is_pinned?: boolean;
  teacher_verified?: boolean;
  flag_reason?: string;
}

export default function ClassChatPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState('doubts');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingQueue, setPendingQueue] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [senderName, setSenderName] = useState('Aarav Sharma');
  const [senderRole, setSenderRole] = useState<'Student' | 'Teacher'>('Student');
  const [senderAvatar, setSenderAvatar] = useState('ST');
  const [teacherView, setTeacherView] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // Fetch channels & messages
  useEffect(() => {
    async function init() {
      try {
        const cRes = await fetch('/api/classroom-powerhouse/safe-chat/channels');
        const cData = await cRes.json();
        if (!cRes.ok || !Array.isArray(cData)) throw new Error();
        setChannels(cData);
      } catch {
        setNotification('Channels could not load. Check your connection and reload.');
      }
    }
    init();
  }, []);

  async function loadMessages(chId: string) {
    try {
      const res = await fetch(`/api/classroom-powerhouse/safe-chat/messages?channel_id=${chId}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) throw new Error();
      setMessages(data);
    } catch {
      setNotification('Messages could not load. Check your connection and reload.');
    }
  }

  async function loadPending() {
    try {
      const res = await fetch('/api/classroom-powerhouse/safe-chat/pending');
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) throw new Error();
      setPendingQueue(data);
    } catch {
      setNotification('Moderation requests could not load. Check your connection and reload.');
    }
  }

  useEffect(() => {
    loadMessages(activeChannelId);
    if (teacherView) loadPending();
    const interval = setInterval(() => {
      loadMessages(activeChannelId);
      if (teacherView) loadPending();
    }, 2000);
    return () => clearInterval(interval);
  }, [activeChannelId, teacherView]);

  async function handleSend() {
    if (!messageInput.trim()) return;
    try {
      const res = await fetch('/api/classroom-powerhouse/safe-chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel_id: activeChannelId,
          sender_name: senderName,
          sender_role: senderRole,
          sender_avatar: senderAvatar,
          text: messageInput
        })
      });
      const data = await res.json();
      if (!res.ok || !['published', 'quarantined'].includes(data?.status)) throw new Error();
      if (data.status === 'quarantined') {
        setNotification(` AI Guardian: Your message was quarantined for teacher review (${data.flag_reason}) to maintain a safe, respectful learning space.`);
      } else {
        setMessageInput('');
        setNotification(null);
        loadMessages(activeChannelId);
      }
    } catch { setNotification('Your message could not be sent. Your draft is still here.'); }
  }

  async function handleModerate(msgId: string, action: 'approve' | 'reject') {
    try {
      const result = await fetch('/api/classroom-powerhouse/safe-chat/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msg_id: msgId, action })
      });
      if (!result.ok) throw new Error();
      loadPending();
      loadMessages(activeChannelId);
    } catch { setNotification('The moderation action could not be saved.'); }
  }

  return (
    <div className="folio class-chat" style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: 'var(--text-primary)' }}>
      {/* Header */}
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: '12px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: 'none',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'var(--ly-color-surface-active)', border: '1px solid var(--border-strong)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
            AI GUARDIAN PROTECTED • TEACHER MODERATED
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
            Safe Class Chat & Q&A
          </h1>
          <p style={{ fontSize: '15px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5, maxWidth: '650px' }}>
            A harassment-free, focused academic collaboration space. AI pre-screens profanity and PII before it reaches peers, with teacher 1-click verification.
          </p>
        </div>

        {/* Teacher Mode Toggle */}
        <div style={{ display: 'flex', gap: '8px', background: 'var(--ly-color-surface-active)', padding: '6px', borderRadius: '12px', border: '1px solid var(--border-strong)' }}>
          <button
            onClick={() => { setTeacherView(false); setSenderRole('Student'); setSenderAvatar('ST'); }}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: !teacherView ? 'var(--ly-color-surface-active)' : 'transparent',
              border: !teacherView ? '1px solid var(--border-strong)' : 'none',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            Student View
          </button>
          <button
            onClick={() => { setTeacherView(true); setSenderRole('Teacher'); setSenderAvatar('ED'); }}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: teacherView ? 'var(--ly-color-surface-active)' : 'transparent',
              border: teacherView ? '1px solid var(--border-strong)' : 'none',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            Teacher Desk {pendingQueue.length > 0 && `(${pendingQueue.length})`}
          </button>
        </div>
      </div>

      {/* Safety Notice Notification */}
      {notification && (
        <div role="status" style={{ background: 'var(--ly-color-surface-active)', border: '1px solid var(--border-strong)', borderRadius: '14px', padding: '14px 20px', marginBottom: '20px', color: 'var(--text-primary)', fontSize: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{notification}</span>
          <button aria-label="Dismiss notice" onClick={() => setNotification(null)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      {/* Chat Workspace */}
      <div className="channel-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(190px, 24%) minmax(0, 1fr)', gap: '20px' }}>
        {/* Left: Channels Sidebar */}
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', borderRadius: '12px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '1px', marginBottom: '8px' }}>
            Class Channels
          </span>
          {channels.map(ch => (
            <button
              key={ch.id}
              onClick={() => setActiveChannelId(ch.id)}
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                background: activeChannelId === ch.id ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-subtle)',
                border: activeChannelId === ch.id ? '1px solid var(--border-strong)' : '1px solid transparent',
                color: activeChannelId === ch.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                textAlign: 'left',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {ch.name}
            </button>
          ))}

          {/* Teacher Desk Queue Card in Sidebar */}
          {teacherView && (
            <div style={{ marginTop: '20px', padding: '14px', background: 'var(--ly-color-surface-active)', border: '1px solid var(--border-strong)', borderRadius: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                Pending Review: {pendingQueue.length}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                AI-quarantined messages awaiting your approval.
              </div>
            </div>
          )}
        </div>

        {/* Right: Message Stream */}
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-strong)', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column', height: '620px', justifyContent: 'space-between' }}>
          {/* Channel Title */}
          <div style={{ paddingBottom: '14px', borderBottom: '1px solid var(--border-strong)', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {channels.find(c => c.id === activeChannelId)?.name || 'Channel'}
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {channels.find(c => c.id === activeChannelId)?.description}
            </span>
          </div>

          {/* Message List */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingRight: '6px' }}>
            {messages.map(m => (
              <div key={m.id} style={{ display: 'flex', gap: '12px', background: m.is_pinned ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-subtle)', padding: '14px', borderRadius: '12px', border: m.is_pinned ? '1px solid var(--border-strong)' : '1px solid var(--border-strong)' }}>
                <span style={{ fontSize: '28px' }}>{m.sender_avatar}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>{m.sender_name}</span>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '10px',
                      fontWeight: 700,
                      background: 'var(--ly-color-surface-active)',
                      color: 'var(--text-primary)'
                    }}>
                      {m.sender_role}
                    </span>
                    {m.teacher_verified && (
                      <span style={{ fontSize: '11px', background: 'var(--ly-color-surface-active)', color: 'var(--text-primary)', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                        ✓ Teacher Verified
                      </span>
                    )}
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: 'auto' }}>{m.timestamp}</span>
                  </div>
                  <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {m.text}
                  </p>

                  {/* Reactions */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {Object.entries(m.reactions).map(([r, cnt]) => (
                      <span key={r} style={{ background: 'var(--ly-color-surface-subtle)', padding: '3px 8px', borderRadius: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {r} {cnt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Teacher Moderation Panel (if items pending) */}
          {teacherView && pendingQueue.length > 0 && (
            <div style={{ background: 'var(--ly-color-surface-active)', border: '1px solid var(--border-strong)', borderRadius: '12px', padding: '14px', margin: '14px 0' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                Teacher Action Required: {pendingQueue[0].sender_name}\'s message was quarantined
              </div>
              <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: 'var(--text-primary)' }}>
                &quot;{pendingQueue[0].text}&quot; — <span style={{ color: 'var(--text-primary)' }}>{pendingQueue[0].flag_reason}</span>
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleModerate(pendingQueue[0].id, 'approve')}
                  style={{ padding: '6px 14px', background: 'var(--text-primary)', color: 'var(--bg-canvas)', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  ✓ Approve Message
                </button>
                <button
                  onClick={() => handleModerate(pendingQueue[0].id, 'reject')}
                  style={{ padding: '6px 14px', background: 'var(--ly-color-surface-active)', color: 'var(--text-primary)', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  ✕ Reject & Warn
                </button>
              </div>
            </div>
          )}

          {/* Message Input Box */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '14px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder={`Post respectful question or answer to #${activeChannelId}...`}
              value={messageInput}
              onChange={e => setMessageInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              style={{
                flex: 1,
                padding: '14px 18px',
                borderRadius: '12px',
                border: '1px solid var(--border-strong)',
                background: 'var(--ly-color-surface-active)',
                color: 'var(--text-primary)',
                fontSize: '14px'
              }}
            />
            <button
              onClick={handleSend}
              style={{
                padding: '14px 24px',
                background: 'var(--text-primary)',
                color: 'var(--bg-canvas)',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
                boxShadow: 'none'
              }}
            >
              Send ➔
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
