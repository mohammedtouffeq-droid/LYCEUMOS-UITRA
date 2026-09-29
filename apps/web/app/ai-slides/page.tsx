'use client';

import React, { useState } from 'react';

interface Slide {
  slide_number: number;
  type: string;
  heading: string;
  subtitle: string;
  badge: string;
  bullet_points: string[];
  speaker_notes: string;
  visual_cue: string;
  interactive_prompt?: string;
}

interface Presentation {
  presentation_id: string;
  title: string;
  subtitle: string;
  theme: string;
  slide_count: number;
  slides: Slide[];
}

export default function AISlidesPage() {
  const [topic, setTopic] = useState('Quantum Computing & Qubit Superposition');
  const [slideCount, setSlideCount] = useState(6);
  const [theme, setTheme] = useState<'cyber' | 'academic' | 'sunset' | 'arctic'>('cyber');
  const [audience, setAudience] = useState('High School & College Students');
  const [loading, setLoading] = useState(false);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const themeStyles = {
    cyber: {
      bg: 'radial-gradient(ellipse at center, #0f172a 0%, #020617 100%)',
      cardBg: 'rgba(30, 41, 59, 0.7)',
      border: '1px solid rgba(59, 130, 246, 0.4)',
      accent: '#38bdf8',
      text: '#f8fafc',
      badgeBg: 'rgba(56, 189, 248, 0.15)',
      badgeColor: '#38bdf8'
    },
    academic: {
      bg: 'linear-gradient(135deg, #0c1829 0%, #1e293b 100%)',
      cardBg: 'rgba(15, 23, 42, 0.85)',
      border: '1px solid rgba(148, 163, 184, 0.3)',
      accent: '#93c5fd',
      text: '#f1f5f9',
      badgeBg: 'rgba(147, 197, 253, 0.15)',
      badgeColor: '#93c5fd'
    },
    sunset: {
      bg: 'linear-gradient(135deg, #2e1065 0%, #4c0519 100%)',
      cardBg: 'rgba(88, 28, 135, 0.4)',
      border: '1px solid rgba(244, 63, 94, 0.4)',
      accent: '#fb7185',
      text: '#fff1f2',
      badgeBg: 'rgba(251, 113, 133, 0.2)',
      badgeColor: '#fb7185'
    },
    arctic: {
      bg: 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)',
      cardBg: 'rgba(4, 120, 87, 0.3)',
      border: '1px solid rgba(52, 211, 153, 0.4)',
      accent: '#34d399',
      text: '#ecfdf5',
      badgeBg: 'rgba(52, 211, 153, 0.2)',
      badgeColor: '#34d399'
    }
  };

  const currentTheme = themeStyles[theme];

  async function handleGenerate(customTopic?: string) {
    const activeTopic = customTopic || topic;
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/presentations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic,
          slide_count: Number(slideCount),
          theme,
          audience
        }),
      });
      const data = await res.json();
      setPresentation(data);
      setCurrentSlideIndex(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function downloadHtmlDeck() {
    if (!presentation) return;
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${presentation.title}</title>
<style>
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0b0f19; color: #fff; }
  .slide { min-height: 100vh; display: flex; flex-direction: column; justify-content: center; padding: 60px; box-sizing: border-box; border-bottom: 2px solid #334155; }
  h1 { font-size: 48px; margin: 0 0 16px 0; color: #38bdf8; }
  h2 { font-size: 24px; color: #94a3b8; margin: 0 0 32px 0; }
  ul { font-size: 24px; line-height: 1.8; color: #e2e8f0; }
  .badge { display: inline-block; padding: 6px 14px; background: rgba(56, 189, 248, 0.2); color: #38bdf8; border-radius: 999px; font-size: 14px; font-weight: bold; margin-bottom: 16px; }
  .notes { margin-top: 40px; padding: 20px; background: rgba(255,255,255,0.05); border-radius: 12px; font-size: 16px; color: #cbd5e1; }
</style>
</head>
<body>
  ${presentation.slides.map(s => `
    <div class="slide">
      <span class="badge">${s.badge} • Slide ${s.slide_number} of ${presentation.slides.length}</span>
      <h1>${s.heading}</h1>
      <h2>${s.subtitle}</h2>
      <ul>
        ${s.bullet_points.map(bp => `<li>${bp}</li>`).join('')}
      </ul>
      <div class="notes"><strong>Speaker Notes:</strong> ${s.speaker_notes}</div>
    </div>
  `).join('')}
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${presentation.title.replace(/\s+/g, '_')}_Deck.html`;
    a.click();
  }

  const activeSlide = presentation ? presentation.slides[currentSlideIndex] : null;

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(59, 130, 246, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(59, 130, 246, 0.2)', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#60a5fa', marginBottom: '12px' }}>
          <span>📊</span> PRESENTATION STUDIO • INTERACTIVE LECTURE DECKS
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
          AI Slide & Presentation Generator
        </h1>
        <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '750px' }}>
          Instant PowerPoint-grade interactive lecture decks. Generates structured conceptual roadmaps, comparative breakdowns, embedded formative quiz cards, and speaker notes. Present live or export with 1-click.
        </p>
      </div>

      {/* Control Strip */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.75)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '28px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        alignItems: 'end'
      }}>
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
            Presentation Topic
          </label>
          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="e.g. Black Holes & Spacetime Curvature"
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: 'rgba(0, 0, 0, 0.3)',
              color: '#ffffff',
              fontSize: '14px',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
            Slide Deck Theme
          </label>
          <select
            value={theme}
            onChange={e => setTheme(e.target.value as any)}
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: '#0f172a',
              color: '#ffffff',
              fontSize: '14px'
            }}
          >
            <option value="cyber">Cyber Neon (Dark Blue)</option>
            <option value="academic">Academic Prestige (Navy)</option>
            <option value="sunset">Sunset Horizon (Purple/Rose)</option>
            <option value="arctic">Emerald Oasis (Green)</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
            Number of Slides
          </label>
          <select
            value={slideCount}
            onChange={e => setSlideCount(Number(e.target.value))}
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: '#0f172a',
              color: '#ffffff',
              fontSize: '14px'
            }}
          >
            <option value={4}>4 Slides (Rapid Briefing)</option>
            <option value={6}>6 Slides (Standard Masterclass)</option>
            <option value={8}>8 Slides (Deep Dive)</option>
            <option value={10}>10 Slides (Exhaustive Course)</option>
          </select>
        </div>

        <div>
          <button
            onClick={() => handleGenerate()}
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px 20px',
              background: loading ? '#475569' : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)',
              transition: 'all 0.2s'
            }}
          >
            {loading ? '⚡ Generating Slides...' : '🚀 Generate Slide Deck'}
          </button>
        </div>
      </div>

      {/* Slide Presenter Viewport */}
      {presentation && activeSlide && (
        <div>
          {/* Presenter Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#cbd5e1' }}>
                Slide {currentSlideIndex + 1} of {presentation.slides.length}
              </span>
              <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '11px', background: currentTheme.badgeBg, color: currentTheme.badgeColor, fontWeight: 600 }}>
                {activeSlide.badge}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setShowNotes(!showNotes)}
                style={{
                  padding: '6px 14px',
                  background: showNotes ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                📝 {showNotes ? 'Hide Speaker Notes' : 'Show Speaker Notes'}
              </button>
              <button
                onClick={downloadHtmlDeck}
                style={{
                  padding: '6px 14px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                📥 Download HTML Deck
              </button>
            </div>
          </div>

          {/* 16:9 Slide Canvas */}
          <div style={{
            background: currentTheme.bg,
            border: currentTheme.border,
            borderRadius: '24px',
            padding: '48px',
            minHeight: '480px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Visual Accent Glow */}
            <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '300px', height: '300px', background: currentTheme.accent, filter: 'blur(120px)', opacity: 0.15, pointerEvents: 'none' }} />

            {/* Slide Body */}
            <div>
              <div style={{ display: 'inline-block', padding: '6px 14px', background: currentTheme.badgeBg, border: `1px solid ${currentTheme.badgeColor}`, borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: currentTheme.badgeColor, marginBottom: '16px' }}>
                {activeSlide.badge} • Slide {activeSlide.slide_number}
              </div>

              <h2 style={{ fontSize: '34px', fontWeight: 800, margin: '0 0 10px 0', color: currentTheme.text, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                {activeSlide.heading}
              </h2>
              <p style={{ fontSize: '18px', color: '#94a3b8', margin: '0 0 32px 0', fontWeight: 500 }}>
                {activeSlide.subtitle}
              </p>

              {/* Bullet Points */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '850px' }}>
                {activeSlide.bullet_points.map((bp, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', background: currentTheme.cardBg, padding: '14px 18px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                    <span style={{ color: currentTheme.accent, fontSize: '18px', lineHeight: 1 }}>✦</span>
                    <span style={{ fontSize: '16px', color: '#e2e8f0', lineHeight: 1.5 }}>{bp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Visual Cue Tag */}
            <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                🎨 <strong>Suggested Visual:</strong> {activeSlide.visual_cue}
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
                Lyceum Global Learning OS • Interactive Masterclass
              </div>
            </div>
          </div>

          {/* Navigation Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <button
              onClick={() => setCurrentSlideIndex(prev => Math.max(0, prev - 1))}
              disabled={currentSlideIndex === 0}
              style={{
                padding: '10px 24px',
                background: currentSlideIndex === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(59, 130, 246, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '10px',
                color: currentSlideIndex === 0 ? '#475569' : '#ffffff',
                fontWeight: 700,
                fontSize: '14px',
                cursor: currentSlideIndex === 0 ? 'not-allowed' : 'pointer'
              }}
            >
              ← Previous Slide
            </button>

            {/* Thumbnail Dots */}
            <div style={{ display: 'flex', gap: '8px' }}>
              {presentation.slides.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlideIndex(idx)}
                  style={{
                    width: currentSlideIndex === idx ? '32px' : '10px',
                    height: '10px',
                    borderRadius: '5px',
                    background: currentSlideIndex === idx ? currentTheme.accent : 'rgba(255, 255, 255, 0.2)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  title={`Jump to Slide ${idx + 1}`}
                />
              ))}
            </div>

            <button
              onClick={() => setCurrentSlideIndex(prev => Math.min(presentation.slides.length - 1, prev + 1))}
              disabled={currentSlideIndex === presentation.slides.length - 1}
              style={{
                padding: '10px 24px',
                background: currentSlideIndex === presentation.slides.length - 1 ? 'rgba(255, 255, 255, 0.05)' : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '10px',
                color: currentSlideIndex === presentation.slides.length - 1 ? '#475569' : '#ffffff',
                fontWeight: 700,
                fontSize: '14px',
                cursor: currentSlideIndex === presentation.slides.length - 1 ? 'not-allowed' : 'pointer'
              }}
            >
              Next Slide →
            </button>
          </div>

          {/* Speaker Notes Drawer */}
          {showNotes && (
            <div style={{ marginTop: '20px', background: 'rgba(15, 23, 42, 0.75)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '14px', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, color: '#fbbf24', marginBottom: '8px' }}>
                <span>🎙️</span> SPEAKER NOTES & FACILITATOR SCRIPT
              </div>
              <p style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', lineHeight: 1.6 }}>
                {activeSlide.speaker_notes}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
