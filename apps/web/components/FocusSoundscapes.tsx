'use client';

import React, { useEffect, useRef, useState } from 'react';

type SoundscapeId = 'off' | 'rain' | 'brown' | 'gamma40' | 'drone';

interface SoundscapeMeta {
  id: Exclude<SoundscapeId, 'off'>;
  name: string;
  tag: string;
  desc: string;
}

const SOUNDSCAPES: SoundscapeMeta[] = [
  {
    id: 'rain',
    name: 'Gentle Night Rain',
    tag: 'CALM',
    desc: 'Softly modulated rainfall spectrum that quiets background distractions.',
  },
  {
    id: 'brown',
    name: 'Deep Brown Noise',
    tag: 'DEEP WORK',
    desc: 'Warm low-frequency acoustic blanket for extended reading & coding.',
  },
  {
    id: 'gamma40',
    name: '40Hz Gamma Focus',
    tag: 'BINAURAL',
    desc: 'Subtle 200Hz / 240Hz stereo binaural tone (best with headphones).',
  },
  {
    id: 'drone',
    name: 'Sanctuary Drone',
    tag: 'STILLNESS',
    desc: 'Whisper-quiet warm fifth harmonic pad for calm contemplation.',
  },
];

export default function FocusSoundscapes() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<SoundscapeId>('off');
  const [volume, setVolume] = useState<number>(0.35);

  const containerRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const stopNodesRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function stopAudio() {
    stopNodesRef.current.forEach(fn => {
      try {
        fn();
      } catch {}
    });
    stopNodesRef.current = [];
  }

  useEffect(() => {
    return () => {
      stopAudio();
      try {
        ctxRef.current?.close();
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(volume * 0.25, ctxRef.current.currentTime, 0.08);
    }
  }, [volume]);

  function startSoundscape(id: SoundscapeId) {
    stopAudio();
    setActive(id);
    if (id === 'off') return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctxRef.current) {
        ctxRef.current = new AudioCtx();
      }
      const ctx = ctxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(volume * 0.25, ctx.currentTime + 0.6);
      master.connect(ctx.destination);
      masterGainRef.current = master;

      const stops: Array<() => void> = [() => master.disconnect()];

      const makeNoiseBuffer = (brownian: boolean) => {
        const len = ctx.sampleRate * 3;
        const buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          let last = 0;
          for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            if (brownian) {
              last = (last + 0.02 * white) / 1.02;
              data[i] = last * 3.2;
            } else {
              last = 0.96 * last + 0.04 * white;
              data[i] = (white * 0.22 + last * 1.4) * 0.85;
            }
          }
        }
        return buf;
      };

      if (id === 'brown' || id === 'rain') {
        const src = ctx.createBufferSource();
        src.buffer = makeNoiseBuffer(id === 'brown');
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = id === 'brown' ? 'lowpass' : 'bandpass';
        filter.frequency.value = id === 'brown' ? 320 : 950;
        filter.Q.value = id === 'brown' ? 0.7 : 0.45;

        src.connect(filter);

        if (id === 'rain') {
          // Subtle slow rainfall swell modulation
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.frequency.value = 0.14;
          lfoGain.gain.value = 260;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
          stops.push(() => lfo.stop());

          // Secondary deep warm undertone for cozy window feel
          const sub = ctx.createBufferSource();
          sub.buffer = makeNoiseBuffer(true);
          sub.loop = true;
          const subLp = ctx.createBiquadFilter();
          subLp.type = 'lowpass';
          subLp.frequency.value = 220;
          const subGain = ctx.createGain();
          subGain.gain.value = 0.45;
          sub.connect(subLp);
          subLp.connect(subGain);
          subGain.connect(master);
          sub.start();
          stops.push(() => sub.stop());
        }

        filter.connect(master);
        src.start();
        stops.push(() => src.stop());
      } else if (id === 'gamma40') {
        const merger = ctx.createChannelMerger(2);
        const oscL = ctx.createOscillator();
        const oscR = ctx.createOscillator();
        oscL.type = 'sine';
        oscR.type = 'sine';
        oscL.frequency.value = 200;
        oscR.frequency.value = 240; // 40Hz gamma difference

        const gL = ctx.createGain();
        const gR = ctx.createGain();
        gL.gain.value = 0.28;
        gR.gain.value = 0.28;

        oscL.connect(gL);
        oscR.connect(gR);
        gL.connect(merger, 0, 0);
        gR.connect(merger, 0, 1);
        merger.connect(master);

        // Soft brown floor beneath binaural carrier
        const bed = ctx.createBufferSource();
        bed.buffer = makeNoiseBuffer(true);
        bed.loop = true;
        const bedLp = ctx.createBiquadFilter();
        bedLp.type = 'lowpass';
        bedLp.frequency.value = 240;
        const bedGain = ctx.createGain();
        bedGain.gain.value = 0.35;
        bed.connect(bedLp);
        bedLp.connect(bedGain);
        bedGain.connect(master);

        oscL.start();
        oscR.start();
        bed.start();
        stops.push(() => oscL.stop(), () => oscR.stop(), () => bed.stop());
      } else if (id === 'drone') {
        const freqs = [110, 164.81, 220]; // A2 + E3 + A3 warm pure fifth
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 420;
        lp.connect(master);

        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.value = f;
          const g = ctx.createGain();
          g.gain.value = idx === 0 ? 0.16 : 0.1;
          osc.connect(g);
          g.connect(lp);
          osc.start();
          stops.push(() => osc.stop());
        });
      }

      stopNodesRef.current = stops;
    } catch {
      setActive('off');
    }
  }

  const activeMeta = SOUNDSCAPES.find(s => s.id === active);

  return (
    <div style={{ position: 'relative' }} ref={containerRef}>
      <button
        type="button"
        className={active !== 'off' ? 'btn btn-primary' : 'btn btn-ghost'}
        onClick={() => setOpen(o => !o)}
        title="Focus Audio"
        aria-expanded={open}
        aria-haspopup="dialog"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '7px 12px',
          fontSize: 12.5,
          fontWeight: 600,
          borderRadius: 999,
        }}
      >
        <svg className="compact-tool-icon" aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 16v-4a9 9 0 1 1 18 0v4 M3 14h4v7H5a2 2 0 0 1-2-2Z M21 14h-4v7h2a2 2 0 0 0 2-2Z" />
        </svg>
        <span className={active !== 'off' ? 'ly-eq-bars playing' : 'ly-eq-bars'} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>{activeMeta ? activeMeta.name.split(' ')[0] : 'Focus Audio'}</span>
      </button>

      {open && (
        <div
          className="theme-panel"
          role="dialog"
          aria-label="Focus audio soundscapes"
          style={{
            background: 'var(--ly-color-surface-overlay)',
            border: '1px solid var(--ly-color-border-default)',
            color: 'var(--ly-color-text-primary)',
            width: 'min(340px, 90vw)',
          }}
        >
          <div className="theme-panel-head" style={{ marginBottom: 10 }}>
            <div>
              <b style={{ fontSize: 14 }}>Focus Soundscapes</b>
              <span style={{ color: 'var(--ly-color-text-muted)', display: 'block', fontSize: 11.5 }}>
                Synthesized natively — plays continuously across every studio.
              </span>
            </div>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close" style={{ fontSize: 18, padding: '2px 8px' }}>
              ×
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {SOUNDSCAPES.map(sc => {
              const isOn = active === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => startSoundscape(isOn ? 'off' : sc.id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: isOn ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-subtle)',
                    border: isOn ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                    color: 'var(--ly-color-text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 12.5 }}>{sc.name}</strong>
                    <span className="badge" style={{ fontSize: 9.5 }}>
                      {isOn ? 'PLAYING' : sc.tag}
                    </span>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', lineHeight: 1.35 }}>{sc.desc}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-default)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
              <span>Volume</span>
              <input
                type="range"
                min="0.05"
                max="1"
                step="0.05"
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                style={{ flex: 1 }}
              />
            </label>
            {active !== 'off' && (
              <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => startSoundscape('off')}>
                Mute
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
