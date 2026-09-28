'use client';

import React from 'react';
import {StatusBadge} from './StatusBadge';

// 1. Loading State
export interface LoadingStateProps {
  label?: string;
  description?: string;
  className?: string;
}

export function LoadingState({
  label = 'Loading your learning universe…',
  description,
  className = '',
}: LoadingStateProps) {
  return (
    <div
      className={`state state-loading ${className}`}
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--ly-spacing-2xl, 48px) var(--ly-spacing-lg, 24px)',
        textAlign: 'center',
      }}
    >
      <div
        className="orbital-loader"
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '2px solid rgba(82,118,245,0.15)',
          borderTopColor: 'var(--ly-color-accent, #6a8cff)',
          animation: 'spin 1.2s cubic-bezier(0.5,0,0.5,1) infinite',
          marginBottom: 16,
        }}
        aria-hidden="true"
      />
      <strong style={{fontSize: '1rem', color: 'var(--ly-color-text-primary, #ffffff)', marginBottom: 4}}>
        {label}
      </strong>
      {description && (
        <span style={{fontSize: '0.85rem', color: 'var(--ly-color-text-muted, #7c8899)'}}>
          {description}
        </span>
      )}
    </div>
  );
}

// 2. Empty State
export interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon = '✦',
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`state state-empty card ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--ly-spacing-2xl, 48px) var(--ly-spacing-lg, 24px)',
        textAlign: 'center',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        border: '1px dashed var(--ly-color-border-subtle, rgba(255,255,255,0.12))',
        backgroundColor: 'rgba(255,255,255,0.01)',
      }}
    >
      <div
        style={{
          fontSize: '1.75rem',
          color: 'var(--ly-color-accent, #6a8cff)',
          marginBottom: 12,
          opacity: 0.8,
        }}
        aria-hidden="true"
      >
        {icon}
      </div>
      <h3
        style={{
          margin: '0 0 6px 0',
          fontSize: 'var(--ly-font-size-lg, 1.15rem)',
          fontWeight: 700,
          color: 'var(--ly-color-text-primary, #ffffff)',
        }}
      >
        {title}
      </h3>
      <p
        style={{
          margin: '0 0 16px 0',
          maxWidth: '440px',
          fontSize: '0.875rem',
          lineHeight: 1.5,
          color: 'var(--ly-color-text-secondary, #b4becc)',
        }}
      >
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}

// 3. Error State
export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something needs attention',
  message,
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      className={`state state-error card ${className}`}
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
        padding: 'var(--ly-spacing-lg, 20px)',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor: 'rgba(239,68,68,0.06)',
        border: '1px solid rgba(239,68,68,0.25)',
      }}
    >
      <div>
        <strong style={{color: 'var(--ly-color-status-danger, #f87171)', display: 'block', marginBottom: 4}}>
          {title}
        </strong>
        <p style={{margin: 0, fontSize: '0.875rem', color: 'var(--ly-color-text-secondary, #b4becc)', lineHeight: 1.5}}>
          {message}
        </p>
      </div>
      {onRetry && (
        <button
          type="button"
          className="btn btn-ghost compact"
          onClick={onRetry}
          style={{flexShrink: 0}}
        >
          Try again
        </button>
      )}
    </div>
  );
}

// 4. Offline State
export interface OfflineStateProps {
  cachedItemsCount?: number;
  className?: string;
}

export function OfflineState({
  cachedItemsCount,
  className = '',
}: OfflineStateProps) {
  return (
    <div
      className={`state state-offline ${className}`}
      role="status"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 18px',
        borderRadius: 'var(--ly-radius-md, 12px)',
        backgroundColor: 'rgba(234,179,8,0.08)',
        border: '1px solid rgba(234,179,8,0.25)',
        fontSize: '0.85rem',
      }}
    >
      <span style={{color: '#facc15', fontSize: '1.1rem'}} aria-hidden="true">⚡</span>
      <div style={{flex: 1}}>
        <strong style={{color: '#fef08a'}}>Working Offline.</strong>
        <span style={{color: 'var(--ly-color-text-secondary, #b4becc)', marginLeft: 6}}>
          {cachedItemsCount
            ? `${cachedItemsCount} items available in local storage.`
            : 'Changes will sync automatically once connection is restored.'}
        </span>
      </div>
    </div>
  );
}

// 5. Locked State
export interface LockedStateProps {
  prerequisiteTitle?: string;
  unlockThreshold?: string;
  className?: string;
}

export function LockedState({
  prerequisiteTitle = 'Foundation Prerequisite',
  unlockThreshold,
  className = '',
}: LockedStateProps) {
  return (
    <div
      className={`state state-locked ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '16px 20px',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor: 'rgba(255,255,255,0.03)',
        border: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.08))',
        opacity: 0.85,
      }}
    >
      <span style={{fontSize: '1.25rem', color: 'var(--ly-color-text-muted, #7c8899)'}} aria-hidden="true">🔒</span>
      <div style={{flex: 1}}>
        <strong style={{display: 'block', color: 'var(--ly-color-text-primary, #ffffff)', fontSize: '0.9rem'}}>
          Module Locked
        </strong>
        <span style={{fontSize: '0.8rem', color: 'var(--ly-color-text-muted, #7c8899)'}}>
          Requires completion of <b>{prerequisiteTitle}</b> {unlockThreshold ? `(${unlockThreshold})` : ''}
        </span>
      </div>
      <StatusBadge intent="neutral" size="sm">Locked</StatusBadge>
    </div>
  );
}

