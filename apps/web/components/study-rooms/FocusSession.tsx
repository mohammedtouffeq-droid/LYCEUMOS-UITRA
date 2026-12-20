'use client';

import React, { useEffect, useState } from 'react';
import { focusDurations, focusPost, readFocus, timeLeft, type FocusDuration } from '../../lib/roomFocus';
import type { ReactionRecord, RoomMessageRecord } from '../../lib/supabaseStudyRooms';

type Props = {
  channelId: string;
  message: RoomMessageRecord | null;
  reactions: ReactionRecord[];
  me?: string;
  busy: boolean;
  start: (body: string) => Promise<boolean>;
  react: (id: string, code: ReactionRecord['reaction_code']) => Promise<void>;
};

export default function FocusSession({ channelId, message, reactions, me, busy, start, react }: Props) {
  const [goal, setGoal] = useState('');
  const [minutes, setMinutes] = useState<FocusDuration>(25);
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [saving, setSaving] = useState(false);
  const session = message && readFocus(message, channelId);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const draft = params.get('goal')?.slice(0, 140);
    if (draft && !session) {
      setGoal(draft);
      setEditing(true);
    }
  }, [channelId]);

  const end = session?.end;
  const left = session ? timeLeft(session.end, session.seconds, now) : 0;
  const running = left > 0;

  useEffect(() => {
    if (!end) return;
    setNow(Date.now());
    setEditing(false);
    if (end <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= end) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [end]);

  const palette = { fontSize: 12, padding: '7px 11px' };
  return (
    <section className="card" aria-label="Group focus" data-testid="focus-session"
      style={{ padding: 16, display: 'grid', gap: 10, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 14 }}>{running ? 'Studying together' : session ? 'Session complete' : 'Group focus'}</strong>
        {running ? (
          <strong role="timer" style={{ fontVariantNumeric: 'tabular-nums', fontSize: 22 }}>
            {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
          </strong>
        ) : (
          <button className="btn btn-ghost" style={palette} aria-expanded={editing} onClick={() => setEditing(!editing)}>
            {editing ? 'Cancel' : 'New session'}
          </button>
        )}
      </div>
      {session && !editing ? (
        <>
          <div dir="auto" style={{ overflowWrap: 'anywhere' }}>{session.goal}</div>
          {running && <progress aria-label="Session progress" style={{ width: '100%', accentColor: '#059669' }}
            value={session.seconds - left} max={session.seconds} />}
          <div style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)', overflowWrap: 'anywhere' }}>
            {message?.sender_name} · {session.seconds / 60} min · {running ? 'Ends' : 'Ended'} {new Date(session.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {([['+1', 'Joined'], ['VERIFY', 'Need help'], ['SOLVED', 'Done']] as const).map(([code, label]) => {
              const users = new Set(reactions.filter(r => r.message_id === session.id && r.reaction_code === code).map(r => r.scholar_id));
              const mine = !!me && users.has(me);
              return <button key={code} aria-pressed={mine} disabled={busy || saving} style={palette}
                className={mine ? 'btn btn-primary' : 'btn btn-ghost'}
                onClick={async () => {
                  setSaving(true);
                  try { await react(session.id, code); } finally { setSaving(false); }
                }}>
                {label} · {users.size}
              </button>;
            })}
          </div>
        </>
      ) : editing ? (
        <form style={{ display: 'grid', gap: 10, minWidth: 0, gridTemplateColumns: 'minmax(0, 1fr)' }}
          onSubmit={async e => {
            e.preventDefault();
            if (!goal.trim() || saving || busy) return;
            setSaving(true);
            try {
              if (await start(focusPost(goal, minutes))) {
                setEditing(false);
                setGoal('');
              }
            } finally { setSaving(false); }
          }}>
          <label style={{ fontSize: 13 }}>What will we finish together?
            <input className="input" required maxLength={140} value={goal} placeholder="Solve three trigonometry problems"
              style={{ width: '100%', minWidth: 0, marginTop: 5 }} onChange={e => setGoal(e.target.value)} />
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {focusDurations.map(n => <button type="button" key={n} style={palette}
              className={minutes === n ? 'btn btn-primary' : 'btn btn-ghost'} aria-pressed={minutes === n}
              onClick={() => setMinutes(n)}>{n} min</button>)}
          </div>
          <small>Starting posts the goal to this channel. Everyone here can see it.</small>
          <button type="submit" className="btn btn-primary" disabled={!goal.trim() || busy || saving}>Start together</button>
        </form>
      ) : <span style={{ color: 'var(--ly-color-text-secondary)', fontSize: 13 }}>
        Set one goal, study on a shared timer and check who needs help.
      </span>}
    </section>
  );
}
