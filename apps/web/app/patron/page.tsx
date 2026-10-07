'use client';

import React from 'react';
import Link from 'next/link';

export default function PatronPage() {
  function handleShareWhatsApp() {
    const text = encodeURIComponent(
      `Check out Lyceum Learning OS! Over 7,800+ NCERT/CBSE Lectures, AI Academic Tutor, and 1-on-1 Study Calls are 100% FREE forever—zero paywalls:\n${typeof window !== 'undefined' ? window.location.origin : ''}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto', padding: '28px 16px 80px', display: 'flex', flexDirection: 'column', gap: 32, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* 1. Header Hero: 100% Free Open Access Charter */}
      <section
        style={{
          padding: '44px 36px',
          borderRadius: 24,
          background: 'radial-gradient(ellipse at 75% 20%, rgba(99,102,241,0.22) 0%, rgba(10,14,28,0.95) 100%)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.14em' }}>
            OPEN-ACCESS ACADEMIC CHARTER
          </span>
          <span style={{ fontSize: '0.75rem', padding: '4px 14px', borderRadius: 999, background: 'rgba(34,197,94,0.15)', color: '#86efac', border: '1px solid rgba(34,197,94,0.35)', fontWeight: 700 }}>
            ✦ 100% Free Forever For Every Student Worldwide
          </span>
        </div>

        <h1 style={{ margin: 0, fontSize: 'clamp(2rem, 3.8vw, 2.85rem)', fontWeight: 800, color: '#f8fafc', lineHeight: 1.22, letterSpacing: '-0.02em' }}>
          Pure Knowledge. Zero Paywalls. Unconditional Access.
        </h1>

        <p style={{ margin: 0, fontSize: '1.08rem', color: '#cbd5e1', maxWidth: 880, lineHeight: 1.75 }}>
          Lyceum is built upon an unyielding academic foundation: high-caliber education and modern artificial intelligence belong unconditionally to humanity. With thousands of verified multilingual masterclasses, on-device AI reasoning, interactive visual STEM engines, and live WebRTC study classrooms, every tool in Lyceum is completely open, ad-free, and unrestricted.
        </p>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            style={{
              padding: '12px 22px',
              borderRadius: 14,
              background: '#22c55e',
              border: 'none',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 16px rgba(34, 197, 94, 0.4)',
              transition: 'transform 0.15s ease',
            }}
          >
            <span>📲</span>
            <span>Share Lyceum With Friends & Classmates</span>
          </button>

          <Link
            href="/"
            style={{
              padding: '12px 20px',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: '#cbd5e1',
              fontWeight: 600,
              fontSize: '0.92rem',
              textDecoration: 'none',
            }}
          >
            ← Back to Learning Dashboard
          </Link>
        </div>
      </section>

      {/* 2. Core Academic Pillars */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 20,
        }}
      >
        <div
          style={{
            padding: 24,
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 28 }}>🛡️</div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#f8fafc', fontWeight: 800 }}>
            No Monetization Or Subscription Lockouts
          </h3>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', lineHeight: 1.6 }}>
            No credit cards, no hidden tiers, no trial periods. Every curriculum pack, video lecture, and diagnostic assessment is 100% unlocked from the moment you open the app.
          </p>
        </div>

        <div
          style={{
            padding: 24,
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 28 }}>🧠</div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#f8fafc', fontWeight: 800 }}>
            Socratic Intelligence & Real Practice
          </h3>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', lineHeight: 1.6 }}>
            Real learning is active, not passive. Our AI Academic Mentor guides learners step-by-step using first-principles reasoning without spoon-feeding answers.
          </p>
        </div>

        <div
          style={{
            padding: 24,
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 28 }}>🌐</div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#f8fafc', fontWeight: 800 }}>
            Inclusive Multilingual Reach
          </h3>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', lineHeight: 1.6 }}>
            Support for 16 national and world languages ensures that language is never a barrier to mastering mathematics, sciences, engineering, or computing.
          </p>
        </div>
      </section>

      {/* 3. The Builder's Manifesto */}
      <section
        style={{
          padding: '36px 32px',
          borderRadius: 22,
          background: 'linear-gradient(135deg, rgba(20, 26, 50, 0.75), rgba(13, 17, 33, 0.9))',
          border: '1px solid rgba(99, 102, 241, 0.28)',
          boxShadow: '0 16px 40px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(99, 102, 241, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, border: '1px solid rgba(99, 102, 241, 0.4)' }}>
            ⚡
          </div>
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '0.12em' }}>
              OUR COMMITMENT TO LEARNERS
            </span>
            <h2 style={{ margin: '2px 0 0', fontSize: '1.45rem', fontWeight: 800, color: '#f8fafc' }}>
              Built For Curious Minds Everywhere
            </h2>
          </div>
        </div>

        <div style={{ fontSize: '0.98rem', color: '#cbd5e1', lineHeight: 1.85, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0 }}>
            We engineered Lyceum not as a commercial product, but as a proof of concept for how educational software should exist: <strong>fast, uncompromisingly capable, and freely available to every student, teacher, and self-directed learner on Earth.</strong>
          </p>

          <p style={{ margin: 0 }}>
            No student should ever be denied access to quality curriculum, rigorous problem solving, or modern artificial intelligence simply because they cannot afford steep coaching fees. That is why Lyceum remains 100% free, forever.
          </p>

          <div
            style={{
              padding: '16px 20px',
              borderRadius: 14,
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              color: '#bae6fd',
              fontSize: '0.92rem',
              fontWeight: 500,
            }}
          >
            💡 <strong style={{ color: '#ffffff' }}>How You Can Support:</strong> The greatest contribution you can make is to master your subjects, build ambitious projects with what you learn, and share Lyceum with fellow learners in your school and community.
          </div>
        </div>
      </section>

      {/* 4. Quick Navigation Rail */}
      <section
        style={{
          padding: 28,
          borderRadius: 20,
          background: 'rgba(10,14,26,0.85)',
          border: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: '1.2rem', color: '#f8fafc', fontWeight: 800 }}>
            Explore All 100% Free Learning Tools
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#94a3b8' }}>
            Everything you need for board exams, STEM mastery, and software engineering.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link
            href="/tutor"
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              background: 'rgba(99, 102, 241, 0.15)',
              border: '1px solid rgba(99, 102, 241, 0.4)',
              color: '#c7d2fe',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            🤖 AI Academic Tutor
          </Link>
          <Link
            href="/codex"
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              color: '#bae6fd',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            💻 Codex Studio
          </Link>
          <Link
            href="/practice"
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid rgba(34, 197, 94, 0.4)',
              color: '#bbf7d0',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            🎯 Practice Arena
          </Link>
          <Link
            href="/video-lectures"
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              background: 'rgba(234, 179, 8, 0.15)',
              border: '1px solid rgba(234, 179, 8, 0.4)',
              color: '#fef08a',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            📚 Video Lectures
          </Link>
        </div>
      </section>

    </div>
  );
}

