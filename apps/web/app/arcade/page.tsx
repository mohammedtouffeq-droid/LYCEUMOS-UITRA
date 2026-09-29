'use client';

import React, { useState, useEffect } from 'react';

interface GameQuestion {
  variable: string;
  options: string[];
  correct: number;
}

const FORMULA_QUESTIONS: GameQuestion[] = [
  { variable: 'Kinetic Energy (KE)', options: ['m * g * h', '0.5 * m * v²', 'F * d', 'P / t'], correct: 1 },
  { variable: 'Ohm\'s Law (Voltage V)', options: ['I * R', 'I / R', 'Q * t', 'V / I'], correct: 0 },
  { variable: 'Newton\'s Second Law (Force F)', options: ['m / a', 'm * a', 'G * m1 * m2', '0.5 * a * t²'], correct: 1 },
  { variable: 'Gravitational Potential Energy (PE)', options: ['m * g * h', '0.5 * k * x²', 'm * v', 'F / A'], correct: 0 },
  { variable: 'Density (ρ)', options: ['Mass / Volume', 'Volume / Mass', 'Force * Area', 'Mass * Gravity'], correct: 0 },
  { variable: 'Speed of Wave (v)', options: ['f / λ', 'f * λ', 'λ / T²', '2 * π * f'], correct: 1 },
];

