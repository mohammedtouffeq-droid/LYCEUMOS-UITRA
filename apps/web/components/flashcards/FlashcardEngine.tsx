'use client';

import React, { useState, useEffect } from 'react';
import {
  Flashcard,
  ReviewQuality,
  calculateSM2,
  isCardDue,
  calculateDeckStats,
  DEFAULT_FLASHCARD_DECKS,
} from '../../lib/spacedRepetition';

export default function FlashcardEngine({ isEmbedded = false }: { isEmbedded?: boolean }) {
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

    if (quality >= 3) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      try {
        localStorage.setItem('lyceum_flashcards_streak', nextStreak.toString());
      } catch {}
    }

    setIsFlipped(false);
    if (currentCardIndex < cards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
    } else {
      setCurrentCardIndex(0);
    }
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) return;

    const newCard: Flashcard = {
      id: `custom_${Date.now()}`,
      deckId: selectedDeckKey,
      question: newQuestion.trim(),
      answer: newAnswer.trim(),
      formula: newFormula.trim() || undefined,
      interval: 0,
      repetition: 0,
      easeFactor: 2.5,
      dueDate: new Date().toISOString(),
    };

    const updatedCards = [...cards, newCard];
    const updatedDecks = {
      ...decks,
      [selectedDeckKey]: {
        ...currentDeck,
        cards: updatedCards,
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
      width: '100%',
      height: '100%',
      minHeight: isEmbedded ? 'auto' : '100vh',
      backgroundColor: '#07090e',
      color: '#f8fafc',
      fontFamily: 'Inter, -apple-system, sans-serif',
      padding: isEmbedded ? '12px' : '16px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Top Controls */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        marginBottom: '14px',
        background: '#0d121c',
        padding: '12px 16px',
        borderRadius: '12px',
        border: '1px solid rgba(255,255,255,0.08)'
      }}>
        {/* Deck Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '13px', color: '#94a3b8' }}>Deck:</span>
          {Object.entries(decks).map(([key, d]) => (
            <button
              key={key}
              onClick={() => {
                setSelectedDeckKey(key);
                setCurrentCardIndex(0);
                setIsFlipped(false);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                background: selectedDeckKey === key ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                border: selectedDeckKey === key ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                color: selectedDeckKey === key ? '#38bdf8' : '#cbd5e1',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {d.title}
            </button>
          ))}
        </div>

        {/* Action Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            padding: '4px 10px',
            borderRadius: '20px',
            fontSize: '12px',
            color: '#fbbf24',
            fontWeight: 700
          }}>
            🔥 {streak} Streak
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              background: '#38bdf8',
              border: 'none',
              color: '#07090e',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            + New Card
          </button>
        </div>
      </div>

      {/* Main Flashcard Container */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth: '720px',
        margin: '0 auto',
        width: '100%'
      }}>
        {cards.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <p>No cards in this deck yet.</p>
            <button
              onClick={() => setShowAddModal(true)}
              style={{
                marginTop: '12px',
                padding: '8px 16px',
                borderRadius: '8px',
                background: '#38bdf8',
                color: '#07090e',
                border: 'none',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Add Your First Card
            </button>
          </div>
        ) : (
          <>
            {/* Progress indicator */}
            <div style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: '#94a3b8',
              marginBottom: '8px'
            }}>
              <span>Card {currentCardIndex + 1} of {cards.length}</span>
              <span>Due: {stats.due} | Learned: {stats.learned}</span>
            </div>

            {/* 3D Flip Card */}
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              style={{
                width: '100%',
                minHeight: '280px',
                cursor: 'pointer',
                perspective: '1000px',
                position: 'relative',
                marginBottom: '16px'
              }}
            >
              <div style={{
                width: '100%',
                minHeight: '280px',
                background: '#0d121c',
                borderRadius: '16px',
                border: isFlipped ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: isFlipped ? '0 12px 30px rgba(56, 189, 248, 0.12)' : '0 12px 30px rgba(0,0,0,0.4)',
                padding: '24px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: isFlipped ? '#38bdf8' : '#94a3b8',
                  letterSpacing: '0.05em',
                  marginBottom: '12px'
                }}>
                  {isFlipped ? '💡 Answer (Click to Flip)' : '❓ Question (Click to Reveal)'}
                </span>

                <div style={{
                  fontSize: isFlipped ? '17px' : '19px',
                  fontWeight: 600,
                  lineHeight: '1.5',
                  color: '#f8fafc',
                  marginBottom: '12px'
                }}>
                  {isFlipped ? currentCard?.answer : currentCard?.question}
                </div>

                {currentCard?.formula && (
                  <div style={{
                    background: 'rgba(56, 189, 248, 0.08)',
                    border: '1px solid rgba(56, 189, 248, 0.2)',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontFamily: 'monospace',
                    fontSize: '14px',
                    color: '#38bdf8',
                    marginTop: '8px'
                  }}>
                    {currentCard.formula}
                  </div>
                )}
              </div>
            </div>

            {/* SM-2 Rating Thumb Dock */}
            {isFlipped ? (
              <div style={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '8px'
              }}>
                <button
                  onClick={() => handleReview(1)}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid #ef4444',
                    color: '#f87171',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Again<br/><span style={{ fontSize: '10px', opacity: 0.8 }}>1 day</span>
                </button>
                <button
                  onClick={() => handleReview(2)}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    background: 'rgba(245, 158, 11, 0.15)',
                    border: '1px solid #f59e0b',
                    color: '#fbbf24',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Hard<br/><span style={{ fontSize: '10px', opacity: 0.8 }}>2 days</span>
                </button>
                <button
                  onClick={() => handleReview(3)}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    background: 'rgba(56, 189, 248, 0.15)',
                    border: '1px solid #38bdf8',
                    color: '#38bdf8',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Good<br/><span style={{ fontSize: '10px', opacity: 0.8 }}>4 days</span>
                </button>
                <button
                  onClick={() => handleReview(4)}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid #10b981',
                    color: '#34d399',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Easy<br/><span style={{ fontSize: '10px', opacity: 0.8 }}>7 days</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsFlipped(true)}
                style={{
                  width: '100%',
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#38bdf8',
                  border: 'none',
                  color: '#07090e',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Reveal Answer (Spacebar / Tap)
              </button>
            )}
          </>
        )}
      </div>

      {/* Modal for adding new custom card */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }}>
          <div style={{
            background: '#0d121c',
            borderRadius: '14px',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '20px',
            width: '100%',
            maxWidth: '460px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Add New Flashcard
            </h3>

            <input
              type="text"
              placeholder="Question"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '10px',
                color: '#fff',
                fontSize: '13px',
                boxSizing: 'border-box'
              }}
            />

            <textarea
              placeholder="Answer"
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              style={{
                width: '100%',
                minHeight: '80px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '10px',
                color: '#fff',
                fontSize: '13px',
                boxSizing: 'border-box',
                resize: 'none'
              }}
            />

            <input
              type="text"
              placeholder="LaTeX Formula (Optional, e.g. E = mc^2)"
              value={newFormula}
              onChange={(e) => setNewFormula(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '10px',
                color: '#fff',
                fontSize: '13px',
                boxSizing: 'border-box'
              }}
            />

            <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.06)',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCard}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  background: '#38bdf8',
                  border: 'none',
                  color: '#07090e',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Save Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
