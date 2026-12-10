'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { WORLD_SYLLABUS_ATLAS } from '../../lib/globalSyllabusAtlas';
import { DEFAULT_NAV_GROUPS } from '../../lib/shell/AppSidebar';

export default function UniversalSearchPage() {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'studios' | 'boards' | 'api'>('all');
  const [apiResults, setApiResults] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const allStudios = useMemo(
    () =>
      DEFAULT_NAV_GROUPS.flatMap(g =>
        g.items.map(item => ({
          title: item.labelOverride || item.href,
          group: g.labelOverride || g.id,
          href: item.href,
        }))
      ),
    []
  );

  const q = query.trim().toLowerCase();

  const matchingStudios = useMemo(
    () => (q ? allStudios.filter(s => `${s.title} ${s.group} ${s.href}`.toLowerCase().includes(q)) : allStudios),
    [allStudios, q]
  );

  const matchingBoards = useMemo(
    () =>
      q
        ? WORLD_SYLLABUS_ATLAS.filter(b =>
            `${b.country} ${b.boardName} ${b.region} ${b.officialExam}`.toLowerCase().includes(q)
          )
        : WORLD_SYLLABUS_ATLAS.slice(0, 8),
    [q]
  );

  async function runLectureApiSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    try {
      const resp = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      const data = await resp.json();
      setApiResults(Array.isArray(data?.results) ? data.results : []);
    } catch {
      setApiResults([]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          UNIVERSAL PRO SEARCH · STUDIOS, 33 WORLD BOARDS &amp; 1,489 LECTURES
        </div>
        <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: 0, lineHeight: 1.15 }}>
          Search Anything Across Lyceum OS Instantly.
        </h1>
        <form onSubmit={runLectureApiSearch} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            className="input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search any country board (CBSE, IB, A-Level, AP), studio (Blurting, Graphing, Oral), or STEM topic..."
            style={{ flex: 1, minWidth: 260 }}
          />
          <button type="submit" className="btn btn-primary" disabled={busy} style={{ padding: '9px 16px', fontSize: 12.5 }}>
            {busy ? 'Searching Catalog...' : 'Deep Search Lectures'}
          </button>
        </form>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'All Matches'],
              ['studios', `Studios (${matchingStudios.length})`],
              ['boards', `World Boards (${matchingBoards.length})`],
              ['api', `Catalog Lectures (${apiResults.length})`],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={scope === k ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 11px', fontSize: 11.5 }}
              onClick={() => setScope(k)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </section>

      {(scope === 'all' || scope === 'studios') && (
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
            MATCHING PRO STUDIOS ({matchingStudios.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
            {matchingStudios.map(s => (
              <Link
                key={s.href}
                href={s.href}
                style={{
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--ly-color-border-subtle)',
                  textDecoration: 'none',
                  color: 'var(--ly-color-text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <span style={{ fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  {s.group.toUpperCase()}
                </span>
                <strong style={{ fontSize: 13 }}>{s.title}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(scope === 'all' || scope === 'boards') && (
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
            GLOBAL CURRICULUM BOARDS ({matchingBoards.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 8 }}>
            {matchingBoards.slice(0, 12).map(b => (
              <Link
                key={b.id}
                href="/curriculum"
                style={{
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--ly-color-border-subtle)',
                  textDecoration: 'none',
                  color: 'var(--ly-color-text-primary)',
                }}
              >
                <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  {b.country.toUpperCase()} · {b.region}
                </div>
                <strong style={{ fontSize: 13 }}>{b.boardName}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(scope === 'all' || scope === 'api') && apiResults.length > 0 && (
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
            INDEXED CATALOG MATCHES ({apiResults.length})
          </div>
          {apiResults.slice(0, 10).map((r: any, idx: number) => (
            <div key={idx} style={{ padding: '10px 12px', borderRadius: 9, border: '1px solid var(--ly-color-border-subtle)' }}>
              <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                {String(r.entity_type || 'RESOURCE').toUpperCase()}
              </div>
              <strong style={{ fontSize: 13.5 }}>{r.title}</strong>
              {r.snippet && <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>{r.snippet}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
