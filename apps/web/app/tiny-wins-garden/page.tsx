'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '../../lib/shell/AppShell';
import { PageHeader } from '../../lib/shell/PageHeader';
import { ContentContainer } from '../../lib/shell/ContentContainer';
import { StatusBadge } from '../../lib/experience/StatusBadge';
import Icon from '../../components/Icons';

export interface ConceptPlant {
  id: string;
  concept: string;
  subject: string;
  question: string;
  answer: string;
  stage: 'seed' | 'sprout' | 'bud' | 'flower' | 'golden_tree';
  stage_level: number; // 1 to 5
  reviews_completed: number;
  next_review_in_days: number;
  last_watered: string;
  interval_days: number;
  ease_factor: number;
}

const DEFAULT_PLANTS: ConceptPlant[] = [
  {
    id: 'seed-newton-3',
    concept: "Newton's Third Law (Action-Reaction)",
    subject: "Physics",
    question: "What does Newton's 3rd Law state about forces between interacting bodies?",
    answer: "For every action, there is an equal and opposite reaction. Forces always occur in matched pairs acting on different bodies simultaneously (F_AB = -F_BA).",
    stage: 'golden_tree',
    stage_level: 5,
    reviews_completed: 7,
    next_review_in_days: 14,
    last_watered: '2 days ago',
    interval_days: 14,
    ease_factor: 2.6
  },
  {
    id: 'seed-quadratic',
    concept: "Quadratic Formula Derivation",
    subject: "Mathematics",
    question: "What is the quadratic formula to solve ax² + bx + c = 0?",
    answer: "x = (-b ± √(b² - 4ac)) / (2a). Derived by completing the square on the standard polynomial equation.",
    stage: 'flower',
    stage_level: 4,
    reviews_completed: 4,
    next_review_in_days: 3,
    last_watered: 'Yesterday',
    interval_days: 6,
    ease_factor: 2.45
  },
  {
    id: 'seed-mitochondria',
    concept: "Mitochondria Oxidative Phosphorylation",
    subject: "Biology",
    question: "Where in the mitochondria does ATP synthesis occur and by what enzyme?",
    answer: "On the inner mitochondrial cristae membrane via ATP Synthase driven by the chemiosmotic proton gradient (H+ flux).",
    stage: 'bud',
    stage_level: 3,
    reviews_completed: 2,
    next_review_in_days: 0,
    last_watered: '3 days ago',
    interval_days: 3,
    ease_factor: 2.2
  },
  {
    id: 'seed-iambic',
    concept: "Shakespearean Iambic Pentameter",
    subject: "English Literature",
    question: "Describe the rhythm and syllable count of one line of iambic pentameter.",
    answer: "Ten syllables consisting of five iambs (unstressed followed by stressed syllable: da-DUM da-DUM da-DUM da-DUM da-DUM).",
    stage: 'sprout',
    stage_level: 2,
    reviews_completed: 1,
    next_review_in_days: 0,
    last_watered: '4 days ago',
    interval_days: 2,
    ease_factor: 2.1
  },
  {
    id: 'seed-electrolysis',
    concept: "Electrolysis of Molten Sodium Chloride",
    subject: "Chemistry",
    question: "What products form at the anode and cathode during electrolysis of molten NaCl?",
    answer: "Cathode (Reduction): Na+ + e- -> Na (liquid sodium). Anode (Oxidation): 2Cl- -> Cl2(g) + 2e- (chlorine gas).",
    stage: 'seed',
    stage_level: 1,
    reviews_completed: 0,
    next_review_in_days: 0,
    last_watered: 'Never',
    interval_days: 1,
    ease_factor: 2.0
  },
  {
    id: 'seed-tenses',
    concept: "Present Perfect vs. Past Simple",
    subject: "English Grammar",
    question: "When do you use Present Perfect instead of Past Simple?",
    answer: "Use Present Perfect (has/have + V3) for actions with relevance to the present or unspecified time. Use Past Simple (V2) for actions completed at a specific finished past time.",
    stage: 'sprout',
    stage_level: 2,
    reviews_completed: 2,
    next_review_in_days: 1,
    last_watered: 'Yesterday',
    interval_days: 2,
    ease_factor: 2.3
  }
];

