'use client';

import React, { useEffect, useState } from 'react';
import { RichAcademicMarkdown } from '../../lib/richMarkdown';
import { addFlashcardToDeck, logStudyActivity, recordPracticeResult } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

interface RubricStep {
  stepNumber: number;
  label: string;
  status: 'FULL' | 'PARTIAL' | 'ERROR';
  awarded: number;
  max: number;
  diagnosis: string;
}

interface ScanReport {
  id: string;
  timestamp: string;
  subject: string;
  boardStandard: string;
  question: string;
  awardedMarks: number;
  maxMarks: number;
  percentage: number;
  verdict: string;
  steps: RubricStep[];
  mistakes: string[];
  modelSolution: string;
  provider?: string;
}

interface SampleSubmission {
  id: string;
  label: string;
  subject: string;
  boardStandard: string;
  maxMarks: number;
  question: string;
  studentWork: string;
}

const SCANNER_HISTORY_KEY = 'lyceum_exam_scanner_history_v31';

const BOARD_STANDARDS = [
  'CBSE Step-Marking (India)',
  'UK A-Level Mark Scheme',
  'US AP FRQ Rubric',
  'IB Diploma HL 7-Band',
  'University Exam Rubric',
];

const SUBJECTS = ['Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science', 'Economics'];

const SAMPLE_SUBMISSIONS: SampleSubmission[] = [
  {
    id: 'sample-physics',
    label: 'Physics: Inclined Plane (5M)',
    subject: 'Physics',
    boardStandard: 'CBSE Step-Marking (India)',
    maxMarks: 5,
    question:
      'A 4 kg block rests on a rough incline making 30 degrees with the horizontal (mu_k = 0.2, g = 9.8 m/s^2). Draw the force decomposition and calculate the net downward acceleration of the block.',
    studentWork: `Step 1: Mass m = 4 kg, angle theta = 30 deg, g = 9.8 m/s^2, mu = 0.2.
Step 2: Component of gravity along incline = m g sin(30) = 4 * 9.8 * 0.5 = 19.6 N.
Step 3: Normal reaction N = m g = 4 * 9.8 = 39.2 N.
Step 4: Kinetic friction f_k = mu * N = 0.2 * 39.2 = 7.84 N opposing motion.
Step 5: Net force F = 19.6 - 7.84 = 11.76 N, so a = 11.76 / 4 = 2.94 m/s^2.`,
  },
  {
    id: 'sample-calculus',
    label: 'Calculus: Box Optimization (6M)',
    subject: 'Mathematics',
    boardStandard: 'US AP FRQ Rubric',
    maxMarks: 6,
    question:
      'An open-top rectangular box with a square base of side x and height h must have a fixed surface area of 108 cm^2. Find the dimensions that maximize the volume V and rigorously justify that your critical point yields an absolute maximum.',
    studentWork: `Step 1: Surface area S = x^2 + 4xh = 108 => h = (108 - x^2) / (4x).
Step 2: Volume V(x) = x^2 * h = 27x - (1/4)x^3.
Step 3: Differentiate: V'(x) = 27 - (3/4)x^2.
Step 4: Set V'(x) = 0 => x^2 = 36 => x = 6 cm (since x > 0).
Step 5: Height h = (108 - 36) / 24 = 3 cm. Max volume = 6 * 6 * 3 = 108 cm^3.`,
  },
  {
    id: 'sample-chem',
    label: 'Chemistry: SN2 Mechanism (5M)',
    subject: 'Chemistry',
    boardStandard: 'IB Diploma HL 7-Band',
    maxMarks: 5,
    question:
      'Outline the mechanism, rate law, and stereochemical outcome for the nucleophilic substitution of (R)-2-bromobutane with aqueous hydroxide ions (OH-) in a polar aprotic solvent.',
    studentWork: `Step 1: Reaction proceeds via bimolecular SN2 pathway in polar aprotic solvent (DMSO/acetone).
Step 2: Rate law is second order: Rate = k [2-bromobutane][OH-].
Step 3: The C-Br bond breaks first to form a planar carbocation intermediate, then OH- attacks from the back.
Step 4: Product is 2-butanol with retention of configuration.`,
  },
];

