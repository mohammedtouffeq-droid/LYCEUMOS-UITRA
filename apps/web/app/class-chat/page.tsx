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
  const [senderAvatar, setSenderAvatar] = useState('🧑‍🎓');
  const [teacherView, setTeacherView] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // Fetch channels & messages
  useEffect(() => {
    async function init() {
      try {
        const cRes = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/safe-chat/channels');
        const cData = await cRes.json();
        setChannels(cData);
      } catch (e) {}
    }
    init();
  }, []);

  async function loadMessages(chId: string) {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/classroom-powerhouse/safe-chat/messages?channel_id=${chId}`);
      const data = await res.json();
      setMessages(data);
    } catch (e) {}
  }

  async function loadPending() {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/safe-chat/pending');
      const data = await res.json();
      setPendingQueue(data);
    } catch (e) {}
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
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/safe-chat/send', {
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
      if (data.status === 'quarantined') {
        setNotification(`🛡️ AI Guardian: Your message was quarantined for teacher review (${data.flag_reason}) to maintain a safe, respectful learning space.`);
      } else {
        setMessageInput('');
        setNotification(null);
        loadMessages(activeChannelId);
      }
    } catch (e) {}
  }

  async function handleModerate(msgId: string, action: 'approve' | 'reject') {
    try {
      await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/safe-chat/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msg_id: msgId, action })
      });
      loadPending();
      loadMessages(activeChannelId);
    } catch (e) {}
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(139, 92, 246, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(139, 92, 246, 0.2)', border: '1px solid rgba(139, 92, 246, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#c084fc', marginBottom: '12px' }}>
            <span>🛡️</span> AI GUARDIAN PROTECTED • TEACHER MODERATED
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
            Safe Class Chat & Q&A
          </h1>
          <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '650px' }}>
            A harassment-free, focused academic collaboration space. AI pre-screens profanity and PII before it reaches peers, with teacher 1-click verification.
          </p>
        </div>

        {/* Teacher Mode Toggle */}
        <div style={{ display: 'flex', gap: '8px', background: 'rgba(0,0,0,0.3)', padding: '6px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={() => { setTeacherView(false); setSenderRole('Student'); setSenderAvatar('🧑‍🎓'); }}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: !teacherView ? 'rgba(139, 92, 246, 0.3)' : 'transparent',
              border: !teacherView ? '1px solid #8b5cf6' : 'none',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            🧑‍🎓 Student View
          </button>
          <button
            onClick={() => { setTeacherView(true); setSenderRole('Teacher'); setSenderAvatar('👩‍🏫'); }}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: teacherView ? 'rgba(245, 158, 11, 0.3)' : 'transparent',
              border: teacherView ? '1px solid #f59e0b' : 'none',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            👩‍🏫 Teacher Desk {pendingQueue.length > 0 && `(${pendingQueue.length})`}
          </button>
        </div>
      </div>

      {/* Safety Notice Notification */}
      {notification && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '14px', padding: '14px 20px', marginBottom: '20px', color: '#fca5a5', fontSize: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{notification}</span>
          <button onClick={() => setNotification(null)} style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', fontWeight: 700 }}>✕</button>
        </div>
      )}

      {/* Chat Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '20px' }}>
        {/* Left: Channels Sidebar */}
        <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '1px', marginBottom: '8px' }}>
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
                background: activeChannelId === ch.id ? 'rgba(139, 92, 246, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                border: activeChannelId === ch.id ? '1px solid #8b5cf6' : '1px solid transparent',
                color: activeChannelId === ch.id ? '#ffffff' : '#94a3b8',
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
            <div style={{ marginTop: '20px', padding: '14px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#fbbf24', marginBottom: '4px' }}>
                Pending Review: {pendingQueue.length}
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                AI-quarantined messages awaiting your approval.
              </div>
            </div>
          )}
        </div>

        {/* Right: Message Stream */}
        <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', height: '620px', justifyContent: 'space-between' }}>
          {/* Channel Title */}
          <div style={{ paddingBottom: '14px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>
              {channels.find(c => c.id === activeChannelId)?.name || 'Channel'}
            </h3>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>
              {channels.find(c => c.id === activeChannelId)?.description}
            </span>
          </div>

          {/* Message List */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingRight: '6px' }}>
            {messages.map(m => (
              <div key={m.id} style={{ display: 'flex', gap: '12px', background: m.is_pinned ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '12px', border: m.is_pinned ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid rgba(255, 255, 255, 0.05)' }}>
                <span style={{ fontSize: '28px' }}>{m.sender_avatar}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '14px', color: '#ffffff' }}>{m.sender_name}</span>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '10px',
                      fontWeight: 700,
                      background: m.sender_role === 'Teacher' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                      color: m.sender_role === 'Teacher' ? '#fbbf24' : '#60a5fa'
                    }}>
                      {m.sender_role}
                    </span>
                    {m.teacher_verified && (
                      <span style={{ fontSize: '11px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                        ✓ Teacher Verified
                      </span>
                    )}
                    <span style={{ fontSize: '11px', color: '#64748b', marginLeft: 'auto' }}>{m.timestamp}</span>
                  </div>
                  <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#e2e8f0', lineHeight: 1.5 }}>
                    {m.text}
                  </p>

                  {/* Reactions */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {Object.entries(m.reactions).map(([r, cnt]) => (
                      <span key={r} style={{ background: 'rgba(255, 255, 255, 0.06)', padding: '3px 8px', borderRadius: '8px', fontSize: '12px', color: '#cbd5e1' }}>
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
            <div style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.4)', borderRadius: '12px', padding: '14px', margin: '14px 0' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#fbbf24', marginBottom: '8px' }}>
                ⚠️ Teacher Action Required: {pendingQueue[0].sender_name}\'s message was quarantined
              </div>
              <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#e2e8f0' }}>
                &quot;{pendingQueue[0].text}&quot; — <span style={{ color: '#f87171' }}>{pendingQueue[0].flag_reason}</span>
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleModerate(pendingQueue[0].id, 'approve')}
                  style={{ padding: '6px 14px', background: '#10b981', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  ✓ Approve Message
                </button>
                <button
                  onClick={() => handleModerate(pendingQueue[0].id, 'reject')}
                  style={{ padding: '6px 14px', background: '#ef4444', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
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
                border: '1px solid rgba(255, 255, 255, 0.15)',
                background: 'rgba(0, 0, 0, 0.3)',
                color: '#ffffff',
                fontSize: '14px'
              }}
            />
            <button
              onClick={handleSend}
              style={{
                padding: '14px 24px',
                background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(139, 92, 246, 0.4)'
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
