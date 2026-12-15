'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { loadMasteryState, logStudyActivity } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

interface PeerProfile {
  id: string;
  name: string;
  handle: string;
  school: string;
  countryBoard: string;
  streakDays: number;
  weeklyHours: number[];
  subjectMastery: Record<string, number>;
  examAvgPct: number;
}

interface GroupMsg {
  id: string;
  sender: string;
  text: string;
  time: string;
  tag?: string;
}

interface SchoolStudyGroup {
  id: string;
  inviteCode: string;
  name: string;
  kind: 'School Group' | 'Friend Circle' | 'Global Board';
  board: string;
  membersCount: number;
  messages: GroupMsg[];
}

const GROUPS_STORAGE_KEY = 'lyceum_community_groups_v30';
const FRIENDS_STORAGE_KEY = 'lyceum_community_friends_v30';

const DEFAULT_PEERS: PeerProfile[] = [
  {
    id: 'peer-1',
    name: 'Aarav Mehta',
    handle: '@aarav_phy',
    school: 'Delhi Public Academy',
    countryBoard: 'India · CBSE / JEE',
    streakDays: 14,
    weeklyHours: [2.5, 3.2, 2.8, 4.0, 3.5, 5.0, 4.2],
    subjectMastery: { Physics: 88, Mathematics: 84, Chemistry: 79, Biology: 71, CS: 92 },
    examAvgPct: 87,
  },
  {
    id: 'peer-2',
    name: 'Sofia Chen',
    handle: '@sofia_calc',
    school: 'Stuyvesant STEM High',
    countryBoard: 'USA · AP Calculus & Physics',
    streakDays: 19,
    weeklyHours: [3.0, 3.5, 3.8, 3.2, 4.4, 4.8, 3.9],
    subjectMastery: { Physics: 82, Mathematics: 95, Chemistry: 85, Biology: 78, CS: 90 },
    examAvgPct: 91,
  },
  {
    id: 'peer-3',
    name: 'Omar Al-Mansoor',
    handle: '@omar_emsat',
    school: 'Dubai Modern Science School',
    countryBoard: 'UAE · EmSAT / IB HL',
    streakDays: 11,
    weeklyHours: [2.0, 2.5, 3.1, 2.9, 3.6, 4.1, 3.4],
    subjectMastery: { Physics: 85, Mathematics: 81, Chemistry: 90, Biology: 86, CS: 77 },
    examAvgPct: 84,
  },
  {
    id: 'peer-4',
    name: 'Hana Sato',
    handle: '@hana_mext',
    school: 'Tokyo Metropolitan High',
    countryBoard: 'Japan · MEXT STEM',
    streakDays: 22,
    weeklyHours: [3.4, 3.8, 4.1, 3.9, 4.2, 5.2, 4.6],
    subjectMastery: { Physics: 91, Mathematics: 93, Chemistry: 88, Biology: 82, CS: 89 },
    examAvgPct: 92,
  },
];

