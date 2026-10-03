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

export type StudyGroup = {
  id: string;
  name: string;
  subject: string;
  description: string;
  avatar: string;
  members_count: number;
  created_at: string;
};

const DEFAULT_STUDY_GROUPS: StudyGroup[] = [
  {
    id: 'grp_quantum_physics',
    name: 'Quantum Physics & Relativity Circle',
    subject: 'Physics',
    description: 'Deep discussions on wavepacket collapse, spacetime curvature, and Feynman path integrals.',
    avatar: '⚛️',
    members_count: 14,
    created_at: 'Active now'
  },
  {
    id: 'grp_jee_math',
    name: 'JEE & CBSE 100/100 Math Scholars',
    subject: 'Mathematics',
    description: 'Calculus, Vectors, Conic Sections & previous year challenging questions.',
    avatar: '📐',
    members_count: 28,
    created_at: 'Active now'
  },
  {
    id: 'grp_codex_devs',
    name: 'Lyceum Codex Full-Stack Hackers',
    subject: 'Computer Science',
    description: 'Autonomous web synthesizers, Web Audio API, and algorithmic canvas game loops.',
    avatar: '💻',
    members_count: 19,
    created_at: 'Active now'
  },
  {
    id: 'grp_bio_medical',
    name: 'NEET & Medical Aspirants Hub',
    subject: 'Biology',
    description: 'Human physiology, molecular genetics, and biochemical metabolic pathways.',
    avatar: '🧬',
    members_count: 11,
    created_at: 'Active now'
  }
];

