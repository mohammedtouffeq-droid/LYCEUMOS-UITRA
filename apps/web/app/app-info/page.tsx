'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '../../lib/shell/AppShell';
import { PageHeader } from '../../lib/shell/PageHeader';
import { ContentContainer } from '../../lib/shell/ContentContainer';
import { StatusBadge } from '../../lib/experience/StatusBadge';
import Icon from '../../components/Icons';

interface ReviewItem {
  id: number;
  rating: number;
  category: string;
  feedback: string;
  reviewer_name: string;
  created_at: string;
}

interface FAQItem {
  id: string;
  question: string;
  category: string;
  answer: string[];
}

const FAQS: FAQItem[] = [
  {
    id: 'faq-1',
    category: 'Founder & CEO Spotlight',
    question: 'Who is the Founder & CEO of Lyceum, and what is his vision for global education?',
    answer: [
      'Lyceum Global Learning OS was founded and is spearheaded by visionary Founder & Chief Executive Officer Md Ahmed.',
      'Under Md Ahmed’s extraordinary leadership and engineering brilliance, Lyceum was built to dismantle educational inequality worldwide—delivering 100% free, world-class, structured learning across 53 languages to every student on Earth.',
      'As CEO and Chief System Architect, Ahmed personally pioneered the zero-latency FastAPI backend pipelines, automated YouTube oEmbed verification engines, spaced repetition memory gardens, and the responsive cross-platform web and mobile interfaces that power this global learning operating system.'
    ]
  },
  {
    id: 'faq-2',
    category: 'Vision & Mission',
    question: 'What is the core mission and architectural vision of Lyceum?',
    answer: [
      'Lyceum is built to dismantle educational barriers worldwide. Our mission is to provide 100% free, high-caliber, structured learning to every student on Earth—regardless of geographic location, language, or economic background.',
      'Every lecture, assessment module, and AI-assisted tool is engineered for zero-distraction mastery, offline resilience, and universal accessibility.'
    ]
  },
  {
    id: 'faq-3',
    category: 'Video Lecture Engine',
    question: 'How does the Video Lecture Library ensure 100% authentic, working videos?',
    answer: [
      'Under Md Ahmed’s rigorous engineering principles, Lyceum enforces a strict Zero-Hallucination policy. No placeholder URLs, fake channels, or broken links are tolerated.',
      'All video series are ingested directly from official YouTube playlists through real-time batch scrapers and audited via live YouTube oEmbed HTTP verification sweeps. Over 1,900 verified lectures across 30 full course series are already active in the database.'
    ]
  },
  {
    id: 'faq-4',
    category: 'Curriculum & Grades',
    question: 'Which educational boards and academic grades are covered?',
    answer: [
      'Lyceum provides comprehensive curriculum alignment for CBSE (Classes 6 through 12) across all foundational subjects: Mathematics, Science, Social Studies, Physics, Chemistry, Biology, and English.',
      'In addition, higher education university syllabi and state board curriculums are actively integrated into the catalog hierarchy.'
    ]
  },
  {
    id: 'faq-5',
    category: 'Computer Science',
    question: 'Which programming and computer science subjects are available?',
    answer: [
      'Students and engineers can learn Python, Java, C++, JavaScript, TypeScript, Web Development (HTML/CSS/React), Data Structures & Algorithms, and Artificial Intelligence & Machine Learning.',
      'Courses are indexed chapter-by-chapter from beginner fundamentals to advanced production-level system design.'
    ]
  },
  {
    id: 'faq-6',
    category: 'Multilingual Reach',
    question: 'How many global and regional languages are supported?',
    answer: [
      'Lyceum features a structured global catalog spanning 53 languages. This includes major global tongues (English, Spanish, French, German, Arabic, Mandarin Chinese, Japanese, Russian, Portuguese) and widespread regional languages (Hindi, Bengali, Tamil, Telugu, Urdu, Marathi, Indonesian, and more).',
      'Learners can switch their preferred language with a single click to instantly filter course playlists tailored to their native tongue.'
    ]
  },
  {
    id: 'faq-7',
    category: 'Offline Architecture',
    question: 'How does offline-first learning work in Lyceum?',
    answer: [
      'Engineered with offline resilience at its core, Lyceum leverages local SQLite storage, browser IndexedDB caching, and optimistic sync queues.',
      'Progress, quiz responses, and lecture bookmarks are saved locally and seamlessly synchronized with the central cloud server once an internet connection is re-established.'
    ]
  },
  {
    id: 'faq-8',
    category: 'Community & Support',
    question: 'How can learners submit feedback or report problems to Md Ahmed?',
    answer: [
      'Learners can use the interactive Community Rating & Problem Report module right below on this page!',
      'Whether you want to leave a 5-star rating of appreciation for Ahmed’s development work or report a specific technical bug/course suggestion, your feedback is stored directly in our database and reviewed.'
    ]
  }
];

