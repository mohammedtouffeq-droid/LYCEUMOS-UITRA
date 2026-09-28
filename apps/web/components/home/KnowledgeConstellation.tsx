'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import Icon from '../Icons';

export interface ConstellationNode {
  id: string;
  topic: string;
  subject?: string;
  mastery?: number | null;
  status: 'mastered' | 'active' | 'next' | 'weak' | 'locked';
  note_id?: number | null;
  attempts?: number;
}

interface KnowledgeConstellationProps {
  fallbackNodes?: ConstellationNode[];
}

export function KnowledgeConstellation({ fallbackNodes = [] }: KnowledgeConstellationProps) {
  const [nodes, setNodes] = useState<ConstellationNode[]>(fallbackNodes);
  const [selectedNode, setSelectedNode] = useState<ConstellationNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchGraph() {
      try {
        setLoading(true);
        const data = await api<any>('/api/learning-graph');
        if (!active) return;
        if (data && Array.isArray(data.nodes) && data.nodes.length > 0) {
          const mapped: ConstellationNode[] = data.nodes.slice(0, 10).map((n: any) => {
            const mastery = n.mastery ?? 0;
            let status: ConstellationNode['status'] = 'active';
            if (mastery >= 80) status = 'mastered';
            else if (mastery < 50 && n.attempts > 0) status = 'weak';
            else if (n.attempts === 0) status = 'next';

            return {
              id: String(n.id || n.topic),
              topic: n.topic,
              subject: n.subject || 'Core Knowledge',
              mastery: n.mastery,
              status,
              note_id: n.note_id,
              attempts: n.attempts || 0,
            };
          });
          setNodes(mapped);
          if (mapped.length > 0 && !selectedNode) {
            setSelectedNode(mapped[0]);
          }
        }
      } catch (err: any) {
        if (!active) return;
        // Don't fail the home page if graph projection is unavailable
        setError(err.message || 'Graph preview temporarily unavailable');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchGraph();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      className="card constellation-section"
      aria-label="Knowledge Constellation"
      role="region"
      style={{
        padding: '24px',
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(145deg, rgba(9, 14, 26, 0.92), rgba(5, 8, 16, 0.95))',
      }}
    >
      <div className="section-head" style={{ marginBottom: 18 }}>
        <div>
          <span className="eyebrow">KNOWLEDGE CONSTELLATION</span>
          <h3 style={{ margin: '4px 0 0', fontSize: 20 }}>Personal Knowledge Map</h3>
        </div>
        <Link
          href="/learning-graph"
          className="btn btn-ghost"
          style={{ fontSize: 12, padding: '6px 12px', textDecoration: 'none' }}
        >
          Open Full Graph →
        </Link>
      </div>

      {loading && nodes.length === 0 && (
        <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--muted)' }}>
          <div className="loader-orbit" style={{ margin: '0 auto 12px' }} />
          <span>Projecting your knowledge constellation…</span>
        </div>
      )}

      {!loading && nodes.length === 0 && (
        <div
          className="constellation-empty"
          style={{
            textAlign: 'center',
            padding: '36px 20px',
            border: '1px dashed var(--line)',
            borderRadius: 14,
            background: 'rgba(255, 255, 255, 0.02)',
          }}
        >
          <div style={{ fontSize: 32, marginBottom: 8 }}>✨</div>
          <h4 style={{ margin: '0 0 6px', fontSize: 16 }}>Start Your Constellation</h4>
          <p className="muted" style={{ fontSize: 13, maxWidth: 440, margin: '0 auto 16px' }}>
            Your knowledge constellation illuminates as you practice questions and complete curriculum lessons.
          </p>
          <Link href="/practice" className="btn btn-primary" style={{ fontSize: 13 }}>
            Start First Practice Session
          </Link>
        </div>
      )}

      {nodes.length > 0 && (
        <div className="constellation-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(240px, 320px)', gap: 20 }}>
          {/* Orbital Node Cluster */}
          <div
            className="constellation-cluster"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignContent: 'center',
              padding: '16px',
              borderRadius: 14,
              background: 'radial-gradient(ellipse at 50% 50%, rgba(110, 140, 255, 0.08), transparent 70%)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            {nodes.map(n => {
              const isSelected = selectedNode?.id === n.id;
              const statusColor =
                n.status === 'mastered'
                  ? '#58d6a0'
                  : n.status === 'weak'
                  ? '#ff8a7a'
                  : n.status === 'next'
                  ? '#78b0ff'
                  : '#aabaff';

              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNode(n)}
                  aria-pressed={isSelected}
                  className={`constellation-node-pill ${isSelected ? 'active' : ''}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 14px',
                    borderRadius: 999,
                    border: `1px solid ${isSelected ? statusColor : 'rgba(255, 255, 255, 0.1)'}`,
                    background: isSelected
                      ? 'rgba(120, 150, 255, 0.16)'
                      : 'rgba(12, 17, 30, 0.65)',
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: 13,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: statusColor,
                      boxShadow: isSelected ? `0 0 8px ${statusColor}` : 'none',
                    }}
                  />
                  <span>{n.topic}</span>
                  {n.mastery !== null && n.mastery !== undefined && (
                    <small style={{ color: 'var(--muted)', fontSize: 11 }}>{n.mastery}%</small>
                  )}
                </button>
              );
            })}
          </div>

          {/* Node Detail Sheet */}
          {selectedNode && (
            <div
              className="constellation-detail-card"
              style={{
                padding: '16px 18px',
                borderRadius: 14,
                background: 'rgba(15, 22, 38, 0.75)',
                border: '1px solid rgba(138, 160, 255, 0.18)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div>
                <span className="badge" style={{ fontSize: 10, textTransform: 'uppercase' }}>
                  {selectedNode.subject}
                </span>
                <h4 style={{ margin: '8px 0 4px', fontSize: 17, color: '#fff' }}>
                  {selectedNode.topic}
                </h4>
                <small className="muted">
                  Status:{' '}
                  <b style={{ color: selectedNode.status === 'mastered' ? '#58d6a0' : '#ffc97a' }}>
                    {selectedNode.status.toUpperCase()}
                  </b>
                  {selectedNode.attempts ? ` · ${selectedNode.attempts} attempts` : ' · Not attempted yet'}
                </small>
              </div>

              {selectedNode.mastery !== null && selectedNode.mastery !== undefined && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span className="muted">Verified Mastery</span>
                    <b>{selectedNode.mastery}%</b>
                  </div>
                  <div className="bar" style={{ height: 6 }}>
                    <i
                      style={{
                        width: `${Math.min(100, Math.max(8, selectedNode.mastery))}%`,
                        background: selectedNode.mastery >= 75 ? '#58d6a0' : '#819bff',
                      }}
                    />
                  </div>
                </div>
              )}

              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link
                  href={selectedNode.note_id ? `/practice?note=${selectedNode.note_id}` : '/practice'}
                  className="btn btn-primary"
                  style={{ textAlign: 'center', fontSize: 13, padding: '8px 12px', textDecoration: 'none' }}
                >
                  Practice Topic →
                </Link>
                <Link
                  href="/learning-graph"
                  className="btn btn-ghost"
                  style={{ textAlign: 'center', fontSize: 12, padding: '6px 10px', textDecoration: 'none' }}
                >
                  View in Graph
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
