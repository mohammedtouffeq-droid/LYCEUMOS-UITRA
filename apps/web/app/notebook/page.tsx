'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RichAcademicMarkdown } from '../../lib/richMarkdown';
import { addFlashcardToDeck, logStudyActivity } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

interface SourceDoc {
  id: string;
  title: string;
  subject: string;
  content: string;
  wordCount: number;
  addedAt: string;
}

interface AudioTurn {
  speaker: 'Host A' | 'Scholar B';
  text: string;
}

interface GeneratedCard {
  front: string;
  back: string;
}

interface SourceQuizQ {
  question: string;
  options: string[];
  correctIndex: number;
  citation: string;
}

interface NotebookBundle {
  brief: string;
  audioScript: AudioTurn[];
  flashcards: GeneratedCard[];
  quiz: SourceQuizQ[];
  provider?: string;
}

const NOTEBOOK_STORAGE_KEY = 'lyceum_source_notebook_v31';

const SAMPLE_SOURCES: SourceDoc[] = [
  {
    id: 'src-thermo',
    title: 'Thermodynamics & Entropy — Lecture Notes Ch. 3',
    subject: 'Physics',
    wordCount: 142,
    addedAt: 'Sample Source',
    content: `[S1] The First Law of Thermodynamics expresses conservation of energy for thermal systems: dQ = dU + dW, where dQ is heat supplied to the system, dU is change in internal energy, and dW = P dV is mechanical work done by the gas.
[S2] In an isothermal process, temperature T remains constant. For an ideal gas, internal energy U depends solely on temperature, so dU = 0 and all supplied heat converts directly into work: dQ = dW = nRT ln(V2/V1).
[S3] In an adiabatic process, no heat enters or leaves the system (dQ = 0). Expanding gas performs positive work at the expense of its internal energy, cooling down along P V^gamma = constant.
[S4] The Second Law of Thermodynamics establishes that total entropy of an isolated system never decreases (Delta S >= 0). Consequently, no cyclic heat engine operating between hot reservoir T_hot and cold sink T_cold can exceed Carnot efficiency eta = 1 - (T_cold / T_hot), where both temperatures MUST be in Kelvin.`,
  },
  {
    id: 'src-genetics',
    title: 'Molecular Genetics — Transcription & Translation Summary',
    subject: 'Biology',
    wordCount: 126,
    addedAt: 'Sample Source',
    content: `[S1] DNA replication is semi-conservative: each newly formed double helix preserves one original parental template strand paired with one newly synthesized complementary strand. DNA polymerase strictly extends in the 5' to 3' direction, synthesizing the leading strand continuously and the lagging strand in Okazaki fragments joined by DNA ligase.
[S2] During transcription, RNA polymerase binds a promoter region and builds messenger RNA (mRNA) complementary to the 3'->5' DNA template strand, substituting Uracil (U) in place of Thymine (T).
[S3] In eukaryotic cells, pre-mRNA undergoes splicing to excise non-coding introns and join coding exons, plus a 5' GTP cap and 3' poly-A tail.
[S4] During translation on ribosomes, transfer RNA (tRNA) anticodons decode mRNA codons starting at AUG (Methionine) until reaching a stop codon (UAA, UAG, or UGA).`,
  },
];