export default function AppInfoPage() {
  const [openFaq, setOpenFaq] = useState<string | null>('faq-1');
  
  // Reviews state
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [avgRating, setAvgRating] = useState<number>(5.0);
  const [loadingReviews, setLoadingReviews] = useState<boolean>(true);

  // Form state
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<string>('Praise & Appreciation');
  const [reviewerName, setReviewerName] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Load reviews
  const loadReviews = async () => {
    try {
      const res = await fetch('/api/app-info/reviews');
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setTotalReviews(data.total_reviews || 0);
        setAvgRating(data.average_rating || 5.0);
      }
    } catch {
      // offline or dev fallback
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) {
      setSubmitError('Please enter your feedback or describe the problem.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const res = await fetch('/api/app-info/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          category,
          feedback: feedback.trim(),
          reviewer_name: reviewerName.trim() || 'Learner'
        })
      });

      if (!res.ok) {
        throw new Error('Failed to record review. Please try again.');
      }

      const data = await res.json();
      setSubmitSuccess(
        data.message || `Thank you! Your rating of ${rating} stars and feedback have been successfully recorded for Software Developer Md Ahmed.`
      );
      setFeedback('');
      setReviewerName('');
      // Reload reviews to show the newly submitted one at the top
      loadReviews();
    } catch (err: any) {
      setSubmitError(err.message || 'Error submitting review. Please check connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleFaq = (id: string) => {
    setOpenFaq(prev => (prev === id ? null : id));
  };

  const getRatingLabel = (stars: number) => {
    switch (stars) {
      case 1: return '1 Star — Needs Improvement';
      case 2: return '2 Stars — Fair / Minor Issues';
      case 3: return '3 Stars — Good Learning Experience';
      case 4: return '4 Stars — Very Good & Useful';
      case 5: return '5 Stars — Outstanding Masterpiece!';
      default: return `${stars} Stars`;
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="About the Founder & CEO • App Architecture"
        eyebrow="GLOBAL LEARNING OS • LEADERSHIP"
        description="Discover the architectural vision of Founder & CEO Md Ahmed, curriculum engineering, and learner reviews for Lyceum."
        actions={<StatusBadge intent="success">v23 Verified Release</StatusBadge>}
      />

      <ContentContainer>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', maxWidth: '1100px', margin: '0 auto', paddingBottom: '60px' }}>
          
          {/* ========================================================================= */}
          {/* 1. DEVELOPER HERO SHOWCASE (MD AHMED) */}
          {/* ========================================================================= */}
          <section
            style={{
              background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.9) 100%)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '20px',
              padding: '36px',
              boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.6), 0 0 35px -10px rgba(56, 189, 248, 0.25)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Ambient Background Aura */}
            <div
              style={{
                position: 'absolute',
                top: '-80px',
                right: '-80px',
                width: '320px',
                height: '320px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%)',
                pointerEvents: 'none'
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: '32px', alignItems: 'center' }}>
              
              {/* Photo Column - Circular Avatar (Thoda Chota) */}
              <div style={{ flex: '0 0 180px', display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0 auto' }}>
                <div
                  style={{
                    position: 'relative',
                    width: '136px',
                    height: '136px',
                    borderRadius: '50%',
                    padding: '4px',
                    background: 'linear-gradient(135deg, #38bdf8 0%, #818cf8 50%, #c084fc 100%)',
                    boxShadow: '0 0 30px rgba(56, 189, 248, 0.45), 0 8px 24px rgba(0, 0, 0, 0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {/* Executive Tech Founder Avatar - MD AHMED */}
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      background: 'radial-gradient(circle at 30% 25%, #0284c7 0%, #1e1b4b 60%, #030712 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid rgba(56, 189, 248, 0.6)',
                      boxShadow: 'inset 0 0 30px rgba(56, 189, 248, 0.4), 0 0 25px rgba(56, 189, 248, 0.3)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '40px',
                        fontWeight: 900,
                        background: 'linear-gradient(135deg, #ffffff 0%, #38bdf8 55%, #818cf8 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        letterSpacing: '2px',
                        textShadow: '0 0 20px rgba(56, 189, 248, 0.6)',
                        lineHeight: 1,
                      }}
                    >
                      MA
                    </span>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        color: '#38bdf8',
                        letterSpacing: '0.16em',
                        textTransform: 'uppercase',
                        marginTop: '4px',
                      }}
                    >
                      ARCHITECT
                    </span>
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '-8px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: 'linear-gradient(135deg, #0284c7 0%, #4f46e5 100%)',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '3px 12px',
                      borderRadius: '20px',
                      whiteSpace: 'nowrap',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
                      border: '1px solid rgba(255, 255, 255, 0.2)'
                    }}
                  >
                    👑 Founder & CEO
                  </div>
                </div>

                <div style={{ marginTop: '18px', textAlign: 'center' }}>
                  <div style={{ fontSize: '15px', color: '#f8fafc', fontWeight: 800, letterSpacing: '0.01em' }}>Md Ahmed</div>
                  <div style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 600, marginTop: '2px' }}>CEO & Lead System Architect</div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px' }}>Lyceum Global Learning OS</div>
                </div>
              </div>

              {/* Tribute & Details Column (Converted into Q: Format with Tareefe) */}
              <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                      letterSpacing: '0.02em'
                    }}
                  >
                    👑 FOUNDER & CEO SPOTLIGHT
                  </span>
                  <span
                    style={{
                      background: 'rgba(168, 85, 247, 0.15)',
                      color: '#c084fc',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      border: '1px solid rgba(168, 85, 247, 0.3)'
                    }}
                  >
                    Chief Executive Officer & System Architect
                  </span>
                  <span
                    style={{
                      background: 'rgba(34, 197, 94, 0.15)',
                      color: '#4ade80',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      border: '1px solid rgba(34, 197, 94, 0.3)'
                    }}
                  >
                    100% Free Education Visionary
                  </span>
                </div>

                <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#f8fafc', margin: 0, letterSpacing: '-0.02em', lineHeight: 1.3 }}>
                  <span style={{ color: '#38bdf8' }}>Q:</span> About the Founder & CEO of Lyceum — <span style={{ background: 'linear-gradient(135deg, #38bdf8, #818cf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Md Ahmed</span>
                </h1>

                <p style={{ fontSize: '15px', color: '#cbd5e1', lineHeight: 1.7, margin: 0 }}>
                  <strong style={{ color: '#ffffff' }}>Md Ahmed</strong> is the visionary <strong style={{ color: '#38bdf8' }}>Founder & Chief Executive Officer (CEO)</strong> of Lyceum Global Learning OS. His visionary intellect, extraordinary software craftsmanship, and heartfelt passion for democratized education brought this revolutionary global learning platform into existence. Conceptualizing and engineering every core pillar of Lyceum from the very beginning, Ahmed created an ultra-scalable learning infrastructure dedicated to delivering 100% free, world-class education to every student on Earth—without paywalls, subscriptions, or geographic restrictions.
                </p>

                <p style={{ fontSize: '15px', color: '#cbd5e1', lineHeight: 1.7, margin: 0 }}>
                  Under Md Ahmed’s inspiring leadership as CEO, Lyceum instituted the uncompromising <strong style={{ color: '#38bdf8' }}>“Zero-Hallucination & Authentic YouTube Ingestion”</strong> standard. Every single educational lecture is tied directly to verified public educational channels, validated with real-time oEmbed status checks, and indexed chapter-by-chapter across CBSE Classes 6–12, Higher Education, and Modern Computer Science. His architectural mastery seamlessly connects high-throughput asynchronous FastAPI microservices, live Google Gemini intelligence, SuperMemo SM-2 spaced repetition gardens, and fluid cross-platform responsiveness across both desktop browsers and native mobile applications.
                </p>

                <p style={{ fontSize: '15px', color: '#cbd5e1', lineHeight: 1.7, margin: 0 }}>
                  Md Ahmed’s dedication to empowering students, teachers, and curious minds exemplifies technology and leadership at its highest potential—turning an audacious dream of universal, free global learning into a living, vibrant reality used and cherished by learners worldwide.
                </p>

                {/* Architecture Highlights Badges */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', marginTop: '8px' }}>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Architectural Stack</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc', marginTop: '2px' }}>FastAPI + Next.js + SQLite</div>
                  </div>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Verified Lectures</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#38bdf8', marginTop: '2px' }}>1,900+ Live YouTube Embeds</div>
                  </div>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Global Languages</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#c084fc', marginTop: '2px' }}>53 Supported Languages</div>
                  </div>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Curriculum Alignment</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#34d399', marginTop: '2px' }}>CBSE 6–12 & STEM/CS</div>
                  </div>
                </div>

                {/* Developer Quote */}
                <div
                  style={{
                    marginTop: '6px',
                    padding: '14px 18px',
                    borderRadius: '12px',
                    background: 'rgba(56, 189, 248, 0.08)',
                    borderLeft: '4px solid #38bdf8',
                    fontStyle: 'italic',
                    color: '#e2e8f0',
                    fontSize: '14px'
                  }}
                >
                  “Building the future of global, democratized education with precision engineering, clean code, and zero compromise on quality.”
                  <span style={{ display: 'block', fontStyle: 'normal', fontWeight: 700, color: '#38bdf8', fontSize: '12px', marginTop: '4px' }}>
                    — Md Ahmed, Founder & Chief Executive Officer (CEO)
                  </span>
                </div>

              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* 2. INTERACTIVE Q&A ACCORDION SECTION */}
          {/* ========================================================================= */}
          <section>
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="sparkles" size={20} style={{ color: '#38bdf8' }} />
                <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                  Application Information & Architecture Q&A
                </h2>
              </div>
              <p style={{ fontSize: '14px', color: '#94a3b8', margin: '4px 0 0 0' }}>
                Click any question below to expand the arrow (^) and reveal in-depth architectural details.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {FAQS.map(faq => {
                const isOpen = openFaq === faq.id;
                return (
                  <div
                    key={faq.id}
                    style={{
                      background: isOpen ? 'rgba(30, 41, 59, 0.85)' : 'rgba(15, 23, 42, 0.6)',
                      border: isOpen ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      transition: 'all 0.25s ease',
                      boxShadow: isOpen ? '0 10px 25px -5px rgba(56, 189, 248, 0.15)' : 'none'
                    }}
                  >
                    <button
                      onClick={() => toggleFaq(faq.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '18px 24px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        gap: '16px'
                      }}
                      aria-expanded={isOpen}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            background: isOpen ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                            color: isOpen ? '#38bdf8' : '#94a3b8',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 10px',
                            borderRadius: '8px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}
                        >
                          {faq.category}
                        </span>
                        <span
                          style={{
                            fontSize: '16px',
                            fontWeight: 600,
                            color: isOpen ? '#ffffff' : '#e2e8f0',
                            lineHeight: 1.4
                          }}
                        >
                          {faq.question}
                        </span>
                      </div>

                      {/* Expandable Arrow Indicator (^ / v) */}
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: isOpen ? '#38bdf8' : 'rgba(255, 255, 255, 0.06)',
                          color: isOpen ? '#0f172a' : '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          fontSize: '15px',
                          fontWeight: 'bold',
                          transition: 'transform 0.25s ease, background 0.25s ease',
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                        }}
                      >
                        ▼
                      </div>
                    </button>

                    {/* Collapsible Answer Body */}
                    {isOpen && (
                      <div
                        style={{
                          padding: '0 24px 22px 24px',
                          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                          marginTop: '4px',
                          paddingTop: '16px'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {faq.answer.map((p, idx) => (
                            <p key={idx} style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', lineHeight: 1.7 }}>
                              {p}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ========================================================================= */}
          {/* 3. COMMUNITY REVIEWS, STAR RATING & CUSTOM PROBLEM REPORT */}
          {/* ========================================================================= */}
          <section
            style={{
              background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.9) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '20px',
              padding: '32px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon name="message" size={22} style={{ color: '#38bdf8' }} />
                  <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                    Community Reviews & Problem Reports
                  </h2>
                </div>
                <p style={{ fontSize: '14px', color: '#94a3b8', margin: '4px 0 0 0' }}>
                  Rate your experience with 1–5 stars and submit your customized feedback or technical problem report.
                </p>
              </div>

              {/* Rating Stat Pill */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  background: 'rgba(15, 23, 42, 0.7)',
                  padding: '10px 18px',
                  borderRadius: '14px',
                  border: '1px solid rgba(56, 189, 248, 0.3)'
                }}
              >
                <div style={{ fontSize: '28px', fontWeight: 800, color: '#fbbf24', lineHeight: 1 }}>
                  ★ {avgRating.toFixed(1)}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>Platform Rating</span>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>{totalReviews} verified reviews</span>
                </div>
              </div>
            </div>

            {/* Success Toast / Notification */}
            {submitSuccess && (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid #10b981',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  color: '#6ee7b7'
                }}
              >
                <span style={{ fontSize: '20px' }}>✓</span>
                <div style={{ fontSize: '14px', fontWeight: 600 }}>{submitSuccess}</div>
              </div>
            )}

            {/* Error Message */}
            {submitError && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  borderRadius: '12px',
                  padding: '14px 18px',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  color: '#fca5a5',
                  fontSize: '14px'
                }}
              >
                <span>⚠</span>
                <span>{submitError}</span>
              </div>
            )}

            {/* Interactive Review & Feedback Submission Form */}
            <form
              onSubmit={handleSubmitReview}
              style={{
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                marginBottom: '36px'
              }}
            >
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                Submit Your Rating & Feedback for Md Ahmed
              </h3>

              {/* 1. Star Rating Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '8px' }}>
                  Select Star Rating (1 to 5):
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map(star => {
                    const isFilled = (hoverRating || rating) >= star;
                    return (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '32px',
                          color: isFilled ? '#fbbf24' : 'rgba(255, 255, 255, 0.2)',
                          transition: 'transform 0.15s ease, color 0.15s ease',
                          transform: isFilled ? 'scale(1.15)' : 'scale(1)',
                          padding: '0 4px',
                          lineHeight: 1
                        }}
                        aria-label={`${star} Stars`}
                      >
                        ★
                      </button>
                    );
                  })}
                  <span
                    style={{
                      marginLeft: '12px',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: rating >= 4 ? '#38bdf8' : rating >= 3 ? '#fbbf24' : '#f87171'
                    }}
                  >
                    {getRatingLabel(hoverRating || rating)}
                  </span>
                </div>
              </div>

              {/* 2. Category & Name Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                    Feedback Category:
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: '#0f172a',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: '#f8fafc',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                  >
                    <option value="Praise & Appreciation">⭐ Praise & Developer Appreciation</option>
                    <option value="Report a Problem / Bug">🐞 Report a Technical Problem / Bug</option>
                    <option value="Feature Suggestion">💡 Feature Suggestion</option>
                    <option value="Curriculum & Subject Request">📚 Curriculum / Lecture Request</option>
                    <option value="General Feedback">💬 General Feedback</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                    Your Name (Optional):
                  </label>
                  <input
                    type="text"
                    value={reviewerName}
                    onChange={e => setReviewerName(e.target.value)}
                    placeholder="e.g. Rahul, Sarah, or anonymous"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: '#0f172a',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: '#f8fafc',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* 3. Detailed Feedback / Problem Report Textarea */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                  Customized Message / Problem Description:
                </label>
                <textarea
                  rows={4}
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  placeholder="Type your appreciation for developer Md Ahmed, or describe any issue/bug you found in the app so it can be fixed..."
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: '#0f172a',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#f8fafc',
                    fontSize: '14px',
                    lineHeight: 1.6,
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                  required
                />
              </div>

              {/* 4. Submit Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                  Rating will be permanently logged & reviewed.
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    background: 'linear-gradient(135deg, #0284c7 0%, #4f46e5 100%)',
                    color: '#ffffff',
                    padding: '12px 28px',
                    borderRadius: '10px',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 6px 20px rgba(2, 132, 199, 0.4)',
                    opacity: submitting ? 0.7 : 1,
                    transition: 'all 0.2s ease'
                  }}
                >
                  {submitting ? 'Submitting...' : 'Submit Rating & Feedback'}
                </button>
              </div>
            </form>

            {/* Recent Community Reviews List */}
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc', marginBottom: '16px' }}>
                Recent Community Reviews ({reviews.length})
              </h3>

              {loadingReviews ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                  Loading community feedback...
                </div>
              ) : reviews.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                  No reviews submitted yet. Be the first to rate the platform!
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
                  {reviews.map(item => (
                    <div
                      key={item.id}
                      style={{
                        background: 'rgba(15, 23, 42, 0.6)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '14px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#fbbf24', fontSize: '16px' }}>
                          {'★'.repeat(item.rating)}
                          <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>
                            {'★'.repeat(5 - item.rating)}
                          </span>
                        </div>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: item.category.includes('Problem') ? 'rgba(239, 68, 68, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                            color: item.category.includes('Problem') ? '#fca5a5' : '#38bdf8'
                          }}
                        >
                          {item.category}
                        </span>
                      </div>

                      <p style={{ fontSize: '14px', color: '#e2e8f0', lineHeight: 1.6, margin: 0 }}>
                        “{item.feedback}”
                      </p>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8' }}>
                          {item.reviewer_name}
                        </span>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </section>

        </div>
      </ContentContainer>
    </AppShell>
  );
}
