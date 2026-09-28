'use client';

import React from 'react';
import { LearningEdge, LearningNode } from './types';
import { resolvePrerequisites } from './graph';

interface PrerequisiteChainViewProps {
  targetNode: LearningNode;
  allNodes: LearningNode[];
  allEdges: LearningEdge[];
  onAction?: (action: 'practice' | 'study' | 'repair', node: LearningNode) => void;
  className?: string;
}

/**
 * Step-by-step prerequisite progression view showing foundational dependencies,
 * blocking gaps, and explicit source provenance.
 */
export function PrerequisiteChainView({
  targetNode,
  allNodes,
  allEdges,
  onAction,
  className = '',
}: PrerequisiteChainViewProps) {
  const chain = resolvePrerequisites(targetNode.id, allNodes, allEdges);
  const { directPrerequisites, blockingNodes } = chain;

  return (
    <section
      className={`prerequisite-chain-view ${className}`}
      aria-labelledby="prereq-chain-title"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-md, 16px)',
        padding: 'var(--space-md, 16px)',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'var(--color-surface, rgba(20,25,38,0.7))',
        border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.1))',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <span
            style={{
              fontSize: 'var(--font-size-xs, 0.75rem)',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: 'var(--color-primary-light, #818cf8)',
            }}
          >
            Prerequisite Intelligence
          </span>
          <h3 id="prereq-chain-title" style={{ margin: '4px 0', fontSize: 'var(--font-size-lg, 1.125rem)' }}>
            Path to: {targetNode.title}
          </h3>
        </div>

        {blockingNodes.length > 0 ? (
          <span
            style={{
              fontSize: 'var(--font-size-xs, 0.75rem)',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 'var(--radius-full, 9999px)',
              backgroundColor: 'rgba(239,68,68,0.15)',
              color: 'var(--color-danger, #ef4444)',
            }}
          >
            {blockingNodes.length} Unresolved Foundations
          </span>
        ) : (
          <span
            style={{
              fontSize: 'var(--font-size-xs, 0.75rem)',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 'var(--radius-full, 9999px)',
              backgroundColor: 'rgba(16,185,129,0.15)',
              color: 'var(--color-success, #10b981)',
            }}
          >
            Foundations Ready
          </span>
        )}
      </div>

      {directPrerequisites.length === 0 ? (
        <p style={{ fontSize: 'var(--font-size-sm, 0.875rem)', color: 'var(--color-text-secondary, #94a3b8)' }}>
          This concept is foundational with no preceding prerequisites. You are ready to begin directly.
        </p>
      ) : (
        <ol
          style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-sm, 10px)',
          }}
        >
          {directPrerequisites.map((prereq, index) => {
            const isBlocking = prereq.status === 'gap' || prereq.status === 'unseen' || (prereq.mastery ?? 0) < 55;
            const relevantEdge = allEdges.find(
              (e) => (e.fromNodeId === prereq.id && e.toNodeId === targetNode.id) ||
                     (e.toNodeId === prereq.id && e.fromNodeId === targetNode.id)
            );

            return (
              <li
                key={prereq.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-sm, 10px)',
                  padding: 'var(--space-sm, 10px) var(--space-md, 14px)',
                  borderRadius: 'var(--radius-md, 8px)',
                  backgroundColor: isBlocking
                    ? 'rgba(239,68,68,0.06)'
                    : 'var(--color-surface-sunken, rgba(0,0,0,0.2))',
                  borderLeft: `3px solid ${isBlocking ? 'var(--color-danger, #ef4444)' : 'var(--color-success, #10b981)'}`,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: 'var(--font-size-xs, 0.75rem)', color: 'var(--color-text-tertiary, #64748b)' }}>
                      Step {index + 1}
                    </span>
                    <strong style={{ fontSize: 'var(--font-size-sm, 0.875rem)' }}>{prereq.title}</strong>
                    {relevantEdge && (
                      <span
                        style={{
                          fontSize: '0.65rem',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor:
                            relevantEdge.source === 'CURRICULUM_AUTHORED'
                              ? 'rgba(99,102,241,0.2)'
                              : relevantEdge.source === 'AI_SUGGESTED'
                              ? 'rgba(245,158,11,0.2)'
                              : 'rgba(255,255,255,0.1)',
                          color:
                            relevantEdge.source === 'CURRICULUM_AUTHORED'
                              ? 'var(--color-primary-light, #a5b4fc)'
                              : relevantEdge.source === 'AI_SUGGESTED'
                              ? 'var(--color-warning, #fbbf24)'
                              : 'var(--color-text-secondary, #94a3b8)',
                        }}
                      >
                        {relevantEdge.source.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 'var(--font-size-xs, 0.75rem)', color: 'var(--color-text-tertiary, #64748b)' }}>
                    Mastery: {prereq.mastery !== null && prereq.mastery !== undefined ? `${prereq.mastery}%` : 'Unseen'} ({prereq.status})
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  {isBlocking ? (
                    <button
                      type="button"
                      onClick={() => onAction?.('repair', prereq as any)}
                      style={{
                        padding: '6px 12px',
                        fontSize: 'var(--font-size-xs, 0.75rem)',
                        fontWeight: 600,
                        borderRadius: 'var(--radius-sm, 6px)',
                        backgroundColor: 'var(--color-danger, #ef4444)',
                        color: '#fff',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      Repair Gap
                    </button>
                  ) : (
                    <span
                      style={{
                        fontSize: 'var(--font-size-xs, 0.75rem)',
                        color: 'var(--color-success, #10b981)',
                        fontWeight: 600,
                      }}
                    >
                      ✓ Satisfied
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
