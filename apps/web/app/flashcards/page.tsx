'use client';

import React, {useEffect, useState} from 'react';
import {logStudyActivity} from '../../lib/masteryStore';

interface Flashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  mastery: number; // 0..5
}

const DEFAULT_CARDS: Flashcard[] = [
  {id: 'f1', deck: 'Physics', front: 'State Newton Second Law and its SI unit for Force.', back: 'F = m * a (Force equals mass times acceleration). SI unit is Newton (1 N = 1 kg*m/s^2).', mastery: 1},
  {id: 'f2', deck: 'Physics', front: 'Write the three standard kinematic equations for constant acceleration.', back: '1) v = u + at\n2) s = ut + (1/2)at^2\n3) v^2 = u^2 + 2as', mastery: 0},
  {id: 'f3', deck: 'Physics', front: 'What is Ohm Law and Electrical Power in terms of V, I, and R?', back: 'V = I * R. Power P = V * I = I^2 * R = V^2 / R.', mastery: 0},
  {id: 'f4', deck: 'Algorithms', front: 'What are the time complexities of Binary Search, Merge Sort, and Hash Lookup?', back: 'Binary Search: O(log N)\nMerge Sort: O(N log N) worst-case\nHash Table Lookup: O(1) average', mastery: 1},
  {id: 'f5', deck: 'Algorithms', front: 'Difference between BFS and DFS graph traversal?', back: 'BFS uses a Queue and explores level-by-level (finds shortest path in unweighted graphs). DFS uses a Stack/recursion and explores deep branches first.', mastery: 0},
  {id: 'f6', deck: 'Mathematics', front: 'State the Quadratic Formula and Discriminant condition for real roots.', back: 'x = (-b +/- sqrt(b^2 - 4ac)) / (2a). Real roots exist when discriminant D = b^2 - 4ac >= 0.', mastery: 0},
  {id: 'f7', deck: 'Mathematics', front: 'What is the Fundamental Theorem of Calculus (Part 2)?', back: 'If F\'(x) = f(x) on [a, b], then the definite integral of f(x) from a to b equals F(b) - F(a).', mastery: 0},
  {id: 'f8', deck: 'Chemistry', front: 'State the Ideal Gas Law and meaning of each variable.', back: 'PV = nRT (P = pressure, V = volume, n = moles, R = universal gas constant 8.314 J/mol*K, T = temperature in Kelvin).', mastery: 0},
];

const STORAGE_KEY = 'lyceum_flashcards_v26';

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>(DEFAULT_CARDS);
  const [activeDeck, setActiveDeck] = useState<string>('All');
  const [index, setIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [newDeck, setNewDeck] = useState<string>('Physics');
  const [newFront, setNewFront] = useState<string>('');
  const [newBack, setNewBack] = useState<string>('');
  const [showCreate, setShowCreate] = useState<boolean>(false);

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

  const decks = ['All', ...Array.from(new Set(cards.map(c => c.deck)))];
  const visible = activeDeck === 'All' ? cards : cards.filter(c => c.deck === activeDeck);
  const current = visible[index % Math.max(1, visible.length)];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped(f => !f);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function rateCard(delta: number) {
    if (!current) return;
    const next = cards.map(c =>
      c.id === current.id ? {...c, mastery: Math.max(0, Math.min(5, (c.mastery ?? 0) + delta))} : c
    );
    saveCards(next);
    logStudyActivity('Flashcards', `Reviewed card in ${current.deck}`, 1);
    setFlipped(false);
    setIndex(i => (i + 1) % Math.max(1, visible.length));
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
    <div style={{display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 880, margin: '0 auto'}}>
      {/* Top Deck Bar */}
      <section className="card" style={{padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
        <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
          {decks.map(d => (
            <button
              key={d}
              type="button"
              className={activeDeck === d ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{padding: '6px 13px', fontSize: 12}}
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
        <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
          <span className="badge">Mastered: {masteredCount}/{cards.length}</span>
          <button type="button" className="btn btn-primary" style={{padding: '6px 14px', fontSize: 12}} onClick={() => setShowCreate(s => !s)}>
            {showCreate ? 'Close' : '+ New Card'}
          </button>
        </div>
      </section>

      {showCreate && (
        <form onSubmit={addCard} className="card" style={{padding: 18, display: 'flex', flexDirection: 'column', gap: 10}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            CREATE FLASHCARD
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
      {current && (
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
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)'}}>
            <span>{current.deck.toUpperCase()} · {flipped ? 'ANSWER' : 'PROMPT'}</span>
            <span>
              Card {(index % visible.length) + 1} / {visible.length} · Mastery {current.mastery}/5
            </span>
          </div>

          <div style={{textAlign: 'center', padding: '24px 12px', fontSize: flipped ? 17 : 21, fontWeight: flipped ? 500 : 700, lineHeight: 1.55, whiteSpace: 'pre-wrap'}}>
            {flipped ? current.back : current.front}
          </div>

          <div style={{textAlign: 'center', fontSize: 12, color: 'var(--ly-color-text-muted)'}}>
            Click card or press Space to {flipped ? 'show prompt' : 'reveal answer'}
          </div>
        </section>
      )}

      {/* SM-2 Rating Controls */}
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
          <button type="button" className="btn btn-ghost" style={{padding: '9px 15px', fontSize: 12.5}} onClick={() => rateCard(-1)}>
            Again
          </button>
          <button type="button" className="btn btn-ghost" style={{padding: '9px 15px', fontSize: 12.5}} onClick={() => rateCard(0)}>
            Hard
          </button>
          <button type="button" className="btn btn-primary" style={{padding: '9px 18px', fontSize: 12.5}} onClick={() => rateCard(1)}>
            Good (+1)
          </button>
          <button type="button" className="btn btn-primary" style={{padding: '9px 18px', fontSize: 12.5}} onClick={() => rateCard(2)}>
            Mastered (+2)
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
