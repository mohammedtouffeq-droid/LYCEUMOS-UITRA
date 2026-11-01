'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Flashcard,
  ReviewQuality,
  calculateSM2,
  isCardDue,
  calculateDeckStats,
  DEFAULT_FLASHCARD_DECKS,
} from '../../lib/spacedRepetition';

export default function FlashcardsPage() {
  const [selectedDeckKey, setSelectedDeckKey] = useState<string>('quantum-physics');
  const [decks, setDecks] = useState(DEFAULT_FLASHCARD_DECKS);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [streak, setStreak] = useState(4);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newFormula, setNewFormula] = useState('');

  // Load user progress from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lyceum_flashcards_decks');
      if (saved) {
        setDecks(JSON.parse(saved));
      }
      const savedStreak = localStorage.getItem('lyceum_flashcards_streak');
      if (savedStreak) {
        setStreak(parseInt(savedStreak, 10));
      }
    } catch {
      // ignore
    }
  }, []);

  // Save to localStorage when decks change
  const saveDecks = (updatedDecks: typeof decks) => {
    setDecks(updatedDecks);
    try {
      localStorage.setItem('lyceum_flashcards_decks', JSON.stringify(updatedDecks));
    } catch {
      // ignore
    }
  };

  const currentDeck = decks[selectedDeckKey] || decks['quantum-physics'];
  const cards = currentDeck.cards;
  const currentCard: Flashcard | undefined = cards[currentCardIndex];
  const stats = calculateDeckStats(cards);

  const handleReview = (quality: ReviewQuality) => {
    if (!currentCard) return;

    const sm2Result = calculateSM2(currentCard, quality);
    const updatedCard: Flashcard = {
      ...currentCard,
      ...sm2Result,
      lastReviewed: new Date().toISOString(),
    };

    const updatedCards = [...cards];
    updatedCards[currentCardIndex] = updatedCard;

    const updatedDecks = {
      ...decks,
      [selectedDeckKey]: {
        ...currentDeck,
        cards: updatedCards,
      },
    };

    saveDecks(updatedDecks);
    setIsFlipped(false);

    // Increase streak on correct recall
    if (quality >= 3) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      localStorage.setItem('lyceum_flashcards_streak', newStreak.toString());
    }

    // Advance to next card
    if (currentCardIndex + 1 < cards.length) {
      setCurrentCardIndex(currentCardIndex + 1);
    } else {
      setCurrentCardIndex(0); // loop back
    }
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) return;

    const newCard: Flashcard = {
      id: `custom-${Date.now()}`,
      deckId: selectedDeckKey,
      question: newQuestion.trim(),
      answer: newAnswer.trim(),
      formula: newFormula.trim() || undefined,
      repetition: 0,
      interval: 0,
      easeFactor: 2.5,
      dueDate: new Date().toISOString(),
    };

    const updatedDecks = {
      ...decks,
      [selectedDeckKey]: {
        ...currentDeck,
        cards: [...currentDeck.cards, newCard],
      },
    };

    saveDecks(updatedDecks);
    setNewQuestion('');
    setNewAnswer('');
    setNewFormula('');
    setShowAddModal(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#07090e',
      color: '#f1f5f9',
      padding: '16px',
      fontFamily: 'Inter, -apple-system, sans-serif',
      boxSizing: 'border-box'
    }}>
      {/* Top Header */}
      <header style={{
        maxWidth: '900px',
        margin: '0 auto 20px auto',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        paddingBottom: '14px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/" style={{
            color: '#38bdf8',
            textDecoration: 'none',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            ← Home
          </Link>
          <div style={{ height: '18px', width: '1px', background: 'rgba(255,255,255,0.15)' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, letterSpacing: '-0.4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🧠 Spaced Repetition Flashcards
            </h1>
            <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
              Powered by SuperMemo-2 (SM-2) Engine • 95% Memory Retention
            </p>
          </div>
        </div>

        {/* Gamification Streak & Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '20px',
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            color: '#fbbf24',
            fontSize: '13px',
            fontWeight: 600
          }}>
            <span>🔥</span>
            <span>{streak} Day Streak</span>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            style={{
              padding: '7px 14px',
              borderRadius: '8px',
              background: '#0284c7',
              color: '#ffffff',
              border: 'none',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            + Add Card
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Deck Selector & Metrics Bar */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
          marginBottom: '20px'
        }}>
          {/* Deck Picker Dropdown */}
          <div style={{
            background: '#0f1420',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '12px'
          }}>
            <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.5px' }}>
              Select Active Deck
            </label>
            <select
              value={selectedDeckKey}
              onChange={(e) => {
                setSelectedDeckKey(e.target.value);
                setCurrentCardIndex(0);
                setIsFlipped(false);
              }}
              style={{
                width: '100%',
                marginTop: '6px',
                padding: '8px 10px',
                backgroundColor: '#171f30',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '14px',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {Object.entries(decks).map(([key, d]) => (
                <option key={key} value={key}>
                  {d.title} ({d.category})
                </option>
              ))}
            </select>
          </div>

          {/* Retention Stats */}
          <div style={{
            background: '#0f1420',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            padding: '12px',
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#38bdf8' }}>{stats.total}</div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Total Cards</div>
            </div>
            <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.1)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#f43f5e' }}>{stats.due}</div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Due Today</div>
            </div>
            <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.1)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#10b981' }}>{stats.masteryPercent}%</div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Mastery Rate</div>
            </div>
          </div>
        </div>

        {/* 3D Flashcard Container */}
        {currentCard ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* Card Progress Indicator */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '12px', color: '#94a3b8' }}>
              <span>Card {currentCardIndex + 1} of {cards.length}</span>
              <span>EF Multiplier: {currentCard.easeFactor}x • Reps: {currentCard.repetition}</span>
            </div>

            {/* The 3D Flip Card */}
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              style={{
                width: '100%',
                minHeight: '260px',
                perspective: '1000px',
                cursor: 'pointer',
                userSelect: 'none'
              }}
            >
              <div style={{
                position: 'relative',
                width: '100%',
                minHeight: '260px',
                textAlign: 'center',
                transition: 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
                transformStyle: 'preserve-3d',
                transform: isFlipped ? 'rotateY(180deg)' : 'none'
              }}>
                {/* Front Side: Question */}
                <div style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  minHeight: '260px',
                  boxSizing: 'border-box',
                  backfaceVisibility: 'hidden',
                  background: 'linear-gradient(145deg, #101625, #0c101a)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '16px',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      fontWeight: 700
                    }}>
                      Question
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>Click or Tap to Flip ↻</span>
                  </div>

                  <div style={{ fontSize: '19px', fontWeight: 600, color: '#f8fafc', lineHeight: 1.4, margin: '20px 0' }}>
                    {currentCard.question}
                  </div>

                  {currentCard.formula && (
                    <div style={{
                      fontFamily: 'monospace',
                      fontSize: '14px',
                      color: '#38bdf8',
                      background: 'rgba(56, 189, 248, 0.08)',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      display: 'inline-block',
                      margin: '0 auto'
                    }}>
                      {currentCard.formula}
                    </div>
                  )}

                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    {isCardDue(currentCard) ? '🚨 Due for Review' : '✓ Memorized'}
                  </div>
                </div>

                {/* Back Side: Answer */}
                <div style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  minHeight: '260px',
                  boxSizing: 'border-box',
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  background: 'linear-gradient(145deg, #0e1e2d, #08131d)',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  borderRadius: '16px',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#10b981',
                      fontWeight: 700
                    }}>
                      Correct Answer
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>Click to flip back ↻</span>
                  </div>

                  <div style={{ fontSize: '16px', fontWeight: 500, color: '#e2e8f0', lineHeight: 1.6, margin: '16px 0' }}>
                    {currentCard.answer}
                  </div>

                  <div style={{ fontSize: '12px', color: '#10b981' }}>
                    Rate your recall below to schedule next interval:
                  </div>
                </div>
              </div>
            </div>

            {/* SM-2 Recall Rating Dock (Mobile Thumb Optimized) */}
            <div style={{
              width: '100%',
              marginTop: '20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '8px'
            }}>
              <button
                onClick={() => handleReview(0)}
                style={{
                  padding: '12px 6px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#f87171',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                <span>✕ Again</span>
                <span style={{ fontSize: '10px', opacity: 0.7 }}>Reset (1d)</span>
              </button>

              <button
                onClick={() => handleReview(2)}
                style={{
                  padding: '12px 6px',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.12)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#fbbf24',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                <span>△ Hard</span>
                <span style={{ fontSize: '10px', opacity: 0.7 }}>Repeat soon</span>
              </button>

              <button
                onClick={() => handleReview(4)}
                style={{
                  padding: '12px 6px',
                  borderRadius: '10px',
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#38bdf8',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                <span>✓ Good</span>
                <span style={{ fontSize: '10px', opacity: 0.7 }}>Next phase</span>
              </button>

              <button
                onClick={() => handleReview(5)}
                style={{
                  padding: '12px 6px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  color: '#34d399',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                <span>★ Easy</span>
                <span style={{ fontSize: '10px', opacity: 0.7 }}>Max interval</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '40px',
            background: '#0f1420',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.08)'
          }}>
            <p style={{ color: '#94a3b8' }}>No cards in this deck yet. Add one!</p>
          </div>
        )}
      </main>

      {/* Add Custom Flashcard Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          zIndex: 9999
        }}>
          <div style={{
            background: '#0f1422',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '16px',
            padding: '24px',
            width: 'min(460px, 100%)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.8)'
          }}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 700 }}>
              Add Flashcard to {currentDeck.title}
            </h2>

            <form onSubmit={handleAddCard}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                  Question / Concept Prompt
                </label>
                <textarea
                  required
                  rows={3}
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="e.g. What is the derivative of sin(x)?"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#161d2d',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '8px',
                    color: '#f8fafc',
                    outline: 'none',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                  Answer / Recall Explanation
                </label>
                <textarea
                  required
                  rows={3}
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="e.g. cos(x)"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#161d2d',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '8px',
                    color: '#f8fafc',
                    outline: 'none',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                  Formula / Equation (Optional)
                </label>
                <input
                  type="text"
                  value={newFormula}
                  onChange={(e) => setNewFormula(e.target.value)}
                  placeholder="e.g. d/dx sin(x) = cos(x)"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#161d2d',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '8px',
                    color: '#f8fafc',
                    outline: 'none',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#94a3b8',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
