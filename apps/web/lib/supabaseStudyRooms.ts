'use client';

import { readFocus } from './roomFocus';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://onytxkfllxwyrenwwzdd.supabase.co';
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ueXR4a2ZsbHh3eXJlbnd3emRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNDk5ODEsImV4cCI6MjExMjgyNTk4MX0.J1PXh3P25XbP0bPibzr7Zgg4rfPeTD9EjHZhgFO3DAA';

export const SESSION_TOKEN_KEY = 'lyceum_session_token';
export const SCHOLAR_CACHE_KEY = 'lyceum_scholar_profile_v34';

export type AccountRole = 'student' | 'teacher' | 'institute_admin' | 'moderator';
export type GroupRole = 'owner' | 'admin' | 'teacher' | 'moderator' | 'student' | 'guest';

export interface ScholarProfile {
  id: string;
  username: string;
  email?: string | null;
  display_name: string;
  account_role: AccountRole;
  country_board: string;
  bio: string;
  is_minor: boolean;
  allow_non_friend_dms: boolean;
  created_at?: string;
}

export interface InstituteRecord {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  country: string;
  board: string;
  verified_tier: 'pending' | 'community' | 'verified_institute';
  owner_id: string | null;
  settings: {
    video_retention_days?: number;
    require_batch_approval?: boolean;
    strict_minor_protection?: boolean;
  };
  member_count: number;
  created_at: string;
}

export interface GroupSettingsConfig {
  join_mode: 'open' | 'invite_code' | 'approval_required';
  who_can_post: 'everyone' | 'teachers_and_mods' | 'admins_only';
  who_can_post_doubts: 'everyone' | 'verified_members' | 'teachers_only';
  who_can_start_live: 'everyone' | 'teachers_and_mods' | 'admins_only';
  who_can_invite: 'everyone' | 'teachers_and_mods' | 'admins_only';
  slow_mode_seconds: number;
  video_retention_days: number;
  minor_safe_filter: boolean;
  parent_digest_visible: boolean;
}

export interface StudyGroupRecord {
  id: string;
  institute_id: string | null;
  invite_code: string;
  name: string;
  description: string;
  subject: string;
  board: string;
  kind: 'institute_batch' | 'class_section' | 'study_circle' | 'open_room';
  visibility: 'public' | 'invite_only' | 'approval_required';
  owner_id: string | null;
  settings: GroupSettingsConfig;
  member_count: number;
  created_at: string;
}

export interface GroupMemberRecord {
  group_id: string;
  scholar_id: string;
  role: GroupRole;
  status: 'active' | 'pending' | 'banned';
  muted_until: string | null;
  last_posted_at: string | null;
  joined_at: string;
  scholar_profiles?: {
    username: string;
    display_name: string;
    account_role: AccountRole;
    country_board: string;
  };
}

export interface GroupChannelRecord {
  id: string;
  group_id: string;
  slug: string;
  name: string;
  kind: 'chat' | 'announcements' | 'doubts' | 'resources';
  position: number;
}

export interface RoomMessageRecord {
  id: string;
  group_id: string;
  channel_id: string;
  sender_id: string | null;
  sender_name: string;
  sender_role: string;
  parent_id: string | null;
  body: string;
  attachments: Array<{ type: string; name: string; url?: string }>;
  is_pinned: boolean;
  is_deleted: boolean;
  created_at: string;
}

export interface ReactionRecord {
  message_id: string;
  scholar_id: string;
  reaction_code: '+1' | 'SOLVED' | 'INSIGHT' | 'VERIFY' | 'THANKS';
}

export interface VideoDoubtRecord {
  id: string;
  group_id: string;
  author_id: string | null;
  author_name: string;
  title: string;
  description: string;
  subject: string;
  chapter: string;
  board: string;
  status: 'open' | 'answered' | 'resolved';
  video_url: string | null;
  video_duration_sec: number;
  accepted_answer_id: string | null;
  answers_count: number;
  expires_at: string;
  created_at: string;
}

