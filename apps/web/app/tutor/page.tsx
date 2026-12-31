'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import LearningContextBar from '../../components/LearningContextBar';
import { addFlashcardToDeck, logStudyActivity, recordPracticeResult } from '../../lib/masteryStore';
import { buildContextHref, loadStudentProfile, type StudentProfile } from '../../lib/studentProfile';
import {
  checkDeterministicMathAnswer,
  generateGroundedTutorReply,
  TEACHING_MODES,
  type TeachingMode,
  type TutorLanguage,
} from '../../lib/tutorKnowledgeEngine';

interface TutorMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  sourceLabel?: string;
  grounded?: boolean;
  topicId?: string;
  mode?: TeachingMode;
  checkQuestion?: {
    prompt: string;
    expectedAnswer: string;
    hint: string;
    solution: string;
  };
  time: string;
}

interface TutorThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: TutorMessage[];
}

const THREADS_KEY = 'lyceum_tutor_threads_v27';
const SCRATCHPAD_KEY = 'lyceum_tutor_scratchpad_v4';
const BYOK_KEY_STORAGE = 'lyceum_tutor_byok_key_v1';
const BYOK_PROVIDER_STORAGE = 'lyceum_tutor_byok_provider_v1';

const QUICK_MATH_PROMPTS = [
  'Explain Matrices determinant and 2x2 inverse',
  'Solve x^2 - 5x + 6 = 0',
  'Find force for 500 g and 3 m/s^2',
  'Find pH for 10^-3 M NaOH at 25 C',
  'Calculate moles for molar mass 18 g/mol and mass 90 g',
];

