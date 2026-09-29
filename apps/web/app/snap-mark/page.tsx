'use client';

import React, { useState } from 'react';

interface RubricCriterion {
  criterion: string;
  marks_obtained: number;
  max_criterion_marks: number;
  remarks: string;
}

interface EvaluationResult {
  evaluation_id: string;
  score_awarded: number;
  max_marks: number;
  percentage: number;
  letter_grade: string;
  rubric_breakdown: RubricCriterion[];
  strengths: string[];
  improvement_tips: string[];
  step_by_step_annotations: Array<{ step: string; status: string; comment: string }>;
  ai_grader: string;
  evaluated_at: string;
}

export default function SnapMarkPage() {
  const [questionPrompt, setQuestionPrompt] = useState('Solve for x: 3(x - 4) + 2x = 23. Show all intermediate steps and verify your solution.');
  const [studentText, setStudentText] = useState('Step 1: Expand brackets -> 3x - 12 + 2x = 23\nStep 2: Combine like terms -> 5x - 12 = 23\nStep 3: Transpose -12 -> 5x = 23 + 12 = 35\nStep 4: Divide by 5 -> x = 35 / 5 = 7\nVerification: 3(7 - 4) + 2(7) = 3(3) + 14 = 9 + 14 = 23. LHS = RHS. Hence verified.');
  const [subject, setSubject] = useState('Mathematics');
  const [maxMarks, setMaxMarks] = useState(10);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  const samplePresets = [
    {
      title: '📐 Algebra: Linear Equation',
      sub: 'Mathematics',
      marks: 10,
      q: 'Solve for x: 3(x - 4) + 2x = 23. Show all intermediate steps and verify your solution.',
      ans: 'Step 1: Expand brackets -> 3x - 12 + 2x = 23\nStep 2: Combine like terms -> 5x - 12 = 23\nStep 3: Transpose -12 -> 5x = 23 + 12 = 35\nStep 4: Divide by 5 -> x = 35 / 5 = 7\nVerification: 3(7 - 4) + 2(7) = 3(3) + 14 = 9 + 14 = 23. Correct.'
    },
    {
      title: '⚡ Physics: Circuit Resistance',
      sub: 'Physics',
      marks: 5,
      q: 'Calculate the equivalent resistance of three 6-ohm resistors connected in parallel. State the formula and show units.',
      ans: 'Formula: 1/R_eq = 1/R1 + 1/R2 + 1/R3\nCalculation: 1/R_eq = 1/6 + 1/6 + 1/6 = 3/6 = 1/2\nTherefore R_eq = 2 Ohms.\nConclusion: The parallel equivalent resistance is 2 Ohms.'
    },
    {
      title: '🌿 Biology: Photosynthesis Equation',
      sub: 'Biology',
      marks: 5,
      q: 'Write the balanced chemical equation for oxygenic photosynthesis and name the organelle where it occurs.',
      ans: 'Equation: 6CO2 + 6H2O + Sunlight -> C6H12O6 + 6O2.\nOrganelle: Chloroplasts (specifically in thylakoid membranes for light reactions and stroma for dark reactions).'
    }
  ];

  async function handleEvaluate() {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/snap-mark/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          grade: 'Grade 10',
          question_prompt: questionPrompt,
          student_work_text: studentText,
          max_marks: Number(maxMarks)
        })
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(236, 72, 153, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(236, 72, 153, 0.2)', border: '1px solid rgba(236, 72, 153, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#f472b6', marginBottom: '12px' }}>
          <span>📸</span> SNAP & MARK • AI ANSWER SHEET & RUBRIC GRADER
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
          Snap & Mark AI Grader
        </h1>
        <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '750px' }}>
          Evaluate student answer sheets in seconds with publication-grade rubric precision. Extracts working steps, checks mathematical correctness, and generates multi-criterion scores with constructive teacher feedback.
        </p>

        {/* Presets */}
        <div style={{ marginTop: '20px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Try Sample Questions:</span>
          {samplePresets.map((sp, idx) => (
            <button
              key={idx}
              onClick={() => {
                setSubject(sp.sub);
                setMaxMarks(sp.marks);
                setQuestionPrompt(sp.q);
                setStudentText(sp.ans);
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                color: '#cbd5e1',
                cursor: 'pointer'
              }}
            >
              {sp.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Form Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px', marginBottom: '28px' }}>
        {/* Left: Input Controls */}
        <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
              Subject & Max Marks
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                style={{ flex: 1, padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: '#0f172a', color: '#fff', fontSize: '14px' }}
              >
                <option>Mathematics</option>
                <option>Physics</option>
                <option>Chemistry</option>
                <option>Biology</option>
                <option>Computer Science</option>
              </select>
              <input
                type="number"
                value={maxMarks}
                onChange={e => setMaxMarks(Number(e.target.value))}
                style={{ width: '80px', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: '#0f172a', color: '#fff', fontSize: '14px', textAlign: 'center' }}
                title="Max Marks"
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
              Question Prompt / Examination Problem
            </label>
            <textarea
              rows={3}
              value={questionPrompt}
              onChange={e => setQuestionPrompt(e.target.value)}
              style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
              Student Solution / OCR Working
            </label>
            <textarea
              rows={6}
              value={studentText}
              onChange={e => setStudentText(e.target.value)}
              placeholder="Paste student handwritten transcription or OCR text here..."
              style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: '13px', fontFamily: 'monospace', boxSizing: 'border-box' }}
            />
          </div>

          <button
            onClick={handleEvaluate}
            disabled={loading}
            style={{
              padding: '14px',
              background: loading ? '#475569' : 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              fontSize: '15px',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 15px rgba(236, 72, 153, 0.4)',
              transition: 'all 0.2s'
            }}
          >
            {loading ? '🔍 Analyzing Rubrics & Steps...' : '🚀 Evaluate & Generate Rubric Marks'}
          </button>
        </div>

        {/* Right: Evaluation Card */}
        <div>
          {result ? (
            <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '18px', padding: '28px', boxShadow: '0 16px 40px rgba(0,0,0,0.4)' }}>
              {/* Score Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '18px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
                    Final Score Awarded
                  </div>
                  <div style={{ fontSize: '38px', fontWeight: 900, color: '#34d399' }}>
                    {result.score_awarded} <span style={{ fontSize: '20px', color: '#64748b' }}>/ {result.max_marks}</span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ padding: '8px 18px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10b981', borderRadius: '12px', fontSize: '20px', fontWeight: 900, color: '#34d399' }}>
                    {result.letter_grade} ({result.percentage}%)
                  </span>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                    {result.ai_grader}
                  </div>
                </div>
              </div>

              {/* Rubric Breakdown */}
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 14px 0', color: '#ffffff' }}>
                📊 Rubric Breakdown
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                {result.rubric_breakdown.map((rb, idx) => (
                  <div key={idx} style={{ background: 'rgba(255, 255, 255, 0.04)', borderRadius: '12px', padding: '14px', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>{rb.criterion}</span>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: '#38bdf8' }}>{rb.marks_obtained} / {rb.max_criterion_marks}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>{rb.remarks}</div>
                  </div>
                ))}
              </div>

              {/* Strengths & Improvements */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '20px' }}>
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '12px', padding: '14px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#34d399', marginBottom: '6px' }}>✓ Key Strengths</div>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>
                    {result.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>

                <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '12px', padding: '14px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#fbbf24', marginBottom: '6px' }}>💡 How to Reach 100%</div>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>
                    {result.improvement_tips.map((t, i) => <li key={i}>{t}</li>)}
                  </ul>
                </div>
              </div>

              {/* Print Button */}
              <button
                onClick={() => window.print()}
                style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                🖨️ Print Graded Assessment Report
              </button>
            </div>
          ) : (
            <div style={{ height: '100%', minHeight: '360px', background: 'rgba(15, 23, 42, 0.4)', border: '2px dashed rgba(255, 255, 255, 0.1)', borderRadius: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '32px', textAlign: 'center' }}>
              <span style={{ fontSize: '42px', marginBottom: '12px' }}>📝</span>
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#94a3b8', margin: '0 0 6px 0' }}>No Submission Graded Yet</h3>
              <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '320px', margin: 0 }}>
                Click &quot;Evaluate & Generate Rubric Marks&quot; to review the student solution against standard examination criteria.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