// 6. Future State
export interface FutureStateProps {
  title: string;
  description: string;
  className?: string;
}

export function FutureState({
  title,
  description,
  className = '',
}: FutureStateProps) {
  return (
    <div
      className={`state state-future card ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        padding: '16px 20px',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor: 'rgba(168,85,247,0.04)',
        border: '1px solid rgba(168,85,247,0.2)',
      }}
    >
      <div>
        <strong style={{color: '#c084fc', display: 'block', marginBottom: 2}}>{title}</strong>
        <p style={{margin: 0, fontSize: '0.825rem', color: 'var(--ly-color-text-secondary, #b4becc)'}}>
          {description}
        </p>
      </div>
      <StatusBadge intent="future" size="sm">Future Capability</StatusBadge>
    </div>
  );
}

// 7. AI Thinking State
export interface AIThinkingStateProps {
  stage?: string;
  className?: string;
}

export function AIThinkingState({
  stage = 'Synthesizing Socratic response…',
  className = '',
}: AIThinkingStateProps) {
  return (
    <div
      className={`state state-ai-thinking ${className}`}
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 14px',
        borderRadius: 'var(--ly-radius-full, 9999px)',
        backgroundColor: 'rgba(82,118,245,0.12)',
        border: '1px solid rgba(82,118,245,0.3)',
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          backgroundColor: '#93c5fd',
          animation: 'pulse 1.5s ease-in-out infinite',
        }}
        aria-hidden="true"
      />
      <span style={{fontSize: '0.825rem', fontWeight: 600, color: '#93c5fd'}}>{stage}</span>
    </div>
  );
}

// 8. AI Streaming State
export interface AIStreamingStateProps {
  tokensCount?: number;
  className?: string;
}

export function AIStreamingState({
  tokensCount,
  className = '',
}: AIStreamingStateProps) {
  return (
    <div
      className={`state state-ai-streaming ${className}`}
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontSize: '0.78rem',
        color: 'var(--ly-color-text-muted, #7c8899)',
      }}
    >
      <span style={{color: 'var(--ly-color-accent, #6a8cff)'}} aria-hidden="true">✦</span>
      <span>Generating{typeof tokensCount === 'number' ? ` (${tokensCount} tokens)` : '…'}</span>
    </div>
  );
}

// 9. AI Error State
export interface AIErrorStateProps {
  onRetry?: () => void;
  className?: string;
}

export function AIErrorState({
  onRetry,
  className = '',
}: AIErrorStateProps) {
  return (
    <div
      className={`state state-ai-error card ${className}`}
      role="alert"
      style={{
        padding: '14px 18px',
        borderRadius: 'var(--ly-radius-md, 12px)',
        backgroundColor: 'rgba(239,68,68,0.06)',
        border: '1px solid rgba(239,68,68,0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
      }}
    >
      <span style={{fontSize: '0.85rem', color: 'var(--ly-color-status-danger, #f87171)'}}>
        AI Brain service temporarily unreachable. Standard practice and curriculum remain operational.
      </span>
      {onRetry && (
        <button type="button" className="btn btn-ghost compact" onClick={onRetry} style={{fontSize: '0.78rem'}}>
          Retry AI
        </button>
      )}
    </div>
  );
}

// 10. Content Unavailable State
export interface ContentUnavailableStateProps {
  subject: string;
  reason?: string;
  className?: string;
}

export function ContentUnavailableState({
  subject,
  reason = 'Curriculum license not available in this region or tier.',
  className = '',
}: ContentUnavailableStateProps) {
  return (
    <div
      className={`state state-unavailable card ${className}`}
      style={{
        padding: '24px',
        textAlign: 'center',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor: 'rgba(255,255,255,0.02)',
        border: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.08))',
      }}
    >
      <strong style={{color: 'var(--ly-color-text-primary, #ffffff)', display: 'block', marginBottom: 4}}>
        {subject} Unavailable
      </strong>
      <p style={{margin: 0, fontSize: '0.85rem', color: 'var(--ly-color-text-muted, #7c8899)'}}>
        {reason}
      </p>
    </div>
  );
}
