'use client';

import React, { useState, useEffect, useRef } from 'react';

export default function QuietSignalPage() {
  const [activeTab, setActiveTab] = useState<'signals' | 'resets'>('signals');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showVisualWave, setShowVisualWave] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  
  // 4-7-8 Breathing state
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathCount, setBreathCount] = useState(4);
  const [isBreathingActive, setIsBreathingActive] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  // Web Audio Synthesizer for Tibetan Bowl (432Hz)
  function playTibetanBowl(freq: number = 432, duration: number = 5) {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
      setIsPlayingAudio(true);
      setTimeout(() => setIsPlayingAudio(false), duration * 1000);
    } catch (e) {
      console.error(e);
    }
  }

  // Zen Chime 3-Tone
  function playZenChime() {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();

      [528, 660, 792].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.35);

        gain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.35);
        gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + idx * 0.35 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.35 + 2.0);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + idx * 0.35);
        osc.stop(ctx.currentTime + idx * 0.35 + 2.0);
      });
      setIsPlayingAudio(true);
      setTimeout(() => setIsPlayingAudio(false), 2500);
    } catch (e) {}
  }

  // Trigger Visual Wave
  function triggerVisualPulse() {
    setShowVisualWave(true);
    playTibetanBowl(432, 6);
    setTimeout(() => setShowVisualWave(false), 8000);
  }

  // Countdown Gong
  function startCleanUpTimer(seconds: number = 60) {
    setTimerSeconds(seconds);
    playZenChime();
  }

  useEffect(() => {
    if (timerSeconds === null || timerSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimerSeconds(s => (s !== null && s > 1 ? s - 1 : (playTibetanBowl(300, 3), null)));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerSeconds]);

  // Breathing Loop
  useEffect(() => {
    if (!isBreathingActive) return;
    let timer: NodeJS.Timeout;

    if (breathPhase === 'Inhale') {
      if (breathCount > 1) {
        timer = setTimeout(() => setBreathCount(c => c - 1), 1000);
      } else {
        setBreathPhase('Hold');
        setBreathCount(7);
      }
    } else if (breathPhase === 'Hold') {
      if (breathCount > 1) {
        timer = setTimeout(() => setBreathCount(c => c - 1), 1000);
      } else {
        setBreathPhase('Exhale');
        setBreathCount(8);
      }
    } else if (breathPhase === 'Exhale') {
      if (breathCount > 1) {
        timer = setTimeout(() => setBreathCount(c => c - 1), 1000);
      } else {
        setBreathPhase('Inhale');
        setBreathCount(4);
      }
    }

    return () => clearTimeout(timer);
  }, [isBreathingActive, breathPhase, breathCount]);

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc', position: 'relative' }}>
      {/* Full-screen Visual Aura when triggered */}
      {showVisualWave && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle, rgba(20, 184, 166, 0.4) 0%, rgba(15, 23, 42, 0.95) 80%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999,
          animation: 'pulse 3s infinite'
        }}>
          <span style={{ fontSize: '72px', marginBottom: '20px' }}>👀</span>
          <h1 style={{ fontSize: '48px', fontWeight: 900, color: '#2dd4bf', margin: '0 0 12px 0' }}>
            Eyes On Me
          </h1>
          <p style={{ fontSize: '20px', color: '#cbd5e1' }}>Pause talking • Turn towards the teacher board</p>
          <button
            onClick={() => setShowVisualWave(false)}
            style={{ marginTop: '30px', padding: '10px 24px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '10px', color: '#fff', cursor: 'pointer' }}
          >
            Dismiss Alert
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(20, 184, 166, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(20, 184, 166, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(20, 184, 166, 0.2)', border: '1px solid rgba(20, 184, 166, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#2dd4bf', marginBottom: '12px' }}>
            <span>🧘</span> CLASSROOM ZEN • SOUND CHIMES & COGNITIVE RESETS
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
            Quiet Signal & Learning Reset
          </h1>
          <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '650px' }}>
            Calm chaotic classrooms in 3 seconds without raising your voice. Web Audio acoustic harmonics, attention waves, 4-7-8 guided breathing, and focus frequency soundscapes.
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: '8px', background: 'rgba(0,0,0,0.3)', padding: '6px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={() => setActiveTab('signals')}
            style={{ padding: '8px 16px', borderRadius: '8px', background: activeTab === 'signals' ? 'rgba(20, 184, 166, 0.3)' : 'transparent', border: activeTab === 'signals' ? '1px solid #14b8a6' : 'none', color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
          >
            🔔 Quiet Signals
          </button>
          <button
            onClick={() => setActiveTab('resets')}
            style={{ padding: '8px 16px', borderRadius: '8px', background: activeTab === 'resets' ? 'rgba(59, 130, 246, 0.3)' : 'transparent', border: activeTab === 'resets' ? '1px solid #3b82f6' : 'none', color: '#ffffff', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
          >
            🧠 Learning Resets
          </button>
        </div>
      </div>

      {/* TAB 1: Quiet Signals */}
      {activeTab === 'signals' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          {/* Tibetan Singing Bowl */}
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(20, 184, 166, 0.3)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>🔔</span>
              <h3 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                Tibetan Singing Bowl (432Hz)
              </h3>
              <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Pure harmonic sine wave modeled after Himalayan singing bowls. Instantly relaxes auditory overstimulation.
              </p>
            </div>
            <button
              onClick={() => playTibetanBowl(432, 6)}
              style={{ padding: '12px', background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              🔊 Strike Tibetan Bowl (6s)
            </button>
          </div>

          {/* Three-Tone Zen Chime */}
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>✨</span>
              <h3 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                Three-Tone Zen Chime (528Hz)
              </h3>
              <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Ascending Solfeggio harmonic triad signaling smooth transition from group talk to focused listening.
              </p>
            </div>
            <button
              onClick={playZenChime}
              style={{ padding: '12px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              🎵 Play 3-Tone Chime
            </button>
          </div>

          {/* Eyes On Me Visual Wave */}
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>👀</span>
              <h3 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                &quot;Eyes On Me&quot; Visual Aura
              </h3>
              <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Full-screen optical aura command. Commands immediate classroom stillness without audio startling.
              </p>
            </div>
            <button
              onClick={triggerVisualPulse}
              style={{ padding: '12px', background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              ⚡ Flash Visual Aura
            </button>
          </div>

          {/* Clean-up Gong Timer */}
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>⏳</span>
              <h3 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                60-Second Clean-up Bell
              </h3>
              <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Countdown timer for lab clean-up, returning to desks, or closing laptop lids.
              </p>
            </div>
            <button
              onClick={() => startCleanUpTimer(60)}
              style={{ padding: '12px', background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              {timerSeconds !== null ? `⏳ ${timerSeconds}s Remaining...` : '▶ Start 60s Clean-up'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Learning Resets */}
      {activeTab === 'resets' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {/* 4-7-8 Breathing Bubble */}
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(20, 184, 166, 0.3)', borderRadius: '20px', padding: '32px', textAlign: 'center' }}>
            <h3 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
              🌬️ 4-7-8 Deep Breathing Bubble
            </h3>
            <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 24px 0' }}>
              Activate the parasympathetic nervous system to reduce test anxiety and reset cognitive focus.
            </p>

            {/* Expanding Bubble */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '220px', margin: '20px 0' }}>
              <div
                style={{
                  width: breathPhase === 'Inhale' ? '180px' : breathPhase === 'Hold' ? '180px' : '90px',
                  height: breathPhase === 'Inhale' ? '180px' : breathPhase === 'Hold' ? '180px' : '90px',
                  borderRadius: '50%',
                  background: breathPhase === 'Inhale' ? 'radial-gradient(circle, #2dd4bf 0%, #0d9488 100%)' : breathPhase === 'Hold' ? 'radial-gradient(circle, #38bdf8 0%, #0284c7 100%)' : 'radial-gradient(circle, #a855f7 0%, #7e22ce 100%)',
                  boxShadow: '0 0 50px rgba(45, 212, 191, 0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  transition: breathPhase === 'Inhale' ? 'all 4s ease-out' : breathPhase === 'Exhale' ? 'all 8s ease-in' : 'none',
                  color: '#ffffff',
                  fontWeight: 800
                }}
              >
                <div style={{ fontSize: '20px' }}>{isBreathingActive ? breathPhase : 'Ready'}</div>
                <div style={{ fontSize: '32px' }}>{isBreathingActive ? breathCount : '4-7-8'}</div>
              </div>
            </div>

            <button
              onClick={() => {
                if (!isBreathingActive) {
                  setIsBreathingActive(true);
                  setBreathPhase('Inhale');
                  setBreathCount(4);
                  playTibetanBowl(432, 4);
                } else {
                  setIsBreathingActive(false);
                }
              }}
              style={{
                padding: '12px 32px',
                background: isBreathingActive ? '#ef4444' : 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              {isBreathingActive ? '⏹ Stop Breathing Guide' : '▶ Start 60s Breathing Reset'}
            </button>
          </div>

          {/* Physical Desk & Brain Gym */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#38bdf8', marginBottom: '6px' }}>
                👀 20-20-20 Eye Strain Reset (30s)
              </div>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: 0 }}>
                Look away from your screen or workbook at an object at least 20 feet away for 20 seconds. Blink gently 10 times to re-lubricate corneal surface.
              </p>
            </div>

            <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#fbbf24', marginBottom: '6px' }}>
                🤸 Cross-Lateral Brain Gym Workout (45s)
              </div>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: 0 }}>
                Touch right elbow to left knee, then left elbow to right knee 10 times. Cross-lateral movement stimulates communication between left and right brain hemispheres.
              </p>
            </div>

            <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#c084fc', marginBottom: '6px' }}>
                🎧 432Hz Deep Focus Soundscape
              </div>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 10px 0' }}>
                Continuous harmonic background tone for independent study blocks and individual writing.
              </p>
              <button
                onClick={() => playTibetanBowl(432, 15)}
                style={{ padding: '8px 16px', background: 'rgba(168, 85, 247, 0.2)', border: '1px solid #a855f7', borderRadius: '8px', color: '#d8b4fe', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                🔊 Play 15s Focus Soundscape
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
