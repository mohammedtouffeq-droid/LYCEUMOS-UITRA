'use client';

import {useEffect, useRef, useState} from 'react';
import {api, apiBase} from '../../lib/api';
import {StatusBadge} from '../../lib/experience/StatusBadge';

type Msg = {who: 'ai' | 'me'; text: string; meta?: string; typing?: boolean; image?: string};
type Source = {title?: string; source?: string; score?: number; syllabus_id?: string};

const personas = [
  ['friendly_mentor', 'Friendly Mentor'],
  ['strict_exam_master', 'Strict Exam Master'],
  ['socratic_philosopher', 'Socratic Philosopher'],
];

const SUGGESTED_PROMPTS = [
  "Explain Euclid's division lemma with a step-by-step example",
  "How do balancing chemical equations work in CBSE Class 10?",
  "Explain Ohm's law and how resistance depends on wire dimensions",
  "What is the biological difference between aerobic and anaerobic respiration?",
];

function formatMathText(raw: string): string {
  if (!raw) return '';
  let text = raw;
  // Convert $$...$$ display math blocks
  text = text.replace(/\$\$(.*?)\$\$/gs, (_, math) => `\n${math.trim()}\n`);
  // Convert inline $...$ math
  text = text.replace(/\$(.*?)\$/g, (_, math) => math.trim());
  // Replace common LaTeX symbols with clean unicode
  text = text.replace(/\\le\b|\\leq\b/g, '≤');
  text = text.replace(/\\ge\b|\\geq\b/g, '≥');
  text = text.replace(/\\times\b/g, '×');
  text = text.replace(/\\pm\b/g, '±');
  text = text.replace(/\\neq\b/g, '≠');
  text = text.replace(/\\div\b/g, '÷');
  text = text.replace(/\\approx\b/g, '≈');
  text = text.replace(/\\pi\b/g, 'π');
  text = text.replace(/\\theta\b/g, 'θ');
  text = text.replace(/\\alpha\b/g, 'α');
  text = text.replace(/\\beta\b/g, 'β');
  text = text.replace(/\\sqrt\{([^}]+)\}/g, '√($1)');
  text = text.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)');
  text = text.replace(/\\cdot\b/g, '·');
  return text;
}

