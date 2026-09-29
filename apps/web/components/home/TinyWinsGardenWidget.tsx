'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface PlantSummary {
  id: string;
  concept: string;
  subject: string;
  stage: 'seed' | 'sprout' | 'bud' | 'flower' | 'golden_tree';
  stage_level: number;
  next_review_in_days: number;
  reviews_completed: number;
  question: string;
  answer: string;
}

const INITIAL_PLANTS: PlantSummary[] = [
  {
    id: 'seed-newton-3',
    concept: "Newton's Third Law (Action-Reaction)",
    subject: "Physics",
    stage: 'golden_tree',
    stage_level: 5,
    next_review_in_days: 14,
    reviews_completed: 7,
    question: "What does Newton's 3rd Law state about forces between interacting bodies?",
    answer: "For every action, there is an equal and opposite reaction (F_AB = -F_BA)."
  },
  {
    id: 'seed-mitochondria',
    concept: "Mitochondria Oxidative Phosphorylation",
    subject: "Biology",
    stage: 'bud',
    stage_level: 3,
    next_review_in_days: 0,
    reviews_completed: 2,
    question: "Where in the mitochondria does ATP synthesis occur?",
    answer: "On the inner mitochondrial cristae membrane via ATP Synthase."
  },
  {
    id: 'seed-iambic',
    concept: "Shakespearean Iambic Pentameter",
    subject: "English Literature",
    stage: 'sprout',
    stage_level: 2,
    next_review_in_days: 0,
    reviews_completed: 1,
    question: "Describe the rhythm of one line of iambic pentameter.",
    answer: "Ten syllables consisting of five iambs (da-DUM da-DUM da-DUM da-DUM da-DUM)."
  },
  {
    id: 'seed-quadratic',
    concept: "Quadratic Formula Derivation",
    subject: "Mathematics",
    stage: 'flower',
    stage_level: 4,
    next_review_in_days: 3,
    reviews_completed: 4,
    question: "What is the quadratic formula to solve ax² + bx + c = 0?",
    answer: "x = (-b ± √(b² - 4ac)) / (2a)."
  }
];

