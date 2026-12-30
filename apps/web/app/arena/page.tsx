'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Tab = 'doubts' | 'channels' | 'leagues';

interface DoubtRow {
  id: number;
  subject: string;
  chapter: string;
  title: string;
  body_markdown: string;
  visibility: 'school_private' | 'global';
  status: string;
  upvotes: number;
  author_name: string;
}

interface ChannelRow {
  id: number;
  slug: string;
  name: string;
  topic: string;
}

interface ChannelMsg {
  id: number;
  user_id: string;
  author_name: string;
  body_markdown: string;
  created_at: string;
}

interface LeagueMe {
  league: string;
  total_xp: number;
  weekly_xp: number;
  progress_percent: number;
  verified_doubt_solves: number;
  independent_retries_mastered: number;
  timed_exams_passed: number;
}

interface LeaderboardData {
  season_week: string;
  scholars: Array<{ rank: number; name: string; weekly_xp: number; league: string }>;
  school_challenge: Array<{ rank: number; institution_name: string; weekly_xp: number; active_learners: number }>;
}

export default function MultiplayerHubPage() {
  const [tab, setTab] = useState<Tab>('doubts');
  const [authError, setAuthError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Doubt World state
  const [doubts, setDoubts] = useState<DoubtRow[]>([]);
  const [dSubject, setDSubject] = useState('Mathematics');
  const [dChapter, setDChapter] = useState('Matrices');
  const [dTitle, setDTitle] = useState('');
  const [dBody, setDBody] = useState('');
  const [dVis, setDVis] = useState<'school_private' | 'global'>('global');

  // Channels state
  const [channels, setChannels] = useState<ChannelRow[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<number | null>(null);
  const [channelMsgs, setChannelMsgs] = useState<ChannelMsg[]>([]);
  const [msgInput, setMsgInput] = useState('');

  // Leagues state
  const [leagueMe, setLeagueMe] = useState<LeagueMe | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardData | null>(null);

  async function api<T>(path: string, method: 'GET' | 'POST' = 'GET', body?: object): Promise<T> {
    const res = await fetch('/api/tier3/' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) setAuthError(data.detail || 'Sign in at /school to join live multiplayer collaboration.');
      throw new Error(data.detail || 'Request failed.');
    }
    setAuthError('');
    return data as T;
  }

  async function loadAll() {
    try {
      const [dRes, cRes, lMe, lb] = await Promise.all([
        api<{ doubts: DoubtRow[] }>('doubt-world/questions'),
        api<{ channels: ChannelRow[] }>('channels'),
        api<LeagueMe>('leagues/me'),
        api<LeaderboardData>('leagues/leaderboard'),
      ]);
      setDoubts(dRes.doubts);
      setChannels(cRes.channels);
      setLeagueMe(lMe);
      setLeaderboard(lb);
      if (cRes.channels.length > 0 && activeChannelId === null) {
        const firstId = cRes.channels[0].id;
        setActiveChannelId(firstId);
        const mRes = await api<{ messages: ChannelMsg[] }>(`channels/${firstId}/messages`);
        setChannelMsgs(mRes.messages);
      }
    } catch {}
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function openChannel(cid: number) {
    setActiveChannelId(cid);
    try {
      const mRes = await api<{ messages: ChannelMsg[] }>(`channels/${cid}/messages`);
      setChannelMsgs(mRes.messages);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not open channel.');
    }
  }

  async function handlePostDoubt(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg('');
    try {
      await api('doubt-world/questions', 'POST', {
        subject: dSubject,
        chapter: dChapter,
        title: dTitle,
        body_markdown: dBody,
        visibility: dVis,
      });
      setDTitle('');
      setDBody('');
      setStatusMsg('Doubt published to live PostgreSQL Doubt World.');
      await loadAll();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not publish doubt.');
    }
  }

  async function handleSendChannelMsg(e: React.FormEvent) {
    e.preventDefault();
    if (!activeChannelId || !msgInput.trim()) return;
    setStatusMsg('');
    try {
      await api(`channels/${activeChannelId}/messages`, 'POST', { body_markdown: msgInput.trim() });
      setMsgInput('');
      await openChannel(activeChannelId);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not post message.');
    }
  }

  const card: React.CSSProperties = {
    padding: '18px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '12px',
  };

  return (
    <main id="main-content" style={{ maxWidth: '1040px', margin: '0 auto', padding: '24px 16px 72px', display: 'grid', gap: '16px' }}>
      <header style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Lyceum Live Collaboration · PostgreSQL Persisted · Zero Click-Farming
            </span>
            <h1 style={{ margin: '4px 0 0', fontSize: '26px' }}>Doubt World, Study Channels &amp; Academic Leagues</h1>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link href="/study-rooms" style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', fontSize: '13px', fontWeight: 600 }}>
              Live Study Rooms
            </Link>
            <Link href="/school" style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', fontSize: '13px', fontWeight: 600 }}>
              School Sign In
            </Link>
          </div>
        </div>
        <nav style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setTab('doubts')} aria-pressed={tab === 'doubts'}>Live Doubt World ({doubts.length})</button>
          <button type="button" onClick={() => setTab('channels')} aria-pressed={tab === 'channels'}># Study Channels ({channels.length})</button>
          <button type="button" onClick={() => setTab('leagues')} aria-pressed={tab === 'leagues'}>Academic Leagues &amp; School Challenge</button>
        </nav>
      </header>

      {authError && (
        <section role="alert" style={card}>
          <strong>Authentication Required:</strong> {authError}{' '}
          <Link href="/school">Sign in with your Lyceum account →</Link>
        </section>
      )}

      {statusMsg && <div role="status" style={card}>{statusMsg}</div>}

      {!authError && tab === 'doubts' && (
        <>
          <form onSubmit={handlePostDoubt} style={card}>
            <h2 style={{ margin: 0, fontSize: '17px' }}>Ask a Live Doubt (LaTeX Supported · Anti-Spam Moderated)</h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input aria-label="Doubt subject" value={dSubject} onChange={(e) => setDSubject(e.target.value)} required placeholder="Subject" style={{ flex: '1 1 140px', padding: '8px' }} />
              <input aria-label="Doubt chapter" value={dChapter} onChange={(e) => setDChapter(e.target.value)} required placeholder="Chapter" style={{ flex: '1 1 160px', padding: '8px' }} />
              <select aria-label="Doubt visibility" value={dVis} onChange={(e) => setDVis(e.target.value as 'school_private' | 'global')} style={{ padding: '8px' }}>
                <option value="global">Global Doubt World</option>
                <option value="school_private">School-Private Only</option>
              </select>
            </div>
            <input aria-label="Doubt title" value={dTitle} onChange={(e) => setDTitle(e.target.value)} required minLength={5} placeholder="Clear question title (e.g. Why does det(2A) = 4 det(A) for 2x2 matrices?)" style={{ padding: '9px' }} />
            <textarea aria-label="Doubt body" value={dBody} onChange={(e) => setDBody(e.target.value)} required minLength={10} rows={3} placeholder="Explain what you tried so peers and teachers can diagnose the exact step..." style={{ padding: '9px' }} />
            <button type="submit" style={{ justifySelf: 'start', padding: '9px 16px', fontWeight: 600 }}>Publish Live Doubt</button>
          </form>

          <section style={card}>
            <h2 style={{ margin: 0, fontSize: '17px' }}>Live Server-Persisted Doubts</h2>
            {doubts.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>No doubts published yet. Post the first question above!</p>
            ) : (
              doubts.map((d) => (
                <article key={d.id} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', display: 'grid', gap: '4px' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    {d.subject} · {d.chapter} · <strong>{d.visibility}</strong> · {d.status.toUpperCase()} · by {d.author_name}
                  </div>
                  <strong>{d.title}</strong>
                  <p style={{ margin: 0, fontSize: '14px' }}>{d.body_markdown}</p>
                </article>
              ))
            )}
          </section>
        </>
      )}

      {!authError && tab === 'channels' && (
        <section style={card}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Slack-Style Academic Channels (Minor-Safe · Mutual-Follow DM Guard)</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {channels.map((c) => (
              <button key={c.id} type="button" onClick={() => void openChannel(c.id)} aria-pressed={activeChannelId === c.id}>
                {c.name}
              </button>
            ))}
          </div>
          <div style={{ display: 'grid', gap: '8px', padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', minHeight: '140px' }}>
            {channelMsgs.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>No messages in this channel yet. Start an academic discussion below.</p>
            ) : (
              channelMsgs.map((m) => (
                <div key={m.id} style={{ fontSize: '14px' }}>
                  <strong>{m.author_name}:</strong> {m.body_markdown}
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendChannelMsg} style={{ display: 'flex', gap: '8px' }}>
            <input aria-label="Channel message" value={msgInput} onChange={(e) => setMsgInput(e.target.value)} required placeholder="Share a formula, derivation step, or question..." style={{ flex: 1, padding: '9px' }} />
            <button type="submit" style={{ padding: '9px 16px', fontWeight: 600 }}>Send to Channel</button>
          </form>
        </section>
      )}

      {!authError && tab === 'leagues' && (
        <section style={card}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Seasonal Academic Leagues (Verified Learning Only)</h2>
          {leagueMe && (
            <div style={{ padding: '14px', borderRadius: '10px', border: '1px solid var(--border)', display: 'grid', gap: '6px' }}>
              <strong style={{ fontSize: '18px' }}>{leagueMe.league} · {leagueMe.total_xp} Verified XP</strong>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                This week: {leagueMe.weekly_xp} XP · Doubt solves: {leagueMe.verified_doubt_solves} · Independent retries: {leagueMe.independent_retries_mastered} · Timed exams: {leagueMe.timed_exams_passed}
              </div>
            </div>
          )}
          {leaderboard && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>Top Scholars ({leaderboard.season_week})</h3>
                {leaderboard.scholars.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>No verified weekly XP recorded yet.</p>
                ) : (
                  leaderboard.scholars.map((s) => (
                    <div key={s.rank} style={{ fontSize: '13.5px', padding: '4px 0' }}>
                      #{s.rank} <strong>{s.name}</strong> — {s.weekly_xp} XP ({s.league})
                    </div>
                  ))
                )}
              </div>
              <div style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>School-vs-School Weekly Challenge</h3>
                {leaderboard.school_challenge.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>No schools on the board yet this week.</p>
                ) : (
                  leaderboard.school_challenge.map((sc) => (
                    <div key={sc.rank} style={{ fontSize: '13.5px', padding: '4px 0' }}>
                      #{sc.rank} <strong>{sc.institution_name}</strong> — {sc.weekly_xp} XP ({sc.active_learners} learners)
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
