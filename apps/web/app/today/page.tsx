'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface TodayData {
  promise: string;
  daily_minutes_plan: number;
  weekly_goal_days: number;
  active_days_this_week: number;
  rest_days_allowed: boolean;
  opt_in_league: boolean;
  low_data_mode: boolean;
  dyslexia_font: boolean;
  main_mission: { kind: string; title: string; why: string; href: string; estimated_minutes: number };
  open_galti_count: number;
  unlocked_areas: number;
  total_areas: number;
  due_defend_count: number;
}

interface GaltiEntry {
  id: number;
  subject: string;
  chapter: string;
  question_text: string;
  wrong_step: string;
  misconception_tag: string;
  correct_rule: string;
  retest_prompt: string;
  mastered_independently: number;
  retest_attempts: number;
}

export default function TodayBlueprintPage() {
  const [today, setToday] = useState<TodayData | null>(null);
  const [galti, setGalti] = useState<GaltiEntry[]>([]);
  const [authError, setAuthError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // New Galti form
  const [subject, setSubject] = useState('Mathematics');
  const [chapter, setChapter] = useState('Matrices');
  const [questionText, setQuestionText] = useState('');
  const [wrongStep, setWrongStep] = useState('');
  const [misconception, setMisconception] = useState('');
  const [correctRule, setCorrectRule] = useState('');
  const [retestPrompt, setRetestPrompt] = useState('');
  const [retestExpected, setRetestExpected] = useState('');

  // Inline independent retest answers
  const [retestInputs, setRetestInputs] = useState<Record<number, string>>({});

  async function api<T>(path: string, method: 'GET' | 'POST' = 'GET', body?: object): Promise<T> {
    const res = await fetch('/api/tier3/blueprint/' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) setAuthError(data.detail || 'Sign in at /school to load your personal Today plan.');
      throw new Error(data.detail || 'Request failed.');
    }
    setAuthError('');
    return data as T;
  }

  async function refresh() {
    try {
      const [t, g] = await Promise.all([
        api<TodayData>('today'),
        api<{ entries: GaltiEntry[] }>('galti'),
      ]);
      setToday(t);
      setGalti(g.entries);
    } catch {}
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function savePrefs(patch: Partial<{ daily_minutes_plan: number; opt_in_league: boolean; low_data_mode: boolean; dyslexia_font: boolean }>) {
    if (!today) return;
    setStatusMsg('');
    try {
      await api('prefs', 'POST', {
        daily_minutes_plan: patch.daily_minutes_plan ?? today.daily_minutes_plan,
        weekly_goal_days: today.weekly_goal_days,
        opt_in_league: patch.opt_in_league ?? today.opt_in_league,
        low_data_mode: patch.low_data_mode ?? today.low_data_mode,
        dyslexia_font: patch.dyslexia_font ?? today.dyslexia_font,
      });
      setStatusMsg('Daily plan & accessibility settings saved.');
      await refresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not update settings.');
    }
  }

  async function handleAddGalti(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg('');
    try {
      await api('galti', 'POST', {
        subject,
        chapter,
        question_text: questionText,
        wrong_step: wrongStep,
        misconception_tag: misconception,
        correct_rule: correctRule,
        retest_prompt: retestPrompt,
        retest_expected: retestExpected,
      });
      setQuestionText('');
      setWrongStep('');
      setMisconception('');
      setCorrectRule('');
      setRetestPrompt('');
      setRetestExpected('');
      setStatusMsg('Mistake saved to Galti Notebook. Pass the no-help retest to master it!');
      await refresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not save mistake.');
    }
  }

  async function handleRetest(id: number) {
    const ans = (retestInputs[id] || '').trim();
    if (!ans) return;
    setStatusMsg('');
    try {
      const res = await api<{ correct: boolean; feedback: string }>(`galti/${id}/retest`, 'POST', {
        answer: ans,
        used_hint: false,
      });
      setStatusMsg(res.feedback);
      await refresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Retest failed.');
    }
  }

  const card: React.CSSProperties = {
    padding: '18px',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    display: 'grid',
    gap: '10px',
  };

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '920px',
        margin: '0 auto',
        padding: '24px 16px 72px',
        display: 'grid',
        gap: '16px',
        letterSpacing: today?.dyslexia_font ? '0.04em' : undefined,
        lineHeight: today?.dyslexia_font ? 1.75 : undefined,
      }}
    >
      <header style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Today Screen · Student First · Low-Data Ready
            </span>
            <h1 style={{ margin: '4px 0 0', fontSize: '26px' }}>Aaj Kya Padhna Hai</h1>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link href="/knowledge-world" style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', fontSize: '13px', fontWeight: 600 }}>
              Knowledge World Map
            </Link>
            <Link href="/school" style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', fontSize: '13px', fontWeight: 600 }}>
              My School
            </Link>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)' }}>
          Wada ek line mein: <strong>Aaj kya padhna hai, kahan galti ho rahi hai, aur ab kitna aata hai.</strong>
        </p>
      </header>

      {authError && (
        <section role="alert" style={card}>
          <strong>Sign In Required:</strong> {authError} <Link href="/school">Sign in at /school →</Link>
        </section>
      )}
      {statusMsg && <div role="status" style={card}>{statusMsg}</div>}

      {today && (
        <>
          <section style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  AAJ KA 1 MAIN KAAM ({today.main_mission.estimated_minutes} MIN)
                </div>
                <h2 style={{ margin: '4px 0', fontSize: '20px' }}>{today.main_mission.title}</h2>
                <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>{today.main_mission.why}</p>
              </div>
              <Link href={today.main_mission.href} style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid var(--text-primary)', fontWeight: 700, textDecoration: 'none', color: 'inherit' }}>
                Start Mission →
              </Link>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '10px', fontSize: '13px' }}>
              <strong>Daily Plan:</strong>
              {[10, 20, 45].map((m) => (
                <button key={m} type="button" aria-pressed={today.daily_minutes_plan === m} onClick={() => void savePrefs({ daily_minutes_plan: m })}>
                  {m} min
                </button>
              ))}
              <button type="button" aria-pressed={today.low_data_mode} onClick={() => void savePrefs({ low_data_mode: !today.low_data_mode })}>
                Low-Data: {today.low_data_mode ? 'ON' : 'OFF'}
              </button>
              <button type="button" aria-pressed={today.dyslexia_font} onClick={() => void savePrefs({ dyslexia_font: !today.dyslexia_font })}>
                Dyslexia Spacing: {today.dyslexia_font ? 'ON' : 'OFF'}
              </button>
              <button type="button" aria-pressed={today.opt_in_league} onClick={() => void savePrefs({ opt_in_league: !today.opt_in_league })}>
                Opt-In League: {today.opt_in_league ? 'ON' : 'OFF'}
              </button>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Weekly Goal: {today.active_days_this_week}/{today.weekly_goal_days} days (rest days allowed · no streak panic) · Knowledge World: {today.unlocked_areas}/{today.total_areas} areas unlocked · Open mistakes: {today.open_galti_count}
            </div>
          </section>

          <section id="galti-notebook" style={card}>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Galti Notebook (Har Galti, Uska Step, Aur Dobara Bina Help Ka Test)</h2>
            <form onSubmit={handleAddGalti} style={{ display: 'grid', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input aria-label="Galti subject" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="Subject" style={{ flex: '1 1 130px', padding: '8px' }} />
                <input aria-label="Galti chapter" value={chapter} onChange={(e) => setChapter(e.target.value)} required placeholder="Chapter" style={{ flex: '1 1 150px', padding: '8px' }} />
                <input aria-label="Misconception tag" value={misconception} onChange={(e) => setMisconception(e.target.value)} required placeholder="Misconception (e.g. Sign error in ad - bc)" style={{ flex: '2 1 200px', padding: '8px' }} />
              </div>
              <input aria-label="Original question" value={questionText} onChange={(e) => setQuestionText(e.target.value)} required placeholder="Question where mistake happened" style={{ padding: '8px' }} />
              <input aria-label="Wrong step" value={wrongStep} onChange={(e) => setWrongStep(e.target.value)} required placeholder="Exact wrong step you made" style={{ padding: '8px' }} />
              <input aria-label="Correct rule" value={correctRule} onChange={(e) => setCorrectRule(e.target.value)} required placeholder="Correct rule to remember" style={{ padding: '8px' }} />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input aria-label="Retest question" value={retestPrompt} onChange={(e) => setRetestPrompt(e.target.value)} required placeholder="Fresh no-help retest question" style={{ flex: '2 1 240px', padding: '8px' }} />
                <input aria-label="Expected retest answer" value={retestExpected} onChange={(e) => setRetestExpected(e.target.value)} required placeholder="Expected answer" style={{ flex: '1 1 120px', padding: '8px' }} />
              </div>
              <button type="submit" style={{ justifySelf: 'start', padding: '8px 14px', fontWeight: 600 }}>Log Mistake to Galti Notebook</button>
            </form>

            {galti.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>No mistakes logged yet. Every mistake you fix independently builds real exam confidence.</p>
            ) : (
              galti.map((item) => (
                <article key={item.id} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', display: 'grid', gap: '6px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {item.subject} · {item.chapter} · <strong>{item.misconception_tag}</strong> · {item.mastered_independently ? 'MASTERED INDEPENDENTLY' : 'NEEDS NO-HELP RETEST'}
                  </div>
                  <div><strong>Wrong step:</strong> {item.wrong_step}</div>
                  <div><strong>Correct rule:</strong> {item.correct_rule}</div>
                  {!item.mastered_independently && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{ fontSize: '13px' }}><strong>Retest:</strong> {item.retest_prompt}</span>
                      <input
                        aria-label={`Retest answer ${item.id}`}
                        value={retestInputs[item.id] || ''}
                        onChange={(e) => setRetestInputs((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder="Solve without hints..."
                        style={{ padding: '7px 10px' }}
                      />
                      <button type="button" onClick={() => void handleRetest(item.id)}>Verify No-Help Retest</button>
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        </>
      )}
    </main>
  );
}
