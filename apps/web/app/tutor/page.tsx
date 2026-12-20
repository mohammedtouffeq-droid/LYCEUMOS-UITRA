'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RichAcademicMarkdown } from '../../lib/richMarkdown';
import { addFlashcardToDeck, logStudyActivity } from '../../lib/masteryStore';

interface ChatMsg {
  id: string;
  role: 'user' | 'ai';
  text: string;
  image?: string;
  provider?: string;
  subject?: string;
  followUps?: string[];
  questionRef?: string;
  time: string;
}

interface TutorThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMsg[];
}

const THREADS_KEY = 'lyceum_tutor_threads_v27';

const STARTER_PROMPTS = [
  'Derive the quadratic formula and explain the discriminant with an example',
  'Explain Newton Second Law and solve a friction block problem step by step',
  'Compare Binary Search vs Merge Sort with Big-O complexity and Python code',
  'Explain Laws of Thermodynamics and Carnot engine efficiency',
  'Explain DNA transcription, translation, and aerobic cellular respiration',
];

function createWelcomeMessage(): ChatMsg {
  return {
    id: `welcome_${Date.now()}`,
    role: 'ai',
    text: `## Lyceum AI Academic Tutor 2.0

Open a worked example in **Curriculum** to study it here. Ask for simpler steps, then test yourself and save a revision card.

Saved lessons work without a personal key. A live model is needed to analyse new photos or solve questions beyond the saved material.`,
    provider: 'Lyceum Academic Engine',
    followUps: [
      'Explain derivatives and the Chain Rule with a worked example',
      'Explain Fourier Series and square wave harmonics',
      'Explain Dynamic Programming vs Recursion in Python',
    ],
    time: 'Ready',
  };
}

