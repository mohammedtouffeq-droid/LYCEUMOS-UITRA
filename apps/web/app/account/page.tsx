'use client';
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';

type Me = {
  username: string;
  email?: string;
  name?: string;
  role: string;
  profile: any;
};

type GhostContact = {
  contact_id: string;
  display_name: string;
  hide_online: boolean;
  hide_last_seen: boolean;
  hide_read_receipts: boolean;
};

type Alias = {
  id: number;
  alias_name: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  is_active: number;
};

export default function Account() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwords, setPasswords] = useState({current: '', next: '', confirm: ''});
  const [ghosts, setGhosts] = useState<GhostContact[]>([]);
  const [aliases, setAliases] = useState<Alias[]>([]);
  const [newAlias, setNewAlias] = useState({alias_name: '', display_name: ''});

  const [socialStats, setSocialStats] = useState({ followers: 0, following: 0, connected: 0 });
  const [selectedAvatar, setSelectedAvatar] = useState('🎓');
  const [followStatuses, setFollowStatuses] = useState<Record<string, string>>({});
  const AVATARS = ['🚀', '⚡', '🦁', '🦉', '🎓', '💎', '👑', '🐉', '🦊', '🎧', '💻', '🎨', '🌟', '🔥', '🧬', '🪐'];

  useEffect(() => {
    let active = true;
    const savedAvatar = typeof window !== 'undefined' ? localStorage.getItem('lyceum_avatar') : null;
    if (savedAvatar) setSelectedAvatar(savedAvatar);

    // Fetch social connection stats
    api<any>('/api/advanced/social')
      .then((s) => {
        if (active && s) {
          setSocialStats({
            followers: s.followers?.length || 0,
            following: s.following?.length || 0,
            connected: s.connected?.length || 0,
          });
        }
      })
      .catch(() => {});

    api<Me>('/api/identity/me')
      .then((data) => {
        if (active) {
          setMe(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          const localUser = typeof window !== 'undefined' ? localStorage.getItem('lyceum_username') : null;
          const localObj = typeof window !== 'undefined' ? localStorage.getItem('lyceum_user') : null;
          if (localUser) {
            const parsed = localObj ? JSON.parse(localObj) : {};
            setMe({
              username: localUser,
              name: parsed.name || localUser,
              role: 'student',
              profile: {
                display_name: parsed.name || localUser,
                bio: 'Passionate Lyceum scholar mastering global STEM curricula.',
                education: 'CBSE / ICSE Scholar',
                institution: 'Lyceum Global Academy',
                avatar_url: savedAvatar || '🎓',
              },
            });
          } else {
            setMe(null);
          }
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function pickAvatar(av: string) {
    setSelectedAvatar(av);
    try {
      localStorage.setItem('lyceum_avatar', av);
      if (me) {
        setMe({ ...me, profile: { ...me.profile, avatar_url: av } });
      }
    } catch {}
  }

  async function followUser(targetId: string) {
    try {
      setFollowStatuses((prev) => ({ ...prev, [targetId]: 'sending' }));
      const r: any = await api('/api/advanced/social/follow', {
        method: 'POST',
        body: JSON.stringify({ target_id: targetId }),
      });
      const st = r?.status === 'connected' ? 'Connected' : 'Requested';
      setFollowStatuses((prev) => ({ ...prev, [targetId]: st }));
      setMsg(r?.status === 'connected' ? `Connected with @${targetId}!` : `Follow request sent to @${targetId}!`);
      api<any>('/api/advanced/social')
        .then((s) => {
          if (s) {
            setSocialStats({
              followers: s.followers?.length || 0,
              following: s.following?.length || 0,
              connected: s.connected?.length || 0,
            });
          }
        })
        .catch(() => {});
    } catch (e: any) {
      setFollowStatuses((prev) => ({ ...prev, [targetId]: 'error' }));
      setMsg(e.message || 'Follow failed.');
    }
  }

  useEffect(() => {
    if (me) {
      api<any>('/api/privacy/ghost')
        .then((r) => setGhosts(r.contacts || []))
        .catch(() => {});
      api<any>('/api/privacy/aliases')
        .then((r) => setAliases(r.aliases || []))
        .catch(() => {});
    }
  }, [me]);

  async function toggleGhost(
    contactId: string,
    field: 'hide_online' | 'hide_last_seen' | 'hide_read_receipts',
    value: boolean
  ) {
    setGhosts((g) => g.map((c) => (c.contact_id === contactId ? {...c, [field]: value} : c)));
    try {
      const r: any = await api(`/api/privacy/ghost/${encodeURIComponent(contactId)}`, {
        method: 'PUT',
        body: JSON.stringify({[field]: value}),
      });
      setGhosts(r.contacts || []);
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function addAlias() {
    if (!newAlias.alias_name.trim() || !newAlias.display_name.trim()) return;
    try {
      const r: any = await api('/api/privacy/aliases', {
        method: 'POST',
        body: JSON.stringify(newAlias),
      });
      setAliases(r.aliases || []);
      setNewAlias({alias_name: '', display_name: ''});
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function activateAlias(id: number) {
    try {
      const r: any = await api(`/api/privacy/aliases/${id}/activate`, {method: 'POST'});
      setAliases(r.aliases || []);
      setMsg('Active alias switched. Your public profile now shows this identity.');
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function toggleVisibility(next: boolean) {
    if (!me) return;
    try {
      const profile = await api<any>('/api/identity/profile', {
        method: 'PUT',
        body: JSON.stringify({profile_visible: next}),
      });
      setMe({...me, profile});
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function save() {
    if (!me) return;
    setBusy(true);
    setMsg('');
    try {
      const profile = await api<any>('/api/identity/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...me.profile,
          display_name: me.profile.display_name || me.name || me.username,
        }),
      });
      setMe({...me, profile});
      setMsg('Profile updated successfully.');
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await api('/api/auth/logout', {method: 'POST'});
    } catch {}
    if (typeof window !== 'undefined') {
      localStorage.removeItem('lyceum_token');
      localStorage.removeItem('lyceum_username');
      localStorage.removeItem('lyceum_user');
    }
    window.location.assign('/login');
  }

  async function search() {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    try {
      const r: any = await api(`/api/identity/users/search?q=${encodeURIComponent(q.trim())}`);
      setResults(r.results || []);
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function changePassword() {
    if (passwords.next !== passwords.confirm) {
      setMsg('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api('/api/identity/password/change', {
        method: 'POST',
        body: JSON.stringify({
          current_password: passwords.current,
          new_password: passwords.next,
        }),
      });
      setPasswords({current: '', next: '', confirm: ''});
      setMsg('Password updated successfully.');
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="section" style={{maxWidth: 900, margin: '40px auto', padding: '0 16px'}}>
        <div className="card" style={{textAlign: 'center', padding: '60px 24px'}}>
          <div className="loader-orbit" style={{margin: '0 auto 16px'}} />
          <p className="muted">Loading learner identity…</p>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="account-page" style={{maxWidth: 800, margin: '40px auto', padding: '0 16px'}}>
        <section className="account-hero card" style={{textAlign: 'center', padding: '48px 24px'}}>
          <div style={{fontSize: 48, marginBottom: 12}}>🪐</div>
          <span className="eyebrow">LYCEUM LEARNER IDENTITY</span>
          <h2 style={{fontSize: '1.8rem', margin: '8px 0'}}>Sign in to your Lyceum Account</h2>
          <p className="muted" style={{maxWidth: 520, margin: '0 auto 24px'}}>
            Access your verified learning history, curriculum trajectory, study rooms, personal notes, and security settings.
          </p>
          <div style={{display: 'flex', gap: 12, justifyContent: 'center'}}>
            <Link className="btn btn-primary" href="/login">
              Sign In to Lyceum
            </Link>
            <Link className="btn btn-ghost" href="/curriculum">
              Explore Curricula
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const p = me.profile || {};

  return (
    <div className="account-page">
      <section
        className="account-hero card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.9))',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 20,
          padding: '28px',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Avatar with Glow and Online Ring */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1 0%, #ec4899 50%, #f59e0b 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 42,
                boxShadow: '0 0 30px rgba(99, 102, 241, 0.55)',
                border: '3px solid rgba(255, 255, 255, 0.25)',
              }}
            >
              {selectedAvatar || (p.display_name || me.name || me.username).slice(0, 1).toUpperCase()}
            </div>
            <span
              title="Online Active Scholar"
              style={{
                position: 'absolute',
                bottom: 2,
                right: 2,
                width: 18,
                height: 18,
                backgroundColor: '#22c55e',
                borderRadius: '50%',
                border: '2px solid #0f172a',
              }}
            />
          </div>

          {/* User Identity Details */}
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#f8fafc', fontWeight: 800 }}>
                {p.display_name || me.name || me.username}
              </h2>
              <span
                style={{
                  background: 'rgba(99, 102, 241, 0.2)',
                  color: '#c7d2fe',
                  border: '1px solid rgba(99, 102, 241, 0.4)',
                  padding: '2px 8px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Verified Scholar ✓
              </span>
            </div>
            <p style={{ margin: '4px 0 8px', color: '#818cf8', fontWeight: 600, fontSize: '0.95rem' }}>
              @{me.username}
            </p>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.88rem' }}>
              {p.bio || 'Passionate Lyceum learner mastering global STEM curricula.'}
            </p>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link
              href="/social"
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 16px',
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              <span>💬</span>
              <span>Messages & Calls</span>
            </Link>
            <Link
              href="/settings"
              className="btn btn-ghost"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 16px',
                borderRadius: 10,
                fontSize: 13,
              }}
            >
              <span>⚙️</span>
              <span>Settings</span>
            </Link>
            <button
              className="btn btn-ghost"
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                color: '#f87171',
                border: '1px solid rgba(239,68,68,0.3)',
                fontSize: 13,
              }}
              onClick={logout}
              disabled={busy}
            >
              {busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>

        {/* Instagram-Style Metric Stats Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
            gap: 12,
            marginTop: 22,
            paddingTop: 18,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ textAlign: 'center', padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#38bdf8' }}>{socialStats.followers}</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Followers</div>
          </div>
          <div style={{ textAlign: 'center', padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#a78bfa' }}>{socialStats.following}</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Following</div>
          </div>
          <div style={{ textAlign: 'center', padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#34d399' }}>{socialStats.connected}</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Connections</div>
          </div>
          <div style={{ textAlign: 'center', padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fb923c' }}>5 Days 🔥</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Study Streak</div>
          </div>
        </div>

        {/* Avatar Picker Pill Bar */}
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#cbd5e1', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>🎨 Choose Your Scholar Profile Avatar (1-Click Switch):</span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {AVATARS.map(av => (
              <button
                key={av}
                type="button"
                onClick={() => pickAvatar(av)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  fontSize: 22,
                  border: selectedAvatar === av ? '2px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                  background: selectedAvatar === av ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255,255,255,0.04)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.15s ease, border-color 0.15s ease',
                  boxShadow: selectedAvatar === av ? '0 0 12px rgba(56, 189, 248, 0.4)' : 'none',
                  transform: selectedAvatar === av ? 'scale(1.12)' : 'scale(1)',
                }}
                title={`Select ${av} Avatar`}
              >
                {av}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="account-grid">
        <section className="card">
          <div className="section-head">
            <div>
              <span className="eyebrow">PROFILE</span>
              <h3>Your public identity</h3>
            </div>
            <span className="privacy-dot">Public profile</span>
          </div>
          <div className="form">
            <label className="label">Display name</label>
            <input
              className="input"
              value={p.display_name || ''}
              onChange={(e) => setMe({...me, profile: {...p, display_name: e.target.value}})}
            />
            <label className="label">Bio</label>
            <textarea
              className="input textarea"
              rows={4}
              value={p.bio || ''}
              onChange={(e) => setMe({...me, profile: {...p, bio: e.target.value}})}
              placeholder="What are you learning?"
            />
            <div className="two-col">
              <div>
                <label className="label">Education</label>
                <input
                  className="input"
                  value={p.education || ''}
                  onChange={(e) => setMe({...me, profile: {...p, education: e.target.value}})}
                  placeholder="School / degree / level"
                />
              </div>
              <div>
                <label className="label">Institution</label>
                <input
                  className="input"
                  value={p.institution || ''}
                  onChange={(e) => setMe({...me, profile: {...p, institution: e.target.value}})}
                  placeholder="Your institution"
                />
              </div>
            </div>
            <label className="label">Avatar URL</label>
            <input
              className="input"
              value={p.avatar_url || ''}
              onChange={(e) => setMe({...me, profile: {...p, avatar_url: e.target.value}})}
              placeholder="https://…"
            />
            <button className="btn btn-primary" onClick={save} disabled={busy}>
              {busy ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <span className="eyebrow">DISCOVER</span>
              <h3>Find people on Lyceum</h3>
            </div>
          </div>
          <div className="searchbar">
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') search();
              }}
              placeholder="Search username or name"
            />
            <button className="btn btn-ghost" onClick={search}>
              Search
            </button>
          </div>
          <div className="search-results">
            {results.map((r) => (
              <div className="user-result" key={r.user_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', marginBottom: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="mini-avatar" style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #38bdf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16 }}>
                    {(r.display_name || r.name || r.user_id).slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <b style={{ display: 'block', fontSize: 14 }}>{r.display_name || r.name}</b>
                    <small style={{ color: '#818cf8', fontSize: 12 }}>@{r.user_id}</small>
                    <span style={{ display: 'block', fontSize: 12, color: '#94a3b8' }}>{r.bio || 'Lyceum learner'}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '6px 14px', fontSize: 12, borderRadius: 8, fontWeight: 700 }}
                    onClick={() => followUser(r.user_id)}
                  >
                    {followStatuses[r.user_id] === 'Connected'
                      ? '✓ Friends'
                      : followStatuses[r.user_id] === 'Requested'
                      ? '⏳ Requested'
                      : followStatuses[r.user_id] === 'sending'
                      ? '…'
                      : '+ Follow'}
                  </button>
                  <Link
                    href="/social"
                    className="btn btn-ghost"
                    style={{ padding: '6px 12px', fontSize: 12, borderRadius: 8 }}
                  >
                    💬 Chat & Call
                  </Link>
                </div>
              </div>
            ))}
            {!results.length && (
              <div className="empty-inline">Search any friend's @username to send a follow request and start studying together.</div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <span className="eyebrow">SECURITY</span>
              <h3>Password & access</h3>
            </div>
          </div>
          <div className="security-list">
            <div>
              <b>Username</b>
              <span>@{me.username}</span>
            </div>
            <div>
              <b>Email</b>
              <span>{me.email || 'Not connected'}</span>
            </div>
            <div>
              <b>Role</b>
              <span>{me.role}</span>
            </div>
          </div>
          <div className="form">
            <label className="label">Current password</label>
            <input
              className="input"
              type="password"
              value={passwords.current}
              onChange={(e) => setPasswords({...passwords, current: e.target.value})}
            />
            <label className="label">New password</label>
            <input
              className="input"
              type="password"
              value={passwords.next}
              onChange={(e) => setPasswords({...passwords, next: e.target.value})}
            />
            <label className="label">Confirm new password</label>
            <input
              className="input"
              type="password"
              value={passwords.confirm}
              onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
            />
            <button
              className="btn btn-ghost"
              disabled={busy || !passwords.current || !passwords.next || !passwords.confirm}
              onClick={changePassword}
            >
              Change password
            </button>
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <span className="eyebrow">PRIVACY</span>
              <h3>Control your visibility</h3>
            </div>
          </div>
          <div className="privacy-panel">
            <div>
              <b>Profile visibility</b>
              <span>Let other learners discover your public Lyceum profile.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={p.profile_visible !== false}
                onChange={(e) => toggleVisibility(e.target.checked)}
              />
              <i />
            </label>
          </div>
          <div className="privacy-panel">
            <div>
              <b>Learning activity</b>
              <span>Your private learning activity stays separate from your public profile.</span>
            </div>
            <span className="muted">Private</span>
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <span className="eyebrow">GHOST MODE</span>
              <h3>Hide status from specific people</h3>
            </div>
          </div>
          <p className="muted" style={{marginTop: 0}}>
            Applies only to learners you're connected with (mutual follow). Everyone else already cannot see your presence.
          </p>
          <div className="privacy-contact-list">
            {ghosts.map((c) => (
              <div className="privacy-contact-row" key={c.contact_id}>
                <div>
                  <b>{c.display_name}</b>
                  <small>@{c.contact_id}</small>
                </div>
                <div className="ghost-toggles">
                  <label className="ghost-toggle-item">
                    <input
                      type="checkbox"
                      checked={c.hide_online}
                      onChange={(e) => toggleGhost(c.contact_id, 'hide_online', e.target.checked)}
                    />{' '}
                    Online
                  </label>
                  <label className="ghost-toggle-item">
                    <input
                      type="checkbox"
                      checked={c.hide_last_seen}
                      onChange={(e) => toggleGhost(c.contact_id, 'hide_last_seen', e.target.checked)}
                    />{' '}
                    Last seen
                  </label>
                  <label className="ghost-toggle-item">
                    <input
                      type="checkbox"
                      checked={c.hide_read_receipts}
                      onChange={(e) => toggleGhost(c.contact_id, 'hide_read_receipts', e.target.checked)}
                    />{' '}
                    Read receipts
                  </label>
                </div>
              </div>
            ))}
            {!ghosts.length && (
              <div className="empty-inline">
                Connect with someone (mutual follow) to set per-person ghost settings.
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <span className="eyebrow">INCOGNITO PROFILES</span>
              <h3>Switch identity</h3>
            </div>
          </div>
          <p className="muted" style={{marginTop: 0}}>
            Create up to 5 aliases (e.g. Personal, Work, Anonymous). The active one is what other learners see on your profile.
          </p>
          <div className="alias-grid">
            {aliases.map((a) => (
              <div
                className={`alias-card${a.is_active ? ' active' : ''}`}
                key={a.id}
                onClick={() => !a.is_active && activateAlias(a.id)}
              >
                {!!a.is_active && <span className="alias-active-pill">ACTIVE</span>}
                <b>{a.display_name}</b>
                <small>{a.alias_name}</small>
              </div>
            ))}
          </div>
          <div className="form" style={{marginTop: 14}}>
            <div className="two-col">
              <input
                className="input"
                placeholder="Alias label (e.g. Work)"
                value={newAlias.alias_name}
                onChange={(e) => setNewAlias({...newAlias, alias_name: e.target.value})}
              />
              <input
                className="input"
                placeholder="Display name shown to others"
                value={newAlias.display_name}
                onChange={(e) => setNewAlias({...newAlias, display_name: e.target.value})}
              />
            </div>
            <button
              className="btn btn-ghost"
              onClick={addAlias}
              disabled={!newAlias.alias_name.trim() || !newAlias.display_name.trim()}
            >
              Add alias
            </button>
          </div>
        </section>
      </div>
      {msg && (
        <div className="resource notice" role="status" style={{marginTop: 18}}>
          {msg}
        </div>
      )}
    </div>
  );
}
