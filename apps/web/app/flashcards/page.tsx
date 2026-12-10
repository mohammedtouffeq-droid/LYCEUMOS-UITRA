'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {logStudyActivity} from '../../lib/masteryStore';
import {downloadTextFile} from '../../lib/workspaceBackup';

interface Flashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  mastery: number;
  ease?: number;
  interval?: number;
  reps?: number;
  dueAt?: number;
}

const DEFAULT_CARDS: Flashcard[] = [
  {id: 'f1', deck: 'Physics', front: 'State Newton Second Law and its SI unit for Force.', back: 'F = m * a (Force equals mass times acceleration). SI unit is Newton (1 N = 1 kg*m/s^2).', mastery: 1, ease: 2.5, interval: 1, reps: 1, dueAt: 0},
  {id: 'f2', deck: 'Physics', front: 'Write the three standard kinematic equations for constant acceleration.', back: '1) v = u + at\n2) s = ut + (1/2)at^2\n3) v^2 = u^2 + 2as', mastery: 0, ease: 2.5, interval: 0, reps: 0, dueAt: 0},
  {id: 'f3', deck: 'Physics', front: 'What is Ohm Law and Electrical Power in terms of V, I, and R?', back: 'V = I * R. Power P = V * I = I^2 * R = V^2 / R.', mastery: 0, ease: 2.5, interval: 0, reps: 0, dueAt: 0},
  {id: 'f4', deck: 'Algorithms', front: 'What are the time complexities of Binary Search, Merge Sort, and Hash Lookup?', back: 'Binary Search: O(log N)\nMerge Sort: O(N log N) worst-case\nHash Table Lookup: O(1) average', mastery: 1, ease: 2.5, interval: 1, reps: 1, dueAt: 0},
  {id: 'f5', deck: 'Algorithms', front: 'Difference between BFS and DFS graph traversal?', back: 'BFS uses a Queue and explores level-by-level (finds shortest path in unweighted graphs). DFS uses a Stack/recursion and explores deep branches first.', mastery: 0, ease: 2.5, interval: 0, reps: 0, dueAt: 0},
  {id: 'f6', deck: 'Mathematics', front: 'State the Quadratic Formula and Discriminant condition for real roots.', back: 'x = (-b +/- sqrt(b^2 - 4ac)) / (2a). Real roots exist when discriminant D = b^2 - 4ac >= 0.', mastery: 0, ease: 2.5, interval: 0, reps: 0, dueAt: 0},
  {id: 'f7', deck: 'Mathematics', front: 'What is the Fundamental Theorem of Calculus (Part 2)?', back: 'If F\'(x) = f(x) on [a, b], then the definite integral of f(x) from a to b equals F(b) - F(a).', mastery: 0, ease: 2.5, interval: 0, reps: 0, dueAt: 0},
  {id: 'f8', deck: 'Chemistry', front: 'State the Ideal Gas Law and meaning of each variable.', back: 'PV = nRT (P = pressure, V = volume, n = moles, R = universal gas constant 8.314 J/mol*K, T = temperature in Kelvin).', mastery: 0, ease: 2.5, interval: 0, reps: 0, dueAt: 0},
];

const STORAGE_KEY = 'lyceum_flashcards_v26';
const DAY_MS = 24 * 60 * 60 * 1000;

