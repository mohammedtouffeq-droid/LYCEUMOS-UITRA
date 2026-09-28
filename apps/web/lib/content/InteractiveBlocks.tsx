'use client';

import React, { useState } from 'react';
import { api } from '../api';
import type { CheckInEvaluationResult, LearningBlock } from './types';

export function CheckInQuestionBlock({
  block,
  packId,
  topicSlug,
}: {
  block: LearningBlock;
  packId: string;
  topicSlug: string;
}) {
  const { prompt, choices, explanation } = block.payload;
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number>(3);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CheckInEvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (selectedChoice === null) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await api<CheckInEvaluationResult>('/api/content/interactive/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          pack_id: packId,
          topic_slug: topicSlug,
          block_id: block.id,
          answer: selectedChoice,
          confidence,
        }),
      });
      setResult(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit check-in evaluation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Formative Check-In Question"
      style={{
        padding: '20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
        border: '1px solid rgba(99, 102, 241, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#818cf8', textTransform: 'uppercase' }}>
          FORMATIVE CHECK-IN · BKT EVALUATED
        </span>
        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Immediate Diagnostic Feedback</span>
      </div>

      <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#f8fafc', lineHeight: 1.5 }}>
        {prompt}
      </p>

      {choices && choices.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {choices.map((choice: string, idx: number) => {
            const isSelected = selectedChoice === idx;
            return (
              <label
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 14px',
                  borderRadius: 8,
                  backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                  border: isSelected ? '1px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.08)',
                  cursor: result ? 'default' : 'pointer',
                  color: isSelected ? '#ffffff' : '#cbd5e1',
                  fontSize: '0.9rem',
                }}
              >
                <input
                  type="radio"
                  name={`checkin_${block.id}`}
                  checked={isSelected}
                  onChange={() => !result && setSelectedChoice(idx)}
                  disabled={!!result}
                />
                {choice}
              </label>
            );
          })}
        </div>
      )}

      {/* Confidence rating picker */}
      {!result && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Confidence:</span>
          {[1, 2, 3, 4, 5].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setConfidence(lvl)}
              style={{
                padding: '3px 8px',
                borderRadius: 4,
                border: 'none',
                backgroundColor: confidence === lvl ? '#6366f1' : 'rgba(255, 255, 255, 0.1)',
                color: '#fff',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              {lvl}★
            </button>
          ))}
        </div>
      )}

      {error && (
        <p style={{ margin: 0, color: '#f87171', fontSize: '0.85rem' }}>{error}</p>
      )}

      {!result ? (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={selectedChoice === null || submitting}
          style={{
            padding: '10px 20px',
            borderRadius: 8,
            backgroundColor: selectedChoice === null ? 'rgba(255,255,255,0.1)' : '#6366f1',
            color: '#ffffff',
            border: 'none',
            fontWeight: 700,
            cursor: selectedChoice === null || submitting ? 'not-allowed' : 'pointer',
            alignSelf: 'flex-start',
          }}
        >
          {submitting ? 'Evaluating...' : 'Check Answer'}
        </button>
      ) : (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            backgroundColor: result.is_correct ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${result.is_correct ? '#10b981' : '#ef4444'}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontWeight: 800,
                fontSize: '0.9rem',
                color: result.is_correct ? '#10b981' : '#f87171',
              }}
            >
              {result.is_correct ? '✓ Correct!' : '✗ Needs Review'}
            </span>
            <span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>
              BKT Mastery: {result.mastery_impact >= 0 ? '+' : ''}{Math.round(result.mastery_impact * 100)}%
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.5 }}>
            {result.feedback}
          </p>
        </div>
      )}
    </div>
  );
}

export function SandboxEmbedBlock({ block }: { block: LearningBlock }) {
  const { code, title, instructions } = block.payload;
  return (
    <div
      style={{
        padding: '18px 20px',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'rgba(56, 189, 248, 0.05)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase' }}>
          INTERACTIVE CODING SANDBOX (AST-VALIDATED)
        </span>
        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Isolated Sandbox</span>
      </div>

      <h4 style={{ margin: 0, fontSize: '1rem', color: '#ffffff' }}>
        {title || 'Hands-On Python Exercise'}
      </h4>
      {instructions && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#cbd5e1' }}>
          {instructions}
        </p>
      )}

      {code && (
        <pre
          style={{
            margin: 0,
            padding: '12px',
            borderRadius: 8,
            backgroundColor: '#05070e',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#38bdf8',
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            overflowX: 'auto',
          }}
        >
          <code>{code}</code>
        </pre>
      )}

      <a
        href="/labs"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 16px',
          borderRadius: 6,
          backgroundColor: 'rgba(56, 189, 248, 0.15)',
          border: '1px solid #38bdf8',
          color: '#ffffff',
          fontSize: '0.8rem',
          fontWeight: 700,
          textDecoration: 'none',
          alignSelf: 'flex-start',
        }}
      >
        Launch Interactive Lab →
      </a>
    </div>
  );
}
