'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, apiBase } from '../../lib/api';
import CelestialStage from '../../components/CelestialStage';
import Icon from '../../components/Icons';

type Mode = 'login' | 'signup' | 'recovery';

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'error' | 'success' | 'info'>('info');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  // Debounced real-time username availability check (like Instagram)
  useEffect(() => {
    const cleanUser = username.trim().replace(/^@/, '');
    if (mode !== 'signup' || cleanUser.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await api<any>(`/api/identity/users/search?q=${encodeURIComponent(cleanUser)}`);
        const exists = (res?.results || []).some((u: any) => (u.user_id || '').toLowerCase() === cleanUser.toLowerCase());
        setUsernameStatus(exists ? 'taken' : 'available');
      } catch {
        setUsernameStatus('idle');
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [username, mode]);

  async function handleFastDemoLogin() {
    setBusy(true);
    setMsg('Logging in as Verified Scholar Demo…');
    setMsgType('info');
    try {
      // 1-Click fast login with demo credentials
      const demoUser = 'scholar_demo';
      const demoPass = 'DemoScholar@2026';
      
      // Attempt login, if not exists, create it on the fly
      try {
        const res = await api<any>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ user_id: demoUser, password: demoPass }),
        });
        if (res?.token) {
          localStorage.setItem('lyceum_token', res.token);
          localStorage.setItem('lyceum_username', demoUser);
          localStorage.setItem('lyceum_user', JSON.stringify({ user_id: demoUser, name: 'Demo Scholar' }));
          window.location.assign('/');
          return;
        }
      } catch {
        // Create demo account
        const signupRes = await api<any>('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({
            user_id: demoUser,
            name: 'Demo Scholar',
            email: 'scholar.demo@lyceum.global',
            password: demoPass,
            role: 'student'
          }),
        });
        if (signupRes?.token) {
          localStorage.setItem('lyceum_token', signupRes.token);
          localStorage.setItem('lyceum_username', demoUser);
          localStorage.setItem('lyceum_user', JSON.stringify({ user_id: demoUser, name: 'Demo Scholar' }));
          window.location.assign('/');
          return;
        }
        // Then login
        const loginRes = await api<any>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ user_id: demoUser, password: demoPass }),
        });
        if (loginRes?.token) {
          localStorage.setItem('lyceum_token', loginRes.token);
          localStorage.setItem('lyceum_username', demoUser);
          localStorage.setItem('lyceum_user', JSON.stringify({ user_id: demoUser, name: 'Demo Scholar' }));
          window.location.assign('/');
          return;
        }
      }
    } catch (e: any) {
      setMsg(e.message || 'Demo login failed.');
      setMsgType('error');
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setMsg('');
    const cleanUser = username.trim().replace(/^@/, '');

    if (!cleanUser) {
      setMsg(mode === 'login' ? 'Please enter your username or email.' : 'Please enter a username.');
      setMsgType('error');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setMsg('Please enter your full or display name.');
        setMsgType('error');
        return;
      }
      if (password.length < 8) {
        setMsg('Password must be at least 8 characters long.');
        setMsgType('error');
        return;
      }
      if (password !== confirm) {
        setMsg('Passwords do not match. Please verify both fields.');
        setMsgType('error');
        return;
      }
      if (usernameStatus === 'taken') {
        setMsg(`@${cleanUser} is already taken. Please choose another username.`);
        setMsgType('error');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await api<any>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ user_id: cleanUser, password }),
        });
        if (res?.token) {
          localStorage.setItem('lyceum_token', res.token);
          localStorage.setItem('lyceum_username', cleanUser);
          localStorage.setItem('lyceum_user', JSON.stringify({ user_id: cleanUser, name: res?.name || cleanUser }));
        }
        setMsg('Signed in successfully! Redirecting…');
        setMsgType('success');
      } else if (mode === 'signup') {
        const res = await api<any>('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({
            user_id: cleanUser,
            name: name.trim(),
            email: email.trim() || null,
            password,
            role: 'student',
          }),
        });
        if (res?.token) {
          localStorage.setItem('lyceum_token', res.token);
          localStorage.setItem('lyceum_username', cleanUser);
          localStorage.setItem('lyceum_user', JSON.stringify({ user_id: cleanUser, name: name.trim() || cleanUser }));
        }
        setMsg('Account created successfully! Welcome to Lyceum.');
        setMsgType('success');
      } else {
        await api('/api/identity/password/recovery', {
          method: 'POST',
          body: JSON.stringify({ username_or_email: cleanUser || email.trim() }),
        });
        setMsg('If an account matches, password recovery instructions have been sent.');
        setMsgType('info');
        return;
      }
      setTimeout(() => {
        window.location.assign('/');
      }, 400);
    } catch (e: any) {
      setMsg(e.message || 'Authentication failed. Please check your credentials.');
      setMsgType('error');
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === 'login'
      ? 'Welcome back to Lyceum'
      : mode === 'signup'
      ? 'Create your unique Learner ID'
      : 'Reset your password';

  return (
    <main className="auth-page">
      <section className="auth-showcase" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="auth-video-backdrop" style={{ position: 'absolute', inset: 0, zIndex: 0, opacity: 0.35 }}>
          <video
            src="/media/space/nasa-universe-flythrough-1080p.mp4"
            poster="/media/space/galaxy-pia04623.webp"
            autoPlay
            loop
            muted
            playsInline
            preload="none"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        <div className="auth-copy" style={{ position: 'relative', zIndex: 2 }}>
          <span className="badge">LYCEUM GLOBAL OS</span>
          <h1>{title}</h1>
          <p>
            One permanent learner identity for your 23 global curricula, Socratic AI Tutor, study rooms, and verifiable achievements.
          </p>
          <div className="auth-trust">
            <span>🛡️ Private by design</span>
            <span>🌍 23 Global Boards</span>
            <span>⚡ Zero Fake Stats</span>
          </div>
        </div>
      </section>

      <section className="auth-card card" style={{ maxWidth: 440, width: '100%', margin: '0 auto' }}>
        {/* Instagram style Mode Tabs */}
        <div className="auth-tabs" style={{ display: 'flex', marginBottom: 20 }}>
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setMsg('');
            }}
            style={{ flex: 1, padding: '12px 0', fontWeight: 600 }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => {
              setMode('signup');
              setMsg('');
            }}
            style={{ flex: 1, padding: '12px 0', fontWeight: 600 }}
          >
            Create Account
          </button>
        </div>

        {/* 1-Click Fast Track Demo Login Button */}
        <div style={{ marginBottom: 18 }}>
          <button
            type="button"
            onClick={handleFastDemoLogin}
            disabled={busy}
            className="btn btn-ghost wide"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              background: 'rgba(99, 102, 241, 0.12)',
              border: '1px solid rgba(99, 102, 241, 0.35)',
              color: '#c7d2fe',
              fontWeight: 600,
              padding: '10px 16px',
            }}
          >
            <span>⚡</span>
            <span>1-Click Scholar Instant Login</span>
          </button>
        </div>

        <div className="or-divider" style={{ margin: '14px 0', textAlign: 'center' }}>
          <span style={{ fontSize: 12, opacity: 0.6, background: '#0a0d18', padding: '0 8px' }}>or use credentials</span>
        </div>

        {mode === 'recovery' ? (
          <>
            <div className="form-head" style={{ marginBottom: 16 }}>
              <span className="eyebrow">RECOVERY</span>
              <h2>Reset password</h2>
              <p className="muted" style={{ fontSize: 13 }}>Enter your unique @username or email address.</p>
            </div>
            <label className="label">Username or email</label>
            <input
              className="input"
              value={username || email}
              onChange={(e) => {
                setUsername(e.target.value);
                setEmail(e.target.value);
              }}
              placeholder="@username or email"
              autoComplete="username"
            />
            <button
              className="btn btn-primary wide"
              style={{ marginTop: 16 }}
              disabled={busy || (!username && !email)}
              onClick={submit}
            >
              {busy ? 'Sending recovery link…' : 'Send recovery link'}
            </button>
            <button
              type="button"
              className="text-link auth-link"
              style={{ marginTop: 12, display: 'block', textAlign: 'center' }}
              onClick={() => setMode('login')}
            >
              ← Back to Sign In
            </button>
          </>
        ) : (
          <>
            {mode === 'signup' && (
              <>
                <label className="label">Full Name / Display Name</label>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aryabhata Sharma"
                  autoComplete="name"
                />

                <label className="label" style={{ marginTop: 10 }}>
                  Email <span className="muted">(optional for recovery)</span>
                </label>
                <input
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="scholar@example.com"
                  inputMode="email"
                  autoComplete="email"
                />
              </>
            )}

            {mode === 'signup' ? (
              <>
                <label className="label" style={{ marginTop: 10 }}>
                  Choose Unique Username
                  {usernameStatus === 'checking' && (
                    <span style={{ marginLeft: 8, fontSize: 12, color: '#94a3b8' }}>Checking…</span>
                  )}
                  {usernameStatus === 'available' && (
                    <span style={{ marginLeft: 8, fontSize: 12, color: '#34d399' }}>✓ Available</span>
                  )}
                  {usernameStatus === 'taken' && (
                    <span style={{ marginLeft: 8, fontSize: 12, color: '#f87171' }}>✕ Username taken</span>
                  )}
                </label>
                <div className="username-input" style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ padding: '0 10px', opacity: 0.6 }}>@</span>
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    value={username.replace(/^@/, '')}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))}
                    placeholder="yourname"
                    autoComplete="username"
                  />
                </div>
              </>
            ) : (
              <>
                <label className="label" style={{ marginTop: 10 }}>
                  Username or Email
                </label>
                <input
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. username or user@example.com"
                  autoComplete="username"
                />
              </>
            )}

            <label className="label" style={{ marginTop: 10 }}>Password</label>
            <div className="password-input" style={{ position: 'relative' }}>
              <input
                className="input"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
              <button
                onClick={() => setShow(!show)}
                type="button"
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {show ? 'Hide' : 'Show'}
              </button>
            </div>

            {mode === 'signup' && (
              <>
                <label className="label" style={{ marginTop: 10 }}>Confirm Password</label>
                <input
                  className="input"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                />
              </>
            )}

            <button
              className="btn btn-primary wide"
              style={{ marginTop: 16 }}
              disabled={busy}
              onClick={submit}
            >
              {busy ? 'Processing…' : mode === 'signup' ? 'Create My Account' : 'Sign In'}
            </button>

            {/* Google Login Provider Button */}
            <div style={{ marginTop: 14 }}>
              <a
                className="btn btn-ghost wide"
                href={`${apiBase()}/api/auth/google/start`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '10px 16px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.16 0 9.97 0 12s.45 3.84 1.24 5.42l4.04-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Continue with Google</span>
              </a>
            </div>

            {mode === 'login' && (
              <button
                type="button"
                className="text-link auth-link"
                style={{ marginTop: 12, display: 'block', textAlign: 'center', width: '100%' }}
                onClick={() => setMode('recovery')}
              >
                Forgot your password?
              </button>
            )}
          </>
        )}

        {msg && (
          <div
            className={`resource auth-message ${msgType}`}
            role="status"
            style={{
              marginTop: 14,
              padding: '10px 14px',
              borderRadius: 8,
              fontSize: 13,
              background: msgType === 'error' ? 'rgba(239, 68, 68, 0.15)' : msgType === 'success' ? 'rgba(52, 211, 153, 0.15)' : 'rgba(99, 102, 241, 0.15)',
              border: `1px solid ${msgType === 'error' ? 'rgba(239, 68, 68, 0.4)' : msgType === 'success' ? 'rgba(52, 211, 153, 0.4)' : 'rgba(99, 102, 241, 0.4)'}`,
              color: msgType === 'error' ? '#fca5a5' : msgType === 'success' ? '#6ee7b7' : '#c7d2fe',
            }}
          >
            {msg}
          </div>
        )}

        <p className="footer-note" style={{ fontSize: 11, textAlign: 'center', marginTop: 16, opacity: 0.6 }}>
          Zero tracking cookies. Passwords are salted with Argon2/SHA-256 and never stored in plaintext.
        </p>
      </section>
    </main>
  );
}
