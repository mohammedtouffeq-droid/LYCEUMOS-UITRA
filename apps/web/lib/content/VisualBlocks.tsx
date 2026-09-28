'use client';

import React, { useState } from 'react';
import type { LearningBlock } from './types';

export function DiagramSvgBlock({ block }: { block: LearningBlock }) {
  const { svg, caption } = block.payload;
  return (
    <figure
      style={{
        margin: 0,
        padding: '16px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{ width: '100%', maxWidth: 600, display: 'flex', justifyContent: 'center' }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {caption && (
        <figcaption style={{ fontSize: '0.8rem', color: '#94a3b8', textAlign: 'center' }}>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function MathFormulaBlock({ block }: { block: LearningBlock }) {
  const { latex, description, variables } = block.payload;
  return (
    <div
      role="region"
      aria-label={block.math_aria_label || 'Mathematical Formulation'}
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(99, 102, 241, 0.05)',
        border: '1px solid rgba(99, 102, 241, 0.2)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#818cf8', textTransform: 'uppercase' }}>
          MATHEMATICAL FORMULATION
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
          Screen-Reader Accessible
        </span>
      </div>

      <div
        style={{
          padding: '16px',
          borderRadius: 8,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          textAlign: 'center',
          fontFamily: 'monospace, serif',
          fontSize: '1.25rem',
          color: '#ffffff',
          letterSpacing: '0.05em',
        }}
        aria-hidden="true"
      >
        {latex}
      </div>

      {block.math_aria_label && (
        <p style={{ margin: 0, fontSize: '0.8rem', color: '#94a3b8', fontStyle: 'italic' }}>
          <strong style={{ color: '#cbd5e1' }}>Spoken form:</strong> {block.math_aria_label}
        </p>
      )}

      {description && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#cbd5e1' }}>
          {description}
        </p>
      )}

      {variables && Object.keys(variables).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          {Object.entries(variables).map(([sym, def]: [string, any]) => (
            <span key={sym} style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              <code style={{ color: '#38bdf8', fontWeight: 700 }}>{sym}</code>: {def}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function CodeSnippetBlock({ block }: { block: LearningBlock }) {
  const { code, language } = block.payload;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      style={{
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: '#0a0d18',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 16px',
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
          {language || 'python'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            padding: '4px 10px',
            borderRadius: 4,
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            border: 'none',
            color: '#e2e8f0',
            fontSize: '0.75rem',
            cursor: 'pointer',
          }}
        >
          {copied ? '✓ Copied' : 'Copy Code'}
        </button>
      </div>

      <pre
        style={{
          margin: 0,
          padding: '16px',
          overflowX: 'auto',
          color: '#e2e8f0',
          fontFamily: 'Consolas, Monaco, monospace',
          fontSize: '0.85rem',
          lineHeight: 1.5,
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
