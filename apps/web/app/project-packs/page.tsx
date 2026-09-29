'use client';

import React, { useState, useEffect } from 'react';

interface ProjectPack {
  id: string;
  title: string;
  subject: string;
  grade: string;
  duration: string;
  difficulty: string;
  description: string;
  milestones: string[];
  materials: string[];
  rubric_focus: string;
}

export default function ProjectPacksPage() {
  const [packs, setPacks] = useState<ProjectPack[]>([]);
  const [activePack, setActivePack] = useState<ProjectPack | null>(null);
  const [checkedMilestones, setCheckedMilestones] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function loadPacks() {
      try {
        const res = await fetch('http://127.0.0.1:8000/api/classroom-powerhouse/project-packs');
        const data = await res.json();
        setPacks(data);
        if (data.length > 0) setActivePack(data[0]);
      } catch (e) {}
    }
    loadPacks();
  }, []);

  function toggleMilestone(idx: number) {
    const key = `${activePack?.id}_${idx}`;
    setCheckedMilestones(prev => ({ ...prev, [key]: !prev[key] }));
  }

  const completedCount = activePack?.milestones.filter((_, i) => checkedMilestones[`${activePack.id}_${i}`]).length || 0;
  const progressPct = activePack ? Math.round((completedCount / activePack.milestones.length) * 100) : 0;

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '28px 16px', color: '#f8fafc' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(99, 102, 241, 0.35)',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(99, 102, 241, 0.2)', border: '1px solid rgba(99, 102, 241, 0.4)', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: '#818cf8', marginBottom: '12px' }}>
          <span>📦</span> PROJECT PACKS • REAL-WORLD STEM & INQUIRY EXPEDITIONS
        </div>
        <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
          Project-Based Learning Packs
        </h1>
        <p style={{ fontSize: '15px', color: '#94a3b8', margin: 0, lineHeight: 1.5, maxWidth: '750px' }}>
          Step-by-step expedition guides connecting classroom theory with engineering prototypes, scientific journals, and real-world impact assessments.
        </p>
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {/* Left: Pack Selection */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {packs.map(p => (
            <div
              key={p.id}
              onClick={() => setActivePack(p)}
              style={{
                background: activePack?.id === p.id ? 'rgba(99, 102, 241, 0.2)' : 'rgba(15, 23, 42, 0.75)',
                border: activePack?.id === p.id ? '1px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '16px',
                padding: '20px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: activePack?.id === p.id ? '0 8px 25px rgba(99, 102, 241, 0.25)' : 'none'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: '#818cf8', fontWeight: 700 }}>{p.subject}</span>
                <span style={{ fontSize: '11px', padding: '2px 8px', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', color: '#94a3b8' }}>
                  {p.duration}
                </span>
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
                {p.title}
              </h3>
              <p style={{ fontSize: '13px', color: '#cbd5e1', margin: 0, lineHeight: 1.5 }}>
                {p.description}
              </p>
            </div>
          ))}
        </div>

        {/* Right: Active Pack Details & Milestone Tracker */}
        {activePack && (
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '20px', padding: '28px', boxShadow: '0 16px 40px rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div>
                <span style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 700 }}>{activePack.grade} • {activePack.difficulty}</span>
                <h2 style={{ fontSize: '24px', fontWeight: 900, margin: '4px 0 0 0', color: '#ffffff' }}>
                  {activePack.title}
                </h2>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '22px', fontWeight: 900, color: progressPct === 100 ? '#4ade80' : '#818cf8' }}>
                  {progressPct}%
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Progress</div>
              </div>
            </div>

            {/* Milestones Checklist */}
            <div style={{ marginBottom: '24px' }}>
              <h4 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 12px 0', color: '#cbd5e1' }}>
                🚩 Expedition Milestones ({completedCount} of {activePack.milestones.length} Completed)
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activePack.milestones.map((m, idx) => {
                  const isDone = !!checkedMilestones[`${activePack.id}_${idx}`];
                  return (
                    <div
                      key={idx}
                      onClick={() => toggleMilestone(idx)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        background: isDone ? 'rgba(34, 197, 94, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                        border: isDone ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(255, 255, 255, 0.06)',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => {}}
                        style={{ width: '18px', height: '18px', accentColor: '#22c55e', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '14px', color: isDone ? '#4ade80' : '#e2e8f0', textDecoration: isDone ? 'line-through' : 'none', fontWeight: isDone ? 600 : 400 }}>
                        {m}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Materials & Kit */}
            <div style={{ background: 'rgba(0,0,0,0.25)', borderRadius: '14px', padding: '18px', marginBottom: '20px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 8px 0', color: '#fbbf24' }}>
                🔬 Suggested Lab Materials & Simulation Kit
              </h4>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {activePack.materials.map((mat, i) => (
                  <span key={i} style={{ padding: '4px 10px', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', fontSize: '12px', color: '#cbd5e1' }}>
                    • {mat}
                  </span>
                ))}
              </div>
            </div>

            {/* Rubric Focus */}
            <div style={{ padding: '14px', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '12px', fontSize: '13px', color: '#c7d2fe' }}>
              <strong>Evaluation Rubric Focus:</strong> {activePack.rubric_focus}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
