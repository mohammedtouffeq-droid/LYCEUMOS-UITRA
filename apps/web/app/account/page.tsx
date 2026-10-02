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

  useEffect(() => {
    let active = true;
    api<Me>('/api/identity/me')
      .then((data) => {
        if (active) {
          setMe(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setMe(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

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
      <section className="account-hero card">
        <div className="profile-avatar">
          {(p.display_name || me.name || me.username).slice(0, 1).toUpperCase()}
        </div>
        <div>
          <span className="eyebrow">AUTHENTICATED LEARNER</span>
          <h2>{p.display_name || me.name || me.username}</h2>
          <p className="handle">@{me.username}</p>
          <p className="muted">
            {p.education || 'Learner'}
            {p.institution ? ` · ${p.institution}` : ''}
          </p>
        </div>
        <div className="button-row">
          <Link className="btn btn-ghost" href="/settings">
            Settings
          </Link>
          <button className="btn btn-ghost btn-danger" onClick={logout} disabled={busy}>
            {busy ? 'Signing out…' : 'Sign out'}
          </button>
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
              <div className="user-result" key={r.user_id}>
                <div className="mini-avatar">
                  {(r.display_name || r.name || r.user_id).slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <b>{r.display_name || r.name}</b>
                  <small>@{r.user_id}</small>
                  <span>{r.bio || 'Lyceum learner'}</span>
                </div>
                <button className="btn btn-ghost">View</button>
              </div>
            ))}
            {!results.length && (
              <div className="empty-inline">Search a username to discover a learner.</div>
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
