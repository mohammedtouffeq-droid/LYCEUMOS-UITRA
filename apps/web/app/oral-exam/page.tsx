'use client';

import React, { useEffect, useRef, useState } from 'react';
import { addFlashcardToDeck, logStudyActivity, recordPracticeResult } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

interface DefenseTurn {
  role: 'professor' | 'student';
  text: string;
  critique?: string;
  scores?: {
    clarity: number;
    depth: number;
    evidence: number;
    coherence: number;
    overall: number;
  };
  weakPoint?: string;
}

const EXAM_MODES = [
  'University Viva Defense',
  'Feynman Concept Interrogation',
  'IB / A-Level Oral Exam',
  'IELTS / Academic Speaking',
  'Engineering & Medical Board Defense',
];

const TOPIC_PRESETS = [
  {
    subject: 'Physics',
    topic: 'Newtonian Mechanics, Energy Conservation & Non-Conservative Friction',
    opening:
      'State clearly when mechanical energy (K + U) is conserved in a system, and defend what happens to that equation the instant kinetic friction acts on a sliding block.',
    sampleDefense:
      'Total mechanical energy K + U is conserved only when net work done by non-conservative forces is zero. When kinetic friction acts along distance d, mechanical energy decreases by the magnitude of friction work f_k * d, because that energy dissipates irreversibly into thermal energy while total universe energy remains conserved.',
  },
  {
    subject: 'Computer Science',
    topic: 'Transformer Self-Attention & Complexity Trade-Offs vs RNNs',
    opening:
      'Why did Transformer Self-Attention replace Recurrent Neural Networks for long sequences, and what fundamental computational bottleneck did self-attention introduce instead?',
    sampleDefense:
      'RNNs process tokens sequentially so gradients vanish across long dependencies and training cannot parallelize across time steps. Self-attention computes dot-product Query-Key similarity between all token pairs in parallel in O(1) sequential depth, but introduces quadratic O(n^2) memory and compute scaling with sequence length n.',
  },
  {
    subject: 'Biology',
    topic: 'CRISPR-Cas9 Genome Editing & Cellular DNA Repair Pathways',
    opening:
      'Walk me through how guide RNA directs Cas9 to a specific genomic locus, and explain the crucial mechanistic difference between NHEJ and HDR repair outcomes.',
    sampleDefense:
      'A 20-nucleotide spacer in the sgRNA base-pairs with complementary target DNA immediately adjacent to a PAM sequence such as 5-NGG-3, allowing Cas9 HNH and RuvC domains to cut a double-strand break. Cells then repair it either via error-prone NHEJ causing indels and gene knockout, or precise HDR using a donor DNA template.',
  },
  {
    subject: 'Economics',
    topic: 'Central Bank Interest Rates, Inflation Expectations & Liquidity Traps',
    opening:
      'Explain how raising policy interest rates cools demand-pull inflation, and defend why conventional rate cuts lose effectiveness during a zero-lower-bound liquidity trap.',
    sampleDefense:
      'Higher policy rates raise real borrowing costs for mortgages and business investment, reducing Aggregate Demand C + I + G + NX and anchoring inflation expectations. In a liquidity trap near 0% nominal rates, households prefer hoarding cash over low-yield bonds, so cutting rates further fails to stimulate investment and fiscal policy or QE is required.',
  },
];