function computeSm2(card: Flashcard, quality: 1 | 2 | 3 | 4): Flashcard {
  const prevEase = Number(card.ease ?? 2.5);
  const prevInterval = Number(card.interval ?? 0);
  const prevReps = Number(card.reps ?? 0);

  // Map 1=Again, 2=Hard, 3=Good, 4=Easy into SM-2 scale (1, 3, 4, 5)
  const q = quality === 1 ? 1 : quality === 2 ? 3 : quality === 3 ? 4 : 5;
  let reps = prevReps;
  let interval = prevInterval;
  let ease = Math.max(1.3, prevEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    reps = prevReps + 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 6;
    else interval = Math.max(2, Math.round(prevInterval * ease * (quality === 4 ? 1.25 : 1)));
  }

  const deltaMastery = quality === 1 ? -1 : quality === 2 ? 0 : quality === 3 ? 1 : 2;
  return {
    ...card,
    ease: Number(ease.toFixed(2)),
    interval,
    reps,
    dueAt: quality === 1 ? Date.now() + 10 * 60 * 1000 : Date.now() + interval * DAY_MS,
    mastery: Math.max(0, Math.min(5, (card.mastery ?? 0) + deltaMastery)),
  };
}

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>(DEFAULT_CARDS);
  const [activeDeck, setActiveDeck] = useState<string>('All');
  const [dueOnly, setDueOnly] = useState<boolean>(false);
  const [searchQ, setSearchQ] = useState<string>('');
  const [index, setIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [newDeck, setNewDeck] = useState<string>('Physics');
  const [newFront, setNewFront] = useState<string>('');
  const [newBack, setNewBack] = useState<string>('');
  const [showCreate, setShowCreate] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setCards(parsed);
      }
    } catch {}
  }, []);

  function saveCards(next: Flashcard[]) {
    setCards(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  const decks = useMemo(() => ['All', ...Array.from(new Set(cards.map(c => c.deck)))], [cards]);

  const now = Date.now();
  const dueCount = cards.filter(c => !c.dueAt || Number(c.dueAt) <= now).length;

  const visible = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return cards.filter(c => {
      if (activeDeck !== 'All' && c.deck !== activeDeck) return false;
      if (dueOnly && c.dueAt && Number(c.dueAt) > Date.now()) return false;
      if (q && !c.front.toLowerCase().includes(q) && !c.back.toLowerCase().includes(q) && !c.deck.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [cards, activeDeck, dueOnly, searchQ]);

  const current = visible.length > 0 ? visible[index % visible.length] : null;

  function rateCard(quality: 1 | 2 | 3 | 4) {
    if (!current) return;
    const next = cards.map(c => (c.id === current.id ? computeSm2(c, quality) : c));
    saveCards(next);
    logStudyActivity('Flashcards', `SM-2 reviewed card in ${current.deck}`, 1);
    setFlipped(false);
    setIndex(i => (i + 1) % Math.max(1, visible.length));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped(f => !f);
      } else if (e.key === '1') {
        rateCard(1);
      } else if (e.key === '2') {
        rateCard(2);
      } else if (e.key === '3') {
        rateCard(3);
      } else if (e.key === '4') {
        rateCard(4);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function applyAntiBurnoutShield() {
    const t = Date.now();
    let shifted = 0;
    const next = cards.map((c, idx) => {
      if (!c.dueAt || Number(c.dueAt) <= t) {
        if (shifted < 12) {
          shifted++;
          return c;
        }
        const spreadDays = 1 + (idx % 4);
        return {...c, dueAt: t + spreadDays * DAY_MS};
      }
      return c;
    });
    saveCards(next);
    setNotice('Anti-Burnout Shield active: capped today queue to 12 priority cards and smoothly spread backlog across 4 days.');
  }

  function exportAnkiCsv() {
    const rows = cards.map(c => {
      const esc = (s: string) => `"${String(s || '').replace(/"/g, '""')}"`;
      return `${esc(c.front)},${esc(c.back)},${esc(c.deck)}`;
    });
    downloadTextFile('lyceum-flashcards-anki.csv', ['Front,Back,Deck', ...rows].join('\n'), 'text/csv;charset=utf-8');
    setNotice(`Exported ${cards.length} cards to Anki-compatible CSV.`);
  }

  function addCard(e: React.FormEvent) {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const created: Flashcard = {
      id: `fc_${Date.now()}`,
      deck: newDeck.trim() || 'General',
      front: newFront.trim(),
      back: newBack.trim(),
      mastery: 0,
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: Date.now(),
    };
    saveCards([created, ...cards]);
    setNewFront('');
    setNewBack('');
    setShowCreate(false);
    setActiveDeck('All');
    setIndex(0);
    setFlipped(false);
  }

  const masteredCount = cards.filter(c => c.mastery >= 3).length;

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 940, margin: '0 auto'}}>
      {/* PRO SM-2 Header & Anti-Burnout Controls */}
      <section className="card" style={{padding: 18, display: 'flex', flexDirection: 'column', gap: 12}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
          <div>
            <div style={{fontSize: 10.5, fontWeight: 700, letterSpacing: '0.13em', color: 'var(--ly-color-text-muted)'}}>
              SM-2 SPACED REPETITION PRO · ZERO-BURNOUT ENGINE
            </div>
            <div style={{fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 3}}>
              Keyboard shortcuts: <code>Space</code> flip · <code>1</code> Again · <code>2</code> Hard · <code>3</code> Good · <code>4</code> Easy
            </div>
          </div>
          <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
            <button type="button" className="btn btn-ghost" style={{padding: '6px 12px', fontSize: 11.5}} onClick={applyAntiBurnoutShield}>
              Anti-Burnout Shield
            </button>
            <button type="button" className="btn btn-ghost" style={{padding: '6px 12px', fontSize: 11.5}} onClick={exportAnkiCsv}>
              Export Anki CSV
            </button>
            <button type="button" className="btn btn-primary" style={{padding: '6px 14px', fontSize: 12}} onClick={() => setShowCreate(s => !s)}>
              {showCreate ? 'Close' : '+ New Card'}
            </button>
          </div>
        </div>

        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)'}}>
          <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
            {decks.map(d => (
              <button
                key={d}
                type="button"
                className={activeDeck === d ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{padding: '5px 11px', fontSize: 11.5}}
                onClick={() => {
                  setActiveDeck(d);
                  setIndex(0);
                  setFlipped(false);
                }}
              >
                {d}
              </button>
            ))}
          </div>
          <div style={{display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
            <input
              className="input"
              value={searchQ}
              onChange={e => {
                setSearchQ(e.target.value);
                setIndex(0);
              }}
              placeholder="Filter cards..."
              style={{width: 155, padding: '6px 10px', fontSize: 12}}
            />
            <button
              type="button"
              className={dueOnly ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{padding: '6px 11px', fontSize: 11.5}}
              onClick={() => {
                setDueOnly(v => !v);
                setIndex(0);
              }}
            >
              Due Only ({dueCount})
            </button>
            <span className="badge">Mastered: {masteredCount}/{cards.length}</span>
          </div>
        </div>

        {notice && (
          <div style={{padding: '8px 11px', borderRadius: 8, border: '1px solid var(--ly-color-border-default)', fontSize: 12}}>
            {notice}
          </div>
        )}
      </section>

      {showCreate && (
        <form onSubmit={addCard} className="card" style={{padding: 18, display: 'flex', flexDirection: 'column', gap: 10}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            CREATE SM-2 FLASHCARD
          </div>
          <input className="input" value={newDeck} onChange={e => setNewDeck(e.target.value)} placeholder="Deck name (e.g. Physics, Algorithms, History)" />
          <textarea className="textarea" style={{minHeight: 72}} value={newFront} onChange={e => setNewFront(e.target.value)} placeholder="Question / Front of card..." required />
          <textarea className="textarea" style={{minHeight: 72}} value={newBack} onChange={e => setNewBack(e.target.value)} placeholder="Answer / Formula / Back of card..." required />
          <div style={{display: 'flex', justifyContent: 'flex-end'}}>
            <button type="submit" className="btn btn-primary" style={{padding: '8px 18px', fontSize: 12.5}}>
              Save Flashcard
            </button>
          </div>
        </form>
      )}

      {/* Active Flip Card */}
      {current ? (
        <section
          className="card"
          onClick={() => setFlipped(f => !f)}
          style={{
            padding: '44px 32px',
            minHeight: 300,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)', flexWrap: 'wrap', gap: 8}}>
            <span>{current.deck.toUpperCase()} · {flipped ? 'ANSWER' : 'PROMPT'}</span>
            <span>
              Card {(index % visible.length) + 1}/{visible.length} · Mastery {current.mastery}/5 · Ease {current.ease ?? 2.5} · Int {current.interval ?? 0}d
            </span>
          </div>

          <div style={{textAlign: 'center', padding: '24px 12px', fontSize: flipped ? 17 : 21, fontWeight: flipped ? 500 : 700, lineHeight: 1.55, whiteSpace: 'pre-wrap'}}>
            {flipped ? current.back : current.front}
          </div>

          <div style={{textAlign: 'center', fontSize: 12, color: 'var(--ly-color-text-muted)'}}>
            Click card or press Space to {flipped ? 'show prompt' : 'reveal answer'}
          </div>
        </section>
      ) : (
        <section className="card" style={{padding: 36, textAlign: 'center'}}>
          <div className="ly-serif" style={{fontSize: 22}}>All Due Cards Cleared</div>
          <p style={{fontSize: 13, color: 'var(--ly-color-text-secondary)', marginTop: 6}}>
            Zero pending reviews in this filter. Toggle off &ldquo;Due Only&rdquo; to practice ahead or export forgotten gaps from Blurting Lab.
          </p>
        </section>
      )}

      {/* SM-2 Rating Controls */}
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
          <button type="button" className="btn btn-ghost" style={{padding: '9px 15px', fontSize: 12.5}} onClick={() => rateCard(1)}>
            [1] Again (10m)
          </button>
          <button type="button" className="btn btn-ghost" style={{padding: '9px 15px', fontSize: 12.5}} onClick={() => rateCard(2)}>
            [2] Hard
          </button>
          <button type="button" className="btn btn-primary" style={{padding: '9px 18px', fontSize: 12.5}} onClick={() => rateCard(3)}>
            [3] Good (SM-2)
          </button>
          <button type="button" className="btn btn-primary" style={{padding: '9px 18px', fontSize: 12.5}} onClick={() => rateCard(4)}>
            [4] Easy (+2)
          </button>
        </div>

        {current && cards.length > 1 && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{padding: '8px 13px', fontSize: 12}}
            onClick={() => {
              saveCards(cards.filter(c => c.id !== current.id));
              setIndex(0);
              setFlipped(false);
            }}
          >
            Delete Card
          </button>
        )}
      </div>
    </div>
  );
}
