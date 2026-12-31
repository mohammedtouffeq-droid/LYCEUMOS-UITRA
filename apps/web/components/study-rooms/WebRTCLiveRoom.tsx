'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  type GroupRole,
  type ScholarProfile,
} from '../../lib/supabaseStudyRooms';
import { logStudyActivity } from '../../lib/masteryStore';

interface Props {
  roomCode: string;
  roomTitle: string;
  groupId?: string;
  me: ScholarProfile | null;
  myRole?: GroupRole | null;
  canStartOrJoin?: boolean;
}

interface RemotePeerState {
  peerId: string;
  name: string;
  role: string;
  handRaised: boolean;
  micOn: boolean;
  camOn: boolean;
  joinedAt: string;
  stream: MediaStream | null;
}

interface SyncedPoll {
  id: string;
  question: string;
  options: Array<{ label: string; votes: number }>;
  votedByMe?: number;
}

interface LiveChatLine {
  id: string;
  sender: string;
  text: string;
  time: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

function RemoteVideoTile({ peer, zoomPct }: { peer: RemotePeerState; zoomPct: number }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && peer.stream) {
      videoRef.current.srcObject = peer.stream;
    }
  }, [peer.stream]);

  const initials =
    peer.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0].toUpperCase())
      .join('') || 'SC';

  return (
    <div
      style={{
        position: 'relative',
        minHeight: 190,
        borderRadius: 11,
        background: '#09090b',
        border: peer.handRaised ? '1.5px solid #f4f4f5' : '1px solid var(--ly-color-border-strong)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {peer.stream && peer.camOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoomPct / 100})`,
            transition: 'transform 0.2s ease',
          }}
        />
      ) : (
        <div style={{ textAlign: 'center', padding: 16 }}>
          {peer.stream && <audio ref={videoRef as any} autoPlay />}
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              margin: '0 auto 8px',
              border: '1.5px solid rgba(255,255,255,0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 17,
              fontWeight: 700,
              color: '#f4f4f5',
              fontFamily: 'var(--ly-font-family-mono)',
            }}
          >
            {initials}
          </div>
          <div style={{ color: '#f4f4f5', fontSize: 13.5, fontWeight: 600 }}>{peer.name}</div>
          <div style={{ color: '#a1a1aa', fontSize: 11, marginTop: 2, fontFamily: 'var(--ly-font-family-mono)' }}>
            {peer.role.toUpperCase()} · {peer.micOn ? 'AUDIO LIVE' : 'MUTED'}
          </div>
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          left: 8,
          bottom: 8,
          right: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            padding: '2px 7px',
            borderRadius: 5,
            background: 'rgba(9,9,11,0.82)',
            color: '#f4f4f5',
            fontSize: 10.5,
            fontFamily: 'var(--ly-font-family-mono)',
          }}
        >
          {peer.name}
        </span>
        {peer.handRaised && (
          <span
            style={{
              padding: '2px 7px',
              borderRadius: 5,
              background: '#f4f4f5',
              color: '#09090b',
              fontSize: 10,
              fontWeight: 700,
              fontFamily: 'var(--ly-font-family-mono)',
            }}
          >
            HAND RAISED
          </span>
        )}
      </div>
    </div>
  );
}

