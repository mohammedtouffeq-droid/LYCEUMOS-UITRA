'use client';

import React from 'react';
import Link from 'next/link';
import Icon, { type IconName } from '../Icons';

interface EcosystemItem {
  title: string;
  description: string;
  href: string;
  icon: IconName;
  badge?: string;
}

interface EcosystemGroup {
  name: string;
  eyebrow: string;
  items: EcosystemItem[];
}

const ECOSYSTEM_GROUPS: EcosystemGroup[] = [
  {
    name: 'Academic Mastery',
    eyebrow: 'LEARN',
    items: [
      {
        title: 'Global Learning OS',
        description: 'Deterministic curriculum progression with step-by-step verified execution.',
        href: '/learning-os',
        icon: 'sparkles',
      },
      {
        title: 'Canonical Curricula',
        description: '23 international academic boards with versioned syllabi and chapters.',
        href: '/curriculum',
        icon: 'book',
      },
      {
        title: 'Adaptive Practice',
        description: 'Question-level mastery grading with instant diagnostic feedback.',
        href: '/practice',
        icon: 'check',
      },
      {
        title: 'Personal Learning Graph',
        description: 'Knowledge dependency visualization and adaptive path recommendations.',
        href: '/learning-graph',
        icon: 'network',
      },
      {
        title: 'Learning Journey',
        description: 'Persistent memory engine tracking retention windows and micro-skills.',
        href: '/learning-journey',
        icon: 'compass',
      },
    ],
  },
  {
    name: 'Cognitive Intelligence',
    eyebrow: 'INTELLIGENCE',
    items: [
      {
        title: 'AI Tutor',
        description: 'Socratic dialogue, step hints, and error diagnosis for complex problems.',
        href: '/tutor',
        icon: 'mic',
      },
      {
        title: 'AI Brain',
        description: 'Deep conceptual explanations, flashcards, and multimodal synthesis.',
        href: '/ai-brain',
        icon: 'layers',
      },
      {
        title: 'Reality Check',
        description: 'Independent syllabus compliance verification with zero hallucination.',
        href: '/reality-check',
        icon: 'eye',
      },
    ],
  },
  {
    name: 'Focused Community',
    eyebrow: 'CONNECT',
    items: [
      {
        title: 'Study Rooms',
        description: 'Collaborative rooms for focused problem solving and group review.',
        href: '/study-rooms',
        icon: 'users',
      },
      {
        title: 'Lyceum Connect',
        description: 'Mutual-follow learner discovery and direct academic messaging.',
        href: '/social',
        icon: 'message',
      },
      {
        title: 'Live Study Calls',
        description: 'WebRTC powered peer audio-visual study sessions.',
        href: '/call',
        icon: 'mic',
      },
    ],
  },
  {
    name: 'Roles & Outcomes',
    eyebrow: 'OUTCOMES & PLATFORM',
    items: [
      {
        title: 'Teacher Portal',
        description: 'Curriculum delivery, assignment management, and student analytics.',
        href: '/teacher',
        icon: 'cap',
      },
      {
        title: 'Parent Oversight',
        description: 'Evidence-based mastery reporting and study time visibility.',
        href: '/parent',
        icon: 'heart',
      },
      {
        title: 'Advanced & Career Gaps',
        description: 'College pathways, skills mapping, and professional career goals.',
        href: '/advanced',
        icon: 'rocket',
      },
      {
        title: 'System Settings',
        description: 'Account preferences, accessibility, display themes, and privacy.',
        href: '/settings',
        icon: 'gear',
      },
    ],
  },
];

export function EcosystemNavigator() {
  return (
    <section
      className="ecosystem-navigator-section"
      aria-label="Everything Lyceum Ecosystem"
      role="region"
      style={{ marginTop: 24 }}
    >
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <span className="eyebrow">EVERYTHING LYCEUM</span>
          <h3 style={{ margin: '4px 0 0', fontSize: 22 }}>Platform Ecosystem & Destinations</h3>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 24 }}>
        {ECOSYSTEM_GROUPS.map(group => (
          <div key={group.name} className="ecosystem-group">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span className="badge" style={{ fontSize: 10, letterSpacing: '0.08em' }}>
                {group.eyebrow}
              </span>
              <h4 style={{ margin: 0, fontSize: 16, color: '#eef2ff' }}>{group.name}</h4>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 14,
              }}
            >
              {group.items.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="card ecosystem-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: '16px',
                    textDecoration: 'none',
                    color: 'inherit',
                    borderRadius: 14,
                    transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: 'rgba(125, 147, 255, 0.12)',
                        color: '#9db2ff',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Icon name={item.icon} size={16} />
                    </div>
                    <strong style={{ fontSize: 14, color: '#fff' }}>{item.title}</strong>
                  </div>
                  <p
                    className="muted"
                    style={{
                      margin: 0,
                      fontSize: 12,
                      lineHeight: 1.45,
                      flex: 1,
                    }}
                  >
                    {item.description}
                  </p>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#8fa7ff',
                      marginTop: 4,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    Explore →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