function createFreshThread(): TutorThread {
  return {
    id: `th_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'New Study Session',
    updatedAt: new Date().toISOString(),
    messages: [createWelcomeMessage()],
  };
}

const FEYNMAN_CONCEPTS = [
  'Newton Second Law & Kinetic Friction',
  'Derivatives as Instantaneous Rate of Change',
  'Binary Search & O(log N) Complexity',
  'Second Law of Thermodynamics & Entropy',
  'DNA Transcription & Translation',
  'Fourier Series & Harmonic Waves',
];

interface FeynmanEvaluation {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  model_summary: string;
  provider?: string;
}

export default function TutorPage() {
  const [tutorMode, setTutorMode] = useState<'chat' | 'feynman'>('chat');
  const [feynmanTopic, setFeynmanTopic] = useState<string>(FEYNMAN_CONCEPTS[0]);
  const [feynmanText, setFeynmanText] = useState<string>('');
  const [feynmanBusy, setFeynmanBusy] = useState<boolean>(false);
  const [feynmanResult, setFeynmanResult] = useState<FeynmanEvaluation | null>(null);
  const [feynmanSaved, setFeynmanSaved] = useState<boolean>(false);

  const [threads, setThreads] = useState<TutorThread[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [lesson, setLesson] = useState<{ pack: string; topic: string } | null>(null);
  const [input, setInput] = useState('');
  const [persona, setPersona] = useState<'Professor' | 'Socratic' | 'Exam Coach' | 'Scientist'>('Professor');
  const [language, setLanguage] = useState('English');
  const [level, setLevel] = useState('Standard');
  const [attachedImg, setAttachedImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedCardId, setSavedCardId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState<boolean>(false);
  useEffect(() => { setShowSidebar(window.innerWidth > 900); }, []);

  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const autoQueryHandledRef = useRef<boolean>(false);
  const abortRef = useRef<AbortController | null>(null);

  function stop() {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setBusy(false);
  }

  // Load persisted threads
  useEffect(() => {
    try {
      const saved = localStorage.getItem(THREADS_KEY);
      if (saved) {
        const parsed: TutorThread[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setThreads(parsed);
          setActiveId(parsed[0].id);
          return;
        }
      }
    } catch {}
    const initial = createFreshThread();
    setThreads([initial]);
    setActiveId(initial.id);
  }, []);

  // Persist threads
  useEffect(() => {
    if (threads.length === 0) return;
    try {
      localStorage.setItem(THREADS_KEY, JSON.stringify(threads.slice(0, 20)));
    } catch {}
  }, [threads]);

  const activeThread = threads.find(t => t.id === activeId) || threads[0];
  const messages = activeThread?.messages || [];

  // Auto-run query param /tutor?q=... or /tutor?mode=feynman&topic=...
  useEffect(() => {
    if (autoQueryHandledRef.current || !activeThread) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const pack = params.get('pack');
    const slug = params.get('topic');
    if (pack && slug) {
      autoQueryHandledRef.current = true;
      setLesson({ pack, topic: slug });
      setInput('Explain this lesson step by step with an example.');
      return;
    }
    const modeParam = params.get('mode');
    const topicParam = params.get('topic');
    if (modeParam === 'feynman') {
      autoQueryHandledRef.current = true;
      setTutorMode('feynman');
      if (topicParam && topicParam.trim()) setFeynmanTopic(topicParam.trim());
      return;
    }
    const q = params.get('q');
    if (q && q.trim()) {
      autoQueryHandledRef.current = true;
      setInput(q.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeThread?.id]);

  async function runFeynmanEval(e: React.FormEvent) {
    e.preventDefault();
    if (!feynmanText.trim() || feynmanBusy) return;
    setFeynmanBusy(true);
    setFeynmanSaved(false);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const resp = await fetch('/api/tutor/feynman', {
        method: 'POST',
        headers,
        body: JSON.stringify({ topic: feynmanTopic, explanation: feynmanText }),
      });
      const data = await resp.json();
      setFeynmanResult(data);
      logStudyActivity('AI Tutor', `Feynman Teach-Back (${data.score || 0}/100): ${feynmanTopic.slice(0, 32)}`, 3);
    } catch {}
    setFeynmanBusy(false);
  }

  // Only scroll when conversation advances (prevents header jump on initial load)
  useEffect(() => {
    if (messages.length > 1) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  function onAttachImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setAttachedImg(String(reader.result || ''));
    reader.readAsDataURL(f);
    e.target.value = '';
  }

  function newThread() {
    const fresh = createFreshThread();
    setThreads(prev => [fresh, ...prev].slice(0, 20));
    setActiveId(fresh.id);
  }

  function deleteThread(id: string) {
    setThreads(prev => {
      const next = prev.filter(t => t.id !== id);
      if (next.length === 0) {
        const fresh = createFreshThread();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) setActiveId(next[0].id);
      return next;
    });
  }

  function exportThreadMarkdown() {
    if (!activeThread) return;
    const md = [
      `# ${activeThread.title}`,
      `Exported from Lyceum OS AI Tutor · ${new Date().toLocaleString()}`,
      '',
      ...activeThread.messages.map(m => `### ${m.role === 'user' ? 'Question' : `Lyceum AI (${m.provider || 'Academic Engine'})`}\n\n${m.text}\n`),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-tutor-${activeThread.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function sendMessage(customText?: string) {
    const prompt = (customText || input).trim();
    if ((!prompt && !attachedImg) || !activeThread) return;

    // Interrupt any in-flight generation cleanly when a new message is submitted
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const targetThreadId = activeThread.id;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const imgToSend = attachedImg;
    setInput('');
    setAttachedImg(null);
    setBusy(true);

    const userText = prompt || 'Analyze this attached study image step by step.';
    const userMsg: ChatMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: userText,
      image: imgToSend || undefined,
      time: now,
    };

    setThreads(prev =>
      prev.map(th => {
        if (th.id !== targetThreadId) return th;
        const nextTitle = th.title === 'New Study Session' ? userText.slice(0, 42) : th.title;
        return {
          ...th,
          title: nextTitle,
          updatedAt: new Date().toISOString(),
          messages: [...th.messages, userMsg],
        };
      })
    );

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };

      const historyPayload = messages
        .slice(-8)
        .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));

      // Support optional SSE streaming endpoint (/api/ai-tutor/stream) or primary /api/tutor/chat
      const useStreamEndpoint = !lesson && typeof window !== 'undefined' && localStorage.getItem('lyceum_tutor_stream') === '1';
      const endpoint = useStreamEndpoint ? '/api/ai-tutor/stream' : '/api/tutor/chat';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          lesson,
          prompt: userText,
          message: userText,
          persona,
          language,
          level,
          image: imgToSend || undefined,
          history: historyPayload,
        }),
      });
      const contentType = resp.headers.get('content-type') || '';
      let data: any = {};
      if (contentType.includes('text/event-stream') && resp.body) {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = '';
        let carry = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const lines = (carry + decoder.decode(value, { stream: true })).split('\n');
          carry = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim();
            if (!raw || raw === '[DONE]') continue;
            try {
              const evt = JSON.parse(raw);
              if (evt.token) accumulated += evt.token;
              else if (evt.delta) accumulated += evt.delta;
              else if (evt.text) accumulated = evt.text;
            } catch {
              accumulated += raw;
            }
          }
        }
        data = { reply: accumulated || 'Completed streaming response.', provider: 'Lyceum Stream Engine' };
      } else {
        data = await resp.json();
      }
      const replyText = String(data.reply || data.answer || data.message || 'Unable to generate response. Please try again.');

      const aiMsg: ChatMsg = {
        id: `a_${Date.now()}`,
        role: 'ai',
        text: replyText,
        provider: data.provider || 'Lyceum Academic Engine',
        subject: data.subject || 'STEM Study',
        followUps: Array.isArray(data.followUps) ? data.followUps : undefined,
        questionRef: userText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setThreads(prev =>
        prev.map(th =>
          th.id === targetThreadId
            ? { ...th, updatedAt: new Date().toISOString(), messages: [...th.messages, aiMsg] }
            : th
        )
      );
      logStudyActivity('AI Tutor', `Studied: ${userText.slice(0, 40)}`, 1);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      const errMsg: ChatMsg = {
        id: `e_${Date.now()}`,
        role: 'ai',
        text: `Connection issue: ${err?.message || 'Please check your network and retry.'}`,
        provider: 'System',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setThreads(prev =>
        prev.map(th => (th.id === targetThreadId ? { ...th, messages: [...th.messages, errMsg] } : th))
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setBusy(false);
      }
    }
  }

  function saveMsgAsFlashcard(msg: ChatMsg) {
    const front = msg.questionRef || activeThread?.title || 'Key Study Concept';
    const summaryBack = msg.text
      .replace(/^#+\s*/gm, '')
      .replace(/\*\*/g, '')
      .slice(0, 360)
      .trim();
    const ok = addFlashcardToDeck(msg.subject || 'AI Tutor Notes', front, summaryBack);
    if (ok) {
      setSavedCardId(msg.id);
      setTimeout(() => setSavedCardId(null), 2200);
    }
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: showSidebar ? '250px minmax(0, 1fr)' : 'minmax(0, 1fr)',
        gap: 14,
        height: 'calc(100vh - 150px)',
        minHeight: 560,
      }}
    >
      {/* Left Multi-Thread History Sidebar */}
      {showSidebar && (
        <aside className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              STUDY THREADS
            </span>
            <button type="button" className="btn btn-primary" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={newThread}>
              + New
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {threads.map(th => {
              const active = th.id === activeThread?.id;
              return (
                <div
                  key={th.id}
                  onClick={() => setActiveId(th.id)}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 9,
                    cursor: 'pointer',
                    background: active ? 'var(--ly-color-surface-active)' : 'transparent',
                    border: active ? '1px solid var(--ly-color-border-strong)' : '1px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: active ? 600 : 500,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {th.title}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)', marginTop: 2 }}>
                      {th.messages.length} msg{th.messages.length === 1 ? '' : 's'}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete thread"
                    onClick={e => {
                      e.stopPropagation();
                      deleteThread(th.id);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--ly-color-text-muted)',
                      cursor: 'pointer',
                      fontSize: 13,
                      padding: '2px 4px',
                    }}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button type="button" className="btn btn-ghost" style={{ padding: '7px 10px', fontSize: 11.5 }} onClick={exportThreadMarkdown}>
              Export Study Guide (.md)
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '7px 10px', fontSize: 11.5 }}
              onClick={() => {
                if (!activeThread || activeThread.messages.length === 0) return;
                try {
                  const key = 'lyceum_source_notebook_v31';
                  const existing = JSON.parse(localStorage.getItem(key) || '[]');
                  const body = activeThread.messages
                    .map((m, idx) => `[S${idx + 1}] (${m.role.toUpperCase()}) ${m.text}`)
                    .join('\n\n');
                  const doc = {
                    id: `src-tutor-${Date.now()}`,
                    title: `Tutor Thread: ${activeThread.title}`,
                    subject: 'AI Tutor Synthesis',
                    content: body.slice(0, 18000),
                    wordCount: body.split(/\s+/).filter(Boolean).length,
                    addedAt: 'From AI Tutor',
                  };
                  localStorage.setItem(key, JSON.stringify([doc, ...(Array.isArray(existing) ? existing : [])].slice(0, 20)));
                } catch {}
                window.location.href = '/notebook';
              }}
            >
              Turn Thread into Podcast/Quiz
            </button>
            <a href="/oral-exam" className="btn btn-ghost" style={{ padding: '7px 10px', fontSize: 11.5, textDecoration: 'none', textAlign: 'center' }}>
              Defend in Voice Viva
            </a>
          </div>
        </aside>
      )}

      {/* Main Tutor Workspace */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        {/* Controls Header */}
        <section
          className="card"
          style={{
            padding: '11px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setShowSidebar(s => !s)}
            >
              {showSidebar ? 'Hide Threads' : 'Threads'}
            </button>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                AI ACADEMIC TUTOR 2.0
              </div>
              <div style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)' }}>
                Math Typography · Multi-Thread Memory · 1-Click Flashcard &amp; CoderX Handoff
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={tutorMode === 'chat' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 11px', fontSize: 12 }}
              onClick={() => setTutorMode('chat')}
            >
              Learn Chat
            </button>
            <button
              type="button"
              className={tutorMode === 'feynman' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 11px', fontSize: 12 }}
              onClick={() => setTutorMode('feynman')}
            >
              Feynman Teach-Back
            </button>
            {tutorMode === 'chat' && (
              <>
                <select aria-label="Persona" value={persona} onChange={e => setPersona(e.target.value as any)} className="select" style={{ padding: '5px 10px', fontSize: 12, borderRadius: 999 }}>
                  <option value="Professor">Style: Professor</option>
                  <option value="Socratic">Style: Socratic</option>
                  <option value="Exam Coach">Style: Exam Coach</option>
                  <option value="Scientist">Style: Research Scientist</option>
                </select>
                <select aria-label="Language" value={language} onChange={e => setLanguage(e.target.value)} className="select" style={{ padding: '5px 10px', fontSize: 12, borderRadius: 999 }}>
                  {['English', 'Hindi', 'Hinglish', 'Urdu', 'Arabic', 'Telugu', 'Tamil', 'Spanish'].map(l => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <select aria-label="Level" value={level} onChange={e => setLevel(e.target.value)} className="select" style={{ padding: '5px 10px', fontSize: 12, borderRadius: 999 }}>
                  <option value="Simple">Simple</option>
                  <option value="Standard">Standard</option>
                  <option value="Olympiad">Olympiad / JEE</option>
                </select>
              </>
            )}
          </div>
        </section>

        {tutorMode === 'feynman' ? (
          <section className="card" style={{ flex: 1, overflowY: 'auto', padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                THE FEYNMAN TECHNIQUE · TEACH TO ACHIEVE 100% MASTERY
              </div>
              <h2 className="ly-editorial" style={{ fontSize: 28, margin: '4px 0 4px', lineHeight: 1.15 }}>
                Explain a concept in plain words. We grade your intuition.
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ly-color-text-secondary)' }}>
                Pick a topic or type your own, explain how and why it works without peeking at notes, and uncover hidden conceptual gaps instantly.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {FEYNMAN_CONCEPTS.map(c => (
                <button
                  key={c}
                  type="button"
                  className={feynmanTopic === c ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '5px 11px', fontSize: 11.5 }}
                  onClick={() => {
                    setFeynmanTopic(c);
                    setFeynmanResult(null);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>

            <form onSubmit={runFeynmanEval} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="input"
                value={feynmanTopic}
                onChange={e => setFeynmanTopic(e.target.value)}
                placeholder="Concept to teach..."
                style={{ padding: '9px 12px', fontSize: 13.5, borderRadius: 9 }}
              />
              <textarea
                className="textarea"
                rows={5}
                value={feynmanText}
                onChange={e => setFeynmanText(e.target.value)}
                placeholder={`Teach "${feynmanTopic}" in your own words — explain why it works, give a formula or concrete example...`}
                style={{ padding: 12, fontSize: 13.5, lineHeight: 1.6, borderRadius: 10, resize: 'vertical' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
                  {feynmanText.trim() ? `${feynmanText.trim().split(/\s+/).length} words written` : 'Write 2-4 crisp sentences for best feedback'}
                </span>
                <button type="submit" className="btn btn-primary" disabled={feynmanBusy} style={{ padding: '9px 18px', fontSize: 13 }}>
                  {feynmanBusy ? 'Evaluating Intuition...' : 'Evaluate My Understanding'}
                </button>
              </div>
            </form>

            {feynmanResult && (
              <div style={{ padding: 18, borderRadius: 12, border: '1px solid var(--ly-color-border-strong)', background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                      FEYNMAN INTUITION SCORE · {feynmanResult.provider || 'LYCEUM'}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{feynmanResult.verdict}</div>
                  </div>
                  <div style={{ fontSize: 34, fontWeight: 800, fontFamily: 'var(--ly-font-family-mono)' }}>
                    {feynmanResult.score}/100
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                  <div style={{ padding: 12, borderRadius: 9, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-default)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Verified Strengths</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
                      {feynmanResult.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                  <div style={{ padding: 12, borderRadius: 9, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-default)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Gaps to Sharpen</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
                      {feynmanResult.gaps.map((g, i) => <li key={i}>{g}</li>)}
                    </ul>
                  </div>
                </div>

                {feynmanResult.model_summary && (
                  <div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)', borderTop: '1px solid var(--ly-color-border-default)', paddingTop: 10 }}>
                    <strong style={{ color: 'var(--ly-color-text-primary)', display: 'block', marginBottom: 4 }}>Concise Synthesis:</strong>
                    <RichAcademicMarkdown content={feynmanResult.model_summary} />
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '6px 13px', fontSize: 12 }}
                    onClick={() => {
                      const ok = addFlashcardToDeck(
                        'Feynman Mastery',
                        `Explain from first principles: ${feynmanTopic}`,
                        `${feynmanResult.model_summary}\n\nKey gap to remember: ${feynmanResult.gaps[0] || ''}`
                      );
                      if (ok) setFeynmanSaved(true);
                    }}
                  >
                    {feynmanSaved ? 'Saved to Flashcards' : 'Save Concept Gap to Flashcards'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '6px 13px', fontSize: 12 }}
                    onClick={() => {
                      setTutorMode('chat');
                      sendMessage(`Help me close my conceptual gap in ${feynmanTopic}: ${feynmanResult.gaps[0] || ''}`);
                    }}
                  >
                    Deep-Dive Gap in Chat
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : (
        <>

        {/* Conversation Feed */}
        <section
          className="card"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {messages.map((m, idx) => {
            const isLast = idx === messages.length - 1;
            return (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: m.role === 'user' ? '78%' : '94%',
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: m.role === 'user' ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-default)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 11, color: 'var(--ly-color-text-muted)' }}>
                  <span style={{ fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                    {m.role === 'user' ? 'You' : m.provider || 'Lyceum AI'}
                  </span>
                  <span>{m.time}</span>
                </div>

                {m.image && (
                  <img
                    src={m.image}
                    alt="Attached study reference"
                    style={{ maxWidth: 260, borderRadius: 10, border: '1px solid var(--ly-color-border-default)' }}
                  />
                )}

                {m.role === 'user' ? (
                  <div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{m.text}</div>
                ) : (
                  <div style={{ fontSize: 13.8 }}>
                    <RichAcademicMarkdown content={m.text} />
                  </div>
                )}

                {/* Cross-Studio 1-Click Actions on AI Messages */}
                {m.role === 'ai' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4, paddingTop: 8, borderTop: '1px solid var(--ly-color-border-default)' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '4px 10px', fontSize: 11 }}
                      onClick={() => {
                        navigator.clipboard?.writeText(m.text);
                        setCopiedId(m.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                    >
                      {copiedId === m.id ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '4px 10px', fontSize: 11 }}
                      onClick={() => saveMsgAsFlashcard(m)}
                    >
                      {savedCardId === m.id ? 'Saved to Flashcards' : 'Save as Flashcard'}
                    </button>
                    <Link
                      href={`/practice?topic=${encodeURIComponent(m.questionRef || m.subject || 'Physics')}`}
                      className="btn btn-ghost"
                      style={{ padding: '4px 10px', fontSize: 11 }}
                    >
                      Quiz Me on This
                    </Link>
                  </div>
                )}

                {/* Follow-Up Suggestion Chips */}
                {m.role === 'ai' && isLast && m.followUps && m.followUps.length > 0 && !busy && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {m.followUps.map(fu => (
                      <button
                        key={fu}
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '5px 11px', fontSize: 11.5, textAlign: 'left' }}
                        onClick={() => sendMessage(fu)}
                      >
                        {fu}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {busy && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--ly-color-text-muted)', padding: '6px 12px', fontFamily: 'var(--ly-font-family-mono)' }}>
              <span>Thinking…</span>
              <button type="button" className="btn btn-ghost" style={{ padding: '3px 9px', fontSize: 11 }} onClick={() => stop()}>
                Stop
              </button>
            </div>
          )}
          <div ref={endRef} />
        </section>

        {/* Starter Prompts when fresh */}
        {messages.length <= 1 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STARTER_PROMPTS.map(sp => (
              <button
                key={sp}
                type="button"
                className="btn btn-ghost"
                style={{ padding: '5px 11px', fontSize: 11.5 }}
                onClick={() => sendMessage(sp)}
              >
                {sp}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={e => {
            e.preventDefault();
            sendMessage();
          }}
          className="card"
          style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          {attachedImg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={attachedImg} alt="Preview" style={{ height: 48, borderRadius: 8, border: '1px solid var(--ly-color-border-default)' }} />
              <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => setAttachedImg(null)}>
                Remove Image
              </button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onAttachImage} />
            <button type="button" className="btn btn-ghost" style={{ padding: '9px 12px', fontSize: 12 }} onClick={() => fileRef.current?.click()}>
              Attach Photo
            </button>
            {lesson && <button type="button" className="btn btn-ghost" style={{ maxWidth: '40%', whiteSpace: 'normal', overflowWrap: 'anywhere' }}
              title="Remove lesson context" onClick={() => setLesson(null)}>Lesson · {lesson.topic} ×</button>}
            <input
              className="input"
              style={{ flex: 1, padding: '9px 12px', fontSize: 13.5, borderRadius: 10 }}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask any STEM derivation, algorithm, board exam problem, or upload homework..."
            />
            {busy ? (
              <button type="button" className="btn btn-ghost" onClick={() => stop()} style={{ padding: '9px 16px', fontSize: 13 }}>
                Stop
              </button>
            ) : (
              <button type="submit" className="btn btn-primary" style={{ padding: '9px 18px', fontSize: 13 }}>
                Send
              </button>
            )}
          </div>
        </form>
        </>
        )}
      </div>
    </div>
  );
}