const DEFAULT_GROUPS: SchoolStudyGroup[] = [
  {
    id: 'grp-cbse-jee',
    inviteCode: 'GRP-1102',
    name: 'Class 11–12 Physics & Math Board Scholars',
    kind: 'School Group',
    board: 'India · CBSE / JEE / State Boards',
    membersCount: 34,
    messages: [
      {
        id: 'm1',
        sender: 'Aarav Mehta',
        text: 'Shared today NCERT Chapter 4 Electromagnetism derivation summary. Check the Gauss Law formula trap before the mock!',
        time: '09:40',
        tag: 'NOTES',
      },
      {
        id: 'm2',
        sender: 'Zoya Khan',
        text: 'Just finished the 2027 Predicted Physics paper — scored 21/24. Anyone up for a 45-min Live Classroom revision sprint?',
        time: '10:05',
        tag: 'EXAM',
      },
    ],
  },
  {
    id: 'grp-global-ib',
    inviteCode: 'GRP-4489',
    name: 'Global IB · IGCSE · A-Level & AP Circle',
    kind: 'Global Board',
    board: 'International · IB / UK / US',
    membersCount: 52,
    messages: [
      {
        id: 'm3',
        sender: 'Sofia Chen',
        text: 'Tip for Calculus optimization questions: always verify closed-interval endpoints alongside f\'(x) = 0 critical points.',
        time: '08:15',
        tag: 'CALCULUS',
      },
    ],
  },
  {
    id: 'grp-friends-builders',
    inviteCode: 'GRP-7721',
    name: 'Close Study Friends — Daily Accountability',
    kind: 'Friend Circle',
    board: 'All Subjects & Coding Quests',
    membersCount: 6,
    messages: [
      {
        id: 'm4',
        sender: 'Omar Al-Mansoor',
        text: 'Target today: 2 Textbook Chapters + 1 CoderX Binary Search quest + 15 Flashcards.',
        time: '07:50',
        tag: 'GOAL',
      },
    ],
  },
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SUBJECT_KEYS = ['Physics', 'Mathematics', 'Chemistry', 'Biology', 'CS'];

export default function CommunityGroupsChartsPage() {
  const [tab, setTab] = useState<'groups' | 'charts' | 'schools'>('groups');
  const [groups, setGroups] = useState<SchoolStudyGroup[]>(DEFAULT_GROUPS);
  const [activeGroupId, setActiveGroupId] = useState<string>(DEFAULT_GROUPS[0].id);
  const [peers, setPeers] = useState<PeerProfile[]>(DEFAULT_PEERS);
  const [comparePeerId, setComparePeerId] = useState<string>(DEFAULT_PEERS[0].id);
  const [myName, setMyName] = useState<string>('You');
  const [myXp, setMyXp] = useState<number>(120);
  const [myWeeklyHours, setMyWeeklyHours] = useState<number[]>([2.2, 2.8, 3.1, 3.6, 3.2, 4.5, 4.0]);

  // Chat & Create Group forms
  const [msgText, setMsgText] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupBoard, setNewGroupBoard] = useState('School Class · All Boards');
  const [newGroupKind, setNewGroupKind] = useState<SchoolStudyGroup['kind']>('School Group');
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendSchool, setNewFriendSchool] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    try {
      const savedG = localStorage.getItem(GROUPS_STORAGE_KEY);
      if (savedG) {
        const parsed = JSON.parse(savedG);
        if (Array.isArray(parsed) && parsed.length > 0) setGroups(parsed);
      }
      const savedF = localStorage.getItem(FRIENDS_STORAGE_KEY);
      if (savedF) {
        const parsed = JSON.parse(savedF);
        if (Array.isArray(parsed) && parsed.length > 0) setPeers(parsed);
      }
      const n = localStorage.getItem('lyceum_display_name') || localStorage.getItem('lyceum_username');
      if (n) setMyName(n);
      const mState = loadMasteryState();
      const computedXp = (mState?.events?.length || 0) * 25 + (mState?.focusMinutes || 0) * 2;
      if (computedXp > 0) setMyXp(computedXp);
    } catch {}
  }, []);

  const activeGroup = groups.find(g => g.id === activeGroupId) || groups[0];
  const comparePeer = peers.find(p => p.id === comparePeerId) || peers[0];

  const myMastery: Record<string, number> = useMemo(() => {
    const boost = Math.min(22, Math.floor(myXp / 40));
    return {
      Physics: Math.min(98, 74 + boost),
      Mathematics: Math.min(98, 76 + boost),
      Chemistry: Math.min(96, 70 + boost),
      Biology: Math.min(95, 68 + boost),
      CS: Math.min(99, 80 + boost),
    };
  }, [myXp]);

  function sendGroupMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgText.trim() || !activeGroup) return;
    const nextMsg: GroupMsg = {
      id: `gm-${Date.now()}`,
      sender: myName,
      text: msgText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const nextGroups = groups.map(g =>
      g.id === activeGroup.id ? { ...g, messages: [...g.messages, nextMsg] } : g
    );
    setGroups(nextGroups);
    try {
      localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(nextGroups));
    } catch {}
    setMsgText('');
    logStudyActivity('Study Group', `Posted in ${activeGroup.name.slice(0, 28)}`, 1);
  }

  function createGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const code = `GRP-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: SchoolStudyGroup = {
      id: `grp-${Date.now()}`,
      inviteCode: code,
      name: newGroupName.trim(),
      kind: newGroupKind,
      board: newGroupBoard.trim() || 'Global Curriculum',
      membersCount: 1,
      messages: [
        {
          id: `init-${Date.now()}`,
          sender: myName,
          text: `Created ${newGroupName.trim()}. Share invite code ${code} with classmates and friends.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          tag: 'CREATED',
        },
      ],
    };
    const next = [created, ...groups];
    setGroups(next);
    setActiveGroupId(created.id);
    try {
      localStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setNewGroupName('');
  }

  function addFriend(e: React.FormEvent) {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    const f: PeerProfile = {
      id: `peer-${Date.now()}`,
      name: newFriendName.trim(),
      handle: `@${newFriendName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      school: newFriendSchool.trim() || 'Partner School',
      countryBoard: 'Global Curriculum',
      streakDays: 5,
      weeklyHours: [2.0, 2.4, 2.9, 3.1, 3.0, 3.8, 3.5],
      subjectMastery: { Physics: 79, Mathematics: 83, Chemistry: 75, Biology: 74, CS: 81 },
      examAvgPct: 80,
    };
    const next = [f, ...peers];
    setPeers(next);
    setComparePeerId(f.id);
    try {
      localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setNewFriendName('');
    setNewFriendSchool('');
  }

  function logMyStudyHour() {
    setMyWeeklyHours(prev => {
      const next = [...prev];
      next[next.length - 1] = Number((next[next.length - 1] + 0.5).toFixed(1));
      return next;
    });
    logStudyActivity('Peer Chart', 'Logged +30m Deep Study Sprint', 2);
  }

  // SVG Line Chart Helper
  function buildPolyline(vals: number[], w: number, h: number, pad: number) {
    const maxVal = 6;
    return vals
      .map((v, i) => {
        const x = pad + (i / Math.max(1, vals.length - 1)) * (w - pad * 2);
        const y = h - pad - (Math.min(maxVal, v) / maxVal) * (h - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  const groupAvgHours = useMemo(() => {
    return DAYS.map((_, dayIdx) => {
      const sum = peers.reduce((acc, p) => acc + (p.weeklyHours[dayIdx] || 0), 0);
      return Number((sum / Math.max(1, peers.length)).toFixed(1));
    });
  }, [peers]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              FRIENDS, SCHOOL STUDY GROUPS &amp; PEER PROGRESS CHARTS
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Study Together. Compare Progress Charts. Win Exams as a Team.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Create school batches and close friend circles, exchange chapter derivations and exam alerts, benchmark your weekly study hours and subject mastery with live charts, and jump straight into a Live Group Classroom.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Link href="/study-rooms" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12.5, textDecoration: 'none' }}>
              Open Live Multi-User Study Rooms &amp; Video Doubts
            </Link>
            <button type="button" className={tab === 'groups' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 14px', fontSize: 12.5 }} onClick={() => setTab('groups')}>
              Study Groups &amp; Chat
            </button>
            <button type="button" className={tab === 'charts' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 14px', fontSize: 12.5 }} onClick={() => setTab('charts')}>
              Friend Progress Charts
            </button>
            <button type="button" className={tab === 'schools' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '8px 14px', fontSize: 12.5 }} onClick={() => setTab('schools')}>
              Friends &amp; School Hubs
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '8px 12px', fontSize: 12 }}
              onClick={() => {
                const md = [
                  `# Lyceum Study Group & Peer Benchmark Report`,
                  `Scholar: ${myName} (${myXp} XP) vs ${comparePeer.name} (${comparePeer.examAvgPct}% avg · ${comparePeer.streakDays}d streak)`,
                  '',
                  '## Subject Mastery Comparison',
                  ...SUBJECT_KEYS.map(s => `- **${s}:** ${myName} ${myMastery[s]}% vs ${comparePeer.name} ${comparePeer.subjectMastery[s]}%`),
                  '',
                  `## Active Group: ${activeGroup.name} (${activeGroup.inviteCode})`,
                  ...activeGroup.messages.map(m => `- [${m.time}] **${m.sender}:** ${m.text}`),
                ].join('\n');
                downloadTextFile('lyceum-peer-benchmark.md', md, 'text/markdown;charset=utf-8');
              }}
            >
              Export Report (.md)
            </button>
          </div>
        </div>
      </section>

      {/* TAB 1: Study Groups & Real-Time Chat */}
      {tab === 'groups' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 310px) minmax(0, 1fr)', gap: 14, alignItems: 'start' }}>
          {/* Left: Group List + Create School Group */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                YOUR GROUPS &amp; SCHOOL CIRCLES ({groups.length})
              </div>
              {groups.map(g => {
                const active = g.id === activeGroup.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGroupId(g.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 11px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      background: active ? 'var(--ly-color-surface-active)' : 'transparent',
                      border: active ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                      color: 'var(--ly-color-text-primary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="badge" style={{ fontSize: 9.5 }}>{g.kind}</span>
                      <span style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                        {g.membersCount} members
                      </span>
                    </div>
                    <strong style={{ fontSize: 13, marginTop: 2 }}>{g.name}</strong>
                    <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>{g.board}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={createGroup} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                CREATE SCHOOL OR FRIEND GROUP
              </div>
              <input className="input" style={{ fontSize: 12.5, padding: '7px 10px' }} value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="Group name (e.g. Grade 11-A Science)" required />
              <select className="select" style={{ fontSize: 12.5 }} value={newGroupKind} onChange={e => setNewGroupKind(e.target.value as any)}>
                <option value="School Group">School Group</option>
                <option value="Friend Circle">Friend Circle</option>
                <option value="Global Board">Global Board Circle</option>
              </select>
              <input className="input" style={{ fontSize: 12.5, padding: '7px 10px' }} value={newGroupBoard} onChange={e => setNewGroupBoard(e.target.value)} placeholder="Board / Exam focus" />
              <button type="submit" className="btn btn-primary" style={{ padding: '8px 12px', fontSize: 12 }}>
                + Create Group
              </button>
            </form>
          </aside>

          {/* Right: Active Group Chat Workspace */}
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                  <span className="badge">{activeGroup.kind}</span>
                  <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
                    CODE: {activeGroup.inviteCode}
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{activeGroup.name}</h2>
                <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)', marginTop: 2 }}>
                  {activeGroup.board} · {activeGroup.membersCount} scholars
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '7px 11px', fontSize: 11.5 }}
                  onClick={() => {
                    navigator.clipboard?.writeText(activeGroup.inviteCode);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                >
                  {copiedCode ? 'Code Copied' : 'Copy Invite Code'}
                </button>
                <Link
                  href={`/live-class?room=${encodeURIComponent(activeGroup.inviteCode)}`}
                  className="btn btn-primary"
                  style={{ padding: '7px 12px', fontSize: 11.5, textDecoration: 'none' }}
                >
                  Start Group Live Class
                </Link>
              </div>
            </div>

            <div style={{ flex: 1, maxHeight: 370, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activeGroup.messages.map(m => (
                <div
                  key={m.id}
                  style={{
                    padding: '11px 13px',
                    borderRadius: 10,
                    background: m.sender === myName ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                    border: '1px solid var(--ly-color-border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <strong style={{ fontSize: 12.5 }}>{m.sender}</strong>
                      {m.tag && <span className="badge" style={{ fontSize: 9.5 }}>{m.tag}</span>}
                    </div>
                    <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                      {m.time}
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>{m.text}</div>
                </div>
              ))}
            </div>

            <form onSubmit={sendGroupMessage} style={{ display: 'flex', gap: 8, paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
              <input
                className="input"
                style={{ flex: 1, fontSize: 13 }}
                value={msgText}
                onChange={e => setMsgText(e.target.value)}
                placeholder="Share a study tip, question, formula, or exam update with the group..."
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '9px 18px', fontSize: 12.5 }}>
                Send
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: Friend & Peer Progress Comparison Charts (Pure SVG Monochrome) */}
      {tab === 'charts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="card" style={{ padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                HEAD-TO-HEAD PEER ANALYTICS
              </div>
              <h2 style={{ margin: '3px 0 0', fontSize: 18, fontWeight: 700 }}>
                {myName} vs {comparePeer.name} ({comparePeer.countryBoard})
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select className="select" value={comparePeerId} onChange={e => setComparePeerId(e.target.value)}>
                {peers.map(p => (
                  <option key={p.id} value={p.id}>
                    Compare with: {p.name} ({p.handle})
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }} onClick={logMyStudyHour}>
                + Log 30m Study Now
              </button>
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
            {/* Chart 1: 7-Day Study Hours SVG Line Chart */}
            <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  7-DAY STUDY HOURS TRAJECTORY
                </span>
                <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)' }}>
                  Solid: {myName} · Dashed: {comparePeer.name.split(' ')[0]}
                </span>
              </div>
              <svg viewBox="0 0 460 220" style={{ width: '100%', height: 220, overflow: 'visible' }} role="img" aria-label="Weekly Study Hours Comparison Chart">
                {[0, 2, 4, 6].map(val => {
                  const y = 190 - (val / 6) * 160;
                  return (
                    <g key={val}>
                      <line x1={34} y1={y} x2={436} y2={y} stroke="currentColor" strokeOpacity={0.12} strokeWidth={1} />
                      <text x={8} y={y + 4} fill="currentColor" opacity={0.55} fontSize={10} fontFamily="monospace">
                        {val}h
                      </text>
                    </g>
                  );
                })}
                {/* Group Average subtle line */}
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.28}
                  strokeWidth={1.5}
                  strokeDasharray="2 4"
                  points={buildPolyline(groupAvgHours, 460, 220, 30)}
                />
                {/* Friend dashed line */}
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.6}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  points={buildPolyline(comparePeer.weeklyHours, 460, 220, 30)}
                />
                {/* User solid line */}
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={1}
                  strokeWidth={2.6}
                  points={buildPolyline(myWeeklyHours, 460, 220, 30)}
                />
                {DAYS.map((d, i) => {
                  const x = 30 + (i / 6) * 400;
                  const y = 190 - (Math.min(6, myWeeklyHours[i]) / 6) * 160;
                  return (
                    <g key={d}>
                      <circle cx={x} cy={y} r={3.5} fill="currentColor" />
                      <text x={x} y={212} textAnchor="middle" fill="currentColor" opacity={0.65} fontSize={10} fontFamily="monospace">
                        {d}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)' }}>
                <span>Your Total: {myWeeklyHours.reduce((a, b) => a + b, 0).toFixed(1)} hrs</span>
                <span>{comparePeer.name.split(' ')[0]}: {comparePeer.weeklyHours.reduce((a, b) => a + b, 0).toFixed(1)} hrs</span>
              </div>
            </section>

            {/* Chart 2: Subject Mastery Grouped Bar Chart */}
            <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  SUBJECT MASTERY COMPARISON (%)
                </span>
                <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  Top Bar: You · Lower: Peer
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {SUBJECT_KEYS.map(subj => {
                  const mine = myMastery[subj] || 70;
                  const theirs = comparePeer.subjectMastery[subj] || 75;
                  return (
                    <div key={subj} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <strong>{subj}</strong>
                        <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
                          You {mine}% · {comparePeer.name.split(' ')[0]} {theirs}%
                        </span>
                      </div>
                      <div style={{ height: 7, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
                        <div style={{ width: `${mine}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
                      </div>
                      <div style={{ height: 5, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
                        <div style={{ width: `${theirs}%`, height: '100%', background: 'var(--ly-color-text-muted)', opacity: 0.7 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Peer Leaderboard Table */}
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              FRIEND &amp; SCHOOL GROUP BENCHMARK TABLE
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--ly-color-border-default)', textAlign: 'left', color: 'var(--ly-color-text-muted)', fontSize: 11, textTransform: 'uppercase' }}>
                    <th style={{ padding: '8px 6px' }}>Scholar</th>
                    <th style={{ padding: '8px 6px' }}>School &amp; Board</th>
                    <th style={{ padding: '8px 6px' }}>Weekly Hours</th>
                    <th style={{ padding: '8px 6px' }}>Streak</th>
                    <th style={{ padding: '8px 6px' }}>Exam Avg</th>
                  </tr>
                </thead>
                <tbody>
                  {peers.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
                      <td style={{ padding: '10px 6px', fontWeight: 600 }}>{p.name} <span style={{ color: 'var(--ly-color-text-muted)', fontWeight: 400 }}>{p.handle}</span></td>
                      <td style={{ padding: '10px 6px', color: 'var(--ly-color-text-secondary)' }}>{p.school} · {p.countryBoard}</td>
                      <td style={{ padding: '10px 6px', fontFamily: 'var(--ly-font-family-mono)' }}>{p.weeklyHours.reduce((a, b) => a + b, 0).toFixed(1)}h</td>
                      <td style={{ padding: '10px 6px', fontFamily: 'var(--ly-font-family-mono)' }}>{p.streakDays}d</td>
                      <td style={{ padding: '10px 6px', fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>{p.examAvgPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Friends & School Hubs */}
      {tab === 'schools' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              ADD STUDY FRIEND TO CHARTS
            </div>
            <form onSubmit={addFriend} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input" value={newFriendName} onChange={e => setNewFriendName(e.target.value)} placeholder="Friend full name" required />
              <input className="input" value={newFriendSchool} onChange={e => setNewFriendSchool(e.target.value)} placeholder="School / College name" />
              <button type="submit" className="btn btn-primary" style={{ padding: '9px 14px', fontSize: 12.5 }}>
                + Add Friend &amp; Compare Charts
              </button>
            </form>
          </section>

          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              CONNECTED FRIENDS ({peers.length})
            </div>
            {peers.map(p => (
              <div key={p.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 13 }}>{p.name}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>{p.school} · {p.countryBoard}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '5px 10px', fontSize: 11 }}
                  onClick={() => {
                    setComparePeerId(p.id);
                    setTab('charts');
                  }}
                >
                  View Chart
                </button>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
