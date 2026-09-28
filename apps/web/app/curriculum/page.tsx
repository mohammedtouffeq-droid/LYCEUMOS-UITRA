'use client';

import {useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {api} from '../../lib/api';
import {BlockRenderer, type CompositeLesson} from '../../lib/content';

type Pack = {
  id: string;
  name: string;
  country: string;
  region: string;
  level: string;
  source: string;
  subjects: Array<{
    name: string;
    units: Array<{
      name: string;
      topics: string[];
    }>;
  }>;
};

type TopicItem = {
  subject: string;
  unit: string;
  topic: string;
  slug: string;
};

function toSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function Curriculum() {
  const [packs, setPacks] = useState<Pack[]>([]);
  const [selectedPackId, setSelectedPackId] = useState<string>('in-cbse-10');
  const [pack, setPack] = useState<Pack | null>(null);
  const [activeSubject, setActiveSubject] = useState<string>('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // Active Lesson Modal State
  const [activeLesson, setActiveLesson] = useState<{packId: string; slug: string; topic: string; subject: string; unit: string} | null>(null);
  const [compositeLesson, setCompositeLesson] = useState<CompositeLesson | null>(null);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonErr, setLessonErr] = useState('');

  // Load packs list
  useEffect(() => {
    api<{packs: Pack[]}>('/api/curriculum/packs')
      .then(r => {
        setPacks(r.packs || []);
      })
      .catch(e => setErr(e.message));
  }, []);

  // Load selected pack details
  useEffect(() => {
    if (!selectedPackId) return;
    setLoading(true);
    setErr('');
    api<Pack>(`/api/curriculum/packs/${selectedPackId}`)
      .then(p => {
        setPack(p);
        setActiveSubject('all');
      })
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
  }, [selectedPackId]);

  // Load composite lesson when activeLesson changes
  useEffect(() => {
    if (!activeLesson) {
      setCompositeLesson(null);
      setLessonErr('');
      return;
    }
    setLessonLoading(true);
    setLessonErr('');
    api<CompositeLesson>(`/api/content/lessons/${activeLesson.packId}/${activeLesson.slug}`)
      .then(res => {
        setCompositeLesson(res);
      })
      .catch(e => {
        setLessonErr(e.message || 'Could not load lesson content.');
      })
      .finally(() => setLessonLoading(false));
  }, [activeLesson]);

  // Extract all topics from pack
  const topics: TopicItem[] = useMemo(() => {
    if (!pack || !pack.subjects) return [];
    return pack.subjects.flatMap(s =>
      s.units.flatMap(u =>
        u.topics.map(t => ({
          subject: s.name,
          unit: u.name,
          topic: t,
          slug: toSlug(t),
        }))
      )
    );
  }, [pack]);

  // Subject list for filtering
  const subjects = useMemo(() => {
    if (!pack || !pack.subjects) return [];
    return ['all', ...pack.subjects.map(s => s.name)];
  }, [pack]);

  // Filtered topics
  const filtered = useMemo(() => {
    return topics.filter(item => {
      const matchSubject = activeSubject === 'all' || item.subject === activeSubject;
      const query = q.trim().toLowerCase();
      const matchQuery = !query || `${item.subject} ${item.unit} ${item.topic}`.toLowerCase().includes(query);
      return matchSubject && matchQuery;
    });
  }, [topics, activeSubject, q]);

  return (
    <div className="curriculum-explorer-page" style={{paddingBottom: 60}}>
      {/* Header & Controls */}
      <section className="hero card" style={{padding: '28px 32px', marginBottom: 24}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20}}>
          <div style={{maxWidth: 720}}>
            <span className="eyebrow">GLOBAL CURRICULUM EXPLORER</span>
            <h1 style={{fontSize: '2rem', margin: '8px 0 12px'}}>Sequenced Academic Knowledge</h1>
            <p className="muted" style={{fontSize: '1.05rem', lineHeight: 1.5, margin: 0}}>
              Explore authoritative syllabi across national and international boards. Open full multimodal lessons with step-by-step worked solutions, mathematical formulations, and interactive check-ins.
            </p>
          </div>
          {pack && (
            <div className="card" style={{minWidth: 200, padding: 18, background: 'var(--surface-2)', border: '1px solid var(--border)'}}>
              <div style={{fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.08em'}}>Active Board</div>
              <div style={{fontSize: '1.25rem', fontWeight: 700, marginTop: 4}}>{pack.name}</div>
              <div style={{display: 'flex', gap: 16, marginTop: 12, fontSize: 13}}>
                <div><b>{pack.subjects?.length || 0}</b> <span className="muted">Subjects</span></div>
                <div><b>{topics.length}</b> <span className="muted">Topics</span></div>
              </div>
            </div>
          )}
        </div>

        {/* Board Selector & Search Bar */}
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)'}}>
          <div>
            <label className="label" htmlFor="board-select">Select Educational Board / Pack</label>
            <select
              id="board-select"
              className="select"
              style={{width: '100%'}}
              value={selectedPackId}
              onChange={e => setSelectedPackId(e.target.value)}
            >
              {packs.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.country} · {p.level})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="topic-search">Search Subject, Unit or Topic</label>
            <input
              id="topic-search"
              className="input"
              style={{width: '100%'}}
              placeholder="e.g. Euclid, Quadratic, Chemical, Cell..."
              value={q}
              onChange={e => setQ(e.target.value)}
            />
          </div>
        </div>

        {/* Subject Filter Tabs */}
        {subjects.length > 2 && (
          <div style={{display: 'flex', gap: 8, marginTop: 18, flexWrap: 'wrap'}}>
            {subjects.map(s => (
              <button
                key={s}
                className={`btn ${activeSubject === s ? 'btn-primary' : 'btn-ghost'}`}
                style={{padding: '6px 16px', fontSize: 13, textTransform: 'capitalize'}}
                onClick={() => setActiveSubject(s)}
              >
                {s === 'all' ? 'All Subjects' : s}
              </button>
            ))}
          </div>
        )}
      </section>

      {err && (
        <div className="resource notice" role="alert" style={{marginBottom: 20}}>
          {err}
        </div>
      )}

      {loading ? (
        <div className="home-loading">
          <div className="loader-orbit" />
          <span>Loading curriculum structure…</span>
        </div>
      ) : (
        <>
          {/* Results Summary */}
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '0 4px'}}>
            <span style={{fontSize: 13, color: 'var(--muted)', fontWeight: 600}}>
              Showing {filtered.length} topic{filtered.length === 1 ? '' : 's'} in {pack?.name || 'curriculum'}
            </span>
            {pack?.source && (
              <a href={pack.source} target="_blank" rel="noreferrer" style={{fontSize: 13, color: 'var(--brand)', textDecoration: 'underline'}}>
                Official Authority Portal ↗
              </a>
            )}
          </div>

          {/* Topics Grid */}
          <div className="grid grid-3" style={{gap: 18}}>
            {filtered.map((item, idx) => (
              <article key={`${item.subject}-${item.unit}-${item.topic}-${idx}`} className="card" style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
                <div>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8}}>
                    <span className="badge" style={{fontSize: 11}}>{item.subject}</span>
                    <span style={{fontSize: 11, color: 'var(--muted)', fontWeight: 600}}>Unit {idx + 1}</span>
                  </div>
                  <h3 style={{fontSize: '1.15rem', margin: '4px 0 6px', lineHeight: 1.3}}>{item.topic}</h3>
                  <div style={{fontSize: 13, color: 'var(--muted)', marginBottom: 14}}>{item.unit}</div>
                </div>

                <div style={{display: 'flex', gap: 8, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)'}}>
                  <button
                    className="btn btn-primary"
                    style={{flex: 1, padding: '8px 12px', fontSize: 13}}
                    onClick={() => setActiveLesson({packId: selectedPackId, slug: item.slug, topic: item.topic, subject: item.subject, unit: item.unit})}
                  >
                    Open Lesson
                  </button>
                  <Link
                    href={`/practice?topic=${encodeURIComponent(item.topic)}`}
                    className="btn btn-ghost"
                    style={{padding: '8px 12px', fontSize: 13}}
                  >
                    Practice
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="card" style={{textAlign: 'center', padding: '48px 24px'}}>
              <h3>No matching topics found</h3>
              <p className="muted" style={{marginTop: 8}}>Try clearing your search query or switching subject filters.</p>
              <button className="btn btn-ghost" style={{marginTop: 12}} onClick={() => { setQ(''); setActiveSubject('all'); }}>
                Reset Filters
              </button>
            </div>
          )}
        </>
      )}

      {/* Real Multimodal Lesson Modal / Viewer */}
      {activeLesson && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lesson-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(3, 7, 18, 0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveLesson(null);
          }}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: 960,
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
              boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
              border: '1px solid rgba(255,255,255,0.18)',
              padding: 0,
            }}
          >
            {/* Lesson Header */}
            <div
              style={{
                position: 'sticky',
                top: 0,
                zIndex: 10,
                background: 'var(--surface-1)',
                borderBottom: '1px solid var(--border)',
                padding: '18px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <span className="eyebrow" style={{fontSize: 11}}>
                  {activeLesson.subject} · {activeLesson.unit}
                </span>
                <h2 id="lesson-modal-title" style={{fontSize: '1.4rem', margin: '4px 0 0'}}>
                  {activeLesson.topic}
                </h2>
              </div>
              <div style={{display: 'flex', gap: 10, alignItems: 'center'}}>
                <Link
                  href={`/practice?topic=${encodeURIComponent(activeLesson.topic)}`}
                  className="btn btn-ghost"
                  style={{fontSize: 13, padding: '6px 14px'}}
                >
                  Start Practice →
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{fontSize: 18, padding: '4px 12px', lineHeight: 1}}
                  onClick={() => setActiveLesson(null)}
                  aria-label="Close lesson"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Lesson Content Body */}
            <div style={{padding: '24px 28px'}}>
              {lessonLoading ? (
                <div className="home-loading" style={{padding: '60px 0'}}>
                  <div className="loader-orbit" />
                  <span>Loading multimodal lesson content…</span>
                </div>
              ) : lessonErr ? (
                <div className="resource notice" role="alert">
                  <b>Failed to load canonical lesson:</b> {lessonErr}
                </div>
              ) : compositeLesson && compositeLesson.blocks ? (
                <div className="lesson-blocks-sequence" style={{display: 'flex', flexDirection: 'column', gap: 22}}>
                  {compositeLesson.blocks.map((block) => (
                    <BlockRenderer
                      key={block.id}
                      block={block}
                      packId={activeLesson.packId}
                      topicSlug={activeLesson.slug}
                    />
                  ))}
                </div>
              ) : (
                <div className="resource">No lesson blocks available for this topic.</div>
              )}
            </div>

            {/* Lesson Footer */}
            <div
              style={{
                position: 'sticky',
                bottom: 0,
                background: 'var(--surface-1)',
                borderTop: '1px solid var(--border)',
                padding: '14px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <span className="muted" style={{fontSize: 12}}>
                Canonical curriculum block rendered by Lyceum Multimodal Content Engine.
              </span>
              <div style={{display: 'flex', gap: 10}}>
                <button className="btn btn-ghost" onClick={() => setActiveLesson(null)}>
                  Close
                </button>
                <Link
                  href={`/practice?topic=${encodeURIComponent(activeLesson.topic)}`}
                  className="btn btn-primary"
                  style={{padding: '8px 18px', fontSize: 13}}
                >
                  Test Mastery in Practice Engine →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
