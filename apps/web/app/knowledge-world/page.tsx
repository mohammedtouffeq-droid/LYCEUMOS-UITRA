'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface WorldArea {
  chapter_id: string;
  continent: string;
  area_name: string;
  boss_prompt: string;
  defend_prompt: string;
  unlocked: boolean;
  boss_passed: boolean;
  defend_due_at: string | null;
  defend_passed_count: number;
  earned_coins: number;
}

export default function KnowledgeWorldPage() {
  const [areas, setAreas] = useState<WorldArea[]>([]);
  const [coins, setCoins] = useState(0);
  const [authError, setAuthError] = useState('');
  const [notice, setNotice] = useState('');
  const [bossInputs, setBossInputs] = useState<Record<string, string>>({});
  const [defendInputs, setDefendInputs] = useState<Record<string, string>>({});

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
      if (res.status === 401) setAuthError(data.detail || 'Sign in at /school to enter Knowledge World.');
      throw new Error(data.detail || 'Request failed.');
    }
    setAuthError('');
    return data as T;
  }

  async function loadWorld() {
    try {
      const data = await api<{ areas: WorldArea[]; total_earned_coins: number }>('world');
      setAreas(data.areas);
      setCoins(data.total_earned_coins);
    } catch {}
  }

  useEffect(() => {
    void loadWorld();
  }, []);

  async function handleBoss(chapterId: string) {
    const answer = (bossInputs[chapterId] || '').trim();
    if (!answer) return;
    setNotice('');
    try {
      const res = await api<{ passed: boolean; area_unlocked?: string; earned_coins_delta?: number; message?: string }>(
        'world/boss-attempt',
        'POST',
        { chapter_id: chapterId, answer, used_hint: false }
      );
      setNotice(
        res.passed
          ? `Boss Battle Cleared! Unlocked ${res.area_unlocked} (+${res.earned_coins_delta} earned coins). 2-day Defend challenge scheduled.`
          : res.message || 'Not cleared yet — review and retry without hints.'
      );
      await loadWorld();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Boss attempt failed.');
    }
  }

  async function handleDefend(chapterId: string) {
    const answer = (defendInputs[chapterId] || '').trim();
    if (!answer) return;
    setNotice('');
    try {
      const res = await api<{ defended: boolean; earned_coins_delta?: number; message?: string }>(
        'world/defend',
        'POST',
        { chapter_id: chapterId, answer, used_hint: false }
      );
      setNotice(res.defended ? `Territory Defended! (+${res.earned_coins_delta} earned coins)` : res.message || 'Defend missed.');
      await loadWorld();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Defend attempt failed.');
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
    <main id="main-content" style={{ maxWidth: '980px', margin: '0 auto', padding: '24px 16px 72px', display: 'grid', gap: '16px' }}>
      <header style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              Knowledge World · Zero Loot Boxes · Earned Mastery Coins Only
            </span>
            <h1 style={{ margin: '4px 0 0', fontSize: '26px' }}>Skill Map &amp; No-Hint Boss Battles</h1>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <strong data-testid="world-earned-coins">Earned Coins: {coins}</strong>
            <Link href="/today">← Today Plan</Link>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-muted)' }}>
          Har subject ek continent hai, har chapter ek shehar. Area sirf bina hint Boss Battle clear karne par khulta hai — 2 din baad Defend challenge yaad pakki karta hai.
        </p>
      </header>

      {authError && (
        <section role="alert" style={card}>
          <strong>Sign In Required:</strong> {authError} <Link href="/school">Sign in at /school →</Link>
        </section>
      )}
      {notice && <div role="status" style={card}>{notice}</div>}

      <div style={{ display: 'grid', gap: '14px' }}>
        {areas.map((a) => (
          <article key={a.chapter_id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {a.continent} · {a.unlocked ? 'UNLOCKED' : 'LOCKED'} · Defends passed: {a.defend_passed_count}
                </span>
                <h2 style={{ margin: '2px 0 0', fontSize: '18px' }}>{a.area_name}</h2>
              </div>
              <Link href={`/learn/${a.chapter_id}`} style={{ fontSize: '13px', fontWeight: 600 }}>
                Practice Chapter →
              </Link>
            </div>

            {!a.boss_passed ? (
              <div style={{ display: 'grid', gap: '8px' }}>
                <div style={{ fontSize: '14px' }}><strong>{a.boss_prompt}</strong></div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    aria-label={`Boss answer for ${a.area_name}`}
                    value={bossInputs[a.chapter_id] || ''}
                    onChange={(e) => setBossInputs((p) => ({ ...p, [a.chapter_id]: e.target.value }))}
                    placeholder="Enter exact answer (no hints)..."
                    style={{ flex: '1 1 220px', padding: '8px 10px' }}
                  />
                  <button type="button" onClick={() => void handleBoss(a.chapter_id)}>
                    Challenge Boss ({a.area_name})
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Territory Unlocked! Next 2-day Defend check: {a.defend_due_at ? new Date(a.defend_due_at).toLocaleDateString() : 'Ready'}
                </div>
                <div style={{ fontSize: '14px' }}><strong>{a.defend_prompt}</strong></div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    aria-label={`Defend answer for ${a.area_name}`}
                    value={defendInputs[a.chapter_id] || ''}
                    onChange={(e) => setDefendInputs((p) => ({ ...p, [a.chapter_id]: e.target.value }))}
                    placeholder="Defend independently..."
                    style={{ flex: '1 1 220px', padding: '8px 10px' }}
                  />
                  <button type="button" onClick={() => void handleDefend(a.chapter_id)}>
                    Defend {a.area_name}
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
