'use client';

import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  SCHOLAR_CACHE_KEY,
  SESSION_TOKEN_KEY,
  fetchCurrentScholar,
  getCachedScholar,
  getSupabaseClient,
  uploadDoubtVideoClip,
  type DoubtAnswerRecord,
  type ScholarProfile,
  type StudyGroupRecord,
  type VideoDoubtRecord,
} from './supabaseStudyRooms';

export const GOOGLE_OAUTH_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '164605478312-h5m63715o7vbbd5go05gu2g45kmk05ht.apps.googleusercontent.com';

export interface ExtendedScholarProfile extends ScholarProfile {
  rp_points?: number;
  rank_tier?: string;
  doubts_solved_count?: number;
  doubts_posted_count?: number;
  lectures_watched_count?: number;
  followers_count?: number;
  following_count?: number;
  avatar_monogram?: string;
  school_name?: string;
  is_private_profile?: boolean;
  profile_completed?: boolean;
  chat_prefs?: WhatsAppChatPrefs;
}

export interface WhatsAppChatPrefs {
  read_receipts: boolean;
  show_online: boolean;
  disappearing_hours: number;
  dock_mode: 'compact' | 'half' | 'full';
  auto_download_media: boolean;
  mute_calls?: boolean;
  wallpaper_dim?: number;
}

export interface BigGroupAdminSecurity {
  only_admins_send: boolean;
  only_admins_edit_info: boolean;
  approve_new_members: boolean;
  block_external_links: boolean;
  disappearing_hours: number;
  allow_stickers: boolean;
  allow_media: boolean;
  allow_calls: boolean;
}

export interface DirectMessageRecord {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_name: string;
  msg_kind: 'text' | 'sticker' | 'photo' | 'video' | 'voice' | 'call_event';
  body: string;
  sticker_id?: string | null;
  media_url?: string | null;
  reply_to_id?: string | null;
  is_starred?: boolean;
  read_at?: string | null;
  expires_at?: string | null;
  created_at: string;
}

export interface FollowRecord {
  follower_id: string;
  following_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
}

export interface IncomingCallSignal {
  callRoomId: string;
  callerId: string;
  callerName: string;
  mode: 'audio' | 'video';
  isGroup?: boolean;
  groupName?: string;
  expiresAt?: string;
}

export interface AcademicStickerDef {
  id: string;
  code: string;
  title: string;
  sub: string;
}

export const ACADEMIC_STICKERS: AcademicStickerDef[] = [
  { id: 'qed', code: 'Q.E.D.', title: 'PROVEN', sub: 'First Principles' },
  { id: 'locked_in', code: '100%', title: 'LOCKED IN', sub: 'Zero Distraction' },
  { id: 'conqueror', code: 'RANK', title: 'CONQUEROR', sub: 'Top 500 Grind' },
  { id: 'eureka', code: 'AHA!', title: 'EUREKA', sub: 'Concept Clicked' },
  { id: 'clean_math', code: 'f(x)', title: 'CLEAN STEP', sub: 'Full Rubric Marks' },
  { id: 'sign_trap', code: '+/-', title: 'SIGN TRAP', sub: 'Check Minus Sign' },
  { id: 'solved', code: 'DONE', title: 'DOUBT SOLVED', sub: '+45 RP Earned' },
  { id: 'gg_scholar', code: 'GG', title: 'RESPECT', sub: 'Top Solver' },
  { id: 'need_hint', code: 'HINT', title: 'FIRST STEP?', sub: 'No Full Spoiler' },
  { id: 'join_call', code: 'LIVE', title: 'HOP ON CALL', sub: 'Solve Together' },
  { id: 'high_yield', code: 'EXAM', title: 'HIGH YIELD', sub: 'Guaranteed Topic' },
  { id: 'break_5m', code: '05:00', title: 'WATER BREAK', sub: 'Back in 5m' },
];

export interface RankTierLadderItem {
  tier: string;
  minRp: number;
  maxRp: number;
  divisionCount: number;
  motto: string;
}

