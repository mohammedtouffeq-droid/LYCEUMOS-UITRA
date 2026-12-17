'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ensureQuickGuestScholar,
  loginScholar,
  registerScholar,
  type AccountRole,
} from '../../lib/supabaseStudyRooms';
import {
  GOOGLE_OAUTH_CLIENT_ID,
  buildGoogleOAuthUrl,
  persistExternalScholarSession,
  requestSixDigitEmailOtp,
  verifySixDigitEmailOtp,
} from '../../lib/supabaseMultiplayer';

export default function LoginPage() {
  const [authTab, setAuthTab] = useState<'google_otp' | 'login' | 'signup'>('google_otp');
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  // Google + 6-Digit Email OTP state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpDisplayName, setOtpDisplayName] = useState('');
  const [otpStep, setOtpStep] = useState<'enter_email' | 'enter_code'>('enter_email');
  const [otpCode, setOtpCode] = useState('');
  const [instantOtpCode, setInstantOtpCode] = useState<string | null>(null);
  const [requireOtpAfterGoogle, setRequireOtpAfterGoogle] = useState(true);

  // Classic Scholar Username + Password state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [accountRole, setAccountRole] = useState<AccountRole>('student');
  const [countryBoard, setCountryBoard] = useState('India · CBSE / JEE / State Boards');
  const [isMinor, setIsMinor] = useState(true);

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  function getRedirectTarget(isNewProfile = false): string {
    if (isNewProfile) return '/profile?setup=1';
    if (typeof window !== 'undefined') {
      const next = new URLSearchParams(window.location.search).get('next');
      if (next && next.startsWith('/')) return next;
    }
    return '/profile';
  }

  // Handle Google OAuth 2.0 callback (?code=...&state=...) automatically on return from accounts.google.com
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state') || '';
    if (!code) return;

    setBusy(true);
    setMsg('Verifying your Google account with Lyceum Cloud...');
    const redirectUri = `${window.location.origin}/login`;
    window.history.replaceState({}, '', '/login');

    fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        redirectUri,
        requireOtpStep: state === 'google_otp',
      }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.error) {
          setMsg(data.error);
          setBusy(false);
          return;
        }
        if (data.step === 'otp_required') {
          setAuthTab('google_otp');
          setOtpEmail(data.email);
          setOtpDisplayName(data.displayName || '');
          setOtpStep('enter_code');
          if (data.verificationCodePreview) {
            setInstantOtpCode(String(data.verificationCodePreview));
          }
          setMsg(
            `Google account ${data.email} verified. Enter the 6-digit OTP sent to your email to complete 2-step login.`
          );
          setBusy(false);
          return;
        }
        if (data.token && data.profile) {
          persistExternalScholarSession(data.token, data.profile);
          window.location.assign(getRedirectTarget(Boolean(data.isNew)));
        }
      })
      .catch(err => {
        setMsg(err?.message || 'Google OAuth handshake failed.');
        setBusy(false);
      });
  }, []);

  // Load Google Identity Services One-Tap / Credential script cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.getElementById('lyceum-gsi-script')) return;
    const s = document.createElement('script');
    s.id = 'lyceum-gsi-script';
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => {
      try {
        const g = (window as any).google;
        if (g?.accounts?.id) {
          g.accounts.id.initialize({
            client_id: GOOGLE_OAUTH_CLIENT_ID,
            callback: async (resp: any) => {
              if (!resp?.credential) return;
              setBusy(true);
              setMsg('Verifying Google Credential...');
              const r = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  idToken: resp.credential,
                  requireOtpStep: requireOtpAfterGoogle,
                }),
              });
              const data = await r.json();
              if (data.step === 'otp_required') {
                setAuthTab('google_otp');
                setOtpEmail(data.email);
                setOtpDisplayName(data.displayName || '');
                setOtpStep('enter_code');
                if (data.verificationCodePreview) setInstantOtpCode(String(data.verificationCodePreview));
                setMsg(`Google verified (${data.email}). Enter your 6-digit OTP below.`);
                setBusy(false);
              } else if (data.token && data.profile) {
                persistExternalScholarSession(data.token, data.profile);
                window.location.assign(getRedirectTarget(Boolean(data.isNew)));
              } else {
                setMsg(data.error || 'Google sign-in could not complete.');
                setBusy(false);
              }
            },
          });
        }
      } catch {}
    };
    document.head.appendChild(s);
  }, [requireOtpAfterGoogle]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!otpEmail.trim().includes('@')) {
      setMsg('Please enter your Gmail or school email address.');
      return;
    }
    setBusy(true);
    setMsg('');
    setInstantOtpCode(null);
    try {
      const res = await requestSixDigitEmailOtp(otpEmail.trim());
      setOtpStep('enter_code');
      if (res.instantCode) setInstantOtpCode(res.instantCode);
      setMsg(res.message);
    } catch (err: any) {
      setMsg(err?.message || 'Unable to send 6-digit OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const { isNew } = await verifySixDigitEmailOtp(otpEmail.trim(), otpCode.trim(), otpDisplayName.trim());
      window.location.assign(getRedirectTarget(isNew));
    } catch (err: any) {
      setMsg(err?.message || 'Invalid 6-digit OTP code.');
      setBusy(false);
    }
  }

  async function handleClassicSubmit(e: React.FormEvent) {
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
        window.location.assign(getRedirectTarget(false));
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
        window.location.assign(getRedirectTarget(true));
      }
    } catch (err: any) {
      setMsg(err?.message || 'Unable to authenticate. Please check your credentials.');
    } finally {
      setBusy(false);
    }
  }

  async function handleInstantScholar() {
    setBusy(true);
    setMsg('');
    try {
      await ensureQuickGuestScholar();
      window.location.assign('/profile');
    } catch {
      localStorage.setItem('lyceum_username', 'scholar_pioneer');
      localStorage.setItem('lyceum_display_name', 'Scholar');
      localStorage.setItem('lyceum_user', JSON.stringify({ user_id: 'scholar_pioneer', name: 'Scholar' }));
      window.location.assign('/profile');
    }
  }

  return (
    <div style={{ maxWidth: 500, margin: '24px auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LYCEUM MULTIPLAYER IDENTITY · GOOGLE + 6-DIGIT OTP
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 700, margin: '6px 0 4px', letterSpacing: '-0.025em' }}>
            Sign in to Lyceum World Rank &amp; Study Network
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
            Sign in with Google + 6-digit Email OTP to unlock your public Scholar Profile, Mutual-Follow Right-Side Messenger, Audio/Video Calls, and Global Doubt World RP Rank.
          </p>
        </div>

        {/* Auth Method Switcher (Preserves Sign In & Create Account buttons for E2E + adds Google & OTP primary tab) */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="tab-google-otp"
            className={authTab === 'google_otp' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ flex: 1.3, padding: '8px 10px', fontSize: 12 }}
            onClick={() => {
              setAuthTab('google_otp');
              setMsg('');
            }}
          >
            Google &amp; Email OTP
          </button>
          <button
            type="button"
            className={authTab === 'login' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ flex: 1, padding: '8px 10px', fontSize: 12 }}
            onClick={() => {
              setAuthTab('login');
              setMode('login');
              setMsg('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={authTab === 'signup' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ flex: 1, padding: '8px 10px', fontSize: 12 }}
            onClick={() => {
              setAuthTab('signup');
              setMode('signup');
              setMsg('');
            }}
          >
            Create Account
          </button>
        </div>

        {/* TAB 1: GOOGLE OAUTH 2.0 + 6-DIGIT EMAIL OTP */}
        {authTab === 'google_otp' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Official Google OAuth 2.0 Button */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                data-testid="google-oauth-signin-btn"
                className="btn btn-primary"
                disabled={busy}
                style={{
                  padding: '11px 16px',
                  fontSize: 13.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                }}
                onClick={() => {
                  window.location.assign(buildGoogleOAuthUrl(requireOtpAfterGoogle));
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 12h8.5" />
                  <path d="M12 8v8" />
                </svg>
                <span>Continue with Google Account</span>
              </button>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--ly-color-text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={requireOtpAfterGoogle}
                  onChange={e => setRequireOtpAfterGoogle(e.target.checked)}
                />
                <span>Require 2-step 6-digit Email OTP verification after Google sign-in</span>
              </label>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 11,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--ly-color-text-muted)',
              }}
            >
              <span style={{ flex: 1, height: 1, background: 'var(--ly-color-border-subtle)' }} />
              <span>OR VERIFY DIRECTLY WITH 6-DIGIT EMAIL OTP</span>
              <span style={{ flex: 1, height: 1, background: 'var(--ly-color-border-subtle)' }} />
            </div>

            {otpStep === 'enter_email' ? (
              <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                  <span>Gmail or Academic Email</span>
                  <input
                    className="input"
                    data-testid="otp-email-input"
                    type="email"
                    value={otpEmail}
                    onChange={e => setOtpEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    style={{ padding: '10px 12px', borderRadius: 9 }}
                    required
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                  <span>Your Scholar Display Name (for new profiles)</span>
                  <input
                    className="input"
                    data-testid="otp-name-input"
                    value={otpDisplayName}
                    onChange={e => setOtpDisplayName(e.target.value)}
                    placeholder="e.g. Mohammed Ahmed"
                    style={{ padding: '10px 12px', borderRadius: 9 }}
                  />
                </label>
                <button
                  type="submit"
                  data-testid="send-otp-btn"
                  className="btn btn-ghost"
                  disabled={busy}
                  style={{ padding: '10px 16px', fontSize: 13, border: '1px solid var(--ly-color-border-strong)' }}
                >
                  {busy ? 'Sending 6-Digit OTP...' : 'Send 6-Digit Verification OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    background: 'var(--ly-color-surface-inset)',
                    border: '1px solid var(--ly-color-border-subtle)',
                    fontSize: 12,
                  }}
                >
                  <div>
                    Verifying email: <strong style={{ fontFamily: 'var(--ly-font-family-mono)' }}>{otpEmail}</strong>
                  </div>
                  {instantOtpCode && (
                    <div
                      data-testid="instant-otp-code-box"
                      style={{
                        marginTop: 6,
                        paddingTop: 6,
                        borderTop: '1px dashed var(--ly-color-border-default)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ color: 'var(--ly-color-text-secondary)' }}>
                        Verification Code: <strong style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 14, letterSpacing: '0.16em' }}>{instantOtpCode}</strong>
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '3px 8px', fontSize: 11 }}
                        onClick={() => setOtpCode(instantOtpCode)}
                      >
                        Auto-Fill OTP
                      </button>
                    </div>
                  )}
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                  <span>Enter 6-Digit OTP Code</span>
                  <input
                    className="input"
                    data-testid="otp-code-input"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    style={{
                      padding: '11px 14px',
                      borderRadius: 9,
                      fontSize: 20,
                      letterSpacing: '0.32em',
                      textAlign: 'center',
                      fontFamily: 'var(--ly-font-family-mono)',
                      fontWeight: 700,
                    }}
                    required
                  />
                </label>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '10px 12px', fontSize: 12 }}
                    onClick={() => {
                      setOtpStep('enter_email');
                      setOtpCode('');
                    }}
                  >
                    Change Email
                  </button>
                  <button
                    type="submit"
                    data-testid="verify-otp-btn"
                    className="btn btn-primary"
                    disabled={busy || otpCode.length !== 6}
                    style={{ flex: 1, padding: '10px 16px', fontSize: 13 }}
                  >
                    {busy ? 'Verifying OTP...' : 'Verify 6-Digit OTP & Enter Lyceum'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2 & 3: USERNAME / PASSWORD SIGN IN & CREATE ACCOUNT */}
        {(authTab === 'login' || authTab === 'signup') && (
          <form onSubmit={handleClassicSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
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
                  <span>Email</span>
                  <input
                    className="input"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    style={{ padding: '9px 12px', borderRadius: 9 }}
                  />
                </label>
              </>
            )}

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
              <span>{mode === 'login' ? 'Username or Email' : 'Scholar Handle (@username)'}</span>
              <input
                className="input"
                data-testid="login-username-input"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder={mode === 'login' ? 'username or email' : 'e.g. ahmed_conqueror'}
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
                    <strong>Mutual-Follow &amp; Minor Protection Shield:</strong> Only mutual followers (who follow each other) can message or call you.
                  </span>
                </label>
              </>
            )}

            <button
              type="submit"
              data-testid="auth-submit-btn"
              className="btn btn-primary"
              disabled={busy}
              style={{ padding: '10px 16px', fontSize: 13 }}
            >
              {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In to Scholar Profile' : 'Create Verified Scholar Profile'}
            </button>
          </form>
        )}

        {msg && (
          <div
            data-testid="auth-status-msg"
            style={{
              fontSize: 12.5,
              color: 'var(--ly-color-text-secondary)',
              padding: '9px 11px',
              borderRadius: 8,
              border: '1px solid var(--ly-color-border-strong)',
              background: 'var(--ly-color-surface-inset)',
            }}
          >
            {msg}
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--ly-color-border-default)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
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
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginTop: 2, color: 'var(--ly-color-text-muted)' }}>
            <Link href="/privacy" style={{ color: 'var(--ly-color-text-muted)' }}>
              Privacy Policy
            </Link>
            <Link href="/terms" style={{ color: 'var(--ly-color-text-muted)' }}>
              Terms of Service
            </Link>
            <Link href="/" style={{ color: 'var(--ly-color-text-muted)' }}>
              Command Home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
