'use client';

import React, {useEffect, useRef, useState} from 'react';
import Link from 'next/link';

interface ChatMsg {
  id: string;
  role: 'ai' | 'user';
  text: string;
  image?: string;
  provider?: string;
  time: string;
}

const SUGGESTIONS = [
  "Explain Newton's laws of motion with one real-world numerical problem",
  'Derive the quadratic formula step by step and solve x^2 - 5x + 6 = 0',
  'Explain Big-O time complexity of Binary Search vs Linear Search',
  'Compare mitosis and meiosis in a clear revision summary',
];

const PERSONAS = [
  ['academic_mentor', 'Academic Mentor'],
  ['exam_master', 'Exam Master'],
  ['socratic_guide', 'Socratic Guide'],
];

const LANGUAGES = ['English', 'Hindi', 'Hinglish', 'Telugu'];

function cleanMath(raw: string): string {
  return String(raw || '')
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => `\n${m.trim()}\n`)
    .replace(/\$([^$]+)\$/g, (_, m) => m.trim())
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\leq?\b/g, '≤')
    .replace(/\\geq?\b/g, '≥')
    .replace(/\\neq\b/g, '≠')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)');
}

const STORAGE_KEY = 'lyceum_tutor_v26_history';

export default function TutorPage() {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'ai',
      text: 'Welcome to Lyceum AI Academic Tutor. Ask any question across Physics, Mathematics, Computer Science, Chemistry, or Biology — or attach a photo of a problem for step-by-step guidance.',
      provider: 'Lyceum Tutor',
      time: '',
    },
  ]);
  const [input, setInput] = useState('');
  const [persona, setPersona] = useState('academic_mentor');
  const [language, setLanguage] = useState('English');
  const [level, setLevel] = useState<'basic' | 'intermediate' | 'advanced'>('intermediate');
  const [attachedImg, setAttachedImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed);
      }
      const gk = localStorage.getItem('lyceum_gemini_api_key');
      const gr = localStorage.getItem('lyceum_groq_api_key');
      setHasKey(Boolean(gk || gr));
    } catch {}
  }, []);

  useEffect(() => {
    if (messages.length > 1) {
      endRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }
    try {
      if (messages.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-50)));
    } catch {}
  }, [messages]);

  function onAttachImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setAttachedImg(String(reader.result || ''));
    reader.readAsDataURL(f);
    e.target.value = '';
  }

  async function sendMessage(customText?: string) {
    const prompt = (customText || input).trim();
    if ((!prompt && !attachedImg) || busy) return;

    const now = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    const imgToSend = attachedImg;
    setInput('');
    setAttachedImg(null);
    setBusy(true);

    const userMsg: ChatMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: prompt || 'Analyze this attached study image step by step.',
      image: imgToSend || undefined,
      time: now,
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}

      const historyPayload = messages.slice(-8).map(m => ({role: m.role === 'user' ? 'user' : 'assistant', content: m.text}));
      const resp = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: userMsg.text,
          persona,
          language,
          level,
          image: imgToSend || undefined,
          history: historyPayload,
        }),
      });
      const data = await resp.json();
      const replyText = cleanMath(data.reply || data.answer || data.message || 'Unable to generate response. Please try again.');
      setMessages(prev => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'ai',
          text: replyText,
          provider: data.provider || 'Lyceum Academic Engine',
          time: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
        },
      ]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'ai',
          text: `Connection issue: ${err?.message || 'Please check your network and retry.'}`,
          provider: 'System',
          time: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function clearChat() {
    const fresh: ChatMsg[] = [
      {
        id: 'welcome',
        role: 'ai',
        text: 'Conversation cleared. What topic or numerical problem would you like to solve next?',
        provider: 'Lyceum Tutor',
        time: '',
      },
    ];
    setMessages(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1020, margin: '0 auto'}}>
      {/* Controls Bar */}
      <section className="card" style={{padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center'}}>
          <select aria-label="Tutor Persona" className="select" value={persona} onChange={e => setPersona(e.target.value)} style={{width: 'auto', padding: '6px 12px', fontSize: 12, borderRadius: 999}}>
            {PERSONAS.map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
          <select aria-label="Response Language" className="select" value={language} onChange={e => setLanguage(e.target.value)} style={{width: 'auto', padding: '6px 12px', fontSize: 12, borderRadius: 999}}>
            {LANGUAGES.map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select aria-label="Explanation Depth" className="select" value={level} onChange={e => setLevel(e.target.value as any)} style={{width: 'auto', padding: '6px 12px', fontSize: 12, borderRadius: 999}}>
            <option value="basic">Foundations</option>
            <option value="intermediate">Standard</option>
            <option value="advanced">Olympiad / Deep</option>
          </select>
        </div>

        <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
          <Link href="/settings" className="btn btn-ghost" style={{padding: '6px 12px', fontSize: 12, textDecoration: 'none'}}>
            {hasKey ? 'Personal AI Key Active' : 'Connect Free AI Key'}
          </Link>
          <button type="button" className="btn btn-ghost" style={{padding: '6px 12px', fontSize: 12}} onClick={clearChat}>
            Clear Chat
          </button>
        </div>
      </section>

      {/* Conversation Surface */}
      <section
        className="card"
        style={{
          padding: 20,
          minHeight: '58vh',
          maxHeight: '66vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {messages.map(m => (
          <div
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              padding: '13px 16px',
              borderRadius: 14,
              border: '1px solid var(--ly-color-border-default)',
              background: m.role === 'user' ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
            }}
          >
            {m.image && (
              <img
                src={m.image}
                alt="Attached study diagram"
                style={{maxWidth: 260, maxHeight: 180, borderRadius: 8, marginBottom: 8, display: 'block', border: '1px solid var(--ly-color-border-default)'}}
              />
            )}
            <div style={{whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.65, color: 'var(--ly-color-text-primary)'}}>
              {m.text}
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 8, fontSize: 11, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)'}}>
              <span>{m.role === 'user' ? 'You' : m.provider || 'Lyceum Tutor'}{m.time ? ` · ${m.time}` : ''}</span>
              {m.role === 'ai' && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(m.text);
                    setCopiedId(m.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  style={{background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', fontSize: 11}}
                >
                  {copiedId === m.id ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div style={{alignSelf: 'flex-start', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--ly-color-border-default)', fontSize: 13, color: 'var(--ly-color-text-muted)'}}>
            Reasoning step by step...
          </div>
        )}
        <div ref={endRef} />
      </section>

      {/* Suggestions */}
      {messages.length <= 2 && (
        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
          {SUGGESTIONS.map(s => (
            <button key={s} type="button" className="btn btn-ghost" style={{padding: '7px 12px', fontSize: 12, textAlign: 'left'}} onClick={() => sendMessage(s)}>
              {s}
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
        style={{padding: 12, display: 'flex', flexDirection: 'column', gap: 8}}
      >
        {attachedImg && (
          <div style={{display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--ly-color-text-secondary)'}}>
            <span>Image attached for analysis</span>
            <button type="button" className="btn btn-ghost" style={{padding: '2px 8px', fontSize: 11}} onClick={() => setAttachedImg(null)}>
              Remove
            </button>
          </div>
        )}
        <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
          <input ref={fileRef} type="file" accept="image/*" onChange={onAttachImage} style={{display: 'none'}} />
          <button type="button" className="btn btn-ghost" style={{padding: '9px 12px', fontSize: 12}} onClick={() => fileRef.current?.click()}>
            Attach Photo
          </button>
          <input
            type="text"
            className="input"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask any academic question, paste a math problem, or request a step-by-step derivation..."
            style={{flex: 1, padding: '10px 14px', fontSize: 13.5}}
          />
          <button type="submit" disabled={busy} className="btn btn-primary" style={{padding: '10px 20px', fontSize: 13}}>
            {busy ? 'Sending' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  );
}
