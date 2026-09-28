'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { apiBase } from '../../lib/api';

export interface FlameProfile {
  tier: string;
  emoji: string;
  color: string;
  multiplier: number;
  title: string;
  aura: string;
  next_tier: string;
  days_to_next: number;
}

export interface DailyQuest {
  id: string;
  title: string;
  desc: string;
  xp: number;
  completed: boolean;
}

export interface GamificationState {
  streak: number;
  flame: FlameProfile;
  xp: number;
  level: number;
  xp_in_level: number;
  xp_to_next: number;
  shields: number;
  crates: number;
  buddy: {
    name: string;
    active_today: boolean;
    twin_streak: number;
  };
  league: {
    name: string;
    tier: number;
    icon: string;
    rank: number;
    total_competitors: number;
  };
  time_remaining: {
    seconds: number;
    formatted: string;
    is_critical: boolean;
  };
  daily_quests: DailyQuest[];
  badges: any[];
}

// Client-side Web Audio Synthesizer for rich audio rewards
function playChime(type: 'claim' | 'flame' | 'crate' | 'shield') {
  if (typeof window === 'undefined') return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === 'claim') {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 0.35);
      });
    } else if (type === 'crate') {
      const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.06);
        osc.stop(ctx.currentTime + idx * 0.06 + 0.6);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch (e) {
    // Audio context not allowed without interaction
  }
}