export default function SourceNotebookPage() {
  const [sources, setSources] = useState<SourceDoc[]>(SAMPLE_SOURCES);
  const [activeId, setActiveId] = useState<string>(SAMPLE_SOURCES[0].id);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('General STEM');
  const [newContent, setNewContent] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [bundle, setBundle] = useState<NotebookBundle | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'brief' | 'audio' | 'flashcards' | 'quiz' | 'qa'>('brief');

  // Audio Overview Player (Web Speech API two-voice dialogue)
  const [playingAudio, setPlayingAudio] = useState(false);
  const [activeTurnIdx, setActiveTurnIdx] = useState<number>(-1);
  const [audioRate, setAudioRate] = useState<number>(1.05);
  const stopAudioRef = useRef<boolean>(false);

  // Flashcards & Quiz state
  const [pushedCardsNotice, setPushedCardsNotice] = useState('');
  const [quizPicked, setQuizPicked] = useState<Record<number, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  // Source-Only Q&A state
  const [qaInput, setQaInput] = useState('');
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);
  const [qaBusy, setQaBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTEBOOK_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSources(parsed);
          setActiveId(parsed[0].id);
        }
      }
    } catch {}
    return () => {
      stopAudioRef.current = true;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeSource = sources.find(s => s.id === activeId) || sources[0];

  function saveSources(next: SourceDoc[]) {
    setSources(next);
    try {
      localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(next.slice(0, 20)));
    } catch {}
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '').trim();
      if (!text) return;
      const doc: SourceDoc = {
        id: `src-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        subject: 'Uploaded Notes',
        content: text.slice(0, 20000),
        wordCount: text.split(/\s+/).filter(Boolean).length,
        addedAt: new Date().toLocaleDateString(),
      };
      const next = [doc, ...sources];
      saveSources(next);
      setActiveId(doc.id);
      setBundle(null);
      setShowAddForm(false);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleAddPastedSource(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    const doc: SourceDoc = {
      id: `src-${Date.now()}`,
      title: newTitle.trim(),
      subject: newSubject.trim() || 'Study Notes',
      content: newContent.trim(),
      wordCount: newContent.trim().split(/\s+/).filter(Boolean).length,
      addedAt: new Date().toLocaleDateString(),
    };
    const next = [doc, ...sources];
    saveSources(next);
    setActiveId(doc.id);
    setBundle(null);
    setNewTitle('');
    setNewContent('');
    setShowAddForm(false);
  }

  async function synthesizeSource() {
    if (!activeSource) return;
    stopAudioPlayback();
    setBusy(true);
    setQuizPicked({});
    setQuizChecked(false);
    setPushedCardsNotice('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const resp = await fetch('/api/notebook/synthesize', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: activeSource.title,
          subject: activeSource.subject,
          content: activeSource.content,
        }),
      });
      const data = await resp.json();
      setBundle({
        brief: String(data.brief || ''),
        audioScript: Array.isArray(data.audioScript) ? data.audioScript : [],
        flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
        quiz: Array.isArray(data.quiz) ? data.quiz : [],
        provider: data.provider || 'Lyceum Source Engine',
      });
      logStudyActivity('Source Notebook', `Synthesized: ${activeSource.title.slice(0, 30)}`, 3);
    } catch {
      setBundle(null);
    } finally {
      setBusy(false);
    }
  }

  function stopAudioPlayback() {
    stopAudioRef.current = true;
    setPlayingAudio(false);
    setActiveTurnIdx(-1);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function playAudioOverview() {
    if (!bundle || bundle.audioScript.length === 0) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    stopAudioRef.current = false;
    setPlayingAudio(true);

    const voices = window.speechSynthesis.getVoices();
    const speakTurn = (index: number) => {
      if (stopAudioRef.current || index >= bundle.audioScript.length) {
        setPlayingAudio(false);
        setActiveTurnIdx(-1);
        return;
      }
      setActiveTurnIdx(index);
      const turn = bundle.audioScript[index];
      const utter = new SpeechSynthesisUtterance(turn.text);
      utter.rate = audioRate;
      utter.pitch = turn.speaker === 'Host A' ? 1.05 : 0.9;
      if (voices.length > 1) {
        utter.voice = turn.speaker === 'Host A' ? voices[0] : voices[1];
      }
      utter.onend = () => speakTurn(index + 1);
      utter.onerror = () => speakTurn(index + 1);
      window.speechSynthesis.speak(utter);
    };

    speakTurn(0);
  }

  function pushAllFlashcards() {
    if (!bundle) return;
    let added = 0;
    for (const c of bundle.flashcards) {
      if (addFlashcardToDeck(`Notebook · ${activeSource.subject}`, c.front, c.back)) {
        added += 1;
      }
    }
    setPushedCardsNotice(
      added > 0
        ? `Exported ${added} grounded flashcard(s) directly to your SM-2 Flashcards deck.`
        : 'All generated cards are already in your SM-2 Flashcards deck.'
    );
    setTimeout(() => setPushedCardsNotice(''), 3000);
  }

  async function askSourceQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qaInput.trim() || !activeSource || qaBusy) return;
    const question = qaInput.trim();
    setQaInput('');
    setQaBusy(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const resp = await fetch('/api/notebook/qa', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: activeSource.title,
          content: activeSource.content,
          question,
        }),
      });
      const data = await resp.json();
      setQaHistory(prev => [...prev, { q: question, a: String(data.answer || 'No grounded answer found.') }]);
    } catch {
      setQaHistory(prev => [...prev, { q: question, a: 'Unable to reach Source Q&A engine.' }]);
    } finally {
      setQaBusy(false);
    }
  }

  const quizScore =
    bundle && quizChecked
      ? bundle.quiz.reduce((acc, q, idx) => acc + (quizPicked[idx] === q.correctIndex ? 1 : 0), 0)
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              SOURCE-GROUNDED NOTEBOOK + AUDIO OVERVIEW + ACTIVE RECALL LOOP
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Upload Your Notes. Generate Podcasts, Citations, Flashcards &amp; Quizzes in One Loop.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Drop any lecture transcript, textbook chapter, or class notes. Lyceum grounds every summary, two-host audio overview, SM-2 flashcard, and active-recall quiz strictly in your uploaded source — eliminating hallucinations and closing the retention gap.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label className="btn btn-ghost" style={{ padding: '9px 14px', fontSize: 12, cursor: 'pointer' }}>
              Upload .txt / .md File
              <input type="file" accept=".txt,.md,.csv,.json" style={{ display: 'none' }} onChange={handleFileUpload} />
            </label>
            <button type="button" className="btn btn-primary" style={{ padding: '9px 14px', fontSize: 12 }} onClick={() => setShowAddForm(v => !v)}>
              + Paste Class Notes
            </button>
          </div>
        </div>

        {showAddForm && (
          <form onSubmit={handleAddPastedSource} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 12, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
              <input className="input" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Source title (e.g. Organic Chemistry Lecture 7)" required />
              <input className="input" value={newSubject} onChange={e => setNewSubject(e.target.value)} placeholder="Subject" />
            </div>
            <textarea
              className="input"
              rows={5}
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              placeholder="Paste your textbook chapter, professor notes, or lecture transcript here..."
              required
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setShowAddForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ padding: '7px 16px', fontSize: 12 }}>
                Add to Notebook Library
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Main 2-Column Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 300px) minmax(0, 1fr)', gap: 14, alignItems: 'start' }}>
        {/* Left: Source Library */}
        <aside className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            GROUNDED SOURCES ({sources.length})
          </div>
          {sources.map(src => {
            const active = src.id === activeSource.id;
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => {
                  stopAudioPlayback();
                  setActiveId(src.id);
                  setBundle(null);
                  setQaHistory([]);
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 11px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: active ? 'var(--ly-color-surface-active)' : 'transparent',
                  border: active ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                  color: 'var(--ly-color-text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  <span>{src.subject}</span>
                  <span>{src.wordCount} words</span>
                </div>
                <strong style={{ fontSize: 13 }}>{src.title}</strong>
                <span style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>{src.addedAt}</span>
              </button>
            );
          })}
        </aside>

        {/* Right: Active Source Preview + 5-Mode Synthesis Studio */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  ACTIVE SOURCE · {activeSource.subject.toUpperCase()} · {activeSource.wordCount} WORDS
                </div>
                <h2 style={{ margin: '3px 0 0', fontSize: 18, fontWeight: 700 }}>{activeSource.title}</h2>
              </div>
              <button type="button" className="btn btn-primary" disabled={busy} style={{ padding: '9px 18px', fontSize: 12.5 }} onClick={synthesizeSource}>
                {busy ? 'Synthesizing 5-Mode Study Pack...' : 'Generate Brief, Podcast, Cards & Quiz'}
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 10,
                background: 'var(--ly-color-surface-inset)',
                border: '1px solid var(--ly-color-border-subtle)',
                fontSize: 12.5,
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                fontFamily: 'var(--ly-font-family-sans)',
                maxHeight: 170,
                overflowY: 'auto',
                color: 'var(--ly-color-text-secondary)',
              }}
            >
              {activeSource.content}
            </pre>
          </section>

          {bundle && (
            <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* 5 Output Tabs */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['brief', 'Cited Study Brief'],
                      ['audio', 'Two-Host Audio Podcast'],
                      ['flashcards', `Flashcards (${bundle.flashcards.length})`],
                      ['quiz', `Active Quiz (${bundle.quiz.length})`],
                      ['qa', 'Source-Only Q&A'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      className={tab === k ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => setTab(k)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '5px 10px', fontSize: 11 }}
                    onClick={() =>
                      downloadTextFile(
                        `lyceum-brief-${activeSource.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}.md`,
                        bundle.brief,
                        'text/markdown;charset=utf-8'
                      )
                    }
                  >
                    Export Brief (.md)
                  </button>
                  <span className="badge">{bundle.provider}</span>
                </div>
              </div>

              {tab === 'brief' && <RichAcademicMarkdown content={bundle.brief} />}

              {tab === 'audio' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)' }}>
                    <div>
                      <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                        TWO-HOST CONVERSATIONAL AUDIO OVERVIEW (LOCAL BROWSER SPEECH SYNTHESIS)
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>{activeSource.title}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <select className="select" style={{ width: 88, padding: '5px 8px', fontSize: 12 }} value={audioRate} onChange={e => setAudioRate(Number(e.target.value))}>
                        <option value={0.9}>0.9x</option>
                        <option value={1.05}>1.05x</option>
                        <option value={1.25}>1.25x</option>
                        <option value={1.5}>1.5x</option>
                      </select>
                      {playingAudio ? (
                        <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={stopAudioPlayback}>
                          Stop Audio
                        </button>
                      ) : (
                        <button type="button" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={playAudioOverview}>
                          Play Podcast Dialogue
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {bundle.audioScript.map((turn, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: activeTurnIdx === idx ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                          border: activeTurnIdx === idx ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                        }}
                      >
                        <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700, marginBottom: 4, color: 'var(--ly-color-text-muted)' }}>
                          {turn.speaker.toUpperCase()} {activeTurnIdx === idx ? '· SPEAKING' : ''}
                        </div>
                        <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>{turn.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'flashcards' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                      Extracted directly from your source text for SM-2 spaced repetition.
                    </span>
                    <button type="button" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={pushAllFlashcards}>
                      Export All to SM-2 Flashcards
                    </button>
                  </div>
                  {pushedCardsNotice && (
                    <div style={{ fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)' }}>
                      {pushedCardsNotice}
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                    {bundle.flashcards.map((c, idx) => (
                      <div key={idx} style={{ padding: 14, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                        <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', marginBottom: 5 }}>CARD #{idx + 1}</div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>{c.front}</div>
                        <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.5, borderTop: '1px solid var(--ly-color-border-subtle)', paddingTop: 8 }}>
                          {c.back}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'quiz' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {bundle.quiz.map((q, idx) => (
                    <div key={idx} style={{ padding: 14, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                        Q{idx + 1}. {q.question}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6 }}>
                        {q.options.map((opt, oIdx) => {
                          const picked = quizPicked[idx] === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => setQuizPicked(prev => ({ ...prev, [idx]: oIdx }))}
                              style={{
                                textAlign: 'left',
                                padding: '8px 10px',
                                borderRadius: 8,
                                cursor: 'pointer',
                                background: picked ? 'var(--ly-color-surface-active)' : 'var(--ly-color-bg-canvas)',
                                border: picked ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                                color: 'var(--ly-color-text-primary)',
                                fontSize: 12.5,
                              }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizChecked && (
                        <div style={{ fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)' }}>
                          {quizPicked[idx] === q.correctIndex ? 'CORRECT' : `CORRECT ANSWER: ${q.options[q.correctIndex]}`} · Grounding: {q.citation}
                        </div>
                      )}
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {quizChecked ? (
                      <strong style={{ fontFamily: 'var(--ly-font-family-mono)' }}>
                        Quiz Score: {quizScore} / {bundle.quiz.length}
                      </strong>
                    ) : (
                      <span />
                    )}
                    <button type="button" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 12 }} onClick={() => setQuizChecked(true)}>
                      Check Quiz Answers
                    </button>
                  </div>
                </div>
              )}

              {tab === 'qa' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
                    Every answer cites only your uploaded source document — zero outside hallucination.
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                    {qaHistory.map((item, idx) => (
                      <div key={idx} style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>Q: {item.q}</div>
                        <RichAcademicMarkdown content={item.a} />
                      </div>
                    ))}
                  </div>
                  <form onSubmit={askSourceQuestion} style={{ display: 'flex', gap: 8 }}>
                    <input className="input" style={{ flex: 1 }} value={qaInput} onChange={e => setQaInput(e.target.value)} placeholder="Ask a question grounded strictly in this source..." />
                    <button type="submit" className="btn btn-primary" disabled={qaBusy} style={{ padding: '8px 16px', fontSize: 12.5 }}>
                      {qaBusy ? 'Checking Source...' : 'Ask Source'}
                    </button>
                  </form>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
