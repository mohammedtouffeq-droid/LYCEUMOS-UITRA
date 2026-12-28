'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  connectStudyRoomRealtime,
  createChannel,
  createStudyGroup,
  deleteRoomMessage,
  ensureQuickGuestScholar,
  fetchCurrentScholar,
  joinGroupByCodeOrId,
  listChannelMessages,
  listChannels,
  listGroupMembers,
  listInstitutes,
  listStudyGroups,
  sendChannelMessage,
  submitReport,
  toggleMessagePin,
  toggleMessageReaction,
  type GroupChannelRecord,
  type GroupMemberRecord,
  type GroupRole,
  type InstituteRecord,
  type OnlinePresencePeer,
  type ReactionRecord,
  type RoomMessageRecord,
  type ScholarProfile,
  type StudyGroupRecord,
} from '../../lib/supabaseStudyRooms';
import FocusSession from '../../components/study-rooms/FocusSession';
import { roomMatches, readFocus } from '../../lib/roomFocus';
import GroupSettingsAndModeration from '../../components/study-rooms/GroupSettingsAndModeration';
import VideoDoubtStudio from '../../components/study-rooms/VideoDoubtStudio';
import WebRTCLiveRoom from '../../components/study-rooms/WebRTCLiveRoom';
import { logStudyActivity } from '../../lib/masteryStore';
import LearningContextBar from '../../components/LearningContextBar';

const REACTION_CODES: Array<ReactionRecord['reaction_code']> = ['+1', 'SOLVED', 'INSIGHT', 'VERIFY', 'THANKS'];

