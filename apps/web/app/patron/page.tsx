'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface Patron {
  name: string;
  amount: number;
  date: string;
}

export default function PatronPage() {
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('lyceum.learning@ybl');
  const [copied, setCopied] = useState<boolean>(false);
  const [supporterName, setSupporterName] = useState<string>('');
  const [patrons, setPatrons] = useState<Patron[]>([]);
  const [showThankYouModal, setShowThankYouModal] = useState<boolean>(false);
  const [lastAmount, setLastAmount] = useState<number>(50);

  useEffect(() => {
    try {
      const savedUpi = localStorage.getItem('lyceum_upi_id');
      if (savedUpi) setUpiId(savedUpi);

      const savedPatrons = localStorage.getItem('lyceum_real_patrons');
      if (savedPatrons) {
        setPatrons(JSON.parse(savedPatrons));
      }
    } catch {}
  }, []);

  const activeAmount = customAmount ? Math.max(1, parseInt(customAmount) || 0) : selectedAmount;
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('Lyceum Learning OS')}&am=${activeAmount}&cu=INR&tn=${encodeURIComponent('Lyceum Open Engineering Support')}`;

  function handleCopyUpi() {
    try {
      navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {}
  }

  function handleShareWhatsApp() {
    const text = encodeURIComponent(
      `Check out Lyceum Learning OS! Over 7,800+ NCERT/CBSE Lectures, AI Academic Tutor, and 1-on-1 Study Calls are 100% FREE forever—zero paywalls:\n${typeof window !== 'undefined' ? window.location.origin : ''}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  function handleRecordContribution() {
    const finalName = supporterName.trim() || 'Anonymous Visionary';
    const newEntry: Patron = {
      name: finalName,
      amount: activeAmount,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    const updated = [newEntry, ...patrons];
    setPatrons(updated);
    setLastAmount(activeAmount);
    setShowThankYouModal(true);

    try {
      localStorage.setItem('lyceum_real_patrons', JSON.stringify(updated));
    } catch {}

    setSupporterName('');
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px 80px', display: 'flex', flexDirection: 'column', gap: 36, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* 1. Header Manifesto */}
      <section
        style={{
          padding: '44px 36px',
          borderRadius: 24,
          background: 'radial-gradient(ellipse at 75% 20%, rgba(99,102,241,0.25) 0%, rgba(10,14,28,0.95) 100%)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.14em' }}>
            OPEN-ACCESS COMPUTING INITIATIVE
          </span>
          <span style={{ fontSize: '0.75rem', padding: '4px 14px', borderRadius: 999, background: 'rgba(34,197,94,0.15)', color: '#86efac', border: '1px solid rgba(34,197,94,0.35)', fontWeight: 700 }}>
            ✦ 100% Free For Every Student Worldwide
          </span>
        </div>

        <h1 style={{ margin: 0, fontSize: 'clamp(2rem, 3.8vw, 2.85rem)', fontWeight: 800, color: '#f8fafc', lineHeight: 1.22, letterSpacing: '-0.02em' }}>
          Empowering Minds. Engineering Freedom. Never Behind a Paywall.
        </h1>

        <p style={{ margin: 0, fontSize: '1.08rem', color: '#cbd5e1', maxWidth: 880, lineHeight: 1.75 }}>
          Lyceum was engineered on a non-negotiable principle: high-caliber education and modern artificial intelligence should belong unconditionally to humanity. With over <strong>7,800+ Verified Lectures, On-Device AI Tutors, Visual Mathematics, and Real-Time Study Calling</strong>, this platform remains completely open, unrestricted, and free of corporate paywalls.
        </p>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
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
            <span>Share Lyceum on WhatsApp</span>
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
            ← Back to Home
          </Link>
        </div>
      </section>

      {/* 2. The Builder's Manifesto / Letter */}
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
              THE BUILDER&apos;S MANIFESTO
            </span>
            <h2 style={{ margin: '2px 0 0', fontSize: '1.45rem', fontWeight: 800, color: '#f8fafc' }}>
              Fueling the Next Frontier: An Open Letter to Our Community
            </h2>
          </div>
        </div>

        <div style={{ fontSize: '0.98rem', color: '#cbd5e1', lineHeight: 1.85, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0 }}>
            We engineered Lyceum not just as an educational platform, but as a proof of concept for how software should be built in the modern age: <strong>fast, uncompromisingly powerful, and radically accessible to every curious mind on the planet.</strong> No student should ever be denied world-class learning tools simply because they cannot afford predatory monthly fees.
          </p>

          <p style={{ margin: 0 }}>
            <strong>Lyceum is only our first milestone.</strong> Behind the scenes, our engineering lab is actively designing an expansive ecosystem of high-impact platforms, open-source AI workspaces, advanced scientific modeling tools, and collaborative creative suites. Our roadmap includes substantial upgrades to Lyceum—on-device neural voice reasoning, spatial 3D mathematics, distributed live study meshes, and offline edge verification. Every platform we build in this ecosystem will uphold the identical mission: <strong>free, open, and built to empower humanity.</strong>
          </p>

          <p style={{ margin: 0 }}>
            Powering multi-region GPU clusters, high-throughput edge nodes, neural AI synthesis, and real-time streaming 24/7 requires continuous infrastructure capital. When you back us, you aren&apos;t donating—you are becoming a <strong>Founding Patron of an independent technological movement</strong>. You are directly fueling server infrastructure and giving our engineering team the runway to scale, innovate, and keep this entire ecosystem free forever.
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
            💡 <strong style={{ color: '#ffffff' }}>Note to Students:</strong> If you are currently studying and do not have discretionary funds, please do not contribute financially. Your commitment to mastering your subjects and sharing this platform with fellow learners is the greatest backing you could ever provide.
          </div>
        </div>
      </section>

      {/* 3. Direct Contribution Center */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 28,
          alignItems: 'start',
        }}
      >
        {/* Left Column: Amount Configuration */}
        <div
          style={{
            padding: 30,
            borderRadius: 22,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
            boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '0.1em' }}>
              STEP 1: SELECT OR ENTER SUPPORT AMOUNT
            </span>
            <h3 style={{ margin: '6px 0 8px', fontSize: '1.35rem', color: '#f8fafc', fontWeight: 800 }}>
              Choose How Much to Fuel
            </h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.5 }}>
              Choose a quick preset below or enter any custom contribution you prefer. Every single contribution directly powers server compute.
            </p>
          </div>

          {/* Amount Pills */}
          <div>
            <label style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
              Quick Presets:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {[
                { amt: 10, label: '₹10', desc: 'Micro Boost ⚡' },
                { amt: 25, label: '₹25', desc: 'Data Rail 📶' },
                { amt: 50, label: '₹50', desc: 'Server Fuel 🚀' },
                { amt: 100, label: '₹100', desc: 'Core Supporter 🏆' },
                { amt: 250, label: '₹250', desc: 'Visionary Patron 🌟' },
                { amt: 500, label: '₹500', desc: 'Founding Angel 👑' },
              ].map(item => {
                const active = !customAmount && selectedAmount === item.amt;
                return (
                  <button
                    key={item.amt}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(item.amt);
                      setCustomAmount('');
                    }}
                    style={{
                      padding: '12px 8px',
                      borderRadius: 12,
                      background: active ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'rgba(255,255,255,0.04)',
                      border: active ? '1px solid #818cf8' : '1px solid rgba(255,255,255,0.08)',
                      color: active ? '#ffffff' : '#cbd5e1',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      boxShadow: active ? '0 4px 16px rgba(99,102,241,0.45)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span style={{ fontSize: '1.15rem', fontWeight: 800 }}>{item.label}</span>
                    <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prominent Custom Amount Input */}
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label htmlFor="custom-amount-input" style={{ fontSize: '0.84rem', color: '#e2e8f0', fontWeight: 700 }}>
                Enter Any Custom Amount:
              </label>
              <span style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 600 }}>
                Any amount of your choice
              </span>
            </div>
            
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <span style={{ position: 'absolute', left: 14, fontSize: '1.15rem', fontWeight: 800, color: '#818cf8' }}>
                ₹
              </span>
              <input
                id="custom-amount-input"
                type="number"
                min="1"
                placeholder="e.g. 15, 35, 75, 1000..."
                value={customAmount}
                onChange={e => setCustomAmount(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 34px',
                  borderRadius: 10,
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: customAmount ? '1px solid #818cf8' : '1px solid rgba(255,255,255,0.15)',
                  color: '#ffffff',
                  fontSize: '1rem',
                  fontWeight: 700,
                  outline: 'none',
                  boxShadow: customAmount ? '0 0 12px rgba(129, 140, 248, 0.3)' : 'none',
                }}
              />
            </div>

            {/* Quick helper shortcuts */}
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', alignSelf: 'center', marginRight: 4 }}>Suggestions:</span>
              {[30, 75, 150, 300, 1000].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setCustomAmount(String(val))}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#cbd5e1',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  ₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* 1-Tap Mobile UPI Intent Button */}
          <a
            href={upiPayUrl}
            style={{
              padding: '15px 22px',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #673ab7 0%, #4f46e5 100%)',
              color: '#ffffff',
              fontSize: '1.02rem',
              fontWeight: 800,
              textAlign: 'center',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              boxShadow: '0 6px 20px rgba(103, 58, 183, 0.45)',
              transition: 'transform 0.15s ease',
            }}
          >
            <span>📱</span>
            <span>Back via UPI App (₹{activeAmount})</span>
          </a>

          {/* Copy Direct UPI ID */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
            <div>
              <small style={{ display: 'block', fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>Direct VPA / UPI ID</small>
              <strong style={{ fontSize: 14, color: '#f8fafc', letterSpacing: '0.02em' }}>{upiId}</strong>
            </div>
            <button
              type="button"
              onClick={handleCopyUpi}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                background: copied ? '#22c55e' : 'rgba(255,255,255,0.08)',
                border: 'none',
                color: '#fff',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {copied ? '✓ Copied' : 'Copy UPI ID'}
            </button>
          </div>
        </div>

        {/* Right Column: PhonePe Scanner Display */}
        <div
          style={{
            padding: 30,
            borderRadius: 22,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 18,
            boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#a78bfa', letterSpacing: '0.1em' }}>
              STEP 2: SCAN & PAY VIA ANY UPI APP
            </span>
            <h3 style={{ margin: '6px 0 8px', fontSize: '1.35rem', color: '#f8fafc', fontWeight: 800 }}>
              Official Supporter Scanner
            </h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.5 }}>
              Scan from PhonePe, Google Pay, Paytm, BHIM, or any banking app.
            </p>
          </div>

          {/* Authentic PhonePe Scanner Frame */}
          <div
            style={{
              position: 'relative',
              borderRadius: 20,
              padding: '6px',
              background: 'linear-gradient(135deg, #673ab7 0%, #38bdf8 50%, #4f46e5 100%)',
              boxShadow: '0 14px 40px rgba(103, 58, 183, 0.4)',
              maxWidth: 290,
              width: '100%',
              margin: '0 auto',
            }}
          >
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                background: '#0b0f19',
              }}
            >
              <img
                src="/phonepe_scanner.jpg"
                alt="Official PhonePe QR Scanner - Zahira Begum"
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: 460,
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          </div>

          {/* Status Details */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: '1rem', color: '#38bdf8', fontWeight: 800 }}>
              Scan to fuel with ₹{activeAmount}
            </span>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              Verified Supporter Rail: <strong style={{ color: '#e2e8f0' }}>ZAHIRA BEGUM</strong>
            </span>
          </div>

          {/* Wall of Honor Registration Form */}
          <div style={{ width: '100%', marginTop: 6, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'left' }}>
            <span style={{ fontSize: '0.82rem', color: '#e2e8f0', fontWeight: 700, display: 'block', marginBottom: 8 }}>
              Record Your Support on the Wall of Honor:
            </span>
            <input
              type="text"
              placeholder="Your name or @handle (e.g. Rahul S.)"
              value={supporterName}
              onChange={e => setSupporterName(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.88rem',
                marginBottom: 10,
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={handleRecordContribution}
              style={{
                width: '100%',
                padding: '12px 0',
                borderRadius: 10,
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                border: '1px solid rgba(129, 140, 248, 0.4)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(99, 102, 241, 0.35)',
                transition: 'all 0.15s ease',
              }}
            >
              ✦ I Have Contributed / Add to Wall of Honor
            </button>
          </div>
        </div>
      </section>

      {/* 4. Wall of Honor (Founding Patrons) */}
      <section
        style={{
          padding: 32,
          borderRadius: 22,
          background: 'rgba(10,14,26,0.85)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.12em' }}>
              COMMUNITY PATRONS & BACKERS
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.4rem', color: '#f8fafc', fontWeight: 800 }}>
              The Wall of Honor
            </h2>
          </div>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8', background: 'rgba(255,255,255,0.04)', padding: '5px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>
            ✦ Continuous Server Runway
          </span>
        </div>

        <p style={{ margin: '0 0 20px 0', fontSize: '0.92rem', color: '#94a3b8', maxWidth: 820, lineHeight: 1.6 }}>
          Sincere gratitude to the founding community members and visionary patrons whose contributions help fuel our cloud servers, neural models, and future open-source platforms for learners everywhere.
        </p>

        {/* Dynamic Display: Show Patrons or the "Be The First" Card */}
        {patrons.length === 0 ? (
          <div
            style={{
              padding: '36px 24px',
              borderRadius: 16,
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(56, 189, 248, 0.05) 100%)',
              border: '1px dashed rgba(129, 140, 248, 0.35)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
              🌟
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#f8fafc', fontWeight: 800 }}>
              Be the First Founding Patron
            </h3>
            <p style={{ margin: 0, fontSize: '0.92rem', color: '#94a3b8', maxWidth: 520, lineHeight: 1.6 }}>
              Fuel the mission today. Scan the QR code or pay via UPI, enter your name above, and get your name permanently featured here as our first founding backer!
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {patrons.map((patron, idx) => (
              <div
                key={idx}
                style={{
                  padding: '9px 18px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(56, 189, 248, 0.1) 100%)',
                  border: '1px solid rgba(129, 140, 248, 0.35)',
                  color: '#e2e8f0',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                }}
              >
                <span style={{ color: '#38bdf8' }}>✦</span>
                <span style={{ color: '#ffffff' }}>{patron.name}</span>
                <span style={{ color: '#818cf8', fontSize: '0.78rem' }}>(₹{patron.amount})</span>
                <span style={{ color: '#64748b', fontSize: '0.72rem' }}>· {patron.date}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Personal Thank-You Letter Modal (Ahmed & The Lyceum Team) */}
      {showThankYouModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(3, 7, 18, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              maxWidth: 620,
              width: '100%',
              borderRadius: 24,
              background: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 50%, #090d16 100%)',
              border: '1px solid rgba(129, 140, 248, 0.35)',
              boxShadow: '0 24px 70px rgba(0, 0, 0, 0.8), 0 0 40px rgba(99, 102, 241, 0.25)',
              padding: '36px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              animation: 'fadeIn 0.25s ease',
            }}
          >
            {/* Header with Sparkle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
                ✨
              </div>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '0.12em' }}>
                  OFFICIAL LETTER OF GRATITUDE
                </span>
                <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc' }}>
                  A Heartfelt Thank You from Ahmed & The Team
                </h3>
              </div>
            </div>

            {/* Letter Body */}
            <div style={{ padding: '20px', borderRadius: 16, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', fontSize: '0.94rem', color: '#cbd5e1', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontWeight: 700, color: '#f8fafc' }}>
                Dear Founding Patron & Believer,
              </p>
              <p style={{ margin: 0 }}>
                On behalf of our entire engineering team, thank you from the bottom of our hearts for fueling our mission with <strong style={{ color: '#38bdf8' }}>₹{lastAmount}</strong>.
              </p>
              <p style={{ margin: 0 }}>
                Lyceum was born from an uncompromising conviction: that no aspiring mind should ever be locked out of world-class education by expensive coaching fees or commercial paywalls. Because of independent visionaries like you, we can sustain high-throughput cloud GPUs, verified AI tutors, and keep thousands of hours of learning content 100% free for students across the globe.
              </p>
              <p style={{ margin: 0 }}>
                You aren&apos;t just supporting an app—you are standing shoulder-to-shoulder with independent engineers building the future of open technology. Your name has been officially inscribed on our Wall of Honor.
              </p>
              <div style={{ marginTop: 8, paddingTop: 12, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>
                  With deepest respect & gratitude,
                </p>
                <p style={{ margin: '4px 0 0', fontWeight: 800, color: '#ffffff', fontSize: '0.98rem' }}>
                  Ahmed & The Lyceum Engineering Team 🚀
                </p>
              </div>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setShowThankYouModal(false)}
              style={{
                padding: '13px 20px',
                borderRadius: 12,
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                border: 'none',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.92rem',
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(34, 197, 94, 0.4)',
                textAlign: 'center',
              }}
            >
              ✦ Close & View My Name on the Wall of Honor
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
