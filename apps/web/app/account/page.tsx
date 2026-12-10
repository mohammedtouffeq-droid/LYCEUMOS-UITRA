'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { computeCurrentStreak, loadMasteryState } from '../../lib/masteryStore';

export default function AccountPage() {
  const [name, setName] = useState('Scholar');
  const [username, setUsername] = useState('scholar_pioneer');
  const [track, setTrack] = useState('STEM · Computer Science & Engineering');
  const [goalExam, setGoalExam] = useState('Board Exams / JEE / Olympiad');
  const [savedMsg, setSavedMsg] = useState('');
  const [signedIn, setSignedIn] = useState(false);

  const [stats, setStats] = useState({
    streak: 0,
    coderRuns: 0,
    focusMinutes: 0,
    lectures: 0,
    subjects: 0,
    chapters: 0,
    scans: 0,
    academyLessons: 0,
    xp: 0,
  });

  useEffect(() => {
    try {
      const u = localStorage.getItem('lyceum_username');
      const dn = localStorage.getItem('lyceum_display_name');
      const tr = localStorage.getItem('lyceum_academic_track');
      const gx = localStorage.getItem('lyceum_goal_exam');
      if (u) {
        setUsername(u);
        setSignedIn(true);
      }
      if (dn) setName(dn);
      if (tr) setTrack(tr);
      if (gx) setGoalExam(gx);
    } catch {}

    const m = loadMasteryState();
    let chapters = 0;
    let scans = 0;
    let academyLessons = 0;
    try {
      const c = JSON.parse(localStorage.getItem('lyceum_global_syllabus_completed_v30') || '[]');
      if (Array.isArray(c)) chapters = c.length;
      const sc = JSON.parse(localStorage.getItem('lyceum_exam_scanner_history_v31') || '[]');
      if (Array.isArray(sc)) scans = sc.length;
      const ac = JSON.parse(localStorage.getItem('lyceum_open_faculty_progress_v32') || '[]');
      if (Array.isArray(ac)) academyLessons = ac.length;
    } catch {}
    const xp = m.events.length * 25 + m.focusMinutes * 2 + chapters * 40 + academyLessons * 50;
    setStats({
      streak: computeCurrentStreak(m.heatmap),
      coderRuns: m.coderRuns,
      focusMinutes: m.focusMinutes,
      lectures: m.lecturesWatched,
      subjects: Object.keys(m.subjects).length,
      chapters,
      scans,
      academyLessons,
      xp,
    });
  }, []);

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      localStorage.setItem('lyceum_display_name', name.trim() || 'Scholar');
      localStorage.setItem('lyceum_username', username.trim().replace(/^@/, '') || 'scholar');
      localStorage.setItem('lyceum_academic_track', track.trim());
      localStorage.setItem('lyceum_goal_exam', goalExam.trim());
      setSavedMsg('Scholar profile saved locally.');
      setTimeout(() => setSavedMsg(''), 2200);
    } catch {}
  }

  function exportPortfolio() {
    const payload = {
      exportedAt: new Date().toISOString(),
      scholar: { name, username, track, goalExam },
      mastery: loadMasteryState(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-learning-portfolio-${username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function signOut() {
    try {
      localStorage.removeItem('lyceum_token');
      localStorage.removeItem('lyceum_username');
      localStorage.removeItem('lyceum_user');
    } catch {}
    setSignedIn(false);
    setSavedMsg('Signed out cleanly.');
  }

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || 'LY';

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Scholar Identity Banner */}
      <section className="card" style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: 'var(--ly-color-primary-base)',
              color: 'var(--ly-color-primary-contrast)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
              fontWeight: 800,
              fontFamily: 'var(--ly-font-family-mono)',
            }}
          >
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              LYCEUM SCHOLAR IDENTITY
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, margin: '3px 0 2px' }}>{name}</h2>
            <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', fontFamily: 'var(--ly-font-family-mono)' }}>
              @{username} · Free Forever Access
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '7px 14px', fontSize: 12 }}
            onClick={() => typeof window !== 'undefined' && window.print()}
          >
            Print Official Transcript
          </button>
          <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={exportPortfolio}>
            Export Portfolio (.json)
          </button>
          {signedIn ? (
            <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={signOut}>
              Sign Out
            </button>
          ) : (
            <Link href="/login" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
              Sign In
            </Link>
          )}
        </div>
      </section>

      {/* Live Telemetry Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
        {[
          ['Scholar XP', String(stats.xp)],
          ['Active Streak', `${stats.streak} days`],
          ['Focus Time', `${stats.focusMinutes} min`],
          ['Global Chapters', String(stats.chapters)],
          ['Academy Lessons', String(stats.academyLessons)],
          ['Exams Scanned', String(stats.scans)],
          ['CoderX Runs', String(stats.coderRuns)],
          ['Tracked Subjects', String(stats.subjects)],
        ].map(([label, val]) => (
          <div key={label} className="card" style={{ padding: 14 }}>
            <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ly-color-text-muted)' }}>{label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4, fontFamily: 'var(--ly-font-family-mono)' }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Scholar Profile Editor */}
      <form onSubmit={saveProfile} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          PROFILE &amp; ACADEMIC TARGETS
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Display Name</span>
            <input className="input" value={name} onChange={e => setName(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Handle</span>
            <input className="input" value={username} onChange={e => setUsername(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Primary Academic Track</span>
            <input className="input" value={track} onChange={e => setTrack(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Target Exam / Milestone</span>
            <input className="input" value={goalExam} onChange={e => setGoalExam(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>{savedMsg}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/settings" className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12.5 }}>
              Themes &amp; API Keys
            </Link>
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: 12.5 }}>
              Save Profile
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
