'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  connectStudyRoomRealtime,
  ensureQuickGuestScholar,
  fetchCurrentScholar,
  getCachedScholar,
  getSupabaseClient,
  joinGroupByCodeOrId,
  listChannelMessages,
  listChannels,
  listStudyGroups,
  type GroupChannelRecord,
  type RoomMessageRecord,
  type StudyGroupRecord,
} from '../../lib/supabaseStudyRooms';
import {
  ACADEMIC_STICKERS,
  clearDirectConversation,
  compressAndUploadChatMedia,
  connectPersonalInboxRealtime,
  createHundredPlusSocialGroup,
  fetchMyFollowGraph,
  listDirectMessagesWithPeer,
  listDiscoverScholars,
  performFollowAction,
  sendMutualDirectMessage,
  toggleStarDirectMessage,
  updateBigGroupAdminSecurity,
  updateInstagramScholarProfile,
  type BigGroupAdminSecurity,
  type DirectMessageRecord,
  type ExtendedScholarProfile,
  type FollowGraphSnapshot,
  type IncomingCallSignal,
  type WhatsAppChatPrefs,
} from '../../lib/supabaseMultiplayer';
import { AcademicStickerCard, RankCrestSvg } from './RankCrestSvg';
import WebRTCLiveRoom from '../study-rooms/WebRTCLiveRoom';
import { downloadTextFile } from '../../lib/workspaceBackup';

const DEFAULT_PREFS: WhatsAppChatPrefs = {
  read_receipts: true,
  show_online: true,
  disappearing_hours: 0,
  dock_mode: 'compact',
  auto_download_media: true,
  mute_calls: false,
  wallpaper_dim: 0,
};

const DEFAULT_ADMIN_SEC: BigGroupAdminSecurity = {
  only_admins_send: false,
  only_admins_edit_info: true,
  approve_new_members: false,
  block_external_links: false,
  disappearing_hours: 0,
  allow_stickers: true,
  allow_media: true,
  allow_calls: true,
};

const FOCUSED_NO_FLOATING_PILL_PREFIXES = [
  '/tutor',
  '/learn',
  '/doubt-world',
  '/practice',
  '/progress',
  '/classroom',
  '/study-rooms',
  '/teacher',
  '/school-admin',
  '/onboarding',
];

