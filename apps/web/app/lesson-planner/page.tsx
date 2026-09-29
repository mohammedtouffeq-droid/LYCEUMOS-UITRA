'use client';

import React, { useState } from 'react';

interface LessonPlan {
  id: string;
  title: string;
  topic: string;
  subject: string;
  grade: string;
  curriculum: string;
  duration_mins: number;
  pedagogy_model: string;
  learning_objectives: string[];
  standards_alignment: string[];
  materials_needed: string[];
  hook_engage: {
    duration_mins: number;
    activity: string;
    guiding_question: string;
  };
  direct_instruction: {
    duration_mins: number;
    key_concepts: string[];
    teacher_script: string;
    visual_analogy: string;
  };
  guided_practice: {
    duration_mins: number;
    activity: string;
    group_format: string;
  };
  differentiation: {
    support_tier: string;
    core_tier: string;
    advanced_tier: string;
  };
  exit_ticket_assessment: Array<{ question: string; answer: string }>;
  common_misconceptions: string[];
  homework_project: string;
  ai_engine?: string;
  generated_at?: string;
}

export default function LessonPlannerPage() {
  const [topic, setTopic] = useState('Photosynthesis & Cellular Energy Transfer');
  const [subject, setSubject] = useState('Biology & Life Sciences');
  const [grade, setGrade] = useState('Grade 10');
  const [curriculum, setCurriculum] = useState('CBSE');
  const [duration, setDuration] = useState(45);
  const [model, setModel] = useState('5E Model');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const presets = [
    { title: '🌿 Photosynthesis & Calvin Cycle', sub: 'Biology', gr: 'Grade 10', cur: 'CBSE' },
    { title: '📐 Quadratic Equations in Bridge Architecture', sub: 'Mathematics', gr: 'Grade 10', cur: 'ICSE' },
    { title: '⚡ Faraday\'s Law of Induction & Electric Generators', sub: 'Physics', gr: 'Grade 11', cur: 'IB' },
    { title: '🧬 CRISPR-Cas9 & Genetic Modification Ethics', sub: 'Biotechnology', gr: 'Grade 12', cur: 'Cambridge' },
    { title: '⚖️ French Revolution & Modern Human Rights', sub: 'Social Studies', gr: 'Grade 9', cur: 'Universal' },
  ];

  async function handleGenerate(customTopic?: string, customSub?: string, customGr?: string, customCur?: string) {
    const activeTopic = customTopic || topic;
    const activeSub = customSub || subject;
    const activeGr = customGr || grade;
    const activeCur = customCur || curriculum;

    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/lesson-planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic,
          subject: activeSub,
          grade: activeGr,
          curriculum: activeCur,
          duration_mins: Number(duration),
          pedagogy_model: model,
        }),
      });
      const data = await res.json();
      setPlan(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function copyMarkdown() {
    if (!plan) return;
    const md = `# ${plan.title}\n\n**Subject:** ${plan.subject} | **Grade:** ${plan.grade} | **Curriculum:** ${plan.curriculum} | **Duration:** ${plan.duration_mins} mins\n\n## Learning Objectives\n${plan.learning_objectives.map(o => `- ${o}`).join('\n')}\n\n## Hook & Engagement (${plan.hook_engage.duration_mins} mins)\n${plan.hook_engage.activity}\n*Guiding Question:* ${plan.hook_engage.guiding_question}\n\n## Direct Instruction (${plan.direct_instruction.duration_mins} mins)\n${plan.direct_instruction.teacher_script}\n\n*Visual Analogy:* ${plan.direct_instruction.visual_analogy}\n\n## Guided Practice (${plan.guided_practice.duration_mins} mins)\n${plan.guided_practice.activity} (${plan.guided_practice.group_format})\n\n## 3-Tier Differentiation\n- **Support:** ${plan.differentiation.support_tier}\n- **Core:** ${plan.differentiation.core_tier}\n- **Advanced:** ${plan.differentiation.advanced_tier}\n\n## Exit Ticket Assessment\n${plan.exit_ticket_assessment.map((q, i) => `${i + 1}. ${q.question}\n   *Answer:* ${q.answer}`).join('\n')}\n\n## Homework / Extension\n${plan.homework_project}\n`;
    navigator.clipboard.writeText(md);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#34d399', marginBottom: '12px' }}>
          <span>✨</span> AI MASTER PEDAGOGUE • 5E & BLOOM\'S TAXONOMY
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', letterSpacing: '-0.02em', color: '#ffffff' }}>
          AI Lesson Plan Generator
        </h1>
        <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '750px' }}>
          Create exhaustive, standards-aligned classroom lesson plans in seconds. Complete with pedagogical hooks, direct instruction scripts, guided labs, 3-tier differentiated instruction, and exit ticket formative checks.
        </p>

        {/* Quick Presets */}
        <div style={{ marginTop: '20px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Quick Topics:</span>
          {presets.map((p, i) => (
            <button
              key={i}
              onClick={() => {
                setTopic(p.title.replace(/^[^\s]+\s/, ''));
                setSubject(p.sub);
                setGrade(p.gr);
                setCurriculum(p.cur);
                handleGenerate(p.title.replace(/^[^\s]+\s/, ''), p.sub, p.gr, p.cur);
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                color: '#cbd5e1',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {p.title}
            </button>
          ))}
        </div>
      </div>

      {/* Generator Control Panel */}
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
            Topic or Learning Goal
          </label>
          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="e.g. Electromagnetism & Faraday's Law"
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
            Subject
          </label>
          <select
            value={subject}
            onChange={e => setSubject(e.target.value)}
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
            <option>General Science</option>
            <option>Physics</option>
            <option>Chemistry</option>
            <option>Biology & Life Sciences</option>
            <option>Mathematics</option>
            <option>Computer Science & AI</option>
            <option>Social Studies & History</option>
            <option>English Literature</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
            Grade Level
          </label>
          <select
            value={grade}
            onChange={e => setGrade(e.target.value)}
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
            <option>Grade 6</option>
            <option>Grade 7</option>
            <option>Grade 8</option>
            <option>Grade 9</option>
            <option>Grade 10</option>
            <option>Grade 11</option>
            <option>Grade 12</option>
            <option>College / Higher Ed</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
            Board / Standards
          </label>
          <select
            value={curriculum}
            onChange={e => setCurriculum(e.target.value)}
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
            <option>CBSE</option>
            <option>ICSE</option>
            <option>IB Diploma</option>
            <option>Cambridge IGCSE</option>
            <option>US Common Core / NGSS</option>
            <option>Universal Global Standard</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
            Duration (Minutes)
          </label>
          <select
            value={duration}
            onChange={e => setDuration(Number(e.target.value))}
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
            <option value={30}>30 mins (Micro-Lesson)</option>
            <option value={45}>45 mins (Standard Period)</option>
            <option value={60}>60 mins (Hour Block)</option>
            <option value={90}>90 mins (Double Lab Period)</option>
          </select>
        </div>

        <div>
          <button
            onClick={() => handleGenerate()}
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px 20px',
              background: loading ? '#475569' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.2s'
            }}
          >
            {loading ? '⚡ Generating Plan...' : '🚀 Generate Lesson Plan'}
          </button>
        </div>
      </div>

      {/* Plan Preview */}
      {plan && (
        <div style={{
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: '0 16px 48px rgba(0, 0, 0, 0.45)',
          position: 'relative'
        }}>
          {/* Action Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '18px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ padding: '4px 10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', borderRadius: '8px', fontSize: '12px', color: '#34d399', fontWeight: 600 }}>
                {plan.curriculum} Standard
              </span>
              <span style={{ padding: '4px 10px', background: 'rgba(59, 130, 246, 0.15)', border: '1px solid #3b82f6', borderRadius: '8px', fontSize: '12px', color: '#60a5fa', fontWeight: 600 }}>
                {plan.duration_mins} Minutes
              </span>
              <span style={{ padding: '4px 10px', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid #f59e0b', borderRadius: '8px', fontSize: '12px', color: '#fbbf24', fontWeight: 600 }}>
                {plan.pedagogy_model}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={copyMarkdown}
                style={{
                  padding: '8px 16px',
                  background: copySuccess ? '#059669' : 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {copySuccess ? '✓ Copied Markdown!' : '📋 Copy Markdown'}
              </button>
              <button
                onClick={() => window.print()}
                style={{
                  padding: '8px 16px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                🖨️ Print / Save PDF
              </button>
            </div>
          </div>

          <h2 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 12px 0', color: '#ffffff' }}>
            {plan.title}
          </h2>
          <p style={{ fontSize: '14px', color: '#94a3b8', margin: '0 0 24px 0' }}>
            {plan.subject} • {plan.grade} • Generated via {plan.ai_engine || 'Lyceum Pedagogy OS'}
          </p>

          {/* Section 1: Learning Objectives */}
          <div style={{ background: 'rgba(0, 0, 0, 0.25)', borderRadius: '14px', padding: '20px', marginBottom: '20px', borderLeft: '4px solid #10b981' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 10px 0', color: '#34d399' }}>
              🎯 Learning Objectives (Bloom\'s Taxonomy)
            </h3>
            <ul style={{ margin: 0, paddingLeft: '20px', color: '#e2e8f0', fontSize: '14px', lineHeight: 1.6 }}>
              {plan.learning_objectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>

          {/* Section 2: Materials & Standards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '20px' }}>
            <div style={{ background: 'rgba(0, 0, 0, 0.2)', borderRadius: '14px', padding: '18px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 8px 0', color: '#60a5fa' }}>
                📦 Materials & Lab Kit
              </h4>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5 }}>
                {plan.materials_needed.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
            <div style={{ background: 'rgba(0, 0, 0, 0.2)', borderRadius: '14px', padding: '18px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 8px 0', color: '#fbbf24' }}>
                📜 Standards & Competencies
              </h4>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5 }}>
                {plan.standards_alignment.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Section 3: 5E Model Timeline */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 16px 0', color: '#ffffff' }}>
              ⏱️ Step-by-Step Lesson Execution
            </h3>

            {/* Hook */}
            <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '14px', padding: '18px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '14px', color: '#fbbf24' }}>1. The Hook / Engage</span>
                <span style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 600 }}>{plan.hook_engage.duration_mins} Minutes</span>
              </div>
              <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#e2e8f0', lineHeight: 1.5 }}>{plan.hook_engage.activity}</p>
              <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', color: '#fef3c7' }}>
                <strong>Guiding Mystery:</strong> {plan.hook_engage.guiding_question}
              </div>
            </div>

            {/* Direct Instruction */}
            <div style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '14px', padding: '18px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '14px', color: '#60a5fa' }}>2. Direct Instruction / Explain</span>
                <span style={{ fontSize: '12px', color: '#3b82f6', fontWeight: 600 }}>{plan.direct_instruction.duration_mins} Minutes</span>
              </div>
              <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#e2e8f0', lineHeight: 1.5 }}>{plan.direct_instruction.teacher_script}</p>
              <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', color: '#bfdbfe', marginBottom: '10px' }}>
                <strong>Visual Analogy:</strong> {plan.direct_instruction.visual_analogy}
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                <strong>Core Concepts:</strong> {plan.direct_instruction.key_concepts.join(' • ')}
              </div>
            </div>

            {/* Guided Practice */}
            <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '14px', padding: '18px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '14px', color: '#34d399' }}>3. Guided Practice / Explore & Elaborate</span>
                <span style={{ fontSize: '12px', color: '#10b981', fontWeight: 600 }}>{plan.guided_practice.duration_mins} Minutes</span>
              </div>
              <p style={{ margin: '0 0 6px 0', fontSize: '13px', color: '#e2e8f0', lineHeight: 1.5 }}>{plan.guided_practice.activity}</p>
              <span style={{ fontSize: '12px', color: '#a7f3d0' }}><strong>Format:</strong> {plan.guided_practice.group_format}</span>
            </div>
          </div>

          {/* Section 4: 3-Tier Differentiation */}
          <div style={{ background: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.25)', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
            <h4 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 12px 0', color: '#c084fc' }}>
              🪜 3-Tier Differentiated Instruction
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '14px', borderRadius: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#f43f5e', marginBottom: '4px' }}>Tier 1: Scaffolding / Support</div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>{plan.differentiation.support_tier}</div>
              </div>
              <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '14px', borderRadius: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#38bdf8', marginBottom: '4px' }}>Tier 2: Core Mastery</div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>{plan.differentiation.core_tier}</div>
              </div>
              <div style={{ background: 'rgba(0, 0, 0, 0.2)', padding: '14px', borderRadius: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#a855f7', marginBottom: '4px' }}>Tier 3: Advanced Challenge</div>
                <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>{plan.differentiation.advanced_tier}</div>
              </div>
            </div>
          </div>

          {/* Section 5: Exit Ticket Formative Check */}
          <div style={{ background: 'rgba(0, 0, 0, 0.25)', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
            <h4 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 12px 0', color: '#ffffff' }}>
              🎫 Exit Ticket (5-Minute Formative Check)
            </h4>
            {plan.exit_ticket_assessment.map((q, i) => (
              <div key={i} style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '8px', padding: '12px', marginBottom: '8px' }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0', marginBottom: '4px' }}>
                  {i + 1}. {q.question}
                </div>
                <div style={{ fontSize: '12px', color: '#34d399' }}>
                  <strong>Expected Answer:</strong> {q.answer}
                </div>
              </div>
            ))}
          </div>

          {/* Section 6: Homework Project */}
          <div style={{ background: 'rgba(236, 72, 153, 0.08)', border: '1px solid rgba(236, 72, 153, 0.25)', borderRadius: '14px', padding: '18px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 6px 0', color: '#f472b6' }}>
              🏠 Real-World Micro-Lab / Homework
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#fce7f3', lineHeight: 1.5 }}>
              {plan.homework_project}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