export default function OralExamPage() {
  const [examMode, setExamMode] = useState(EXAM_MODES[0]);
  const [subject, setSubject] = useState(TOPIC_PRESETS[0].subject);
  const [topic, setTopic] = useState(TOPIC_PRESETS[0].topic);
  const [turns, setTurns] = useState<DefenseTurn[]>([
    { role: 'professor', text: TOPIC_PRESETS[0].opening },
  ]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const [providerTag, setProviderTag] = useState('Lyceum Socratic Examiner');
  const [exportNotice, setExportNotice] = useState('');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {}
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakText(text: string) {
    if (!voiceAutoSpeak || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function toggleMicrophone() {
    if (typeof window === 'undefined') return;
    if (listening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {}
      setListening(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('Browser speech recognition is unavailable in this environment — type your spoken defense directly below.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + ' ';
        }
        setDraft(transcript.trim());
      };
      rec.onerror = () => {
        setListening(false);
        setMicNote('Microphone access blocked or paused — you can type your response anytime.');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
      setMicNote('Listening live... speak your explanation clearly, then click Stop Mic or Submit.');
    } catch {
      setListening(false);
      setMicNote('Could not initialize microphone — type your defense directly below.');
    }
  }

  function applyPreset(p: (typeof TOPIC_PRESETS)[number]) {
    setSubject(p.subject);
    setTopic(p.topic);
    setTurns([{ role: 'professor', text: p.opening }]);
    setDraft('');
    setExportNotice('');
    setMicNote('');
  }

  function loadSampleDefense() {
    const match = TOPIC_PRESETS.find(p => p.topic === topic) || TOPIC_PRESETS[0];
    setDraft(match.sampleDefense);
  }

  async function submitDefense(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const answer = draft.trim();
    if (!answer || busy) return;
    if (listening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {}
      setListening(false);
    }

    const roundNumber = turns.filter(t => t.role === 'student').length + 1;
    const lastQuestion = [...turns].reverse().find(t => t.role === 'professor')?.text || topic;

    const updatedTurns: DefenseTurn[] = [...turns, { role: 'student', text: answer }];
    setTurns(updatedTurns);
    setDraft('');
    setBusy(true);
    setExportNotice('');

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}

      const resp = await fetch('/api/cognitive/oral-examiner', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          examMode,
          subject,
          topic,
          questionAsked: lastQuestion,
          studentAnswer: answer,
          roundNumber,
        }),
      });
      const data = await resp.json();
      const profTurn: DefenseTurn = {
        role: 'professor',
        text: String(data.followUpQuestion || 'Defend the primary boundary condition where your claim breaks down.'),
        critique: String(data.critique || 'Solid initial structure; probe edge cases explicitly.'),
        scores: {
          clarity: Number(data.scores?.clarity ?? 78),
          depth: Number(data.scores?.depth ?? 76),
          evidence: Number(data.scores?.evidence ?? 74),
          coherence: Number(data.scores?.coherence ?? 80),
          overall: Number(data.scores?.overall ?? 77),
        },
        weakPoint: String(data.weakPoint || ''),
      };
      setProviderTag(String(data.provider || 'Lyceum Socratic Examiner'));
      setTurns([...updatedTurns, profTurn]);
      speakText(`${profTurn.critique} Next question: ${profTurn.text}`);
      logStudyActivity('Oral Examiner', `Round ${roundNumber} viva (${profTurn.scores?.overall ?? 75}/100): ${subject}`, 3);
      recordPracticeResult(subject, (profTurn.scores?.overall ?? 75) >= 75, profTurn.weakPoint?.slice(0, 42));
    } catch {
      setTurns([
        ...updatedTurns,
        {
          role: 'professor',
          text: 'Connection paused — retry submitting your verbal defense.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const latestScoredTurn = [...turns].reverse().find(t => t.role === 'professor' && t.scores);
  const weakPoints = turns
    .filter(t => t.role === 'professor' && t.weakPoint && t.weakPoint.trim().length > 4)
    .map(t => t.weakPoint!.trim());

  function exportWeakPoints() {
    if (weakPoints.length === 0) {
      setExportNotice('Complete at least one defense round first to capture oral defense gaps.');
      return;
    }
    let added = 0;
    const deck = `${subject} — Oral Defense Prep`;
    weakPoints.forEach((wp, idx) => {
      if (addFlashcardToDeck(deck, `[Oral Viva Probe #${idx + 1}] ${topic}`, wp)) added += 1;
    });
    setExportNotice(`Saved ${added} viva defense card${added === 1 ? '' : 's'} into SM-2 Flashcards (${deck}).`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ maxWidth: 760 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              VOICE-FIRST SOCRATIC ORAL DEFENSE &amp; VIVA EXAMINER — $0 NATIVE SPEECH ENGINE
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Defend Your Understanding Out Loud Against a Socratic Panel.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              If you cannot defend a concept verbally under cross-examination, you have not mastered it yet. Speak using your microphone (or type quietly) while Lyceum probes hidden assumptions, catches hand-waving, and grades Clarity, Depth, Evidence, and Coherence live.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={voiceAutoSpeak ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '8px 13px', fontSize: 12 }}
              onClick={() => setVoiceAutoSpeak(v => !v)}
            >
              Professor Voice: {voiceAutoSpeak ? 'ON' : 'MUTED'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '8px 13px', fontSize: 12 }}
              onClick={() => {
                const md = [
                  `# Lyceum Oral Defense Viva Transcript (${examMode})`,
                  `Subject: ${subject} · Topic: ${topic}`,
                  latestScoredTurn?.scores
                    ? `Final Band: ${latestScoredTurn.scores.overall}/100 (Clarity ${latestScoredTurn.scores.clarity}%, Depth ${latestScoredTurn.scores.depth}%, Evidence ${latestScoredTurn.scores.evidence}%, Coherence ${latestScoredTurn.scores.coherence}%)`
                    : '',
                  '',
                  ...turns.map(t => `### ${t.role === 'professor' ? 'Examiner Panel' : 'Candidate Defense'}\n${t.critique ? `> Critique: ${t.critique}\n\n` : ''}${t.text}`),
                ].join('\n\n');
                downloadTextFile(`lyceum-oral-viva-${subject.toLowerCase()}.md`, md, 'text/markdown;charset=utf-8');
              }}
            >
              Export Transcript (.md)
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '8px 13px', fontSize: 12 }}
              onClick={() => {
                setTurns([{ role: 'professor', text: `Begin your ${examMode} defense on: ${topic}. Explain the core mechanism from first principles.` }]);
                setDraft('');
                setExportNotice('');
              }}
            >
              Reset Viva Session
            </button>
          </div>
        </div>

        {/* Mode & Topic Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1fr) minmax(130px, 0.55fr) minmax(240px, 1.5fr)', gap: 8, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
          <select className="input" value={examMode} onChange={e => setExamMode(e.target.value)}>
            {EXAM_MODES.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input className="input" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" />
          <input className="input" value={topic} onChange={e => setTopic(e.target.value)} placeholder="Any viva / oral exam topic..." />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TOPIC_PRESETS.map(p => (
            <button
              key={p.topic}
              type="button"
              className={topic === p.topic ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 10px', fontSize: 11 }}
              onClick={() => applyPreset(p)}
            >
              {p.subject}: {p.topic.slice(0, 32)}...
            </button>
          ))}
        </div>
      </section>

      {/* 2-Column Oral Panel Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 1.35fr) minmax(270px, 0.85fr)', gap: 16, alignItems: 'start' }}>
        {/* Left: Live Cross-Examination Transcript & Voice Console */}
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
              LIVE ORAL DEFENSE TRANSCRIPT ({examMode.toUpperCase()})
            </div>
            <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              {providerTag}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
            {turns.map((turn, idx) => (
              <div
                key={idx}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  border:
                    turn.role === 'professor'
                      ? '1px solid var(--ly-color-border-default)'
                      : '1px solid var(--ly-color-border-subtle)',
                  background:
                    turn.role === 'professor'
                      ? 'var(--ly-color-surface-inset)'
                      : 'var(--ly-color-surface-active)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700, color: 'var(--ly-color-text-muted)' }}>
                  <span>{turn.role === 'professor' ? 'EXAMINER PANEL' : 'CANDIDATE VERBAL DEFENSE'}</span>
                  {turn.scores && <span>ROUND SCORE: {turn.scores.overall}/100</span>}
                </div>
                {turn.critique && (
                  <div style={{ fontSize: 12.5, padding: '7px 10px', borderRadius: 7, border: '1px dashed var(--ly-color-border-default)', color: 'var(--ly-color-text-secondary)' }}>
                    <strong>Examiner Critique:</strong> {turn.critique}
                  </div>
                )}
                <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>{turn.text}</div>
              </div>
            ))}
          </div>

          {/* Voice / Text Response Composer */}
          <form onSubmit={submitDefense} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className={listening ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '7px 13px', fontSize: 12 }}
                onClick={toggleMicrophone}
              >
                {listening ? 'Stop Live Microphone' : 'Speak With Microphone'}
              </button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 12 }} onClick={loadSampleDefense}>
                Load Sample Defense
              </button>
              {micNote && <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>{micNote}</span>}
            </div>
            <textarea
              data-testid="oral-defense-input"
              className="input"
              rows={4}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder="Speak via microphone or type your verbal defense here (include mechanisms, formulas, and edge cases)..."
              style={{ fontSize: 13, lineHeight: 1.55 }}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !draft.trim()}
              style={{ padding: '10px 16px', fontSize: 13, fontWeight: 600 }}
            >
              {busy ? 'Examiner Evaluating Defense...' : 'Submit Verbal Defense to Panel'}
            </button>
          </form>
        </section>

        {/* Right: 4-Axis Live Oral Rubric Scorecard */}
        <aside className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
            LIVE 4-AXIS ORAL RUBRIC SCORECARD
          </div>

          {!latestScoredTurn?.scores ? (
            <div style={{ padding: '26px 14px', borderRadius: 10, border: '1px dashed var(--ly-color-border-subtle)', fontSize: 12.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Deliver your first spoken or typed defense on the left to unlock live scoring across <strong>Clarity</strong>, <strong>Conceptual Depth</strong>, <strong>Evidence &amp; Rigor</strong>, and <strong>Logical Coherence</strong>.
            </div>
          ) : (
            <>
              <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-inset)', textAlign: 'center' }}>
                <div style={{ fontSize: 10.5, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>OVERALL VIVA BAND</div>
                <div data-testid="oral-overall-score" className="ly-serif" style={{ fontSize: 38, marginTop: 4 }}>
                  {latestScoredTurn.scores.overall} <span style={{ fontSize: 16 }}>/ 100</span>
                </div>
              </div>

              {(
                [
                  ['Clarity & Precision', latestScoredTurn.scores.clarity],
                  ['Conceptual Depth', latestScoredTurn.scores.depth],
                  ['Evidence & Rigor', latestScoredTurn.scores.evidence],
                  ['Logical Coherence', latestScoredTurn.scores.coherence],
                ] as const
              ).map(([label, score]) => (
                <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 600 }}>{label}</span>
                    <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>{score}%</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: 'var(--ly-color-border-subtle)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, Math.max(5, score))}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Captured Probes / Weak Points */}
          <div style={{ paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
              CAPTURED PROBES TO FORTIFY ({weakPoints.length})
            </div>
            {weakPoints.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
                Examiner follow-up probes will appear here after your first defense.
              </div>
            ) : (
              weakPoints.map((wp, i) => (
                <div key={i} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)', fontSize: 12, lineHeight: 1.5 }}>
                  {wp}
                </div>
              ))
            )}
            <button type="button" className="btn btn-primary" style={{ padding: '8px 12px', fontSize: 12 }} onClick={exportWeakPoints}>
              Save Viva Probes to SM-2 Flashcards
            </button>
            {exportNotice && <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)' }}>{exportNotice}</div>}
          </div>
        </aside>
      </div>
    </div>
  );
}