export default function ArcadePage() {
  const [activeGame, setActiveGame] = useState<'hub' | 'formula-rush'>('hub');
  
  // Formula Rush Game State
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [isGameOver, setIsGameOver] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Timer loop for Formula Rush
  useEffect(() => {
    if (activeGame !== 'formula-rush' || isGameOver) return;
    if (timeLeft <= 0) {
      handleAnswer(-1); // Timeout counts as wrong
      return;
    }
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(timer);
  }, [activeGame, timeLeft, isGameOver]);

  function startFormulaRush() {
    setQIndex(0);
    setScore(0);
    setStreak(0);
    setTimeLeft(10);
    setIsGameOver(false);
    setFeedback(null);
    setActiveGame('formula-rush');
  }

  function handleAnswer(choiceIdx: number) {
    const q = FORMULA_QUESTIONS[qIndex];
    if (choiceIdx === q.correct) {
      const bonus = streak * 50;
      setScore(s => s + 200 + timeLeft * 10 + bonus);
      setStreak(st => st + 1);
      setFeedback('correct');
    } else {
      setStreak(0);
      setFeedback('wrong');
    }

    setTimeout(() => {
      setFeedback(null);
      if (qIndex + 1 < FORMULA_QUESTIONS.length) {
        setQIndex(i => i + 1);
        setTimeLeft(10);
      } else {
        setIsGameOver(true);
      }
    }, 600);
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(249, 115, 22, 0.35)',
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
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(249, 115, 22, 0.2)', border: '1px solid rgba(249, 115, 22, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#fb923c', marginBottom: '12px' }}>
            <span>🕹️</span> LEARNING ARCADE • COGNITIVE MICRO-GAMES
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
            Lyceum Learning Arcade
          </h1>
          <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '650px' }}>
            Turn dry formula memorization into fast-paced cognitive arcade gameplay. Strengthen mental recall speed, win high streaks, and level up your mastery ranking!
          </p>
        </div>

        {activeGame !== 'hub' && (
          <button
            onClick={() => setActiveGame('hub')}
            style={{ padding: '8px 18px', background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '10px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
          >
            ← Back to Arcade Hub
          </button>
        )}
      </div>

      {/* View 1: Hub */}
      {activeGame === 'hub' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
          {/* Formula Rush */}
          <div style={{ background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.2) 0%, rgba(15, 23, 42, 0.9) 100%)', border: '1px solid rgba(249, 115, 22, 0.4)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>⚡</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                Formula Rush
              </h2>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Match physics & math formulas to their variables before the 10-second fuse runs out!
              </p>
              <div style={{ fontSize: '12px', color: '#fdba74', fontWeight: 600, marginBottom: '20px' }}>
                🏆 High Score: 4,820 pts
              </div>
            </div>
            <button
              onClick={startFormulaRush}
              style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer', boxShadow: '0 4px 15px rgba(249, 115, 22, 0.35)' }}
            >
              ▶ Play Formula Rush
            </button>
          </div>

          {/* Term Blitz */}
          <div style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(15, 23, 42, 0.9) 100%)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>🧩</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                Term Blitz
              </h2>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Rapid drag & drop puzzle connecting scientific terms to their visual definitions.
              </p>
              <div style={{ fontSize: '12px', color: '#86efac', fontWeight: 600, marginBottom: '20px' }}>
                🏆 High Score: 6,250 pts
              </div>
            </div>
            <button
              onClick={startFormulaRush}
              style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              ▶ Play Term Blitz
            </button>
          </div>

          {/* Trivia Cyclone */}
          <div style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(15, 23, 42, 0.9) 100%)', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>🌪️</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                Trivia Cyclone
              </h2>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Escalating multi-topic science trivia with sudden death rounds.
              </p>
              <div style={{ fontSize: '12px', color: '#93c5fd', fontWeight: 600, marginBottom: '20px' }}>
                🏆 High Score: 7,900 pts
              </div>
            </div>
            <button
              onClick={startFormulaRush}
              style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              ▶ Play Trivia Cyclone
            </button>
          </div>

          {/* Memory Matrix */}
          <div style={{ background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(15, 23, 42, 0.9) 100%)', border: '1px solid rgba(168, 85, 247, 0.4)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '36px' }}>🧠</span>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '12px 0 6px 0', color: '#ffffff' }}>
                Memory Matrix
              </h2>
              <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                Test your working visual memory by recalling hidden scientific card pairs in minimal clicks.
              </p>
              <div style={{ fontSize: '12px', color: '#d8b4fe', fontWeight: 600, marginBottom: '20px' }}>
                🏆 High Score: 3,400 pts
              </div>
            </div>
            <button
              onClick={startFormulaRush}
              style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              ▶ Play Memory Matrix
            </button>
          </div>
        </div>
      )}

      {/* View 2: Playable Formula Rush */}
      {activeGame === 'formula-rush' && (
        <div style={{ maxWidth: '680px', margin: '0 auto', background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(249, 115, 22, 0.35)', borderRadius: '24px', padding: '36px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', textAlign: 'center' }}>
          {!isGameOver ? (
            <div>
              {/* Score & Streak Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Score</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: '#fb923c' }}>{score}</div>
                </div>

                {streak > 1 && (
                  <div style={{ padding: '4px 12px', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', borderRadius: '999px', fontSize: '12px', fontWeight: 800, color: '#f87171' }}>
                    🔥 {streak}x Streak Bonus!
                  </div>
                )}

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Time Left</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: timeLeft <= 3 ? '#ef4444' : '#ffffff' }}>
                    {timeLeft}s
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', marginBottom: '32px', overflow: 'hidden' }}>
                <div style={{ width: `${(timeLeft / 10) * 100}%`, height: '100%', background: timeLeft <= 3 ? '#ef4444' : '#f97316', transition: 'width 1s linear' }} />
              </div>

              {/* Variable Display */}
              <div style={{ fontSize: '13px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700, marginBottom: '8px' }}>
                Identify the correct formula for:
              </div>
              <h2 style={{ fontSize: '32px', fontWeight: 900, color: '#ffffff', margin: '0 0 36px 0' }}>
                {FORMULA_QUESTIONS[qIndex].variable}
              </h2>

              {/* 4 Choices */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
                {FORMULA_QUESTIONS[qIndex].options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(idx)}
                    disabled={feedback !== null}
                    style={{
                      padding: '20px',
                      borderRadius: '14px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: '#ffffff',
                      fontSize: '18px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <span style={{ fontSize: '54px' }}>🎉</span>
              <h2 style={{ fontSize: '32px', fontWeight: 900, color: '#fb923c', margin: '16px 0 8px 0' }}>
                Game Over!
              </h2>
              <p style={{ color: '#cbd5e1', fontSize: '16px', margin: '0 0 24px 0' }}>
                You scored <strong>{score} points</strong> in Formula Rush!
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button
                  onClick={startFormulaRush}
                  style={{ padding: '12px 28px', background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', color: '#ffffff', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: 800, cursor: 'pointer' }}
                >
                  🔄 Play Again
                </button>
                <button
                  onClick={() => setActiveGame('hub')}
                  style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', borderRadius: '12px', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Arcade Hub
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