export default function TinyWinsGardenPage() {
  const [plants, setPlants] = useState<ConceptPlant[]>(DEFAULT_PLANTS);
  const [retention, setRetention] = useState<number>(96);
  const [streakDays, setStreakDays] = useState<number>(5);
  const [activeReviewPlant, setActiveReviewPlant] = useState<ConceptPlant | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [wateringMessage, setWateringMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'due' | 'trees' | 'seeds'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  
  // New seed form modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newConcept, setNewConcept] = useState('');
  const [newSubject, setNewSubject] = useState('Science');
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  const stageIcons = {
    seed: '🌱',
    sprout: '🌿',
    bud: '🌷',
    flower: '🌸',
    golden_tree: '🌳'
  };

  const stageNames = {
    seed: 'Fresh Seed',
    sprout: 'Green Sprout',
    bud: 'Budding Concept',
    flower: 'Blooming Flower',
    golden_tree: 'Golden Master Tree'
  };

  // Sound synthesis via Web Audio API (zero external assets needed)
  function playWaterChime() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.35); // D6
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {}
  }

  // Load from LocalStorage + Backend
  useEffect(() => {
    try {
      const cached = localStorage.getItem('lyceum_tiny_wins_garden_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.plants && parsed.plants.length > 0) {
          setPlants(parsed.plants);
          setRetention(parsed.retention || 96);
          setStreakDays(parsed.streakDays || 5);
        }
      }
    } catch {}

    // Background sync with API
    fetch('/api/classroom-powerhouse/spaced-repetition/garden')
      .then(res => res.json())
      .then(data => {
        if (data.garden && data.garden.plants && data.garden.plants.length > 0) {
          // Merge missing backend plants if needed
          setRetention(data.garden.retention_score || 96);
        }
      })
      .catch(() => {});
  }, []);

  function saveGardenState(newPlants: ConceptPlant[], newRetention: number, newStreak: number) {
    setPlants(newPlants);
    setRetention(newRetention);
    setStreakDays(newStreak);
    try {
      localStorage.setItem('lyceum_tiny_wins_garden_v2', JSON.stringify({
        plants: newPlants,
        retention: newRetention,
        streakDays: newStreak
      }));
    } catch {}
  }

  // SuperMemo SM-2 Watering Execution
  async function handleWater(quality: number) {
    if (!activeReviewPlant) return;

    playWaterChime();

    // SM-2 Spaced Repetition Algorithm
    const plant = activeReviewPlant;
    let ef = plant.ease_factor;
    // SM-2 EF formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    ef = Math.round(ef * 100) / 100;

    let newInterval = 1;
    let newLevel = plant.stage_level;
    let newStage = plant.stage;

    if (quality < 3) {
      // Failed recall - reset to seed
      newInterval = 1;
      newLevel = Math.max(1, plant.stage_level - 1);
    } else {
      // Successful recall - scale interval
      if (plant.reviews_completed === 0) {
        newInterval = 1;
      } else if (plant.reviews_completed === 1) {
        newInterval = 3;
      } else {
        newInterval = Math.round(plant.interval_days * ef);
      }
      newLevel = Math.min(5, plant.stage_level + 1);
    }

    if (newLevel === 1) newStage = 'seed';
    else if (newLevel === 2) newStage = 'sprout';
    else if (newLevel === 3) newStage = 'bud';
    else if (newLevel === 4) newStage = 'flower';
    else newStage = 'golden_tree';

    const updatedPlants = plants.map(p => {
      if (p.id === plant.id) {
        return {
          ...p,
          stage: newStage as any,
          stage_level: newLevel,
          reviews_completed: p.reviews_completed + 1,
          next_review_in_days: newInterval,
          last_watered: 'Just now',
          interval_days: newInterval,
          ease_factor: ef
        };
      }
      return p;
    });

    const newRetention = Math.min(99, Math.round(retention + (quality >= 3 ? 0.8 : -1.2)));
    const newStreak = streakDays + 1;

    saveGardenState(updatedPlants, newRetention, newStreak);

    // Call backend API in background for synchronization
    fetch('/api/classroom-powerhouse/spaced-repetition/water-seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plant_id: plant.id,
        recall_quality: quality
      })
    }).catch(() => {});

    const qualityLabels: Record<number, string> = {
      1: 'Seed nurtured. We will review again tomorrow! 💧',
      2: 'Good effort! Concept is stabilizing. 🌱',
      3: 'Solid recall! Your concept sprout is growing healthy! 🌿',
      4: 'Excellent mastery! Blooming into flower! 🌸',
      5: 'Perfection! Concept rooted as a Golden Tree! 🌳✨'
    };

    setWateringMessage(`🚿 Watered "${plant.concept}"! ${qualityLabels[quality] || 'Next review scheduled.'}`);
    setActiveReviewPlant(null);
    setIsFlipped(false);
    setTimeout(() => setWateringMessage(null), 5000);
  }

  // Quick 1-click water without opening modal
  function handleQuickWater(p: ConceptPlant, e: React.MouseEvent) {
    e.stopPropagation();
    setActiveReviewPlant(p);
    setIsFlipped(false);
  }

  // Add new plant seed
  function handleAddPlant(e: React.FormEvent) {
    e.preventDefault();
    if (!newConcept.trim()) return;

    const newPlant: ConceptPlant = {
      id: `seed-user-${Date.now()}`,
      concept: newConcept.trim(),
      subject: newSubject.trim() || 'General Studies',
      question: newQuestion.trim() || `What are the core principles of ${newConcept.trim()}?`,
      answer: newAnswer.trim() || `Key concepts and definitions for ${newConcept.trim()}.`,
      stage: 'seed',
      stage_level: 1,
      reviews_completed: 0,
      next_review_in_days: 0,
      last_watered: 'Just planted',
      interval_days: 1,
      ease_factor: 2.5
    };

    const updated = [newPlant, ...plants];
    saveGardenState(updated, retention, streakDays);
    setNewConcept('');
    setNewQuestion('');
    setNewAnswer('');
    setShowAddModal(false);
    setWateringMessage(`🌱 Planted new seed: "${newPlant.concept}" in your Botanical Garden!`);
    setTimeout(() => setWateringMessage(null), 4000);
  }

  // Filtered list
  const dueCount = plants.filter(p => p.next_review_in_days === 0).length;
  const treeCount = plants.filter(p => p.stage === 'golden_tree').length;
  const seedCount = plants.filter(p => p.stage === 'seed' || p.stage === 'sprout').length;

  const filteredPlants = plants.filter(p => {
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      if (!p.concept.toLowerCase().includes(q) && !p.subject.toLowerCase().includes(q)) {
        return false;
      }
    }
    if (activeTab === 'due') return p.next_review_in_days === 0;
    if (activeTab === 'trees') return p.stage === 'golden_tree';
    if (activeTab === 'seeds') return p.stage === 'seed' || p.stage === 'sprout';
    return true;
  });

  return (
    <AppShell>
      <PageHeader
        title="Tiny Wins Botanical Garden"
        eyebrow="SUPERMEMO SM-2 SPACED REPETITION"
        description="Turn transient study concepts into lifelong permanent Golden Master Trees."
        actions={<StatusBadge intent="success">SM-2 Memory Science</StatusBadge>}
      />

      <ContentContainer>
        <div style={{ maxWidth: '1240px', margin: '0 auto', color: '#f8fafc', paddingBottom: '60px' }}>
          
          {/* Header Botanical Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.18) 0%, rgba(15, 23, 42, 0.95) 100%)',
            border: '1px solid rgba(34, 197, 94, 0.4)',
            borderRadius: '20px',
            padding: '28px',
            marginBottom: '24px',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px'
          }}>
            <div style={{ maxWidth: '650px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 14px', background: 'rgba(34, 197, 94, 0.2)', border: '1px solid rgba(34, 197, 94, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#4ade80', marginBottom: '12px' }}>
                <span>🌱</span> SUPERMEMO SM-2 ALGORITHM • BOTANICAL MEMORY
              </div>
              <h1 style={{ fontSize: '30px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
                Your Concept Garden
              </h1>
              <p style={{ fontSize: '15px', color: '#cbd5e1', margin: 0, lineHeight: 1.6 }}>
                Every idea you study starts as a delicate seed. Water and review them at mathematically calculated SM-2 intervals. Watch them blossom into permanent, indestructible Golden Master Trees!
              </p>
            </div>

            {/* Metrics Cluster */}
            <div style={{ display: 'flex', gap: '16px', background: 'rgba(0,0,0,0.4)', padding: '16px 24px', borderRadius: '18px', border: '1px solid rgba(255,255,255,0.12)' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>Retention</div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: '#4ade80', marginTop: '2px' }}>{retention}%</div>
              </div>
              <div style={{ width: '1px', background: 'rgba(255,255,255,0.12)' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>Plants</div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: '#38bdf8', marginTop: '2px' }}>{plants.length}</div>
              </div>
              <div style={{ width: '1px', background: 'rgba(255,255,255,0.12)' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>Streak</div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: '#fbbf24', marginTop: '2px' }}>{streakDays} Days 🔥</div>
              </div>
            </div>
          </div>

          {/* Easy-to-understand Visual Guide Banner in Hindi & English */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '16px',
            padding: '20px 24px',
            marginBottom: '24px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '20px' }}>💡</span>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#f8fafc' }}>
                  Tiny Wins Garden Kya Hai aur Kaise Kaam Karta Hai? (Guide)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  const target = plants.find(p => p.next_review_in_days === 0) || plants[0];
                  if (target) {
                    setSelectedPlant(target);
                    setShowReviewModal(true);
                  }
                }}
                style={{
                  padding: '9px 18px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(34, 197, 94, 0.4)',
                }}
              >
                <span>💧 Try 1-Click Demo (Water Plant Now)</span>
              </button>
            </div>

            <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6, margin: '0 0 16px 0' }}>
              Scientifically proven <strong style={{ color: '#38bdf8' }}>SuperMemo-2 (SM-2) Spaced Repetition</strong> algorithm: Jab hum koi topic padhte hain, dimagh 24 ghante me 80% bhool jata hai. Yeh garden theek us din aapko revision yaad dilata hai jab aap bhoolne wale hote ho — taaki woh topic aapke permanent subconscious memory me chala jaye!
            </p>

            {/* 3 Step Visual Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
              <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ fontSize: '20px' }}>🌱</span>
                  <b style={{ color: '#86efac', fontSize: '14px' }}>Step 1: Plant a Seed</b>
                </div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>
                  Har naya concept, formula ya question ek nanha beej (Seed) hota hai. Naye formula seekhte hi garden me plant karein.
                </div>
              </div>

              <div style={{ background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '12px', padding: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ fontSize: '20px' }}>💧</span>
                  <b style={{ color: '#38bdf8', fontSize: '14px' }}>Step 2: Water with Revision</b>
                </div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>
                  Paudhe par tap karein, sawal ka answer sochein aur <strong>&quot;Water Plant 💧&quot;</strong> dabayein. Revision se paudha Sprout 🌿 se Bud 🌸 banta hai.
                </div>
              </div>

              <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '12px', padding: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ fontSize: '20px' }}>🌳</span>
                  <b style={{ color: '#fbbf24', fontSize: '14px' }}>Step 3: Golden Master Tree</b>
                </div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>
                  4-5 baar sahi answer dene par paudha ek Mazboot Golden Tree ban jata hai. Iska matlab yeh topic exam tak aap kabhi nahi bhoolenge!
                </div>
              </div>
            </div>
          </div>

          {/* Toast Notification */}
          {wateringMessage && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.25) 0%, rgba(22, 101, 52, 0.4) 100%)',
              border: '1px solid rgba(34, 197, 94, 0.6)',
              borderRadius: '14px',
              padding: '16px 22px',
              marginBottom: '20px',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: 700,
              boxShadow: '0 8px 24px rgba(34, 197, 94, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span>{wateringMessage}</span>
              <button
                onClick={() => setWateringMessage(null)}
                style={{ background: 'transparent', border: 'none', color: '#86efac', cursor: 'pointer', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Action & Filter Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  background: activeTab === 'all' ? '#22c55e' : 'rgba(255,255,255,0.06)',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                All Concept Beds ({plants.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('due')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  background: activeTab === 'due' ? '#ef4444' : 'rgba(239, 68, 68, 0.15)',
                  color: activeTab === 'due' ? '#ffffff' : '#f87171',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                💧 Needs Water Today ({dueCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('trees')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  background: activeTab === 'trees' ? '#f59e0b' : 'rgba(245, 158, 11, 0.15)',
                  color: activeTab === 'trees' ? '#ffffff' : '#fbbf24',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                🌳 Golden Master Trees ({treeCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('seeds')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  background: activeTab === 'seeds' ? '#38bdf8' : 'rgba(56, 189, 248, 0.15)',
                  color: activeTab === 'seeds' ? '#ffffff' : '#38bdf8',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                🌱 Early Seeds ({seedCount})
              </button>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                type="text"
                value={searchFilter}
                onChange={e => setSearchFilter(e.target.value)}
                placeholder="Search concepts or subjects..."
                style={{
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: '#ffffff',
                  padding: '8px 14px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  outline: 'none',
                  width: '210px'
                }}
              />
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 18px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                }}
              >
                <span>➕</span> Plant New Seed
              </button>
            </div>
          </div>

          {/* Plant Concept Beds Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '20px', marginBottom: '36px' }}>
            {filteredPlants.map(p => {
              const isDue = p.next_review_in_days === 0;
              return (
                <div
                  key={p.id}
                  style={{
                    background: isDue ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)' : 'rgba(15, 23, 42, 0.85)',
                    border: isDue ? '1px solid rgba(34, 197, 94, 0.6)' : '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '18px',
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: isDue ? '0 8px 30px rgba(34, 197, 94, 0.25)' : '0 4px 20px rgba(0,0,0,0.25)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    cursor: 'pointer'
                  }}
                  onClick={() => { setActiveReviewPlant(p); setIsFlipped(false); }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <span style={{ fontSize: '38px', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.4))' }}>{stageIcons[p.stage]}</span>
                      <span style={{
                        padding: '4px 10px',
                        background: isDue ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.06)',
                        border: isDue ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)',
                        color: isDue ? '#f87171' : '#94a3b8',
                        borderRadius: '8px',
                        fontSize: '11px',
                        fontWeight: 700
                      }}>
                        {isDue ? '💧 Needs Water Today!' : `Next review: ${p.next_review_in_days}d`}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 6px 0', color: '#ffffff', lineHeight: 1.3 }}>
                      {p.concept}
                    </h3>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '14px' }}>
                      {p.subject} • Growth Stage: <strong style={{ color: p.stage === 'golden_tree' ? '#fbbf24' : '#4ade80' }}>{stageNames[p.stage]}</strong>
                    </div>

                    {/* Growth Meter */}
                    <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '6px', height: '8px', overflow: 'hidden', marginBottom: '14px' }}>
                      <div style={{
                        width: `${(p.stage_level / 5) * 100}%`,
                        height: '100%',
                        background: p.stage_level === 5 ? 'linear-gradient(90deg, #f59e0b, #fbbf24)' : 'linear-gradient(90deg, #10b981, #34d399)',
                        transition: 'width 0.4s ease'
                      }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      Watered {p.reviews_completed} times
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleQuickWater(p, e)}
                      style={{
                        padding: '7px 16px',
                        background: isDue ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' : 'rgba(255,255,255,0.08)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: isDue ? '0 4px 14px rgba(34, 197, 94, 0.4)' : 'none'
                      }}
                    >
                      🚿 Water Concept
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Plant New Seed Modal */}
          {showAddModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 110, padding: '16px' }}>
              <div style={{ background: '#0f172a', border: '1px solid rgba(34, 197, 94, 0.5)', borderRadius: '24px', padding: '32px', width: '100%', maxWidth: '500px', boxShadow: '0 25px 50px rgba(0,0,0,0.7)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: '#ffffff' }}>
                    🌱 Plant a New Memory Seed
                  </h2>
                  <button
                    onClick={() => setShowAddModal(false)}
                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
                <form onSubmit={handleAddPlant} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Concept Name *</label>
                    <input
                      type="text"
                      required
                      value={newConcept}
                      onChange={e => setNewConcept(e.target.value)}
                      placeholder="e.g., Photosynthesis Calvin Cycle"
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Subject</label>
                    <select
                      value={newSubject}
                      onChange={e => setNewSubject(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                    >
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Biology">Biology</option>
                      <option value="English Grammar">English Grammar</option>
                      <option value="English Literature">English Literature</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="General Studies">General Studies</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Memory Prompt / Question</label>
                    <input
                      type="text"
                      value={newQuestion}
                      onChange={e => setNewQuestion(e.target.value)}
                      placeholder="e.g., What enzyme fixes CO2 in C3 plants?"
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Correct Key / Explanation</label>
                    <textarea
                      rows={3}
                      value={newAnswer}
                      onChange={e => setNewAnswer(e.target.value)}
                      placeholder="e.g., RuBisCO catalyzes the carboxylation of RuBP..."
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      style={{ padding: '8px 16px', borderRadius: '10px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#cbd5e1', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{ padding: '8px 20px', borderRadius: '10px', background: '#22c55e', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Plant Seed 🌱
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Interactive Spaced Repetition Review & Water Modal */}
          {activeReviewPlant && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 120, padding: '16px' }}>
              <div style={{ background: '#0f172a', border: '1px solid rgba(34, 197, 94, 0.45)', borderRadius: '24px', padding: '32px', width: '100%', maxWidth: '560px', boxShadow: '0 25px 60px rgba(0,0,0,0.8)', textAlign: 'center' }}>
                <span style={{ fontSize: '48px', display: 'block' }}>{stageIcons[activeReviewPlant.stage]}</span>
                <div style={{ fontSize: '12px', color: '#4ade80', textTransform: 'uppercase', fontWeight: 800, marginTop: '8px', letterSpacing: '0.04em' }}>
                  SuperMemo SM-2 Spaced Repetition • {activeReviewPlant.subject}
                </div>
                <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '8px 0 18px 0', color: '#ffffff' }}>
                  {activeReviewPlant.concept}
                </h2>

                {/* Flipcard Body */}
                <div
                  onClick={() => setIsFlipped(!isFlipped)}
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '16px',
                    padding: '24px',
                    minHeight: '130px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    cursor: 'pointer',
                    marginBottom: '20px',
                    position: 'relative'
                  }}
                >
                  <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                    {isFlipped ? '💡 Memory Key & Answer (Click to hide)' : '❓ Active Recall Question (Click to reveal answer)'}
                  </div>
                  <div style={{ fontSize: '15px', color: isFlipped ? '#4ade80' : '#f8fafc', lineHeight: 1.6, fontWeight: 500 }}>
                    {isFlipped ? activeReviewPlant.answer : activeReviewPlant.question}
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748b', marginTop: '10px' }}>
                    {isFlipped ? 'Tap to flip back' : 'Tap to reveal answer'}
                  </span>
                </div>

                {/* SM-2 Recall Quality Buttons */}
                <div style={{ fontSize: '13px', color: '#cbd5e1', fontWeight: 700, marginBottom: '12px' }}>
                  How easily did you recall this concept?
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '16px' }}>
                  {[
                    { score: 1, label: 'Blank', icon: '🥀', bg: 'rgba(239, 68, 68, 0.2)', border: '#ef4444' },
                    { score: 2, label: 'Hard', icon: '🌧️', bg: 'rgba(249, 115, 22, 0.2)', border: '#f97316' },
                    { score: 3, label: 'Good', icon: '⛅', bg: 'rgba(234, 179, 8, 0.2)', border: '#eab308' },
                    { score: 4, label: 'Easy', icon: '🌿', bg: 'rgba(34, 197, 94, 0.2)', border: '#22c55e' },
                    { score: 5, label: 'Golden', icon: '🌟', bg: 'rgba(245, 158, 11, 0.25)', border: '#f59e0b' }
                  ].map(b => (
                    <button
                      key={b.score}
                      type="button"
                      onClick={() => handleWater(b.score)}
                      style={{
                        background: b.bg,
                        border: `1px solid ${b.border}`,
                        borderRadius: '12px',
                        padding: '10px 4px',
                        color: '#ffffff',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'transform 0.15s'
                      }}
                    >
                      <span style={{ fontSize: '18px' }}>{b.icon}</span>
                      <span style={{ fontSize: '11px', fontWeight: 700 }}>{b.label}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => { setActiveReviewPlant(null); setIsFlipped(false); }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '8px 16px'
                  }}
                >
                  Close Window
                </button>
              </div>
            </div>
          )}

        </div>
      </ContentContainer>
    </AppShell>
  );
}