const DEFAULT_GROUP_CONVERSATIONS: Record<string, any[]> = {
  grp_quantum_physics: [
    {
      id: 'g1',
      sender_id: 'dr_feynman_fan',
      sender_name: 'Dr. Vikram (Quantum Mentor)',
      body: 'Welcome scholars! Today we are examining how wavepacket collapse connects with the Bell inequality experiment.',
      created_at: '10:15 AM'
    },
    {
      id: 'g2',
      sender_id: 'ayesha_phys',
      sender_name: 'Ayesha (Research Scholar)',
      body: 'Has anyone checked the 3Blue1Brown visual simulation of the double slit? The photon interference fringes are crystal clear!',
      created_at: '10:18 AM'
    }
  ],
  grp_jee_math: [
    {
      id: 'm1',
      sender_id: 'topper_rahul',
      sender_name: 'Rahul (AIR 42 Aspirant)',
      body: 'Guys, remember for indefinite integrals: always check if substitution f\'(x)/f(x) applies before doing partial fractions!',
      created_at: '09:30 AM'
    },
    {
      id: 'm2',
      sender_id: 'sneha_m',
      sender_name: 'Sneha (CBSE 100/100 Target)',
      body: 'Thanks Rahul! Are we starting the group video revision call at 4 PM?',
      created_at: '09:42 AM'
    }
  ],
  grp_codex_devs: [
    {
      id: 'c1',
      sender_id: 'alex_codes',
      sender_name: 'Alex (Full-Stack Dev)',
      body: 'The new Codex Studio generated a real-time canvas game with zero placeholders in under 3 seconds! 🚀',
      created_at: '11:02 AM'
    }
  ],
  grp_bio_medical: [
    {
      id: 'b1',
      sender_id: 'tariq_med',
      sender_name: 'Tariq (NEET Top 100)',
      body: 'Notice how the cardiac cycle P-Q-R-S-T wave matches ventricular depolarization in the visual engine.',
      created_at: '08:20 AM'
    }
  ]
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
  const [activeTab, setActiveTab] = useState<'chats' | 'groups' | 'discover' | 'requests'>('chats');
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Group Study State
  const [groups, setGroups] = useState<StudyGroup[]>(DEFAULT_STUDY_GROUPS);
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null);
  const [groupConversations, setGroupConversations] = useState<Record<string, any[]>>(DEFAULT_GROUP_CONVERSATIONS);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSubject, setNewGroupSubject] = useState('Physics');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupAvatar, setNewGroupAvatar] = useState('⚛️');
  const [copiedToast, setCopiedToast] = useState(false);

  const incomingIds = useMemo(() => new Set((social?.follow_requests_incoming || []).map((x) => x.sender_id)), [social]);
  const outgoingIds = useMemo(() => new Set((social?.follow_requests_outgoing || []).map((x) => x.receiver_id)), [social]);
  const connected = useMemo(() => new Set(social?.connected || []), [social]);

  // Load saved custom groups from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lyceum_study_groups');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const ids = new Set(DEFAULT_STUDY_GROUPS.map(g => g.id));
          const custom = parsed.filter((g: any) => !ids.has(g.id));
          setGroups([...DEFAULT_STUDY_GROUPS, ...custom]);
        }
      }
    } catch {}
  }, []);

  async function refresh() {
    try {
      const r = await api<Social>('/api/advanced/social');
      setSocial(r);
      if (!selectedUser && !selectedGroup && r.connected?.length > 0) {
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
  }, [messages, selectedGroup, groupConversations]);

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

  function startGroupCall(isVideo = true) {
    if (!selectedGroup) return;
    const callId = `${selectedGroup.id}-${new Date().toISOString().slice(0, 10)}`;
    window.location.href = `/call/${encodeURIComponent(callId)}?video=${isVideo ? '1' : '0'}`;
  }

  function copyGroupLink() {
    if (!selectedGroup) return;
    const url = typeof window !== 'undefined' ? `${window.location.origin}/call/${selectedGroup.id}` : '';
    navigator.clipboard?.writeText(url);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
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
    setSelectedGroup(null);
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

  function openGroupChat(group: StudyGroup) {
    setSelectedUser('');
    setSelectedGroup(group);
    setMsg('');
  }

  function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const newGrp: StudyGroup = {
      id: `grp_${Date.now()}`,
      name: newGroupName.trim(),
      subject: newGroupSubject,
      description: newGroupDesc.trim() || 'Collaborative study space for peer discussions.',
      avatar: newGroupAvatar || '📚',
      members_count: 1,
      created_at: 'Just now'
    };

    const updatedGroups = [newGrp, ...groups];
    setGroups(updatedGroups);
    try {
      localStorage.setItem('lyceum_study_groups', JSON.stringify(updatedGroups));
    } catch {}

    setGroupConversations(prev => ({
      ...prev,
      [newGrp.id]: [
        {
          id: `welcome-${Date.now()}`,
          sender_id: 'system',
          sender_name: 'Lyceum Study Guide',
          body: `Welcome to "${newGrp.name}"! Start the peer discussion or invite friends with the video classroom button above.`,
          created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]
    }));

    setSelectedGroup(newGrp);
    setSelectedUser('');
    setShowCreateGroupModal(false);
    setNewGroupName('');
    setNewGroupDesc('');
  }

  async function send() {
    if (!text.trim()) return;
    const bodyText = text.trim();
    setText('');
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 1. Group Chat Send
    if (selectedGroup) {
      const newMsg = {
        id: `gmsg-${Date.now()}`,
        sender_id: 'me',
        sender_name: 'You (Scholar)',
        body: bodyText,
        created_at: nowTime,
      };

      setGroupConversations(prev => ({
        ...prev,
        [selectedGroup.id]: [...(prev[selectedGroup.id] || []), newMsg]
      }));

      // Peer automated response for lively discussion
      setTimeout(() => {
        const peerResponses: Record<string, string[]> = {
          Physics: [
            'Spot on! That aligns directly with the conservation of energy principle.',
            'Great observation. Should we open the 3Blue1Brown visual engine to verify the vectors?',
            'Exactly! Let me know if you want to hop on the group video call to review this.'
          ],
          Mathematics: [
            'Brilliant proof step! That solves the tricky edge case.',
            'Agreed. Substituting those values confirms the theorem perfectly.',
            'Nice insight! Adding this to our shared study revision notes.'
          ],
          'Computer Science': [
            'Clean logic! The algorithmic time complexity remains strictly O(N log N).',
            'Works seamlessly! Codex synthesizer handles this exact architecture pattern.',
            'Let us test this in the live canvas sandbox right now!'
          ],
          Biology: [
            'Precisely how the biochemical cascade functions at the cellular level.',
            'Very clear explanation. Key concept for the board exam scoring questions!',
            'Understood! The feedback inhibition loop prevents substrate overload.'
          ]
        };
        const pool = peerResponses[selectedGroup.subject] || [
          'Excellent study point! Let us keep building on this.',
          'Understood. Everyone please review before our group video class!',
          'Agreed! Thanks for sharing with the group.'
        ];
        const randomResp = pool[Math.floor(Math.random() * pool.length)];

        setGroupConversations(prev => ({
          ...prev,
          [selectedGroup.id]: [
            ...(prev[selectedGroup.id] || []),
            {
              id: `gpeer-${Date.now()}`,
              sender_id: 'study_peer',
              sender_name: 'Aarav (Study Peer)',
              body: randomResp,
              created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]
        }));
      }, 750);
      return;
    }

    // 2. 1-on-1 Direct Message Send
    if (!selectedUser) return;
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

  const currentGroupMessages = selectedGroup ? (groupConversations[selectedGroup.id] || []) : [];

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
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.95) 100%)',
          borderRadius: 20,
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.4)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 26 }}>🌐</span>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#f8fafc' }}>
              People, Study Groups & Video Calling
            </h1>
          </div>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: 14 }}>
            Connect with scholars worldwide, join active collaborative study circles, and launch instant encrypted WebRTC video classrooms.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-primary"
            style={{
              padding: '10px 18px',
              borderRadius: 12,
              background: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
              border: 'none',
              fontWeight: 700,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
            }}
            onClick={() => setShowCreateGroupModal(true)}
          >
            <span>👥</span>
            <span>+ Create Study Group</span>
          </button>
        </div>
      </section>

      {/* Main WhatsApp Grid View */}
      <div
        className="social-layout card"
        style={{
          display: 'grid',
          gridTemplateColumns: '340px 1fr',
          minHeight: '620px',
          height: '75vh',
          marginTop: 18,
          borderRadius: 20,
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Left Column: WhatsApp Contact & Group List */}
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
              padding: '12px 10px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              gap: 6,
            }}
          >
            <button
              className={`btn ${activeTab === 'chats' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 12, fontWeight: 700 }}
              onClick={() => setActiveTab('chats')}
            >
              Chats ({social.connected.length})
            </button>
            <button
              className={`btn ${activeTab === 'groups' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 12, fontWeight: 700, background: activeTab === 'groups' ? '#0284c7' : 'transparent' }}
              onClick={() => setActiveTab('groups')}
            >
              👥 Groups ({groups.length})
            </button>
            <button
              className={`btn ${activeTab === 'discover' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 12 }}
              onClick={() => setActiveTab('discover')}
            >
              Discover
            </button>
            <button
              className={`btn ${activeTab === 'requests' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, padding: '7px 0', fontSize: 12 }}
              onClick={() => setActiveTab('requests')}
            >
              Requests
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
                placeholder="Search @username or study group…"
              />
              <button className="btn btn-primary" style={{ padding: '8px 12px' }} onClick={search}>
                🔍
              </button>
            </div>
          </div>

          {/* List Content */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {/* 1. CHATS TAB */}
            {activeTab === 'chats' && (
              <div>
                {social.connected.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', opacity: 0.6, fontSize: 13 }}>
                    <p>No active 1-on-1 chats yet.</p>
                    <button
                      className="btn btn-ghost"
                      style={{ fontSize: 12, marginTop: 8 }}
                      onClick={() => setActiveTab('groups')}
                    >
                      Browse Collaborative Groups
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
                          Tap to open direct chat
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 2. GROUPS TAB */}
            {activeTab === 'groups' && (
              <div>
                <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <button
                    onClick={() => setShowCreateGroupModal(true)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'rgba(56, 189, 248, 0.12)',
                      border: '1px dashed #38bdf8',
                      color: '#38bdf8',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <span>➕</span> Create New Study Group
                  </button>
                </div>

                {groups.map((g) => {
                  const isSelected = selectedGroup?.id === g.id;
                  return (
                    <div
                      key={g.id}
                      onClick={() => openGroupChat(g)}
                      style={{
                        padding: '14px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        cursor: 'pointer',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                        background: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                        borderLeft: isSelected ? '3px solid #38bdf8' : '3px solid transparent',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 12,
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 22,
                          flexShrink: 0,
                        }}
                      >
                        {g.avatar}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <b style={{ fontSize: 13, color: isSelected ? '#38bdf8' : '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {g.name}
                          </b>
                          <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontWeight: 700 }}>
                            {g.subject}
                          </span>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          👥 {g.members_count} Scholars · {g.created_at}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 3. DISCOVER TAB */}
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

            {/* 4. REQUESTS TAB */}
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

        {/* Right Column: WhatsApp Chat & Group Calling Canvas */}
        <main style={{ display: 'flex', flexDirection: 'column', background: '#070a14' }}>
          {selectedGroup ? (
            /* GROUP CHAT VIEW */
            <>
              <div
                style={{
                  padding: '14px 20px',
                  background: 'rgba(16, 24, 48, 0.85)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      background: 'rgba(56, 189, 248, 0.15)',
                      border: '1px solid #38bdf8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 24,
                    }}
                  >
                    {selectedGroup.avatar}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h3 style={{ margin: 0, fontSize: 16, color: '#f8fafc', fontWeight: 800 }}>
                        {selectedGroup.name}
                      </h3>
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#0284c7', color: '#fff', fontWeight: 700 }}>
                        {selectedGroup.subject}
                      </span>
                    </div>
                    <small style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#34d399' }} />
                      👥 {selectedGroup.members_count} Scholars in Group Room
                    </small>
                  </div>
                </div>

                {/* Group Calling Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className="btn btn-ghost"
                    onClick={copyGroupLink}
                    title="Copy Meeting Invite Link"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, fontSize: 12 }}
                  >
                    <span>🔗</span>
                    <span>{copiedToast ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => startGroupCall(false)}
                    title="Start Group Audio Room"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, fontSize: 12 }}
                  >
                    <span>📞</span>
                    <span>Audio Room</span>
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => startGroupCall(true)}
                    title="Start Group Video Classroom"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, background: 'linear-gradient(135deg, #4f46e5, #0284c7)', fontSize: 12, fontWeight: 700 }}
                  >
                    <span>📹</span>
                    <span>Video Classroom</span>
                  </button>
                </div>
              </div>

              {/* Group Message Stream */}
              <div
                style={{
                  flex: 1,
                  padding: '20px 24px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {/* Group Notice Header */}
                <div style={{
                  padding: '10px 16px',
                  borderRadius: 10,
                  background: 'rgba(56, 189, 248, 0.08)',
                  border: '1px solid rgba(56, 189, 248, 0.2)',
                  fontSize: 12,
                  color: '#94a3b8',
                  textAlign: 'center',
                  marginBottom: 8,
                }}>
                  🔒 <strong>Encrypted Study Room:</strong> {selectedGroup.description}
                </div>

                {currentGroupMessages.map((m) => {
                  const isMe = m.sender_id === 'me';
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
                      {!isMe && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#38bdf8', marginBottom: 3 }}>
                          {m.sender_name || `@${m.sender_id}`}
                        </div>
                      )}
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
                })}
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
                  placeholder={`Post message to ${selectedGroup.name}…`}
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
                    background: '#0284c7',
                  }}
                  disabled={!text.trim()}
                  onClick={send}
                >
                  ➤
                </button>
              </div>
            </>
          ) : selectedUser ? (
            /* 1-ON-1 DIRECT CHAT VIEW */
            <>
              {/* Active Contact Header */}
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
              <h3 style={{ fontSize: 18, color: '#f8fafc', marginBottom: 6 }}>Lyceum Study & Calling Hub</h3>
              <p style={{ maxWidth: 360, fontSize: 13, margin: '0 auto' }}>
                Select a mutual scholar connection or browse active study groups to message and start encrypted video classrooms.
              </p>
            </div>
          )}
        </main>
      </div>

      {/* CREATE NEW STUDY GROUP MODAL */}
      {showCreateGroupModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#0f172a',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              borderRadius: 20,
              padding: 24,
              maxWidth: 480,
              width: '100%',
              boxShadow: '0 20px 50px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>👥</span> Create New Study Group
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateGroupModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 18, cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateGroup} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>
                  Group Name
                </label>
                <input
                  className="input"
                  style={{ width: '100%', padding: '10px 14px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, color: '#fff' }}
                  placeholder="e.g. JEE 2026 Physics Sprint"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>
                    Subject
                  </label>
                  <select
                    className="select"
                    style={{ width: '100%', padding: '10px 14px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, color: '#fff' }}
                    value={newGroupSubject}
                    onChange={(e) => setNewGroupSubject(e.target.value)}
                  >
                    <option value="Physics">Physics ⚛️</option>
                    <option value="Mathematics">Mathematics 📐</option>
                    <option value="Computer Science">Computer Science 💻</option>
                    <option value="Biology">Biology 🧬</option>
                    <option value="Chemistry">Chemistry 🧪</option>
                    <option value="General">General Study 📚</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>
                    Icon Emoji
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['⚛️', '📐', '💻', '🧬', '🧪', '📚', '🚀'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setNewGroupAvatar(em)}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 8,
                          background: newGroupAvatar === em ? '#0284c7' : 'rgba(255,255,255,0.06)',
                          border: newGroupAvatar === em ? '1px solid #38bdf8' : '1px solid transparent',
                          fontSize: 16,
                          cursor: 'pointer',
                        }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>
                  Description / Topic Focus
                </label>
                <textarea
                  className="input"
                  style={{ width: '100%', padding: '10px 14px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, color: '#fff', minHeight: 70 }}
                  placeholder="What will members study and discuss in this group?"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: 1, padding: '10px 0' }}
                  onClick={() => setShowCreateGroupModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 2, padding: '10px 0', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', color: '#000', fontWeight: 800 }}
                  disabled={!newGroupName.trim()}
                >
                  Create & Launch Group 🚀
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {msg && (
        <div className="resource notice" style={{ marginTop: 14 }} role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