export interface DoubtAnswerRecord {
  id: string;
  doubt_id: string;
  author_id: string | null;
  author_name: string;
  author_role: string;
  answer_type: 'text' | 'video' | 'whiteboard';
  body: string;
  video_url: string | null;
  whiteboard_svg: string | null;
  is_accepted: boolean;
  upvotes: number;
  created_at: string;
}

export interface ModerationReportRecord {
  id: string;
  group_id: string | null;
  reporter_id: string | null;
  reporter_name: string;
  target_type: 'message' | 'doubt' | 'answer' | 'member';
  target_id: string;
  reason: string;
  status: 'open' | 'reviewed' | 'actioned' | 'dismissed';
  resolution_note?: string;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  group_id: string | null;
  actor_name: string;
  action: string;
  details: Record<string, any>;
  created_at: string;
}

export interface OnlinePresencePeer {
  scholarId: string;
  displayName: string;
  role: string;
  onlineAt: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedTokenHeader = '';

export function getStoredSessionToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getSupabaseClient(): SupabaseClient {
  const tok = getStoredSessionToken();
  if (!cachedClient || cachedTokenHeader !== tok) {
    cachedTokenHeader = tok;
    const globalHeaders: Record<string, string> = {};
    if (tok) globalHeaders['x-lyceum-token'] = tok;
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: globalHeaders },
      auth: { persistSession: true, autoRefreshToken: true },
      realtime: { params: { eventsPerSecond: 20 } },
    });
  }
  return cachedClient;
}

export function persistScholarSession(token: string, profile: ScholarProfile) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
    localStorage.setItem(SCHOLAR_CACHE_KEY, JSON.stringify(profile));
    localStorage.setItem('lyceum_username', profile.username);
    localStorage.setItem('lyceum_display_name', profile.display_name);
    localStorage.setItem('lyceum_user', JSON.stringify({ user_id: profile.username, id: profile.id, name: profile.display_name }));
    cachedClient = null;
    window.dispatchEvent(new Event('lyceum-auth-changed'));
  } catch {
    signOutScholar();
    throw new Error('Session could not be saved. Check your browser storage settings.');
  }
}

export function getCachedScholar(): ScholarProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SCHOLAR_CACHE_KEY);
    return raw ? (JSON.parse(raw) as ScholarProfile) : null;
  } catch {
    return null;
  }
}

export async function registerScholar(params: {
  username: string;
  email?: string;
  displayName: string;
  password: string;
  accountRole?: AccountRole;
  countryBoard?: string;
  isMinor?: boolean;
}): Promise<ScholarProfile> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc('rpc_register_scholar', {
    p_username: params.username,
    p_email: params.email || '',
    p_display_name: params.displayName,
    p_password: params.password,
    p_account_role: params.accountRole || 'student',
    p_country_board: params.countryBoard || 'India · CBSE / JEE',
    p_is_minor: params.isMinor ?? true,
  });
  if (error) throw new Error(error.message);
  if (!data || data.error || !data.token || !data.profile) {
    throw new Error(data?.error || 'Could not register account. Try another username.');
  }
  persistScholarSession(data.token, data.profile as ScholarProfile);
  return data.profile as ScholarProfile;
}

export async function loginScholar(identifier: string, password: string): Promise<ScholarProfile> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc('rpc_login_scholar', {
    p_identifier: identifier,
    p_password: password,
  });
  if (error) throw new Error(error.message);
  if (!data || data.error || !data.token || !data.profile) {
    throw new Error(data?.error || 'Invalid username/email or password.');
  }
  persistScholarSession(data.token, data.profile as ScholarProfile);
  return data.profile as ScholarProfile;
}

