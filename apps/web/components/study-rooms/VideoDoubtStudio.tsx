'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  createVideoDoubt,
  listDoubtAnswers,
  listVideoDoubts,
  postDoubtAnswer,
  resolveVideoDoubt,
  submitReport,
  uploadDoubtVideoClip,
  type DoubtAnswerRecord,
  type GroupRole,
  type ScholarProfile,
  type StudyGroupRecord,
  type VideoDoubtRecord,
} from '../../lib/supabaseStudyRooms';
import { logStudyActivity } from '../../lib/masteryStore';

interface Props {
  group: StudyGroupRecord;
  me: ScholarProfile | null;
  myRole: GroupRole | null;
  refreshSignal: number;
  onDoubtMutated: () => void;
  onRequireGuestOrAuth: () => Promise<ScholarProfile | null>;
}

const MAX_DOUBT_SECONDS = 60;

export default function VideoDoubtStudio({
  group,
  me,
  myRole,
  refreshSignal,
  onDoubtMutated,
  onRequireGuestOrAuth,
}: Props) {
  const [doubts, setDoubts] = useState<VideoDoubtRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'open' | 'answered' | 'resolved'>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeDoubtId, setActiveDoubtId] = useState<string | null>(null);
  const [answersByDoubt, setAnswersByDoubt] = useState<Record<string, DoubtAnswerRecord[]>>({});

  // New Doubt Form + 60s MediaRecorder
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [description, setDescription] = useState('');
  const [captureSource, setCaptureSource] = useState<'camera' | 'screen' | 'upload' | 'none'>('camera');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  // Multi-Modal Reply Form (Text | 60s Video Reply | Whiteboard Sketch)
  const [replyMode, setReplyMode] = useState<'text' | 'video' | 'whiteboard'>('text');
  const [replyBody, setReplyBody] = useState('');
  const [replyRecording, setReplyRecording] = useState(false);
  const [replyBlob, setReplyBlob] = useState<Blob | null>(null);
  const [replyPreviewUrl, setReplyPreviewUrl] = useState<string | null>(null);
  const [replyRecSec, setReplyRecSec] = useState(0);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<any>(null);

  const replyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  async function loadDoubts() {
    const list = await listVideoDoubts(group.id);
    setDoubts(list);
    if (list.length > 0 && !activeDoubtId) {
      setActiveDoubtId(list[0].id);
      const ans = await listDoubtAnswers(list[0].id);
      setAnswersByDoubt(prev => ({ ...prev, [list[0].id]: ans }));
    }
  }

  useEffect(() => {
    loadDoubts();
  }, [group.id, refreshSignal]);

  useEffect(() => {
    if (!activeDoubtId) return;
    listDoubtAnswers(activeDoubtId).then(ans => {
      setAnswersByDoubt(prev => ({ ...prev, [activeDoubtId]: ans }));
    });
  }, [activeDoubtId, refreshSignal]);

  useEffect(() => {
    return () => {
      stopRecorderStream();
    };
  }, []);

  function stopRecorderStream() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }

  async function startClipCapture(target: 'doubt' | 'reply', source: 'camera' | 'screen') {
    setStatusNote('');
    try {
      const stream: MediaStream =
        source === 'screen'
          ? await (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({
              video: { width: { ideal: 854 }, height: { ideal: 480 }, frameRate: { max: 24 } },
              audio: true,
            });

      streamRef.current = stream;
      if (target === 'doubt' && liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
      }

      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';
      const rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 260000,
        audioBitsPerSecond: 32000,
      });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = e => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        if (target === 'doubt') {
          setRecordedBlob(blob);
          setPreviewUrl(url);
          setRecording(false);
        } else {
          setReplyBlob(blob);
          setReplyPreviewUrl(url);
          setReplyRecording(false);
        }
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
      };

      rec.start(400);
      recorderRef.current = rec;
      if (target === 'doubt') {
        setRecSeconds(0);
        setRecording(true);
      } else {
        setReplyRecSec(0);
        setReplyRecording(true);
      }

      let elapsed = 0;
      timerRef.current = setInterval(() => {
        elapsed += 1;
        if (target === 'doubt') setRecSeconds(elapsed);
        else setReplyRecSec(elapsed);
        if (elapsed >= MAX_DOUBT_SECONDS) {
          stopRecorderStream();
        }
      }, 1000);
    } catch {
      setStatusNote(
        'Camera/Screen permission unavailable in this browser — you can upload a video file or submit a written doubt immediately.'
      );
    }
  }

  function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>, target: 'doubt' | 'reply') {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5.8 * 1024 * 1024) {
      setStatusNote('Please select a clip under 5.8 MB (approx. 60 seconds).');
      return;
    }
    const url = URL.createObjectURL(file);
    if (target === 'doubt') {
      setRecordedBlob(file);
      setPreviewUrl(url);
      setRecSeconds(30);
    } else {
      setReplyBlob(file);
      setReplyPreviewUrl(url);
      setReplyRecSec(30);
    }
  }

  async function handlePublishDoubt(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setBusy(true);
    setStatusNote('');
    try {
      const scholar = me || (await onRequireGuestOrAuth());
      if (!scholar) throw new Error('Please sign in first.');

      const whoDoubts = group.settings?.who_can_post_doubts || 'everyone';
      if (whoDoubts === 'teachers_only' && !['owner', 'admin', 'teacher'].includes(myRole || '')) {
        throw new Error('This group only allows Teachers to post problem prompts.');
      }

      let uploadedUrl: string | null = null;
      if (recordedBlob && captureSource !== 'none') {
        uploadedUrl = await uploadDoubtVideoClip(
          recordedBlob,
          recSeconds || 15,
          group.settings?.video_retention_days || 30
        );
      }

      const created = await createVideoDoubt({
        group,
        title,
        description,
        subject: group.subject,
        chapter: chapter || 'Core Concepts',
        board: group.board,
        videoUrl: uploadedUrl,
        durationSec: uploadedUrl ? recSeconds || 15 : 0,
      });

      setDoubts(prev => [created, ...prev]);
      setActiveDoubtId(created.id);
      setTitle('');
      setChapter('');
      setDescription('');
      setRecordedBlob(null);
      setPreviewUrl(null);
      setComposerOpen(false);
      onDoubtMutated();
      logStudyActivity('Video Doubts', `Posted doubt: ${created.title.slice(0, 28)}`, 3);
    } catch (err: any) {
      setStatusNote(err?.message || 'Could not publish doubt.');
    } finally {
      setBusy(false);
    }
  }

  // Whiteboard sketch for Teacher/Peer Answer
  function onSketchDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = replyCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    ctx.strokeStyle = '#f4f4f5';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(((e.clientX - rect.left) / rect.width) * c.width, ((e.clientY - rect.top) / rect.height) * c.height);
  }

  function onSketchMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !replyCanvasRef.current) return;
    const c = replyCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(((e.clientX - rect.left) / rect.width) * c.width, ((e.clientY - rect.top) / rect.height) * c.height);
    ctx.stroke();
  }

  function clearSketch() {
    const c = replyCanvasRef.current;
    if (!c) return;
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  }

  async function handlePostAnswer(e: React.FormEvent, doubt: VideoDoubtRecord) {
    e.preventDefault();
    if (!replyBody.trim() && replyMode === 'text') return;
    setBusy(true);
    setStatusNote('');
    try {
      const scholar = me || (await onRequireGuestOrAuth());
      if (!scholar) throw new Error('Please sign in first.');

      let videoUrl: string | null = null;
      let boardDataUrl: string | null = null;

      if (replyMode === 'video' && replyBlob) {
        videoUrl = await uploadDoubtVideoClip(
          replyBlob,
          replyRecSec || 15,
          group.settings?.video_retention_days || 30
        );
      } else if (replyMode === 'whiteboard' && replyCanvasRef.current) {
        boardDataUrl = replyCanvasRef.current.toDataURL('image/png');
      }

      const ans = await postDoubtAnswer({
        doubt,
        answerType: replyMode,
        body:
          replyBody.trim() ||
          (replyMode === 'video'
            ? 'Recorded step-by-step video walkthrough attached below.'
            : 'Whiteboard derivation diagram attached below.'),
        videoUrl,
        whiteboardSvg: boardDataUrl,
        myRole: myRole || scholar.account_role,
      });

      setAnswersByDoubt(prev => ({
        ...prev,
        [doubt.id]: [...(prev[doubt.id] || []), ans],
      }));
      setReplyBody('');
      setReplyBlob(null);
      setReplyPreviewUrl(null);
      await loadDoubts();
      onDoubtMutated();
      logStudyActivity('Doubt Clinic', `Solved doubt in ${group.name.slice(0, 24)}`, 4);
    } catch (err: any) {
      setStatusNote(err?.message || 'Unable to post solution.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAcceptAndResolve(doubt: VideoDoubtRecord, answerId?: string) {
    setBusy(true);
    try {
      await resolveVideoDoubt(doubt.id, answerId);
      await loadDoubts();
      const updatedAns = await listDoubtAnswers(doubt.id);
      setAnswersByDoubt(prev => ({ ...prev, [doubt.id]: updatedAns }));
      onDoubtMutated();
    } catch (err: any) {
      setStatusNote(err?.message || 'Only the Doubt Author, Teachers, or Moderators can mark as Resolved.');
    } finally {
      setBusy(false);
    }
  }

  const filteredDoubts = doubts.filter(d => (filter === 'all' ? true : d.status === filter));
  const counts = {
    all: doubts.length,
    open: doubts.filter(d => d.status === 'open').length,
    answered: doubts.filter(d => d.status === 'answered').length,
    resolved: doubts.filter(d => d.status === 'resolved').length,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Doubt Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          paddingBottom: 10,
          borderBottom: '1px solid var(--ly-color-border-subtle)',
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['all', 'open', 'answered', 'resolved'] as const).map(st => (
            <button
              key={st}
              type="button"
              className={filter === st ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 11px', fontSize: 11.5, textTransform: 'uppercase' }}
              onClick={() => setFilter(st)}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="open-doubt-composer-btn"
          className="btn btn-primary"
          style={{ padding: '7px 14px', fontSize: 12 }}
          onClick={() => setComposerOpen(v => !v)}
        >
          {composerOpen ? 'Close Doubt Recorder' : '+ Record 60s Video Doubt'}
        </button>
      </div>

      {statusNote && (
        <div
          style={{
            padding: '8px 11px',
            borderRadius: 8,
            fontSize: 12,
            border: '1px solid var(--ly-color-border-strong)',
            background: 'var(--ly-color-surface-inset)',
          }}
        >
          {statusNote}
        </div>
      )}

      {/* 60-SECOND VIDEO DOUBT COMPOSER */}
      {composerOpen && (
        <form
          onSubmit={handlePublishDoubt}
          className="card"
          style={{
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            border: '1.5px solid var(--ly-color-border-strong)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                60-SECOND VIDEO &amp; SCREEN DOUBT RECORDER
              </div>
              <div style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)', marginTop: 2 }}>
                Point your camera at your notebook, share your screen, upload a short clip, or ask with equations.
              </div>
            </div>
            <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 10.5 }}>
              AUTO-COMPRESSED · {group.settings?.video_retention_days || 30}D RETENTION
            </span>
          </div>

          {/* Capture Mode Switcher */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['camera', 'Camera + Mic (60s)'],
                ['screen', 'Screen Share + Mic (60s)'],
                ['upload', 'Upload Video File'],
                ['none', 'Written Equation Doubt Only'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={captureSource === id ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '6px 11px', fontSize: 11.5 }}
                onClick={() => {
                  stopRecorderStream();
                  setRecording(false);
                  setCaptureSource(id);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {(captureSource === 'camera' || captureSource === 'screen') && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#09090b',
                border: '1px solid var(--ly-color-border-strong)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {previewUrl && !recording ? (
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  style={{ width: '100%', maxHeight: 230, borderRadius: 8, background: '#000' }}
                />
              ) : (
                <video
                  ref={liveVideoRef}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    width: '100%',
                    height: recording ? 210 : 90,
                    objectFit: 'cover',
                    borderRadius: 8,
                    background: '#111113',
                  }}
                />
              )}

              {/* 60-Second Progress Bar */}
              {recording && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: '#f4f4f5' }}>
                    <span>RECORDING DOUBT CLIP...</span>
                    <span>
                      {recSeconds}s / {MAX_DOUBT_SECONDS}s
                    </span>
                  </div>
                  <div style={{ height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, (recSeconds / MAX_DOUBT_SECONDS) * 100)}%`,
                        height: '100%',
                        background: '#f4f4f5',
                        transition: 'width 0.25s linear',
                      }}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {!recording ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '7px 14px', fontSize: 12 }}
                    onClick={() => startClipCapture('doubt', captureSource)}
                  >
                    {previewUrl ? 'Re-Record 60s Clip' : `Start ${captureSource === 'screen' ? 'Screen' : 'Camera'} Recording`}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '7px 14px', fontSize: 12 }}
                    onClick={stopRecorderStream}
                  >
                    Stop Recording ({recSeconds}s)
                  </button>
                )}
                {previewUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '7px 12px', fontSize: 11.5 }}
                    onClick={() => {
                      setRecordedBlob(null);
                      setPreviewUrl(null);
                    }}
                  >
                    Remove Clip
                  </button>
                )}
              </div>
            </div>
          )}

          {captureSource === 'upload' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input type="file" accept="video/webm,video/mp4,video/*" onChange={e => handleFileChosen(e, 'doubt')} />
              {previewUrl && (
                <video src={previewUrl} controls playsInline style={{ width: '100%', maxHeight: 220, borderRadius: 8 }} />
              )}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
            <input
              className="input"
              data-testid="doubt-title-input"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Doubt title (e.g. Why does friction flip direction on an inclined pulley?)"
              required
            />
            <input
              className="input"
              data-testid="doubt-chapter-input"
              value={chapter}
              onChange={e => setChapter(e.target.value)}
              placeholder="Chapter / Topic"
            />
          </div>

          <textarea
            className="input"
            data-testid="doubt-desc-input"
            rows={3}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Write the exact step, equation, or timestamp where you got stuck so teachers and peers can solve it fast..."
            required
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setComposerOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              data-testid="publish-doubt-btn"
              className="btn btn-primary"
              disabled={busy || recording}
              style={{ padding: '8px 16px', fontSize: 12.5 }}
            >
              {busy ? 'Uploading & Publishing...' : 'Publish Doubt to Study Room'}
            </button>
          </div>
        </form>
      )}

      {/* DOUBT FEED & MULTI-MODAL SOLVER THREADS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredDoubts.length === 0 && (
          <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--ly-color-text-muted)', fontSize: 13 }}>
            No doubts in this status view yet. Click &quot;+ Record 60s Video Doubt&quot; to ask your batch or faculty.
          </div>
        )}

        {filteredDoubts.map(d => {
          const expanded = activeDoubtId === d.id;
          const answers = answersByDoubt[d.id] || [];
          const canResolve =
            me?.id === d.author_id || ['owner', 'admin', 'teacher', 'moderator'].includes(myRole || '');

          return (
            <article
              key={d.id}
              data-testid={`doubt-card-${d.id}`}
              className="card"
              style={{
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                border: expanded ? '1.5px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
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
                  <span className="badge" style={{ fontSize: 10 }}>
                    {d.subject} · {d.chapter}
                  </span>
                  {d.video_url && (
                    <span className="badge" style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)' }}>
                      VIDEO CLIP · {d.video_duration_sec || 15}s
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  Asked by {d.author_name}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.35 }}>{d.title}</h3>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)', whiteSpace: 'pre-wrap' }}>
                {d.description}
              </p>

              {d.video_url && (
                <video
                  src={d.video_url}
                  controls
                  playsInline
                  preload="metadata"
                  style={{
                    width: '100%',
                    maxHeight: 280,
                    borderRadius: 10,
                    background: '#09090b',
                    border: '1px solid var(--ly-color-border-strong)',
                  }}
                />
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                <button
                  type="button"
                  className={expanded ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={() => setActiveDoubtId(expanded ? null : d.id)}
                >
                  {expanded ? `Hide Solutions (${d.answers_count || answers.length})` : `Open Solutions & Solve (${d.answers_count || answers.length})`}
                </button>

                <div style={{ display: 'flex', gap: 6 }}>
                  {canResolve && d.status !== 'resolved' && (
                    <button
                      type="button"
                      data-testid={`resolve-doubt-btn-${d.id}`}
                      className="btn btn-ghost"
                      style={{ padding: '5px 11px', fontSize: 11.5 }}
                      onClick={() => handleAcceptAndResolve(d)}
                    >
                      Mark Doubt Resolved
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '5px 9px', fontSize: 11 }}
                    onClick={() =>
                      submitReport({
                        groupId: group.id,
                        targetType: 'doubt',
                        targetId: d.id,
                        reason: `Flagged doubt: ${d.title}`,
                      }).then(() => setStatusNote('Doubt reported to moderators.'))
                    }
                  >
                    Report
                  </button>
                </div>
              </div>

              {/* EXPANDED ANSWERS + TEACHER/PEER SOLVER */}
              {expanded && (
                <div
                  style={{
                    marginTop: 6,
                    paddingTop: 12,
                    borderTop: '1px solid var(--ly-color-border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  {answers.map(a => (
                    <div
                      key={a.id}
                      style={{
                        padding: '11px 13px',
                        borderRadius: 10,
                        background: 'var(--ly-color-surface-inset)',
                        border: a.is_accepted
                          ? '1.5px solid var(--ly-color-text-primary)'
                          : '1px solid var(--ly-color-border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <strong style={{ fontSize: 12.5 }}>{a.author_name}</strong>
                          <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                            {a.author_role}
                          </span>
                          <span className="badge" style={{ fontSize: 9.5, textTransform: 'uppercase' }}>
                            {a.answer_type}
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
                              ACCEPTED SOLUTION
                            </span>
                          )}
                        </div>
                        {canResolve && d.status !== 'resolved' && !a.is_accepted && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '3px 9px', fontSize: 10.5 }}
                            onClick={() => handleAcceptAndResolve(d, a.id)}
                          >
                            Accept &amp; Resolve
                          </button>
                        )}
                      </div>

                      <div style={{ fontSize: 13, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{a.body}</div>

                      {a.video_url && (
                        <video
                          src={a.video_url}
                          controls
                          playsInline
                          style={{ width: '100%', maxHeight: 240, borderRadius: 8, background: '#09090b' }}
                        />
                      )}

                      {a.whiteboard_svg && a.whiteboard_svg.startsWith('data:image/') && (
                        <img
                          src={a.whiteboard_svg}
                          alt="Whiteboard derivation diagram"
                          style={{
                            width: '100%',
                            maxHeight: 220,
                            objectFit: 'contain',
                            borderRadius: 8,
                            background: '#09090b',
                            border: '1px solid var(--ly-color-border-strong)',
                          }}
                        />
                      )}
                    </div>
                  ))}

                  {/* MULTI-MODAL ANSWER FORM */}
                  <form
                    onSubmit={e => handlePostAnswer(e, d)}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid var(--ly-color-border-default)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                        SOLVE THIS DOUBT (TEACHER OR PEER)
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {(
                          [
                            ['text', 'Text Derivation'],
                            ['video', '60s Video Reply'],
                            ['whiteboard', 'Whiteboard Sketch'],
                          ] as const
                        ).map(([m, lbl]) => (
                          <button
                            key={m}
                            type="button"
                            className={replyMode === m ? 'btn btn-primary' : 'btn btn-ghost'}
                            style={{ padding: '4px 9px', fontSize: 11 }}
                            onClick={() => setReplyMode(m)}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {replyMode === 'video' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 8, background: 'var(--ly-color-surface-inset)' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          {!replyRecording ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary"
                                style={{ padding: '5px 11px', fontSize: 11.5 }}
                                onClick={() => startClipCapture('reply', 'camera')}
                              >
                                Record Camera Explanation
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ padding: '5px 11px', fontSize: 11.5 }}
                                onClick={() => startClipCapture('reply', 'screen')}
                              >
                                Record Screen Walkthrough
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '5px 11px', fontSize: 11.5 }}
                              onClick={stopRecorderStream}
                            >
                              Stop Video Reply ({replyRecSec}s / 60s)
                            </button>
                          )}
                          <input type="file" accept="video/*" style={{ fontSize: 11 }} onChange={e => handleFileChosen(e, 'reply')} />
                        </div>
                        {replyPreviewUrl && (
                          <video src={replyPreviewUrl} controls playsInline style={{ width: '100%', maxHeight: 200, borderRadius: 8 }} />
                        )}
                      </div>
                    )}

                    {replyMode === 'whiteboard' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
                            Draw free-body diagram, circuit, or equation steps:
                          </span>
                          <button type="button" className="btn btn-ghost" style={{ padding: '3px 8px', fontSize: 10.5 }} onClick={clearSketch}>
                            Clear Canvas
                          </button>
                        </div>
                        <canvas
                          ref={replyCanvasRef}
                          width={640}
                          height={220}
                          onPointerDown={onSketchDown}
                          onPointerMove={onSketchMove}
                          onPointerUp={() => {
                            drawingRef.current = false;
                          }}
                          onPointerLeave={() => {
                            drawingRef.current = false;
                          }}
                          style={{
                            width: '100%',
                            height: 190,
                            borderRadius: 8,
                            background: '#09090b',
                            border: '1px solid var(--ly-color-border-strong)',
                            cursor: 'crosshair',
                            touchAction: 'none',
                          }}
                        />
                      </div>
                    )}

                    <textarea
                      className="input"
                      data-testid={`doubt-answer-input-${d.id}`}
                      rows={2}
                      value={replyBody}
                      onChange={e => setReplyBody(e.target.value)}
                      placeholder="Write step-by-step derivation, key formula, or summary note..."
                      required={replyMode === 'text'}
                    />

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="submit"
                        data-testid={`doubt-answer-submit-${d.id}`}
                        className="btn btn-primary"
                        disabled={busy || replyRecording}
                        style={{ padding: '7px 14px', fontSize: 12 }}
                      >
                        {busy ? 'Posting Solution...' : 'Post Solution'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
