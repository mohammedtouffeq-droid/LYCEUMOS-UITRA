'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiBase } from '../../lib/api';

export interface CurriculumBoard {
  id: string;
  flag: string;
  name: string;
  region: string;
  level: string;
  focus: string;
  group: 'international' | 'india' | 'pakistan' | 'us' | 'uk' | 'australia' | 'south-asia' | 'university';
}

export const ALL_23_GLOBAL_BOARDS: CurriculumBoard[] = [
  { id: 'in-cbse-10', flag: '🇮🇳', name: 'CBSE Class 10', region: 'India', level: 'Secondary', focus: 'Mathematics, Science, Social Science', group: 'india' },
  { id: 'in-icse-10', flag: '🇮🇳', name: 'ICSE Class 10', region: 'India', level: 'Secondary', focus: 'Mathematics, Physics, Chemistry, Biology', group: 'india' },
  { id: 'in-maharashtra-ssc-10', flag: '🇮🇳', name: 'Maharashtra SSC', region: 'India', level: 'Class 10', focus: 'Mathematics, Science & Tech', group: 'india' },
  { id: 'pk-fbise-ssc-10', flag: '🇵🇰', name: 'FBISE SSC-II', region: 'Pakistan', level: 'SSC-II', focus: 'Mathematics, Physics, Chemistry, Biology', group: 'pakistan' },
  { id: 'cambridge-igcse', flag: '🌍', name: 'Cambridge IGCSE (CIE)', region: 'International', level: 'Extended KS4', focus: 'Extended Math, Physics, Chemistry, Biology', group: 'international' },
  { id: 'ib-myp', flag: '🌍', name: 'IB Middle Years (MYP)', region: 'International', level: 'MYP 4-5', focus: 'Criterion Mathematics, Integrated Sciences', group: 'international' },
  { id: 'us-common-core', flag: '🇺🇸', name: 'US Common Core', region: 'United States', level: 'High School', focus: 'Algebra I/II, Geometry, ELA Literacy', group: 'us' },
  { id: 'uk-gcse', flag: '🇬🇧', name: 'UK GCSE (AQA/Edexcel)', region: 'United Kingdom', level: 'Key Stage 4', focus: 'Higher Math, Triple Science', group: 'uk' },
  { id: 'in-telangana-ssc-10', flag: '🇮🇳', name: 'Telangana SSC Class 10', region: 'India', level: 'Secondary', focus: 'Mathematics, Physical & Biological Sciences', group: 'india' },
  { id: 'in-up-board-10', flag: '🇮🇳', name: 'UP Board Class 10', region: 'India', level: 'High School', focus: 'Mathematics & Vigyan', group: 'india' },
  { id: 'in-bihar-board-10', flag: '🇮🇳', name: 'Bihar Board (BSEB) 10', region: 'India', level: 'Matric', focus: 'Matric Mathematics & Science', group: 'india' },
  { id: 'in-tamilnadu-sslc-10', flag: '🇮🇳', name: 'Tamil Nadu SSLC 10', region: 'India', level: 'SSLC', focus: 'Mathematics & Science', group: 'india' },
  { id: 'in-punjab-10', flag: '🇮🇳', name: 'Punjab School Education', region: 'India', level: 'Matric', focus: 'Matric Mathematics & Science', group: 'india' },
  { id: 'pk-punjab-matric-10', flag: '🇵🇰', name: 'Punjab Matric (BISE Lahore)', region: 'Pakistan', level: 'Matric', focus: 'General & Science Group', group: 'pakistan' },
  { id: 'bd-secondary-10', flag: '🇧🇩', name: 'Bangladesh SSC', region: 'Bangladesh', level: 'Class 10', focus: 'General Mathematics & Science', group: 'south-asia' },
  { id: 'np-see-10', flag: '🇳🇵', name: 'Nepal SEE', region: 'Nepal', level: 'Grade 10', focus: 'Compulsory Mathematics & Science', group: 'south-asia' },
  { id: 'au-curriculum-10', flag: '🇦🇺', name: 'Australian ACARA', region: 'Australia', level: 'Year 10', focus: 'Mathematics & Science Standards', group: 'australia' },
  { id: 'in-isc-12', flag: '🇮🇳', name: 'ISC Class 12', region: 'India', level: 'Senior Secondary', focus: 'Higher Math, Physics, Chemistry', group: 'india' },
  { id: 'in-cbse-12', flag: '🇮🇳', name: 'CBSE Class 12', region: 'India', level: 'Senior Secondary', focus: 'Calculus, Electromagnetism, Organic Chem', group: 'india' },
  { id: 'in-bsc-foundation', flag: '🎓', name: 'BSc Foundation', region: 'University', level: 'Higher Ed', focus: 'Analysis, Mechanics, Inorganic Chem', group: 'university' },
  { id: 'in-bcom-foundation', flag: '🎓', name: 'BCom Foundation', region: 'University', level: 'Higher Ed', focus: 'Financial Accounting, Microeconomics', group: 'university' },
  { id: 'in-engineering-foundation', flag: '🎓', name: 'Engineering Foundation', region: 'University', level: 'Higher Ed', focus: 'Linear Algebra, Differential Equations, CS', group: 'university' },
  { id: 'in-medical-foundation', flag: '🎓', name: 'Medical Foundation', region: 'University', level: 'Higher Ed', focus: 'Human Anatomy, Physiology, Biochemistry', group: 'university' },
];