export function WorldGamificationEngine() {
  const [data, setData] = useState<GamificationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(43200);
  const [activeTab, setActiveTab] = useState<'flame' | 'quests' | 'squad' | 'leagues'>('flame');

  const fetchStatus = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/api/product/gamification/status`, { headers });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setSecondsLeft(json.time_remaining?.seconds || 43200);
      }
    } catch (e) {
      console.warn('Gamification fetch failed, using fallback state', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 86400));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleClaimQuest = async (questId: string, xp: number) => {
    setBusyAction(questId);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/api/product/gamification/action`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: questId, payload: {} }),
      });
      if (res.ok) {
        playChime('claim');
        showToast(`🎉 Quest Complete! +${xp} Knowledge XP Credited to your Flame!`);
        fetchStatus();
      }
    } catch (e) {
      showToast('Error claiming quest reward.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClaimShield = async () => {
    setBusyAction('shield');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/api/product/gamification/claim-shield`, {
        method: 'POST',
        headers,
      });
      if (res.ok) {
        const json = await res.json();
        playChime('shield');
        showToast(`🛡️ ${json.message}`);
        fetchStatus();
      }
    } catch (e) {
      showToast('Shield claim limit reached.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleNudgeBuddy = async () => {
    setBusyAction('nudge');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/api/product/gamification/squad/nudge`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'nudge', payload: { buddy_name: data?.buddy.name || 'Buddy' } }),
      });
      if (res.ok) {
        const json = await res.json();
        playChime('flame');
        showToast(json.message);
        fetchStatus();
      }
    } catch (e) {
      showToast('Nudge sent to study partner!');
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenCrate = async () => {
    setBusyAction('crate');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/api/product/gamification/open-crate`, {
        method: 'POST',
        headers,
      });
      if (res.ok) {
        const json = await res.json();
        playChime('crate');
        showToast(`🎁 Unlocked: ${json.unlocked_item}`);
        fetchStatus();
      } else {
        showToast('No crates ready yet. Complete daily quests to earn crates!');
      }
    } catch (e) {
      showToast('Could not open crate.');
    } finally {
      setBusyAction(null);
    }
  };

  // Format hours:minutes:seconds
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const countdownFormatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  if (loading && !data) {
    return (
      <div className="card super-gami-card" style={{ padding: 24, textAlign: 'center' }}>
        <div className="loader-orbit" style={{ margin: '0 auto 12px' }} />
        <span>Igniting Knowledge Flame...</span>
      </div>
    );
  }

  const streak = data?.streak || 1;
  const flame = data?.flame || {
    tier: 'Ignition Spark',
    emoji: '🔥',
    color: '#EF4444',
    multiplier: 1.1,
    title: 'Ignited Scholar',
    aura: 'ember-spark',
    next_tier: 'Solar Flare (Day 4)',
    days_to_next: 3,
  };
  const totalXP = data?.xp || 140;
  const level = data?.level || 1;
  const shields = data?.shields || 2;
  const crates = data?.crates || 1;
  const buddy = data?.buddy || { name: 'Aarav K. (Scholar)', active_today: true, twin_streak: 4 };
  const league = data?.league || { name: 'Gold Polymath', tier: 3, icon: '🥇', rank: 12, total_competitors: 30 };
  const dailyQuests = data?.daily_quests || [];

  return (
    <section className="super-gami-container card" aria-label="Global Knowledge Streak & Super Gamification">
      {toast && (
        <div className="gami-toast" role="status">
          {toast}
        </div>
      )}

      {/* Hero Streak Flame Banner */}
      <div className="gami-flame-hero" style={{ borderColor: `${flame.color}66` }}>
        <div className="flame-avatar-wrap">
          <div className="flame-halo" style={{ background: `radial-gradient(circle, ${flame.color}55 0%, transparent 70%)` }} />
          <div className="flame-core" style={{ textShadow: `0 0 24px ${flame.color}` }}>
            {flame.emoji}
          </div>
          <div className="flame-streak-badge" style={{ borderColor: flame.color }}>
            {streak}d
          </div>
        </div>

        <div className="flame-details">
          <div className="flame-tier-tag" style={{ color: flame.color }}>
            {flame.tier.toUpperCase()} · TIER {league.tier}
          </div>
          <h2 className="flame-title">
            {streak} Day Knowledge Flame
          </h2>
          <p className="flame-subtitle">
            {flame.title} · <strong style={{ color: '#10B981' }}>{flame.multiplier}x XP Multiplier Active</strong>
          </p>
          <div className="flame-next-tier">
            <span>Next Ascension: <b>{flame.next_tier}</b></span>
            {flame.days_to_next > 0 && <small> ({flame.days_to_next} days to evolve)</small>}
          </div>
        </div>

        {/* Live Hourglass Countdown */}
        <div className="streak-countdown-box">
          <div className="countdown-eyebrow">
            <span>⏳ STREAK EXPIRES IN</span>
            <span className="live-dot" />
          </div>
          <div className="countdown-time">{countdownFormatted}</div>
          <div className="countdown-foot">
            <span className="badge-shield">
              🛡️ {shields} {shields === 1 ? 'Shield' : 'Shields'} Active
            </span>
          </div>
        </div>
      </div>

      {/* Gamification Navigation Tabs */}
      <div className="gami-tabs">
        <button
          className={`gami-tab-btn ${activeTab === 'flame' ? 'active' : ''}`}
          onClick={() => setActiveTab('flame')}
        >
          🔥 Flame & Shield
        </button>
        <button
          className={`gami-tab-btn ${activeTab === 'quests' ? 'active' : ''}`}
          onClick={() => setActiveTab('quests')}
        >
          🎯 Daily Bounties ({dailyQuests.filter((q) => q.completed).length}/{dailyQuests.length})
        </button>
        <button
          className={`gami-tab-btn ${activeTab === 'squad' ? 'active' : ''}`}
          onClick={() => setActiveTab('squad')}
        >
          👥 Squad Twin Flame
        </button>
        <button
          className={`gami-tab-btn ${activeTab === 'leagues' ? 'active' : ''}`}
          onClick={() => setActiveTab('leagues')}
        >
          🏆 {league.name} League
        </button>
      </div>

      {/* Tab 1: Flame & Shield Arsenal */}
      {activeTab === 'flame' && (
        <div className="gami-tab-content">
          <div className="gami-stats-grid">
            <div className="gami-stat-card">
              <span className="stat-label">Cognitive XP</span>
              <strong className="stat-value">{totalXP.toLocaleString()} XP</strong>
              <small className="stat-meta">Level {level} Scholar</small>
            </div>

            <div className="gami-stat-card">
              <span className="stat-label">Streak Shields</span>
              <strong className="stat-value">🛡️ {shields} / 5</strong>
              <small className="stat-meta">Auto-protects missed days</small>
            </div>

            <div className="gami-stat-card">
              <span className="stat-label">Mystery Crates</span>
              <strong className="stat-value">🎁 {crates} Ready</strong>
              <small className="stat-meta">Unlocked via quests</small>
            </div>

            <div className="gami-stat-card">
              <span className="stat-label">Twin Flame Streak</span>
              <strong className="stat-value">🔥👥 {buddy.twin_streak}d</strong>
              <small className="stat-meta">Mutual squad streak</small>
            </div>
          </div>

          <div className="gami-action-row" style={{ marginTop: 16 }}>
            <button
              className="btn btn-brand"
              onClick={handleClaimShield}
              disabled={busyAction === 'shield' || shields >= 5}
            >
              {busyAction === 'shield' ? 'Activating…' : '🛡️ Claim Emergency Shield'}
            </button>

            <button
              className="btn btn-primary"
              onClick={handleOpenCrate}
              disabled={busyAction === 'crate' || crates <= 0}
            >
              {busyAction === 'crate' ? 'Opening Loot Crate…' : `🎁 Open Mystery Crate (${crates})`}
            </button>

            <Link href="/practice" className="btn btn-ghost">
              ⚡ Practice Test (+75 XP)
            </Link>

            <Link href="/tutor" className="btn btn-ghost">
              🤖 Ask AI Tutor (+50 XP)
            </Link>
          </div>
        </div>
      )}

      {/* Tab 2: Daily Knowledge Bounties */}
      {activeTab === 'quests' && (
        <div className="gami-tab-content">
          <p className="tab-lead-text">
            Complete daily learning micro-tasks to ignite your knowledge streak, earn XP multipliers, and unlock ascension crates!
          </p>

          <div className="quest-list">
            {dailyQuests.map((quest) => (
              <div key={quest.id} className={`quest-item ${quest.completed ? 'completed' : ''}`}>
                <div className="quest-check-icon">
                  {quest.completed ? '✅' : '⚡'}
                </div>
                <div className="quest-info">
                  <div className="quest-title-row">
                    <strong>{quest.title}</strong>
                    <span className="quest-xp-tag">+{quest.xp} XP</span>
                  </div>
                  <p className="quest-desc">{quest.desc}</p>
                </div>
                <div className="quest-action">
                  {quest.completed ? (
                    <span className="badge-completed">Claimed</span>
                  ) : (
                    <button
                      className="btn btn-brand btn-sm"
                      onClick={() => handleClaimQuest(quest.id, quest.xp)}
                      disabled={busyAction === quest.id}
                    >
                      {busyAction === quest.id ? 'Claiming…' : 'Complete & Claim'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Study Squad Twin Flame */}
      {activeTab === 'squad' && (
        <div className="gami-tab-content">
          <div className="squad-card">
            <div className="squad-header">
              <div>
                <span className="eyebrow">MUTUAL STUDY FLAME (SNAP-STYLE)</span>
                <h3>Twin Flame with {buddy.name}</h3>
              </div>
              <div className="squad-twin-badge">
                🔥👥 {buddy.twin_streak} Days
              </div>
            </div>

            <p className="squad-desc">
              Just like Snapchat streaks, your <b>Twin Flame</b> burns only when both you and your study partner complete at least one learning activity daily. If either of you forgets, the flame goes out unless protected by a Streak Shield!
            </p>

            <div className="squad-members-row">
              <div className="member-status-pill">
                <span className="member-avatar">🎓</span>
                <div>
                  <strong>You</strong>
                  <small style={{ color: '#10B981', display: 'block' }}>● Active Today</small>
                </div>
              </div>

              <span className="squad-link-icon">⚡ Twin Linked ⚡</span>

              <div className="member-status-pill">
                <span className="member-avatar">🚀</span>
                <div>
                  <strong>{buddy.name}</strong>
                  <small style={{ color: buddy.active_today ? '#10B981' : '#F59E0B', display: 'block' }}>
                    {buddy.active_today ? '● Completed Goal' : '⏳ Needs Nudge'}
                  </small>
                </div>
              </div>
            </div>

            <div className="squad-action-bar">
              <button
                className="btn btn-brand"
                onClick={handleNudgeBuddy}
                disabled={busyAction === 'nudge'}
              >
                {busyAction === 'nudge' ? 'Nudging…' : `⚡ Nudge ${buddy.name.split(' ')[0]} to Protect Streak`}
              </button>
              <Link href="/study-rooms" className="btn btn-ghost">
                🎙️ Start Live Study Call
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Global Scholar Leagues */}
      {activeTab === 'leagues' && (
        <div className="gami-tab-content">
          <div className="league-banner">
            <div className="league-icon-lg">{league.icon}</div>
            <div>
              <span className="eyebrow">GLOBAL WEEKLY COMPETITION</span>
              <h3>{league.name} League (Division III)</h3>
              <p className="league-rank-meta">
                You are currently ranked <b>#{league.rank}</b> out of {league.total_competitors} scholars worldwide.
              </p>
            </div>
          </div>

          <div className="league-ladder">
            <div className="ladder-tier active">
              <span className="ladder-pos">#1-3</span>
              <span className="ladder-name">Promotion Zone (Advances to Platinum Titan)</span>
              <span className="ladder-reward">🏆 +300 XP + Glory Trophy</span>
            </div>
            <div className="ladder-tier current">
              <span className="ladder-pos">#{league.rank}</span>
              <span className="ladder-name">You ({totalXP} XP)</span>
              <span className="ladder-reward">🛡️ Safe Zone</span>
            </div>
            <div className="ladder-tier">
              <span className="ladder-pos">#28-30</span>
              <span className="ladder-name">Relegation Zone (Demoted to Silver)</span>
              <span className="ladder-reward">⚠️ At Risk</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