function createWelcomeThread(): TutorThread {
  return {
    id: `th_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: 'New Study Session',
    updatedAt: new Date().toISOString(),
    messages: [
      {
        id: `welcome_${Date.now()}`,
        role: 'tutor',
        text:
          'Welcome to Lyceum AI Academic Tutor.\n\n' +
          'Ask any Math, Physics, or Chemistry problem right away (100% offline verified), or paste your free Gemini / Groq API key in the Live AI bar above to get full worldwide tutoring across every country board, entrance exam, and university subject.',
        sourceLabel: 'Lyceum Tutor · Ready',
        grounded: true,
        time: 'Ready',
      },
    ],
  };
}

function parseSseDataLine(rawData: string): {
  textDelta?: string;
  done?: boolean;
  live?: boolean;
  grounded?: boolean;
  testStream?: boolean;
  error?: string;
} | null {
  const data = rawData.trim();
  if (!data) return null;
  if (data === '[DONE]') return { done: true };
  if (data.startsWith('[ERROR]')) return { error: data.replace(/^\[ERROR\]\s*/, '') };
  if (data.startsWith('{') && data.endsWith('}')) {
    try {
      const parsed = JSON.parse(data);
      return {
        textDelta: typeof parsed.text === 'string' ? parsed.text : typeof parsed.token === 'string' ? parsed.token : undefined,
        done: Boolean(parsed.done),
        live: typeof parsed.live === 'boolean' ? parsed.live : undefined,
        grounded: typeof parsed.grounded === 'boolean' ? parsed.grounded : undefined,
        testStream: Boolean(parsed.testStream),
        error: typeof parsed.error === 'string' ? parsed.error : undefined,
      };
    } catch {
      return { textDelta: data };
    }
  }
  return { textDelta: data.replace(/\\n/g, '\n') };
}

export default function PersonalAiTutorPage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [threads, setThreads] = useState<TutorThread[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [threadSearch, setThreadSearch] = useState<string>('');

  const [mode, setMode] = useState<TeachingMode>('basics');
  const [language, setLanguage] = useState<TutorLanguage>('English');
  const [teachBack, setTeachBack] = useState(false);
  const [teachTopic, setTeachTopic] = useState('Newton Second Law & Kinetic Friction');
  const [explanation, setExplanation] = useState('');
  const [checkingExplanation, setCheckingExplanation] = useState(false);
  const [reflection, setReflection] = useState('');
  async function checkExplanation() {
    if (checkingExplanation || !teachTopic.trim() || !explanation.trim()) return;
    setCheckingExplanation(true);
    setReflection('');
    try {
      const res = await fetch('/api/tutor/feynman', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: teachTopic.trim(), explanation: explanation.trim(), offlineOnly: true }),
      });
      if (!res.ok) throw new Error('Unavailable');
      const result = await res.json();
      if (!Array.isArray(result.gaps)) throw new Error('Missing review');
      setReflection('Structure review · ' + (result.gaps.join(' ') ||
        'Your explanation includes the main structural cues. Check the science against your notes or with a teacher.'));
    } catch {
      setReflection('Could not check the explanation. Your draft is still here.');
    } finally {
      setCheckingExplanation(false);
    }
  }
  const [offlineOnly, setOfflineOnly] = useState<boolean>(true);
  const [byokKey, setByokKey] = useState<string>('');
  const [byokProvider, setByokProvider] = useState<'gemini' | 'groq' | 'openrouter'>('gemini');
  const [showKeyBox, setShowKeyBox] = useState<boolean>(false);
  const [streamEndpoint, setStreamEndpoint] = useState<'/api/ai-tutor/stream' | '/api/ai-tutor/test-stream'>(
    '/api/ai-tutor/stream'
  );

  useEffect(() => {
    try {
      const savedKey = localStorage.getItem(BYOK_KEY_STORAGE) || '';
      const savedProv = localStorage.getItem(BYOK_PROVIDER_STORAGE) as 'gemini' | 'groq' | 'openrouter' | null;
      if (savedProv && ['gemini', 'groq', 'openrouter'].includes(savedProv)) setByokProvider(savedProv);
      if (savedKey) {
        setByokKey(savedKey);
        setOfflineOnly(false);
      }
    } catch {}
  }, []);

  function saveByokKey(nextKey: string, nextProv: 'gemini' | 'groq' | 'openrouter') {
    const clean = nextKey.trim();
    setByokKey(clean);
    setByokProvider(nextProv);
    try {
      if (clean) {
        localStorage.setItem(BYOK_KEY_STORAGE, clean);
        localStorage.setItem(BYOK_PROVIDER_STORAGE, nextProv);
        setOfflineOnly(false);
      } else {
        localStorage.removeItem(BYOK_KEY_STORAGE);
        setOfflineOnly(true);
      }
    } catch {}
  }
  const [input, setInput] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef<number>(0);
  const userStoppedRef = useRef<boolean>(false);

  function stop() {
    userStoppedRef.current = true;
    activeRequestIdRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setBusy(false);
  }

  // Scratchpad & Answer Checker
  const [showScratchpad, setShowScratchpad] = useState<boolean>(true);
  const [scratchpad, setScratchpad] = useState<string>('');
  const [answerInputs, setAnswerInputs] = useState<Record<string, string>>({});
  const [answerResults, setAnswerResults] = useState<
    Record<string, { checked: boolean; correct: boolean; reason?: string; revisionScheduled?: boolean }>
  >({});
  const [showThreadsOnMobile, setShowThreadsOnMobile] = useState<boolean>(false);

  useEffect(() => {
    const p = loadStudentProfile();
    setProfile(p);
    if (p?.language && (['English', 'Hindi', 'Roman Hindi', 'Telugu'] as const).includes(p.language as TutorLanguage)) {
      setLanguage(p.language as TutorLanguage);
    }
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('mode') === 'feynman') {
        setTeachBack(true);
        const topic = sp.get('topic')?.trim();
        if (topic) setTeachTopic(topic.slice(0, 140));
      }
      if (sp.get('streamTest') === '1') {
        setOfflineOnly(false);
        setStreamEndpoint('/api/ai-tutor/test-stream');
      }
    }
    try {
      const savedPad = localStorage.getItem(SCRATCHPAD_KEY);
      if (savedPad) setScratchpad(savedPad);
    } catch {}
    try {
      const saved = localStorage.getItem(THREADS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setThreads(parsed);
          setActiveId(parsed[0].id);
          return;
        }
      }
    } catch {}
    const fresh = createWelcomeThread();
    setThreads([fresh]);
    setActiveId(fresh.id);
  }, []);

  useEffect(() => {
    if (threads.length === 0) return;
    try {
      localStorage.setItem(THREADS_KEY, JSON.stringify(threads.slice(0, 20)));
    } catch {}
  }, [threads]);

  useEffect(() => {
    try {
      localStorage.setItem(SCRATCHPAD_KEY, scratchpad);
    } catch {}
  }, [scratchpad]);

  const activeThread = useMemo(
    () => threads.find(t => t.id === activeId) || threads[0] || null,
    [threads, activeId]
  );

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some(m => m.text.toLowerCase().includes(q))
    );
  }, [threads, threadSearch]);

  function startNewThread() {
    stop();
    const fresh = createWelcomeThread();
    setThreads(prev => [fresh, ...prev]);
    setActiveId(fresh.id);
  }

  function deleteThread(id: string) {
    setThreads(prev => {
      const remaining = prev.filter(t => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createWelcomeThread();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) setActiveId(remaining[0].id);
      return remaining;
    });
  }

  function updateTutorMessageInThread(threadId: string, msgId: string, updater: (m: TutorMessage) => TutorMessage) {
    setThreads(prev =>
      prev.map(t => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          updatedAt: new Date().toISOString(),
          messages: t.messages.map(m => (m.id === msgId ? updater(m) : m)),
        };
      })
    );
  }

  async function sendQuestion(rawPrompt?: string, overrideMode?: TeachingMode) {
    const q = (rawPrompt ?? input).trim();
    if (!q || !activeThread) return;

    // Supersede any active request cleanly so old responses can never overwrite new ones.
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    userStoppedRef.current = false;
    const reqId = ++activeRequestIdRef.current;

    const useMode = overrideMode ?? mode;
    const threadId = activeThread.id;
    const prevUserMsgs = activeThread.messages.filter(m => m.role === 'user');
    const lastUserQuery = prevUserMsgs.length > 0 ? prevUserMsgs[prevUserMsgs.length - 1].text : undefined;

    setBusy(true);
    setInput('');

    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: TutorMessage = {
      id: `u_${Date.now()}_${reqId}`,
      role: 'user',
      text: q,
      time: nowLabel,
    };
    const tutorMsgId = `a_${Date.now() + 1}_${reqId}`;
    const curriculumLabel = profile ? `${profile.board} · ${profile.gradeOrYear}` : undefined;

    if (!offlineOnly) {
      // Append user message and a live streaming placeholder immediately
      const placeholderMsg: TutorMessage = {
        id: tutorMsgId,
        role: 'tutor',
        text: '',
        sourceLabel:
          streamEndpoint === '/api/ai-tutor/test-stream'
            ? 'Labelled Local Test Stream (Offline Demo · Streaming…)'
            : 'Backend Stream (Awaiting verified provider confirmation…)',
        grounded: false,
        mode: useMode,
        time: nowLabel,
      };
      setThreads(prev =>
        prev.map(t => {
          if (t.id !== threadId) return t;
          const nextTitle =
            t.title === 'New Study Session' ? q.slice(0, 42) + (q.length > 42 ? '…' : '') : t.title;
          return {
            ...t,
            title: nextTitle,
            updatedAt: new Date().toISOString(),
            messages: [...t.messages, userMsg, placeholderMsg],
          };
        })
      );

      const controller = new AbortController();
      abortRef.current = controller;
      let streamedText = '';
      let streamSucceeded = false;
      let confirmedLive = false;
      let confirmedGrounded = false;
      let isTestStream = streamEndpoint === '/api/ai-tutor/test-stream';

      try {
        const reqHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (byokKey.trim()) {
          reqHeaders['x-user-api-key'] = byokKey.trim();
          reqHeaders['x-user-provider'] = byokProvider;
        }
        const res = await fetch(streamEndpoint, {
          method: 'POST',
          headers: reqHeaders,
          body: JSON.stringify({
            question: q,
            message: q,
            teaching_mode: useMode,
            mode: useMode,
            language,
            curriculum: curriculumLabel || '',
            subject: profile?.subjects?.[0] || 'General',
            preferred_provider: byokKey.trim() ? byokProvider : undefined,
            level: useMode === 'basics' || useMode === 'simpler' ? 'basic' : 'intermediate',
            explain_level: useMode === 'basics' || useMode === 'simpler' ? 'basic' : 'intermediate',
          }),
          signal: controller.signal,
        });

        if (reqId !== activeRequestIdRef.current) return;

        if (res.ok && res.body) {
          if (res.headers.get('x-lyceum-test-stream') === 'true') {
            isTestStream = true;
          }
          if (res.headers.get('x-lyceum-live-provider')) {
            confirmedLive = true;
          }
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (reqId !== activeRequestIdRef.current) {
              try {
                await reader.cancel();
              } catch {}
              return;
            }
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const ev = parseSseDataLine(line.slice(5));
              if (!ev) continue;
              if (ev.testStream) isTestStream = true;
              if (ev.live === true) confirmedLive = true;
              if (ev.grounded === true) confirmedGrounded = true;
              if (ev.textDelta) {
                streamedText += ev.textDelta;
                const snapshot = streamedText;
                updateTutorMessageInThread(threadId, tutorMsgId, m => ({
                  ...m,
                  text: snapshot,
                }));
              }
            }
          }

          // Flush trailing buffer
          if (buffer.startsWith('data:')) {
            const ev = parseSseDataLine(buffer.slice(5));
            if (ev?.textDelta) streamedText += ev.textDelta;
            if (ev?.live === true) confirmedLive = true;
            if (ev?.grounded === true) confirmedGrounded = true;
          }

          if (reqId !== activeRequestIdRef.current) return;

          if (streamedText.trim().length > 0) {
            streamSucceeded = true;
            const finalLabel = isTestStream
              ? 'Labelled Local Test Stream (Offline Demo · Not a Live AI Provider)'
              : confirmedLive
                ? confirmedGrounded
                  ? 'Confirmed Live AI Provider (Grounded Stream)'
                  : 'Confirmed Live AI Provider (Stream)'
                : 'Backend Stream (Provider Status Unverified · Offline Safe)';
            updateTutorMessageInThread(threadId, tutorMsgId, m => ({
              ...m,
              text: streamedText.trim(),
              sourceLabel: finalLabel,
              grounded: confirmedGrounded,
            }));
          }
        }
      } catch (err: any) {
        const isAbort = err?.name === 'AbortError' || controller.signal.aborted;
        if (userStoppedRef.current || (isAbort && reqId !== activeRequestIdRef.current)) {
          // Stop was pressed or superseded by a newer request: NEVER trigger offline fallback!
          if (userStoppedRef.current) {
            updateTutorMessageInThread(threadId, tutorMsgId, m => ({
              ...m,
              text: streamedText.trim()
                ? `${streamedText.trim()}\n\n[Stopped by learner]`
                : 'Generation stopped by learner (no offline fallback triggered).',
              sourceLabel: 'Stream Cancelled by Learner · Stopped',
              grounded: false,
            }));
          }
          if (abortRef.current === controller) abortRef.current = null;
          setBusy(false);
          return;
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }

      if (reqId !== activeRequestIdRef.current || userStoppedRef.current) {
        return;
      }

      if (!streamSucceeded) {
        // Provider genuinely unavailable (not user-cancelled) -> fall back honestly to offline engine
        const grounded = generateGroundedTutorReply({
          query: q,
          mode: useMode,
          language,
          curriculumLabel,
          previousContext: lastUserQuery ? { lastTopicQuery: lastUserQuery } : undefined,
        });
        updateTutorMessageInThread(threadId, tutorMsgId, m => ({
          ...m,
          text: grounded.answer,
          sourceLabel: `${grounded.sourceLabel} (Live Stream Unavailable — Offline Fallback)`,
          grounded: grounded.grounded,
          topicId: grounded.topicId,
          checkQuestion: grounded.checkQuestion,
        }));
      }

      logStudyActivity('AI Tutor', `Studied (${useMode}): ${q.slice(0, 55)}`);
      if (reqId === activeRequestIdRef.current) setBusy(false);
      return;
    }

    // Reviewed offline mode (default, deterministic, zero paid APIs)
    const grounded = generateGroundedTutorReply({
      query: q,
      mode: useMode,
      language,
      curriculumLabel,
      previousContext: lastUserQuery ? { lastTopicQuery: lastUserQuery } : undefined,
    });
    const tutorMsg: TutorMessage = {
      id: tutorMsgId,
      role: 'tutor',
      text: grounded.answer,
      sourceLabel: grounded.sourceLabel,
      grounded: grounded.grounded,
      topicId: grounded.topicId,
      mode: useMode,
      checkQuestion: grounded.checkQuestion,
      time: nowLabel,
    };

    if (reqId !== activeRequestIdRef.current) return;

    setThreads(prev =>
      prev.map(t => {
        if (t.id !== threadId) return t;
        const nextTitle =
          t.title === 'New Study Session' ? q.slice(0, 42) + (q.length > 42 ? '…' : '') : t.title;
        return {
          ...t,
          title: nextTitle,
          updatedAt: new Date().toISOString(),
          messages: [...t.messages, userMsg, tutorMsg],
        };
      })
    );

    logStudyActivity('AI Tutor', `Studied (${useMode}): ${q.slice(0, 55)}`);
    setBusy(false);
  }

  function handleCheckAnswer(msg: TutorMessage) {
    if (!msg.checkQuestion) return;
    const raw = answerInputs[msg.id] || '';
    const res = checkDeterministicMathAnswer(msg.checkQuestion.expectedAnswer, raw);
    setAnswerResults(prev => ({
      ...prev,
      [msg.id]: { checked: true, correct: res.correct, reason: res.reason },
    }));
    recordPracticeResult('Mathematics', res.correct, res.correct ? undefined : msg.topicId || 'Tutor Check');
  }

  function handleScheduleRecoveryRevision(msg: TutorMessage) {
    if (!msg.checkQuestion) return;
    addFlashcardToDeck('Mathematics', msg.checkQuestion.prompt, msg.checkQuestion.solution);
    setAnswerResults(prev => ({
      ...prev,
      [msg.id]: { ...(prev[msg.id] || { checked: true, correct: false }), revisionScheduled: true },
    }));
    logStudyActivity('Flashcards', `Scheduled Tutor recovery revision card (${msg.topicId || 'Mathematics'})`);
  }

  const cardStyle: React.CSSProperties = {
    padding: '16px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
  };

  const btnStyle: React.CSSProperties = {
    padding: '9px 13px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-primary)',
    fontSize: '13.5px',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'none',
    minHeight: '40px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const primaryBtnStyle: React.CSSProperties = {
    ...btnStyle,
    border: '1px solid var(--text-primary)',
    background: 'var(--text-primary)',
    color: 'var(--bg-primary)',
  };

  const selectStyle: React.CSSProperties = {
    padding: '9px 11px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    fontSize: '13.5px',
    minHeight: '40px',
  };

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '1160px',
        margin: '0 auto',
        padding: '20px 16px 88px',
        display: 'grid',
        gap: '16px',
      }}
    >
      <LearningContextBar
        currentModule="tutor"
        onContextReady={ctx => {
          if (ctx.chapter || ctx.subject) {
            const topicLabel = ctx.chapter ? `${ctx.chapter} (${ctx.subject})` : ctx.subject;
            const currSuffix = ctx.curriculumLabel ? ` for ${ctx.curriculumLabel}` : '';
            setInput(prev =>
              prev.trim() ? prev : `Explain ${topicLabel}${currSuffix} step by step with a worked example.`
            );
          }
          if (ctx.language && (['English', 'Hindi', 'Roman Hindi', 'Telugu'] as const).includes(ctx.language as TutorLanguage)) {
            setLanguage(ctx.language as TutorLanguage);
          }
        }}
      />

      {/* Focused Header & Controls */}
      <header style={{ ...cardStyle, display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div>
            <p style={{ margin: '0 0 4px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Personal AI Tutor &amp; Grounded Learning Engine
            </p>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>Lyceum AI Academic Tutor</h1>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <button type="button" onClick={() => setShowThreadsOnMobile(p => !p)} style={btnStyle}>
              {showThreadsOnMobile ? 'Hide History' : 'Sessions'}
            </button>
            <button type="button" onClick={() => setShowScratchpad(p => !p)} data-testid="toggle-scratchpad-btn" style={btnStyle}>
              {showScratchpad ? 'Hide Scratchpad' : 'Show Scratchpad'}
            </button>
            <Link href={buildContextHref('/practice', { subject: 'Mathematics', chapter: 'Matrices' })} style={btnStyle}>
              Practice Arena
            </Link>
          </div>
        </div>

        {/* Teaching Modes + Language + Offline Safe Toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
            Mode:
            <select
              aria-label="Teaching mode"
              data-testid="tutor-mode-select"
              value={mode}
              onChange={e => setMode(e.target.value as TeachingMode)}
              style={selectStyle}
            >
              {TEACHING_MODES.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
            Language:
            <select
              aria-label="Tutor language"
              data-testid="tutor-language-select"
              value={language}
              onChange={e => setLanguage(e.target.value as TutorLanguage)}
              style={selectStyle}
            >
              {(['English', 'Hindi', 'Roman Hindi', 'Telugu'] as const).map(lang => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={offlineOnly}
              onChange={e => setOfflineOnly(e.target.checked)}
              data-testid="tutor-offline-toggle"
            />
            Offline STEM only
          </label>

          <button
            type="button"
            onClick={() => setShowKeyBox(prev => !prev)}
            style={{
              ...btnStyle,
              padding: '6px 12px',
              minHeight: '36px',
              fontSize: '12.5px',
              borderColor: byokKey ? '#22c55e' : 'var(--border)',
            }}
          >
            {byokKey ? `Live AI Connected (${byokProvider.toUpperCase()} · ••••${byokKey.slice(-4)})` : 'Connect Free Gemini / Groq Key'}
          </button>
        </div>

        {showKeyBox && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              alignItems: 'center',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              background: 'var(--bg-primary)',
            }}
          >
            <select
              aria-label="Live AI Provider"
              value={byokProvider}
              onChange={e => saveByokKey(byokKey, e.target.value as 'gemini' | 'groq' | 'openrouter')}
              style={selectStyle}
            >
              <option value="gemini">Google Gemini (Free Key)</option>
              <option value="groq">Groq Llama 3.3 (Free Key)</option>
              <option value="openrouter">OpenRouter (Free Models)</option>
            </select>
            <input
              type="password"
              value={byokKey}
              onChange={e => saveByokKey(e.target.value, byokProvider)}
              placeholder="Paste your free API key (stays in your browser only)"
              aria-label="Personal AI API Key"
              style={{ ...selectStyle, flex: '1 1 240px' }}
            />
            {byokKey && (
              <button type="button" onClick={() => saveByokKey('', byokProvider)} style={btnStyle}>
                Remove Key
              </button>
            )}
            <a
              href={byokProvider === 'groq' ? 'https://console.groq.com/keys' : byokProvider === 'openrouter' ? 'https://openrouter.ai/keys' : 'https://aistudio.google.com/apikey'}
              target="_blank"
              rel="noreferrer"
              style={{ ...btnStyle, fontSize: '12px' }}
            >
              Get Free Key ↗
            </a>
          </div>
        )}
      </header>

      {/* Main Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: showScratchpad ? 'repeat(auto-fit, minmax(290px, 1fr))' : 'minmax(0, 1fr)',
          gap: '14px',
          alignItems: 'start',
        }}
      >
        {showThreadsOnMobile && (
          <aside style={{ ...cardStyle, display: 'grid', gap: '10px' }} data-testid="tutor-threads-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '14px' }}>Conversations ({threads.length})</strong>
              <button type="button" onClick={startNewThread} data-testid="tutor-new-thread-btn" style={primaryBtnStyle}>
                + New
              </button>
            </div>
            <input
              type="search"
              value={threadSearch}
              onChange={e => setThreadSearch(e.target.value)}
              placeholder="Search conversations..."
              aria-label="Search conversations"
              data-testid="tutor-thread-search"
              style={selectStyle}
            />
            <div style={{ display: 'grid', gap: '6px' }}>
              {filteredThreads.map(t => (
                <div
                  key={t.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: t.id === activeThread?.id ? '1px solid var(--text-primary)' : '1px solid var(--border)',
                    background: 'var(--bg-primary)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(t.id)}
                    style={{ background: 'transparent', border: 0, color: 'var(--text-primary)', textAlign: 'left', fontSize: '13px', cursor: 'pointer', flex: 1 }}
                  >
                    {t.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteThread(t.id)}
                    aria-label={`Delete ${t.title}`}
                    data-testid={`delete-thread-${t.id}`}
                    style={{ background: 'transparent', border: 0, color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12.5px' }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Active Tutor Conversation */}
        <section style={{ ...cardStyle, display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {QUICK_MATH_PROMPTS.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => sendQuestion(p)}
                style={{ ...btnStyle, padding: '6px 10px', fontSize: '12.5px', fontWeight: 500, minHeight: '34px' }}
              >
                {p}
              </button>
            ))}
          </div>

          <div data-testid="tutor-messages" style={{ display: 'grid', gap: '10px', height: 'clamp(260px, 46vh, 520px)', alignContent: 'start', overflowY: 'auto', paddingRight: '4px' }}>
            {activeThread?.messages.map(msg => {
              const checkRes = answerResults[msg.id];
              return (
                <article
                  key={msg.id}
                  data-testid={`tutor-msg-${msg.role}`}
                  style={{
                    padding: '13px 15px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: msg.role === 'user' ? 'var(--bg-muted)' : 'var(--bg-primary)',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)' }}>
                    <strong>{msg.role === 'user' ? 'You' : 'Lyceum Tutor'}</strong>
                    <span>{msg.time}</span>
                  </div>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '14.5px', lineHeight: 1.6, color: 'var(--text-primary)' }}>
                    {msg.text || (busy ? 'Thinking…' : '')}
                  </pre>
                  {msg.sourceLabel && (
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>{msg.sourceLabel}</span>
                  )}

                  {msg.role === 'tutor' && msg.checkQuestion && (
                    <div
                      data-testid="tutor-answer-checker"
                      style={{
                        marginTop: '6px',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-elevated)',
                        display: 'grid',
                        gap: '8px',
                      }}
                    >
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>Quick Independent Check: {msg.checkQuestion.prompt}</div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          value={answerInputs[msg.id] || ''}
                          onChange={e => setAnswerInputs(prev => ({ ...prev, [msg.id]: e.target.value }))}
                          placeholder="Your answer..."
                          aria-label="Check your answer"
                          data-testid="tutor-check-input"
                          style={{ ...selectStyle, width: '180px' }}
                        />
                        <button type="button" onClick={() => handleCheckAnswer(msg)} data-testid="tutor-check-btn" style={primaryBtnStyle}>
                          Check Answer
                        </button>
                        <button
                          type="button"
                          onClick={() => sendQuestion(`Still stuck on ${msg.topicId}: explain prerequisite`, 'simpler')}
                          style={btnStyle}
                        >
                          Explain Simpler
                        </button>
                      </div>
                      {checkRes?.checked && (
                        <div role="status" data-testid="tutor-check-feedback" style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'grid', gap: '6px' }}>
                          <strong>
                            {checkRes.correct
                              ? `Verified correct! ${checkRes.reason || 'Independent understanding confirmed.'}`
                              : `Not yet (${checkRes.reason || 'Mismatch'}) — Hint: ${msg.checkQuestion.hint} | Solution: ${msg.checkQuestion.solution}`}
                          </strong>
                          {!checkRes.correct && (
                            <div>
                              <button
                                type="button"
                                onClick={() => handleScheduleRecoveryRevision(msg)}
                                data-testid="tutor-schedule-revision-btn"
                                style={btnStyle}
                              >
                                {checkRes.revisionScheduled ? 'Revision Card Scheduled' : 'Schedule Revision Flashcard'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              sendQuestion();
            }}
            style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
          >
            <input
              className="input"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about Math, Physics (with units), or Chemistry (moles, pH)..."
              aria-label="Ask the AI Tutor"
              data-testid="tutor-composer-input"
              style={{ ...selectStyle, flex: '1 1 220px', padding: '10px 12px', fontSize: '14px' }}
            />
            {busy && (
              <button type="button" onClick={() => stop()} data-testid="tutor-stop-btn" style={btnStyle}>
                Stop · Thinking…
              </button>
            )}
            <button type="submit" data-testid="tutor-send-btn" style={primaryBtnStyle}>
              Ask Tutor
            </button>
          </form>
          <button type="button" aria-expanded={teachBack} style={btnStyle} onClick={() => setTeachBack(open => !open)}>
            Feynman teach-back
          </button>
          {teachBack && <section style={{ display: 'grid', gap: 10 }}>
            <strong>Explain it to a classmate</strong>
            <small>Checks writing structure using the local server. It cannot confirm factual accuracy or award marks.</small>
            <input aria-label="Teach-back topic" value={teachTopic} maxLength={140} style={selectStyle}
              disabled={checkingExplanation} onChange={e => { setTeachTopic(e.target.value); setReflection(''); }} />
            <textarea aria-label="Teach-back explanation" value={explanation} rows={5} maxLength={3000}
              style={{ ...selectStyle, width: '100%' }} placeholder="Explain the idea, why it works and one example."
              disabled={checkingExplanation} onChange={e => { setExplanation(e.target.value); setReflection(''); }} />
            <button type="button" style={primaryBtnStyle} onClick={checkExplanation}
              disabled={checkingExplanation || !teachTopic.trim() || !explanation.trim()}>
              {checkingExplanation ? 'Checking…' : 'Evaluate explanation'}
            </button>
            <div role="status">{reflection}</div>
          </section>}
        </section>

        {showScratchpad && (
          <aside style={{ ...cardStyle, display: 'grid', gap: '8px' }} data-testid="tutor-scratchpad-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '14px' }}>Math Scratchpad (Saved on Device)</strong>
              <button type="button" onClick={() => setScratchpad('')} style={{ ...btnStyle, padding: '4px 10px', fontSize: '12px', minHeight: '32px' }}>
                Clear
              </button>
            </div>
            <textarea
              value={scratchpad}
              onChange={e => setScratchpad(e.target.value)}
              rows={10}
              placeholder="Work out steps here, e.g.:\n|A| = (2)(3) - (1)(5) = 1\nadj(A) = [[3, -1], [-5, 2]]"
              aria-label="Math scratchpad"
              data-testid="tutor-scratchpad"
              style={{ ...selectStyle, width: '100%', fontFamily: 'var(--font-mono, monospace)', lineHeight: 1.55, resize: 'vertical' }}
            />
          </aside>
        )}
      </div>
    </main>
  );
}
