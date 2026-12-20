'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ensureQuickGuestScholar,
  fetchCurrentScholar,
  listDoubtAnswers,
  type DoubtAnswerRecord,
  type VideoDoubtRecord,
} from '../../lib/supabaseStudyRooms';
import {
  acceptGlobalDoubtSolution,
  compressAndUploadChatMedia,
  computeRankProgress,
  listDiscoverScholars,
  listGlobalWorldDoubts,
  publishGlobalWorldDoubt,
  solveGlobalWorldDoubt,
  type ExtendedScholarProfile,
} from '../../lib/supabaseMultiplayer';
import { RankCrestSvg } from '../../components/multiplayer/RankCrestSvg';
import { logStudyActivity } from '../../lib/masteryStore';

const SUBJECTS = ['All', 'Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science'];

export default function GlobalDoubtWorldPage() {
  const [me, setMe] = useState<ExtendedScholarProfile | null>(null);
  const [doubts, setDoubts] = useState<
    Array<VideoDoubtRecord & { bounty_rp?: number; image_url?: string | null; author_rank?: string }>
  >([]);
  const [leaderboard, setLeaderboard] = useState<ExtendedScholarProfile[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'answered' | 'resolved'>('all');
  const [expandedDoubtId, setExpandedDoubtId] = useState<string | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<string, DoubtAnswerRecord[]>>({});

  // Post Doubt Composer
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [chapter, setChapter] = useState('');
  const [board, setBoard] = useState('Global · JEE / IB / AP / CBSE');
  const [bountyRp, setBountyRp] = useState(120);
  const [description, setDescription] = useState('');
  const [attachedMedia, setAttachedMedia] = useState<{ url: string; kind: 'photo' | 'video' | 'voice' } | null>(null);

  // Solve Doubt Composer
  const [solutionText, setSolutionText] = useState('');
  const [solutionMedia, setSolutionMedia] = useState<{ url: string; kind: 'photo' | 'video' | 'voice' } | null>(null);

  const [busy, setBusy] = useState(false);
  const [rpBanner, setRpBanner] = useState('');

  const postFileRef = useRef<HTMLInputElement | null>(null);
  const solveFileRef = useRef<HTMLInputElement | null>(null);

  async function refreshArena(subj = subjectFilter, st = statusFilter) {
    const [scholar, dList, topRankers] = await Promise.all([
      fetchCurrentScholar(),
      listGlobalWorldDoubts(subj, st),
      listDiscoverScholars('', 15),
    ]);
    setMe(scholar as ExtendedScholarProfile | null);
    setDoubts(dList);
    setLeaderboard(topRankers);
    if (dList.length > 0 && !expandedDoubtId) {
      setExpandedDoubtId(dList[0].id);
      const ans = await listDoubtAnswers(dList[0].id);
      setAnswersMap(prev => ({ ...prev, [dList[0].id]: ans }));
    }
  }

  useEffect(() => {
    refreshArena(subjectFilter, statusFilter);
  }, [subjectFilter, statusFilter]);

  useEffect(() => {
    if (!expandedDoubtId) return;
    listDoubtAnswers(expandedDoubtId).then(ans => {
      setAnswersMap(prev => ({ ...prev, [expandedDoubtId]: ans }));
    });
  }, [expandedDoubtId]);

  const myRank = useMemo(() => computeRankProgress(me?.rp_points ?? 150), [me?.rp_points]);

  async function ensureScholar(): Promise<ExtendedScholarProfile> {
    if (me) return me;
    const g = (await ensureQuickGuestScholar()) as ExtendedScholarProfile;
    setMe(g);
    return g;
  }

  async function handleAttachFile(
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'post' | 'solve'
  ) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    try {
      await ensureScholar();
      const uploaded = await compressAndUploadChatMedia(f);
      if (target === 'post') setAttachedMedia(uploaded);
      else setSolutionMedia(uploaded);
    } catch (err: any) {
      setRpBanner(err?.message || 'Attachment upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishWorldDoubt(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setBusy(true);
    setRpBanner('');
    try {
      await ensureScholar();
      const created = await publishGlobalWorldDoubt({
        title,
        description,
        subject,
        chapter: chapter || 'Core Chapter',
        board,
        bountyRp,
        imageUrl: attachedMedia?.kind === 'photo' ? attachedMedia.url : null,
        videoUrl: attachedMedia?.kind === 'video' ? attachedMedia.url : null,
      });
      setTitle('');
      setChapter('');
      setDescription('');
      setAttachedMedia(null);
      setComposerOpen(false);
      setRpBanner(`+15 WORLD RANK RP EARNED! Your doubt "${created.title}" is now live globally.`);
      logStudyActivity('Video Doubts', `Posted World Doubt: ${created.title.slice(0, 28)}`, 3);
      await refreshArena();
    } catch (err: any) {
      setRpBanner(err?.message || 'Could not post doubt.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSolveDoubt(
    e: React.FormEvent,
    doubt: VideoDoubtRecord & { bounty_rp?: number }
  ) {
    e.preventDefault();
    if (!solutionText.trim()) return;
    setBusy(true);
    setRpBanner('');
    try {
      await ensureScholar();
      const { answer, awardedRp, newTier } = await solveGlobalWorldDoubt({
        doubt,
        body: solutionText,
        answerType: solutionMedia?.kind === 'video' ? 'video' : 'text',
        imageUrl: solutionMedia?.kind === 'photo' ? solutionMedia.url : null,
        videoUrl: solutionMedia?.kind === 'video' ? solutionMedia.url : null,
      });
      setAnswersMap(prev => ({
        ...prev,
        [doubt.id]: [...(prev[doubt.id] || []), answer],
      }));
      setSolutionText('');
      setSolutionMedia(null);
      setRpBanner(
        awardedRp > 0
          ? `+${awardedRp} WORLD RANK RP EARNED! Current Rank: ${newTier || myRank.label}. If accepted as MVP, you earn +${doubt.bounty_rp || 120} Bonus RP!`
          : 'Solution posted cleanly to Global Doubt World!'
      );
      logStudyActivity('Doubt Clinic', `Cleared Global Doubt (+${awardedRp} RP)`, 4);
      await refreshArena();
    } catch (err: any) {
      setRpBanner(err?.message || 'Unable to submit solution.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* PUBG-STYLE WORLD RANK & DOUBT ARENA HUD */}
      <section className="card" style={{ padding: '20px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ maxWidth: 650 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            GLOBAL DOUBT WORLD · SEASON 01 COMPETITIVE RANK ARENA
          </div>
          <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '5px 0 6px', letterSpacing: '-0.02em' }}>
            Clear Doubts Worldwide. Climb from Bronze to Conqueror.
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
            Anyone in the world can post or solve doubts here — no mutual-follow required. Earn <strong>+45 RP</strong> per solution, <strong>+90 to +150 RP</strong> for an accepted solution.
          </p>
        </div>

        {/* Personal Live Rank Badge Box */}
        <div
          style={{
            minWidth: 250,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'var(--ly-color-surface-inset)',
            border: '1.5px solid var(--ly-color-border-strong)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <RankCrestSvg rp={myRank.rp} size={50} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              {me ? `@${me.username}` : 'GUEST RANK PREVIEW'}
            </div>
            <strong data-testid="my-world-rank-tier" style={{ fontSize: 16, fontFamily: 'var(--ly-font-family-mono)' }}>
              {myRank.label} · {myRank.rp} RP
            </strong>
            <div style={{ height: 5, borderRadius: 999, background: 'var(--ly-color-bg-canvas)', overflow: 'hidden', marginTop: 5 }}>
              <div style={{ width: `${myRank.pctToNext}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
            </div>
            <div style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', marginTop: 3 }}>
              Next: {myRank.nextLabel} ({myRank.nextAtRp} RP)
            </div>
          </div>
        </div>
      </section>

      {rpBanner && (
        <div
          data-testid="doubt-world-rp-banner"
          className="card"
          style={{
            padding: '11px 16px',
            fontSize: 13,
            fontWeight: 600,
            border: '1.5px solid var(--ly-color-text-primary)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span>{rpBanner}</span>
          <button type="button" className="btn btn-ghost" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setRpBanner('')}>
            Dismiss
          </button>
        </div>
      )}

      {/* MAIN 2-COLUMN GRID: LEFT = GLOBAL DOUBT FEED | RIGHT = CONQUEROR WORLD LEADERBOARD */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.75fr) minmax(280px, 1fr)', gap: 14, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Filter + Post Global Doubt Bar */}
          <div className="card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {SUBJECTS.map(s => (
                <button
                  key={s}
                  type="button"
                  className={subjectFilter === s ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => setSubjectFilter(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="open-world-doubt-btn"
              className="btn btn-primary"
              style={{ padding: '7px 14px', fontSize: 12 }}
              onClick={() => setComposerOpen(v => !v)}
            >
              {composerOpen ? 'Close Composer' : '+ Post Global Doubt (+15 RP)'}
            </button>
          </div>

          {/* Status Sub-filter */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['all', 'open', 'answered', 'resolved'] as const).map(st => (
              <button
                key={st}
                type="button"
                className={statusFilter === st ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '4px 11px', fontSize: 11, textTransform: 'uppercase' }}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>

          {/* POST GLOBAL DOUBT COMPOSER */}
          {composerOpen && (
            <form
              onSubmit={handlePublishWorldDoubt}
              className="card"
              style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, border: '1.5px solid var(--ly-color-border-strong)' }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                ASK THE ENTIRE WORLD · SET AN MVP RANK BOUNTY
              </div>
              <input
                className="input"
                data-testid="world-doubt-title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Exact doubt headline (e.g. How to choose Gaussian surface for non-uniform cylinder?)"
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                <select className="select" value={subject} onChange={e => setSubject(e.target.value)}>
                  {SUBJECTS.filter(s => s !== 'All').map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  value={chapter}
                  onChange={e => setChapter(e.target.value)}
                  placeholder="Chapter (e.g. Electrostatics)"
                />
                <select className="select" value={bountyRp} onChange={e => setBountyRp(Number(e.target.value))}>
                  <option value={60}>+60 RP MVP Bounty</option>
                  <option value={90}>+90 RP MVP Bounty</option>
                  <option value={120}>+120 RP MVP Bounty</option>
                  <option value={150}>+150 RP Olympiad Bounty</option>
                </select>
              </div>
              <textarea
                className="input"
                data-testid="world-doubt-desc"
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Show your attempted working steps so top rankers can pinpoint the exact conceptual gap..."
                required
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <input
                    ref={postFileRef}
                    type="file"
                    accept="image/*,video/*"
                    style={{ display: 'none' }}
                    onChange={e => handleAttachFile(e, 'post')}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '6px 12px', fontSize: 11.5 }}
                    onClick={() => postFileRef.current?.click()}
                  >
                    {attachedMedia ? `Attached ${attachedMedia.kind.toUpperCase()}` : 'Attach Notebook Photo / 60s Clip'}
                  </button>
                </div>
                <button
                  type="submit"
                  data-testid="submit-world-doubt-btn"
                  className="btn btn-primary"
                  disabled={busy}
                  style={{ padding: '8px 18px', fontSize: 12.5 }}
                >
                  {busy ? 'Publishing...' : 'Publish to Global Doubt World (+15 RP)'}
                </button>
              </div>
            </form>
          )}

          {/* GLOBAL DOUBT CARDS */}
          {doubts.map(d => {
            const expanded = expandedDoubtId === d.id;
            const answers = answersMap[d.id] || [];
            const canAccept = me && d.author_id === me.id;

            return (
              <article
                key={d.id}
                className="card"
                style={{
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  border: expanded ? '1.5px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span
                      className="badge"
                      style={{
                        fontSize: 10,
                        textTransform: 'uppercase',
                        background: d.status === 'resolved' ? 'var(--ly-color-primary-base)' : undefined,
                        color: d.status === 'resolved' ? 'var(--ly-color-primary-contrast)' : undefined,
                      }}
                    >
                      {d.status}
                    </span>
                    <span className="badge" style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)' }}>
                      +{d.bounty_rp || 120} RP MVP BOUNTY
                    </span>
                    <span className="badge" style={{ fontSize: 10 }}>
                      {d.subject} · {d.chapter}
                    </span>
                  </div>
                  <span style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {d.author_name} [{d.author_rank || 'SCHOLAR'}]
                  </span>
                </div>

                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, lineHeight: 1.35 }}>{d.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)', whiteSpace: 'pre-wrap' }}>
                  {d.description}
                </p>

                {(d as any).image_url && (
                  <img
                    src={(d as any).image_url}
                    alt={d.title}
                    style={{ maxWidth: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 10 }}
                  />
                )}
                {d.video_url && (
                  <video src={d.video_url} controls playsInline style={{ width: '100%', maxHeight: 260, borderRadius: 10 }} />
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 4 } as any}>
                  <button
                    type="button"
                    className={expanded ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ padding: '6px 13px', fontSize: 12 }}
                    onClick={() => setExpandedDoubtId(expanded ? null : d.id)}
                  >
                    {expanded
                      ? `Hide Solutions (${d.answers_count || answers.length})`
                      : `Solve & Earn +45 RP (${d.answers_count || answers.length} solutions)`}
                  </button>
                  <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>{d.board}</span>
                </div>

                {expanded && (
                  <div style={{ marginTop: 6, paddingTop: 12, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {answers.map(a => (
                      <div
                        key={a.id}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: 'var(--ly-color-surface-inset)',
                          border: a.is_accepted ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <strong style={{ fontSize: 12.5 }}>{a.author_name}</strong>
                            <span className="badge" style={{ fontSize: 9.5, fontFamily: 'var(--ly-font-family-mono)' }}>
                              {(a as any).author_rank || 'SOLVER'}
                            </span>
                            {a.is_accepted && (
                              <span
                                className="badge"
                                style={{
                                  fontSize: 9.5,
                                  background: 'var(--ly-color-primary-base)',
                                  color: 'var(--ly-color-primary-contrast)',
                                }}
                              >
                                MVP ACCEPTED (+{d.bounty_rp || 120} RP)
                              </span>
                            )}
                          </div>
                          {canAccept && a.author_id && a.author_id !== me.id && d.status !== 'resolved' && !a.is_accepted && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '4px 10px', fontSize: 11 }}
                              onClick={async () => {
                                try {
                                  const points = await acceptGlobalDoubtSolution(d, a);
                                  setRpBanner(points ? 'Solution accepted. +' + points + ' RP to ' + a.author_name : 'Solution accepted. No new points confirmed.');
                                } catch (e) {
                                  setRpBanner(e instanceof Error ? e.message : 'Could not accept this answer.');
                                }
                                const freshAns = await listDoubtAnswers(d.id);
                                setAnswersMap(prev => ({ ...prev, [d.id]: freshAns }));
                                refreshArena();
                              }}
                            >
                              Accept MVP Solution (+{d.bounty_rp || 120} RP)
                            </button>
                          )}
                        </div>
                        <div style={{ fontSize: 13, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{a.body}</div>
                        {(a as any).image_url && (
                          <img src={(a as any).image_url} alt="Solution diagram" style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 8 }} />
                        )}
                        {a.video_url && (
                          <video src={a.video_url} controls playsInline style={{ width: '100%', maxHeight: 220, borderRadius: 8 }} />
                        )}
                      </div>
                    ))}

                    <form onSubmit={e => handleSolveDoubt(e, d)} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <textarea
                        className="input"
                        data-testid={`world-solve-input-${d.id}`}
                        rows={3}
                        value={solutionText}
                        onChange={e => setSolutionText(e.target.value)}
                        placeholder="Write a clear step-by-step derivation or explanation to earn +45 World Rank RP..."
                        required
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <input
                            ref={solveFileRef}
                            type="file"
                            accept="image/*,video/*"
                            style={{ display: 'none' }}
                            onChange={e => handleAttachFile(e, 'solve')}
                          />
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: '5px 11px', fontSize: 11.5 }}
                            onClick={() => solveFileRef.current?.click()}
                          >
                            {solutionMedia ? `Attached ${solutionMedia.kind.toUpperCase()}` : 'Attach Photo / Video Walkthrough'}
                          </button>
                        </div>
                        <button
                          type="submit"
                          data-testid={`world-solve-submit-${d.id}`}
                          className="btn btn-primary"
                          disabled={busy}
                          style={{ padding: '7px 16px', fontSize: 12 }}
                        >
                          {busy ? 'Submitting...' : 'Submit Solution (+45 RP)'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* RIGHT SIDEBAR: WORLD CONQUEROR LEADERBOARD & ROYAL PASS MISSIONS */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                WORLD CONQUEROR LEADERBOARD
              </span>
              <Link href="/profile" style={{ fontSize: 11, color: 'var(--ly-color-text-secondary)' }}>
                My Profile
              </Link>
            </div>

            {leaderboard.slice(0, 10).map((sc, idx) => (
              <Link
                key={sc.id}
                href={`/profile/${encodeURIComponent(sc.username)}`}
                style={{
                  padding: '9px 11px',
                  borderRadius: 10,
                  background: idx === 0 ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                  border: idx === 0 ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span style={{ width: 22, fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, fontWeight: 800 }}>
                  #{idx + 1}
                </span>
                <RankCrestSvg rp={sc.rp_points || 150} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 12.5, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {sc.display_name}
                  </strong>
                  <span style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {sc.rank_tier || 'BRONZE IV'} · {sc.doubts_solved_count || 0} clears
                  </span>
                </div>
                <strong style={{ fontSize: 12, fontFamily: 'var(--ly-font-family-mono)' }}>
                  {sc.rp_points || 150}
                </strong>
              </Link>
            ))}
          </section>

          <section className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              DAILY RANK-UP MISSIONS
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
              1. Solve 2 global doubts in Doubt World (<strong>+90 RP</strong>)
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
              2. Review a related lesson before answering.
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
              3. Earn 1 MVP Accepted Solution badge (<strong>+120 RP</strong>)
            </div>
            <Link href="/video-lectures" className="btn btn-ghost" style={{ marginTop: 4, padding: '8px 12px', fontSize: 12, textDecoration: 'none', textAlign: 'center' }}>
              Browse lectures
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
