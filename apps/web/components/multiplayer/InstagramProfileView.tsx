'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ensureQuickGuestScholar,
  fetchCurrentScholar,
  getSupabaseClient,
  type VideoDoubtRecord,
} from '../../lib/supabaseStudyRooms';
import {
  PUBG_RANK_LADDER,
  computeRankProgress,
  fetchMyFollowGraph,
  getScholarProfileByUsername,
  listDiscoverScholars,
  performFollowAction,
  updateInstagramScholarProfile,
  type ExtendedScholarProfile,
  type FollowGraphSnapshot,
} from '../../lib/supabaseMultiplayer';
import { RankCrestSvg } from './RankCrestSvg';

export default function InstagramProfileView({ targetUsername }: { targetUsername?: string }) {
  const [me, setMe] = useState<ExtendedScholarProfile | null>(null);
  const [viewed, setViewed] = useState<ExtendedScholarProfile | null>(null);
  const [followGraph, setFollowGraph] = useState<FollowGraphSnapshot>({
    outgoingAccepted: new Set(),
    outgoingPending: new Set(),
    incomingAccepted: new Set(),
    incomingPending: [],
    mutualIds: new Set(),
  });
  const [discoverList, setDiscoverList] = useState<ExtendedScholarProfile[]>([]);
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [myDoubts, setMyDoubts] = useState<VideoDoubtRecord[]>([]);
  const [tab, setTab] = useState<'posts' | 'discover' | 'rank' | 'requests'>('posts');

  // Edit Profile Modal / Setup
  const [editing, setEditing] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editMonogram, setEditMonogram] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editBoard, setEditBoard] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editPrivate, setEditPrivate] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function reloadAll(search = discoverQuery) {
    const current = (await fetchCurrentScholar()) as ExtendedScholarProfile | null;
    setMe(current);

    let profileToShow: ExtendedScholarProfile | null = current;
    if (targetUsername) {
      const byHandle = await getScholarProfileByUsername(targetUsername);
      if (byHandle) profileToShow = byHandle;
    }
    setViewed(profileToShow);

    if (current) {
      const fg = await fetchMyFollowGraph(current.id);
      setFollowGraph(fg);
    }

    const scholars = await listDiscoverScholars(search, 36);
    setDiscoverList(scholars);

    if (profileToShow) {
      const sb = getSupabaseClient();
      const { data: dList } = await sb
        .from('video_doubts')
        .select('*')
        .or(`author_id.eq.${profileToShow.id},author_name.eq.${profileToShow.display_name}`)
        .order('created_at', { ascending: false })
        .limit(18);
      setMyDoubts((dList || []) as VideoDoubtRecord[]);
    }
  }

  useEffect(() => {
    reloadAll('');
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('setup') === '1') {
        setEditing(true);
      }
      const onAuth = () => reloadAll('');
      window.addEventListener('lyceum-auth-changed', onAuth);
      return () => window.removeEventListener('lyceum-auth-changed', onAuth);
    }
  }, [targetUsername]);

  useEffect(() => {
    if (viewed && me && viewed.id === me.id) {
      setEditUsername(viewed.username || '');
      setEditDisplayName(viewed.display_name || '');
      setEditMonogram(viewed.avatar_monogram || '');
      setEditSchool(viewed.school_name || '');
      setEditBoard(viewed.country_board || 'Global Curriculum');
      setEditBio(viewed.bio || '');
      setEditPrivate(Boolean(viewed.is_private_profile));
    }
  }, [viewed?.id, me?.id]);

  const isOwnProfile = Boolean(me && viewed && me.id === viewed.id);
  const rankMeta = useMemo(() => computeRankProgress(viewed?.rp_points ?? 150), [viewed?.rp_points]);

  const relationship = useMemo(() => {
    if (!me || !viewed || me.id === viewed.id) {
      return { iFollow: false, iRequested: false, followsMe: false, isMutual: false };
    }
    const iFollow = followGraph.outgoingAccepted.has(viewed.id);
    const iRequested = followGraph.outgoingPending.has(viewed.id);
    const followsMe = followGraph.incomingAccepted.has(viewed.id);
    return {
      iFollow,
      iRequested,
      followsMe,
      isMutual: iFollow && followsMe,
    };
  }, [me, viewed, followGraph]);

  async function handleFollowClick(targetId: string, action: 'follow' | 'unfollow' | 'accept' | 'decline') {
    setBusy(true);
    setNotice('');
    try {
      let activeMe = me;
      if (!activeMe) {
        activeMe = (await ensureQuickGuestScholar()) as ExtendedScholarProfile;
        setMe(activeMe);
      }
      const res = await performFollowAction(targetId, action);
      await reloadAll();
      if (res.isMutual) {
        setNotice('Mutual Follow Unlocked! You can now send Direct Messages, Stickers, Media & start Audio/Video Calls.');
      } else if (action === 'follow') {
        setNotice(
          res.myFollowStatus === 'pending'
            ? 'Follow Request sent! Waiting for scholar approval.'
            : 'Followed! Once they follow you back, Direct Messaging & Calling unlock automatically.'
        );
      }
    } catch (err: any) {
      setNotice(err?.message || 'Follow action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const updated = await updateInstagramScholarProfile({
        username: editUsername,
        display_name: editDisplayName,
        avatar_monogram: editMonogram.trim().toUpperCase().slice(0, 3),
        school_name: editSchool.trim(),
        country_board: editBoard.trim(),
        bio: editBio.trim(),
        is_private_profile: editPrivate,
        profile_completed: true,
      });
      setMe(updated);
      setViewed(updated);
      setEditing(false);
      setNotice('Public Scholar Profile updated across Lyceum World Rank & Messenger.');
    } catch (err: any) {
      setNotice(err?.message || 'Could not update profile (username may already be taken).');
    } finally {
      setBusy(false);
    }
  }

  function openRightMessengerWithPeer(peer: ExtendedScholarProfile, autoCall?: 'audio' | 'video') {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('lyceum-open-messenger', {
        detail: { peer, autoCall },
      })
    );
  }

  if (!viewed) {
    return (
      <div style={{ maxWidth: 880, margin: '24px auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="card" style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LYCEUM PUBLIC SCHOLAR PROFILE · WORLD RANK NETWORK
          </div>
          <h1 className="ly-serif" style={{ fontSize: 30, margin: 0, fontWeight: 500 }}>
            Build Your Public Scholar Identity &amp; Climb to Conqueror
          </h1>
          <p style={{ margin: 0, maxWidth: 560, fontSize: 13.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.6 }}>
            Sign in with Google + 6-Digit Email OTP (or launch an instant live profile) to customize your @handle, follow classmates, unlock mutual-follow messaging &amp; video calls, and earn World Rank RP in Global Doubt World.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <Link href="/login?next=/profile" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: 13, textDecoration: 'none' }}>
              Sign In with Google / Email OTP
            </Link>
            <button
              type="button"
              data-testid="profile-quick-guest-btn"
              className="btn btn-ghost"
              style={{ padding: '10px 16px', fontSize: 13 }}
              onClick={async () => {
                setBusy(true);
                const g = (await ensureQuickGuestScholar()) as ExtendedScholarProfile;
                setMe(g);
                setViewed(g);
                setEditing(true);
                setBusy(false);
                reloadAll('');
              }}
            >
              1-Click Create Live Guest Profile
            </button>
          </div>
        </section>

        {/* Still show Public Top Conqueror Scholars below */}
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            PUBLIC WORLD RANK SCHOLARS ({discoverList.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
            {discoverList.slice(0, 8).map(sc => (
              <Link
                key={sc.id}
                href={`/profile/${encodeURIComponent(sc.username)}`}
                className="card"
                style={{ padding: 14, textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: 12 }}
              >
                <RankCrestSvg rp={sc.rp_points || 150} size={38} />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: 13.5, display: 'block' }}>{sc.display_name}</strong>
                  <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
                    @{sc.username} · {sc.rank_tier || 'BRONZE IV'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const monogram =
    viewed.avatar_monogram ||
    viewed.display_name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0]?.toUpperCase())
      .join('') ||
    'LY';

  return (
    <div style={{ maxWidth: 940, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {notice && (
        <div
          data-testid="profile-notice-banner"
          className="card"
          style={{
            padding: '10px 14px',
            fontSize: 12.5,
            border: '1px solid var(--ly-color-border-strong)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span>{notice}</span>
          <button type="button" className="btn btn-ghost" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setNotice('')}>
            Close
          </button>
        </div>
      )}

      {/* INSTAGRAM-STYLE PROFILE HEADER */}
      <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {/* Avatar Ring + PUBG Rank Crest */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                padding: 4,
                border: '2px solid var(--ly-color-text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  background: 'var(--ly-color-surface-elevated)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  fontWeight: 800,
                  fontFamily: 'var(--ly-font-family-mono)',
                }}
              >
                {monogram}
              </div>
            </div>
            <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 10 }}>
              {rankMeta.label}
            </span>
          </div>

          {/* Right Bio, Handle, Actions & 4 Instagram Counters */}
          <div style={{ flex: 1, minWidth: 260, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>
                  @{viewed.username}
                </h1>
                {viewed.is_private_profile && (
                  <span className="badge" style={{ fontSize: 9.5 }}>
                    PRIVATE PROFILE
                  </span>
                )}
                {relationship.followsMe && !isOwnProfile && (
                  <span className="badge" style={{ fontSize: 9.5 }}>
                    FOLLOWS YOU
                  </span>
                )}
                {relationship.isMutual && !isOwnProfile && (
                  <span
                    className="badge"
                    style={{
                      fontSize: 9.5,
                      background: 'var(--ly-color-primary-base)',
                      color: 'var(--ly-color-primary-contrast)',
                    }}
                  >
                    MUTUAL FRIEND · CHAT UNLOCKED
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {isOwnProfile ? (
                  <>
                    <button
                      type="button"
                      data-testid="edit-instagram-profile-btn"
                      className="btn btn-primary"
                      style={{ padding: '7px 14px', fontSize: 12 }}
                      onClick={() => setEditing(v => !v)}
                    >
                      {editing ? 'Close Profile Editor' : 'Edit Scholar Profile'}
                    </button>
                    <Link href="/doubt-world" className="btn btn-ghost" style={{ padding: '7px 13px', fontSize: 12, textDecoration: 'none' }}>
                      Earn Rank RP
                    </Link>
                  </>
                ) : (
                  <>
                    {relationship.iFollow ? (
                      <button
                        type="button"
                        data-testid="profile-unfollow-btn"
                        className="btn btn-ghost"
                        disabled={busy}
                        style={{ padding: '7px 14px', fontSize: 12 }}
                        onClick={() => handleFollowClick(viewed.id, 'unfollow')}
                      >
                        Following
                      </button>
                    ) : relationship.iRequested ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={busy}
                        style={{ padding: '7px 14px', fontSize: 12 }}
                        onClick={() => handleFollowClick(viewed.id, 'unfollow')}
                      >
                        Requested
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="profile-follow-btn"
                        className="btn btn-primary"
                        disabled={busy}
                        style={{ padding: '7px 16px', fontSize: 12.5 }}
                        onClick={() => handleFollowClick(viewed.id, 'follow')}
                      >
                        {relationship.followsMe ? 'Follow Back (Unlock Chat)' : 'Follow'}
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid="profile-message-btn"
                      className={relationship.isMutual ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '7px 14px', fontSize: 12, opacity: relationship.isMutual ? 1 : 0.65 }}
                      onClick={() => {
                        if (!relationship.isMutual) {
                          setNotice('Instagram Mutual-Follow Rule: Both scholars must follow each other to send Direct Messages.');
                          return;
                        }
                        openRightMessengerWithPeer(viewed);
                      }}
                    >
                      {relationship.isMutual ? 'Message' : 'Message (Mutual Only)'}
                    </button>

                    {relationship.isMutual && (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '7px 11px', fontSize: 12 }}
                          onClick={() => openRightMessengerWithPeer(viewed, 'audio')}
                        >
                          Audio Call
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '7px 11px', fontSize: 12 }}
                          onClick={() => openRightMessengerWithPeer(viewed, 'video')}
                        >
                          Video Call
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* 4 Instagram Counters */}
            <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', padding: '6px 0' }}>
              <div>
                <strong style={{ fontSize: 17, fontFamily: 'var(--ly-font-family-mono)' }}>
                  {viewed.doubts_solved_count || 0}
                </strong>{' '}
                <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>doubts solved</span>
              </div>
              <div>
                <strong style={{ fontSize: 17, fontFamily: 'var(--ly-font-family-mono)' }}>
                  {viewed.followers_count || 0}
                </strong>{' '}
                <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>followers</span>
              </div>
              <div>
                <strong style={{ fontSize: 17, fontFamily: 'var(--ly-font-family-mono)' }}>
                  {viewed.following_count || 0}
                </strong>{' '}
                <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>following</span>
              </div>
              <div>
                <strong style={{ fontSize: 17, fontFamily: 'var(--ly-font-family-mono)' }}>
                  {rankMeta.rp} RP
                </strong>{' '}
                <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>world rank</span>
              </div>
            </div>

            {/* Name, School, Board & Bio */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <strong style={{ fontSize: 15 }}>{viewed.display_name}</strong>
              <span style={{ fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                {viewed.school_name ? `${viewed.school_name} · ` : ''}
                {viewed.country_board || 'Global Curriculum'} · {(viewed.account_role || 'student').toUpperCase()}
              </span>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
                {viewed.bio || 'Solving global doubts, mastering verified lectures, and climbing toward Conqueror on Lyceum OS.'}
              </p>
            </div>
          </div>

          {/* Right PUBG Season Rank Card */}
          <div
            style={{
              minWidth: 210,
              padding: 14,
              borderRadius: 12,
              background: 'var(--ly-color-surface-inset)',
              border: '1px solid var(--ly-color-border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <RankCrestSvg rp={rankMeta.rp} size={46} />
              <div>
                <div style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)', fontWeight: 700 }}>
                  SEASON 01 TIER
                </div>
                <strong style={{ fontSize: 15, fontFamily: 'var(--ly-font-family-mono)' }}>{rankMeta.label}</strong>
                <div style={{ fontSize: 11, color: 'var(--ly-color-text-secondary)' }}>
                  {viewed.lectures_watched_count || 0} lectures · {viewed.doubts_solved_count || 0} clears
                </div>
              </div>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: 'var(--ly-color-bg-canvas)', overflow: 'hidden' }}>
              <div style={{ width: `${rankMeta.pctToNext}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              <span>{rankMeta.rp} RP</span>
              <span>
                Next: {rankMeta.nextLabel} ({rankMeta.nextAtRp})
              </span>
            </div>
          </div>
        </div>

        {/* EDIT PROFILE DRAWER */}
        {editing && isOwnProfile && (
          <form
            onSubmit={handleSaveProfile}
            style={{
              paddingTop: 16,
              borderTop: '1px solid var(--ly-color-border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              CUSTOMIZE YOUR PUBLIC INSTAGRAM-STYLE SCHOLAR PROFILE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Scholar Handle (@username)</span>
                <input
                  className="input"
                  data-testid="profile-edit-username"
                  value={editUsername}
                  onChange={e => setEditUsername(e.target.value)}
                  required
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Display Name</span>
                <input
                  className="input"
                  data-testid="profile-edit-name"
                  value={editDisplayName}
                  onChange={e => setEditDisplayName(e.target.value)}
                  required
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Avatar Monogram (2–3 Letters)</span>
                <input
                  className="input"
                  maxLength={3}
                  value={editMonogram}
                  onChange={e => setEditMonogram(e.target.value)}
                  placeholder="MA"
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>School / College / Institute</span>
                <input
                  className="input"
                  value={editSchool}
                  onChange={e => setEditSchool(e.target.value)}
                  placeholder="e.g. Hyderabad STEM Academy"
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Country &amp; Syllabus Board</span>
                <input
                  className="input"
                  value={editBoard}
                  onChange={e => setEditBoard(e.target.value)}
                  placeholder="India · CBSE / JEE"
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span>Public Bio (Subjects, Exam Goals, Achievements)</span>
              <textarea
                className="input"
                data-testid="profile-edit-bio"
                rows={2}
                value={editBio}
                onChange={e => setEditBio(e.target.value)}
                placeholder="Grade 11 Physics & CS Builder · Road to Conqueror..."
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={editPrivate}
                onChange={e => setEditPrivate(e.target.checked)}
              />
              <span>
                <strong>Private Scholar Account (Instagram Follow-Request Mode):</strong> Require manual approval before anyone can follow you.
              </span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="submit" data-testid="profile-save-btn" className="btn btn-primary" disabled={busy}>
                {busy ? 'Saving...' : 'Save Public Profile'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* INSTAGRAM PROFILE TABS */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={tab === 'posts' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ padding: '8px 16px', fontSize: 12.5 }}
          onClick={() => setTab('posts')}
        >
          DOUBTS &amp; SOLUTIONS ({myDoubts.length})
        </button>
        <button
          type="button"
          data-testid="profile-tab-discover"
          className={tab === 'discover' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ padding: '8px 16px', fontSize: 12.5 }}
          onClick={() => setTab('discover')}
        >
          FIND FRIENDS &amp; FOLLOW BACK ({discoverList.length})
        </button>
        <button
          type="button"
          className={tab === 'rank' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ padding: '8px 16px', fontSize: 12.5 }}
          onClick={() => setTab('rank')}
        >
          WORLD RANK TIERS (BRONZE TO CONQUEROR)
        </button>
        {isOwnProfile && (
          <button
            type="button"
            className={tab === 'requests' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ padding: '8px 16px', fontSize: 12.5 }}
            onClick={() => setTab('requests')}
          >
            FOLLOW REQUESTS ({followGraph.incomingPending.length})
          </button>
        )}
      </div>

      {/* TAB 1: INSTAGRAM 3-COLUMN DOUBT & SOLUTION GRID */}
      {tab === 'posts' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {myDoubts.length === 0 ? (
            <div className="card" style={{ gridColumn: '1 / -1', padding: 28, textAlign: 'center', color: 'var(--ly-color-text-muted)' }}>
              No public doubts posted by @{viewed.username} yet.{' '}
              <Link href="/doubt-world" style={{ color: 'var(--ly-color-text-primary)', fontWeight: 600 }}>
                Open Global Doubt World
              </Link>{' '}
              to post or clear doubts and earn +45 to +120 RP!
            </div>
          ) : (
            myDoubts.map(d => (
              <Link
                key={d.id}
                href="/doubt-world"
                className="card"
                style={{
                  padding: 16,
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 180,
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                    {d.status}
                  </span>
                  <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {d.subject}
                  </span>
                </div>
                <strong style={{ fontSize: 14.5, lineHeight: 1.35 }}>{d.title}</strong>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--ly-color-text-secondary)', lineHeight: 1.45 }}>
                  {d.description.slice(0, 100)}...
                </p>
                <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  {d.answers_count || 0} solutions · {d.chapter}
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {/* TAB 2: DISCOVER SCHOLARS, FOLLOW BACK & UNLOCK MUTUAL CHAT */}
      {tab === 'discover' && (
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              value={discoverQuery}
              onChange={e => {
                setDiscoverQuery(e.target.value);
                reloadAll(e.target.value);
              }}
              placeholder="Search scholars by @username, name, country, or exam board..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))', gap: 10 }}>
            {discoverList
              .filter(sc => sc.id !== me?.id)
              .map(sc => {
                const iFollow = followGraph.outgoingAccepted.has(sc.id);
                const iPending = followGraph.outgoingPending.has(sc.id);
                const followsMe = followGraph.incomingAccepted.has(sc.id);
                const mutual = iFollow && followsMe;

                return (
                  <div
                    key={sc.id}
                    data-testid={`discover-scholar-${sc.username}`}
                    style={{
                      padding: 13,
                      borderRadius: 11,
                      background: 'var(--ly-color-surface-inset)',
                      border: mutual
                        ? '1.5px solid var(--ly-color-text-primary)'
                        : '1px solid var(--ly-color-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 9,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <RankCrestSvg rp={sc.rp_points || 150} size={38} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <Link
                          href={`/profile/${encodeURIComponent(sc.username)}`}
                          style={{ fontWeight: 700, fontSize: 13.5, color: 'inherit', textDecoration: 'none', display: 'block' }}
                        >
                          {sc.display_name}
                        </Link>
                        <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                          @{sc.username} · {sc.rank_tier || 'BRONZE IV'} ({sc.rp_points || 150} RP)
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)' }}>
                      {sc.country_board || 'Global'} · {sc.doubts_solved_count || 0} doubts solved
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {iFollow ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 11.5 }}
                          onClick={() => handleFollowClick(sc.id, 'unfollow')}
                        >
                          {mutual ? 'Mutual Friends' : 'Following'}
                        </button>
                      ) : iPending ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 11.5 }}
                          onClick={() => handleFollowClick(sc.id, 'unfollow')}
                        >
                          Requested
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`follow-btn-${sc.username}`}
                          className="btn btn-primary"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 11.5 }}
                          onClick={() => handleFollowClick(sc.id, 'follow')}
                        >
                          {followsMe ? 'Follow Back' : 'Follow'}
                        </button>
                      )}

                      {mutual && (
                        <button
                          type="button"
                          data-testid={`open-chat-btn-${sc.username}`}
                          className="btn btn-primary"
                          style={{ padding: '6px 11px', fontSize: 11.5 }}
                          onClick={() => openRightMessengerWithPeer(sc)}
                        >
                          Chat / Call
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* TAB 3: PUBG-STYLE 8-TIER WORLD RANK LADDER */}
      {tab === 'rank' && (
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LYCEUM WORLD RANK PROGRESSION · SEASON 01 (SOLVE DOUBTS +45/+120 RP · WATCH LECTURES +35 RP)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
            {PUBG_RANK_LADDER.map(item => {
              const reached = rankMeta.rp >= item.minRp;
              return (
                <div
                  key={item.tier}
                  style={{
                    padding: 14,
                    borderRadius: 11,
                    background: reached ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                    border: reached ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <RankCrestSvg rp={item.minRp + 10} size={38} />
                  <div>
                    <strong style={{ fontSize: 13.5, fontFamily: 'var(--ly-font-family-mono)' }}>{item.tier}</strong>
                    <div style={{ fontSize: 11, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
                      {item.minRp}+ RP
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ly-color-text-secondary)' }}>{item.motto}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: INCOMING INSTAGRAM FOLLOW REQUESTS */}
      {tab === 'requests' && isOwnProfile && (
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            PENDING FOLLOW REQUESTS ({followGraph.incomingPending.length})
          </div>
          {followGraph.incomingPending.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ly-color-text-muted)' }}>
              No pending follow requests right now.
            </div>
          ) : (
            followGraph.incomingPending.map(req => {
              const sender = discoverList.find(s => s.id === req.follower_id);
              return (
                <div
                  key={req.follower_id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--ly-color-surface-inset)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <strong>{sender?.display_name || 'Scholar'}</strong>{' '}
                    <span style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                      @{sender?.username || req.follower_id.slice(0, 8)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: 11.5 }}
                      onClick={() => handleFollowClick(req.follower_id, 'accept')}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '6px 12px', fontSize: 11.5 }}
                      onClick={() => handleFollowClick(req.follower_id, 'decline')}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