export default function StudyRoomsHubPage() {
  const [me, setMe] = useState<ScholarProfile | null>(null);
  const [institutes, setInstitutes] = useState<InstituteRecord[]>([]);
  const [selectedInstituteId, setSelectedInstituteId] = useState<string>('all');
  const [groups, setGroups] = useState<StudyGroupRecord[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string>('');
  const [channels, setChannels] = useState<GroupChannelRecord[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string>('');
  const [members, setMembers] = useState<GroupMemberRecord[]>([]);
  const [messages, setMessages] = useState<RoomMessageRecord[]>([]);
  const [reactions, setReactions] = useState<ReactionRecord[]>([]);

  // Center Mode & Responsive Mobile Pane Switcher
  const [centerMode, setCenterMode] = useState<'chat' | 'doubts' | 'live'>('chat');
  const [rightTab, setRightTab] = useState<'presence' | 'settings'>('presence');
  const [mobilePane, setMobilePane] = useState<'rooms' | 'workspace' | 'governance'>('workspace');
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Realtime State
  const [onlinePeers, setOnlinePeers] = useState<OnlinePresencePeer[]>([]);
  const [typingName, setTypingName] = useState<string>('');
  const [doubtRefreshSignal, setDoubtRefreshSignal] = useState(0);

  // Chat Composer, Threads & Search
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<RoomMessageRecord | null>(null);
  const [roomSearch, setRoomSearch] = useState('');
  const [focus, setFocus] = useState<RoomMessageRecord | null>(null);
  const [loadedChannel, setLoadedChannel] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  // Group Join / Create / Add Channel Modals
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSubject, setNewGroupSubject] = useState('Physics & Mathematics');
  const [newGroupBoard, setNewGroupBoard] = useState('India · CBSE / JEE / Global');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupKind, setNewGroupKind] = useState<StudyGroupRecord['kind']>('study_circle');
  const [newGroupVis, setNewGroupVis] = useState<StudyGroupRecord['visibility']>('public');
  const [newGroupInstId, setNewGroupInstId] = useState<string>('');
  const [newChannelName, setNewChannelName] = useState('');
  const [showAddChannel, setShowAddChannel] = useState(false);

  const [busy, setBusy] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const rtRef = useRef<ReturnType<typeof connectStudyRoomRealtime> | null>(null);
  const typingTimerRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function checkWidth() {
      if (typeof window !== 'undefined') {
        setIsMobileViewport(window.innerWidth <= 980);
      }
    }
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const [roomStatus, setRoomStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  async function bootstrapWorkspace() {
    setRoomStatus('loading');
    try {
      const [scholar, instList, grpList] = await Promise.all([
        fetchCurrentScholar(),
        listInstitutes().catch(() => []),
        listStudyGroups(),
      ]);
      setMe(scholar);
      setInstitutes(instList);
      setGroups(grpList);
      setRoomStatus('ready');
      setActiveGroupId(prev => prev || (grpList[0]?.id ?? ''));
    } catch (err: any) {
      setRoomStatus('error');
    }
  }

  useEffect(() => {
    bootstrapWorkspace();
  }, []);

  const activeGroup = useMemo(
    () => groups.find(g => g.id === activeGroupId) || groups[0] || null,
    [groups, activeGroupId]
  );

  const filteredGroups = useMemo(() => groups.filter(g =>
    (selectedInstituteId === 'all' || g.institute_id === selectedInstituteId) && roomMatches(g, roomSearch)
  ), [groups, selectedInstituteId, roomSearch]);

  const activeChannel = channels.find(c => c.group_id === activeGroup?.id && c.id === activeChannelId)
    || channels.find(c => c.group_id === activeGroup?.id) || null;
  const myMembership = me ? members.find(m => m.group_id === activeGroup?.id && m.scholar_id === me.id) || null : null;

  const myRole: GroupRole | null = useMemo(() => {
    if (!me || !activeGroup) return null;
    if (activeGroup.owner_id === me.id) return 'owner';
    return myMembership?.role || null;
  }, [me, activeGroup, myMembership]);

  const groupId = activeGroup?.id;
  const channelId = activeChannel?.id;
  const refreshRef = useRef<(() => void) | null>(null);
  const [membershipVersion, setMembershipVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setChannels([]);
    setMembers([]);
    if (!groupId) return;
    Promise.all([listChannels(groupId), listGroupMembers(groupId)]).then(([items, people]) => {
      if (cancelled) return;
      setChannels(items);
      setMembers(people);
      setActiveChannelId(prev => items.some(c => c.id === prev) ? prev : items[0]?.id || '');
    }).catch(() => { if (!cancelled) setBannerMsg('Could not load the room. Please retry.'); });
    return () => { cancelled = true; };
  }, [groupId, membershipVersion]);

  // Coalesce bursts of invalidations. Ignore late reads after switching channels.
  useEffect(() => {
    setReplyTo(null);
    setDraft('');
    setMessages([]);
    setReactions([]);
    setFocus(null);
    setLoadedChannel('');
    setSearchQuery('');
    setShowPinnedOnly(false);
    if (!channelId) return;
    let disposed = false;
    let pending = false;
    let dirty = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule() {
      if (disposed) return;
      if (pending) { dirty = true; return; }
      if (timer === undefined) timer = setTimeout(refresh, 180);
    }
    async function refresh() {
      timer = undefined;
      if (disposed || !channelId) return;
      pending = true;
      try {
        const result = await listChannelMessages(channelId);
        if (disposed) return;
        setMessages(result.messages);
        setReactions(result.reactions);
        setFocus(result.focus);
        setLoadedChannel(channelId);
      } catch {
        if (!disposed) setBannerMsg('Could not refresh this channel. Reconnect or try again.');
      } finally {
        pending = false;
        if (dirty) { dirty = false; schedule(); }
      }
    }
    refreshRef.current = schedule;
    void refresh();
    window.addEventListener('online', schedule);
    window.addEventListener('focus', schedule);
    return () => {
      disposed = true;
      clearTimeout(timer);
      refreshRef.current = null;
      window.removeEventListener('online', schedule);
      window.removeEventListener('focus', schedule);
    };
  }, [channelId]);

  const selectedRef = useRef(channelId);
  useEffect(() => { selectedRef.current = channelId; }, [channelId]);

  useEffect(() => {
    setOnlinePeers([]);
    setTypingName('');
    if (!groupId) return;
    let disposed = false;
    const conn = connectStudyRoomRealtime(groupId, me, {
      onNewMessage: incoming => {
        if (!disposed && incoming === selectedRef.current) refreshRef.current?.();
      },
      onRefreshChannel: () => { if (!disposed) refreshRef.current?.(); },
      onRefreshDoubts: () => { if (!disposed) setDoubtRefreshSignal(s => s + 1); },
      onRefreshGroup: () => {
        if (disposed) return;
        listStudyGroups().then(items => { if (!disposed) setGroups(items); });
        listGroupMembers(groupId).then(items => { if (!disposed) setMembers(items); });
        listChannels(groupId).then(items => { if (!disposed) setChannels(items); });
      },
      onTyping: who => {
        if (disposed) return;
        setTypingName(who);
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => setTypingName(''), 2400);
      },
      onPresenceSync: peers => { if (!disposed) setOnlinePeers(peers); },
    });
    rtRef.current = conn;
    return () => {
      disposed = true;
      clearTimeout(typingTimerRef.current);
      rtRef.current = null;
      conn.disconnect();
    };
  }, [groupId, me?.id]);

  function notifyChanged() {
    refreshRef.current?.();
    rtRef.current?.channel.send({ type: 'broadcast', event: 'channel_refresh', payload: {} }).catch(() => {});
  }

  async function ensureAuthenticatedOrGuest(): Promise<ScholarProfile | null> {
    if (me) return me;
    const guest = await ensureQuickGuestScholar();
    setMe(guest);
    return guest;
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    await postMessage(draft, false);
  }

  async function postMessage(body: string, isFocus: boolean): Promise<boolean> {
    if (!body.trim() || !activeGroup || !activeChannel || busy) return false;
    setBusy(true);
    setBannerMsg('');
    try {
      const scholar = me || (await ensureAuthenticatedOrGuest());
      if (!scholar) throw new Error('Sign in required.');
      const sent = await sendChannelMessage({
        group: activeGroup,
        channel: activeChannel,
        body,
        parentId: isFocus ? null : replyTo?.id || null,
        myMembership,
      });
      if (selectedRef.current !== sent.channel_id) return true;
      setMessages(prev => (prev.some(m => m.id === sent.id) ? prev : [...prev, sent].slice(-120)));
      if (readFocus(sent, sent.channel_id)) setFocus(sent);
      rtRef.current?.broadcastMessage(sent);
      refreshRef.current?.();
      if (!isFocus) {
        setDraft('');
        setReplyTo(null);
      }
      if (!myMembership) {
        listGroupMembers(activeGroup.id).then(items => {
          if (selectedRef.current === sent.channel_id) setMembers(items);
        });
      }
      logStudyActivity('Study Rooms', 'Posted in #' + activeChannel.name, 1);
      if (!isFocus) setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      return true;
    } catch (err: any) {
      setBannerMsg(err?.message || 'Could not send message.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setBusy(true);
    setBannerMsg('');
    try {
      await ensureAuthenticatedOrGuest();
      const created = await createStudyGroup({
        name: newGroupName,
        description: newGroupDesc || `${newGroupSubject} collaborative batch & video doubt room.`,
        subject: newGroupSubject,
        board: newGroupBoard,
        kind: newGroupKind,
        visibility: newGroupVis,
        instituteId: newGroupInstId || null,
      });
      setGroups(prev => [...prev, created]);
      setActiveGroupId(created.id);
      setNewGroupName('');
      setNewGroupDesc('');
      setShowCreateGroup(false);
      setMobilePane('workspace');
      setBannerMsg(`Created Study Group "${created.name}" · Invite Code: ${created.invite_code}`);
    } catch (err: any) {
      setBannerMsg(err?.message || 'Unable to create group.');
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinByCode(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setBusy(true);
    setBannerMsg('');
    try {
      await ensureAuthenticatedOrGuest();
      const { group, status } = await joinGroupByCodeOrId(inviteCodeInput);
      setGroups(prev => (prev.some(g => g.id === group.id) ? prev : [...prev, group]));
      setActiveGroupId(group.id);
      setInviteCodeInput('');
      setMembershipVersion(n => n + 1);
      setMobilePane('workspace');
      setBannerMsg(
        status === 'pending'
          ? `Join request sent to "${group.name}" — awaiting Teacher/Admin approval.`
          : `Joined "${group.name}" (${group.invite_code}).`
      );
    } catch (err: any) {
      setBannerMsg(err?.message || 'Invite code not found.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup || !newChannelName.trim()) return;
    setBusy(true);
    try {
      const ch = await createChannel(activeGroup.id, newChannelName, 'chat');
      setChannels(prev => [...prev, ch]);
      setActiveChannelId(ch.id);
      setNewChannelName('');
      setShowAddChannel(false);
      rtRef.current?.broadcastGroupUpdate();
    } catch (err: any) {
      setBannerMsg(err?.message || 'Only Group Owners & Admins can add channels.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleReaction(messageId: string, code: ReactionRecord['reaction_code']) {
    try {
      const scholar = me || (await ensureAuthenticatedOrGuest());
      if (!scholar) return;
      const hasMine = reactions.some(
        r => r.message_id === messageId && r.scholar_id === scholar.id && r.reaction_code === code
      );
      await toggleMessageReaction(messageId, code, hasMine);
      if (selectedRef.current === channelId) notifyChanged();
    } catch (err: any) {
      setBannerMsg(err?.message || 'Could not react to message.');
    }
  }

  const pinnedMessages = useMemo(() => messages.filter(m => m.is_pinned), [messages]);
  const visibleMessages = useMemo(() => {
    let list = showPinnedOnly ? pinnedMessages : messages;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        m => m.body.toLowerCase().includes(q) || m.sender_name.toLowerCase().includes(q)
      );
    }
    return list;
  }, [messages, pinnedMessages, showPinnedOnly, searchQuery]);

  const canStartLive = useMemo(() => {
    if (!activeGroup) return false;
    const rule = activeGroup.settings?.who_can_start_live || 'teachers_and_mods';
    if (rule === 'everyone') return true;
    if (rule === 'teachers_and_mods') return ['owner', 'admin', 'teacher', 'moderator'].includes(myRole || '');
    return ['owner', 'admin'].includes(myRole || '');
  }, [activeGroup, myRole]);

  const canModerateMessages = ['owner', 'admin', 'teacher', 'moderator'].includes(myRole || '');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <LearningContextBar currentModule="study-rooms" />
      {/* Top Scholar Identity & Global Study Rooms Bar */}
      <section
        className="card"
        style={{
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ly-color-text-muted)',
              }}
            >
              LYCEUM GLOBAL STUDY ROOMS · REALTIME CLOUD
            </span>
            <span className="badge" style={{ fontSize: 9.5, fontFamily: 'var(--ly-font-family-mono)' }}>
              {onlinePeers.length} LIVE ONLINE
            </span>
            {activeGroup?.settings?.minor_safe_filter && (
              <span className="badge" style={{ fontSize: 9.5 }}>
                MINOR-SAFE SHIELD
              </span>
            )}
          </div>
          <h1
            className="ly-serif"
            style={{ fontSize: 25, fontWeight: 500, margin: '3px 0 0', letterSpacing: '-0.02em' }}
          >
            {activeGroup ? activeGroup.name : 'Global Study Rooms, Video Doubts & Institute Batches'}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {me ? (
            <Link
              href="/account"
              className="btn btn-ghost"
              style={{ padding: '7px 12px', fontSize: 12, textDecoration: 'none' }}
            >
              {me.display_name} (@{me.username} · {myRole || me.account_role})
            </Link>
          ) : (
            <>
              <Link
                href="/classroom"
                data-testid="study-rooms-open-classroom-demo"
                className="btn btn-primary"
                style={{ padding: '7px 14px', fontSize: 12, textDecoration: 'none' }}
              >
                Private Class Demo (MPC Section A)
              </Link>
              <button
                type="button"
                data-testid="study-room-quick-guest-btn"
                className="btn btn-ghost"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const g = await ensureQuickGuestScholar();
                    setMe(g);
                    setBannerMsg(`Signed in as ${g.display_name} (@${g.username}). You can post & record doubts live!`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                1-Click Live Guest Scholar
              </button>
              <Link
                href="/login?next=/study-rooms"
                className="btn btn-primary"
                style={{ padding: '7px 14px', fontSize: 12, textDecoration: 'none' }}
              >
                Sign In / Create Account
              </Link>
            </>
          )}
        </div>
      </section>

      {bannerMsg && (
        <div
          data-testid="study-rooms-banner"
          className="card"
          style={{
            padding: '10px 14px',
            fontSize: 12.5,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            border: '1px solid var(--ly-color-border-strong)',
          }}
        >
          <span>{bannerMsg}</span>
          <button type="button" className="btn btn-ghost" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setBannerMsg('')}>
            Dismiss
          </button>
        </div>
      )}

      {!activeGroup && (
        <section className="card" style={{ padding: 16, display: 'grid', gap: 10 }} role="status">
          <strong>{roomStatus === 'loading' ? 'Loading study rooms…' : roomStatus === 'error' ?
            'Study rooms are offline' : 'No rooms available yet'}</strong>
          {roomStatus !== 'loading' && <>
            <span>{roomStatus === 'error' ? 'Check your connection or continue with a saved lesson.' :
              'Open Rooms to create a group or join with an invite code.'}</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => void bootstrapWorkspace()}>Retry rooms</button>
              <a className="btn btn-ghost" href="/curriculum#topics">Study a lesson</a>
            </div>
          </>}
        </section>
      )}

      {/* Mobile Single-Pane Switcher (Shown on <= 980px) */}
      {isMobileViewport && (
        <div className="card" style={{ padding: 6, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          {(
            [
              ['rooms', `Rooms (${groups.length})`],
              ['workspace', centerMode === 'doubts' ? 'Video Doubts' : centerMode === 'live' ? 'Live Room' : 'Chat'],
              ['governance', 'Settings & Members'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={mobilePane === id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '8px 6px', fontSize: 11.5 }}
              onClick={() => setMobilePane(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* 3-PANE LAPTOP WORKSPACE / SINGLE-PANE MOBILE WORKSPACE */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobileViewport
            ? 'minmax(0, 1fr)'
            : 'minmax(250px, 285px) minmax(0, 1fr) minmax(270px, 320px)',
          gap: 12,
          alignItems: 'start',
        }}
      >
        {/* PANE 1 (LEFT): INSTITUTES, STUDY GROUPS, INVITE JOIN & CHANNELS */}
        {(!isMobileViewport || mobilePane === 'rooms') && (
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Institute Filter + Create Group */}
            <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  INSTITUTES &amp; BATCHES
                </span>
                <button
                  type="button"
                  data-testid="open-create-group-btn"
                  className="btn btn-primary"
                  style={{ padding: '4px 9px', fontSize: 11 }}
                  onClick={() => setShowCreateGroup(v => !v)}
                >
                  {showCreateGroup ? 'Close' : '+ New Room'}
                </button>
              </div>

              <select
                className="select"
                style={{ fontSize: 12 }}
                value={selectedInstituteId}
                onChange={e => setSelectedInstituteId(e.target.value)}
              >
                <option value="all">All Institutes &amp; Open Rooms ({groups.length})</option>
                {institutes.map(inst => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>

              {/* Join via Invite Code */}
              <form onSubmit={handleJoinByCode} style={{ display: 'flex', gap: 5 }}>
                <input
                  className="input"
                  data-testid="join-invite-code-input"
                  style={{ flex: 1, fontSize: 11.5, padding: '6px 9px', fontFamily: 'var(--ly-font-family-mono)' }}
                  value={inviteCodeInput}
                  onChange={e => setInviteCodeInput(e.target.value)}
                  placeholder="Enter code (e.g. LYC-PHYS01)"
                />
                <button
                  type="submit"
                  data-testid="join-invite-code-btn"
                  className="btn btn-ghost"
                  disabled={busy}
                  style={{ padding: '6px 10px', fontSize: 11.5 }}
                >
                  Join
                </button>
              </form>
            </div>

            {/* Create Study Group Form */}
            {showCreateGroup && (
              <form
                onSubmit={handleCreateGroup}
                className="card"
                style={{
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  border: '1.5px solid var(--ly-color-border-strong)',
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  CREATE STUDY GROUP / BATCH
                </div>
                <input
                  className="input"
                  data-testid="create-group-name-input"
                  style={{ fontSize: 12, padding: '7px 9px' }}
                  value={newGroupName}
                  onChange={e => setNewGroupName(e.target.value)}
                  placeholder="Room or Batch Name"
                  required
                />
                <input
                  className="input"
                  style={{ fontSize: 12, padding: '7px 9px' }}
                  value={newGroupSubject}
                  onChange={e => setNewGroupSubject(e.target.value)}
                  placeholder="Subject (e.g. Organic Chemistry)"
                />
                <input
                  className="input"
                  style={{ fontSize: 12, padding: '7px 9px' }}
                  value={newGroupBoard}
                  onChange={e => setNewGroupBoard(e.target.value)}
                  placeholder="Board / Exam (e.g. JEE / IB / AP)"
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <select className="select" style={{ fontSize: 11.5 }} value={newGroupKind} onChange={e => setNewGroupKind(e.target.value as any)}>
                    <option value="study_circle">Friend Circle</option>
                    <option value="class_section">School Class</option>
                    <option value="institute_batch">Institute Batch</option>
                    <option value="open_room">Global Open Room</option>
                  </select>
                  <select className="select" style={{ fontSize: 11.5 }} value={newGroupVis} onChange={e => setNewGroupVis(e.target.value as any)}>
                    <option value="public">Public Open</option>
                    <option value="invite_only">Invite Code Only</option>
                    <option value="approval_required">Approval Required</option>
                  </select>
                </div>
                <select className="select" style={{ fontSize: 11.5 }} value={newGroupInstId} onChange={e => setNewGroupInstId(e.target.value)}>
                  <option value="">Independent Group (No Institute)</option>
                  {institutes.map(inst => (
                    <option key={inst.id} value={inst.id}>
                      Institute: {inst.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  data-testid="submit-create-group-btn"
                  className="btn btn-primary"
                  disabled={busy}
                  style={{ padding: '8px 12px', fontSize: 12 }}
                >
                  {busy ? 'Creating...' : 'Create Study Room'}
                </button>
              </form>
            )}

            {/* Study Rooms List */}
            <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 330, overflowY: 'auto' }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', padding: '2px 4px' }}>
                STUDY ROOMS ({filteredGroups.length})
              </div>
              <input className="input" type="search" aria-label="Find a room" placeholder="Room, subject or board"
                style={{ minWidth: 0, width: '100%', fontSize: 13 }} value={roomSearch} onChange={e => setRoomSearch(e.target.value)} />
              {!filteredGroups.length && roomSearch && <small>No matching rooms. Try another subject or board.</small>}
              {filteredGroups.map(g => {
                const isSelected = activeGroup?.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    data-testid={`study-group-item-${g.invite_code}`}
                    onClick={() => {
                      setActiveGroupId(g.id);
                      if (isMobileViewport) setMobilePane('workspace');
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '9px 10px',
                      borderRadius: 9,
                      cursor: 'pointer',
                      background: isSelected ? 'var(--ly-color-surface-active)' : 'transparent',
                      border: isSelected ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                      color: 'var(--ly-color-text-primary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span className="badge" style={{ fontSize: 9, fontFamily: 'var(--ly-font-family-mono)' }}>
                        {g.invite_code}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--ly-color-text-muted)' }}>
                        {g.visibility === 'public' ? 'OPEN' : g.visibility.toUpperCase()}
                      </span>
                    </div>
                    <strong style={{ fontSize: 12.5, lineHeight: 1.3 }}>{g.name}</strong>
                    <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
                      {g.subject} · {g.board}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Group Channels */}
            {activeGroup && (
              <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 4px' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                    ROOM CHANNELS
                  </span>
                  {(myRole === 'owner' || myRole === 'admin') && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '2px 7px', fontSize: 10.5 }}
                      onClick={() => setShowAddChannel(v => !v)}
                    >
                      + Channel
                    </button>
                  )}
                </div>

                {showAddChannel && (
                  <form onSubmit={handleCreateChannel} style={{ display: 'flex', gap: 5, marginBottom: 4 }}>
                    <input
                      className="input"
                      style={{ flex: 1, fontSize: 11.5, padding: '5px 8px' }}
                      value={newChannelName}
                      onChange={e => setNewChannelName(e.target.value)}
                      placeholder="e.g. organic-doubts"
                    />
                    <button type="submit" className="btn btn-primary" style={{ padding: '5px 9px', fontSize: 11 }}>
                      Add
                    </button>
                  </form>
                )}

                {channels.map(ch => {
                  const active = activeChannel?.id === ch.id && centerMode === 'chat';
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      data-testid={`channel-btn-${ch.slug}`}
                      onClick={() => {
                        setActiveChannelId(ch.id);
                        setCenterMode('chat');
                        if (isMobileViewport) setMobilePane('workspace');
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: 'none',
                        cursor: 'pointer',
                        background: active ? 'var(--ly-color-surface-active)' : 'transparent',
                        color: 'var(--ly-color-text-primary)',
                        fontWeight: active ? 700 : 500,
                        fontSize: 12.5,
                        fontFamily: 'var(--ly-font-family-mono)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span># {ch.name}</span>
                      {ch.kind === 'announcements' && (
                        <span style={{ fontSize: 9.5, color: 'var(--ly-color-text-muted)' }}>STAFF</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
        )}

        {/* PANE 2 (CENTER): REALTIME MULTI-CHANNEL CHAT | 60S VIDEO DOUBTS | WEBRTC LIVE ROOM */}
        {(!isMobileViewport || mobilePane === 'workspace') && activeGroup && (
          <main style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            {/* Workspace Mode Switcher */}
            <div
              className="card"
              style={{
                padding: '10px 14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="mode-tab-chat"
                  className={centerMode === 'chat' ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '7px 13px', fontSize: 12 }}
                  onClick={() => setCenterMode('chat')}
                >
                  Realtime Chat {activeChannel ? `(#${activeChannel.name})` : ''}
                </button>
                <button
                  type="button"
                  data-testid="mode-tab-doubts"
                  className={centerMode === 'doubts' ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '7px 13px', fontSize: 12 }}
                  onClick={() => setCenterMode('doubts')}
                >
                  60s Video Doubts Clinic
                </button>
                <button
                  type="button"
                  data-testid="mode-tab-live"
                  className={centerMode === 'live' ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '7px 13px', fontSize: 12 }}
                  onClick={() => setCenterMode('live')}
                >
                  Live WebRTC Room
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '6px 10px', fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)' }}
                  onClick={() => {
                    navigator.clipboard?.writeText(activeGroup.invite_code);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                >
                  {copiedCode ? 'Copied!' : `Code: ${activeGroup.invite_code}`}
                </button>
              </div>
            </div>

            {centerMode === 'chat' && channelId && channelId === loadedChannel && (
              <FocusSession key={channelId} channelId={channelId} message={focus}
                reactions={reactions} me={me?.id} busy={busy}
                start={body => postMessage(body, true)} react={handleToggleReaction} />
            )}

            {/* MODE A: REALTIME MULTI-CHANNEL CHAT */}
            {centerMode === 'chat' && (
              <section className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 540 }}>
                {/* Search & Pinned Filter Bar */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--ly-color-border-subtle)',
                  }}
                >
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 180, fontSize: 12, padding: '6px 10px' }}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={`Search messages in #${activeChannel?.name || 'general'}...`}
                  />
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {Number(activeGroup.settings?.slow_mode_seconds || 0) > 0 && (
                      <span className="badge" style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)' }}>
                        SLOW MODE {activeGroup.settings.slow_mode_seconds}S
                      </span>
                    )}
                    <button
                      type="button"
                      className={showPinnedOnly ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => setShowPinnedOnly(v => !v)}
                    >
                      Pinned ({pinnedMessages.length})
                    </button>
                  </div>
                </div>

                {/* Message Stream */}
                <div
                  data-testid="realtime-message-stream"
                  style={{
                    flex: 1,
                    maxHeight: 420,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    paddingRight: 4,
                  }}
                >
                  {visibleMessages.length === 0 && (
                    <div style={{ padding: 28, textAlign: 'center', color: 'var(--ly-color-text-muted)', fontSize: 13 }}>
                      No messages match this view yet. Start the academic discussion below!
                    </div>
                  )}

                  {visibleMessages.map(m => {
                    const parentMsg = m.parent_id ? messages.find(x => x.id === m.parent_id) : null;
                    const msgReactions = reactions.filter(r => r.message_id === m.id);
                    const isMine = Boolean(me && m.sender_id === me.id);

                    return (
                      <div
                        key={m.id}
                        data-testid={`chat-msg-${m.id}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: isMine ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                          border: m.is_pinned
                            ? '1.5px solid var(--ly-color-text-primary)'
                            : '1px solid var(--ly-color-border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        {parentMsg && (
                          <div
                            style={{
                              fontSize: 11,
                              padding: '4px 8px',
                              borderRadius: 6,
                              borderLeft: '2px solid var(--ly-color-text-primary)',
                              color: 'var(--ly-color-text-muted)',
                            }}
                          >
                            Replying to <strong>{parentMsg.sender_name}:</strong>{' '}
                            {parentMsg.body.slice(0, 72)}
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <strong style={{ fontSize: 12.5 }}>{m.sender_name}</strong>
                            <span className="badge" style={{ fontSize: 9, textTransform: 'uppercase' }}>
                              {m.sender_role}
                            </span>
                            {m.is_pinned && (
                              <span className="badge" style={{ fontSize: 9 }}>
                                PINNED
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <div style={{ fontSize: 13.5, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{m.body}</div>

                        {/* Monochrome Academic Reactions + Thread/Pin/Moderation Controls */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, paddingTop: 2 }}>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {REACTION_CODES.map(code => {
                              const count = msgReactions.filter(r => r.reaction_code === code).length;
                              const mine = Boolean(
                                me && msgReactions.some(r => r.reaction_code === code && r.scholar_id === me.id)
                              );
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => handleToggleReaction(m.id, code)}
                                  style={{
                                    padding: '2px 7px',
                                    borderRadius: 6,
                                    fontSize: 10,
                                    fontFamily: 'var(--ly-font-family-mono)',
                                    cursor: 'pointer',
                                    border: mine
                                      ? '1px solid var(--ly-color-text-primary)'
                                      : '1px solid var(--ly-color-border-subtle)',
                                    background: mine ? 'var(--ly-color-surface-active)' : 'transparent',
                                    color: 'var(--ly-color-text-secondary)',
                                  }}
                                >
                                  {code}
                                  {count > 0 ? ` ${count}` : ''}
                                </button>
                              );
                            })}
                          </div>

                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ padding: '2px 7px', fontSize: 10.5 }}
                              onClick={() => setReplyTo(m)}
                            >
                              Reply
                            </button>
                            {canModerateMessages && (
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ padding: '2px 7px', fontSize: 10.5 }}
                                onClick={async () => {
                                  await toggleMessagePin(m.id, m.is_pinned);
                                  if (selectedRef.current === channelId) notifyChanged();
                                }}
                              >
                                {m.is_pinned ? 'Unpin' : 'Pin'}
                              </button>
                            )}
                            {(isMine || canModerateMessages) && (
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ padding: '2px 7px', fontSize: 10.5 }}
                                onClick={async () => {
                                  await deleteRoomMessage(m.id);
                                  if (selectedRef.current === channelId) notifyChanged();
                                }}
                              >
                                Delete
                              </button>
                            )}
                            {!isMine && (
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ padding: '2px 7px', fontSize: 10.5 }}
                                onClick={() =>
                                  submitReport({
                                    groupId: activeGroup.id,
                                    targetType: 'message',
                                    targetId: m.id,
                                    reason: `Reported message by ${m.sender_name}`,
                                  }).then(() => setBannerMsg('Message reported to room moderators.'))
                                }
                              >
                                Report
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                {/* Live Typing Indicator */}
                {typingName && (
                  <div style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {typingName} is typing...
                  </div>
                )}

                {/* Thread Reply Banner */}
                {replyTo && (
                  <div
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      background: 'var(--ly-color-surface-inset)',
                      border: '1px solid var(--ly-color-border-strong)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                    }}
                  >
                    <span>
                      Replying in thread to <strong>{replyTo.sender_name}</strong>: &quot;{replyTo.body.slice(0, 56)}&quot;
                    </span>
                    <button type="button" className="btn btn-ghost" style={{ padding: '2px 7px', fontSize: 10.5 }} onClick={() => setReplyTo(null)}>
                      Cancel
                    </button>
                  </div>
                )}

                {/* Chat Composer */}
                <form
                  onSubmit={handleSendMessage}
                  style={{
                    display: 'flex',
                    gap: 8,
                    paddingTop: 8,
                    borderTop: '1px solid var(--ly-color-border-subtle)',
                  }}
                >
                  <input
                    className="input"
                    data-testid="study-room-chat-input"
                    style={{ flex: 1, fontSize: 13 }}
                    value={draft}
                    onChange={e => {
                      setDraft(e.target.value);
                      rtRef.current?.broadcastTyping();
                    }}
                    placeholder={`Message #${activeChannel?.name || 'general'} (formulas, notes, exam prep)...`}
                  />
                  <button
                    type="submit"
                    data-testid="study-room-chat-send"
                    className="btn btn-primary"
                    disabled={busy}
                    style={{ padding: '9px 18px', fontSize: 12.5 }}
                  >
                    {busy ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </section>
            )}

            {/* MODE B: 60-SECOND VIDEO DOUBTS & MULTI-MODAL SOLVER */}
            {centerMode === 'doubts' && (
              <VideoDoubtStudio
                group={activeGroup}
                me={me}
                myRole={myRole}
                refreshSignal={doubtRefreshSignal}
                onDoubtMutated={() => rtRef.current?.broadcastDoubtUpdate()}
                onRequireGuestOrAuth={ensureAuthenticatedOrGuest}
              />
            )}

            {/* MODE C: MULTI-USER WEBRTC LIVE ROOM */}
            {centerMode === 'live' && (
              <WebRTCLiveRoom
                roomCode={activeGroup.invite_code}
                roomTitle={`${activeGroup.name} · Live Study Room`}
                groupId={activeGroup.id}
                me={me}
                myRole={myRole}
                canStartOrJoin={canStartLive}
              />
            )}
          </main>
        )}

        {/* PANE 3 (RIGHT): ONLINE PRESENCE, PINNED NOTES & GRANULAR GROUP SETTINGS / MODERATION */}
        {(!isMobileViewport || mobilePane === 'governance') && activeGroup && (
          <aside className="card" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                data-testid="right-tab-presence"
                className={rightTab === 'presence' ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '6px 8px', fontSize: 11.5 }}
                onClick={() => setRightTab('presence')}
              >
                Online &amp; Info
              </button>
              <button
                type="button"
                data-testid="right-tab-settings"
                className={rightTab === 'settings' ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '6px 8px', fontSize: 11.5 }}
                onClick={() => setRightTab('settings')}
              >
                Group Settings
              </button>
            </div>

            {rightTab === 'presence' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Room Identity Summary */}
                <div
                  style={{
                    padding: 11,
                    borderRadius: 9,
                    background: 'var(--ly-color-surface-inset)',
                    border: '1px solid var(--ly-color-border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                    ROOM BRIEF &amp; INVITE CODE
                  </div>
                  <div style={{ fontSize: 12.5, lineHeight: 1.45, color: 'var(--ly-color-text-secondary)' }}>
                    {activeGroup.description}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, fontWeight: 700 }}>
                      {activeGroup.invite_code}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
                      Join: {activeGroup.settings?.join_mode || 'open'}
                    </span>
                  </div>
                </div>

                {/* Live Online Presence */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                    LIVE IN THIS ROOM NOW ({onlinePeers.length})
                  </div>
                  {onlinePeers.map((p, idx) => (
                    <div
                      key={`${p.scholarId}-${idx}`}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'var(--ly-color-surface-inset)',
                        border: '1px solid var(--ly-color-border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{p.displayName}</span>
                      <span className="badge" style={{ fontSize: 9, textTransform: 'uppercase' }}>
                        {p.role}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Pinned Study Notes */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                    PINNED STUDY NOTES ({pinnedMessages.length})
                  </div>
                  {pinnedMessages.length === 0 ? (
                    <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
                      Teachers and Moderators can pin key formulas, syllabus alerts, and exam dates here.
                    </div>
                  ) : (
                    pinnedMessages.slice(0, 3).map(pm => (
                      <div
                        key={pm.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: 'var(--ly-color-surface-inset)',
                          border: '1px solid var(--ly-color-border-strong)',
                          fontSize: 12,
                          lineHeight: 1.45,
                        }}
                      >
                        <div style={{ fontSize: 10.5, fontWeight: 700, marginBottom: 2 }}>{pm.sender_name}</div>
                        {pm.body.slice(0, 140)}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <GroupSettingsAndModeration
                group={activeGroup}
                me={me}
                myRole={myRole}
                members={members}
                institutes={institutes}
                onGroupUpdated={updated => {
                  setGroups(prev => prev.map(g => (g.id === updated.id ? updated : g)));
                  rtRef.current?.broadcastGroupUpdate();
                }}
                onRefreshMembers={() => {
                  listGroupMembers(activeGroup.id).then(setMembers);
                  rtRef.current?.broadcastGroupUpdate();
                }}
                onInstituteCreated={inst => {
                  setInstitutes(prev => [inst, ...prev]);
                }}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