export function TinyWinsGardenWidget() {
  const [plants, setPlants] = useState<PlantSummary[]>(INITIAL_PLANTS);
  const [retention, setRetention] = useState<number>(96);
  const [activePlant, setActivePlant] = useState<PlantSummary | null>(null);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const stageIcons: Record<string, string> = {
    seed: '🌱',
    sprout: '🌿',
    bud: '🌷',
    flower: '🌸',
    golden_tree: '🌳'
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem('lyceum_tiny_wins_garden_v2');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.plants && parsed.plants.length > 0) {
          setPlants(parsed.plants.slice(0, 4));
          setRetention(parsed.retention || 96);
        }
      }
    } catch {}
  }, []);

  const duePlants = plants.filter(p => p.next_review_in_days === 0);

  function waterPlant(quality: number) {
    if (!activePlant) return;

    // Play chime sound
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
      osc.frequency.exponentialRampToValueAtTime(1046.50, ctx.currentTime + 0.2); // C6
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}

    const updated = plants.map(p => {
      if (p.id === activePlant.id) {
        const nextDays = quality >= 3 ? Math.max(3, p.reviews_completed * 2) : 1;
        const newLevel = Math.min(5, p.stage_level + (quality >= 3 ? 1 : 0));
        const stages = ['seed', 'sprout', 'bud', 'flower', 'golden_tree'] as const;
        return {
          ...p,
          next_review_in_days: nextDays,
          reviews_completed: p.reviews_completed + 1,
          stage_level: newLevel,
          stage: stages[newLevel - 1]
        };
      }
      return p;
    });

    setPlants(updated);
    setSuccessToast(`🚿 Watered "${activePlant.concept}"! Growth stage advanced! 🌱`);
    setActivePlant(null);
    setFlipped(false);
    setTimeout(() => setSuccessToast(null), 4000);
  }

  return (
    <section
      style={{
        background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(15, 23, 42, 0.9) 100%)',
        border: '1px solid rgba(34, 197, 94, 0.35)',
        borderRadius: '20px',
        padding: '24px',
        margin: '20px 0',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '3px 10px', background: 'rgba(34, 197, 94, 0.2)', border: '1px solid rgba(34, 197, 94, 0.4)', borderRadius: '999px', fontSize: '11px', fontWeight: 700, color: '#4ade80', marginBottom: '8px' }}>
            <span>🌱</span> SUPERMEMO SM-2 SPACED REPETITION
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🪴 Tiny Wins Botanical Garden
          </h2>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0 0' }}>
            Water your memory concept beds today to anchor them into permanent retention.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', background: 'rgba(0,0,0,0.3)', padding: '8px 14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Retention</div>
              <div style={{ fontSize: '18px', fontWeight: 900, color: '#4ade80' }}>{retention}%</div>
            </div>
            <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Due Today</div>
              <div style={{ fontSize: '18px', fontWeight: 900, color: duePlants.length > 0 ? '#f87171' : '#38bdf8' }}>
                {duePlants.length}
              </div>
            </div>
          </div>

          <Link
            href="/tiny-wins-garden"
            style={{
              padding: '9px 18px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              boxShadow: '0 4px 14px rgba(34, 197, 94, 0.4)',
              whiteSpace: 'nowrap'
            }}
          >
            Open Garden →
          </Link>
        </div>
      </div>

      {successToast && (
        <div style={{ background: 'rgba(34, 197, 94, 0.25)', border: '1px solid #22c55e', borderRadius: '10px', padding: '10px 16px', marginBottom: '14px', color: '#86efac', fontSize: '13px', fontWeight: 700 }}>
          {successToast}
        </div>
      )}

      {/* Concept Beds Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
        {plants.map(p => {
          const isDue = p.next_review_in_days === 0;
          return (
            <div
              key={p.id}
              onClick={() => { setActivePlant(p); setFlipped(false); }}
              style={{
                background: isDue ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.18) 0%, rgba(15, 23, 42, 0.95) 100%)' : 'rgba(15, 23, 42, 0.75)',
                border: isDue ? '1px solid rgba(34, 197, 94, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '16px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'all 0.2s',
                boxShadow: isDue ? '0 4px 16px rgba(34, 197, 94, 0.2)' : 'none'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '28px' }}>{stageIcons[p.stage] || '🌱'}</span>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    background: isDue ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.06)',
                    color: isDue ? '#f87171' : '#94a3b8',
                    border: isDue ? '1px solid #ef4444' : 'none'
                  }}>
                    {isDue ? '💧 Due Today' : `${p.next_review_in_days}d`}
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc', marginBottom: '4px', lineHeight: 1.3 }}>
                  {p.concept}
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                  {p.subject} • Watered {p.reviews_completed}x
                </div>
              </div>

              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: '#4ade80', fontWeight: 600 }}>
                  Stage {p.stage_level}/5
                </span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8' }}>
                  Review & Water 🚿
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Review Modal */}
      {activePlant && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 120, padding: '16px' }}>
          <div style={{ background: '#0f172a', border: '1px solid rgba(34, 197, 94, 0.45)', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '480px', textAlign: 'center' }}>
            <span style={{ fontSize: '42px' }}>{stageIcons[activePlant.stage]}</span>
            <div style={{ fontSize: '11px', color: '#4ade80', textTransform: 'uppercase', fontWeight: 800, marginTop: '6px' }}>
              Spaced Repetition Review • {activePlant.subject}
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '6px 0 16px 0', color: '#fff' }}>
              {activePlant.concept}
            </h3>

            <div
              onClick={() => setFlipped(!flipped)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '14px',
                padding: '18px',
                minHeight: '100px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                cursor: 'pointer',
                marginBottom: '16px'
              }}
            >
              <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase', marginBottom: '6px' }}>
                {flipped ? '💡 Answer (Click to hide)' : '❓ Active Recall Question'}
              </div>
              <div style={{ fontSize: '14px', color: flipped ? '#4ade80' : '#fff', lineHeight: 1.5 }}>
                {flipped ? activePlant.answer : activePlant.question}
              </div>
              <span style={{ fontSize: '10px', color: '#64748b', marginTop: '8px' }}>
                {flipped ? 'Tap to flip back' : 'Tap to reveal answer'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
              <button
                type="button"
                onClick={() => waterPlant(2)}
                style={{ padding: '8px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Hard 🌧️
              </button>
              <button
                type="button"
                onClick={() => waterPlant(3)}
                style={{ padding: '8px', borderRadius: '10px', background: 'rgba(234, 179, 8, 0.2)', border: '1px solid #eab308', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Good ⛅
              </button>
              <button
                type="button"
                onClick={() => waterPlant(5)}
                style={{ padding: '8px', borderRadius: '10px', background: 'rgba(34, 197, 94, 0.25)', border: '1px solid #22c55e', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Mastered 🌟
              </button>
            </div>

            <button
              type="button"
              onClick={() => { setActivePlant(null); setFlipped(false); }}
              style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '12px', cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
