'use client';

import React, { useState } from 'react';
import type { LearningBlock } from './types';

export function LearningObjectiveBlock({ block }: { block: LearningBlock }) {
  const { statement, prerequisites_required, competencies } = block.payload;
  return (
    <div
      role="region"
      aria-label="Learning Objectives"
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
        border: '1px solid rgba(99, 102, 241, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            color: '#818cf8',
            letterSpacing: '0.05em',
          }}
        >
          TARGET LEARNING OBJECTIVE
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
          CASE Aligned · {block.provenance}
        </span>
      </div>

      <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: '#f8fafc', lineHeight: 1.5 }}>
        {statement}
      </p>

      {competencies && competencies.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {competencies.map((comp: string, i: number) => (
            <span
              key={i}
              style={{
                fontSize: '0.75rem',
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                color: '#c7d2fe',
                fontWeight: 600,
              }}
            >
              ✓ {comp}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ConceptExplanationBlock({ block }: { block: LearningBlock }) {
  const { text, outline, key_takeaways } = block.payload;
  return (
    <article
      style={{
        padding: '20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {block.title && (
        <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f8fafc' }}>
          {block.title}
        </h3>
      )}

      <p style={{ margin: 0, fontSize: '0.95rem', color: '#cbd5e1', lineHeight: 1.7 }}>
        {text}
      </p>

      {outline && outline.length > 0 && (
        <div style={{ marginTop: 6, paddingLeft: 12, borderLeft: '2px solid rgba(56, 189, 248, 0.5)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
            Syllabus Steps
          </span>
          <ul style={{ margin: '8px 0 0 0', paddingLeft: 18, color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6 }}>
            {outline.map((item: string, i: number) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {key_takeaways && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          {key_takeaways.map((takeaway: string, idx: number) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#10b981', fontSize: '0.8rem' }}>●</span>
              <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{takeaway}</span>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export function DefinitionBlock({ block }: { block: LearningBlock }) {
  const { term, formal_definition, context_notes } = block.payload;
  return (
    <div
      role="region"
      aria-label={`Definition of ${term}`}
      style={{
        padding: '16px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(56, 189, 248, 0.05)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
          FORMAL DEFINITION
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>· Official Standard</span>
      </div>
      <h4 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', fontWeight: 800, color: '#ffffff' }}>
        {term}
      </h4>
      <p style={{ margin: 0, fontSize: '0.95rem', color: '#e2e8f0', lineHeight: 1.6, fontStyle: 'italic' }}>
        “{formal_definition}”
      </p>
      {context_notes && (
        <p style={{ margin: '8px 0 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
          {context_notes}
        </p>
      )}
    </div>
  );
}

export function WorkedExampleBlock({ block }: { block: LearningBlock }) {
  const { problem_statement, method, steps, sanity_check } = block.payload;
  const [expandedSteps, setExpandedSteps] = useState(true);

  return (
    <section
      style={{
        padding: '20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(16, 185, 129, 0.05)',
        border: '1px solid rgba(16, 185, 129, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#10b981', textTransform: 'uppercase' }}>
            STEP-BY-STEP WORKED EXAMPLE
          </span>
          <h3 style={{ margin: '4px 0 0 0', fontSize: '1.1rem', fontWeight: 800, color: '#ffffff' }}>
            {block.title || 'Exemplary Method'}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setExpandedSteps(!expandedSteps)}
          aria-expanded={expandedSteps}
          style={{
            padding: '6px 12px',
            borderRadius: 6,
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#6ee7b7',
            cursor: 'pointer',
            fontSize: '0.8rem',
            fontWeight: 700,
          }}
        >
          {expandedSteps ? '▲ Hide Steps' : '▼ Reveal Steps'}
        </button>
      </div>

      <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.25)' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
          Problem Statement
        </span>
        <p style={{ margin: '4px 0 0 0', fontSize: '0.95rem', color: '#f1f5f9' }}>
          {problem_statement}
        </p>
      </div>

      {expandedSteps && steps && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          {steps.map((st: any) => (
            <div
              key={st.step}
              style={{
                display: 'flex',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 8,
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {st.step}
              </span>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                {st.action}
              </p>
            </div>
          ))}
        </div>
      )}

      {sanity_check && (
        <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#34d399' }}>
            ✓ Sanity Check:
          </span>{' '}
          <span style={{ fontSize: '0.85rem', color: '#e2e8f0' }}>{sanity_check}</span>
        </div>
      )}
    </section>
  );
}

export function CommonMistakeBlock({ block }: { block: LearningBlock }) {
  const { misconception, why_it_happens, correction_rule } = block.payload;
  return (
    <div
      role="alert"
      style={{
        padding: '16px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(239, 68, 68, 0.08)',
        border: '1px solid rgba(239, 68, 68, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f87171', textTransform: 'uppercase' }}>
          ⚠ COMMON MISCONCEPTION
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Diagnostic Alert</span>
      </div>
      <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#fca5a5' }}>
        {misconception}
      </p>
      <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
        <strong>Why it occurs:</strong> {why_it_happens}
      </p>
      <div style={{ marginTop: 4, padding: '8px 12px', borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.25)' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8' }}>
          Corrective Rule:
        </span>{' '}
        <span style={{ fontSize: '0.85rem', color: '#f1f5f9' }}>{correction_rule}</span>
      </div>
    </div>
  );
}

export function AnalogyBlock({ block }: { block: LearningBlock }) {
  const { analogy, domain_comparison, limits_of_analogy } = block.payload;
  return (
    <div
      style={{
        padding: '16px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(245, 158, 11, 0.06)',
        border: '1px solid rgba(245, 158, 11, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase' }}>
          💡 INTUITIVE MENTAL MODEL
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>· {domain_comparison}</span>
      </div>
      <p style={{ margin: 0, fontSize: '0.95rem', color: '#fef3c7', lineHeight: 1.6 }}>
        {analogy}
      </p>
      {limits_of_analogy && (
        <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic' }}>
          Note on limitations: {limits_of_analogy}
        </p>
      )}
    </div>
  );
}

export function SummaryBlock({ block }: { block: LearningBlock }) {
  const { key_points, next_step_recommendation } = block.payload;
  return (
    <div
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
        LESSON SYNTHESIS & TAKEAWAYS
      </span>
      {key_points && (
        <ul style={{ margin: 0, paddingLeft: 18, color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.6 }}>
          {key_points.map((pt: string, idx: number) => (
            <li key={idx} style={{ marginBottom: 4 }}>
              {pt}
            </li>
          ))}
        </ul>
      )}
      {next_step_recommendation && (
        <div style={{ padding: '8px 12px', borderRadius: 6, backgroundColor: 'rgba(99, 102, 241, 0.15)' }}>
          <span style={{ fontSize: '0.8rem', color: '#c7d2fe', fontWeight: 600 }}>
            Next Learning Step: {next_step_recommendation}
          </span>
        </div>
      )}
    </div>
  );
}
