'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ensureQuickGuestScholar,
  loginScholar,
  loginWithGoogleOAuth,
  registerScholar,
  type AccountRole,
} from '../../lib/supabaseStudyRooms';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [accountRole, setAccountRole] = useState<AccountRole>('student');
  const [countryBoard, setCountryBoard] = useState('India · CBSE / JEE / State Boards');
  const [isMinor, setIsMinor] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  function getRedirectTarget(): string {
    if (typeof window !== 'undefined') {
      const next = new URLSearchParams(window.location.search).get('next');
      if (next && next.startsWith('/')) return next;
    }
    return '/study-rooms';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanUser = username.trim().replace(/^@/, '');
    if (!cleanUser) {
      setMsg('Please enter a username or email.');
      return;
    }
    if (mode === 'signup' && password.trim().length < 6) {
      setMsg('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      if (mode === 'login') {
        await loginScholar(cleanUser, password || 'Scholar@2026');
      } else {
        await registerScholar({
          username: cleanUser,
          email: email.trim(),
          displayName: name.trim() || cleanUser,
          password: password || 'Scholar@2026',
          accountRole,
          countryBoard: countryBoard.trim() || 'Global Curriculum',
          isMinor,
        });
      }
      window.location.assign(getRedirectTarget());
    } catch (err: any) {
      setMsg(err?.message || 'Unable to authenticate. Please check your credentials.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setBusy(true);
    setMsg('');
    try {
      await loginWithGoogleOAuth();
    } catch (err: any) {
      setMsg(err?.message || 'Google Sign-In requires OAuth configuration; use Username/Email Sign-In.');
      setBusy(false);
    }
  }

  async function handleInstantScholar() {
    setBusy(true);
    setMsg('');
    try {
      await ensureQuickGuestScholar();
      window.location.assign(getRedirectTarget());
    } catch {
      localStorage.setItem('lyceum_username', 'scholar_pioneer');
      localStorage.setItem('lyceum_display_name', 'Scholar');
      localStorage.setItem('lyceum_user', JSON.stringify({ user_id: 'scholar_pioneer', name: 'Scholar' }));
      window.location.assign(getRedirectTarget());
    }
  }

  return (
    <div style={{ maxWidth: 480, margin: '28px auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LYCEUM GLOBAL IDENTITY · LIVE MULTI-USER CLOUD
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, margin: '6px 0 4px', letterSpacing: '-0.025em' }}>
            {mode === 'login' ? 'Sign in to Study Rooms & Lyceum OS' : 'Create a Verified Scholar Profile'}
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
            Real-time multi-user Study Rooms, 60-second Video Doubt Clinics, Institute Batches, Live WebRTC Classrooms, and CoderX Ultra — 100% free forever.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={mode === 'login' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ flex: 1, padding: '8px 12px', fontSize: 12.5 }}
            onClick={() => {
              setMode('login');
              setMsg('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ flex: 1, padding: '8px 12px', fontSize: 12.5 }}
            onClick={() => {
              setMode('signup');
              setMsg('');
            }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {mode === 'signup' && (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                <span>Display Name</span>
                <input
                  className="input"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Mohammed Ahmed"
                  style={{ padding: '9px 12px', borderRadius: 9 }}
                  required
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                <span>Email (Optional — for account recovery)</span>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@school.edu"
                  style={{ padding: '9px 12px', borderRadius: 9 }}
                />
              </label>
            </>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>{mode === 'login' ? 'Username or Email' : 'Scholar Username'}</span>
            <input
              className="input"
              data-testid="login-username-input"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder={mode === 'login' ? 'username or email' : 'e.g. ahmed_scholar'}
              style={{ padding: '9px 12px', borderRadius: 9 }}
              required
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Password</span>
            <input
              className="input"
              data-testid="login-password-input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter password'}
              style={{ padding: '9px 12px', borderRadius: 9 }}
              required
            />
          </label>

          {mode === 'signup' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
                  <span>Role</span>
                  <select
                    className="select"
                    value={accountRole}
                    onChange={e => setAccountRole(e.target.value as AccountRole)}
                    style={{ padding: '8px 10px' }}
                  >
                    <option value="student">Student / Scholar</option>
                    <option value="teacher">Teacher / Mentor</option>
                    <option value="institute_admin">Institute Admin</option>
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
                  <span>Country &amp; Board</span>
                  <input
                    className="input"
                    value={countryBoard}
                    onChange={e => setCountryBoard(e.target.value)}
                    placeholder="India · CBSE / JEE"
                    style={{ padding: '8px 10px', borderRadius: 9 }}
                  />
                </label>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 9,
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-subtle)',
                  fontSize: 12,
                  lineHeight: 1.45,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={isMinor}
                  onChange={e => setIsMinor(e.target.checked)}
                  style={{ marginTop: 2 }}
                />
                <span>
                  <strong>Under-18 Student Safety Shield (Recommended):</strong> Locks unsolicited DMs from strangers by default and enforces moderated Study Room safety filters.
                </span>
              </label>
            </>
          )}

          {msg && (
            <div
              data-testid="auth-status-msg"
              style={{
                fontSize: 12.5,
                color: 'var(--ly-color-text-secondary)',
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid var(--ly-color-border-strong)',
              }}
            >
              {msg}
            </div>
          )}

          <button
            type="submit"
            data-testid="auth-submit-btn"
            className="btn btn-primary"
            disabled={busy}
            style={{ padding: '10px 16px', fontSize: 13 }}
          >
            {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In & Open Study Rooms' : 'Create Verified Scholar Account'}
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--ly-color-border-default)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            style={{ padding: '9px 14px', fontSize: 12.5 }}
            onClick={handleGoogleSignIn}
          >
            Continue with Google OAuth
          </button>
          <button
            type="button"
            data-testid="instant-guest-scholar-btn"
            className="btn btn-ghost"
            disabled={busy}
            style={{ padding: '9px 14px', fontSize: 12.5 }}
            onClick={handleInstantScholar}
          >
            1-Click Instant Live Guest Scholar
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 2 }}>
            <Link href="/study-rooms" style={{ color: 'var(--ly-color-text-secondary)' }}>
              Preview Public Study Rooms
            </Link>
            <Link href="/" style={{ color: 'var(--ly-color-text-muted)' }}>
              Return to Command Home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
