'use client';

import React, { useEffect, useState } from 'react';
import {
  createInstitute,
  listGroupAuditLogs,
  listModerationReports,
  moderateGroupMember,
  submitReport,
  updateGroupSettings,
  updateReportStatus,
  type AuditLogRecord,
  type GroupMemberRecord,
  type GroupRole,
  type GroupSettingsConfig,
  type InstituteRecord,
  type ModerationReportRecord,
  type ScholarProfile,
  type StudyGroupRecord,
} from '../../lib/supabaseStudyRooms';

interface Props {
  group: StudyGroupRecord;
  me: ScholarProfile | null;
  myRole: GroupRole | null;
  members: GroupMemberRecord[];
  institutes: InstituteRecord[];
  onGroupUpdated: (updated: StudyGroupRecord) => void;
  onRefreshMembers: () => void;
  onInstituteCreated: (inst: InstituteRecord) => void;
}

const DEFAULT_SETTINGS: GroupSettingsConfig = {
  join_mode: 'open',
  who_can_post: 'everyone',
  who_can_post_doubts: 'everyone',
  who_can_start_live: 'teachers_and_mods',
  who_can_invite: 'everyone',
  slow_mode_seconds: 0,
  video_retention_days: 30,
  minor_safe_filter: true,
  parent_digest_visible: true,
};