export default function GlobalRightMessengerDock() {
  const pathname = usePathname() || '/';
  const [isMobileOrTablet, setIsMobileOrTablet] = useState<boolean>(true);
  const [me, setMe] = useState<ExtendedScholarProfile | null>(null);
  const [dockMode, setDockMode] = useState<'compact' | 'half' | 'full'>('compact');

  useEffect(() => {
    function syncViewport() {
      if (typeof window !== 'undefined') {
        setIsMobileOrTablet(window.innerWidth <= 900);
      }
    }
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);
  const [navTab, setNavTab] = useState<'dms' | 'groups' | 'requests' | 'whatsapp'>('dms');

  // Social Graph & Peers
  const [scholars, setScholars] = useState<ExtendedScholarProfile[]>([]);
  const [followGraph, setFollowGraph] = useState<FollowGraphSnapshot>({
    outgoingAccepted: new Set(),
    outgoingPending: new Set(),
    incomingAccepted: new Set(),
    incomingPending: [],
    mutualIds: new Set(),
  });
  const [activePeer, setActivePeer] = useState<ExtendedScholarProfile | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessageRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // 100+ Member Big Groups
  const [groups, setGroups] = useState<Array<StudyGroupRecord & { max_members?: number; admin_security?: BigGroupAdminSecurity }>>([]);
  const [activeGroup, setActiveGroup] = useState<(StudyGroupRecord & { max_members?: number; admin_security?: BigGroupAdminSecurity }) | null>(null);
  const [activeGroupChannel, setActiveGroupChannel] = useState<GroupChannelRecord | null>(null);
  const [groupMessages, setGroupMessages] = useState<Array<RoomMessageRecord & { msg_kind?: string; sticker_id?: string; media_url?: string }>>([]);
  const [showGroupCreator, setShowGroupCreator] = useState(false);
  const [showGroupSecurity, setShowGroupSecurity] = useState(false);
  const [newGrpName, setNewGrpName] = useState('');
  const [newGrpSubj, setNewGrpSubj] = useState('JEE / NEET / Global STEM');
  const [newGrpCap, setNewGrpCap] = useState(250);
  const [newGrpAdminsOnly, setNewGrpAdminsOnly] = useState(false);
  const [newGrpApproval, setNewGrpApproval] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  // Composer, Stickers, Media & Active Call
  const [draft, setDraft] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const [prefs, setPrefs] = useState<WhatsAppChatPrefs>(DEFAULT_PREFS);
  const [activeCall, setActiveCall] = useState<{
    roomCode: string;
    title: string;
    mode: 'audio' | 'video';
  } | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallSignal | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  const inboxRef = useRef<ReturnType<typeof connectPersonalInboxRealtime> | null>(null);
  const grpRtRef = useRef<ReturnType<typeof connectStudyRoomRealtime> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  async function refreshSocialState() {
    const current = (await fetchCurrentScholar()) as ExtendedScholarProfile | null;
    setMe(current);
    if (current?.chat_prefs) {
      setPrefs(prev => ({ ...prev, ...current.chat_prefs, dock_mode: prev.dock_mode }));
    }
    const [allScholars, allGroups] = await Promise.all([
      listDiscoverScholars('', 40),
      listStudyGroups(),
    ]);
    setScholars(allScholars);
    setGroups(allGroups as any);
    if (!activeGroup && allGroups.length > 0) {
      setActiveGroup(allGroups[0] as any);
    }
    if (current) {
      const fg = await fetchMyFollowGraph(current.id);
      setFollowGraph(fg);
    }
  }

  useEffect(() => {
    try {
      const cached = getCachedScholar() as ExtendedScholarProfile | null;
      if (cached) setMe(cached);
      const savedMode = localStorage.getItem('lyceum_right_dock_mode_v35') as any;
      if (savedMode === 'half' || savedMode === 'full' || savedMode === 'compact') {
        setDockMode(savedMode);
        if (savedMode !== 'compact') {
          refreshSocialState();
        }
      }
    } catch {}

    function onAuthChanged() {
      const cached = getCachedScholar() as ExtendedScholarProfile | null;
      if (cached) setMe(cached);
      refreshSocialState();
    }
    function onFollowChanged() {
      refreshSocialState();
    }
    async function onOpenMessenger(ev: any) {
      const detail = ev?.detail || {};
      setDockMode(prev => (prev === 'compact' ? 'half' : prev));
      await refreshSocialState();
      if (detail.peer) {
        setNavTab('dms');
        setActivePeer(detail.peer);
        if (detail.autoCall) {
          startPeerCall(detail.peer, detail.autoCall);
        }
      } else if (detail.tab) {
        setNavTab(detail.tab);
      }
    }

    window.addEventListener('lyceum-auth-changed', onAuthChanged);
    window.addEventListener('lyceum-follow-changed', onFollowChanged);
    window.addEventListener('lyceum-open-messenger', onOpenMessenger as EventListener);
    return () => {
      window.removeEventListener('lyceum-auth-changed', onAuthChanged);
      window.removeEventListener('lyceum-follow-changed', onFollowChanged);
      window.removeEventListener('lyceum-open-messenger', onOpenMessenger as EventListener);
    };
  }, []);

  function changeDockMode(next: 'compact' | 'half' | 'full') {
    setDockMode(next);
    if (next !== 'compact') {
      setUnreadCount(0);
      refreshSocialState();
    }
    try {
      localStorage.setItem('lyceum_right_dock_mode_v35', next);
    } catch {}
  }

  // Personal Realtime Inbox (Live DMs + Incoming Calls on ANY page of Lyceum!)
  useEffect(() => {
    if (!me) return;
    inboxRef.current?.disconnect();
    const conn = connectPersonalInboxRealtime(me.id, {
      onDirectMessage: incoming => {
        setDmMessages(prev => {
          if (
            activePeer &&
            (incoming.sender_id === activePeer.id || incoming.recipient_id === activePeer.id)
          ) {
            if (prev.some(x => x.id === incoming.id)) return prev;
            return [...prev, incoming];
          }
          return prev;
        });
        if (dockMode === 'compact') {
          setUnreadCount(c => c + 1);
        }
      },
      onIncomingCall: call => {
        if (!prefs.mute_calls) {
          setIncomingCall(call);
        }
      },
      onFollowUpdate: () => {
        refreshSocialState();
      },
    });
    inboxRef.current = conn;
    return () => {
      conn.disconnect();
    };
  }, [me?.id, activePeer?.id, dockMode, prefs.mute_calls]);

  useEffect(() => {
    if (!incomingCall?.expiresAt) return;
    const timer = setTimeout(() => setIncomingCall(null), Math.max(0, Date.parse(incomingCall.expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [incomingCall]);

  // Load DM history when activePeer changes
  useEffect(() => {
    if (!me || !activePeer) return;
    let active = true;
    setDmMessages([]);
    listDirectMessagesWithPeer(me.id, activePeer.id).then(msgs => {
      if (!active) return;
      setDmMessages(prev => [...msgs, ...prev.filter(m => !msgs.some(item => item.id === m.id))]);
      requestAnimationFrame(() => { if (active) scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' }); });
    }).catch(() => {});
    return () => { active = false; };
  }, [me?.id, activePeer?.id]);

  // Load Group Channel & Realtime ONLY when Messenger is expanded on the Groups tab
  useEffect(() => {
    if (!activeGroup || dockMode === 'compact' || navTab !== 'groups') return;
    let open = true;
    let channelId = '';
    let pending = false;
    let again = false;
    setGroupMessages([]);
    setActiveGroupChannel(null);
    async function refresh(id?: string) {
      if (!open || !channelId || (id && channelId !== id)) return;
      if (pending) { again = true; return; }
      pending = true;
      try {
        const { messages } = await listChannelMessages(channelId);
        if (open) setGroupMessages(messages);
      } catch {
        // Keep the last confirmed history until a successful refresh.
      } finally {
        pending = false;
        if (again) { again = false; void refresh(); }
      }
    }
    listChannels(activeGroup.id).then(chs => {
      if (!open || !chs.length) return;
      setActiveGroupChannel(chs[0]);
      channelId = chs[0].id;
      void refresh();
    }).catch(() => { if (open) setGroupMessages([]); });
    const gConn = connectStudyRoomRealtime(activeGroup.id, me, {
      onNewMessage: refresh, onRefreshChannel: refresh,
    });
    grpRtRef.current = gConn;
    return () => {
      open = false;
      gConn.disconnect();
    };
  }, [activeGroup?.id, me?.id, dockMode, navTab]);

  const mutualFriends = useMemo(
    () => scholars.filter(s => s.id !== me?.id && followGraph.mutualIds.has(s.id)),
    [scholars, followGraph, me?.id]
  );

  const nonMutualScholars = useMemo(
    () => scholars.filter(s => s.id !== me?.id && !followGraph.mutualIds.has(s.id)),
    [scholars, followGraph, me?.id]
  );

  const isActivePeerMutual = Boolean(activePeer && followGraph.mutualIds.has(activePeer.id));

  async function ensureSignedIn(): Promise<ExtendedScholarProfile> {
    if (me) return me;
    const g = (await ensureQuickGuestScholar()) as ExtendedScholarProfile;
    setMe(g);
    await refreshSocialState();
    return g;
  }

  async function handleSendText(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setToast('');
    try {
      const scholar = await ensureSignedIn();
      if (navTab === 'dms' && activePeer) {
        const sent = await sendMutualDirectMessage({
          recipientId: activePeer.id,
          msgKind: 'text',
          body: draft,
          disappearingHours: prefs.disappearing_hours,
        });
        setDmMessages(prev => [...prev, sent]);
        inboxRef.current?.pushDirectMessageToPeer(activePeer.id, sent);
        setDraft('');
      } else if (navTab === 'groups' && activeGroup && activeGroupChannel) {
        const sec = activeGroup.admin_security || DEFAULT_ADMIN_SEC;
        if (sec.block_external_links && /https?:\/\//i.test(draft)) {
          throw new Error('Group Admin Security: External links are blocked in this 100+ member group.');
        }
        const sb = getSupabaseClient();
        await sb.from('group_members').upsert(
          { group_id: activeGroup.id, scholar_id: scholar.id, role: 'student', status: 'active' },
          { onConflict: 'group_id,scholar_id' }
        );
        const { data: msg, error } = await sb
          .from('room_messages')
          .insert({
            group_id: activeGroup.id,
            channel_id: activeGroupChannel.id,
            sender_id: scholar.id,
            sender_name: scholar.display_name,
            sender_role: activeGroup.owner_id === scholar.id ? 'owner' : 'student',
            body: draft.trim(),
            msg_kind: 'text',
          })
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        setGroupMessages(prev => [...prev, msg as any]);
        grpRtRef.current?.broadcastMessage(msg as any);
        setDraft('');
      }
      setTimeout(() => scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    } catch (err: any) {
      setToast(err?.message || 'Unable to send message.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendSticker(stickerId: string) {
    setBusy(true);
    setToast('');
    try {
      const scholar = await ensureSignedIn();
      const def = ACADEMIC_STICKERS.find(s => s.id === stickerId);
      if (navTab === 'dms' && activePeer) {
        const sent = await sendMutualDirectMessage({
          recipientId: activePeer.id,
          msgKind: 'sticker',
          stickerId,
          body: `[Sticker: ${def?.title || stickerId}]`,
          disappearingHours: prefs.disappearing_hours,
        });
        setDmMessages(prev => [...prev, sent]);
        inboxRef.current?.pushDirectMessageToPeer(activePeer.id, sent);
      } else if (navTab === 'groups' && activeGroup && activeGroupChannel) {
        const sb = getSupabaseClient();
        await sb.from('group_members').upsert(
          { group_id: activeGroup.id, scholar_id: scholar.id, role: 'student', status: 'active' },
          { onConflict: 'group_id,scholar_id' }
        );
        const { data: msg, error } = await sb
          .from('room_messages')
          .insert({
            group_id: activeGroup.id,
            channel_id: activeGroupChannel.id,
            sender_id: scholar.id,
            sender_name: scholar.display_name,
            sender_role: 'student',
            body: `[Sticker: ${def?.title || stickerId}]`,
            msg_kind: 'sticker',
            sticker_id: stickerId,
          })
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        setGroupMessages(prev => [...prev, msg as any]);
        grpRtRef.current?.broadcastMessage(msg as any);
      }
      setShowStickers(false);
    } catch (err: any) {
      setToast(err?.message || 'Could not send sticker.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setToast('Compressing & uploading media attachment...');
    try {
      const scholar = await ensureSignedIn();
      if (navTab === 'dms' && (!activePeer || !(await fetchMyFollowGraph(scholar.id)).mutualIds.has(activePeer.id))) {
        throw new Error('Follow each other before sharing media.');
      }
      const { url, kind } = await compressAndUploadChatMedia(file);
      if (navTab === 'dms' && activePeer) {
        const sent = await sendMutualDirectMessage({
          recipientId: activePeer.id,
          msgKind: kind,
          mediaUrl: url,
          body: file.name,
          disappearingHours: prefs.disappearing_hours,
        });
        setDmMessages(prev => [...prev, sent]);
        inboxRef.current?.pushDirectMessageToPeer(activePeer.id, sent);
      } else if (navTab === 'groups' && activeGroup && activeGroupChannel) {
        const sb = getSupabaseClient();
        const { data: msg, error } = await sb
          .from('room_messages')
          .insert({
            group_id: activeGroup.id,
            channel_id: activeGroupChannel.id,
            sender_id: scholar.id,
            sender_name: scholar.display_name,
            sender_role: 'student',
            body: file.name,
            msg_kind: kind,
            media_url: url,
          })
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        setGroupMessages(prev => [...prev, msg as any]);
        grpRtRef.current?.broadcastMessage(msg as any);
      }
      setToast('');
    } catch (err: any) {
      setToast(err?.message || 'Media upload failed (keep video clips under 5.8 MB).');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function startPeerCall(peer: ExtendedScholarProfile, mode: 'audio' | 'video') {
    const callRoomId = 'CALL-' + crypto.randomUUID().replace(/-/g, '').slice(0, 24);
    try {
      if (!inboxRef.current) throw new Error('Connect your inbox before calling.');
      const invite = await sendMutualDirectMessage({
        recipientId: peer.id, msgKind: 'call_event', body: mode + ' ' + callRoomId,
      });
      inboxRef.current.pushDirectMessageToPeer(peer.id, invite);
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Call unavailable.');
      return;
    }
    setActiveCall({
      roomCode: callRoomId,
      title: `${mode === 'video' ? 'Video Call' : 'Voice Call'} with ${peer.display_name}`,
      mode,
    });
    if (dockMode === 'compact') changeDockMode('half');
  }

  function startGroupCall(grp: StudyGroupRecord, mode: 'audio' | 'video') {
    setActiveCall({
      roomCode: grp.invite_code,
      title: `${grp.name} · ${mode === 'video' ? 'Group Video Call' : 'Group Voice Call'}`,
      mode,
    });
  }

  async function handleSaveWhatsAppPrefs(next: WhatsAppChatPrefs) {
    setPrefs(next);
    if (me) {
      try {
        await updateInstagramScholarProfile({ chat_prefs: next });
        setToast('WhatsApp Messenger privacy & chat preferences saved.');
      } catch {}
    }
  }

  async function handleCreateBigGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newGrpName.trim()) return;
    setBusy(true);
    setToast('');
    try {
      await ensureSignedIn();
      const grp = await createHundredPlusSocialGroup({
        name: newGrpName,
        subject: newGrpSubj,
        board: 'Global Cohort',
        maxMembers: newGrpCap,
        onlyAdminsSend: newGrpAdminsOnly,
        approveNewMembers: newGrpApproval,
      });
      setGroups(prev => [grp as any, ...prev]);
      setActiveGroup(grp as any);
      setNewGrpName('');
      setShowGroupCreator(false);
      setToast(`Created ${newGrpCap}-member group "${grp.name}" (Code: ${grp.invite_code}).`);
    } catch (err: any) {
      setToast(err?.message || 'Could not create group.');
    } finally {
      setBusy(false);
    }
  }

  // Incoming Call Toast (Always rendered even when Dock is in Compact mode!)
  const incomingCallOverlay = incomingCall && (
    <div
      data-testid="incoming-call-toast"
      className="card"
      style={{
        position: 'fixed',
        top: 72,
        right: 18,
        zIndex: 90,
        width: 320,
        padding: 14,
        border: '2px solid var(--ly-color-text-primary)',
        background: 'var(--ly-color-bg-canvas)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.14em', fontFamily: 'var(--ly-font-family-mono)' }}>
        INCOMING {incomingCall.mode.toUpperCase()} CALL
      </div>
      <strong style={{ fontSize: 15 }}>{incomingCall.callerName} is calling you...</strong>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="btn btn-primary"
          style={{ flex: 1, padding: '8px 12px', fontSize: 12 }}
          onClick={async () => {
            if (!me || !(await fetchMyFollowGraph(me.id)).mutualIds.has(incomingCall.callerId)
                || !incomingCall.expiresAt || Date.parse(incomingCall.expiresAt) <= Date.now()) {
              setIncomingCall(null);
              setToast('This call invitation is no longer available.');
              return;
            }
            setActiveCall({
              roomCode: incomingCall.callRoomId,
              title: `${incomingCall.mode === 'video' ? 'Video' : 'Voice'} Call · ${incomingCall.callerName}`,
              mode: incomingCall.mode,
            });
            setIncomingCall(null);
            changeDockMode('half');
          }}
        >
          Accept Call
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ flex: 1, padding: '8px 12px', fontSize: 12 }}
          onClick={() => setIncomingCall(null)}
        >
          Decline
        </button>
      </div>
    </div>
  );

  // MODE 1: COMPACT RIGHT-SIDE PILL — hidden on mobile/tablet (<=900px) and focused learning routes to prevent overlap
  if (dockMode === 'compact') {
    const isFocusedRoute =
      pathname === '/' ||
      FOCUSED_NO_FLOATING_PILL_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
    if (isMobileOrTablet || isFocusedRoute) {
      return incomingCallOverlay;
    }
    return (
      <>
        {incomingCallOverlay}
        <div
          data-testid="global-right-messenger-pill"
          style={{
            position: 'fixed',
            right: 16,
            bottom: 18,
            zIndex: 75,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <button
            type="button"
            aria-label="Open Messages and Calls"
            data-testid="expand-right-messenger-btn"
            className="btn btn-primary"
            onClick={() => changeDockMode('half')}
            style={{
              padding: '10px 16px',
              borderRadius: 999,
              fontSize: 12.5,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            <span>Messages &amp; Calls</span>
            {(unreadCount > 0 || followGraph.incomingPending.length > 0) && (
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: 'var(--ly-color-bg-canvas)',
                  color: 'var(--ly-color-text-primary)',
                  fontSize: 10.5,
                  fontFamily: 'var(--ly-font-family-mono)',
                }}
              >
                {unreadCount + followGraph.incomingPending.length}
              </span>
            )}
          </button>
        </div>
      </>
    );
  }

  // MODE 2 (HALF SPLIT RIGHT RAIL — 410px) & MODE 3 (FULL SCREEN WHATSAPP/INSTAGRAM MESSENGER)
  const isFull = dockMode === 'full';

  return (
    <>
      {incomingCallOverlay}
      <aside
        data-testid="global-right-messenger-drawer"
        aria-label="Lyceum Right-Side Messenger & Calls"
        style={{
          position: 'fixed',
          top: isFull ? 0 : 58,
          right: 0,
          bottom: 0,
          width: isFull ? '100vw' : 'min(420px, 100vw)',
          zIndex: 80,
          background: 'var(--ly-color-bg-canvas)',
          borderLeft: isFull ? 'none' : '1.5px solid var(--ly-color-border-strong)',
          boxShadow: '-14px 0 40px rgba(0,0,0,0.45)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Messenger Header + Screen Size Customizer (Compact | Half | Full) */}
        <div
          style={{
            padding: '10px 13px',
            borderBottom: '1px solid var(--ly-color-border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            background: 'var(--ly-color-surface-default)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <strong style={{ fontSize: 13.5, letterSpacing: '-0.01em' }}>
              Lyceum Direct &amp; 100+ Groups
            </strong>
            {me && (
              <Link
                href="/profile"
                style={{
                  fontSize: 11,
                  fontFamily: 'var(--ly-font-family-mono)',
                  color: 'var(--ly-color-text-muted)',
                  textDecoration: 'none',
                }}
              >
                @{me.username}
              </Link>
            )}
          </div>

          {/* Screen Mode Customizer Buttons */}
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              data-testid="dock-size-half"
              className={!isFull ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              onClick={() => changeDockMode('half')}
            >
              Half
            </button>
            <button
              type="button"
              data-testid="dock-size-full"
              className={isFull ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              onClick={() => changeDockMode('full')}
            >
              Full
            </button>
            <button
              type="button"
              data-testid="dock-size-compact"
              className="btn btn-ghost"
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              onClick={() => changeDockMode('compact')}
            >
              Minimize
            </button>
          </div>
        </div>

        {/* 4 Navigation Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 4,
            padding: '7px 10px',
            borderBottom: '1px solid var(--ly-color-border-subtle)',
          }}
        >
          {(
            [
              ['dms', `Friends (${mutualFriends.length})`],
              ['groups', `100+ Grps (${groups.length})`],
              ['requests', `Follow (${followGraph.incomingPending.length})`],
              ['whatsapp', 'Settings'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              data-testid={`messenger-tab-${id}`}
              className={navTab === id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '6px 5px', fontSize: 11 }}
              onClick={() => setNavTab(id)}
            >
              {lbl}
            </button>
          ))}
        </div>

        {toast && (
          <div
            data-testid="messenger-toast"
            style={{
              padding: '7px 12px',
              fontSize: 11.5,
              background: 'var(--ly-color-surface-inset)',
              borderBottom: '1px solid var(--ly-color-border-strong)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>{toast}</span>
            <button type="button" className="btn btn-ghost" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => setToast('')}>
              X
            </button>
          </div>
        )}

        {/* ACTIVE AUDIO / VIDEO CALL OVERLAY STAGE */}
        {activeCall && (
          <div
            style={{
              padding: 10,
              borderBottom: '1.5px solid var(--ly-color-border-strong)',
              background: 'var(--ly-color-surface-inset)',
              maxHeight: isFull ? '55vh' : 330,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                {activeCall.mode.toUpperCase()} CALL STAGE
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '3px 9px', fontSize: 11 }}
                onClick={() => setActiveCall(null)}
              >
                End &amp; Close Call
              </button>
            </div>
            <WebRTCLiveRoom
              roomCode={activeCall.roomCode}
              roomTitle={activeCall.title}
              me={me}
              canStartOrJoin={true}
            />
          </div>
        )}

        {/* MAIN MESSENGER BODY (Split 2-Pane in Full mode, Clean Single/Drill-down in Half mode) */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: isFull && (navTab === 'dms' || navTab === 'groups') ? '300px minmax(0, 1fr)' : '1fr',
            overflow: 'hidden',
          }}
        >
          {/* TAB A: MUTUAL-FOLLOW DIRECT MESSAGES */}
          {navTab === 'dms' && (
            <>
              {(isFull || !activePeer) && (
                <div
                  style={{
                    borderRight: isFull ? '1px solid var(--ly-color-border-subtle)' : 'none',
                    overflowY: 'auto',
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {!me && (
                    <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)' }}>
                        Sign in to follow friends and unlock mutual-follow Direct Messages &amp; Calls.
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link href="/login" className="btn btn-primary" style={{ flex: 1, padding: '7px 10px', fontSize: 11.5, textDecoration: 'none' }}>
                          Google / OTP Login
                        </Link>
                        <button
                          type="button"
                          data-testid="dock-guest-signin-btn"
                          className="btn btn-ghost"
                          style={{ flex: 1, padding: '7px 10px', fontSize: 11.5 }}
                          onClick={ensureSignedIn}
                        >
                          Instant Guest
                        </button>
                      </div>
                    </div>
                  )}

                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                    MUTUAL FOLLOW FRIENDS · CHAT &amp; CALL UNLOCKED ({mutualFriends.length})
                  </div>

                  {mutualFriends.length === 0 && (
                    <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)', padding: '6px 4px', lineHeight: 1.5 }}>
                      No mutual followers yet. Follow a scholar below — once they follow you back, messaging &amp; calling unlock!
                    </div>
                  )}

                  {mutualFriends.map(friend => (
                    <div
                      key={friend.id}
                      style={{
                        padding: '9px 10px',
                        borderRadius: 10,
                        background: activePeer?.id === friend.id ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                        border: activePeer?.id === friend.id ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePeer(friend)}
                        style={{
                          flex: 1,
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          color: 'inherit',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        <strong style={{ fontSize: 12.5, display: 'block' }}>{friend.display_name}</strong>
                        <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                          @{friend.username} · {friend.rank_tier || 'BRONZE IV'}
                        </span>
                      </button>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="Audio Call"
                          style={{ padding: '4px 7px', fontSize: 10.5 }}
                          onClick={() => startPeerCall(friend, 'audio')}
                        >
                          Call
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="Video Call"
                          style={{ padding: '4px 7px', fontSize: 10.5 }}
                          onClick={() => startPeerCall(friend, 'video')}
                        >
                          Video
                        </button>
                      </div>
                    </div>
                  ))}

                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)', marginTop: 8 }}>
                    SCHOLARS TO FOLLOW (MUTUAL FOLLOW REQUIRED TO MESSAGE)
                  </div>

                  {nonMutualScholars.slice(0, 12).map(sc => {
                    const iFollow = followGraph.outgoingAccepted.has(sc.id);
                    const followsMe = followGraph.incomingAccepted.has(sc.id);
                    return (
                      <div
                        key={sc.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: '1px solid var(--ly-color-border-subtle)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <Link
                            href={`/profile/${encodeURIComponent(sc.username)}`}
                            style={{ fontSize: 12.5, fontWeight: 600, color: 'inherit', textDecoration: 'none', display: 'block' }}
                          >
                            {sc.display_name}
                          </Link>
                          <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                            @{sc.username} {followsMe ? '· FOLLOWS YOU' : iFollow ? '· WAITING FOLLOW-BACK' : ''}
                          </span>
                        </div>
                        {!iFollow ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '4px 9px', fontSize: 10.5 }}
                            onClick={async () => {
                              await ensureSignedIn();
                              await performFollowAction(sc.id, 'follow');
                              inboxRef.current?.notifyFollowPeer(sc.id);
                              await refreshSocialState();
                            }}
                          >
                            {followsMe ? 'Follow Back' : 'Follow'}
                          </button>
                        ) : (
                          <span className="badge" style={{ fontSize: 9 }}>
                            LOCKED
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Active 1:1 Mutual Friend Conversation Thread */}
              {activePeer && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
                  <div
                    style={{
                      padding: '8px 12px',
                      borderBottom: '1px solid var(--ly-color-border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {!isFull && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '3px 7px', fontSize: 11 }}
                          onClick={() => setActivePeer(null)}
                        >
                          Back
                        </button>
                      )}
                      <div>
                        <strong style={{ fontSize: 13 }}>{activePeer.display_name}</strong>
                        <div style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                          @{activePeer.username} · {prefs.show_online ? 'ONLINE' : 'MUTUAL FRIEND'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => startPeerCall(activePeer, 'audio')}
                      >
                        Call
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => startPeerCall(activePeer, 'video')}
                      >
                        Video Call
                      </button>
                    </div>
                  </div>

                  {!isActivePeerMutual ? (
                    <div style={{ padding: 20, textAlign: 'center', fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                      <strong>Mutual Follow Required:</strong> Both you and @{activePeer.username} must follow each other before messaging or calling.
                    </div>
                  ) : (
                    <>
                      <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {dmMessages.length === 0 && (
                          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ly-color-text-muted)', padding: 20 }}>
                            Mutual follow verified. Send a message, academic sticker, photo, video, or start a call!
                          </div>
                        )}
                        {dmMessages.map(m => {
                          const mine = m.sender_id === me?.id;
                          return (
                            <div
                              key={m.id}
                              style={{
                                alignSelf: mine ? 'flex-end' : 'flex-start',
                                maxWidth: '84%',
                                padding: '8px 11px',
                                borderRadius: 11,
                                background: mine ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                                border: '1px solid var(--ly-color-border-subtle)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 5,
                              }}
                            >
                              {m.msg_kind === 'sticker' && m.sticker_id ? (
                                <AcademicStickerCard stickerId={m.sticker_id} />
                              ) : m.msg_kind === 'photo' && m.media_url ? (
                                <img
                                  src={m.media_url}
                                  alt={m.body || 'Shared photo'}
                                  style={{ maxWidth: '100%', maxHeight: 210, borderRadius: 8 }}
                                />
                              ) : m.msg_kind === 'video' && m.media_url ? (
                                <video
                                  src={m.media_url}
                                  controls
                                  playsInline
                                  style={{ maxWidth: '100%', maxHeight: 210, borderRadius: 8 }}
                                />
                              ) : (
                                <div style={{ fontSize: 12.5, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>{m.body}</div>
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 9.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                                <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await toggleStarDirectMessage(m.id, Boolean(m.is_starred));
                                      setDmMessages(prev =>
                                        prev.map(x => (x.id === m.id ? { ...x, is_starred: !x.is_starred } : x))
                                      );
                                    }}
                                    style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: 10 }}
                                  >
                                    {m.is_starred ? '[STARRED]' : 'Star'}
                                  </button>
                                  {mine && prefs.read_receipts && <span>READ</span>}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        <div ref={scrollEndRef} />
                      </div>

                      {/* Sticker Picker Tray */}
                      {showStickers && (
                        <div
                          style={{
                            padding: 8,
                            borderTop: '1px solid var(--ly-color-border-subtle)',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 1fr)',
                            gap: 6,
                            maxHeight: 170,
                            overflowY: 'auto',
                            background: 'var(--ly-color-surface-inset)',
                          }}
                        >
                          {ACADEMIC_STICKERS.map(st => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => handleSendSticker(st.id)}
                              style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer' }}
                            >
                              <AcademicStickerCard stickerId={st.id} compact />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Rich Chat Input Dock */}
                      <form
                        onSubmit={handleSendText}
                        style={{
                          padding: 8,
                          borderTop: '1px solid var(--ly-color-border-subtle)',
                          display: 'flex',
                          gap: 5,
                          alignItems: 'center',
                        }}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*,video/*"
                          style={{ display: 'none' }}
                          onChange={handleMediaUpload}
                        />
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '6px 8px', fontSize: 11 }}
                          onClick={() => setShowStickers(v => !v)}
                        >
                          Stickers
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '6px 8px', fontSize: 11 }}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Media
                        </button>
                        <input
                          className="input"
                          data-testid="dock-dm-input"
                          style={{ flex: 1, fontSize: 12.5, padding: '7px 9px' }}
                          value={draft}
                          onChange={e => setDraft(e.target.value)}
                          placeholder="Message friend..."
                        />
                        <button type="submit" data-testid="dock-dm-send" className="btn btn-primary" disabled={busy} style={{ padding: '7px 11px', fontSize: 11.5 }}>
                          Send
                        </button>
                      </form>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB B: 100+ MEMBER GROUPS + ADMIN SECURITY */}
          {navTab === 'groups' && (
            <>
              {isFull && (
                <div style={{ borderRight: '1px solid var(--ly-color-border-subtle)', overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {groups.map(g => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setActiveGroup(g)}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 9,
                        cursor: 'pointer',
                        background: activeGroup?.id === g.id ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                        border: activeGroup?.id === g.id ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                        color: 'inherit',
                      }}
                    >
                      <strong style={{ fontSize: 12.5, display: 'block' }}>{g.name}</strong>
                      <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                        {g.invite_code} · Max {g.max_members || 500} members
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
                {/* Group Picker + 100+ Creator + Admin Security Header */}
                <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    {!isFull && (
                      <select
                        className="select"
                        style={{ flex: 1, fontSize: 11.5, padding: '5px 8px' }}
                        value={activeGroup?.id || ''}
                        onChange={e => {
                          const found = groups.find(g => g.id === e.target.value);
                          if (found) setActiveGroup(found);
                        }}
                      >
                        {groups.map(g => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({g.max_members || 500} cap)
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      data-testid="open-100-group-creator"
                      className="btn btn-primary"
                      style={{ padding: '5px 9px', fontSize: 10.5 }}
                      onClick={() => setShowGroupCreator(v => !v)}
                    >
                      + 100+ Group
                    </button>
                    {activeGroup && (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '5px 8px', fontSize: 10.5 }}
                          onClick={() => startGroupCall(activeGroup, 'video')}
                        >
                          Call
                        </button>
                        <button
                          type="button"
                          data-testid="toggle-group-admin-security"
                          className="btn btn-ghost"
                          style={{ padding: '5px 8px', fontSize: 10.5 }}
                          onClick={() => setShowGroupSecurity(v => !v)}
                        >
                          Security
                        </button>
                      </>
                    )}
                  </div>

                  {/* Join by Invite Code */}
                  <form
                    onSubmit={async e => {
                      e.preventDefault();
                      if (!joinCode.trim()) return;
                      try {
                        await ensureSignedIn();
                        const { group } = await joinGroupByCodeOrId(joinCode);
                        setGroups(prev => (prev.some(x => x.id === group.id) ? prev : [group as any, ...prev]));
                        setActiveGroup(group as any);
                        setJoinCode('');
                        setToast(`Joined ${group.name}!`);
                      } catch (err: any) {
                        setToast(err?.message || 'Code not found.');
                      }
                    }}
                    style={{ display: 'flex', gap: 5 }}
                  >
                    <input
                      className="input"
                      style={{ flex: 1, fontSize: 11, padding: '4px 8px', fontFamily: 'var(--ly-font-family-mono)' }}
                      value={joinCode}
                      onChange={e => setJoinCode(e.target.value)}
                      placeholder="Join 100+ Group via Code (e.g. LYC-PHYS01)"
                    />
                    <button type="submit" className="btn btn-ghost" style={{ padding: '4px 9px', fontSize: 10.5 }}>
                      Join
                    </button>
                  </form>

                  {/* 100+ Member Group Creator */}
                  {showGroupCreator && (
                    <form onSubmit={handleCreateBigGroup} style={{ padding: 9, borderRadius: 9, background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em' }}>
                        CREATE 100+ TO 500+ MEMBER MEGA GROUP
                      </div>
                      <input
                        className="input"
                        data-testid="big-group-name-input"
                        style={{ fontSize: 11.5, padding: '6px 8px' }}
                        value={newGrpName}
                        onChange={e => setNewGrpName(e.target.value)}
                        placeholder="Mega Group Name (e.g. JEE 2027 Top 250 Batch)"
                        required
                      />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        <input
                          className="input"
                          style={{ fontSize: 11.5, padding: '6px 8px' }}
                          value={newGrpSubj}
                          onChange={e => setNewGrpSubj(e.target.value)}
                          placeholder="Subject"
                        />
                        <select
                          className="select"
                          style={{ fontSize: 11.5 }}
                          value={newGrpCap}
                          onChange={e => setNewGrpCap(Number(e.target.value))}
                        >
                          <option value={150}>150 Members Cap</option>
                          <option value={250}>250 Members Cap</option>
                          <option value={500}>500 Members Cap</option>
                          <option value={1024}>1,024 Members Cap</option>
                        </select>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                        <input type="checkbox" checked={newGrpAdminsOnly} onChange={e => setNewGrpAdminsOnly(e.target.checked)} />
                        <span>Only Admins Can Send Messages (Broadcast Mode)</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                        <input type="checkbox" checked={newGrpApproval} onChange={e => setNewGrpApproval(e.target.checked)} />
                        <span>Admin Approval Required for New Joiners</span>
                      </label>
                      <button type="submit" data-testid="create-big-group-submit" className="btn btn-primary" style={{ padding: '6px 10px', fontSize: 11.5 }}>
                        Launch {newGrpCap}-Member Group
                      </button>
                    </form>
                  )}

                  {/* Big Group Admin Security Drawer */}
                  {showGroupSecurity && activeGroup && (
                    <div style={{ padding: 9, borderRadius: 9, background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
                      <strong>WHATSAPP ADMIN SECURITY · {activeGroup.invite_code} (MAX {activeGroup.max_members || 500})</strong>
                      {(
                        [
                          ['only_admins_send', 'Only Admins Can Send Messages'],
                          ['only_admins_edit_info', 'Only Admins Can Edit Group Settings'],
                          ['approve_new_members', 'Require Admin Approval to Join'],
                          ['block_external_links', 'Anti-Spam: Block External URLs'],
                          ['allow_calls', 'Allow Group Audio & Video Calls'],
                        ] as const
                      ).map(([k, label]) => {
                        const sec = { ...DEFAULT_ADMIN_SEC, ...(activeGroup.admin_security || {}) };
                        return (
                          <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(sec[k])}
                              onChange={async e => {
                                const nextSec = { ...sec, [k]: e.target.checked };
                                try {
                                  await updateBigGroupAdminSecurity(activeGroup.id, nextSec);
                                  setActiveGroup({ ...activeGroup, admin_security: nextSec });
                                  setToast('Group Admin Security policy updated.');
                                } catch (err: any) {
                                  setToast(err?.message || 'Admin role required.');
                                }
                              }}
                            />
                            <span>{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Group Chat Stream */}
                <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {groupMessages.map(gm => (
                    <div
                      key={gm.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 9,
                        background: gm.sender_id === me?.id ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                        border: '1px solid var(--ly-color-border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, marginBottom: 3 }}>
                        <strong>{gm.sender_name}</strong>
                        <span style={{ fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                          {gm.sender_role.toUpperCase()}
                        </span>
                      </div>
                      {gm.msg_kind === 'sticker' && gm.sticker_id ? (
                        <AcademicStickerCard stickerId={gm.sticker_id} compact />
                      ) : gm.msg_kind === 'photo' && gm.media_url ? (
                        <img src={gm.media_url} alt={gm.body} style={{ maxWidth: '100%', maxHeight: 190, borderRadius: 8 }} />
                      ) : gm.msg_kind === 'video' && gm.media_url ? (
                        <video src={gm.media_url} controls playsInline style={{ maxWidth: '100%', maxHeight: 190, borderRadius: 8 }} />
                      ) : (
                        <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>{gm.body}</div>
                      )}
                    </div>
                  ))}
                  <div ref={scrollEndRef} />
                </div>

                {showStickers && (
                  <div style={{ padding: 8, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, maxHeight: 155, overflowY: 'auto' }}>
                    {ACADEMIC_STICKERS.map(st => (
                      <button key={st.id} type="button" onClick={() => handleSendSticker(st.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <AcademicStickerCard stickerId={st.id} compact />
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSendText} style={{ padding: 8, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'flex', gap: 5 }}>
                  <input ref={fileInputRef} type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={handleMediaUpload} />
                  <button type="button" className="btn btn-ghost" style={{ padding: '6px 8px', fontSize: 11 }} onClick={() => setShowStickers(v => !v)}>
                    Stickers
                  </button>
                  <button type="button" className="btn btn-ghost" style={{ padding: '6px 8px', fontSize: 11 }} onClick={() => fileInputRef.current?.click()}>
                    Media
                  </button>
                  <input
                    className="input"
                    style={{ flex: 1, fontSize: 12.5, padding: '7px 9px' }}
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    placeholder={`Message ${activeGroup?.name || 'group'}...`}
                  />
                  <button type="submit" className="btn btn-primary" disabled={busy} style={{ padding: '7px 11px', fontSize: 11.5 }}>
                    Send
                  </button>
                </form>
              </div>
            </>
          )}

          {/* TAB C: INSTAGRAM FOLLOW REQUESTS & QUICK MUTUAL FOLLOW */}
          {navTab === 'requests' && (
            <div style={{ overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                INCOMING FOLLOW REQUESTS ({followGraph.incomingPending.length})
              </div>
              {followGraph.incomingPending.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
                  Zero pending follow requests. Browse scholars below to connect!
                </div>
              ) : (
                followGraph.incomingPending.map(req => {
                  const s = scholars.find(x => x.id === req.follower_id);
                  return (
                    <div key={req.follower_id} className="card" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{s?.display_name || 'Scholar'}</span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '4px 9px', fontSize: 11 }}
                          onClick={async () => {
                            await performFollowAction(req.follower_id, 'accept');
                            await refreshSocialState();
                          }}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '4px 9px', fontSize: 11 }}
                          onClick={async () => {
                            await performFollowAction(req.follower_id, 'decline');
                            await refreshSocialState();
                          }}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })
              )}

              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)', marginTop: 6 }}>
                PEOPLE WHO FOLLOW YOU — FOLLOW BACK TO CHAT
              </div>
              {scholars
                .filter(s => followGraph.incomingAccepted.has(s.id) && !followGraph.outgoingAccepted.has(s.id))
                .map(s => (
                  <div key={s.id} className="card" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ fontSize: 12.5 }}>{s.display_name}</strong>
                      <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                        @{s.username}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '5px 11px', fontSize: 11 }}
                      onClick={async () => {
                        await performFollowAction(s.id, 'follow');
                        await refreshSocialState();
                        setToast(`Mutual Follow with @${s.username}! Chat & Calls unlocked.`);
                      }}
                    >
                      Follow Back
                    </button>
                  </div>
                ))}

              <Link href="/profile" className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12, textDecoration: 'none', textAlign: 'center' }}>
                Open Full Instagram-Style Scholar Profile
              </Link>
            </div>
          )}

          {/* TAB D: FULL WHATSAPP-STYLE MESSENGER & PRIVACY SETTINGS */}
          {navTab === 'whatsapp' && (
            <div style={{ overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                WHATSAPP-GRADE MESSENGER &amp; SCREEN SETTINGS
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Messenger Screen Layout</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {(
                    [
                      ['compact', 'Compact Pill'],
                      ['half', 'Half Right Rail'],
                      ['full', 'Full Screen'],
                    ] as const
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      className={dockMode === m ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '7px 8px', fontSize: 11 }}
                      onClick={() => changeDockMode(m)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span>Read Receipts (READ badge)</span>
                <input
                  type="checkbox"
                  checked={prefs.read_receipts}
                  onChange={e => handleSaveWhatsAppPrefs({ ...prefs, read_receipts: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span>Show Online Presence to Mutual Friends</span>
                <input
                  type="checkbox"
                  checked={prefs.show_online}
                  onChange={e => handleSaveWhatsAppPrefs({ ...prefs, show_online: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span>Auto-Download Photos &amp; Study Clips</span>
                <input
                  type="checkbox"
                  checked={prefs.auto_download_media}
                  onChange={e => handleSaveWhatsAppPrefs({ ...prefs, auto_download_media: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span>Mute Incoming Audio/Video Call Rings</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs.mute_calls)}
                  onChange={e => handleSaveWhatsAppPrefs({ ...prefs, mute_calls: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                <span>Disappearing Messages Timer</span>
                <select
                  className="select"
                  value={prefs.disappearing_hours}
                  onChange={e =>
                    handleSaveWhatsAppPrefs({ ...prefs, disappearing_hours: Number(e.target.value) })
                  }
                >
                  <option value={0}>Off (Keep Study Chat History)</option>
                  <option value={24}>24 Hours</option>
                  <option value={168}>7 Days</option>
                  <option value={2160}>90 Days</option>
                </select>
              </label>

              {activePeer && me && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
                    ACTIVE CHAT ACTIONS (@{activePeer.username})
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    onClick={() => {
                      const txt = dmMessages
                        .map(m => `[${m.created_at}] ${m.sender_name}: ${m.body}`)
                        .join('\n');
                      downloadTextFile(`lyceum-chat-${activePeer.username}.txt`, txt || 'Empty chat');
                    }}
                  >
                    Export Chat Transcript (.txt)
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    onClick={async () => {
                      await clearDirectConversation(me.id, activePeer.id);
                      setDmMessages([]);
                      setToast('Chat history cleared.');
                    }}
                  >
                    Clear Direct Chat History
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