export default function ExamScannerPage() {
  const [boardStandard, setBoardStandard] = useState(BOARD_STANDARDS[0]);
  const [subject, setSubject] = useState('Physics');
  const [maxMarks, setMaxMarks] = useState(5);
  const [question, setQuestion] = useState(SAMPLE_SUBMISSIONS[0].question);
  const [studentWork, setStudentWork] = useState(SAMPLE_SUBMISSIONS[0].studentWork);
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageName, setImageName] = useState<string>('');

  const [report, setReport] = useState<ScanReport | null>(null);
  const [history, setHistory] = useState<ScanReport[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SCANNER_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHistory(parsed.slice(0, 15));
      }
    } catch {}
  }, []);

  function persistHistory(next: ScanReport[]) {
    setHistory(next);
    try {
      localStorage.setItem(SCANNER_HISTORY_KEY, JSON.stringify(next.slice(0, 15)));
    } catch {}
  }

  function applySample(sample: SampleSubmission) {
    setSubject(sample.subject);
    setBoardStandard(sample.boardStandard);
    setMaxMarks(sample.maxMarks);
    setQuestion(sample.question);
    setStudentWork(sample.studentWork);
    setImageDataUrl('');
    setImageName('');
    setSavedNotice('');
    setErrorMsg('');
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select an image file (PNG, JPG, or WEBP) of your handwritten work.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result || ''));
      setImageName(file.name);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function runRubricGrade() {
    if (!studentWork.trim() && !imageDataUrl) {
      setErrorMsg('Upload a photo of your handwritten script or enter your solution steps first.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}

      const resp = await fetch('/api/scanner/grade', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          subject,
          boardStandard,
          maxMarks,
          question,
          studentWork,
          imageDataUrl: imageDataUrl || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(String(data?.detail || 'Grading engine returned an error.'));
        return;
      }
      const nextReport: ScanReport = {
        id: `scan_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        subject,
        boardStandard,
        question,
        awardedMarks: Number(data.awardedMarks ?? 0),
        maxMarks: Number(data.maxMarks ?? maxMarks),
        percentage: Number(data.percentage ?? 0),
        verdict: String(data.verdict || 'GRADED'),
        steps: Array.isArray(data.steps) ? data.steps : [],
        mistakes: Array.isArray(data.mistakes) ? data.mistakes : [],
        modelSolution: String(data.modelSolution || ''),
        provider: String(data.provider || 'Lyceum Rubric Engine'),
      };
      setReport(nextReport);
      persistHistory([nextReport, ...history]);
      logStudyActivity(
        'Exam Scanner',
        `${subject} scan: ${nextReport.awardedMarks}/${nextReport.maxMarks} (${nextReport.percentage}%)`,
        3
      );
      recordPracticeResult(subject, nextReport.percentage >= 75, nextReport.mistakes[0]?.slice(0, 42));
    } catch {
      setErrorMsg('Unable to reach the Exam Scanner grading endpoint.');
    } finally {
      setBusy(false);
    }
  }

  function exportMistakesToFlashcards() {
    if (!report) return;
    let added = 0;
    const deck = `${report.subject} — Exam Error Repair`;
    if (report.mistakes.length > 0) {
      report.mistakes.forEach((mistake, idx) => {
        const ok = addFlashcardToDeck(
          deck,
          `[${report.boardStandard}] Fix Mistake #${idx + 1}: ${report.question.slice(0, 120)}`,
          `Error Caught: ${mistake}\n\nCheck Full-Marks Method: ${report.modelSolution.slice(0, 260)}`
        );
        if (ok) added += 1;
      });
    } else {
      const ok = addFlashcardToDeck(
        deck,
        `[${report.boardStandard}] Key Solution Pattern: ${report.question.slice(0, 120)}`,
        report.modelSolution.slice(0, 320)
      );
      if (ok) added = 1;
    }
    setSavedNotice(`Exported ${added} repair card${added === 1 ? '' : 's'} into SM-2 Flashcards (${deck}).`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              HANDWRITTEN EXAM &amp; PAPER SCANNER — BOARD RUBRIC STEP-MARKING
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Snap or Paste Your Handwritten Work. Get Official Step-by-Step Marks in Seconds.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Built for the global return of blue-book and written board exams. Upload a photo of your answer sheet (with optional BYOK Gemini Vision) or type your working steps to receive strict step-marking diagnosis, error traps, and a full-marks model rewrite.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SAMPLE_SUBMISSIONS.map(s => (
              <button
                key={s.id}
                type="button"
                className="btn btn-ghost"
                style={{ padding: '8px 12px', fontSize: 11.5 }}
                onClick={() => applySample(s)}
              >
                Load: {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Workspace Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(340px, 1.15fr)', gap: 16, alignItems: 'start' }}>
        {/* Left: Submission & Photo Upload */}
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              1. EXAM PAPER &amp; HANDWRITTEN SCRIPT
            </div>
            <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
              STEP-MARKING READY
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr 0.65fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>Marking Standard</span>
              <select className="input" value={boardStandard} onChange={e => setBoardStandard(e.target.value)}>
                {BOARD_STANDARDS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>Subject</span>
              <select className="input" value={subject} onChange={e => setSubject(e.target.value)}>
                {SUBJECTS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>Max Marks</span>
              <input
                type="number"
                min={2}
                max={25}
                className="input"
                value={maxMarks}
                onChange={e => setMaxMarks(Math.max(2, Math.min(25, Number(e.target.value) || 5)))}
              />
            </label>
          </div>

          {/* Photo Upload Box */}
          <div
            style={{
              padding: 12,
              borderRadius: 10,
              border: '1px dashed var(--ly-color-border-strong)',
              background: 'var(--ly-color-surface-elevated)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>Attach Handwritten Page Photo (Optional)</div>
                <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
                  PNG / JPG / WEBP — graded directly with Gemini Vision when BYOK key is set, or paired with your steps below.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <label className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 12, cursor: 'pointer' }}>
                  {imageDataUrl ? 'Replace Photo' : 'Upload Photo'}
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} />
                </label>
                {imageDataUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '7px 10px', fontSize: 12 }}
                    onClick={() => {
                      setImageDataUrl('');
                      setImageName('');
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            {imageDataUrl && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 6, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageDataUrl}
                  alt="Uploaded handwritten script preview"
                  style={{ width: 92, height: 68, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--ly-color-border-subtle)' }}
                />
                <div style={{ fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{imageName || 'Handwritten Script Image'}</div>
                  <div style={{ color: 'var(--ly-color-text-muted)', fontSize: 11.5 }}>Ready for multimodal rubric inspection.</div>
                </div>
              </div>
            )}
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>Exam Question Prompt</span>
            <textarea
              className="input"
              rows={3}
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Paste or type the exact exam question..."
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>Student Working Steps (Handwritten Transcript)</span>
            <textarea
              className="input"
              rows={7}
              value={studentWork}
              onChange={e => setStudentWork(e.target.value)}
              placeholder="Write each step on a new line (e.g. Step 1: ... Step 2: ...)"
              style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 12.5, lineHeight: 1.55 }}
            />
          </label>

          {errorMsg && (
            <div style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid var(--ly-color-text-primary)', fontSize: 12.5 }}>
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={runRubricGrade}
            style={{ padding: '11px 16px', fontSize: 13, fontWeight: 600 }}
          >
            {busy ? 'Evaluating Step-by-Step Rubric...' : 'Grade Submission Against Board Rubric'}
          </button>

          {/* Past Scan History */}
          {history.length > 0 && (
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                RECENT GRADED SCRIPTS ({history.length})
              </div>
              {history.slice(0, 4).map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReport(item)}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--ly-color-border-subtle)',
                    background: report?.id === item.id ? 'var(--ly-color-surface-active)' : 'transparent',
                    color: 'var(--ly-color-text-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.subject} — {item.question.slice(0, 46)}
                  </span>
                  <span style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700, flexShrink: 0 }}>
                    {item.awardedMarks}/{item.maxMarks} ({item.percentage}%)
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Examiner Rubric Report */}
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              2. EXAMINER STEP-MARKING REPORT
            </div>
            {report && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '4px 10px', fontSize: 11 }}
                  onClick={() => {
                    const md = [
                      `# Lyceum Exam Rubric Report (${report.boardStandard})`,
                      `Score: ${report.awardedMarks}/${report.maxMarks} (${report.percentage}%) · ${report.verdict}`,
                      '',
                      '## Step-by-Step Allocation',
                      ...report.steps.map(s => `- Step ${s.stepNumber} [${s.status}] ${s.awarded}/${s.max} M — ${s.label}: ${s.diagnosis}`),
                      '',
                      report.modelSolution,
                    ].join('\n');
                    downloadTextFile(`lyceum-scan-${report.subject.toLowerCase()}.md`, md, 'text/markdown;charset=utf-8');
                  }}
                >
                  Export Report (.md)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '4px 10px', fontSize: 11 }}
                  onClick={() => typeof window !== 'undefined' && window.print()}
                >
                  Print
                </button>
                <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  {report.provider}
                </span>
              </div>
            )}
          </div>

          {!report ? (
            <div
              style={{
                padding: '44px 20px',
                borderRadius: 12,
                border: '1px dashed var(--ly-color-border-subtle)',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div className="ly-serif" style={{ fontSize: 22 }}>Ready to Inspect Your Answer Sheet</div>
              <p style={{ margin: 0, maxWidth: 440, fontSize: 13, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
                Click <strong>Grade Submission Against Board Rubric</strong> on the left to evaluate the pre-loaded Physics, Calculus, or Chemistry script — or upload your own handwritten exam photo.
              </p>
            </div>
          ) : (
            <>
              {/* Score KPI Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-elevated)' }}>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>MARKS AWARDED</div>
                  <div className="ly-serif" style={{ fontSize: 28, fontWeight: 500, marginTop: 4 }}>
                    {report.awardedMarks} / {report.maxMarks}
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-elevated)' }}>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>SCORE PERCENT</div>
                  <div className="ly-serif" style={{ fontSize: 28, fontWeight: 500, marginTop: 4 }}>
                    {report.percentage}%
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-elevated)' }}>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>BAND VERDICT</div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 10, letterSpacing: '0.04em' }}>
                    {report.verdict}
                  </div>
                </div>
              </div>

              {/* Step-by-Step Rubric Table */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.11em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  STEP-BY-STEP MARK ALLOCATION
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {report.steps.map(st => (
                    <div
                      key={st.stepNumber}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border:
                          st.status === 'ERROR'
                            ? '1.5px solid var(--ly-color-text-primary)'
                            : '1px solid var(--ly-color-border-subtle)',
                        background: st.status === 'ERROR' ? 'var(--ly-color-surface-active)' : 'transparent',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                            STEP {st.stepNumber}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{st.label}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              letterSpacing: '0.08em',
                              padding: '2px 7px',
                              borderRadius: 999,
                              border: '1px solid var(--ly-color-border-strong)',
                            }}
                          >
                            {st.status}
                          </span>
                          <span style={{ fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                            {st.awarded} / {st.max} M
                          </span>
                        </div>
                      </div>
                      <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
                        {st.diagnosis}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detected Mistakes + 1-Click SM-2 Export */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.11em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                    DETECTED ERRORS &amp; EXAMINER TRAPS ({report.mistakes.length})
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '7px 12px', fontSize: 11.5 }}
                    onClick={exportMistakesToFlashcards}
                  >
                    Save Mistakes to SM-2 Flashcards
                  </button>
                </div>
                {savedNotice && (
                  <div style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-strong)', fontSize: 12 }}>
                    {savedNotice}
                  </div>
                )}
                {report.mistakes.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                    No critical conceptual errors detected. Full logical rigor verified across every step.
                  </p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, lineHeight: 1.55 }}>
                    {report.mistakes.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Full-Marks Model Rewrite */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.11em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  100% FULL-MARKS MODEL SOLUTION
                </div>
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-elevated)' }}>
                  <RichAcademicMarkdown content={report.modelSolution} />
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