const SUGGESTED_PROMPTS = [
  "Explain Euclid's division lemma with a step-by-step example",
  "How do balancing chemical equations work in CBSE Class 10?",
  "Explain Ohm's law and how resistance depends on wire dimensions",
  "What is the biological difference between aerobic and anaerobic respiration?",
];

const LANGUAGES = [
  { code: 'English', label: 'English 🇺🇸' },
  { code: 'Spanish', label: 'Español 🇪🇸' },
  { code: 'French', label: 'Français 🇫🇷' },
  { code: 'German', label: 'Deutsch 🇩🇪' },
  { code: 'Arabic', label: 'العربية 🇸🇦' },
  { code: 'Mandarin', label: '中文 🇨🇳' },
  { code: 'Japanese', label: '日本語 🇯🇵' },
  { code: 'Portuguese', label: 'Português 🇧🇷' },
  { code: 'Russian', label: 'Русский 🇷🇺' },
  { code: 'Hindi', label: 'हिन्दी 🇮🇳' },
  { code: 'Urdu', label: 'اردو 🇵🇰' },
  { code: 'Bengali', label: 'বাংলা 🇧🇩' },
  { code: 'Indonesian', label: 'Bahasa Indonesia 🇮🇩' },
];

export function GuestLearningCockpit() {
  const router = useRouter();

  // Curricula filters
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [viewStyle, setViewStyle] = useState<'grid' | 'carousel'>('grid');
  const carouselRef = useRef<HTMLDivElement>(null);

  // Live Interactive AI Tutor Widget State
  const [tutorQuery, setTutorQuery] = useState('');
  const [tutorLang, setTutorLang] = useState('English');
  const [tutorLevel, setTutorLevel] = useState<'basic' | 'intermediate' | 'advanced'>('intermediate');
  const [tutorBusy, setTutorBusy] = useState(false);
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);
  const [tutorSources, setTutorSources] = useState<any[]>([]);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const tutorAbortRef = useRef<AbortController | null>(null);

  // Classroom State
  const [meetingCode, setMeetingCode] = useState('');

  const filterTabs = [
    { id: 'All', label: 'All 23 Boards' },
    { id: 'international', label: 'International' },
    { id: 'india', label: 'India' },
    { id: 'pakistan', label: 'Pakistan' },
    { id: 'us', label: 'United States' },
    { id: 'uk', label: 'United Kingdom' },
    { id: 'australia', label: 'Australia' },
    { id: 'south-asia', label: 'South Asia' },
    { id: 'university', label: 'University Foundation' },
  ];

  const filteredBoards = selectedFilter === 'All'
    ? ALL_23_GLOBAL_BOARDS
    : ALL_23_GLOBAL_BOARDS.filter(b => b.group === selectedFilter);

  // Scroll carousel left/right
  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const offset = direction === 'left' ? -320 : 320;
      carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  // Live AI Tutor Ask handler
  async function handleLiveAsk(customQuestion?: string) {
    const qText = (customQuestion || tutorQuery).trim();
    if (!qText) return;

    tutorAbortRef.current?.abort();
    const controller = new AbortController();
    tutorAbortRef.current = controller;

    setTutorBusy(true);
    setTutorAnswer('');
    setTutorSources([]);
    setTutorError(null);

    const promptText = tutorLang !== 'English' ? `[Please respond in ${tutorLang}]: ${qText}` : qText;
    const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
    let guestId = typeof window !== 'undefined' ? localStorage.getItem('lyceum_guest_id') : null;
    if (!guestId && typeof window !== 'undefined') {
      guestId = 'guest_' + Math.random().toString(36).substring(2, 12);
      try { localStorage.setItem('lyceum_guest_id', guestId); } catch {}
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Lyceum-Client': 'web',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    else if (guestId) headers['X-Lyceum-Guest-ID'] = guestId;

    try {
      const res = await fetch(`${apiBase()}/api/ai-tutor/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: promptText, level: tutorLevel, persona: 'friendly_mentor' }),
        signal: controller.signal,
        credentials: 'include',
      });

      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        const errorDetail = typeof errJson?.detail === 'string'
          ? errJson.detail
          : errJson?.detail?.message || errJson?.message;

        throw new Error(errorDetail || `Tutor service error (${res.status})`);
      }

      if (!res.body) {
        throw new Error('Streaming response is unavailable.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const event of events) {
          for (const line of event.split('\n')) {
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const data = JSON.parse(raw);
              if (typeof data.text === 'string') {
                accumulated += data.text;
                setTutorAnswer(accumulated);
              }
              if (data.done && data.sources) {
                setTutorSources(data.sources);
              }
            } catch {}
          }
        }
      }

      if (!accumulated.trim()) {
        setTutorAnswer("I'm here to help! Could you specify the exact concept, theorem, or question you would like me to unpack?");
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setTutorError(err.message || 'AI Tutor is temporarily busy. Please retry in a few moments.');
      }
    } finally {
      setTutorBusy(false);
    }
  }

  function handleJoinMeeting(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const raw = meetingCode.trim();
    if (!raw) return;
    const match = raw.match(/([a-zA-Z0-9_-]{10,})/);
    const code = match ? match[1] : raw;
    router.push(`/call/${encodeURIComponent(code)}`);
  }

  function handleLaunchInstantMeeting() {
    const instantCode = 'room-' + Math.random().toString(36).substring(2, 10);
    router.push(`/call/${instantCode}`);
  }

  return (
    <div id="guest-cockpit" style={{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 12 }}>
      {/* 1. Global Operating Metrics Deck */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          padding: '20px 24px',
          borderRadius: 18,
          background: 'radial-gradient(ellipse at 50% 0%, rgba(30,41,59,0.7) 0%, rgba(15,23,42,0.9) 100%)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 30px rgba(0,0,0,0.35)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.72rem', color: '#818cf8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              CURRICULA COCKPIT
            </span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', marginTop: 3 }}>23 Verified Boards</div>
          <small style={{ color: '#94a3b8', fontSize: '0.78rem' }}>CBSE, IGCSE, IB, Common Core, GCSE & more</small>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.72rem', color: '#34d399', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              UNIVERSAL ACCESS
            </span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#86efac', marginTop: 3 }}>100% Free Forever</div>
          <small style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Zero paywalls · Instant guest mode active</small>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              INTERNATIONALIZATION
            </span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#bae6fd', marginTop: 3 }}>13 World Languages</div>
          <small style={{ color: '#94a3b8', fontSize: '0.78rem' }}>English, Spanish, Arabic, Hindi, Mandarin & more</small>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.72rem', color: '#fbbf24', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              LIVE COLLABORATION
            </span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fef08a', marginTop: 3 }}>WebRTC Classrooms</div>
          <small style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Google Meet-style audio/video calls</small>
        </div>
      </section>

      {/* 2. Interactive Live AI Tutor Widget */}
      <section
        style={{
          padding: '26px 30px',
          borderRadius: 22,
          background: 'linear-gradient(135deg, rgba(99,102,241,0.16) 0%, rgba(15,23,42,0.95) 100%)',
          border: '1px solid rgba(99,102,241,0.35)',
          boxShadow: '0 16px 45px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.1em' }}>
                LIVE AI ACADEMIC TUTOR · INSTANT GUEST ACCESS
              </span>
              <span style={{ fontSize: '0.68rem', padding: '2px 8px', borderRadius: 999, background: 'rgba(52,211,153,0.15)', color: '#6ee7b7', border: '1px solid rgba(52,211,153,0.3)', fontWeight: 700 }}>
                ONLINE
              </span>
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.45rem', color: '#f8fafc', fontWeight: 800 }}>
              Ask Any Concept, Theorem, or Equation
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#94a3b8' }}>
              Socratic step-by-step guidance grounded in 23 global curricula. No login required to test.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              href="/tutor"
              style={{
                padding: '8px 16px',
                borderRadius: 12,
                background: 'rgba(99,102,241,0.25)',
                border: '1px solid rgba(99,102,241,0.5)',
                color: '#c7d2fe',
                fontSize: '0.84rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              Open Full Tutor Studio →
            </Link>
          </div>
        </div>

        {/* Level & Language Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>Depth:</span>
            {(['basic', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setTutorLevel(lvl)}
                style={{
                  padding: '3px 10px',
                  borderRadius: 16,
                  fontSize: '0.74rem',
                  fontWeight: tutorLevel === lvl ? 700 : 500,
                  background: tutorLevel === lvl ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.05)',
                  color: tutorLevel === lvl ? '#c7d2fe' : '#94a3b8',
                  border: tutorLevel === lvl ? '1px solid #6366f1' : '1px solid transparent',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>🌍 Language:</span>
            <select
              value={tutorLang}
              onChange={(e) => setTutorLang(e.target.value)}
              style={{
                background: 'rgba(5,8,16,0.9)',
                border: '1px solid rgba(99,102,241,0.35)',
                color: '#e0e7ff',
                borderRadius: 8,
                padding: '4px 10px',
                fontSize: '0.78rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLiveAsk();
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
        >
          <input
            type="text"
            placeholder="e.g. How does photosynthesis light reaction work? or Solve 3x² + 5x - 2 = 0"
            value={tutorQuery}
            onChange={(e) => setTutorQuery(e.target.value)}
            disabled={tutorBusy}
            style={{
              flex: 1,
              minWidth: 280,
              padding: '13px 18px',
              borderRadius: 14,
              background: 'rgba(5,8,16,0.85)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: '#fff',
              fontSize: '0.94rem',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={tutorBusy || !tutorQuery.trim()}
            style={{
              padding: '13px 26px',
              borderRadius: 14,
              background: tutorBusy ? '#3730a3' : 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
              border: 'none',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: tutorBusy || !tutorQuery.trim() ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 16px rgba(79,70,229,0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {tutorBusy ? 'Generating Step-by-Step…' : 'Ask Tutor ✦'}
          </button>
        </form>

        {/* Suggested Prompts */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
          <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Try:</span>
          {SUGGESTED_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setTutorQuery(prompt);
                handleLiveAsk(prompt);
              }}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#cbd5e1',
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Error Notice */}
        {tutorError && (
          <div
            role="alert"
            style={{
              marginTop: 16,
              padding: '12px 18px',
              borderRadius: 12,
              background: 'rgba(239,68,68,0.14)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#fca5a5',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span>{tutorError}</span>
              {/limit|quota|characters|sign in|register/i.test(tutorError) && (
                <Link
                  href="/login"
                  style={{ color: '#93c5fd', fontWeight: 700, textDecoration: 'underline', fontSize: '0.84rem' }}
                >
                  Sign In / Join Free →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTutorError(null)}
              style={{ background: 'transparent', border: 'none', color: '#fca5a5', cursor: 'pointer', fontWeight: 700 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Live Answer Streaming Area */}
        {(tutorAnswer !== null || tutorBusy) && (
          <div
            style={{
              marginTop: 18,
              padding: '20px 22px',
              borderRadius: 16,
              background: 'rgba(8,12,24,0.92)',
              border: '1px solid rgba(99,102,241,0.3)',
              maxHeight: 380,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.74rem', color: '#818cf8', fontWeight: 800, textTransform: 'uppercase' }}>
                  LYCEUM SOCRATIC ANSWER
                </span>
                {tutorBusy && (
                  <span style={{ fontSize: '0.72rem', color: '#38bdf8' }}>[Streaming real-time reasoning…]</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setTutorAnswer(null)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.78rem' }}
              >
                Clear
              </button>
            </div>

            <div
              style={{
                color: '#e2e8f0',
                fontSize: '0.92rem',
                lineHeight: 1.68,
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
              }}
            >
              {tutorAnswer || 'Connecting to curriculum intelligence…'}
            </div>

            {tutorSources.length > 0 && (
              <div style={{ marginTop: 14, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600 }}>Grounded Syllabus Sources:</span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                  {tutorSources.slice(0, 3).map((s, idx) => (
                    <span
                      key={idx}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        fontSize: '0.72rem',
                        color: '#a5b4fc',
                      }}
                    >
                      📖 {s.title || s.source || 'Curriculum Pack'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
              <Link
                href="/tutor"
                style={{
                  fontSize: '0.82rem',
                  color: '#a5b4fc',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Continue this inquiry in Full Studio with Verification Tools →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 3. Global Curricula Catalog (All 23 Verified Boards) */}
      <section
        style={{
          padding: '24px 28px',
          borderRadius: 20,
          background: 'rgba(15,20,35,0.7)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.1em' }}>
                GLOBAL CURRICULA CATALOG
              </span>
              <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 999, background: 'rgba(99,102,241,0.15)', color: '#c7d2fe', fontWeight: 700 }}>
                23 Verified Packages
              </span>
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.45rem', color: '#f8fafc', fontWeight: 800 }}>
              All 23 International Academic Frameworks
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
              Comprehensive canonical packs covering primary, secondary, senior secondary, and university foundational standards.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: 10, padding: 3, border: '1px solid rgba(255,255,255,0.08)' }}>
              <button
                type="button"
                onClick={() => setViewStyle('grid')}
                style={{
                  padding: '4px 12px',
                  borderRadius: 8,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  background: viewStyle === 'grid' ? '#4f46e5' : 'transparent',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Grid View
              </button>
              <button
                type="button"
                onClick={() => setViewStyle('carousel')}
                style={{
                  padding: '4px 12px',
                  borderRadius: 8,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  background: viewStyle === 'carousel' ? '#4f46e5' : 'transparent',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Carousel View
              </button>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedFilter(tab.id)}
              style={{
                padding: '5px 12px',
                borderRadius: 20,
                fontSize: '0.76rem',
                fontWeight: selectedFilter === tab.id ? 700 : 500,
                background: selectedFilter === tab.id ? 'rgba(99,102,241,0.28)' : 'rgba(255,255,255,0.04)',
                color: selectedFilter === tab.id ? '#c7d2fe' : '#94a3b8',
                border: selectedFilter === tab.id ? '1px solid #6366f1' : '1px solid transparent',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Carousel Controls if in carousel mode */}
        {viewStyle === 'carousel' && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 10 }}>
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '1rem',
              }}
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '1rem',
              }}
            >
              →
            </button>
          </div>
        )}

        {/* Curricula Cards */}
        <div
          ref={carouselRef}
          style={
            viewStyle === 'grid'
              ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }
              : {
                  display: 'flex',
                  gap: 16,
                  overflowX: 'auto',
                  paddingBottom: 14,
                  scrollSnapType: 'x mandatory',
                }
          }
        >
          {filteredBoards.map((b) => (
            <Link
              key={b.id}
              href="/curriculum"
              style={{
                textDecoration: 'none',
                padding: '16px 18px',
                borderRadius: 16,
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
                minWidth: viewStyle === 'carousel' ? 280 : undefined,
                maxWidth: viewStyle === 'carousel' ? 320 : undefined,
                scrollSnapAlign: 'start',
                transition: 'all 0.2s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '1.4rem' }}>{b.flag}</span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      color: '#818cf8',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: 'rgba(99,102,241,0.12)',
                      border: '1px solid rgba(99,102,241,0.25)',
                    }}
                  >
                    {b.level}
                  </span>
                </div>
                <h3 style={{ margin: '8px 0 4px', fontSize: '1rem', color: '#f8fafc', fontWeight: 700 }}>
                  {b.name}
                </h3>
                <p style={{ margin: 0, fontSize: '0.79rem', color: '#94a3b8', lineHeight: 1.5 }}>
                  {b.focus}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{b.region}</span>
                <span style={{ fontSize: '0.78rem', color: '#a5b4fc', fontWeight: 600 }}>Explore Syllabus →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Live Classrooms & Instant WebRTC Joiner */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
        }}
      >
        <article
          style={{
            padding: 24,
            borderRadius: 20,
            background: 'rgba(15,20,35,0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8' }}>
                LIVE WEBRTC CLASSROOMS
              </span>
            </div>
            <h3 style={{ margin: '4px 0 6px', fontSize: '1.25rem', color: '#f8fafc', fontWeight: 700 }}>
              Join Live Classroom or Study Room
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
              Real-time Google Meet style audio, video, screen share, and group chat with zero download required.
            </p>
          </div>

          <form onSubmit={handleJoinMeeting} style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              placeholder="Enter meeting code (e.g. math-class-101)…"
              value={meetingCode}
              onChange={(e) => setMeetingCode(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(5,8,16,0.85)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.85rem',
              }}
            />
            <button
              type="submit"
              disabled={!meetingCode.trim()}
              style={{
                padding: '10px 20px',
                borderRadius: 10,
                background: '#0284c7',
                border: 'none',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: meetingCode.trim() ? 'pointer' : 'not-allowed',
                opacity: meetingCode.trim() ? 1 : 0.5,
              }}
            >
              Join Call
            </button>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              onClick={handleLaunchInstantMeeting}
              style={{
                background: 'transparent',
                border: '1px solid rgba(56,189,248,0.4)',
                borderRadius: 8,
                padding: '6px 12px',
                color: '#38bdf8',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              + Create Instant Room
            </button>
            <Link
              href="/study-rooms"
              style={{ color: '#38bdf8', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}
            >
              Browse Active Study Rooms →
            </Link>
          </div>
        </article>

        {/* Practice Arena & Camera Canvas Lab */}
        <article
          style={{
            padding: 24,
            borderRadius: 20,
            background: 'rgba(15,20,35,0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#a78bfa' }}>
              STEM LABS & PRACTICE ARENA
            </span>
            <h3 style={{ margin: '4px 0 6px', fontSize: '1.25rem', color: '#f8fafc', fontWeight: 700 }}>
              Hands-On Verification & Mastery
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
              Practice thousands of past papers, adaptive flashcards, and submit handwritten work via Camera Canvas for step verification.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link
              href="/practice"
              className="btn btn-primary"
              style={{ flex: 1, textAlign: 'center', padding: '11px 0', fontSize: '0.86rem' }}
            >
              🎯 Start Practice Arena
            </Link>
            <Link
              href="/camera-canvas"
              className="btn btn-ghost"
              style={{ flex: 1, textAlign: 'center', padding: '11px 0', fontSize: '0.86rem' }}
            >
              📸 Camera Canvas Lab
            </Link>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link
              href="/learning-graph"
              style={{ color: '#a78bfa', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}
            >
              Explore Knowledge Graph →
            </Link>
            <Link
              href="/login"
              style={{ color: '#818cf8', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}
            >
              Save Progress (Sign In) →
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