export default function WebRTCLiveRoom({
  roomCode,
  roomTitle,
  groupId,
  me,
  myRole,
  canStartOrJoin = true,
}: Props) {
  const [joined, setJoined] = useState(false);
  const [stageTab, setStageTab] = useState<'video' | 'whiteboard' | 'polls'>('video');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [peers, setPeers] = useState<Record<string, RemotePeerState>>({});
  const [liveChat, setLiveChat] = useState<LiveChatLine[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [polls, setPolls] = useState<SyncedPoll[]>([
    {
      id: 'default-poll',
      question: 'Concept Check: Is every participant clear on the current derivation step?',
      options: [
        { label: 'Yes — ready for next step', votes: 1 },
        { label: 'Repeat last equation once', votes: 0 },
        { label: 'Work one numerical example', votes: 0 },
      ],
    },
  ]);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpts, setPollOpts] = useState('Option A, Option B, Option C');

  const myPeerIdRef = useRef<string>(
    `${me?.id || 'guest'}_${Math.random().toString(36).slice(2, 8)}`
  );
  const channelRef = useRef<RealtimeChannel | null>(null);
  const pcsRef = useRef<Record<string, RTCPeerConnection>>({});
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);

  // Synced Collaborative Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const myDisplayName = me?.display_name || 'Scholar';
  const myEffectiveRole = myRole || me?.account_role || 'student';

  useEffect(() => {
    if (!joined) return;
    const t = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [joined]);

  useEffect(() => {
    return () => {
      leaveWebRTCRoom();
    };
  }, [roomCode]);

  function getOrCreatePC(remotePeerId: string, remoteName: string, remoteRole: string): RTCPeerConnection {
    if (pcsRef.current[remotePeerId]) return pcsRef.current[remotePeerId];
    const pc = new RTCPeerConnection(RTC_CONFIG);
    pcsRef.current[remotePeerId] = pc;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.onicecandidate = ev => {
      if (ev.candidate && channelRef.current) {
        channelRef.current
          .send({
            type: 'broadcast',
            event: 'webrtc_ice',
            payload: {
              to: remotePeerId,
              from: myPeerIdRef.current,
              candidate: ev.candidate.toJSON(),
            },
          })
          .catch(() => {});
      }
    };

    pc.ontrack = ev => {
      const stream = ev.streams?.[0] || new MediaStream([ev.track]);
      setPeers(prev => ({
        ...prev,
        [remotePeerId]: {
          peerId: remotePeerId,
          name: prev[remotePeerId]?.name || remoteName || 'Scholar',
          role: prev[remotePeerId]?.role || remoteRole || 'student',
          handRaised: prev[remotePeerId]?.handRaised || false,
          micOn: prev[remotePeerId]?.micOn ?? true,
          camOn: prev[remotePeerId]?.camOn ?? stream.getVideoTracks().length > 0,
          joinedAt: prev[remotePeerId]?.joinedAt || new Date().toISOString(),
          stream,
        },
      }));
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        try {
          pc.close();
        } catch {}
        delete pcsRef.current[remotePeerId];
      }
    };

    return pc;
  }

  async function joinWebRTCRoom() {
    if (!canStartOrJoin) {
      setStatusMsg('Group settings restrict starting a live room to Teachers & Moderators.');
      return;
    }
    const sb = getSupabaseClient();
    const myPeerId = myPeerIdRef.current;

    if (groupId && me) {
      sb.from('live_rooms')
        .upsert(
          {
            group_id: groupId,
            room_code: roomCode,
            title: roomTitle,
            host_id: me.id,
            host_name: myDisplayName,
            status: 'live',
          },
          { onConflict: 'room_code' }
        )
        .then(() => {});
    }

    const ch = sb.channel(`lyceum-webrtc:${roomCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: myPeerId },
      },
    });
    channelRef.current = ch;

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState();
      setPeers(prev => {
        const next: Record<string, RemotePeerState> = {};
        Object.entries(state).forEach(([pKey, entries]: [string, any]) => {
          if (pKey === myPeerId || !Array.isArray(entries) || !entries[0]) return;
          const meta = entries[0];
          next[pKey] = {
            peerId: pKey,
            name: String(meta.name || 'Scholar'),
            role: String(meta.role || 'student'),
            handRaised: Boolean(meta.handRaised),
            micOn: Boolean(meta.micOn),
            camOn: Boolean(meta.camOn),
            joinedAt: String(meta.joinedAt || new Date().toISOString()),
            stream: prev[pKey]?.stream || null,
          };
        });
        return next;
      });
    });

    ch.on('broadcast', { event: 'peer_hello' }, async ({ payload }) => {
      if (!payload || payload.peerId === myPeerId) return;
      if (typeof RTCPeerConnection === 'undefined') return;
      try {
        const pc = getOrCreatePC(payload.peerId, payload.name, payload.role);
        const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
        await pc.setLocalDescription(offer);
        await ch.send({
          type: 'broadcast',
          event: 'webrtc_sdp',
          payload: {
            to: payload.peerId,
            from: myPeerId,
            name: myDisplayName,
            role: myEffectiveRole,
            sdp: pc.localDescription,
          },
        });
      } catch {}
    });

    ch.on('broadcast', { event: 'webrtc_sdp' }, async ({ payload }) => {
      if (!payload || payload.to !== myPeerId || typeof RTCPeerConnection === 'undefined') return;
      try {
        const pc = getOrCreatePC(payload.from, payload.name, payload.role);
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        if (payload.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await ch.send({
            type: 'broadcast',
            event: 'webrtc_sdp',
            payload: {
              to: payload.from,
              from: myPeerId,
              name: myDisplayName,
              role: myEffectiveRole,
              sdp: pc.localDescription,
            },
          });
        }
      } catch {}
    });

    ch.on('broadcast', { event: 'webrtc_ice' }, async ({ payload }) => {
      if (!payload || payload.to !== myPeerId) return;
      const pc = pcsRef.current[payload.from];
      if (pc && payload.candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        } catch {}
      }
    });

    ch.on('broadcast', { event: 'board_stroke' }, ({ payload }) => {
      if (!payload || !canvasRef.current) return;
      drawNormalizedSegment(payload.x0, payload.y0, payload.x1, payload.y1);
    });

    ch.on('broadcast', { event: 'board_clear' }, () => {
      if (!canvasRef.current) return;
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    });

    ch.on('broadcast', { event: 'live_chat' }, ({ payload }) => {
      if (!payload?.line) return;
      setLiveChat(prev => [...prev, payload.line as LiveChatLine]);
    });

    ch.on('broadcast', { event: 'poll_push' }, ({ payload }) => {
      if (!payload?.poll) return;
      setPolls(prev => [payload.poll as SyncedPoll, ...prev]);
    });

    ch.on('broadcast', { event: 'poll_vote' }, ({ payload }) => {
      if (!payload?.pollId) return;
      setPolls(prev =>
        prev.map(p =>
          p.id === payload.pollId
            ? {
                ...p,
                options: p.options.map((o, i) => (i === payload.optIdx ? { ...o, votes: o.votes + 1 } : o)),
              }
            : p
        )
      );
    });

    ch.subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        await ch.track({
          name: myDisplayName,
          role: myEffectiveRole,
          handRaised: false,
          micOn: true,
          camOn: false,
          joinedAt: new Date().toISOString(),
        });
        await ch.send({
          type: 'broadcast',
          event: 'peer_hello',
          payload: { peerId: myPeerId, name: myDisplayName, role: myEffectiveRole },
        });
      }
    });

    setJoined(true);
    setElapsedSec(0);
    setStatusMsg(`Connected to WebRTC Mesh Room ${roomCode}. Share invite code or link for classmates to join live.`);
    logStudyActivity('Live Study Room', `Joined WebRTC Room ${roomCode}`, 3);
  }

  function updateMyPresence(patch: Partial<{ handRaised: boolean; micOn: boolean; camOn: boolean }>) {
    const nextHand = patch.handRaised ?? handRaised;
    const nextMic = patch.micOn ?? micOn;
    const nextCam = patch.camOn ?? camOn;
    channelRef.current
      ?.track({
        name: myDisplayName,
        role: myEffectiveRole,
        handRaised: nextHand,
        micOn: nextMic,
        camOn: nextCam,
        joinedAt: new Date().toISOString(),
      })
      .catch(() => {});
  }

  async function replaceTracksAcrossPeers(newStream: MediaStream | null) {
    for (const [peerId, pc] of Object.entries(pcsRef.current)) {
      const senders = pc.getSenders();
      if (newStream) {
        for (const track of newStream.getTracks()) {
          const existing = senders.find(s => s.track?.kind === track.kind);
          if (existing) {
            await existing.replaceTrack(track).catch(() => {});
          } else {
            pc.addTrack(track, newStream);
          }
        }
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await channelRef.current?.send({
            type: 'broadcast',
            event: 'webrtc_sdp',
            payload: {
              to: peerId,
              from: myPeerIdRef.current,
              name: myDisplayName,
              role: myEffectiveRole,
              sdp: pc.localDescription,
            },
          });
        } catch {}
      }
    }
  }

  async function toggleCameraStream() {
    if (camOn) {
      localStreamRef.current?.getVideoTracks().forEach(t => t.stop());
      setCamOn(false);
      updateMyPresence({ camOn: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 960 }, height: { ideal: 540 } },
        audio: micOn,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setCamOn(true);
      setScreenOn(false);
      updateMyPresence({ camOn: true });
      await replaceTracksAcrossPeers(stream);
      setStatusMsg('Camera & WebRTC video stream active across room peers.');
    } catch {
      setStatusMsg('Camera device unavailable — Audio, Synced Whiteboard & Polls remain active.');
    }
  }

  async function toggleScreenStream() {
    if (screenOn) {
      localStreamRef.current?.getVideoTracks().forEach(t => t.stop());
      setScreenOn(false);
      updateMyPresence({ camOn: false });
      return;
    }
    try {
      const stream = await (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenOn(false);
        updateMyPresence({ camOn: false });
      });
      setScreenOn(true);
      setCamOn(false);
      updateMyPresence({ camOn: true });
      await replaceTracksAcrossPeers(stream);
      setStatusMsg('Screen share broadcasting live to all connected peers.');
    } catch {
      setStatusMsg('Screen share cancelled.');
    }
  }

  function toggleMic() {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach(t => {
      t.enabled = next;
    });
    updateMyPresence({ micOn: next });
  }

  function toggleHand() {
    const next = !handRaised;
    setHandRaised(next);
    updateMyPresence({ handRaised: next });
  }

  function leaveWebRTCRoom() {
    Object.values(pcsRef.current).forEach(pc => {
      try {
        pc.close();
      } catch {}
    });
    pcsRef.current = {};
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (channelRef.current) {
      const sb = getSupabaseClient();
      sb.removeChannel(channelRef.current).catch(() => {});
      channelRef.current = null;
    }
    setPeers({});
    setCamOn(false);
    setScreenOn(false);
    setJoined(false);
  }

  // Synced Whiteboard
  function drawNormalizedSegment(x0: number, y0: number, x1: number, y1: number) {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#f4f4f5';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 * c.width, y0 * c.height);
    ctx.lineTo(x1 * c.width, y1 * c.height);
    ctx.stroke();
  }

  function onCanvasDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    lastPtRef.current = {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    };
  }

  function onCanvasMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!lastPtRef.current || !canvasRef.current) return;
    const c = canvasRef.current;
    const r = c.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    const prev = lastPtRef.current;
    drawNormalizedSegment(prev.x, prev.y, nx, ny);
    lastPtRef.current = { x: nx, y: ny };
    channelRef.current
      ?.send({
        type: 'broadcast',
        event: 'board_stroke',
        payload: { x0: prev.x, y0: prev.y, x1: nx, y1: ny },
      })
      .catch(() => {});
  }

  function clearSyncedBoard() {
    if (!canvasRef.current) return;
    canvasRef.current.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    channelRef.current?.send({ type: 'broadcast', event: 'board_clear', payload: {} }).catch(() => {});
  }

  function sendLiveChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    const line: LiveChatLine = {
      id: `lc-${Date.now()}`,
      sender: myDisplayName,
      text: chatDraft.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setLiveChat(prev => [...prev, line]);
    channelRef.current?.send({ type: 'broadcast', event: 'live_chat', payload: { line } }).catch(() => {});
    setChatDraft('');
  }

  function pushLivePoll(e: React.FormEvent) {
    e.preventDefault();
    if (!pollQuestion.trim()) return;
    const opts = pollOpts
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (opts.length < 2) return;
    const poll: SyncedPoll = {
      id: `poll-${Date.now()}`,
      question: pollQuestion.trim(),
      options: opts.map(label => ({ label, votes: 0 })),
    };
    setPolls(prev => [poll, ...prev]);
    channelRef.current?.send({ type: 'broadcast', event: 'poll_push', payload: { poll } }).catch(() => {});
    setPollQuestion('');
  }

  function voteSyncedPoll(pollId: string, optIdx: number) {
    setPolls(prev =>
      prev.map(p => {
        if (p.id !== pollId || p.votedByMe !== undefined) return p;
        return {
          ...p,
          votedByMe: optIdx,
          options: p.options.map((o, i) => (i === optIdx ? { ...o, votes: o.votes + 1 } : o)),
        };
      })
    );
    channelRef.current
      ?.send({ type: 'broadcast', event: 'poll_vote', payload: { pollId, optIdx } })
      .catch(() => {});
  }

  function exportRealAttendanceCsv() {
    const peerList = Object.values(peers);
    const rows = [
      ['Participant', 'Role', 'Room Code', 'Duration', 'Hand Raised'],
      [myDisplayName, `${myEffectiveRole} (You)`, roomCode, formatClock(elapsedSec), handRaised ? 'Yes' : 'No'],
      ...peerList.map(p => [p.name, p.role, roomCode, 'Live Connected', p.handRaised ? 'Yes' : 'No']),
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-live-attendance-${roomCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function formatClock(sec: number) {
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  const peerArray = Object.values(peers);

  if (!joined) {
    return (
      <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              REAL MULTI-USER WEBRTC LIVE STUDY ROOM
            </div>
            <h3 style={{ margin: '5px 0 4px', fontSize: 20, fontWeight: 700 }}>{roomTitle}</h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
              Peer-to-peer WebRTC audio/video mesh, 100%–200% zoomable screen sharing, real-time synced collaborative whiteboard across laptops and phones, live concept polls, and attendance CSV export.
            </p>
          </div>
          <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11 }}>
            ROOM {roomCode}
          </span>
        </div>

        {statusMsg && (
          <div style={{ fontSize: 12, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-strong)' }}>
            {statusMsg}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="join-webrtc-live-btn"
            className="btn btn-primary"
            style={{ padding: '9px 18px', fontSize: 13 }}
            onClick={joinWebRTCRoom}
          >
            Enter Live WebRTC Study Room ({roomCode})
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '9px 14px', fontSize: 12 }}
            onClick={() => {
              const link =
                typeof window !== 'undefined'
                  ? `${window.location.origin}/live-class?room=${encodeURIComponent(roomCode)}`
                  : `/study-rooms?room=${roomCode}`;
              navigator.clipboard?.writeText(link);
              setCopiedInvite(true);
              setTimeout(() => setCopiedInvite(false), 2000);
            }}
          >
            {copiedInvite ? 'Direct Room Link Copied' : 'Copy Live Room Link'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Live WebRTC Room Bar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 10 }}>
            WEBRTC LIVE · {1 + peerArray.length} ONLINE
          </span>
          <strong style={{ fontSize: 14 }}>{roomTitle}</strong>
          <span style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
            {roomCode} · {formatClock(elapsedSec)}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {(['video', 'whiteboard', 'polls'] as const).map(t => (
            <button
              key={t}
              type="button"
              className={stageTab === t ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 10px', fontSize: 11.5, textTransform: 'capitalize' }}
              onClick={() => setStageTab(t)}
            >
              {t === 'whiteboard' ? 'Synced Whiteboard' : t === 'polls' ? 'Live Polls' : 'Video Grid'}
            </button>
          ))}
          <button type="button" className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={exportRealAttendanceCsv}>
            Attendance CSV
          </button>
          <button type="button" className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={leaveWebRTCRoom}>
            Leave Room
          </button>
        </div>
      </div>

      {/* Stage */}
      {stageTab === 'video' && (
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              LIVE PARTICIPANT MESH ({1 + peerArray.length} CONNECTED)
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              {[100, 125, 150, 200].map(z => (
                <button
                  key={z}
                  type="button"
                  className={zoomPct === z ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '3px 8px', fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)' }}
                  onClick={() => setZoomPct(z)}
                >
                  {z}%
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: peerArray.length > 0 ? 'repeat(auto-fit, minmax(240px, 1fr))' : '1fr',
              gap: 10,
            }}
          >
            {/* Local Tile */}
            <div
              style={{
                position: 'relative',
                minHeight: 210,
                borderRadius: 11,
                background: '#09090b',
                border: '1px solid var(--ly-color-border-strong)',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {camOn || screenOn ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: screenOn ? 'contain' : 'cover',
                    transform: `scale(${zoomPct / 100})`,
                    transition: 'transform 0.2s ease',
                  }}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: 18 }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: '50%',
                      margin: '0 auto 10px',
                      border: '1.5px solid rgba(255,255,255,0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 19,
                      fontWeight: 700,
                      color: '#f4f4f5',
                      fontFamily: 'var(--ly-font-family-mono)',
                    }}
                  >
                    {myDisplayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ color: '#f4f4f5', fontSize: 14, fontWeight: 600 }}>{myDisplayName} (You)</div>
                  <div style={{ color: '#a1a1aa', fontSize: 11.5, marginTop: 3, fontFamily: 'var(--ly-font-family-mono)' }}>
                    {micOn ? 'MIC ACTIVE' : 'MIC MUTED'} · CAMERA OFF
                  </div>
                </div>
              )}
              {handRaised && (
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    padding: '2px 8px',
                    borderRadius: 5,
                    background: '#f4f4f5',
                    color: '#09090b',
                    fontSize: 10,
                    fontWeight: 700,
                    fontFamily: 'var(--ly-font-family-mono)',
                  }}
                >
                  HAND RAISED
                </span>
              )}
            </div>

            {/* Real Remote Peer Tiles */}
            {peerArray.map(peer => (
              <RemoteVideoTile key={peer.peerId} peer={peer} zoomPct={zoomPct} />
            ))}
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', paddingTop: 6, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
            <button type="button" className={micOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '7px 12px', fontSize: 12 }} onClick={toggleMic}>
              {micOn ? 'Mic On' : 'Mic Muted'}
            </button>
            <button type="button" className={camOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '7px 12px', fontSize: 12 }} onClick={toggleCameraStream}>
              {camOn ? 'Camera On' : 'Start Camera'}
            </button>
            <button type="button" className={screenOn ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '7px 12px', fontSize: 12 }} onClick={toggleScreenStream}>
              {screenOn ? 'Stop Screen' : 'Share Screen'}
            </button>
            <button type="button" className={handRaised ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '7px 12px', fontSize: 12 }} onClick={toggleHand}>
              {handRaised ? 'Lower Hand' : 'Raise Hand'}
            </button>
          </div>

          {statusMsg && (
            <div style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', textAlign: 'center' }}>
              {statusMsg}
            </div>
          )}
        </div>
      )}

      {stageTab === 'whiteboard' && (
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              MULTI-USER SYNCED WHITEBOARD — STROKES STREAM LIVE TO ALL ROOM PEERS
            </span>
            <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }} onClick={clearSyncedBoard}>
              Clear Shared Board
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={920}
            height={380}
            onPointerDown={onCanvasDown}
            onPointerMove={onCanvasMove}
            onPointerUp={() => {
              lastPtRef.current = null;
            }}
            onPointerLeave={() => {
              lastPtRef.current = null;
            }}
            style={{
              width: '100%',
              height: 340,
              borderRadius: 10,
              background: '#09090b',
              border: '1px solid var(--ly-color-border-strong)',
              cursor: 'crosshair',
              touchAction: 'none',
            }}
          />
        </div>
      )}

      {stageTab === 'polls' && (
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={pushLivePoll} style={{ display: 'flex', flexDirection: 'column', gap: 7, paddingBottom: 10, borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              BROADCAST LIVE POLL TO ALL CONNECTED PEERS
            </div>
            <input
              className="input"
              value={pollQuestion}
              onChange={e => setPollQuestion(e.target.value)}
              placeholder="Ask a live MCQ or concept check..."
            />
            <input
              className="input"
              value={pollOpts}
              onChange={e => setPollOpts(e.target.value)}
              placeholder="Comma-separated options"
            />
            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', padding: '6px 14px', fontSize: 12 }}>
              Broadcast Poll
            </button>
          </form>

          {polls.map(p => {
            const total = p.options.reduce((a, b) => a + b.votes, 0);
            return (
              <div key={p.id} style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong style={{ fontSize: 13 }}>{p.question}</strong>
                {p.options.map((opt, idx) => {
                  const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={p.votedByMe === idx ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 11px', fontSize: 12 }}
                      onClick={() => voteSyncedPoll(p.id, idx)}
                    >
                      <span>{opt.label}</span>
                      <span style={{ fontFamily: 'var(--ly-font-family-mono)' }}>
                        {opt.votes} ({pct}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Quick In-Call Stage Chat */}
      <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          LIVE STAGE BACKCHANNEL ({liveChat.length})
        </div>
        {liveChat.length > 0 && (
          <div style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {liveChat.map(l => (
              <div key={l.id} style={{ fontSize: 12 }}>
                <strong>{l.sender}:</strong> {l.text}{' '}
                <span style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
                  ({l.time})
                </span>
              </div>
            ))}
          </div>
        )}
        <form onSubmit={sendLiveChat} style={{ display: 'flex', gap: 6 }}>
          <input
            className="input"
            style={{ flex: 1, fontSize: 12.5, padding: '7px 10px' }}
            value={chatDraft}
            onChange={e => setChatDraft(e.target.value)}
            placeholder="Quick live call note to connected peers..."
          />
          <button type="submit" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