export default function GroupSettingsAndModeration({
  group,
  me,
  myRole,
  members,
  institutes,
  onGroupUpdated,
  onRefreshMembers,
  onInstituteCreated,
}: Props) {
  const [subTab, setSubTab] = useState<'settings' | 'roster' | 'institutes' | 'reports' | 'audit'>('settings');
  const [cfg, setCfg] = useState<GroupSettingsConfig>({
    ...DEFAULT_SETTINGS,
    ...(group.settings || {}),
  });
  const [visibility, setVisibility] = useState<StudyGroupRecord['visibility']>(group.visibility);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  // Institute creation
  const [instName, setInstName] = useState('');
  const [instTagline, setInstTagline] = useState('');
  const [instCountry, setInstCountry] = useState('India');
  const [instBoard, setInstBoard] = useState('CBSE / JEE / NEET');

  // Reports & Audit
  const [reports, setReports] = useState<ModerationReportRecord[]>([]);
  const [audits, setAudits] = useState<AuditLogRecord[]>([]);
  const [reportReason, setReportReason] = useState('');

  const canManageSettings = myRole === 'owner' || myRole === 'admin';
  const canModerate = myRole === 'owner' || myRole === 'admin' || myRole === 'moderator' || myRole === 'teacher';

  useEffect(() => {
    setCfg({
      ...DEFAULT_SETTINGS,
      ...(group.settings || {}),
    });
    setVisibility(group.visibility);
  }, [group.id, group.settings, group.visibility]);

  useEffect(() => {
    if (subTab === 'reports') {
      listModerationReports(group.id).then(setReports);
    } else if (subTab === 'audit') {
      listGroupAuditLogs(group.id).then(setAudits);
    }
  }, [subTab, group.id]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const updated = await updateGroupSettings(group.id, cfg, visibility);
      onGroupUpdated(updated);
      setNotice('Group governance & safety settings saved to database.');
    } catch (err: any) {
      setNotice(err?.message || 'Unable to update settings.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleOrMod(
    scholarId: string,
    opts: { role?: GroupRole; status?: 'active' | 'pending' | 'banned'; muteMinutes?: number | null }
  ) {
    setBusy(true);
    setNotice('');
    try {
      await moderateGroupMember(group.id, scholarId, opts);
      onRefreshMembers();
      setNotice('Member permissions updated.');
    } catch (err: any) {
      setNotice(err?.message || 'Action requires Moderator or Admin role.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateInstitute(e: React.FormEvent) {
    e.preventDefault();
    if (!instName.trim()) return;
    setBusy(true);
    setNotice('');
    try {
      const created = await createInstitute({
        name: instName,
        tagline: instTagline || 'Verified Academic Study Batches on Lyceum OS',
        country: instCountry,
        board: instBoard,
      });
      onInstituteCreated(created);
      setInstName('');
      setInstTagline('');
      setNotice(`Institute "${created.name}" registered.`);
    } catch (err: any) {
      setNotice(err?.message || 'Sign in required to create an Institute.');
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setBusy(true);
    try {
      await submitReport({
        groupId: group.id,
        targetType: 'member',
        targetId: group.id,
        reason: reportReason,
      });
      setReportReason('');
      const next = await listModerationReports(group.id);
      setReports(next);
      setNotice('Safety report submitted to group moderators.');
    } catch (err: any) {
      setNotice(err?.message || 'Sign in required to submit a report.');
    } finally {
      setBusy(false);
    }
  }

  function exportGroupGovernanceJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      group,
      membersCount: members.length,
      members: members.map(m => ({
        scholarId: m.scholar_id,
        name: m.scholar_profiles?.display_name || m.scholar_id.slice(0, 8),
        role: m.role,
        status: m.status,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-group-${group.invite_code.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Sub-navigation */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {(
          [
            ['settings', 'Group Settings'],
            ['roster', `Members (${members.length})`],
            ['institutes', `Institutes (${institutes.length})`],
            ['reports', 'Moderation'],
            ['audit', 'Audit Log'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-testid={`group-gov-tab-${id}`}
            className={subTab === id ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ padding: '5px 10px', fontSize: 11.5 }}
            onClick={() => {
              setSubTab(id);
              setNotice('');
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          data-testid="group-settings-notice"
          style={{
            padding: '8px 10px',
            borderRadius: 8,
            fontSize: 12,
            border: '1px solid var(--ly-color-border-strong)',
            background: 'var(--ly-color-surface-inset)',
            color: 'var(--ly-color-text-secondary)',
          }}
        >
          {notice}
        </div>
      )}

      {/* 1. GRANULAR GROUP SETTINGS MATRIX */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              padding: '9px 11px',
              borderRadius: 9,
              background: 'var(--ly-color-surface-inset)',
              border: '1px solid var(--ly-color-border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11.5 }}>
              <strong>Your Role:</strong>{' '}
              <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                {myRole || 'viewer'}
              </span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
              {canManageSettings ? 'Full Owner/Admin Edit Access' : 'Read-Only Governance View'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 9 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span>Room Visibility</span>
              <select
                className="select"
                disabled={!canManageSettings}
                value={visibility}
                onChange={e => setVisibility(e.target.value as StudyGroupRecord['visibility'])}
              >
                <option value="public">Public Directory (Discoverable)</option>
                <option value="invite_only">Private Invite Code Only</option>
                <option value="approval_required">Institute Approval Required</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span>Join Policy</span>
              <select
                className="select"
                data-testid="setting-join-mode"
                disabled={!canManageSettings}
                value={cfg.join_mode}
                onChange={e => setCfg({ ...cfg, join_mode: e.target.value as GroupSettingsConfig['join_mode'] })}
              >
                <option value="open">Open Join</option>
                <option value="invite_code">Invite Code Required ({group.invite_code})</option>
                <option value="approval_required">Pending Teacher/Admin Approval</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span>Who Can Post Chat Messages</span>
              <select
                className="select"
                data-testid="setting-who-can-post"
                disabled={!canManageSettings}
                value={cfg.who_can_post}
                onChange={e => setCfg({ ...cfg, who_can_post: e.target.value as GroupSettingsConfig['who_can_post'] })}
              >
                <option value="everyone">All Active Members</option>
                <option value="teachers_and_mods">Teachers &amp; Moderators Only</option>
                <option value="admins_only">Institute Admins &amp; Owners Only</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span>Who Can Record &amp; Post Video Doubts</span>
              <select
                className="select"
                disabled={!canManageSettings}
                value={cfg.who_can_post_doubts}
                onChange={e =>
                  setCfg({ ...cfg, who_can_post_doubts: e.target.value as GroupSettingsConfig['who_can_post_doubts'] })
                }
              >
                <option value="everyone">All Active Students &amp; Teachers</option>
                <option value="verified_members">Verified Batch Members Only</option>
                <option value="teachers_only">Teachers Only</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              <span>Who Can Start Live WebRTC Room</span>
              <select
                className="select"
                disabled={!canManageSettings}
                value={cfg.who_can_start_live}
                onChange={e =>
                  setCfg({ ...cfg, who_can_start_live: e.target.value as GroupSettingsConfig['who_can_start_live'] })
                }
              >
                <option value="everyone">Any Group Member (Peer Study Room)</option>
                <option value="teachers_and_mods">Teachers &amp; Moderators Only</option>
                <option value="admins_only">Owners &amp; Admins Only</option>
              </select>
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Slow Mode Cooldown</span>
                <select
                  className="select"
                  data-testid="setting-slow-mode"
                  disabled={!canManageSettings}
                  value={cfg.slow_mode_seconds}
                  onChange={e => setCfg({ ...cfg, slow_mode_seconds: Number(e.target.value) })}
                >
                  <option value={0}>Off (Instant)</option>
                  <option value={5}>5 seconds</option>
                  <option value={15}>15 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={60}>60 seconds</option>
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                <span>Video Clip Retention</span>
                <select
                  className="select"
                  disabled={!canManageSettings}
                  value={cfg.video_retention_days}
                  onChange={e => setCfg({ ...cfg, video_retention_days: Number(e.target.value) })}
                >
                  <option value={14}>14 days</option>
                  <option value={30}>30 days</option>
                  <option value={90}>90 days</option>
                </select>
              </label>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: canManageSettings ? 'pointer' : 'default' }}>
              <input
                type="checkbox"
                disabled={!canManageSettings}
                checked={Boolean(cfg.minor_safe_filter)}
                onChange={e => setCfg({ ...cfg, minor_safe_filter: e.target.checked })}
              />
              <span>Enforce Under-18 Minor Safety Shield &amp; Academic Conduct Filter</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: canManageSettings ? 'pointer' : 'default' }}>
              <input
                type="checkbox"
                disabled={!canManageSettings}
                checked={Boolean(cfg.parent_digest_visible)}
                onChange={e => setCfg({ ...cfg, parent_digest_visible: e.target.checked })}
              />
              <span>Include Batch Participation Summary in Parent Transparency Digest</span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
            {canManageSettings && (
              <button
                type="submit"
                data-testid="save-group-settings-btn"
                className="btn btn-primary"
                disabled={busy}
                style={{ padding: '7px 14px', fontSize: 12 }}
              >
                {busy ? 'Saving...' : 'Save Group Settings'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '7px 12px', fontSize: 11.5 }}
              onClick={exportGroupGovernanceJson}
            >
              Export Group JSON
            </button>
          </div>
        </form>
      )}

      {/* 2. MEMBER ROSTER, RBAC ROLES & MUTE/BAN */}
      {subTab === 'roster' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
          {members.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)', padding: 10 }}>
              No members enrolled yet. Post a message or click Join Room to become an active member.
            </div>
          )}
          {members.map(m => {
            const dname = m.scholar_profiles?.display_name || `Scholar ${m.scholar_id.slice(0, 6)}`;
            const uname = m.scholar_profiles?.username || m.scholar_id.slice(0, 8);
            const isMuted = Boolean(m.muted_until && new Date(m.muted_until).getTime() > Date.now());
            const isSelf = me?.id === m.scholar_id;
            return (
              <div
                key={m.scholar_id}
                style={{
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div>
                    <strong style={{ fontSize: 12.5 }}>{dname}</strong>{' '}
                    <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
                      @{uname}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                      {m.role}
                    </span>
                    {m.status !== 'active' && (
                      <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                        {m.status}
                      </span>
                    )}
                    {isMuted && (
                      <span className="badge" style={{ fontSize: 9.5 }}>
                        MUTED
                      </span>
                    )}
                  </div>
                </div>

                {canModerate && !isSelf && m.role !== 'owner' && (
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                    {canManageSettings && (
                      <select
                        className="select"
                        style={{ fontSize: 11, padding: '3px 7px', width: 'auto' }}
                        value={m.role}
                        onChange={e => handleRoleOrMod(m.scholar_id, { role: e.target.value as GroupRole })}
                      >
                        <option value="student">Student</option>
                        <option value="moderator">Moderator</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    )}
                    {m.status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '3px 8px', fontSize: 10.5 }}
                        onClick={() => handleRoleOrMod(m.scholar_id, { status: 'active' })}
                      >
                        Approve Join
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '3px 8px', fontSize: 10.5 }}
                      onClick={() => handleRoleOrMod(m.scholar_id, { muteMinutes: isMuted ? null : 15 })}
                    >
                      {isMuted ? 'Unmute' : 'Mute 15m'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '3px 8px', fontSize: 10.5 }}
                      onClick={() =>
                        handleRoleOrMod(m.scholar_id, { status: m.status === 'banned' ? 'active' : 'banned' })
                      }
                    >
                      {m.status === 'banned' ? 'Restore' : 'Ban'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. INSTITUTES & ORG REGISTRY */}
      {subTab === 'institutes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
            {institutes.map(inst => (
              <div
                key={inst.id}
                style={{
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 12.5 }}>{inst.name}</strong>
                  <span className="badge" style={{ fontSize: 9 }}>
                    {inst.verified_tier === 'verified_institute' ? 'VERIFIED ORG' : 'INSTITUTE'}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)', marginTop: 2 }}>{inst.tagline}</div>
                <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', marginTop: 4 }}>
                  {inst.country} · {inst.board}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateInstitute}
            style={{
              padding: 11,
              borderRadius: 10,
              border: '1px solid var(--ly-color-border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              REGISTER NEW SCHOOL / COACHING INSTITUTE
            </div>
            <input
              className="input"
              style={{ fontSize: 12, padding: '6px 9px' }}
              value={instName}
              onChange={e => setInstName(e.target.value)}
              placeholder="Institute / Academy Name"
              required
            />
            <input
              className="input"
              style={{ fontSize: 12, padding: '6px 9px' }}
              value={instTagline}
              onChange={e => setInstTagline(e.target.value)}
              placeholder="Department or Academic Mission"
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <input
                className="input"
                style={{ fontSize: 11.5, padding: '6px 9px' }}
                value={instCountry}
                onChange={e => setInstCountry(e.target.value)}
                placeholder="Country"
              />
              <input
                className="input"
                style={{ fontSize: 11.5, padding: '6px 9px' }}
                value={instBoard}
                onChange={e => setInstBoard(e.target.value)}
                placeholder="Boards / Exams"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy} style={{ padding: '7px 12px', fontSize: 11.5 }}>
              + Register Institute
            </button>
          </form>
        </div>
      )}

      {/* 4. MODERATION & SAFETY REPORTS */}
      {subTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <form onSubmit={handleQuickReport} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              FLAG CONDUCT OR SAFETY ISSUE
            </div>
            <input
              className="input"
              style={{ fontSize: 12, padding: '7px 9px' }}
              value={reportReason}
              onChange={e => setReportReason(e.target.value)}
              placeholder="Describe spam, off-topic content, or safety concern..."
              required
            />
            <button type="submit" className="btn btn-ghost" disabled={busy} style={{ padding: '6px 10px', fontSize: 11.5 }}>
              Submit Safety Report
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 280, overflowY: 'auto' }}>
            {reports.length === 0 && (
              <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
                Zero open safety reports in this room.
              </div>
            )}
            {reports.map(r => (
              <div
                key={r.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <strong>{r.reporter_name}</strong>
                  <span className="badge" style={{ fontSize: 9, textTransform: 'uppercase' }}>
                    {r.status}
                  </span>
                </div>
                <div style={{ fontSize: 12 }}>{r.reason}</div>
                {canModerate && r.status === 'open' && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '3px 8px', fontSize: 10.5 }}
                      onClick={async () => {
                        await updateReportStatus(r.id, 'actioned', 'Reviewed by moderator');
                        setReports(await listModerationReports(group.id));
                      }}
                    >
                      Mark Actioned
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '3px 8px', fontSize: 10.5 }}
                      onClick={async () => {
                        await updateReportStatus(r.id, 'dismissed');
                        setReports(await listModerationReports(group.id));
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. IMMUTABLE GOVERNANCE AUDIT LOG */}
      {subTab === 'audit' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 360, overflowY: 'auto' }}>
          {audits.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>No governance changes logged yet.</div>
          )}
          {audits.map(a => (
            <div
              key={a.id}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                background: 'var(--ly-color-surface-inset)',
                border: '1px solid var(--ly-color-border-subtle)',
                fontSize: 11.5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--ly-font-family-mono)', fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>
                <span>{a.action}</span>
                <span>{new Date(a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div style={{ marginTop: 3 }}>
                <strong>{a.actor_name}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