export default function Tutor() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      who: 'ai',
      text: "I am Lyceum AI Academic Tutor. I help you master global curriculum topics with step-by-step reasoning, mathematical verification, and Socratic scaffolding. What concept are we exploring today? You can also attach photos of textbook diagrams or handwritten questions!",
    },
  ]);
  const [text, setText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [geminiKey, setGeminiKey] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState<'basic' | 'intermediate' | 'advanced'>('intermediate');
  const [lang, setLang] = useState('English');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [persona, setPersona] = useState('friendly_mentor');
  const [sources, setSources] = useState<Source[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [pedagogy, setPedagogy] = useState<any>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const file = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const key = typeof window !== 'undefined' ? localStorage.getItem('lyceum_gemini_api_key') : null;
    if (key) setGeminiKey(key);
    api('/api/ai-tutor/health')
      .then(setStatus)
      .catch(() => setStatus({configured: false}));

    // Load persisted chat history
    try {
      const saved = localStorage.getItem('lyceum_tutor_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {}

    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
    // Persist messages to localStorage whenever they update (excluding active typing states)
    try {
      if (messages.length > 0 && !messages.some(m => m.typing)) {
        localStorage.setItem('lyceum_tutor_chat_history', JSON.stringify(messages.slice(-40)));
      }
    } catch {}
  }, [messages]);

  function clearHistory() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('lyceum_tutor_chat_history');
      }
    } catch {}
    setMessages([
      {
        who: 'ai',
        text: "History cleared! What concept or question would you like to explore now? Feel free to ask anything.",
      },
    ]);
  }

  async function send(customPrompt?: string) {
    const rawQ = (customPrompt || text).trim();
    if (!rawQ && !attachedImage) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const run = ++runRef.current;

    const currentImg = attachedImage;
    setAttachedImage(null);
    setText('');
    setBusy(true);
    setSources([]);
    setErrorNotice(null);

    setMessages((m) => [
      ...m,
      {who: 'me', text: rawQ || (currentImg ? 'Uploaded Question Photo' : ''), image: currentImg || undefined},
      {who: 'ai', text: '', typing: true}
    ]);

    const q = lang !== 'English' ? `[Please respond in ${lang}]: ${rawQ}` : rawQ;
    const token = typeof window !== 'undefined' ? localStorage.getItem('lyceum_token') : null;
    let guestId = typeof window !== 'undefined' ? localStorage.getItem('lyceum_guest_id') : null;
    if (!guestId && typeof window !== 'undefined') {
      guestId = 'guest_' + Math.random().toString(36).substring(2, 12);
      try { localStorage.setItem('lyceum_guest_id', guestId); } catch {}
    }
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Lyceum-Client': 'web',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    } else if (guestId) {
      headers['X-Lyceum-Guest-ID'] = guestId;
    }

    // If an image is attached, dispatch to multimodal vision endpoint
    if (currentImg) {
      try {
        const r = await fetch(`${apiBase()}/api/ai-tutor/vision`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            question: q || 'Analyze this educational diagram or problem photo and explain step-by-step.',
            image_base64: currentImg,
            persona,
            level,
            gemini_api_key: geminiKey || undefined,
          }),
        });
        if (!r.ok) {
          throw new Error('Tutor vision analysis failed');
        }
        const data = await r.json();
        setMessages((m) => {
          const copy = [...m];
          const last = copy[copy.length - 1];
          if (last && last.who === 'ai') {
            last.text = data.answer;
            last.typing = false;
          }
          return copy;
        });
        if (data.sources) setSources(data.sources);
      } catch (e: any) {
        setErrorNotice(e.message || 'Vision analysis failed');
      } finally {
        if (run === runRef.current) setBusy(false);
      }
      return;
    }

    try {
      const r = await fetch(`${apiBase()}/api/ai-tutor/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify({question: q, level, subject: subject || undefined, persona}),
        signal: controller.signal,
        credentials: 'include',
      });

      if (!r.ok) {
        let errJson: any = null;
        try { errJson = await r.json(); } catch {}
        const errorDetail = typeof errJson?.detail === 'string'
          ? errJson.detail
          : errJson?.detail?.message || errJson?.message;

        if (r.status === 429 || r.status === 400 || r.status === 422 || r.status === 403) {
          throw new Error(errorDetail || `Tutor request failed (${r.status})`);
        }

        // Fallback to /chat if stream returns error
        const chatRes = await api<any>('/api/ai-tutor/chat', {
          method: 'POST',
          body: JSON.stringify({question: q, level, subject: subject || undefined, persona}),
        });
        if (run === runRef.current && chatRes?.answer) {
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            if (last && last.who === 'ai') {
              last.text = chatRes.answer;
              last.typing = false;
            }
            return copy;
          });
          if (chatRes.sources) setSources(chatRes.sources);
          return;
        }
        throw new Error(errorDetail || 'Tutor service encountered a temporary response error.');
      }

      if (!r.body) throw new Error('Streaming response is unavailable in this environment.');

      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';

      const update = (patch: string, typing = false) =>
        setMessages((m) => {
          if (run !== runRef.current) return m;
          const idx = m.length - 1;
          if (idx < 0 || m[idx].who !== 'ai') return m;
          const copy = [...m];
          copy[idx] = {...copy[idx], text: patch, typing};
          return copy;
        });

      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, {stream: true});
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const event of events) {
          for (const line of event.split('\n')) {
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const data = JSON.parse(raw);
              if (typeof data.text === 'string') {
                answer += data.text;
                update(answer, false);
              }
              if (data.done) {
                setSources(data.sources || []);
              }
              if (data.clarification) {
                update(answer, false);
              }
            } catch {}
          }
        }
      }

      if (!answer.trim()) {
        try {
          const chatRes = await api<any>('/api/ai-tutor/chat', {
            method: 'POST',
            body: JSON.stringify({question: q, level, subject: subject || undefined, persona}),
          });
          if (chatRes?.answer) {
            answer = chatRes.answer;
            update(answer, false);
            if (chatRes.sources) setSources(chatRes.sources);
          }
        } catch {}
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        // Remove the empty placeholder bubble rather than polluting chat with raw technical error
        setMessages((m) => {
          const last = m[m.length - 1];
          if (last && last.who === 'ai' && !last.text) {
            return m.slice(0, -1);
          }
          return m;
        });
        setErrorNotice(e.message || 'AI Tutor is momentarily unavailable. Please retry in a few moments.');
      }
    } finally {
      if (run === runRef.current) setBusy(false);
    }
  }

  function stop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setMessages((m) => {
      const copy = [...m];
      const i = copy.length - 1;
      if (copy[i]?.who === 'ai' && copy[i].typing) {
        copy[i] = {...copy[i], text: copy[i].text || 'Generation stopped.', typing: false};
      }
      return copy;
    });
  }

  async function diagnose() {
    if (!text.trim()) return;
    setBusy(true);
    setErrorNotice(null);
    try {
      const r: any = await api('/api/ai-tutor/pedagogy/diagnose', {
        method: 'POST',
        body: JSON.stringify({question: topic || 'current concept', student_answer: text.trim()}),
      });
      setPedagogy(r.state);
      setMessages((m) => [
        ...m,
        {who: 'me', text: `Diagnostic check: ${text.trim()}`},
        {
          who: 'ai',
          text: `Pedagogical evaluation: ${r.diagnosis.category.replaceAll('_', ' ')}. ${r.diagnosis.evidence}`,
          meta: `Recommended: Hint ${r.recommended_hint.level}`,
        },
      ]);
      setText('');
    } catch (e: any) {
      setErrorNotice(e.message || 'Diagnostic assessment unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20}}>
      {/* Header Cockpit */}
      <section
        style={{
          padding: '24px 30px',
          borderRadius: 16,
          background: 'radial-gradient(ellipse at 80% 20%, rgba(99,102,241,0.18) 0%, rgba(10,14,26,0.92) 100%)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <span style={{fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8', letterSpacing: '0.1em'}}>
            CANONICAL INTELLIGENCE · SOCRATIC ACADEMIC TUTOR
          </span>
          <h1 style={{margin: '4px 0 6px 0', fontSize: '1.8rem', fontWeight: 800, color: '#f8fafc'}}>
            Lyceum AI Academic Mentor
          </h1>
          <p style={{margin: 0, fontSize: '0.88rem', color: '#94a3b8', maxWidth: 640}}>
            Grounded in 23 global curricula with Socratic step-by-step guidance, code execution, and verified math tools.
          </p>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6}}>
          <StatusBadge intent={status?.ai?.configured ? 'success' : 'accent'}>
            {status?.ai?.configured ? 'Hosted LLM Runtime Online' : 'Curriculum Academic Engine Active'}
          </StatusBadge>
          <span style={{fontSize: '0.75rem', color: '#64748b'}}>
            {status?.ai?.model || 'Self-hosted & Deterministic Fallback Enabled'}
          </span>
        </div>
      </section>

      {/* Dedicated Error Notice if any technical failure occurs */}
      {errorNotice && (
        <div
          role="alert"
          style={{
            padding: '12px 18px',
            borderRadius: 12,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#fca5a5',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span>{errorNotice}</span>
            {/limit|quota|characters|sign in|register/i.test(errorNotice) && (
              <a
                href="/login"
                style={{
                  color: '#93c5fd',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  fontSize: '0.84rem',
                }}
              >
                Sign In / Join Free →
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => setErrorNotice(null)}
            style={{background: 'transparent', border: 'none', color: '#fca5a5', cursor: 'pointer', fontWeight: 700}}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Grid: Chat vs Controls */}
      <div style={{display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(280px, 1fr)', gap: 20}}>
        {/* Left: Chat stream */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 16,
            background: 'rgba(15,20,35,0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            overflow: 'hidden',
            minHeight: 520,
          }}
        >
          {/* Difficulty Level Tabs & Language Selector */}
          <div
            style={{
              padding: '10px 18px',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              background: 'rgba(0,0,0,0.2)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap'}}>
              <span style={{fontSize: '0.75rem', color: '#94a3b8', marginRight: 2, fontWeight: 600}}>
                Depth:
              </span>
              {(['basic', 'intermediate', 'advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 20,
                    fontSize: '0.75rem',
                    fontWeight: level === lvl ? 700 : 500,
                    background: level === lvl ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.04)',
                    color: level === lvl ? '#c7d2fe' : '#94a3b8',
                    border: level === lvl ? '1px solid #6366f1' : '1px solid transparent',
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
              <span style={{fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600}}>
                🌍 Language:
              </span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                style={{
                  background: 'rgba(5,8,16,0.85)',
                  border: '1px solid rgba(99,102,241,0.3)',
                  color: '#e0e7ff',
                  borderRadius: 8,
                  padding: '4px 8px',
                  fontSize: '0.75rem',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="English">English 🇺🇸</option>
                <option value="Spanish">Español 🇪🇸</option>
                <option value="French">Français 🇫🇷</option>
                <option value="German">Deutsch 🇩🇪</option>
                <option value="Arabic">العربية 🇸🇦</option>
                <option value="Mandarin">中文 🇨🇳</option>
                <option value="Japanese">日本語 🇯🇵</option>
                <option value="Portuguese">Português 🇧🇷</option>
                <option value="Russian">Русский 🇷🇺</option>
                <option value="Hindi">हिन्दी 🇮🇳</option>
                <option value="Urdu">اردو 🇵🇰</option>
                <option value="Bengali">বাংলা 🇧🇩</option>
                <option value="Indonesian">Bahasa Indonesia 🇮🇩</option>
              </select>

              <button
                type="button"
                onClick={clearHistory}
                title="Clear chat conversation and start fresh"
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: '#fca5a5',
                  borderRadius: 8,
                  padding: '4px 10px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span>🗑️</span>
                <span>Clear Chat</span>
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div
            style={{
              flex: 1,
              padding: 20,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              maxHeight: 480,
            }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.who === 'me' ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  padding: '12px 16px',
                  borderRadius: 14,
                  background:
                    m.who === 'me'
                      ? 'linear-gradient(135deg, rgba(79,70,229,0.3) 0%, rgba(59,130,246,0.25) 100%)'
                      : 'rgba(255,255,255,0.04)',
                  border:
                    m.who === 'me'
                      ? '1px solid rgba(99,102,241,0.4)'
                      : '1px solid rgba(255,255,255,0.08)',
                  color: '#f8fafc',
                  fontSize: '0.92rem',
                  lineHeight: 1.6,
                }}
              >
                {m.image && (
                  <img
                    src={m.image}
                    alt="Problem attachment"
                    style={{maxWidth: '100%', maxHeight: 220, borderRadius: 8, marginBottom: 8, display: 'block'}}
                  />
                )}
                <div style={{whiteSpace: 'pre-wrap', lineHeight: 1.7}}>
                  {m.typing && busy && !m.text
                    ? 'Thinking… (Synthesizing verified pedagogical explanation)'
                    : formatMathText(m.text)}
                </div>
                {m.who === 'ai' && m.text && !m.typing && (
                  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)'}}>
                    <button
                      type="button"
                      onClick={() => {
                        const clean = formatMathText(m.text);
                        navigator.clipboard.writeText(clean);
                        setCopiedIdx(i);
                        setTimeout(() => setCopiedIdx(null), 2000);
                      }}
                      style={{
                        padding: '4px 10px',
                        background: copiedIdx === i ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                        border: `1px solid ${copiedIdx === i ? 'rgba(52, 211, 153, 0.5)' : 'rgba(255, 255, 255, 0.12)'}`,
                        borderRadius: 6,
                        color: copiedIdx === i ? '#34d399' : '#cbd5e1',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        transition: 'all 0.2s',
                      }}
                      title="Copy this explanation to clipboard"
                    >
                      {copiedIdx === i ? '✓ Copied!' : '📋 Copy Explanation'}
                    </button>
                    {m.meta && (
                      <span style={{fontSize: '0.72rem', color: '#818cf8', fontWeight: 600}}>
                        {m.meta}
                      </span>
                    )}
                  </div>
                )}
                {m.who !== 'ai' && m.meta && (
                  <div style={{marginTop: 6, fontSize: '0.72rem', color: '#818cf8', fontWeight: 600}}>
                    {m.meta}
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Sources Grounding Info */}
          {sources.length > 0 && (
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid rgba(255,255,255,0.06)',
                background: 'rgba(99,102,241,0.06)',
                fontSize: '0.78rem',
              }}
            >
              <span style={{fontWeight: 700, color: '#818cf8', textTransform: 'uppercase', fontSize: '0.7rem'}}>
                Curriculum Sources Grounded:
              </span>
              <div style={{display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4}}>
                {sources.map((s, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.04)',
                      color: '#cbd5e1',
                    }}
                  >
                    {s.title || s.source}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Suggested Starter Chips (Shown when fewer messages) */}
          {messages.length <= 2 && (
            <div style={{padding: '10px 16px', background: 'rgba(0,0,0,0.15)', display: 'flex', flexWrap: 'wrap', gap: 6}}>
              {SUGGESTED_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => send(prompt)}
                  disabled={busy}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    fontSize: '0.76rem',
                    background: 'rgba(255,255,255,0.04)',
                    color: '#94a3b8',
                    border: '1px solid rgba(255,255,255,0.06)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  ✦ {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Image Preview if attached */}
          {attachedImage && (
            <div style={{
              padding: '8px 16px',
              background: 'rgba(99,102,241,0.15)',
              borderTop: '1px solid rgba(99,102,241,0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}>
              <img src={attachedImage} alt="Attached preview" style={{width: 44, height: 44, objectFit: 'cover', borderRadius: 6}} />
              <div style={{flex: 1, fontSize: '0.8rem', color: '#c7d2fe'}}>
                Photo ready to send. Type a question or click Ask Tutor to analyze diagram.
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                style={{background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', fontWeight: 700}}
              >
                ✕
              </button>
            </div>
          )}

          {/* Input Bar */}
          <div
            style={{
              padding: 16,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              gap: 10,
              background: 'rgba(10,14,24,0.6)',
              alignItems: 'center',
            }}
          >
            <input
              type="file"
              ref={imageInputRef}
              accept="image/*"
              style={{display: 'none'}}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const reader = new FileReader();
                  reader.onload = (ev) => setAttachedImage(ev.target?.result as string);
                  reader.readAsDataURL(f);
                }
              }}
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Attach Textbook or Diagram Photo"
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: attachedImage ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                border: `1px solid ${attachedImage ? '#10b981' : 'rgba(255, 255, 255, 0.15)'}`,
                color: attachedImage ? '#34d399' : '#ffffff',
                cursor: 'pointer',
                fontSize: '1.1rem',
              }}
            >
              📷
            </button>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask the tutor to explain a topic, formula, or worked example…"
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: 10,
                background: 'rgba(5,8,16,0.7)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.9rem',
              }}
            />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                style={{
                  padding: '10px 18px',
                  borderRadius: 10,
                  background: 'rgba(239,68,68,0.2)',
                  color: '#f87171',
                  border: '1px solid rgba(239,68,68,0.4)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => send()}
                disabled={!text.trim() && !attachedImage}
                style={{
                  padding: '10px 22px',
                  borderRadius: 10,
                  background: text.trim() || attachedImage
                    ? 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)'
                    : 'rgba(255,255,255,0.05)',
                  color: text.trim() || attachedImage ? '#fff' : '#64748b',
                  border: 'none',
                  fontWeight: 700,
                  cursor: text.trim() || attachedImage ? 'pointer' : 'not-allowed',
                }}
              >
                Ask Tutor →
              </button>
            )}
          </div>
        </section>

        {/* Right: Tutor Control Panel */}
        <section
          style={{
            padding: 22,
            borderRadius: 16,
            background: 'rgba(15,20,35,0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div>
            <span style={{fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#818cf8'}}>
              PEDAGOGICAL CONTROL
            </span>
            <h3 style={{margin: '4px 0 12px 0', fontSize: '1.05rem', color: '#f8fafc'}}>
              Tutor Persona & Stance
            </h3>
            <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
              {personas.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPersona(id)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    textAlign: 'left',
                    fontSize: '0.84rem',
                    fontWeight: persona === id ? 700 : 500,
                    background: persona === id ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.03)',
                    color: persona === id ? '#c7d2fe' : '#94a3b8',
                    border: persona === id ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.06)',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 6}}>
              Target Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Mathematics, Science"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(5,8,16,0.7)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.85rem',
              }}
            />
          </div>

          <div>
            <label style={{display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 6}}>
              Focal Concept
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Real Numbers, Optics"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(5,8,16,0.7)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.85rem',
              }}
            />
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 10,
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
              <span style={{fontSize: '0.8rem', fontWeight: 700, color: '#38bdf8'}}>⚡ Google Gemini 3.5</span>
              <span style={{fontSize: '0.72rem', color: '#34d399', fontWeight: 600}}>● Online</span>
            </div>
            <p style={{fontSize: '0.72rem', color: '#94a3b8', margin: 0, lineHeight: 1.4}}>
              Connected to Lyceum backend AI engine. Responses match your question language automatically.
            </p>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: '0.78rem',
            }}
          >
            <div style={{display: 'flex', justifyContent: 'space-between', color: '#94a3b8'}}>
              <span>Multimodal Vision</span>
              <strong style={{color: '#34d399'}}>Active 📷</strong>
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', color: '#94a3b8'}}>
              <span>Socratic Scaffolding</span>
              <strong style={{color: '#34d399'}}>Active</strong>
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', color: '#94a3b8'}}>
              <span>Math & Code Verifier</span>
              <strong style={{color: '#34d399'}}>Enabled</strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