export const PUBG_RANK_LADDER: RankTierLadderItem[] = [
  { tier: 'BRONZE', minRp: 0, maxRp: 399, divisionCount: 5, motto: 'Foundation Initiate' },
  { tier: 'SILVER', minRp: 400, maxRp: 899, divisionCount: 5, motto: 'Consistent Solver' },
  { tier: 'GOLD', minRp: 900, maxRp: 1599, divisionCount: 5, motto: 'Varsity Specialist' },
  { tier: 'PLATINUM', minRp: 1600, maxRp: 2499, divisionCount: 5, motto: 'Chapter Architect' },
  { tier: 'DIAMOND', minRp: 2500, maxRp: 3699, divisionCount: 5, motto: 'Olympiad Contender' },
  { tier: 'CROWN', minRp: 3700, maxRp: 4999, divisionCount: 5, motto: 'National Ranker' },
  { tier: 'ACE', minRp: 5000, maxRp: 6999, divisionCount: 3, motto: 'Grandmaster Mentor' },
  { tier: 'CONQUEROR', minRp: 7000, maxRp: 99999, divisionCount: 1, motto: 'World Apex Top 500' },
];

export function computeRankProgress(rpRaw = 150): {
  rp: number;
  label: string;
  family: string;
  nextLabel: string;
  nextAtRp: number;
  pctToNext: number;
} {
  const rp = Math.max(0, Math.round(rpRaw));
  if (rp >= 7000) {
    return { rp, label: 'CONQUEROR', family: 'CONQUEROR', nextLabel: 'WORLD #1', nextAtRp: 10000, pctToNext: 100 };
  }
  const thresholds: Array<[number, string, string]> = [
    [6200, 'ACE DOMINATOR', 'ACE'],
    [5600, 'ACE MASTER', 'ACE'],
    [5000, 'ACE', 'ACE'],
    [4400, 'CROWN I', 'CROWN'],
    [3700, 'CROWN III', 'CROWN'],
    [3100, 'DIAMOND I', 'DIAMOND'],
    [2500, 'DIAMOND III', 'DIAMOND'],
    [2000, 'PLATINUM I', 'PLATINUM'],
    [1600, 'PLATINUM III', 'PLATINUM'],
    [1250, 'GOLD I', 'GOLD'],
    [900, 'GOLD III', 'GOLD'],
    [650, 'SILVER I', 'SILVER'],
    [400, 'SILVER III', 'SILVER'],
    [200, 'BRONZE II', 'BRONZE'],
    [0, 'BRONZE IV', 'BRONZE'],
  ];

  let idx = thresholds.findIndex(([min]) => rp >= min);
  if (idx < 0) idx = thresholds.length - 1;
  const [curMin, curLabel, family] = thresholds[idx];
  const [nextMin, nextLabel] = idx > 0 ? thresholds[idx - 1] : [7000, 'CONQUEROR', 'CONQUEROR'];
  const span = Math.max(1, nextMin - curMin);
  const pctToNext = Math.min(100, Math.max(2, Math.round(((rp - curMin) / span) * 100)));
  return { rp, label: curLabel, family, nextLabel, nextAtRp: nextMin, pctToNext };
}

export function persistExternalScholarSession(token: string, profile: ExtendedScholarProfile) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
    localStorage.setItem(SCHOLAR_CACHE_KEY, JSON.stringify(profile));
    localStorage.setItem('lyceum_username', profile.username);
    localStorage.setItem('lyceum_display_name', profile.display_name);
    localStorage.setItem(
      'lyceum_user',
      JSON.stringify({ user_id: profile.username, id: profile.id, name: profile.display_name })
    );
    window.dispatchEvent(new Event('lyceum-auth-changed'));
  } catch {}
}

