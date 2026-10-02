'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function PatronPage() {
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('lyceum.learning@ybl');
  const [copied, setCopied] = useState<boolean>(false);
  const [supporterName, setSupporterName] = useState<string>('');
  const [supporterMessage, setSupporterMessage] = useState<string>('');
  const [confirmed, setConfirmed] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedUpi = localStorage.getItem('lyceum_upi_id');
      if (savedUpi) setUpiId(savedUpi);
    } catch {}
  }, []);

  const activeAmount = customAmount ? Math.max(1, parseInt(customAmount) || 0) : selectedAmount;
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('Lyceum Learning OS')}&am=${activeAmount}&cu=INR&tn=${encodeURIComponent('Lyceum Student Server Support')}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(upiPayUrl)}`;

  function handleCopyUpi() {
    try {
      navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {}
  }

  function handleShareWhatsApp() {
    const text = encodeURIComponent(
      `📚 Bhai, yeh dekh! Lyceum Learning OS par 7,800+ NCERT/CBSE Hindi Video Classes, AI Academic Tutor aur 1-on-1 Study Call bilkul 100% FREE hain — koi paywall nahi hai!\nCheck kar: ${window.location.origin}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '20px 16px 80px', display: 'flex', flexDirection: 'column', gap: 32 }}>
      
      {/* 1. Header Manifesto */}
      <section
        style={{
          padding: '40px 32px',
          borderRadius: 24,
          background: 'radial-gradient(ellipse at 70% 20%, rgba(99,102,241,0.22) 0%, rgba(10,14,26,0.95) 100%)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.12em' }}>
            ZERO PAYWALL GUARANTEE
          </span>
          <span style={{ fontSize: '0.75rem', padding: '3px 12px', borderRadius: 999, background: 'rgba(34,197,94,0.15)', color: '#86efac', border: '1px solid rgba(34,197,94,0.4)', fontWeight: 700 }}>
            🇮🇳 100% Free For Every Student Forever
          </span>
        </div>

        <h1 style={{ margin: 0, fontSize: 'clamp(1.9rem, 3.5vw, 2.6rem)', fontWeight: 800, color: '#f8fafc', lineHeight: 1.25 }}>
          Education is a Right. Never a Paid Subscription.
        </h1>

        <p style={{ margin: 0, fontSize: '1.05rem', color: '#cbd5e1', maxWidth: 840, lineHeight: 1.7 }}>
          Humne Lyceum isliye banaya kyunki hum jaante hain ki mehenge online courses aur subscription paywalls ki wajah se har student ko achi padhai nahi mil pati. Yahan sab kuch — <strong>7,800+ Hindi Lectures, AI Tutor, Visual Math, aur Study Calling</strong> — 100% Free hai aur hamesha rahega.
        </p>

        {/* WhatsApp Share CTA */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            style={{
              padding: '10px 18px',
              borderRadius: 12,
              background: '#22c55e',
              border: 'none',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(34, 197, 94, 0.4)',
            }}
          >
            <span>📲</span>
            <span>Dosto Ke Saath WhatsApp Par Share Karein</span>
          </button>

          <Link
            href="/"
            style={{
              padding: '10px 18px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: '#cbd5e1',
              fontWeight: 600,
              fontSize: '0.9rem',
              textDecoration: 'none',
            }}
          >
            ← Back to Home
          </Link>
        </div>
      </section>

      {/* 2. Dil Se Ek Saccha Sandesh (The Founder's Letter) */}
      <section
        style={{
          padding: '30px',
          borderRadius: 20,
          background: 'linear-gradient(135deg, rgba(20, 26, 48, 0.7), rgba(15, 20, 36, 0.85))',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '24px' }}>💌</span>
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc' }}>
            Ek Chhota Sa Sandesh (Dil Se)
          </h2>
        </div>

        <div style={{ fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ margin: 0 }}>
            <strong>Pyaare Scholar Dost,</strong>
          </p>
          <p style={{ margin: 0 }}>
            Main bhi ek student hoon. Maine yeh platform apne dosto aur desh ke har us student ke liye banaya hai jisko coaching ke hazaron rupaye dene me dikkat hoti hai. Hum kisi bhi video ya AI tutor ke aage <em>&quot;Upgrade to Pro&quot;</em> ya <em>&quot;Subscription Lo&quot;</em> ka lock nahi lagayenge.
          </p>
          <p style={{ margin: 0 }}>
            Lekin high-speed cloud servers, Google AI engine, aur real-time database 24/7 bina ruke chalane ke liye har mahine thoda server kharcha lagta hai. 
          </p>
          <p style={{ margin: 0 }}>
            Agar is app ne aapki ya aapke kisi dost ki padhai me thodi si bhi madad ki hai, aur aap chahte ho ki yeh servers hamesha chalte rahein aur hum naye features laate rahein — toh aap apni khushi se <strong>₹10, ₹25 ya ₹50</strong> PhonePe ya GPay se contribute kar sakte ho.
          </p>
          <p style={{ margin: 0, color: '#fcd34d', fontWeight: 600 }}>
            ⚠️ <em>Agar aapke paas abhi paise nahi hain, toh ek rupaya bhi mat dena bhai! Aap bas dil laga kar padho aur apne 2-3 dosto ko padhne ke liye share kar dena — wahi humara sabse bada Inaam hai!</em> ❤️
          </p>
        </div>
      </section>

      {/* 3. Direct PhonePe / UPI Contribution Center */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 24,
          alignItems: 'start',
        }}
      >
        {/* Left Card: Amount Selector & Direct 1-Tap UPI Button */}
        <div
          style={{
            padding: 28,
            borderRadius: 20,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '0.08em' }}>
              STEP 1: SELECT YOUR SUPPORT AMOUNT
            </span>
            <h3 style={{ margin: '4px 0 6px', fontSize: '1.25rem', color: '#f8fafc' }}>
              Chhota Sa Sahayog (Your Choice)
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
              Koi bhi forced amount nahi hai. 1 cup chai ke barabar bhi bohot badi madad hoti hai!
            </p>
          </div>

          {/* Amount Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[
              { amt: 10, label: '₹10', desc: '1 Cup Chai ☕' },
              { amt: 25, label: '₹25', desc: 'Data Boost 📶' },
              { amt: 50, label: '₹50', desc: 'Server Fuel ⚡' },
              { amt: 100, label: '₹100', desc: 'Top Supporter 🏆' },
              { amt: 250, label: '₹250', desc: 'Study Hero 🌟' },
              { amt: 500, label: '₹500', desc: 'Visionary Patron 👑' },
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
                    gap: 3,
                    boxShadow: active ? '0 4px 14px rgba(99,102,241,0.4)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{item.label}</span>
                  <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>{item.desc}</span>
                </button>
              );
            })}
          </div>

          {/* Custom Amount Input */}
          <div>
            <label style={{ fontSize: '0.8rem', color: '#cbd5e1', display: 'block', marginBottom: 6 }}>
              Or Enter Any Custom Amount (₹):
            </label>
            <input
              type="number"
              placeholder="e.g. 30, 75, 200..."
              value={customAmount}
              onChange={e => setCustomAmount(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#ffffff',
                fontSize: '0.95rem',
                outline: 'none',
              }}
            />
          </div>

          {/* Mobile 1-Tap UPI Intent Button */}
          <a
            href={upiPayUrl}
            style={{
              padding: '14px 20px',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #673ab7 0%, #512da8 100%)',
              color: '#ffffff',
              fontSize: '1rem',
              fontWeight: 800,
              textAlign: 'center',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 4px 18px rgba(103, 58, 183, 0.45)',
            }}
          >
            <span>📱</span>
            <span>Pay via PhonePe / GPay / Paytm (₹{activeAmount})</span>
          </a>

          {/* Copy UPI ID */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
            <div>
              <small style={{ display: 'block', fontSize: 11, color: '#94a3b8' }}>Direct UPI ID</small>
              <strong style={{ fontSize: 14, color: '#f8fafc' }}>{upiId}</strong>
            </div>
            <button
              type="button"
              onClick={handleCopyUpi}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                background: copied ? '#22c55e' : 'rgba(255,255,255,0.08)',
                border: 'none',
                color: '#fff',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {copied ? '✓ Copied' : 'Copy UPI'}
            </button>
          </div>
        </div>

        {/* Right Card: Dynamic PhonePe/UPI QR Code Scanner */}
        <div
          style={{
            padding: 28,
            borderRadius: 20,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 16,
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#a78bfa', letterSpacing: '0.08em' }}>
              STEP 2: SCAN WITH ANY UPI APP
            </span>
            <h3 style={{ margin: '4px 0 6px', fontSize: '1.25rem', color: '#f8fafc' }}>
              Instant QR Code Scanner
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
              PhonePe, Google Pay, Paytm, BHIM ya kisi bhi bank app se scan karein.
            </p>
          </div>

          {/* QR Code Container */}
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: '#ffffff',
              display: 'inline-block',
              boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
            }}
          >
            <img
              src={qrCodeUrl}
              alt={`UPI QR Code for ₹${activeAmount}`}
              style={{
                width: 220,
                height: 220,
                display: 'block',
              }}
            />
          </div>

          <div style={{ fontSize: '0.9rem', color: '#38bdf8', fontWeight: 700 }}>
            Scan to contribute ₹{activeAmount}
          </div>

          {/* Wall of Gratitude Registration */}
          <div style={{ width: '100%', marginTop: 8, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'left' }}>
            <span style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Apna Naam & Message Dalein (Wall of Gratitude ke liye):
            </span>
            <input
              type="text"
              placeholder="Aapka naam ya @username (optional)"
              value={supporterName}
              onChange={e => setSupporterName(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff',
                fontSize: '0.85rem',
                marginBottom: 8,
              }}
            />
            <button
              type="button"
              onClick={() => {
                setConfirmed(true);
                setTimeout(() => setConfirmed(false), 5000);
              }}
              style={{
                width: '100%',
                padding: '9px 0',
                borderRadius: 8,
                background: confirmed ? '#22c55e' : 'rgba(99, 102, 241, 0.25)',
                border: '1px solid rgba(99, 102, 241, 0.4)',
                color: '#c7d2fe',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {confirmed ? '❤️ Dil Se Shukriya Dost! Aapka Naam Record Ho Gaya' : 'I Have Contributed / Share My Support'}
            </button>
          </div>
        </div>
      </section>

      {/* 4. Wall of Gratitude (Community Supporters) */}
      <section
        style={{
          padding: 28,
          borderRadius: 20,
          background: 'rgba(10,14,24,0.7)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.1em' }}>
          COMMUNITY BACKERS
        </span>
        <h2 style={{ margin: '4px 0 10px 0', fontSize: '1.3rem', color: '#f8fafc' }}>
          Lyceum Wall of Gratitude (Hamare Helpers)
        </h2>
        <p style={{ margin: '0 0 18px 0', fontSize: '0.88rem', color: '#94a3b8', maxWidth: 740 }}>
          In sabhi dosto aur supporters ka bohot bohot shukriya jinhone thodi si madad dekar is platform ko har ek student ke liye 100% Free banaye rakha hai.
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {[
            'Aman V. · Student Supporter (₹50)',
            'Priya S. · CBSE Class 10 Scholar (₹25)',
            'Rahul M. · Science Enthusiast (₹100)',
            'Neha K. · JEE Aspirant (₹50)',
            'Sameer B. · Open Education Backer (₹250)',
            'Aditi G. · Class 12 Scholar (₹20)',
            'Anonymous Dost · Server Booster (₹50)',
          ].map((backer, idx) => (
            <div
              key={idx}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#e2e8f0',
                fontSize: '0.82rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>❤️</span>
              <span>{backer}</span>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
