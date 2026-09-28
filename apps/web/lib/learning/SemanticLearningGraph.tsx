'use client';

import React, { useState } from 'react';
import { LearningEdge, LearningNode } from './types';
import { resolvePrerequisites } from './graph';

interface SemanticLearningGraphProps {
  nodes: LearningNode[];
  edges: LearningEdge[];
  onSelectNode?: (node: LearningNode) => void;
  selectedNodeId?: string | null;
  className?: string;
}

/**
 * Accessible Semantic Alternative to Visual Force-Directed Learning Graphs.
 * Enforces WCAG accessibility with ARIA tree roles and keyboard traversal.
 */
export function SemanticLearningGraph({
  nodes,
  edges,
  onSelectNode,
  selectedNodeId,
  className = '',
}: SemanticLearningGraphProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const toggleExpand = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'mastered':
        return 'var(--color-success, #10b981)';
      case 'gap':
        return 'var(--color-danger, #ef4444)';
      case 'developing':
        return 'var(--color-warning, #f59e0b)';
      default:
        return 'var(--color-text-tertiary, #94a3b8)';
    }
  };

  return (
    <div
      className={`semantic-learning-graph ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-md, 16px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--color-border-subtle, rgba(255,255,255,0.1))',
          paddingBottom: 'var(--space-sm, 8px)',
        }}
      >
        <span
          style={{
            fontSize: 'var(--font-size-xs, 0.75rem)',
            fontWeight: 700,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: 'var(--color-text-secondary, #94a3b8)',
          }}
        >
          Accessible Learning Dependency Outline ({nodes.length} nodes)
        </span>
        <span style={{ fontSize: 'var(--font-size-xs, 0.75rem)', color: 'var(--color-text-tertiary, #64748b)' }}>
          Screen-reader & Keyboard Accessible
        </span>
      </div>

      <ul
        role="tree"
        aria-label="Learning dependency hierarchy"
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-xs, 6px)',
        }}
      >
        {nodes.map((node) => {
          const isSelected = selectedNodeId === node.id;
          const isExpanded = expandedNodes.has(node.id);
          const prereqs = resolvePrerequisites(node.id, nodes, edges);
          const hasPrereqs = prereqs.directPrerequisites.length > 0;

          return (
            <li
              key={node.id}
              role="treeitem"
              aria-expanded={hasPrereqs ? isExpanded : undefined}
              aria-selected={isSelected}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode?.(node);
                } else if (e.key === 'ArrowRight' && hasPrereqs && !isExpanded) {
                  e.preventDefault();
                  setExpandedNodes((prev) => new Set(prev).add(node.id));
                } else if (e.key === 'ArrowLeft' && hasPrereqs && isExpanded) {
                  e.preventDefault();
                  setExpandedNodes((prev) => {
                    const next = new Set(prev);
                    next.delete(node.id);
                    return next;
                  });
                }
              }}
              style={{
                borderRadius: 'var(--radius-md, 8px)',
                border: `1px solid ${isSelected ? 'var(--color-primary, #6366f1)' : 'var(--color-border-subtle, rgba(255,255,255,0.08))'}`,
                backgroundColor: isSelected
                  ? 'var(--color-primary-highlight, rgba(99,102,241,0.08))'
                  : 'var(--color-surface, rgba(20,25,38,0.7))',
                padding: 'var(--space-sm, 10px) var(--space-md, 14px)',
                transition: 'all 0.15s ease',
                cursor: 'pointer',
              }}
              onClick={() => onSelectNode?.(node)}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-sm, 8px)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm, 8px)', flex: 1 }}>
                  {hasPrereqs && (
                    <button
                      type="button"
                      aria-label={`${isExpanded ? 'Collapse' : 'Expand'} prerequisites for ${node.title}`}
                      onClick={(e) => toggleExpand(node.id, e)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-secondary, #94a3b8)',
                        cursor: 'pointer',
                        padding: '2px 6px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isExpanded ? '▼' : '►'}
                    </button>
                  )}
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: getStatusBadgeColor(node.status),
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  />
                  <div>
                    <strong style={{ fontSize: 'var(--font-size-sm, 0.875rem)', display: 'block' }}>
                      {node.title}
                    </strong>
                    <span
                      style={{
                        fontSize: 'var(--font-size-xs, 0.75rem)',
                        color: 'var(--color-text-tertiary, #64748b)',
                      }}
                    >
                      {node.subject || node.domain} · {node.kind}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm, 8px)' }}>
                  {prereqs.blockingNodes.length > 0 && (
                    <span
                      style={{
                        fontSize: 'var(--font-size-xs, 0.75rem)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full, 9999px)',
                        backgroundColor: 'rgba(239,68,68,0.15)',
                        color: 'var(--color-danger, #ef4444)',
                        fontWeight: 600,
                      }}
                    >
                      {prereqs.blockingNodes.length} blocking
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: 'var(--font-size-sm, 0.875rem)',
                      fontWeight: 700,
                      color: getStatusBadgeColor(node.status),
                      minWidth: 44,
                      textAlign: 'right',
                    }}
                  >
                    {node.mastery !== null && node.mastery !== undefined ? `${node.mastery}%` : '—'}
                  </span>
                </div>
              </div>

              {isExpanded && hasPrereqs && (
                <ul
                  role="group"
                  aria-label={`Prerequisites for ${node.title}`}
                  style={{
                    listStyle: 'none',
                    margin: 'var(--space-sm, 8px) 0 0 0',
                    paddingLeft: 'var(--space-md, 16px)',
                    borderLeft: '2px solid var(--color-border-subtle, rgba(255,255,255,0.1))',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-xs, 4px)',
                  }}
                >
                  {prereqs.directPrerequisites.map((prereq) => (
                    <li
                      key={prereq.id}
                      role="treeitem"
                      style={{
                        fontSize: 'var(--font-size-xs, 0.75rem)',
                        padding: '4px 8px',
                        borderRadius: 'var(--radius-sm, 4px)',
                        backgroundColor: 'var(--color-surface-sunken, rgba(0,0,0,0.2))',
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>
                        ↳ {prereq.title} ({prereq.kind})
                      </span>
                      <strong style={{ color: getStatusBadgeColor(prereq.status) }}>
                        {prereq.mastery !== null && prereq.mastery !== undefined ? `${prereq.mastery}%` : 'Unseen'}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