export function buildGoogleOAuthUrl(): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://lyceumos-uitra-murex.vercel.app';
  const redirectUri = `${origin}/login`;
  const state = crypto.randomUUID();
  sessionStorage.setItem('lyceum_google_state', state);
  const params = new URLSearchParams({
    client_id: GOOGLE_OAUTH_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function requestSixDigitEmailOtp(email: string): Promise<{
  ok: boolean;
  smtpSent: boolean;
  message: string;
}> {
  const res = await fetch('/api/auth/otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'send', email }),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || 'Could not send OTP.');
  return data;
}

export async function verifySixDigitEmailOtp(
  email: string,
  code: string,
  displayName?: string
): Promise<{ profile: ExtendedScholarProfile; isNew: boolean }> {
  const res = await fetch('/api/auth/otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'verify', email, code, displayName }),
  });
  const data = await res.json();
  if (!res.ok || data.error || !data.token) {
    throw new Error(data.error || 'Invalid or expired 6-digit OTP.');
  }
  persistExternalScholarSession(data.token, data.profile as ExtendedScholarProfile);
  return { profile: data.profile as ExtendedScholarProfile, isNew: Boolean(data.isNew) };
}

// --- Instagram-Style Scholar Profiles & Follow / Mutual-Follow Gate ---

export async function listDiscoverScholars(query = '', limit = 30): Promise<ExtendedScholarProfile[]> {
  const sb = getSupabaseClient();
  let q = sb
    .from('scholar_profiles')
    .select('*')
    .order('rp_points', { ascending: false })
    .limit(limit);
  if (query.trim()) {
    const clean = query.trim().replace(/[%_]/g, '');
    q = q.or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%,country_board.ilike.%${clean}%`);
  }
  const { data } = await q;
  return (data || []) as ExtendedScholarProfile[];
}

export async function getScholarProfileByUsername(username: string): Promise<ExtendedScholarProfile | null> {
  const sb = getSupabaseClient();
  const clean = username.trim().replace(/^@/, '').toLowerCase();
  const { data } = await sb
    .from('scholar_profiles')
    .select('*')
    .ilike('username', clean)
    .limit(1)
    .maybeSingle();
  return (data as ExtendedScholarProfile) || null;
}

export async function updateInstagramScholarProfile(patch: {
  username?: string;
  display_name?: string;
  bio?: string;
  school_name?: string;
  country_board?: string;
  avatar_monogram?: string;
  is_private_profile?: boolean;
  profile_completed?: boolean;
  chat_prefs?: WhatsAppChatPrefs;
}): Promise<ExtendedScholarProfile> {
  const me = (await fetchCurrentScholar()) || getCachedScholar();
  if (!me) throw new Error('Sign in required.');
  const sb = getSupabaseClient();
  const cleanPatch: Record<string, any> = { ...patch, updated_at: new Date().toISOString() };
  if (cleanPatch.username) {
    cleanPatch.username = String(cleanPatch.username)
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '')
      .slice(0, 28);
  }
  const { data, error } = await sb
    .from('scholar_profiles')
    .update(cleanPatch)
    .eq('id', me.id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  try {
    localStorage.setItem(SCHOLAR_CACHE_KEY, JSON.stringify(data));
    localStorage.setItem('lyceum_display_name', data.display_name);
    localStorage.setItem('lyceum_username', data.username);
    window.dispatchEvent(new Event('lyceum-auth-changed'));
  } catch {}
  return data as ExtendedScholarProfile;
}

export interface FollowGraphSnapshot {
  outgoingAccepted: Set<string>;
  outgoingPending: Set<string>;
  incomingAccepted: Set<string>;
  incomingPending: FollowRecord[];
  mutualIds: Set<string>;
}

export async function fetchMyFollowGraph(myId: string): Promise<FollowGraphSnapshot> {
  const sb = getSupabaseClient();
  const [{ data: outRows }, { data: inRows }] = await Promise.all([
    sb.from('scholar_follows').select('*').eq('follower_id', myId),
    sb.from('scholar_follows').select('*').eq('following_id', myId),
  ]);

  const outgoingAccepted = new Set<string>();
  const outgoingPending = new Set<string>();
  const incomingAccepted = new Set<string>();
  const incomingPending: FollowRecord[] = [];

  (outRows || []).forEach((r: any) => {
    if (r.status === 'accepted') outgoingAccepted.add(r.following_id);
    else if (r.status === 'pending') outgoingPending.add(r.following_id);
  });

  (inRows || []).forEach((r: any) => {
    if (r.status === 'accepted') incomingAccepted.add(r.follower_id);
    else if (r.status === 'pending') incomingPending.push(r as FollowRecord);
  });

  const mutualIds = new Set<string>();
  outgoingAccepted.forEach(id => {
    if (incomingAccepted.has(id)) mutualIds.add(id);
  });

  return { outgoingAccepted, outgoingPending, incomingAccepted, incomingPending, mutualIds };
}

export async function performFollowAction(
  targetId: string,
  action: 'follow' | 'unfollow' | 'accept' | 'decline'
): Promise<{ myFollowStatus: string; theyFollowMe: string; isMutual: boolean }> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc('rpc_follow_action', {
    p_target_id: targetId,
    p_action: action,
  });
  if (error) throw new Error(error.message);
  const mySt = String(data?.my_follow_status || 'none');
  const theirSt = String(data?.they_follow_me || 'none');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('lyceum-follow-changed'));
  }
  return {
    myFollowStatus: mySt,
    theyFollowMe: theirSt,
    isMutual: mySt === 'accepted' && theirSt === 'accepted',
  };
}

// --- Mutual-Follow Direct Messages, Stickers, Media & WhatsApp Settings ---

export async function compressAndUploadChatMedia(file: File | Blob): Promise<{
  url: string;
  kind: 'photo' | 'video' | 'voice';
}> {
  const mime = file.type || 'application/octet-stream';
  if (mime.startsWith('image/')) {
    const compressedDataUrl = await new Promise<string>((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxSide = 960;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Could not decode image.'));
      };
      img.src = objUrl;
    });

    const byteRes = await fetch(compressedDataUrl);
    const blob = await byteRes.blob();
    const url = await uploadDoubtVideoClip(blob, 0, 60);
    return { url, kind: 'photo' };
  }

  if (mime.startsWith('audio/')) {
    const url = await uploadDoubtVideoClip(file, 15, 30);
    return { url, kind: 'voice' };
  }

  const url = await uploadDoubtVideoClip(file, 30, 30);
  return { url, kind: 'video' };
}

export async function listDirectMessagesWithPeer(myId: string, peerId: string): Promise<DirectMessageRecord[]> {
  if (!(await fetchMyFollowGraph(myId)).mutualIds.has(peerId)) return [];
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('social_dm_messages')
    .select('*')
    .or(`and(sender_id.eq.${myId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${myId})`)
    .neq('msg_kind', 'call_event')
    .order('created_at', { ascending: false })
    .limit(120);
  if (error || !data) return [];
  const now = Date.now();
  return (data as DirectMessageRecord[]).reverse().filter(
    m => !m.expires_at || new Date(m.expires_at).getTime() > now
  );
}

export async function sendMutualDirectMessage(params: {
  recipientId: string;
  msgKind: DirectMessageRecord['msg_kind'];
  body?: string;
  stickerId?: string;
  mediaUrl?: string;
  disappearingHours?: number;
}): Promise<DirectMessageRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required.');
  const sb = getSupabaseClient();
  if (params.recipientId === me.id || !(await fetchMyFollowGraph(me.id)).mutualIds.has(params.recipientId)) {
    throw new Error('You must follow each other before messaging or calling.');
  }
  const expiresAt = params.msgKind === 'call_event' ? new Date(Date.now() + 45000).toISOString() :
    params.disappearingHours && params.disappearingHours > 0
      ? new Date(Date.now() + params.disappearingHours * 3600 * 1000).toISOString()
      : null;

  const { data, error } = await sb
    .from('social_dm_messages')
    .insert({
      sender_id: me.id,
      recipient_id: params.recipientId,
      sender_name: me.display_name,
      msg_kind: params.msgKind,
      body: (params.body || '').trim(),
      sticker_id: params.stickerId || null,
      media_url: params.mediaUrl || null,
      expires_at: expiresAt,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(
      'Mutual Follow Required: Both you and this scholar must follow each other before sending Direct Messages.'
    );
  }
  return data as DirectMessageRecord;
}

export async function toggleStarDirectMessage(msgId: string, starred: boolean): Promise<void> {
  const sb = getSupabaseClient();
  await sb.from('social_dm_messages').update({ is_starred: !starred }).eq('id', msgId);
}

export async function clearDirectConversation(myId: string, peerId: string): Promise<void> {
  const sb = getSupabaseClient();
  await sb
    .from('social_dm_messages')
    .delete()
    .or(`and(sender_id.eq.${myId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${myId})`);
}

// --- 100+ Member Big Groups & Admin Security ---

export async function createHundredPlusSocialGroup(params: {
  name: string;
  subject: string;
  board: string;
  maxMembers?: number;
  onlyAdminsSend?: boolean;
  approveNewMembers?: boolean;
}): Promise<StudyGroupRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required to create a 100+ Member Group.');
  const sb = getSupabaseClient();
  const invite_code = 'LYC-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const adminSec: BigGroupAdminSecurity = {
    only_admins_send: Boolean(params.onlyAdminsSend),
    only_admins_edit_info: true,
    approve_new_members: Boolean(params.approveNewMembers),
    block_external_links: false,
    disappearing_hours: 0,
    allow_stickers: true,
    allow_media: true,
    allow_calls: true,
  };

  const { data: grp, error } = await sb
    .from('study_groups')
    .insert({
      invite_code,
      name: params.name.trim(),
      description: `${params.maxMembers || 250}-member verified cohort with WhatsApp-grade admin security.`,
      subject: params.subject.trim() || 'Global STEM',
      board: params.board.trim() || 'Global',
      kind: 'institute_batch',
      visibility: params.approveNewMembers ? 'approval_required' : 'public',
      owner_id: me.id,
      max_members: Math.max(100, params.maxMembers || 250),
      admin_security: adminSec,
      settings: {
        join_mode: params.approveNewMembers ? 'approval_required' : 'open',
        who_can_post: params.onlyAdminsSend ? 'admins_only' : 'everyone',
        who_can_post_doubts: 'everyone',
        who_can_start_live: 'everyone',
        who_can_invite: 'everyone',
        slow_mode_seconds: 0,
        video_retention_days: 30,
        minor_safe_filter: true,
        parent_digest_visible: true,
      },
      member_count: 1,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  await sb.from('group_members').insert({
    group_id: grp.id,
    scholar_id: me.id,
    role: 'owner',
    status: 'active',
  });

  await sb.from('group_channels').insert([
    { group_id: grp.id, slug: 'general', name: 'general', kind: 'chat', position: 1 },
    { group_id: grp.id, slug: 'announcements', name: 'announcements', kind: 'announcements', position: 2 },
  ]);

  return grp as StudyGroupRecord;
}

export async function updateBigGroupAdminSecurity(
  groupId: string,
  adminSecurity: BigGroupAdminSecurity
): Promise<void> {
  const sb = getSupabaseClient();
  const { error } = await sb
    .from('study_groups')
    .update({
      admin_security: adminSecurity,
      settings: {
        join_mode: adminSecurity.approve_new_members ? 'approval_required' : 'open',
        who_can_post: adminSecurity.only_admins_send ? 'admins_only' : 'everyone',
        who_can_post_doubts: 'everyone',
        who_can_start_live: adminSecurity.allow_calls ? 'everyone' : 'admins_only',
        who_can_invite: 'everyone',
        slow_mode_seconds: 0,
        video_retention_days: 30,
        minor_safe_filter: true,
        parent_digest_visible: true,
      },
    })
    .eq('id', groupId);
  if (error) throw new Error('Only Group Owners and Admins can update security controls.');
}

// --- Global Doubt World & PUBG-Style World Rank RP Engine ---

export async function awardScholarRp(params: {
  targetScholarId?: string | null;
  delta: number;
  reason: string;
  sourceKind: 'doubt_posted' | 'doubt_solved' | 'solution_accepted' | 'helpful_upvote';
  sourceId?: string;
}): Promise<{ awardedRp: number; newTier?: string; rpPoints?: number }> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc('rpc_award_rp', {
    p_target_scholar_id: params.targetScholarId || null,
    p_delta: params.delta,
    p_reason: params.reason,
    p_source_kind: params.sourceKind,
    p_source_id: params.sourceId || '',
  });
  if (error) return { awardedRp: 0 };
  if (data?.profile) {
    const me = getCachedScholar();
    if (me && data.profile.id === me.id) {
      localStorage.setItem(SCHOLAR_CACHE_KEY, JSON.stringify(data.profile));
      window.dispatchEvent(new Event('lyceum-auth-changed'));
    }
  }
  return {
    awardedRp: Number(data?.awarded_rp || 0),
    newTier: data?.new_tier,
    rpPoints: data?.rp_points,
  };
}

export async function listGlobalWorldDoubts(subject = 'All', status = 'all'): Promise<
  Array<VideoDoubtRecord & { bounty_rp?: number; image_url?: string | null; author_rank?: string }>
> {
  const sb = getSupabaseClient();
  let q = sb
    .from('video_doubts')
    .select('*')
    .eq('is_global', true)
    .order('created_at', { ascending: false })
    .limit(60);
  if (subject !== 'All') q = q.ilike('subject', `%${subject}%`);
  if (status !== 'all') q = q.eq('status', status);
  const { data } = await q;
  return (data || []) as any[];
}

export async function publishGlobalWorldDoubt(params: {
  title: string;
  description: string;
  subject: string;
  chapter: string;
  board: string;
  bountyRp?: number;
  imageUrl?: string | null;
  videoUrl?: string | null;
}): Promise<VideoDoubtRecord> {
  const me = (await fetchCurrentScholar()) as ExtendedScholarProfile | null;
  if (!me) throw new Error('Sign in to post a doubt to Global Doubt World.');
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('video_doubts')
    .insert({
      group_id: null,
      is_global: true,
      author_id: me.id,
      author_name: me.display_name,
      author_rank: me.rank_tier || 'BRONZE IV',
      title: params.title.trim(),
      description: params.description.trim(),
      subject: params.subject.trim() || 'Physics',
      chapter: params.chapter.trim() || 'Core Concepts',
      board: params.board.trim() || me.country_board || 'Global',
      bounty_rp: params.bountyRp || 90,
      image_url: params.imageUrl || null,
      video_url: params.videoUrl || null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  await awardScholarRp({
    delta: 15,
    reason: `Posted doubt: ${params.title.slice(0, 36)}`,
    sourceKind: 'doubt_posted',
    sourceId: data.id,
  });

  return data as VideoDoubtRecord;
}

export async function solveGlobalWorldDoubt(params: {
  doubt: VideoDoubtRecord & { bounty_rp?: number };
  body: string;
  answerType?: 'text' | 'video' | 'whiteboard';
  imageUrl?: string | null;
  videoUrl?: string | null;
}): Promise<{ answer: DoubtAnswerRecord; awardedRp: number; newTier?: string }> {
  const me = (await fetchCurrentScholar()) as ExtendedScholarProfile | null;
  if (!me) throw new Error('Sign in to solve global doubts and earn World Rank RP.');
  const sb = getSupabaseClient();

  if (me.id === params.doubt.author_id) throw new Error('Ask another student to answer your doubt.');
  if (params.doubt.status === 'resolved') throw new Error('This doubt has already been resolved.');
  if (!params.body.trim() && !params.videoUrl && !params.imageUrl) throw new Error('Add an explanation.');
  const { data: ans, error } = await sb
    .from('doubt_answers')
    .insert({
      doubt_id: params.doubt.id,
      author_id: me.id,
      author_name: me.display_name,
      author_role: me.account_role,
      author_rank: me.rank_tier || 'BRONZE IV',
      answer_type: params.answerType || 'text',
      body: params.body.trim(),
      image_url: params.imageUrl || null,
      video_url: params.videoUrl || null,
      rp_awarded: 45,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  await sb
    .from('video_doubts')
    .update({
      answers_count: (params.doubt.answers_count || 0) + 1,
      status: params.doubt.status === 'open' ? 'answered' : params.doubt.status,
    })
    .eq('id', params.doubt.id);

  const reward = await awardScholarRp({
    delta: 45,
    reason: `Solved doubt: ${params.doubt.title.slice(0, 36)}`,
    sourceKind: 'doubt_solved',
    sourceId: `${params.doubt.id}:${me.id}`,
  });

  return {
    answer: ans as DoubtAnswerRecord,
    awardedRp: reward.awardedRp,
    newTier: reward.newTier,
  };
}

export async function acceptGlobalDoubtSolution(
  doubt: VideoDoubtRecord & { bounty_rp?: number },
  answer: DoubtAnswerRecord
): Promise<number> {
  const me = await fetchCurrentScholar();
  if (!me || me.id !== doubt.author_id || !answer.author_id || answer.author_id === me.id ||
      answer.doubt_id !== doubt.id || doubt.accepted_answer_id) {
    throw new Error('Only the asker can accept one solution from another student.');
  }
  const sb = getSupabaseClient();
  const { data: candidate, error } = await sb.from('doubt_answers').select('id,author_id')
    .eq('doubt_id', doubt.id).eq('id', answer.id).eq('author_id', answer.author_id).maybeSingle();
  if (error || !candidate) throw new Error('Solution unavailable. Refresh and try again.');
  const result = await sb.from('video_doubts')
    .update({ status: 'resolved', accepted_answer_id: answer.id })
    .eq('id', doubt.id).eq('author_id', me.id).is('accepted_answer_id', null)
    .select('id,bounty_rp').maybeSingle();
  if (result.error || !result.data) throw new Error('Could not accept this solution. Refresh to see the current status.');
  const marked = await sb.from('doubt_answers').update({ is_accepted: true }).eq('id', candidate.id);
  if (marked.error) throw new Error('Solution selected. The award needs review.');
  const reward = await awardScholarRp({
    targetScholarId: candidate.author_id,
    delta: result.data.bounty_rp || 120,
    reason: 'Accepted solution for ' + doubt.title.slice(0, 32),
    sourceKind: 'solution_accepted',
    sourceId: doubt.id,
  });
  return reward.awardedRp;
}

// --- Personal Realtime Inbox (Live DMs + Incoming Audio/Video Calls on EVERY Page) ---

export function connectPersonalInboxRealtime(
  myId: string,
  handlers: {
    onDirectMessage?: (msg: DirectMessageRecord) => void;
    onIncomingCall?: (call: IncomingCallSignal) => void;
    onFollowUpdate?: () => void;
  }
): {
  channel: RealtimeChannel;
  pushDirectMessageToPeer: (peerId: string, msg: DirectMessageRecord) => void;
  notifyFollowPeer: (peerId: string) => void;
  disconnect: () => void;
} {
  const sb = getSupabaseClient();
  const channel = sb.channel(`lyceum-inbox:${myId}`, {
    config: { broadcast: { self: false } },
  });

  let open = true;
  const seen = new Set<string>();
  async function receive(id: unknown) {
    if (!open || typeof id !== 'string' || !id || seen.has(id)) return;
    seen.add(id);
    if (seen.size > 500) seen.delete(seen.values().next().value!);
    const { data, error } = await sb.from('social_dm_messages').select('*')
      .eq('recipient_id', myId).eq('id', id).maybeSingle();
    const msg = data as DirectMessageRecord | null;
    if (error || !msg || (msg.expires_at && Date.parse(msg.expires_at) <= Date.now())) return;
    if (!(await fetchMyFollowGraph(myId)).mutualIds.has(msg.sender_id) || !open) return;
    if (msg.msg_kind === 'call_event') {
      const match = /^(audio|video) (CALL-[0-9a-f]{24})$/.exec(msg.body);
      if (match && msg.expires_at && Date.parse(msg.expires_at) > Date.now()) {
        handlers.onIncomingCall?.({ callerId: msg.sender_id, callerName: msg.sender_name,
          callRoomId: match[2], mode: match[1] === 'audio' ? 'audio' : 'video', expiresAt: msg.expires_at });
      }
    } else {
      handlers.onDirectMessage?.(msg);
    }
  }

  channel
    .on('broadcast', { event: 'dm_new' }, ({ payload }) => {
      void receive(payload?.messageId).catch(() => {});
    })
    .on('broadcast', { event: 'follow_ping' }, () => {
      handlers.onFollowUpdate?.();
    })
    .subscribe();

  function sendToPeerInbox(peerId: string, event: string, payload: Record<string, any>) {
    const peerCh = sb.channel(`lyceum-inbox:${peerId}`, {
      config: { broadcast: { self: false } },
    });
    peerCh.subscribe(status => {
      if (status === 'SUBSCRIBED') {
        peerCh
          .send({ type: 'broadcast', event, payload })
          .finally(() => {
            setTimeout(() => {
              sb.removeChannel(peerCh).catch(() => {});
            }, 600);
          });
      }
    });
  }

  return {
    channel,
    pushDirectMessageToPeer: (peerId, msg) => sendToPeerInbox(peerId, 'dm_new', { messageId: msg.id }),
    notifyFollowPeer: peerId => sendToPeerInbox(peerId, 'follow_ping', {}),
    disconnect: () => {
      open = false;
      sb.removeChannel(channel).catch(() => {});
    },
  };
}
