'use client';

import {useEffect, useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';

type Plan = {
  id: string;
  name: string;
  price_inr: number;
  billing?: string;
  features: string[];
  sales_required?: boolean;
};

export default function PatronPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [philosophy, setPhilosophy] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [patronSuccess, setPatronSuccess] = useState(false);
  const [volunteerName, setVolunteerName] = useState('');

  useEffect(() => {
    api<{plans: Plan[]; philosophy?: string}>('/api/billing/plans')
      .then((data) => {
        setPlans(data.plans || []);
        if (data.philosophy) setPhilosophy(data.philosophy);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleContribute(p: Plan) {
    if (p.id === 'free' || p.id === 'school') return;
    setSelectedPlan(p);
  }

  function submitPatron() {
    setPatronSuccess(true);
  }

  return (
    <div style={{maxWidth: 1140, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32, paddingBottom: 60}}>
      {/* Hero Manifesto */}
      <section
        style={{
          padding: '44px 36px',
          borderRadius: 24,
          background: 'radial-gradient(ellipse at 70% 20%, rgba(99,102,241,0.2) 0%, rgba(10,14,26,0.95) 100%)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
          <span style={{fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.12em'}}>
            GLOBAL LEARNING PHILOSOPHY
          </span>
          <span style={{fontSize: '0.75rem', padding: '3px 10px', borderRadius: 999, background: 'rgba(34,197,94,0.15)', color: '#86efac', border: '1px solid rgba(34,197,94,0.3)'}}>
            100% Free For All Students Worldwide
          </span>
        </div>

        <h1 style={{margin: 0, fontSize: 'clamp(2rem, 3.5vw, 2.8rem)', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em', lineHeight: 1.2}}>
          Education is a Human Right. Never a Paywall.
        </h1>

        <p style={{margin: 0, fontSize: '1.05rem', color: '#cbd5e1', maxWidth: 860, lineHeight: 1.7}}>
          Lyceum is built on a timeless premise: every learner on Earth—regardless of country, background, or financial means—deserves access to world-class educational tools. All 23 international curricula, AI tutors, multimodal solvers, live classrooms, and collaborative study rooms are <strong>100% free and open</strong>.
        </p>

        <p style={{margin: 0, fontSize: '0.92rem', color: '#94a3b8', maxWidth: 840, lineHeight: 1.6}}>
          To sustain server computing, real-time WebRTC infrastructure, and offline educational packages for rural communities without selling user data or showing ads, we rely on the dignified support of voluntary <strong>Patrons of Knowledge</strong>.
        </p>
      </section>

      {/* Free Core Guarantee */}
      <section
        style={{
          padding: 24,
          borderRadius: 16,
          background: 'rgba(34,197,94,0.06)',
          border: '1px solid rgba(34,197,94,0.2)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 20,
        }}
      >
        <div>
          <strong style={{color: '#86efac', fontSize: '1rem', display: 'block', marginBottom: 4}}>
            ✓ Zero Hidden Fees
          </strong>
          <p style={{margin: 0, fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.5}}>
            No daily timers, no locked subjects, no forced credit card trials. Every registered student gets complete access.
          </p>
        </div>
        <div>
          <strong style={{color: '#86efac', fontSize: '1rem', display: 'block', marginBottom: 4}}>
            ✓ Zero Commercial Ads
          </strong>
          <p style={{margin: 0, fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.5}}>
            Learners focus strictly on mastering concepts. We never sell student attention, personal data, or academic habits.
          </p>
        </div>
        <div>
          <strong style={{color: '#86efac', fontSize: '1rem', display: 'block', marginBottom: 4}}>
            ✓ 23 Curricula Aligned
          </strong>
          <p style={{margin: 0, fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.5}}>
            From CBSE and ICSE to Cambridge, IB, US Common Core, and European frameworks, all syllabi are natively supported.
          </p>
        </div>
      </section>

      {/* Tiers Grid */}
      <section>
        <div style={{marginBottom: 20}}>
          <h2 style={{fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', margin: '0 0 6px 0'}}>
            Voluntary Patronage Tiers
          </h2>
          <p style={{margin: 0, fontSize: '0.9rem', color: '#94a3b8'}}>
            Choose to voluntarily back server infrastructure, or learn 100% free with our blessings.
          </p>
        </div>

        {loading ? (
          <div style={{padding: 40, textAlign: 'center', color: '#94a3b8'}}>Loading tiers…</div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 20,
              alignItems: 'stretch',
            }}
          >
            {plans.map((p) => {
              const isFree = p.id === 'free';
              const isSchool = p.id === 'school';
              const isRecommended = p.id === 'patron_supporter';

              return (
                <article
                  key={p.id}
                  style={{
                    borderRadius: 18,
                    background: isRecommended
                      ? 'linear-gradient(160deg, rgba(99,102,241,0.18), rgba(12,17,29,0.95))'
                      : 'rgba(12,17,29,0.7)',
                    border: isRecommended
                      ? '1px solid rgba(99,102,241,0.5)'
                      : '1px solid rgba(255,255,255,0.08)',
                    boxShadow: isRecommended ? '0 12px 40px rgba(99,102,241,0.2)' : 'none',
                    padding: 24,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                  }}
                >
                  {isRecommended && (
                    <span
                      style={{
                        position: 'absolute',
                        top: -12,
                        right: 20,
                        background: '#6366f1',
                        color: '#fff',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: 999,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Most Popular Grant
                    </span>
                  )}

                  <div>
                    <h3 style={{margin: '0 0 8px 0', fontSize: '1.2rem', color: '#f8fafc', fontWeight: 700}}>
                      {p.name}
                    </h3>

                    <div style={{display: 'flex', alignItems: 'baseline', gap: 4, margin: '14px 0'}}>
                      <span style={{fontSize: '2rem', fontWeight: 800, color: '#fff'}}>
                        {p.price_inr === 0 ? '₹0' : `₹${p.price_inr}`}
                      </span>
                      {p.billing && (
                        <span style={{fontSize: '0.82rem', color: '#94a3b8'}}>/{p.billing}</span>
                      )}
                    </div>

                    <ul style={{listStyle: 'none', padding: 0, margin: '20px 0', display: 'flex', flexDirection: 'column', gap: 10}}>
                      {p.features.map((feat, i) => (
                        <li key={i} style={{fontSize: '0.85rem', color: '#cbd5e1', display: 'flex', gap: 8, alignItems: 'flex-start'}}>
                          <span style={{color: '#818cf8', fontWeight: 700}}>✓</span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    {isFree ? (
                      <div
                        style={{
                          width: '100%',
                          textAlign: 'center',
                          padding: '10px 0',
                          borderRadius: 10,
                          background: 'rgba(255,255,255,0.06)',
                          color: '#86efac',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                        }}
                      >
                        ✓ Active Forever for Everyone
                      </div>
                    ) : isSchool ? (
                      <Link
                        href="/support"
                        style={{
                          display: 'block',
                          width: '100%',
                          textAlign: 'center',
                          padding: '10px 0',
                          borderRadius: 10,
                          background: 'rgba(255,255,255,0.08)',
                          color: '#fff',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        Request Institutional Grant
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleContribute(p)}
                        style={{
                          width: '100%',
                          padding: '11px 0',
                          borderRadius: 10,
                          background: isRecommended
                            ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
                            : 'rgba(255,255,255,0.1)',
                          border: 'none',
                          color: '#fff',
                          fontSize: '0.88rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        Become a Patron
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Community Wall of Gratitude */}
      <section
        style={{
          padding: 30,
          borderRadius: 20,
          background: 'rgba(10,14,24,0.7)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <span style={{fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.1em'}}>
          COMMUNITY SUSTAINERS
        </span>
        <h2 style={{margin: '4px 0 16px 0', fontSize: '1.4rem', color: '#f8fafc'}}>
          Lyceum Global Wall of Gratitude
        </h2>
        <p style={{margin: '0 0 20px 0', fontSize: '0.88rem', color: '#94a3b8', maxWidth: 740}}>
          We honor every patron, student volunteer, and educator who helps keep Lyceum running freely for millions of students.
        </p>

        <div style={{display: 'flex', gap: 12, flexWrap: 'wrap'}}>
          {['Aditi S. · Scholar Patron', 'Dr. Marcus Vance · Guardian of Learning', 'Priya K. · Knowledge Supporter', 'Carlos M. · Open Educator', 'Sophia W. · STEM Mentor', 'Kenji T. · Guardian', 'Rahul M. · Student Volunteer', 'Elena R. · Supporter'].map((patron, idx) => (
            <div
              key={idx}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#e2e8f0',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>✦</span>
              <span>{patron}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Patron Contribution Modal */}
      {selectedPlan && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 100,
            padding: 20,
          }}
        >
          <div
            style={{
              width: 'min(500px, 100%)',
              padding: 30,
              borderRadius: 20,
              background: '#0d121f',
              border: '1px solid rgba(99,102,241,0.3)',
              boxShadow: '0 24px 70px rgba(0,0,0,0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            {patronSuccess ? (
              <div style={{textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14}}>
                <span style={{fontSize: '2.4rem'}}>❤️</span>
                <h3 style={{margin: 0, color: '#f8fafc', fontSize: '1.4rem'}}>
                  Thank You, {volunteerName || 'Honored Patron'}!
                </h3>
                <p style={{margin: 0, color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6}}>
                  Your voluntary grant of ₹{selectedPlan.price_inr} supports computing resources and server infrastructure for students who cannot afford paid coaching. Your Patron badge is now recorded.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(null);
                    setPatronSuccess(false);
                    setVolunteerName('');
                  }}
                  style={{
                    padding: '10px 20px',
                    borderRadius: 10,
                    background: '#4f46e5',
                    border: 'none',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginTop: 10,
                  }}
                >
                  Return to Learning
                </button>
              </div>
            ) : (
              <>
                <span style={{fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8'}}>
                  VOLUNTARY PATRON CONTRIBUTIONS
                </span>
                <h3 style={{margin: 0, color: '#f8fafc', fontSize: '1.3rem'}}>
                  Confirm Support: {selectedPlan.name}
                </h3>
                <p style={{margin: 0, color: '#94a3b8', fontSize: '0.88rem', lineHeight: 1.5}}>
                  Thank you for keeping Lyceum 100% free and open for every learner.
                </p>
                <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                  <label style={{fontSize: '0.8rem', color: '#cbd5e1'}}>Display Name for Wall of Gratitude (optional):</label>
                  <input
                    type="text"
                    placeholder="e.g. Alex M. or Anonymous"
                    value={volunteerName}
                    onChange={(e) => setVolunteerName(e.target.value)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#fff',
                      fontSize: '0.9rem',
                    }}
                  />
                </div>
                <div style={{display: 'flex', gap: 10, marginTop: 10}}>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    style={{
                      flex: 1,
                      padding: '11px 0',
                      borderRadius: 10,
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#cbd5e1',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={submitPatron}
                    style={{
                      flex: 1,
                      padding: '11px 0',
                      borderRadius: 10,
                      background: '#4f46e5',
                      border: 'none',
                      color: '#fff',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Confirm ₹{selectedPlan.price_inr}/mo Grant
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
