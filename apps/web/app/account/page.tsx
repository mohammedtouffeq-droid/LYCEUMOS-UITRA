'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { computeCurrentStreak, loadMasteryState } from '../../lib/masteryStore';
import {
  deleteMyScholarAccount,
  getStoredSessionToken,
  signOutScholar,
  updateMyPrivacyAndProfile,
  type ScholarProfile,
} from '../../lib/supabaseStudyRooms';

import {AccountControls} from '../../features/accounts/AccountControls';
import {useSession} from '../../features/accounts/Session';

export default function AccountPage() {
  const {rooms}=useSession();
  const [scholar, setScholar] = useState<ScholarProfile | null>(null);
  const [name, setName] = useState('Scholar');
  const [username, setUsername] = useState('');
  const [track, setTrack] = useState('');
  const [goalExam, setGoalExam] = useState('');
  const [bio, setBio] = useState('');
  const [isMinor, setIsMinor] = useState(true);
  const [allowNonFriendDms, setAllowNonFriendDms] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [stored, setStored] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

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
    setStored(Boolean(getStoredSessionToken()));
    setScholar(rooms);
    setName(rooms?.display_name || 'Scholar');
    setUsername(rooms?.username || '');
    setTrack(rooms?.country_board || '');
    setBio(rooms?.bio || '');
    setIsMinor(rooms?.is_minor ?? true);
    setAllowNonFriendDms(false);
    try {
      if(!rooms){
        setUsername(localStorage.getItem('lyceum_guest_handle')||'');
        setName(localStorage.getItem('lyceum_guest_name')||'Scholar');
        setTrack(localStorage.getItem('lyceum_academic_track')||'');
      }
      setGoalExam(localStorage.getItem('lyceum_goal_exam')||'');
    }catch{}
  },[rooms]);

  useEffect(()=>{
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

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      if(!scholar){
        localStorage.setItem('lyceum_guest_name',name.trim());
        localStorage.setItem('lyceum_guest_handle',username.trim().replace(/^@/,''));
      }
      localStorage.setItem('lyceum_academic_track', track.trim());
      localStorage.setItem('lyceum_goal_exam', goalExam.trim());
      if (scholar) {
        const updated = await updateMyPrivacyAndProfile({
          display_name: name.trim() || scholar.display_name,
          country_board: track.trim(),
          bio: bio.trim(),
          is_minor: isMinor,
          allow_non_friend_dms: isMinor ? false : allowNonFriendDms,
        });
        if (updated) setScholar(updated);
        setSavedMsg('Cloud Scholar Profile & Privacy Shield synced.');
      } else {
        setSavedMsg('Scholar profile saved locally.');
      }
      setTimeout(() => setSavedMsg(''), 2600);
    } catch (err: any) {
      setSavedMsg(err?.message || 'Could not update cloud profile.');
    }
  }

  function exportPortfolio() {
    const payload = {
      exportedAt: new Date().toISOString(),
      scholar: {
        id: scholar?.id || null,
        name,
        username,
        role: scholar?.account_role || 'student',
        track,
        goalExam,
        isMinor,
        allowNonFriendDms: isMinor ? false : allowNonFriendDms,
      },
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
    signOutScholar();
    setScholar(null);
    setStored(false);
    window.location.replace('/account');
  }

  async function handleDeleteAccount() {
    try {
      await deleteMyScholarAccount();
      setScholar(null);
      setStored(false);
      setConfirmDelete(false);
      setSavedMsg('Your cloud Scholar account and sessions have been permanently deleted.');
    } catch (err: any) {
      setSavedMsg(err?.message || 'Unable to delete account.');
    }
  }

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0].toUpperCase())
      .join('') || 'LY';

  return (
    <div style={{ maxWidth: 840, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <AccountControls />
      <section className="card" style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', overflowWrap: 'anywhere', alignItems: 'center', gap: 16 }}>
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
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                STUDY ROOMS PROFILE
              </span>
              <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                {scholar ? `CLOUD VERIFIED · ${scholar.account_role}` : 'LOCAL GUEST'}
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, margin: '3px 0 2px' }}>{name}</h2>
            <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', fontFamily: 'var(--ly-font-family-mono)' }}>
              {username?'@'+username:'Guest on this device'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/study-rooms" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12, textDecoration: 'none' }}>
            Open Study Rooms
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '7px 14px', fontSize: 12 }}
            onClick={() => typeof window !== 'undefined' && window.print()}
          >
            Print progress
          </button>
          <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={exportPortfolio}>
            Export Portfolio (.json)
          </button>
          {scholar || stored ? (
            <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={signOut}>
              Sign out of Study Rooms
            </button>
          ) : (
            <Link href="/login?account=rooms" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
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

      {/* Scholar Profile & Minor Safety Shield Editor */}
      <form onSubmit={saveProfile} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          PROFILE, ACADEMIC TARGETS &amp; STUDY ROOM SAFETY SHIELD
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,240px), 1fr))', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Display Name</span>
            <input className="input" value={name} onChange={e => setName(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Handle</span>
            <input className="input" value={username} onChange={e => setUsername(e.target.value)} disabled={Boolean(scholar)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Country / Board &amp; Academic Track</span>
            <input className="input" value={track} onChange={e => setTrack(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Target Exam / Milestone</span>
            <input className="input" value={goalExam} onChange={e => setGoalExam(e.target.value)} style={{ padding: '9px 12px', borderRadius: 9 }} />
          </label>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span>Academic Bio (Visible in Study Rooms)</span>
          <input
            className="input"
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="e.g. Grade 11 JEE & Olympiad Physics Scholar"
            style={{ padding: '9px 12px', borderRadius: 9 }}
          />
        </label>

        {/* Minor & DM Safety Controls */}
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: 'var(--ly-color-surface-inset)',
            border: '1px solid var(--ly-color-border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            STUDENT PRIVACY &amp; DIRECT MESSAGE CONTROLS
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={isMinor}
              onChange={e => {
                setIsMinor(e.target.checked);
                if (e.target.checked) setAllowNonFriendDms(false);
              }}
            />
            <span>
              <strong>Under-18 Minor Protection Mode:</strong> Automatically disables unsolicited Direct Messages from non-friends and enables strict group content protection.
            </span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, opacity: isMinor ? 0.55 : 1, cursor: isMinor ? 'not-allowed' : 'pointer' }}>
            <input
              type="checkbox"
              disabled={isMinor}
              checked={!isMinor && allowNonFriendDms}
              onChange={e => setAllowNonFriendDms(e.target.checked)}
            />
            <span>Allow Direct Messages from verified Study Room classmates outside my Friend Circle (18+ accounts only).</span>
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>{savedMsg}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/settings" className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12.5 }}>
              Themes &amp; Wallpapers
            </Link>
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 18px', fontSize: 12.5 }}>
              Save Profile &amp; Safety Settings
            </button>
          </div>
        </div>
      </form>

      {/* Account Deletion Compliance Card */}
      {scholar && (
        <section className="card" style={{ padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              DATA SOVEREIGNTY &amp; ACCOUNT DELETION
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 3 }}>
              Permanently remove your cloud Scholar profile, credentials, and active sessions from Lyceum Study Rooms.
            </div>
          </div>
          {!confirmDelete ? (
            <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={() => setConfirmDelete(true)}>
              Delete Cloud Account
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={handleDeleteAccount}>
                Confirm Permanent Deletion
              </button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