export async function loginWithGoogleOAuth(): Promise<void> {
  const sb = getSupabaseClient();
  const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/study-rooms` : undefined;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) throw new Error(error.message);
}

export async function ensureQuickGuestScholar(preferredName?: string): Promise<ScholarProfile> {
  const existing = await fetchCurrentScholar();
  if (existing) return existing;
  const suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const uname = `scholar_${suffix}`;
  const dname = preferredName?.trim() || `Scholar ${suffix}`;
  return registerScholar({
    username: uname,
    displayName: dname,
    password: crypto.randomUUID(),
    accountRole: 'student',
    isMinor: true,
  });
}

export async function fetchCurrentScholar(): Promise<ScholarProfile | null> {
  const tok = getStoredSessionToken();
  if (!tok) return null;
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('rpc_get_me');
    if (error || !data || !data.id || !data.username || getStoredSessionToken() !== tok) return null;
    try {
      localStorage.setItem(SCHOLAR_CACHE_KEY, JSON.stringify(data));
    } catch {}
    return data as ScholarProfile;
  } catch {
    return null;
  }
}

export async function updateMyPrivacyAndProfile(patch: Partial<Pick<ScholarProfile, 'display_name' | 'country_board' | 'bio' | 'is_minor' | 'allow_non_friend_dms'>>): Promise<ScholarProfile | null> {
  const me = getCachedScholar();
  if (!me) return null;
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('scholar_profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', me.id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  if (data) {
    localStorage.setItem(SCHOLAR_CACHE_KEY, JSON.stringify(data));
    localStorage.setItem('lyceum_display_name', data.display_name);
  }
  return data as ScholarProfile;
}

export function signOutScholar(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    localStorage.removeItem(SCHOLAR_CACHE_KEY);
    localStorage.removeItem('lyceum_username');
    localStorage.removeItem('lyceum_user');
    localStorage.removeItem('lyceum_display_name');
    window.dispatchEvent(new Event('lyceum-auth-changed'));
    cachedClient = null;
  } catch {}
}

export async function deleteMyScholarAccount(): Promise<void> {
  const sb = getSupabaseClient();
  const { error } = await sb.rpc('rpc_delete_my_account');
  if (error) throw new Error(error.message);
  signOutScholar();
}

// --- Institutes & Study Groups ---

export async function listInstitutes(): Promise<InstituteRecord[]> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('institutes')
    .select('*')
    .order('member_count', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as InstituteRecord[];
}

export async function createInstitute(params: {
  name: string;
  tagline: string;
  country: string;
  board: string;
}): Promise<InstituteRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Please sign in first to register an Institute.');
  const sb = getSupabaseClient();
  const slug =
    params.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36) +
    '-' +
    Math.floor(100 + Math.random() * 900);

  const { data, error } = await sb
    .from('institutes')
    .insert({
      slug,
      name: params.name.trim(),
      tagline: params.tagline.trim(),
      country: params.country.trim() || 'Global',
      board: params.board.trim() || 'All Boards',
      verified_tier: 'community',
      owner_id: me.id,
      member_count: 1,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  await sb.from('institute_members').insert({
    institute_id: data.id,
    scholar_id: me.id,
    role: 'owner',
  });
  return data as InstituteRecord;
}

export async function listStudyGroups(): Promise<StudyGroupRecord[]> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('study_groups')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as StudyGroupRecord[];
}

export async function createStudyGroup(params: {
  name: string;
  description: string;
  subject: string;
  board: string;
  kind: StudyGroupRecord['kind'];
  visibility: StudyGroupRecord['visibility'];
  instituteId?: string | null;
}): Promise<StudyGroupRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Please sign in first to create a Study Group.');
  const sb = getSupabaseClient();
  const invite_code = 'LYC-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const defaultSettings: GroupSettingsConfig = {
    join_mode:
      params.visibility === 'approval_required'
        ? 'approval_required'
        : params.visibility === 'invite_only'
          ? 'invite_code'
          : 'open',
    who_can_post: 'everyone',
    who_can_post_doubts: 'everyone',
    who_can_start_live: 'teachers_and_mods',
    who_can_invite: 'everyone',
    slow_mode_seconds: 0,
    video_retention_days: 30,
    minor_safe_filter: true,
    parent_digest_visible: true,
  };

  const { data: grp, error } = await sb
    .from('study_groups')
    .insert({
      institute_id: params.instituteId || null,
      invite_code,
      name: params.name.trim(),
      description: params.description.trim(),
      subject: params.subject.trim() || 'General STEM',
      board: params.board.trim() || 'Global',
      kind: params.kind,
      visibility: params.visibility,
      owner_id: me.id,
      settings: defaultSettings,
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
    { group_id: grp.id, slug: 'exam-prep', name: 'exam-prep', kind: 'chat', position: 3 },
    { group_id: grp.id, slug: 'resources', name: 'resources', kind: 'resources', position: 4 },
  ]);

  await sb.from('audit_log').insert({
    group_id: grp.id,
    actor_id: me.id,
    actor_name: me.display_name,
    action: 'group_created',
    details: { invite_code, visibility: params.visibility },
  });

  return grp as StudyGroupRecord;
}

export async function joinGroupByCodeOrId(codeOrId: string): Promise<{ group: StudyGroupRecord; status: 'active' | 'pending' }> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Please sign in first to join a Study Group.');
  const sb = getSupabaseClient();
  const clean = codeOrId.trim();
  const isUuid = /^[0-9a-f-]{36}$/i.test(clean);

  const query = sb.from('study_groups').select('*');
  const { data: grp, error } = isUuid
    ? await query.eq('id', clean).single()
    : await query.ilike('invite_code', clean).single();

  if (error || !grp) throw new Error(`No Study Group found with code "${clean}".`);

  const joinMode = (grp.settings as GroupSettingsConfig)?.join_mode || 'open';
  const status: 'active' | 'pending' = joinMode === 'approval_required' ? 'pending' : 'active';

  const { error: memErr } = await sb.from('group_members').upsert(
    {
      group_id: grp.id,
      scholar_id: me.id,
      role: me.account_role === 'teacher' ? 'teacher' : 'student',
      status,
    },
    { onConflict: 'group_id,scholar_id' }
  );
  if (memErr) throw new Error(memErr.message);

  return { group: grp as StudyGroupRecord, status };
}

export async function updateGroupSettings(
  groupId: string,
  settings: GroupSettingsConfig,
  visibility?: StudyGroupRecord['visibility']
): Promise<StudyGroupRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required.');
  const sb = getSupabaseClient();
  const patch: Record<string, any> = { settings };
  if (visibility) patch.visibility = visibility;

  const { data, error } = await sb
    .from('study_groups')
    .update(patch)
    .eq('id', groupId)
    .select('*')
    .single();
  if (error) throw new Error('Only Group Owners and Admins can update Group Settings.');

  await sb.from('audit_log').insert({
    group_id: groupId,
    actor_id: me.id,
    actor_name: me.display_name,
    action: 'group_settings_updated',
    details: settings,
  });

  return data as StudyGroupRecord;
}

export async function listGroupMembers(groupId: string): Promise<GroupMemberRecord[]> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('group_members')
    .select('*, scholar_profiles(username, display_name, account_role, country_board)')
    .eq('group_id', groupId)
    .order('joined_at', { ascending: true });
  if (error) return [];
  return (data || []) as GroupMemberRecord[];
}

export async function moderateGroupMember(
  groupId: string,
  targetScholarId: string,
  opts: { role?: GroupRole; status?: 'active' | 'pending' | 'banned'; muteMinutes?: number | null }
): Promise<void> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required.');
  const sb = getSupabaseClient();
  const patch: Record<string, any> = {};
  if (opts.role) patch.role = opts.role;
  if (opts.status) patch.status = opts.status;
  if (opts.muteMinutes !== undefined) {
    patch.muted_until =
      opts.muteMinutes && opts.muteMinutes > 0
        ? new Date(Date.now() + opts.muteMinutes * 60 * 1000).toISOString()
        : null;
  }

  const { error } = await sb
    .from('group_members')
    .update(patch)
    .eq('group_id', groupId)
    .eq('scholar_id', targetScholarId);
  if (error) throw new Error('Moderator/Admin privileges required.');

  await sb.from('audit_log').insert({
    group_id: groupId,
    actor_id: me.id,
    actor_name: me.display_name,
    action: 'member_moderated',
    details: { targetScholarId, ...opts },
  });
}

// --- Channels, Realtime Chat & Reactions ---

export async function listChannels(groupId: string): Promise<GroupChannelRecord[]> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('group_channels')
    .select('*')
    .eq('group_id', groupId)
    .order('position', { ascending: true });
  if (error) return [];
  return (data || []) as GroupChannelRecord[];
}

export async function createChannel(groupId: string, name: string, kind: GroupChannelRecord['kind'] = 'chat'): Promise<GroupChannelRecord> {
  const sb = getSupabaseClient();
  const slug = name.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'topic';
  const { data, error } = await sb
    .from('group_channels')
    .insert({ group_id: groupId, slug, name: slug, kind, position: 10 })
    .select('*')
    .single();
  if (error) throw new Error('Only Group Owners & Admins can create channels.');
  return data as GroupChannelRecord;
}

export async function listChannelMessages(channelId: string): Promise<{
  messages: RoomMessageRecord[];
  focus: RoomMessageRecord | null;
  reactions: ReactionRecord[];
}> {
  const sb = getSupabaseClient();
  const { data: msgs, error } = await sb
    .from('room_messages')
    .select('*')
    .eq('channel_id', channelId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(120);
  if (error || !msgs) throw new Error(error?.message || 'Could not load channel.');
  const recent = msgs as RoomMessageRecord[];
  let focus = recent.find(m => readFocus(m, channelId)) || null;
  // In a busy channel the start message may already be outside the chat window.
  if (!focus && recent.length === 120) {
    const { data, error: focusError } = await sb.from('room_messages').select('*')
      .eq('channel_id', channelId).eq('is_deleted', false).like('body', '[Focus %')
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(8);
    if (focusError) throw new Error(focusError.message);
    focus = (data as RoomMessageRecord[] || []).find(m => readFocus(m, channelId)) || null;
  }
  const ids = recent.map(m => m.id);
  if (focus && !ids.includes(focus.id)) ids.push(focus.id);
  let reactions: ReactionRecord[] = [];
  if (ids.length > 0) {
    const { data: rx } = await sb.from('message_reactions').select('*').in('message_id', ids);
    reactions = (rx || []) as ReactionRecord[];
  }
  return { messages: recent.reverse(), reactions, focus };
}

export async function sendChannelMessage(params: {
  group: StudyGroupRecord;
  channel: GroupChannelRecord;
  body: string;
  parentId?: string | null;
  attachments?: Array<{ type: string; name: string; url?: string }>;
  myMembership?: GroupMemberRecord | null;
}): Promise<RoomMessageRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in (or click Instant Guest Scholar) to send messages.');
  const sb = getSupabaseClient();

  // Auto-join open public group on first post if not yet a member
  if (params.channel.group_id !== params.group.id ||
      (params.myMembership && (params.myMembership.group_id !== params.group.id || params.myMembership.scholar_id !== me.id))) {
    throw new Error('Please reopen this room before posting.');
  }
  let role: GroupRole = params.myMembership?.role || (me.account_role === 'teacher' ? 'teacher' : 'student');
  if (!params.myMembership) {
    if (params.group.visibility === 'public' && (params.group.settings?.join_mode || 'open') === 'open') {
      const { error: joinError } = await sb.from('group_members').upsert(
        { group_id: params.group.id, scholar_id: me.id, role, status: 'active' },
        { onConflict: 'group_id,scholar_id' }
      );
      if (joinError) throw new Error(joinError.message);
    } else {
      throw new Error('Join this group first before posting.');
    }
  } else {
    if (params.myMembership.status !== 'active') {
      throw new Error(`Your membership is "${params.myMembership.status}".`);
    }
    if (params.myMembership.muted_until && new Date(params.myMembership.muted_until).getTime() > Date.now()) {
      throw new Error('You are currently muted by a group moderator.');
    }
  }

  // Enforce Group Settings (who_can_post + announcements + slow_mode_seconds)
  const who = params.group.settings?.who_can_post || 'everyone';
  const isStaff = ['owner', 'admin', 'teacher', 'moderator'].includes(role);
  const isAdminOrTeacher = ['owner', 'admin', 'teacher'].includes(role);

  if ((params.channel.kind === 'announcements' || who === 'admins_only') && !isAdminOrTeacher) {
    throw new Error('Only Owners, Admins, and Teachers can post in this channel.');
  }
  if (who === 'teachers_and_mods' && !isStaff) {
    throw new Error('Group settings restrict posting to Teachers and Moderators.');
  }

  const slowSec = Number(params.group.settings?.slow_mode_seconds || 0);
  if (slowSec > 0 && !isStaff && params.myMembership?.last_posted_at) {
    const elapsed = (Date.now() - new Date(params.myMembership.last_posted_at).getTime()) / 1000;
    if (elapsed < slowSec) {
      throw new Error(`Slow mode active: wait ${Math.ceil(slowSec - elapsed)}s before sending another message.`);
    }
  }

  const { data: msg, error } = await sb
    .from('room_messages')
    .insert({
      group_id: params.group.id,
      channel_id: params.channel.id,
      sender_id: me.id,
      sender_name: me.display_name,
      sender_role: role,
      parent_id: params.parentId || null,
      body: params.body.trim(),
      attachments: params.attachments || [],
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);

  await sb
    .from('group_members')
    .update({ last_posted_at: new Date().toISOString() })
    .eq('group_id', params.group.id)
    .eq('scholar_id', me.id);

  return msg as RoomMessageRecord;
}

export async function toggleMessageReaction(
  messageId: string,
  code: ReactionRecord['reaction_code'],
  hasMine: boolean
): Promise<void> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required.');
  const sb = getSupabaseClient();
  if (hasMine) {
    await sb
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('scholar_id', me.id)
      .eq('reaction_code', code);
  } else {
    await sb.from('message_reactions').insert({
      message_id: messageId,
      scholar_id: me.id,
      reaction_code: code,
    });
  }
}

export async function toggleMessagePin(messageId: string, currentPinned: boolean): Promise<void> {
  const sb = getSupabaseClient();
  const { error } = await sb.from('room_messages').update({ is_pinned: !currentPinned }).eq('id', messageId);
  if (error) throw new Error('Only Teachers, Moderators, and Admins can pin messages.');
}

export async function deleteRoomMessage(messageId: string): Promise<void> {
  const sb = getSupabaseClient();
  const { error } = await sb.from('room_messages').update({ is_deleted: true }).eq('id', messageId);
  if (error) throw new Error('Cannot delete this message.');
}

// --- Video Doubts & Multi-Modal Solver ---

export async function uploadDoubtVideoClip(blob: Blob, durationSec: number, retentionDays = 30): Promise<string> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required to upload a video clip.');
  if (blob.size > 5.8 * 1024 * 1024) {
    throw new Error('Video clip exceeds 5.8 MB free-tier cap. Keep clips within 60 seconds.');
  }

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not encode video clip.'));
    reader.readAsDataURL(blob);
  });

  const sb = getSupabaseClient();
  const expiresAt = new Date(Date.now() + retentionDays * 86400 * 1000).toISOString();
  const { data, error } = await sb
    .from('doubt_media_clips')
    .insert({
      owner_id: me.id,
      mime_type: blob.type || 'video/webm',
      duration_sec: Math.round(durationSec),
      size_bytes: blob.size,
      data_base64: base64,
      expires_at: expiresAt,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error(error?.message || 'Upload failed.');
  return `/api/study-rooms/clip/${data.id}`;
}

export async function listVideoDoubts(groupId: string): Promise<VideoDoubtRecord[]> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('video_doubts')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data || []) as VideoDoubtRecord[];
}

export async function createVideoDoubt(params: {
  group: StudyGroupRecord;
  title: string;
  description: string;
  subject: string;
  chapter: string;
  board: string;
  videoUrl?: string | null;
  durationSec?: number;
}): Promise<VideoDoubtRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required to post a Video Doubt.');
  const sb = getSupabaseClient();

  // Auto-enroll in open group
  if (params.group.visibility === 'public') {
    await sb.from('group_members').upsert(
      {
        group_id: params.group.id,
        scholar_id: me.id,
        role: me.account_role === 'teacher' ? 'teacher' : 'student',
        status: 'active',
      },
      { onConflict: 'group_id,scholar_id' }
    );
  }

  const retention = Number(params.group.settings?.video_retention_days || 30);
  const { data, error } = await sb
    .from('video_doubts')
    .insert({
      group_id: params.group.id,
      author_id: me.id,
      author_name: me.display_name,
      title: params.title.trim(),
      description: params.description.trim(),
      subject: params.subject.trim() || params.group.subject,
      chapter: params.chapter.trim() || 'General',
      board: params.board.trim() || params.group.board,
      video_url: params.videoUrl || null,
      video_duration_sec: Math.min(120, Math.max(0, Math.round(params.durationSec || 0))),
      expires_at: new Date(Date.now() + retention * 86400 * 1000).toISOString(),
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as VideoDoubtRecord;
}

export async function listDoubtAnswers(doubtId: string): Promise<DoubtAnswerRecord[]> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from('doubt_answers')
    .select('*')
    .eq('doubt_id', doubtId)
    .order('is_accepted', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) return [];
  return (data || []) as DoubtAnswerRecord[];
}

export async function postDoubtAnswer(params: {
  doubt: VideoDoubtRecord;
  answerType: 'text' | 'video' | 'whiteboard';
  body: string;
  videoUrl?: string | null;
  whiteboardSvg?: string | null;
  myRole?: string;
}): Promise<DoubtAnswerRecord> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required to reply to a doubt.');
  const sb = getSupabaseClient();

  const { data, error } = await sb
    .from('doubt_answers')
    .insert({
      doubt_id: params.doubt.id,
      author_id: me.id,
      author_name: me.display_name,
      author_role: params.myRole || me.account_role,
      answer_type: params.answerType,
      body: params.body.trim(),
      video_url: params.videoUrl || null,
      whiteboard_svg: params.whiteboardSvg || null,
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

  return data as DoubtAnswerRecord;
}

export async function resolveVideoDoubt(doubtId: string, acceptedAnswerId?: string): Promise<void> {
  const sb = getSupabaseClient();
  if (acceptedAnswerId) {
    await sb.from('doubt_answers').update({ is_accepted: true }).eq('id', acceptedAnswerId);
  }
  const { error } = await sb
    .from('video_doubts')
    .update({
      status: 'resolved',
      ...(acceptedAnswerId ? { accepted_answer_id: acceptedAnswerId } : {}),
    })
    .eq('id', doubtId);
  if (error) throw new Error('Only the doubt author or a Teacher/Moderator can mark it resolved.');
}

// --- Moderation Reports & Audit Logs ---

export async function submitReport(params: {
  groupId: string;
  targetType: ModerationReportRecord['target_type'];
  targetId: string;
  reason: string;
}): Promise<void> {
  const me = await fetchCurrentScholar();
  if (!me) throw new Error('Sign in required to report content.');
  const sb = getSupabaseClient();
  const { error } = await sb.from('moderation_reports').insert({
    group_id: params.groupId,
    reporter_id: me.id,
    reporter_name: me.display_name,
    target_type: params.targetType,
    target_id: params.targetId,
    reason: params.reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function listModerationReports(groupId: string): Promise<ModerationReportRecord[]> {
  const sb = getSupabaseClient();
  const { data } = await sb
    .from('moderation_reports')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(40);
  return (data || []) as ModerationReportRecord[];
}

export async function updateReportStatus(
  reportId: string,
  status: ModerationReportRecord['status'],
  note = ''
): Promise<void> {
  const sb = getSupabaseClient();
  await sb.from('moderation_reports').update({ status, resolution_note: note }).eq('id', reportId);
}

export async function listGroupAuditLogs(groupId: string): Promise<AuditLogRecord[]> {
  const sb = getSupabaseClient();
  const { data } = await sb
    .from('audit_log')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(30);
  return (data || []) as AuditLogRecord[];
}

// --- Realtime Room Channel (Broadcast + Presence + Typing + Instant Refresh) ---

export function connectStudyRoomRealtime(
  groupId: string,
  me: ScholarProfile | null,
  handlers: {
    onNewMessage?: (channelId: string) => void;
    onRefreshChannel?: () => void;
    onRefreshDoubts?: () => void;
    onRefreshGroup?: () => void;
    onTyping?: (who: string) => void;
    onPresenceSync?: (peers: OnlinePresencePeer[]) => void;
  }
): {
  channel: RealtimeChannel;
  broadcastMessage: (msg: RoomMessageRecord) => void;
  broadcastDoubtUpdate: () => void;
  broadcastGroupUpdate: () => void;
  broadcastTyping: () => void;
  disconnect: () => void;
} {
  const sb = getSupabaseClient();
  const topicName = `lyceum-study-room:${groupId}`;
  sb.getChannels().forEach(existing => {
    if (existing.topic === `realtime:${topicName}` || existing.topic === topicName) {
      sb.removeChannel(existing).catch(() => {});
    }
  });
  const presenceKey = me?.id || `anon_${Math.random().toString(36).slice(2, 8)}`;
  const channel = sb.channel(topicName, {
    config: {
      broadcast: { self: false },
      presence: { key: presenceKey },
    },
  });

  channel
    .on('broadcast', { event: 'chat_message' }, payload => {
      const channelId = payload?.payload?.channelId || payload?.payload?.msg?.channel_id;
      if (channelId) handlers.onNewMessage?.(String(channelId));
      else handlers.onRefreshChannel?.();
    })
    .on('broadcast', { event: 'channel_refresh' }, () => handlers.onRefreshChannel?.())
    .on('broadcast', { event: 'doubt_refresh' }, () => handlers.onRefreshDoubts?.())
    .on('broadcast', { event: 'group_refresh' }, () => handlers.onRefreshGroup?.())
    .on('broadcast', { event: 'typing' }, payload => {
      if (payload?.payload?.name) handlers.onTyping?.(String(payload.payload.name));
    })
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const peers: OnlinePresencePeer[] = [];
      Object.values(state).forEach((entries: any) => {
        if (Array.isArray(entries) && entries[0]) {
          peers.push({
            scholarId: String(entries[0].scholarId || ''),
            displayName: String(entries[0].displayName || 'Scholar'),
            role: String(entries[0].role || 'student'),
            onlineAt: String(entries[0].onlineAt || ''),
          });
        }
      });
      handlers.onPresenceSync?.(peers);
    })
    .subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        handlers.onRefreshChannel?.();
        await channel.track({
          scholarId: me?.id || presenceKey,
          displayName: me?.display_name || 'Guest Scholar',
          role: me?.account_role || 'student',
          onlineAt: new Date().toISOString(),
        });
      }
    });

  let lastTyping = 0;
  return {
    channel,
    broadcastMessage: (msg: RoomMessageRecord) => {
      channel.send({ type: 'broadcast', event: 'chat_message', payload: { channelId: msg.channel_id } }).catch(() => {});
    },
    broadcastDoubtUpdate: () => {
      channel.send({ type: 'broadcast', event: 'doubt_refresh', payload: {} }).catch(() => {});
    },
    broadcastGroupUpdate: () => {
      channel.send({ type: 'broadcast', event: 'group_refresh', payload: {} }).catch(() => {});
    },
    broadcastTyping: () => {
      if (!me || Date.now() - lastTyping < 1200) return;
      lastTyping = Date.now();
      channel.send({ type: 'broadcast', event: 'typing', payload: { name: me.display_name } }).catch(() => {});
    },
    disconnect: () => {
      sb.removeChannel(channel).catch(() => {});
    },
  };
}
