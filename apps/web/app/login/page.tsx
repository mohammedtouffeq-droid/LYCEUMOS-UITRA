'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanUser = username.trim().replace(/^@/, '');
    if (!cleanUser) {
      setMsg('Please enter a username.');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const res = await api<any>(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          user_id: cleanUser,
          username: cleanUser,
          name: name.trim() || cleanUser,
          password: password || 'Scholar@2026',
        }),
      });
      localStorage.setItem('lyceum_username', cleanUser);
      localStorage.setItem('lyceum_display_name', res?.name || name.trim() || cleanUser);
      localStorage.setItem('lyceum_user', JSON.stringify({ user_id: cleanUser, name: res?.name || cleanUser }));
      window.location.assign('/');
    } catch (err: any) {
      setMsg(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function handleInstantScholar() {
    localStorage.setItem('lyceum_username', 'scholar_pioneer');
    localStorage.setItem('lyceum_display_name', 'Scholar');
    localStorage.setItem('lyceum_user', JSON.stringify({ user_id: 'scholar_pioneer', name: 'Scholar' }));
    window.location.assign('/');
  }

  return (
    <div style={{ maxWidth: 440, margin: '36px auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LYCEUM OS ACCESS
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, margin: '6px 0 4px', letterSpacing: '-0.025em' }}>
            {mode === 'login' ? 'Sign in to your workspace' : 'Create a Scholar profile'}
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)' }}>
            100% free access to CoderX Ultra 2.0, STEM Visual Labs, AI Tutor, and Verified Video Lectures.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={mode === 'login' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ flex: 1, padding: '7px 12px', fontSize: 12.5 }} onClick={() => setMode('login')}>
            Sign In
          </button>
          <button type="button" className={mode === 'signup' ? 'btn btn-primary' : 'btn btn-ghost'} style={{ flex: 1, padding: '7px 12px', fontSize: 12.5 }} onClick={() => setMode('signup')}>
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'signup' && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
              <span>Display Name</span>
              <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" style={{ padding: '10px 12px', borderRadius: 9 }} />
            </label>
          )}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Username</span>
            <input className="input" value={username} onChange={e => setUsername(e.target.value)} placeholder="e.g. ahmed_scholar" style={{ padding: '10px 12px', borderRadius: 9 }} required />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <span>Password</span>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" style={{ padding: '10px 12px', borderRadius: 9 }} />
          </label>

          {msg && <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-strong)' }}>{msg}</div>}

          <button type="submit" className="btn btn-primary" disabled={busy} style={{ padding: '10px 16px', fontSize: 13 }}>
            {busy ? 'Authenticating...' : mode === 'login' ? 'Continue to Lyceum OS' : 'Create Scholar Account'}
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--ly-color-border-default)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="btn btn-ghost" style={{ padding: '9px 14px', fontSize: 12.5 }} onClick={handleInstantScholar}>
            Continue Immediately as Guest Scholar
          </button>
          <Link href="/" style={{ textAlign: 'center', fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
            Return to Command Home
          </Link>
        </div>
      </section>
    </div>
  );
}
