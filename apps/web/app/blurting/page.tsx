'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { addFlashcardToDeck, logStudyActivity, recordPracticeResult } from '../../lib/masteryStore';

interface BlurtSource {
  id: string;
  title: string;
  subject: string;
  referenceText: string;
  sampleBlurt: string;
}

interface BlurtResult {
  coveragePct: number;
  verdict: string;
  verified: Array<{ tag: string; concept: string; note: string }>;
  vague: Array<{ tag: string; concept: string; advice: string }>;
  forgotten: Array<{ tag: string; concept: string; sourceExcerpt: string }>;
  provider?: string;
}

interface GraphNode {
  id: string;
  label: string;
  keywords: string[];
  x: number;
  y: number;
  definition: string;
}

interface GraphEdge {
  from: string;
  to: string;
  relation: string;
}

interface KnowledgeGraphPreset {
  id: string;
  title: string;
  subject: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const BLURT_SOURCES: BlurtSource[] = [
  {
    id: 'blurt-bio',
    title: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    referenceText: `[S1] Glycolysis occurs in the cytoplasm without requiring oxygen (anaerobic), splitting one 6-carbon glucose into two 3-carbon pyruvate molecules with a net yield of 2 ATP and 2 NADH.
[S2] The Link Reaction converts pyruvate into Acetyl-CoA inside the mitochondrial matrix, releasing CO2 and generating NADH.
[S3] The Krebs Cycle (Citric Acid Cycle) in the mitochondrial matrix oxidizes Acetyl-CoA completely into CO2, producing 2 ATP (or GTP), 6 NADH, and 2 FADH2 per glucose.
[S4] Oxidative Phosphorylation across the inner mitochondrial membrane uses the Electron Transport Chain (ETC) to pump H+ protons into the intermembrane space, creating a proton motive force that drives ATP Synthase (chemiosmosis) to yield roughly 28-32 ATP.
[S5] Molecular oxygen (O2) acts as the terminal electron acceptor at the end of the ETC, combining with electrons and protons to form water (H2O). Without oxygen, the ETC stalls and cells fall back to fermentation.`,
    sampleBlurt: `Glycolysis happens in the cytoplasm and breaks glucose into two pyruvates giving 2 net ATP without oxygen. Then the Krebs cycle runs inside the mitochondria and makes CO2 plus NADH and FADH2. Finally the electron transport chain generates most of the ATP.`,
  },
  {
    id: 'blurt-em',
    title: 'Maxwell Equations & Electromagnetic Waves',
    subject: 'Physics',
    referenceText: `[S1] Gauss Law for Electricity states that electric flux through a closed surface equals enclosed charge divided by vacuum permittivity (Phi_E = Q_enc / epsilon_0).
[S2] Gauss Law for Magnetism states that net magnetic flux through any closed surface is strictly zero (Phi_B = 0), proving isolated magnetic monopoles do not exist.
[S3] Faraday Law of Induction establishes that a time-varying magnetic flux induces a circulating electromotive force (EMF = -dPhi_B / dt), opposing the flux change per Lenz Law.
[S4] Ampere-Maxwell Law adds Maxwell displacement current (mu_0 * epsilon_0 * dPhi_E / dt), showing that a changing electric field generates a curling magnetic field even in vacuum.
[S5] Combining Faraday and Ampere-Maxwell equations predicts transverse electromagnetic waves propagating at speed c = 1 / sqrt(mu_0 * epsilon_0) = 3 x 10^8 m/s.`,
    sampleBlurt: `Gauss law relates electric flux to enclosed charge Q/epsilon_0. Magnetic monopoles do not exist so closed magnetic flux is zero. Faraday law says changing magnetic flux induces voltage EMF = -dPhi/dt. Light travels at c = 3e8 m/s.`,
  },
  {
    id: 'blurt-econ',
    title: 'Monetary Policy, Inflation & Aggregate Demand',
    subject: 'Economics',
    referenceText: `[S1] Aggregate Demand (AD = C + I + G + NX) sums household consumption, business investment, government spending, and net exports.
[S2] Expansionary monetary policy lowers the central bank policy interest rate (or expands open-market bond purchases), reducing borrowing costs to stimulate investment and shift AD rightward.
[S3] Contractionary monetary policy raises interest rates to cool demand-pull inflation by discouraging credit-financed consumption and capital expenditure.
[S4] The Phillips Curve captures the short-run inverse trade-off between unemployment and inflation, whereas in the long run expectations adjust and unemployment returns to the Natural Rate (NAIRU).
[S5] Stagflation occurs when a negative supply shock (such as an energy spike) shifts Short-Run Aggregate Supply leftward, causing both rising inflation and rising unemployment simultaneously.`,
    sampleBlurt: `Aggregate demand is C + I + G + NX. Central banks cut interest rates to boost borrowing and investment during recessions, and hike interest rates to fight inflation. Stagflation happens when supply shocks raise prices and unemployment together.`,
  },
];

const GRAPH_PRESETS: KnowledgeGraphPreset[] = [
  {
    id: 'graph-thermo',
    title: 'Thermodynamics & Heat Engine Schema',
    subject: 'Physics',
    nodes: [
      { id: 'n1', label: 'First Law (dQ = dU + dW)', keywords: ['first law', 'conservation', 'dq', 'du'], x: 140, y: 80, definition: 'Energy conservation for thermal systems: heat added equals internal energy rise plus mechanical work done.' },
      { id: 'n2', label: 'Isothermal (dU = 0)', keywords: ['isothermal', 'constant temperature'], x: 420, y: 55, definition: 'Constant-temperature ideal gas path where all absorbed heat converts into expansion work W = nRT ln(V2/V1).' },
      { id: 'n3', label: 'Adiabatic (dQ = 0)', keywords: ['adiabatic', 'no heat'], x: 420, y: 175, definition: 'Thermally insulated path (P V^gamma = const) where expansion cools the gas by spending internal energy.' },
      { id: 'n4', label: 'Second Law (Entropy)', keywords: ['second law', 'entropy', 'delta s'], x: 140, y: 240, definition: 'Total entropy of an isolated system never decreases (Delta S >= 0), defining the arrow of spontaneous processes.' },
      { id: 'n5', label: 'Carnot Efficiency', keywords: ['carnot', 'efficiency', 'kelvin'], x: 420, y: 295, definition: 'Theoretical upper bound eta = 1 - T_cold / T_hot (strictly in Kelvin) achieved by reversible isothermal + adiabatic cycles.' },
    ],
    edges: [
      { from: 'n1', to: 'n2', relation: 'T = const' },
      { from: 'n1', to: 'n3', relation: 'dQ = 0' },
      { from: 'n2', to: 'n5', relation: 'cycle leg' },
      { from: 'n3', to: 'n5', relation: 'cycle leg' },
      { from: 'n4', to: 'n5', relation: 'caps max eta' },
    ],
  },
  {
    id: 'graph-dl',
    title: 'Deep Learning & Backpropagation Graph',
    subject: 'Computer Science',
    nodes: [
      { id: 'd1', label: 'Forward Pass', keywords: ['forward', 'prediction', 'activation'], x: 130, y: 90, definition: 'Computes layer outputs a = sigma(W*x + b) sequentially from input features to model predictions.' },
      { id: 'd2', label: 'Loss Function', keywords: ['loss', 'cross entropy', 'mse', 'error'], x: 390, y: 90, definition: 'Quantifies discrepancy between predicted probabilities and ground-truth labels (e.g. Cross-Entropy or MSE).' },
      { id: 'd3', label: 'Chain Rule Gradients', keywords: ['chain rule', 'backprop', 'gradient', 'derivative'], x: 390, y: 230, definition: 'Propagates partial derivatives dL/dW backward through every layer efficiently via automatic differentiation.' },
      { id: 'd4', label: 'Gradient Descent Update', keywords: ['gradient descent', 'adam', 'optimizer', 'weights'], x: 130, y: 230, definition: 'Adjusts weights opposite the gradient direction: W_new = W - lr * dL/dW to minimize future loss.' },
      { id: 'd5', label: 'Regularization / Dropout', keywords: ['regularization', 'dropout', 'overfitting'], x: 260, y: 330, definition: 'Constrains model capacity (L2 weight decay, dropout) so learned features generalize to unseen test data.' },
    ],
    edges: [
      { from: 'd1', to: 'd2', relation: 'evaluates' },
      { from: 'd2', to: 'd3', relation: 'differentiates' },
      { from: 'd3', to: 'd4', relation: 'updates W' },
      { from: 'd4', to: 'd1', relation: 'next epoch' },
      { from: 'd5', to: 'd2', relation: 'penalizes' },
    ],
  },
];

export default function BlurtingAndBlindMapPage() {
  const [mode, setMode] = useState<'blurt' | 'blindmap'>('blurt');

  // --- Mode 1: Blurting Recall State ---
  const [selectedSourceId, setSelectedSourceId] = useState(BLURT_SOURCES[0].id);
  const [customTitle, setCustomTitle] = useState(BLURT_SOURCES[0].title);
  const [customSubject, setCustomSubject] = useState(BLURT_SOURCES[0].subject);
  const [referenceText, setReferenceText] = useState(BLURT_SOURCES[0].referenceText);
  const [sourceHidden, setSourceHidden] = useState(false);
  const [timerActive, setTimerActive] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [blurtDraft, setBlurtDraft] = useState('');
  const [blurtResult, setBlurtResult] = useState<BlurtResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [cardNotice, setCardNotice] = useState('');

  // --- Mode 2: Blind-Map Knowledge Graph State ---
  const [graphId, setGraphId] = useState(GRAPH_PRESETS[0].id);
  const [customNodesByGraph, setCustomNodesByGraph] = useState<Record<string, GraphNode[]>>({});
  const [newNodeLabel, setNewNodeLabel] = useState('');
  const [newNodeDef, setNewNodeDef] = useState('');
  const [blindMode, setBlindMode] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(GRAPH_PRESETS[0].nodes[0].id);
  const [recalledIds, setRecalledIds] = useState<string[]>([]);
  const [nodeGuess, setNodeGuess] = useState('');
  const [guessFeedback, setGuessFeedback] = useState('');

  useEffect(() => {
    if (!timerActive) return;
    const id = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  const activeGraph = useMemo(() => {
    const base = GRAPH_PRESETS.find(g => g.id === graphId) || GRAPH_PRESETS[0];
    const extras = customNodesByGraph[base.id] || [];
    if (extras.length === 0) return base;
    return {
      ...base,
      nodes: [...base.nodes, ...extras],
      edges: [
        ...base.edges,
        ...extras.map(ex => ({ from: base.nodes[0].id, to: ex.id, relation: 'custom link' })),
      ],
    };
  }, [graphId, customNodesByGraph]);
  const selectedNode = activeGraph.nodes.find(n => n.id === selectedNodeId) || activeGraph.nodes[0];

  function selectBlurtPreset(src: BlurtSource) {
    setSelectedSourceId(src.id);
    setCustomTitle(src.title);
    setCustomSubject(src.subject);
    setReferenceText(src.referenceText);
    setBlurtDraft('');
    setBlurtResult(null);
    setSourceHidden(false);
    setTimerActive(false);
    setElapsedSec(0);
    setCardNotice('');
  }

  function startClosedBookBlurt() {
    setSourceHidden(true);
    setTimerActive(true);
    setElapsedSec(0);
    setBlurtResult(null);
    setCardNotice('');
  }

  function loadSampleBlurt() {
    const found = BLURT_SOURCES.find(s => s.id === selectedSourceId) || BLURT_SOURCES[0];
    setBlurtDraft(found.sampleBlurt);
    setSourceHidden(true);
  }

  async function gradeBlurt() {
    if (!blurtDraft.trim()) return;
    setBusy(true);
    setTimerActive(false);
    setCardNotice('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const resp = await fetch('/api/cognitive/blurt-grade', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: customTitle,
          subject: customSubject,
          referenceText,
          studentBlurt: blurtDraft,
        }),
      });
      const data = await resp.json();
      const parsed: BlurtResult = {
        coveragePct: Number(data.coveragePct ?? 0),
        verdict: String(data.verdict || 'RECALL GRADED'),
        verified: Array.isArray(data.verified) ? data.verified : [],
        vague: Array.isArray(data.vague) ? data.vague : [],
        forgotten: Array.isArray(data.forgotten) ? data.forgotten : [],
        provider: String(data.provider || 'Lyceum Cognitive Recall Engine'),
      };
      setBlurtResult(parsed);
      setSourceHidden(false);
      logStudyActivity('Blurting Lab', `Blurt recall ${parsed.coveragePct}% on ${customTitle.slice(0, 26)}`, 3);
      recordPracticeResult(
        customSubject,
        parsed.coveragePct >= 70,
        parsed.forgotten[0]?.concept?.slice(0, 42)
      );
    } finally {
      setBusy(false);
    }
  }

  function exportGapsToFlashcards() {
    if (!blurtResult) return;
    const deck = `${customSubject} — Forgotten Blurt Gaps`;
    const targets = [
      ...blurtResult.forgotten.map(f => ({
        front: `[Blurt Gap ${f.tag}] Recall missing concept in "${customTitle}": ${f.concept}`,
        back: f.sourceExcerpt,
      })),
      ...blurtResult.vague.map(v => ({
        front: `[Sharpen Vague Recall ${v.tag}] State exact detail for: ${v.concept}`,
        back: v.advice,
      })),
    ];
    let count = 0;
    targets.forEach(item => {
      if (addFlashcardToDeck(deck, item.front, item.back)) count += 1;
    });
    setCardNotice(
      count > 0
        ? `Exported ONLY your ${count} missed/vague gap${count === 1 ? '' : 's'} to SM-2 Flashcards (${deck}) — zero card bloat!`
        : '100% concepts recalled cleanly — no gap flashcards needed.'
    );
  }

  function verifyNodeGuess(e: React.FormEvent) {
    e.preventDefault();
    if (!nodeGuess.trim() || !selectedNode) return;
    const g = nodeGuess.toLowerCase().trim();
    const labelTokens = selectedNode.label
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3);
    const matched =
      selectedNode.keywords.some(kw => g.includes(kw.toLowerCase())) ||
      labelTokens.some(tok => g.includes(tok));

    if (matched) {
      if (!recalledIds.includes(selectedNode.id)) {
        const next = [...recalledIds, selectedNode.id];
        setRecalledIds(next);
        logStudyActivity('Blurting Lab', `Blind-Map node unlocked: ${selectedNode.label}`, 1);
      }
      setGuessFeedback(`VERIFIED: "${selectedNode.label}" unlocked cleanly!`);
      setNodeGuess('');
    } else {
      setGuessFeedback('Not quite — think about the connected edges or click "Hint" below.');
    }
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ maxWidth: 760 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              COGNITIVE SCIENCE ENGINE — AI BLURTING RECALL &amp; BLIND-MAP KNOWLEDGE GRAPH
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Destroy the Illusion of Competence. Recall From a Blank Page, Not Passive Highlighting.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Built directly from cognitive science and student demand: hide your notes, blurt everything you remember from scratch, get instant Verified vs Vague vs Forgotten gap analysis, export ONLY missed gaps to SM-2 flashcards, and test your mental schema with Blind-Map Knowledge Graphs.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={mode === 'blurt' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() => setMode('blurt')}
            >
              1. AI Blurting Recall
            </button>
            <button
              type="button"
              className={mode === 'blindmap' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() => setMode('blindmap')}
            >
              2. Blind-Map Knowledge Graph
            </button>
          </div>
        </div>
      </section>

      {mode === 'blurt' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(310px, 1fr) minmax(340px, 1.15fr)', gap: 16, alignItems: 'start' }}>
          {/* Left: Reference Vault + Blank Blurt Sheet */}
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                STEP 1 · STUDY SOURCE &amp; CLOSED-BOOK VAULT
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {BLURT_SOURCES.map(src => (
                  <button
                    key={src.id}
                    type="button"
                    className={selectedSourceId === src.id ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ padding: '4px 9px', fontSize: 11 }}
                    onClick={() => selectBlurtPreset(src)}
                  >
                    {src.subject}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
              <input className="input" value={customTitle} onChange={e => setCustomTitle(e.target.value)} placeholder="Chapter / Topic Title" />
              <input className="input" value={customSubject} onChange={e => setCustomSubject(e.target.value)} placeholder="Subject" />
            </div>

            {sourceHidden ? (
              <div
                style={{
                  padding: '22px 16px',
                  borderRadius: 10,
                  border: '1px dashed var(--ly-color-border-default)',
                  background: 'var(--ly-color-surface-inset)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                  CLOSED-BOOK VAULT LOCKED · ELAPSED {mm}:{ss}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                  Source notes are hidden to force pure retrieval. Write everything you remember below.
                </div>
                <button type="button" className="btn btn-ghost" style={{ padding: '5px 11px', fontSize: 11 }} onClick={() => setSourceHidden(false)}>
                  Peek at Source Notes
                </button>
              </div>
            ) : (
              <textarea
                className="input"
                rows={6}
                value={referenceText}
                onChange={e => setReferenceText(e.target.value)}
                placeholder="Paste your textbook notes or chapter summary here..."
                style={{ fontSize: 12.5, lineHeight: 1.55 }}
              />
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }} onClick={startClosedBookBlurt}>
                Hide Source &amp; Start Timed Blurt
              </button>
              <button type="button" className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={loadSampleBlurt}>
                Load Sample Student Blurt
              </button>
            </div>

            <div style={{ paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
                <span>STEP 2 · BLANK-PAGE RECALL SHEET</span>
                <span style={{ fontFamily: 'var(--ly-font-family-mono)' }}>
                  {blurtDraft.trim() ? blurtDraft.trim().split(/\s+/).length : 0} WORDS
                </span>
              </div>
              <textarea
                data-testid="blurt-textarea"
                className="input"
                rows={7}
                value={blurtDraft}
                onChange={e => setBlurtDraft(e.target.value)}
                placeholder="Write everything you remember from scratch — laws, pathways, formulas, exceptions, edge cases..."
                style={{ fontSize: 13, lineHeight: 1.6 }}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || !blurtDraft.trim()}
                onClick={gradeBlurt}
                style={{ padding: '11px 16px', fontSize: 13, fontWeight: 600 }}
              >
                {busy ? 'Cross-Referencing Against Source...' : 'Grade My Blurt & Reveal Forgotten Gaps'}
              </button>
            </div>
          </section>

          {/* Right: 3-Tier Gap Diagnosis */}
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                STEP 3 · AUTOMATED RECALL GAP DIAGNOSIS
              </div>
              {blurtResult && (
                <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  {blurtResult.provider}
                </span>
              )}
            </div>

            {!blurtResult ? (
              <div style={{ padding: '44px 20px', borderRadius: 12, border: '1px dashed var(--ly-color-border-subtle)', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                <div className="ly-serif" style={{ fontSize: 22 }}>Ready to Audit Your Memory</div>
                <p style={{ margin: 0, maxWidth: 440, fontSize: 13, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
                  Write your closed-book recall on the left (or click <strong>Load Sample Student Blurt</strong>), then click <strong>Grade My Blurt &amp; Reveal Forgotten Gaps</strong> to pinpoint exact blind spots.
                </p>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                  <div style={{ padding: 13, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-inset)' }}>
                    <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>RECALL COVERAGE</div>
                    <div className="ly-serif" style={{ fontSize: 28, marginTop: 4 }}>{blurtResult.coveragePct}%</div>
                  </div>
                  <div style={{ padding: 13, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-inset)' }}>
                    <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>VERIFIED HITS</div>
                    <div className="ly-serif" style={{ fontSize: 28, marginTop: 4 }}>{blurtResult.verified.length}</div>
                  </div>
                  <div style={{ padding: 13, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-inset)' }}>
                    <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>FORGOTTEN GAPS</div>
                    <div className="ly-serif" style={{ fontSize: 28, marginTop: 4 }}>{blurtResult.forgotten.length}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>
                    VERDICT: {blurtResult.verdict}
                  </span>
                  <button type="button" className="btn btn-primary" style={{ padding: '7px 13px', fontSize: 11.5 }} onClick={exportGapsToFlashcards}>
                    Export ONLY Gaps to SM-2 Flashcards
                  </button>
                </div>

                {cardNotice && (
                  <div style={{ padding: '8px 11px', borderRadius: 8, border: '1px solid var(--ly-color-text-primary)', fontSize: 12 }}>
                    {cardNotice}
                  </div>
                )}

                {/* Forgotten Gaps First (Highest Study Leverage!) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                    FORGOTTEN CONCEPTS — HIGH PRIORITY REPAIR ({blurtResult.forgotten.length})
                  </div>
                  {blurtResult.forgotten.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>Zero major concepts missed.</div>
                  ) : (
                    blurtResult.forgotten.map((item, idx) => (
                      <div key={idx} style={{ padding: '10px 12px', borderRadius: 10, border: '1.5px solid var(--ly-color-text-primary)', background: 'var(--ly-color-surface-active)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                          {item.tag} · {item.concept}
                        </div>
                        <div style={{ fontSize: 12, marginTop: 4, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
                          {item.sourceExcerpt}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Vague / Partial */}
                {blurtResult.vague.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                      PARTIAL / VAGUE RECALL ({blurtResult.vague.length})
                    </div>
                    {blurtResult.vague.map((item, idx) => (
                      <div key={idx} style={{ padding: '9px 12px', borderRadius: 10, border: '1px dashed var(--ly-color-border-default)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{item.tag} · {item.concept}</div>
                        <div style={{ fontSize: 12, marginTop: 3, color: 'var(--ly-color-text-secondary)' }}>{item.advice}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Verified Recall */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                    VERIFIED RECALL ({blurtResult.verified.length})
                  </div>
                  {blurtResult.verified.map((item, idx) => (
                    <div key={idx} style={{ padding: '8px 11px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)', fontSize: 12.5 }}>
                      <strong>{item.tag} · {item.concept}:</strong>{' '}
                      <span style={{ color: 'var(--ly-color-text-secondary)' }}>{item.note}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      ) : (
        /* Mode 2: Interactive Blind-Map Knowledge Graph */
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 1.35fr) minmax(280px, 0.85fr)', gap: 16, alignItems: 'start' }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {GRAPH_PRESETS.map(gp => (
                  <button
                    key={gp.id}
                    type="button"
                    className={graphId === gp.id ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ padding: '6px 11px', fontSize: 11.5 }}
                    onClick={() => {
                      setGraphId(gp.id);
                      setSelectedNodeId(gp.nodes[0].id);
                      setRecalledIds([]);
                      setGuessFeedback('');
                    }}
                  >
                    {gp.title}
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-testid="blind-map-toggle"
                className={blindMode ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '7px 14px', fontSize: 12 }}
                onClick={() => {
                  setBlindMode(v => !v);
                  setRecalledIds([]);
                  setGuessFeedback('');
                }}
              >
                {blindMode ? 'Exit Blind-Map Test' : 'Activate Blind-Map Test Mode'}
              </button>
            </div>

            <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {blindMode
                  ? 'BLIND-MAP ACTIVE: Click any masked [ ? ] node and recall its concept from memory.'
                  : 'STUDY SCHEMA: Click any node to inspect its definition and causal edges.'}
              </span>
              <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>
                {blindMode ? `UNLOCKED ${recalledIds.length}/${activeGraph.nodes.length}` : `${activeGraph.nodes.length} NODES`}
              </span>
            </div>

            {/* Pure Monochrome SVG Knowledge Graph */}
            <svg
              viewBox="0 0 560 390"
              role="img"
              aria-label="Interactive Blind-Map Knowledge Graph"
              style={{
                width: '100%',
                height: 390,
                borderRadius: 10,
                border: '1px solid var(--ly-color-border-subtle)',
                background: 'var(--ly-color-surface-inset)',
              }}
            >
              {/* Edges */}
              {activeGraph.edges.map((edge, idx) => {
                const a = activeGraph.nodes.find(n => n.id === edge.from);
                const b = activeGraph.nodes.find(n => n.id === edge.to);
                if (!a || !b) return null;
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                return (
                  <g key={idx}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="currentColor"
                      strokeOpacity={0.35}
                      strokeWidth={1.6}
                      strokeDasharray={blindMode ? '5 4' : undefined}
                    />
                    <rect x={mx - 42} y={my - 10} width={84} height={18} rx={4} fill="var(--ly-color-surface-default)" stroke="currentColor" strokeOpacity={0.2} />
                    <text x={mx} y={my + 3} textAnchor="middle" fill="currentColor" fontSize={9.5} fontFamily="var(--ly-font-family-mono)" opacity={0.78}>
                      {blindMode ? '?' : edge.relation}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {activeGraph.nodes.map(node => {
                const isSelected = node.id === selectedNode.id;
                const isUnlocked = !blindMode || recalledIds.includes(node.id);
                return (
                  <g
                    key={node.id}
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      setGuessFeedback('');
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={node.x - 86}
                      y={node.y - 24}
                      width={172}
                      height={48}
                      rx={10}
                      fill={isSelected ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-default)'}
                      stroke="currentColor"
                      strokeWidth={isSelected ? 2.2 : 1.2}
                      strokeDasharray={blindMode && !isUnlocked ? '4 3' : undefined}
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize={11.5}
                      fontWeight={isSelected ? 700 : 600}
                    >
                      {isUnlocked ? node.label : '[ ? ] RECALL NODE'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </section>

          {/* Right: Node Inspector / Blind Recall Box */}
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
              {blindMode ? 'BLIND-MAP RECALL CHECK' : 'CONCEPT NODE INSPECTOR'}
            </div>

            {!blindMode || recalledIds.includes(selectedNode.id) ? (
              <>
                <h3 className="ly-serif" style={{ margin: 0, fontSize: 22 }}>{selectedNode.label}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
                  {selectedNode.definition}
                </p>
                <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
                  Connected Links:{' '}
                  {activeGraph.edges
                    .filter(e => e.from === selectedNode.id || e.to === selectedNode.id)
                    .map(e => e.relation)
                    .join(' · ')}
                </div>

                {/* PRO Custom Node Builder */}
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    if (!newNodeLabel.trim()) return;
                    const existingExtras = customNodesByGraph[activeGraph.id] || [];
                    const node: GraphNode = {
                      id: `cn_${Date.now()}`,
                      label: newNodeLabel.trim().slice(0, 26),
                      keywords: newNodeLabel.trim().toLowerCase().split(/\s+/).filter(w => w.length >= 3),
                      x: 150 + ((existingExtras.length * 145) % 290),
                      y: 350,
                      definition: newNodeDef.trim() || 'Custom learner-authored concept node linked to this knowledge schema.',
                    };
                    setCustomNodesByGraph(prev => ({
                      ...prev,
                      [activeGraph.id]: [...(prev[activeGraph.id] || []), node].slice(0, 3),
                    }));
                    setNewNodeLabel('');
                    setNewNodeDef('');
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
                    + ADD CUSTOM CONCEPT NODE TO GRAPH
                  </div>
                  <input className="input" value={newNodeLabel} onChange={e => setNewNodeLabel(e.target.value)} placeholder="Concept label (e.g. Gibbs Free Energy)" style={{ padding: '6px 9px', fontSize: 12 }} />
                  <input className="input" value={newNodeDef} onChange={e => setNewNodeDef(e.target.value)} placeholder="Short definition / formula..." style={{ padding: '6px 9px', fontSize: 12 }} />
                  <button type="submit" className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: 11.5 }}>
                    Add Node to Schema
                  </button>
                </form>
              </>
            ) : (
              <form onSubmit={verifyNodeGuess} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
                  <strong>Definition Clue:</strong> {selectedNode.definition}
                </div>
                <input
                  className="input"
                  value={nodeGuess}
                  onChange={e => setNodeGuess(e.target.value)}
                  placeholder="Type the concept name for this node..."
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '8px 12px', fontSize: 12 }}>
                    Verify Node Recall
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '8px 11px', fontSize: 12 }}
                    onClick={() => {
                      setRecalledIds(prev => (prev.includes(selectedNode.id) ? prev : [...prev, selectedNode.id]));
                      setGuessFeedback(`Revealed: ${selectedNode.label}`);
                    }}
                  >
                    Reveal
                  </button>
                </div>
                {guessFeedback && (
                  <div style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-default)', fontSize: 12 }}>
                    {guessFeedback}
                  </div>
                )}
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
