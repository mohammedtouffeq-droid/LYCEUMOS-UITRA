'use client';

import React from 'react';
import { ACADEMIC_STICKERS, computeRankProgress } from '../../lib/supabaseMultiplayer';

export function RankCrestSvg({
  rp = 150,
  size = 44,
}: {
  rp?: number;
  size?: number;
}) {
  const meta = computeRankProgress(rp);
  const isApex = meta.family === 'CONQUEROR' || meta.family === 'ACE' || meta.family === 'CROWN';
  const isMid = meta.family === 'DIAMOND' || meta.family === 'PLATINUM' || meta.family === 'GOLD';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label={`Rank Crest ${meta.label}`}
      style={{ flexShrink: 0 }}
    >
      {/* Outer Geometric Shield / Crest */}
      <polygon
        points="32 3, 57 16, 52 47, 32 61, 12 47, 7 16"
        stroke="currentColor"
        strokeWidth={isApex ? '2.6' : '1.9'}
        fill="currentColor"
        fillOpacity={isApex ? '0.14' : '0.06'}
      />
      {isMid || isApex ? (
        <polygon
          points="32 9, 51 19, 47 44, 32 55, 17 44, 13 19"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray={meta.family === 'CONQUEROR' ? undefined : '3 2'}
        />
      ) : null}
      {isApex && (
        <>
          <path d="M18 25 L25 17 L32 24 L39 17 L46 25" stroke="currentColor" strokeWidth="2" />
          <circle cx="32" cy="14" r="2.2" fill="currentColor" />
        </>
      )}
      <text
        x="32"
        y="38"
        textAnchor="middle"
        fill="currentColor"
        fontSize={meta.family === 'CONQUEROR' ? '10' : '11'}
        fontWeight="800"
        fontFamily="monospace"
      >
        {meta.family.slice(0, 4)}
      </text>
    </svg>
  );
}

export function AcademicStickerCard({
  stickerId,
  compact = false,
}: {
  stickerId: string;
  compact?: boolean;
}) {
  const def = ACADEMIC_STICKERS.find(s => s.id === stickerId) || ACADEMIC_STICKERS[0];
  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: compact ? '8px 10px' : '12px 16px',
        borderRadius: 12,
        border: '1.5px solid var(--ly-color-text-primary)',
        background: 'var(--ly-color-surface-elevated)',
        minWidth: compact ? 86 : 132,
        textAlign: 'center',
        gap: 2,
      }}
    >
      <span
        style={{
          fontFamily: 'var(--ly-font-family-mono)',
          fontSize: compact ? 13 : 18,
          fontWeight: 800,
          letterSpacing: '0.06em',
        }}
      >
        [{def.code}]
      </span>
      <strong style={{ fontSize: compact ? 9.5 : 11.5, letterSpacing: '0.1em' }}>{def.title}</strong>
      {!compact && (
        <span style={{ fontSize: 10, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
          {def.sub}
        </span>
      )}
    </div>
  );
}
