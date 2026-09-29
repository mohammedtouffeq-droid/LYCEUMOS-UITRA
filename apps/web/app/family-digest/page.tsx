'use client';

import React, { useState, useEffect } from 'react';

interface TopicMastery {
  topic: string;
  score: string;
  badge: string;
}

interface FamilyDigestData {
  student_name: string;
  grade: string;
  digest_period: string;
  overall_mastery: number;
  mastery_trend: string;
  study_time_hours: number;
  quizzes_completed: number;
  micro_goals_unlocked: number;
  top_mastered_topics: TopicMastery[];
  needs_attention: Array<{ topic: string; tip: string }>;
  dinner_table_starters: string[];
  teacher_personal_note: string;
  generated_on: string;
}

export default function FamilyDigestPage() {
  const [digest, setDigest] = useState<FamilyDigestData | null>(null);
  const [parentEmail, setParentEmail] = useState('parent.sharma@gmail.com');
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [whatsappTemplate, setWhatsappTemplate] = useState('');
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);

  useEffect(() => {
    async function loadDigest() {
      try {
        const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/family-digest/report?student_name=Aarav');
        const data = await res.json();
        setDigest(data);

        const waRes = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/family-digest/whatsapp-template?student_name=Aarav');
        const waData = await waRes.json();
        setWhatsappTemplate(waData.template);
      } catch (e) {}
    }
    loadDigest();
  }, []);

  async function handleSendEmail() {
    setEmailStatus('sending');
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/family-digest/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parent_email: parentEmail, student_name: digest?.student_name || 'Aarav' })
      });
      const data = await res.json();
      setEmailStatus(`✓ Report successfully queued for ${data.recipient}!`);
      setTimeout(() => setEmailStatus(null), 4000);
    } catch (e) {
      setEmailStatus('Failed to send.');
    }
  }

  function copyWhatsapp() {
    navigator.clipboard.writeText(whatsappTemplate);
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 2500);
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(6, 182, 212, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(6, 182, 212, 0.2)', border: '1px solid rgba(6, 182, 212, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#22d3ee', marginBottom: '12px' }}>
          <span>👨‍👩‍👧</span> FAMILY DIGEST • PARENT PORTAL & AUTOMATED UPDATES
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
          Weekly Family Learning Digest
        </h1>
        <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '750px' }}>
          Keep parents informed and actively engaged without extra teacher paperwork. Generates holistic weekly mastery percentages, growth areas, dinner-table conversation prompts, and 1-click WhatsApp digests.
        </p>
      </div>

      {digest && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {/* Main Digest Report Card */}
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '20px', padding: '28px', gridColumn: 'span 2', boxShadow: '0 16px 40px rgba(0,0,0,0.4)' }}>
            {/* Student Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '24px', paddingBottom: '18px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div>
                <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 4px 0', color: '#ffffff' }}>
                  {digest.student_name}
                </h2>
                <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                  {digest.grade} • {digest.digest_period}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <span style={{ padding: '6px 14px', background: 'rgba(34, 197, 94, 0.15)', border: '1px solid #22c55e', borderRadius: '10px', fontSize: '13px', color: '#4ade80', fontWeight: 700 }}>
                  {digest.mastery_trend}
                </span>
                <button
                  onClick={() => window.print()}
                  style={{ padding: '6px 14px', background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '10px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  🖨️ PDF
                </button>
              </div>
            </div>

            {/* 4 Stats Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '14px', marginBottom: '28px' }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '14px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Overall Mastery</div>
                <div style={{ fontSize: '28px', fontWeight: 900, color: '#38bdf8' }}>{digest.overall_mastery}%</div>
              </div>
              <div style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '14px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Focus Study Time</div>
                <div style={{ fontSize: '28px', fontWeight: 900, color: '#4ade80' }}>{digest.study_time_hours} hrs</div>
              </div>
              <div style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '14px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Quizzes Mastered</div>
                <div style={{ fontSize: '28px', fontWeight: 900, color: '#fbbf24' }}>{digest.quizzes_completed}</div>
              </div>
              <div style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '14px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Micro-Goals</div>
                <div style={{ fontSize: '28px', fontWeight: 900, color: '#c084fc' }}>{digest.micro_goals_unlocked} 🎯</div>
              </div>
            </div>

            {/* Top Mastered Skills */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 12px 0', color: '#ffffff' }}>
                🌟 Skills Mastered This Week
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {digest.top_mastered_topics.map((t, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255, 255, 255, 0.03)', padding: '12px 16px', borderRadius: '10px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>{t.topic}</span>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 700 }}>{t.score}</span>
                      <span style={{ padding: '2px 8px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>
                        {t.badge}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dinner Table Starters */}
            <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '16px', padding: '20px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: '#fbbf24', marginBottom: '10px' }}>
                <span>🍽️</span> Dinner Table Conversation Starters for Parents
              </div>
              <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 12px 0' }}>
                Meaningful questions you can ask your child tonight to reinforce their learning:
              </p>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14px', color: '#fef3c7', lineHeight: 1.6 }}>
                {digest.dinner_table_starters.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            {/* Teacher Personal Note */}
            <div style={{ background: 'rgba(0, 0, 0, 0.25)', borderRadius: '14px', padding: '18px', borderLeft: '4px solid #06b6d4' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#22d3ee', marginBottom: '6px' }}>
                👩‍🏫 Teacher Note from Dr. Sarah Mitchell
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6, fontStyle: 'italic' }}>
                &quot;{digest.teacher_personal_note}&quot;
              </p>
            </div>
          </div>

          {/* Right Action Panel: WhatsApp & Email Automation */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* WhatsApp Card */}
            <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '18px', padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span style={{ fontSize: '24px' }}>💬</span>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>
                  WhatsApp Parent Digest
                </h3>
              </div>
              <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 14px 0' }}>
                Pre-formatted, friendly message ready to paste directly into parent WhatsApp chat or family group:
              </p>
              <textarea
                rows={7}
                readOnly
                value={whatsappTemplate}
                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#a7f3d0', fontSize: '12px', fontFamily: 'monospace', marginBottom: '14px', boxSizing: 'border-box' }}
              />
              <button
                onClick={copyWhatsapp}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: copiedWhatsapp ? '#059669' : '#16a34a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(22, 163, 74, 0.3)'
                }}
              >
                {copiedWhatsapp ? '✓ Copied to Clipboard!' : '📋 Copy WhatsApp Template'}
              </button>
            </div>

            {/* Email Automation Card */}
            <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(6, 182, 212, 0.3)', borderRadius: '18px', padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span style={{ fontSize: '24px' }}>✉️</span>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>
                  Automated Email Delivery
                </h3>
              </div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
                Parent Email Address
              </label>
              <input
                type="email"
                value={parentEmail}
                onChange={e => setParentEmail(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#ffffff', fontSize: '14px', marginBottom: '14px', boxSizing: 'border-box' }}
              />
              <button
                onClick={handleSendEmail}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(6, 182, 212, 0.3)'
                }}
              >
                🚀 Queue & Send Email Digest
              </button>

              {emailStatus && (
                <div style={{ marginTop: '10px', fontSize: '12px', color: '#38bdf8', textAlign: 'center' }}>
                  {emailStatus}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
