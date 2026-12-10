'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { logStudyActivity } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

type SimId = 'calculus' | 'fourier' | 'projectile' | 'waves' | 'orbit' | 'logic';

interface SimMeta {
  id: SimId;
  tag: string;
  title: string;
  subtitle: string;
  tutorQuery: string;
}

const SIMS: SimMeta[] = [
  {
    id: 'calculus',
    tag: 'CALCULUS',
    title: 'Derivative Limit & Riemann Integral',
    subtitle: 'Drag h -> 0 to watch the secant converge to the exact tangent, and increase N to converge Riemann area.',
    tutorQuery: 'Explain derivative limits and Riemann integrals intuitively',
  },
  {
    id: 'fourier',
    tag: 'SIGNALS',
    title: 'Fourier Epicycles & Harmonics',
    subtitle: 'Sum rotating circular vectors at harmonic frequencies to synthesize square, sawtooth, and triangle waves.',
    tutorQuery: 'Explain Fourier Series epicycles and odd harmonics for a square wave',
  },
  {
    id: 'projectile',
    tag: 'MECHANICS',
    title: 'Projectile Kinematics & Gravity',
    subtitle: 'Explore parabolic motion across Earth, Moon, Mars, and Jupiter with live velocity components and range formula.',
    tutorQuery: 'Explain projectile motion range, max height, and time of flight formulas',
  },
  {
    id: 'waves',
    tag: 'PHYSICS',
    title: 'Wave Superposition & Beats',
    subtitle: 'Combine two waves with independent frequencies and phase shift to observe constructive interference and beats.',
    tutorQuery: 'Explain wave superposition, constructive interference, and acoustic beats',
  },
  {
    id: 'orbit',
    tag: 'ASTROPHYSICS',
    title: 'Kepler Orbital Gravity Sandbox',
    subtitle: 'Adjust tangential velocity and G to observe circular, elliptical, and escape trajectories. Click to launch satellites.',
    tutorQuery: 'Explain Kepler laws of orbital mechanics and escape velocity',
  },
  {
    id: 'logic',
    tag: 'COMPUTING',
    title: 'Digital Logic Gates & Full Adder',
    subtitle: 'Toggle binary inputs A, B, and Carry-In to inspect live signal flow, Boolean expressions, and truth tables.',
    tutorQuery: 'Explain binary full adder circuits using XOR, AND, and OR logic gates',
  },
];

export default function StemVisualLabsPage() {
  const [sim, setSim] = useState<SimId>('calculus');
  const [playing, setPlaying] = useState<boolean>(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Calculus state
  const [calcFn, setCalcFn] = useState<'quad' | 'sin' | 'cubic'>('quad');
  const [calcX0, setCalcX0] = useState<number>(1.2);
  const [calcH, setCalcH] = useState<number>(1.4);
  const [calcN, setCalcN] = useState<number>(10);

  // Fourier state
  const [fourierN, setFourierN] = useState<number>(5);
  const [fourierWave, setFourierWave] = useState<'square' | 'sawtooth' | 'triangle'>('square');
  const [fourierSpeed, setFourierSpeed] = useState<number>(1.0);

  // Projectile state
  const [projV0, setProjV0] = useState<number>(36);
  const [projAngle, setProjAngle] = useState<number>(45);
  const [projG, setProjG] = useState<number>(9.81);

  // Waves state
  const [waveF1, setWaveF1] = useState<number>(2.0);
  const [waveF2, setWaveF2] = useState<number>(2.4);
  const [wavePhase, setWavePhase] = useState<number>(0);

  // Orbit state
  const [orbitG, setOrbitG] = useState<number>(950);
  const [orbitSpeed, setOrbitSpeed] = useState<number>(3.4);
  const orbitBodiesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; trail: Array<[number, number]> }>>([
    { x: 0, y: -115, vx: 3.05, vy: 0, trail: [] },
    { x: 0, y: 165, vx: -2.4, vy: 0.25, trail: [] },
  ]);

  // Logic gate state
  const [gateType, setGateType] = useState<'AND' | 'OR' | 'XOR' | 'NAND' | 'FULL_ADDER'>('FULL_ADDER');
  const [bitA, setBitA] = useState<0 | 1>(1);
  const [bitB, setBitB] = useState<0 | 1>(1);
  const [bitCin, setBitCin] = useState<0 | 1>(0);

  useEffect(() => {
    logStudyActivity('STEM Labs', `Opened ${sim.toUpperCase()} interactive simulation`, 1);
  }, [sim]);

  // Helper math for Calculus
  const evalCalc = (x: number) => {
    if (calcFn === 'sin') return Math.sin(x) * 1.8 + 1.5;
    if (calcFn === 'cubic') return 0.18 * x * x * x - 0.55 * x + 1.4;
    return 0.45 * x * x + 0.4;
  };
  const evalCalcDeriv = (x: number) => {
    if (calcFn === 'sin') return Math.cos(x) * 1.8;
    if (calcFn === 'cubic') return 0.54 * x * x - 0.55;
    return 0.9 * x;
  };

  // Main 60fps Canvas loop for canvas-based simulations
  useEffect(() => {
    if (sim === 'logic') return;
    let raf = 0;
    let t = 0;
    const fourierTrail: number[] = [];

    function render() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;

      // Pure obsidian architectural canvas
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      if (sim === 'calculus') {
        const ox = w * 0.36;
        const oy = h * 0.78;
        const sx = Math.min(w / 9, 76);
        const sy = Math.min(h / 6, 56);
        const toX = (x: number) => ox + x * sx;
        const toY = (y: number) => oy - y * sy;

        // Axes
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, oy);
        ctx.lineTo(w, oy);
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox, h);
        ctx.stroke();

        // Riemann integral rectangles on [0, 3]
        const a = 0;
        const b = 3;
        const dx = (b - a) / calcN;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.strokeStyle = 'rgba(255,255,255,0.32)';
        ctx.lineWidth = 1;
        for (let i = 0; i < calcN; i++) {
          const xi = a + (i + 0.5) * dx;
          const yi = evalCalc(xi);
          const rx = toX(a + i * dx);
          const rw = dx * sx;
          const ry = toY(Math.max(0, yi));
          const rh = Math.abs(yi * sy);
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeRect(rx, ry, rw, rh);
        }

        // Function curve
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        let started = false;
        for (let px = 0; px <= w; px += 2) {
          const x = (px - ox) / sx;
          const y = evalCalc(x);
          const py = toY(y);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();

        // Exact tangent line at x0 (dashed silver)
        const y0 = evalCalc(calcX0);
        const mExact = evalCalcDeriv(calcX0);
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(toX(calcX0 - 2.4), toY(y0 - 2.4 * mExact));
        ctx.lineTo(toX(calcX0 + 2.4), toY(y0 + 2.4 * mExact));
        ctx.stroke();
        ctx.restore();

        // Secant line between x0 and x0 + h (crisp bright)
        const x1 = calcX0 + calcH;
        const y1 = evalCalc(x1);
        const mSec = (y1 - y0) / calcH;
        ctx.strokeStyle = '#e4e4e7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(toX(calcX0 - 1.5), toY(y0 - 1.5 * mSec));
        ctx.lineTo(toX(x1 + 1.5), toY(y1 + 1.5 * mSec));
        ctx.stroke();

        // Points P and Q
        for (const [px, py, lbl] of [
          [toX(calcX0), toY(y0), 'P(x, f(x))'],
          [toX(x1), toY(y1), 'Q(x+h, f(x+h))'],
        ] as const) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillStyle = '#d4d4d8';
          ctx.fillText(lbl, px + 8, py - 8);
        }
      }

      if (sim === 'fourier') {
        const cx = w * 0.28;
        const cy = h * 0.5;
        const waveStartX = w * 0.54;
        let x = cx;
        let y = cy;

        for (let i = 0; i < fourierN; i++) {
          const prevX = x;
          const prevY = y;
          let n = 2 * i + 1;
          let radius = 0;
          if (fourierWave === 'square') {
            n = 2 * i + 1;
            radius = (86 * (4 / (n * Math.PI)));
          } else if (fourierWave === 'sawtooth') {
            n = i + 1;
            radius = (86 * (2 / (n * Math.PI))) * (i % 2 === 0 ? 1 : -1);
          } else {
            n = 2 * i + 1;
            radius = (86 * (8 / (Math.PI * Math.PI * n * n))) * (i % 2 === 0 ? 1 : -1);
          }

          x += radius * Math.cos(n * t);
          y += radius * Math.sin(n * t);

          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(prevX, prevY, Math.abs(radius), 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(x, y);
          ctx.stroke();
        }

        if (playing) {
          fourierTrail.unshift(y);
          if (fourierTrail.length > Math.floor(w - waveStartX - 24)) fourierTrail.pop();
        }

        // Connector beam
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(waveStartX, fourierTrail[0] ?? y);
        ctx.stroke();
        ctx.restore();

        // Synthesized wave
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        fourierTrail.forEach((wy, idx) => {
          const wx = waveStartX + idx;
          if (idx === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        });
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (sim === 'projectile') {
        const rad = (projAngle * Math.PI) / 180;
        const vx = projV0 * Math.cos(rad);
        const vy0 = projV0 * Math.sin(rad);
        const totalT = (2 * vy0) / projG;
        const maxRange = Math.max(10, vx * totalT);
        const maxH = Math.max(5, (vy0 * vy0) / (2 * projG));

        const padL = 46;
        const padB = 42;
        const scale = Math.min((w - padL - 36) / Math.max(maxRange, 120), (h - padB - 40) / Math.max(maxH, 55));

        const groundY = h - padB;
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padL, groundY);
        ctx.lineTo(w - 20, groundY);
        ctx.stroke();

        // Full analytical trajectory curve
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const ti = (i / 100) * totalT;
          const px = padL + vx * ti * scale;
          const py = groundY - (vy0 * ti - 0.5 * projG * ti * ti) * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated projectile along curve
        const simT = totalT > 0 ? (t * 1.4) % (totalT + 0.6) : 0;
        const curT = Math.min(simT, totalT);
        const curX = padL + vx * curT * scale;
        const curY = groundY - Math.max(0, vy0 * curT - 0.5 * projG * curT * curT) * scale;
        const curVy = vy0 - projG * curT;

        // Traced solid arc up to current time
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const ti = (i / 60) * curT;
          const px = padL + vx * ti * scale;
          const py = groundY - (vy0 * ti - 0.5 * projG * ti * ti) * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Velocity vector arrow
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(curX, curY);
        ctx.lineTo(curX + vx * 1.2, curY - curVy * 1.2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(curX, curY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Apex indicator
        const apexX = padL + vx * (totalT / 2) * scale;
        const apexY = groundY - maxH * scale;
        ctx.fillStyle = '#a1a1aa';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(`Apex H=${maxH.toFixed(1)}m`, apexX - 36, Math.max(18, apexY - 12));
        ctx.fillText(`Range R=${maxRange.toFixed(1)}m`, Math.min(w - 130, padL + maxRange * scale - 40), groundY + 20);
      }

      if (sim === 'waves') {
        const phaseRad = (wavePhase * Math.PI) / 180;
        const mid1 = h * 0.25;
        const mid2 = h * 0.5;
        const midSum = h * 0.78;
        const amp = Math.min(34, h * 0.09);

        const drawWave = (yCenter: number, color: string, width: number, evalY: (u: number) => number, label: string) => {
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, yCenter);
          ctx.lineTo(w, yCenter);
          ctx.stroke();

          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          for (let px = 0; px <= w; px += 2) {
            const u = (px / w) * Math.PI * 6;
            const py = yCenter - evalY(u);
            if (px === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.fillStyle = '#a1a1aa';
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillText(label, 14, yCenter - amp - 6);
        };

        drawWave(mid1, 'rgba(255,255,255,0.45)', 1.5, u => amp * Math.sin(waveF1 * u - t * 2.4), `Wave 1 · f1=${waveF1.toFixed(1)} Hz`);
        drawWave(mid2, 'rgba(255,255,255,0.45)', 1.5, u => amp * Math.sin(waveF2 * u - t * 2.4 + phaseRad), `Wave 2 · f2=${waveF2.toFixed(1)} Hz · phase=${wavePhase} deg`);
        drawWave(
          midSum,
          '#ffffff',
          2.4,
          u => amp * 0.65 * (Math.sin(waveF1 * u - t * 2.4) + Math.sin(waveF2 * u - t * 2.4 + phaseRad)),
          `Superposition y1 + y2 · Beat Freq = ${Math.abs(waveF1 - waveF2).toFixed(2)} Hz`
        );
      }

      if (sim === 'orbit') {
        const cx = w / 2;
        const cy = h / 2;

        // Central star
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();

        const bodies = orbitBodiesRef.current;
        for (const b of bodies) {
          if (playing) {
            const d2 = Math.max(280, b.x * b.x + b.y * b.y);
            const d = Math.sqrt(d2);
            const acc = orbitG / d2;
            b.vx += (-acc * b.x) / d * 0.25;
            b.vy += (-acc * b.y) / d * 0.25;
            b.x += b.vx;
            b.y += b.vy;
            b.trail.push([b.x, b.y]);
            if (b.trail.length > 160) b.trail.shift();
          }

          if (b.trail.length > 1) {
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            b.trail.forEach(([tx, ty], i) => {
              if (i === 0) ctx.moveTo(cx + tx, cy + ty);
              else ctx.lineTo(cx + tx, cy + ty);
            });
            ctx.stroke();
          }

          ctx.fillStyle = '#e4e4e7';
          ctx.beginPath();
          ctx.arc(cx + b.x, cy + b.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (playing) {
        t += 0.025 * (sim === 'fourier' ? fourierSpeed : 1);
      }
      raf = requestAnimationFrame(render);
    }

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [sim, playing, calcFn, calcX0, calcH, calcN, fourierN, fourierWave, fourierSpeed, projV0, projAngle, projG, waveF1, waveF2, wavePhase, orbitG]);

  function handleOrbitClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (sim !== 'orbit') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const r = Math.max(25, Math.hypot(x, y));
    // Perpendicular tangential launch velocity
    const vx = (-y / r) * orbitSpeed;
    const vy = (x / r) * orbitSpeed;
    orbitBodiesRef.current = [...orbitBodiesRef.current.slice(-7), { x, y, vx, vy, trail: [] }];
  }

  // Computed live telemetry
  const calcY0 = evalCalc(calcX0);
  const calcExactSlope = evalCalcDeriv(calcX0);
  const calcSecantSlope = (evalCalc(calcX0 + calcH) - calcY0) / calcH;
  const riemannArea = Array.from({ length: calcN }, (_, i) => {
    const dx = 3 / calcN;
    return evalCalc((i + 0.5) * dx) * dx;
  }).reduce((a, b) => a + b, 0);

  const projRad = (projAngle * Math.PI) / 180;
  const projT = (2 * projV0 * Math.sin(projRad)) / projG;
  const projH = (projV0 * projV0 * Math.sin(projRad) * Math.sin(projRad)) / (2 * projG);
  const projR = (projV0 * projV0 * Math.sin(2 * projRad)) / projG;

  // Logic gate evaluation
  const logicEval = (a: number, b: number, c: number) => {
    if (gateType === 'AND') return { out: a & b, cout: 0, expr: 'Y = A · B' };
    if (gateType === 'OR') return { out: a | b, cout: 0, expr: 'Y = A + B' };
    if (gateType === 'XOR') return { out: a ^ b, cout: 0, expr: 'Y = A ⊕ B' };
    if (gateType === 'NAND') return { out: (a & b) ^ 1, cout: 0, expr: 'Y = NOT(A · B)' };
    const sum = a ^ b ^ c;
    const cout = (a & b) | (c & (a ^ b));
    return { out: sum, cout, expr: 'Sum = A ⊕ B ⊕ Cin · Cout = (A·B) + Cin·(A ⊕ B)' };
  };
  const currentLogic = logicEval(bitA, bitB, bitCin);
  const activeMeta = SIMS.find(s => s.id === sim)!;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header + Simulation Selector */}
      <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              INTERACTIVE STEM VISUAL LABS · FIRST-PRINCIPLES 60FPS SIMULATIONS
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, margin: '4px 0 4px', letterSpacing: '-0.025em' }}>
              {activeMeta.title}
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ly-color-text-secondary)' }}>
              {activeMeta.subtitle}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {sim !== 'logic' && (
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }} onClick={() => setPlaying(p => !p)}>
                {playing ? 'Pause' : 'Play'}
              </button>
            )}
            <Link
              href={`/tutor?q=${encodeURIComponent(activeMeta.tutorQuery)}`}
              className="btn btn-primary"
              style={{ padding: '7px 14px', fontSize: 12 }}
            >
              Ask AI Tutor
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {SIMS.map(s => (
            <button
              key={s.id}
              type="button"
              className={sim === s.id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '6px 13px', fontSize: 12 }}
              onClick={() => setSim(s.id)}
            >
              {s.tag} · {s.title.split('&')[0].trim()}
            </button>
          ))}
        </div>
      </section>

      {/* Main Split: Live Canvas/Circuit + Interactive Parameter Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(280px, 1fr)', gap: 16 }}>
        {/* Visualization Stage */}
        <section className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 440, display: 'flex', flexDirection: 'column' }}>
          {sim !== 'logic' ? (
            <canvas
              ref={canvasRef}
              onClick={handleOrbitClick}
              style={{
                width: '100%',
                height: 460,
                display: 'block',
                cursor: sim === 'orbit' ? 'crosshair' : 'default',
              }}
            />
          ) : (
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20, flex: 1, justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 13, fontWeight: 700 }}>
                  {currentLogic.expr}
                </div>
                <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11.5 }}>
                  Active Circuit: {gateType.replace('_', ' ')}
                </span>
              </div>

              {/* Interactive SVG Gate Schematic */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: 18,
                  padding: 20,
                  borderRadius: 12,
                  border: '1px solid var(--ly-color-border-default)',
                  background: 'var(--ly-color-surface-inset)',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button type="button" className={bitA ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setBitA(v => (v ? 0 : 1))} style={{ padding: '10px 14px', fontFamily: 'var(--ly-font-family-mono)' }}>
                    Input A = {bitA}
                  </button>
                  <button type="button" className={bitB ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setBitB(v => (v ? 0 : 1))} style={{ padding: '10px 14px', fontFamily: 'var(--ly-font-family-mono)' }}>
                    Input B = {bitB}
                  </button>
                  {gateType === 'FULL_ADDER' && (
                    <button type="button" className={bitCin ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setBitCin(v => (v ? 0 : 1))} style={{ padding: '10px 14px', fontFamily: 'var(--ly-font-family-mono)' }}>
                      Carry In = {bitCin}
                    </button>
                  )}
                </div>

                <div
                  style={{
                    width: 120,
                    height: 110,
                    borderRadius: 14,
                    border: '2px solid var(--ly-color-border-strong)',
                    background: 'var(--ly-color-surface-default)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--ly-font-family-mono)',
                  }}
                >
                  <div style={{ fontSize: 10, color: 'var(--ly-color-text-muted)' }}>LOGIC CORE</div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{gateType.replace('_', ' ')}</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--ly-color-border-strong)',
                      background: currentLogic.out ? 'var(--ly-color-primary-base)' : 'var(--ly-color-surface-default)',
                      color: currentLogic.out ? 'var(--ly-color-primary-contrast)' : 'var(--ly-color-text-primary)',
                      fontFamily: 'var(--ly-font-family-mono)',
                      fontWeight: 700,
                      textAlign: 'center',
                    }}
                  >
                    {gateType === 'FULL_ADDER' ? 'SUM' : 'OUT'} = {currentLogic.out}
                  </div>
                  {gateType === 'FULL_ADDER' && (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        border: '1px solid var(--ly-color-border-strong)',
                        background: currentLogic.cout ? 'var(--ly-color-primary-base)' : 'var(--ly-color-surface-default)',
                        color: currentLogic.cout ? 'var(--ly-color-primary-contrast)' : 'var(--ly-color-text-primary)',
                        fontFamily: 'var(--ly-font-family-mono)',
                        fontWeight: 700,
                        textAlign: 'center',
                      }}
                    >
                      CARRY OUT = {currentLogic.cout}
                    </div>
                  )}
                </div>
              </div>

              {/* Complete Live Truth Table */}
              <div style={{ overflowX: 'auto', border: '1px solid var(--ly-color-border-default)', borderRadius: 10 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: 'var(--ly-color-surface-inset)' }}>
                      <th style={{ padding: 8, textAlign: 'center' }}>A</th>
                      <th style={{ padding: 8, textAlign: 'center' }}>B</th>
                      {gateType === 'FULL_ADDER' && <th style={{ padding: 8, textAlign: 'center' }}>Cin</th>}
                      <th style={{ padding: 8, textAlign: 'center' }}>{gateType === 'FULL_ADDER' ? 'Sum' : 'Out'}</th>
                      {gateType === 'FULL_ADDER' && <th style={{ padding: 8, textAlign: 'center' }}>Cout</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(gateType === 'FULL_ADDER'
                      ? [
                          [0, 0, 0],
                          [0, 0, 1],
                          [0, 1, 0],
                          [0, 1, 1],
                          [1, 0, 0],
                          [1, 0, 1],
                          [1, 1, 0],
                          [1, 1, 1],
                        ]
                      : [
                          [0, 0, 0],
                          [0, 1, 0],
                          [1, 0, 0],
                          [1, 1, 0],
                        ]
                    ).map(([a, b, c], idx) => {
                      const r = logicEval(a, b, c);
                      const isCur = a === bitA && b === bitB && (gateType !== 'FULL_ADDER' || c === bitCin);
                      return (
                        <tr
                          key={idx}
                          style={{
                            background: isCur ? 'var(--ly-color-surface-active)' : 'transparent',
                            fontWeight: isCur ? 700 : 400,
                            borderTop: '1px solid var(--ly-color-border-default)',
                          }}
                        >
                          <td style={{ padding: 7, textAlign: 'center' }}>{a}</td>
                          <td style={{ padding: 7, textAlign: 'center' }}>{b}</td>
                          {gateType === 'FULL_ADDER' && <td style={{ padding: 7, textAlign: 'center' }}>{c}</td>}
                          <td style={{ padding: 7, textAlign: 'center' }}>{r.out}</td>
                          {gateType === 'FULL_ADDER' && <td style={{ padding: 7, textAlign: 'center' }}>{r.cout}</td>}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Right Controls & Real-Time Equations Panel */}
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            LIVE PARAMETERS &amp; EQUATIONS
          </div>

          {sim === 'calculus' && (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {([['quad', '0.45x^2 + 0.4'], ['sin', '1.8 sin(x) + 1.5'], ['cubic', '0.18x^3 - 0.55x']] as const).map(([id, lbl]) => (
                  <button key={id} type="button" className={calcFn === id ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={() => setCalcFn(id)}>
                    {lbl}
                  </button>
                ))}
              </div>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Point x0 = {calcX0.toFixed(2)}</span>
                <input type="range" min="-2" max="3" step="0.05" value={calcX0} onChange={e => setCalcX0(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Secant Step h = {calcH.toFixed(2)} (drag toward 0.05!)</span>
                <input type="range" min="0.05" max="2.2" step="0.05" value={calcH} onChange={e => setCalcH(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Riemann Rectangles N = {calcN} (on [0, 3])</span>
                <input type="range" min="2" max="48" step="1" value={calcN} onChange={e => setCalcN(Number(e.target.value))} />
              </label>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>f({calcX0.toFixed(2)}) = {calcY0.toFixed(3)}</div>
                <div>Secant Slope = {calcSecantSlope.toFixed(4)}</div>
                <div>Exact f&apos;(x0) = {calcExactSlope.toFixed(4)}</div>
                <div>Error |Sec - Exact| = {Math.abs(calcSecantSlope - calcExactSlope).toFixed(4)}</div>
                <div>Riemann Area [0, 3] ≈ {riemannArea.toFixed(4)}</div>
              </div>
            </>
          )}

          {sim === 'fourier' && (
            <>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['square', 'sawtooth', 'triangle'] as const).map(w => (
                  <button key={w} type="button" className={fourierWave === w ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '5px 11px', fontSize: 12, textTransform: 'capitalize' }} onClick={() => setFourierWave(w)}>
                    {w}
                  </button>
                ))}
              </div>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Harmonics N = {fourierN}</span>
                <input type="range" min="1" max="19" step="1" value={fourierN} onChange={e => setFourierN(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Angular Speed = {fourierSpeed.toFixed(1)}x</span>
                <input type="range" min="0.2" max="3" step="0.1" value={fourierSpeed} onChange={e => setFourierSpeed(Number(e.target.value))} />
              </label>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, lineHeight: 1.6 }}>
                f(t) = Σ a_n sin(n·ω·t)<br />
                Active Epicycles: {fourierN}<br />
                Highest Harmonic: {fourierWave === 'sawtooth' ? fourierN : 2 * fourierN - 1}ω
              </div>
            </>
          )}

          {sim === 'projectile' && (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {([['Earth (9.81)', 9.81], ['Moon (1.62)', 1.62], ['Mars (3.71)', 3.71], ['Jupiter (24.8)', 24.79]] as const).map(([lbl, g]) => (
                  <button key={lbl} type="button" className={Math.abs(projG - g) < 0.1 ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={() => setProjG(g)}>
                    {lbl}
                  </button>
                ))}
              </div>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Launch Speed v0 = {projV0} m/s</span>
                <input type="range" min="12" max="60" step="1" value={projV0} onChange={e => setProjV0(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Launch Angle θ = {projAngle}°</span>
                <input type="range" min="10" max="85" step="1" value={projAngle} onChange={e => setProjAngle(Number(e.target.value))} />
              </label>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>Time of Flight T = 2v0·sin(θ)/g = {projT.toFixed(2)} s</div>
                <div>Max Height H = v0²·sin²(θ)/(2g) = {projH.toFixed(2)} m</div>
                <div>Horizontal Range R = v0²·sin(2θ)/g = {projR.toFixed(2)} m</div>
              </div>
            </>
          )}

          {sim === 'waves' && (
            <>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Frequency f1 = {waveF1.toFixed(1)} Hz</span>
                <input type="range" min="0.5" max="6" step="0.1" value={waveF1} onChange={e => setWaveF1(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Frequency f2 = {waveF2.toFixed(1)} Hz</span>
                <input type="range" min="0.5" max="6" step="0.1" value={waveF2} onChange={e => setWaveF2(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Phase Shift φ = {wavePhase}° (180° = Destructive!)</span>
                <input type="range" min="0" max="360" step="15" value={wavePhase} onChange={e => setWavePhase(Number(e.target.value))} />
              </label>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, lineHeight: 1.6 }}>
                Beat Frequency |f1 - f2| = {Math.abs(waveF1 - waveF2).toFixed(2)} Hz<br />
                Mode: {Math.abs(waveF1 - waveF2) < 0.05 && wavePhase === 180 ? 'Total Destructive Cancellation' : Math.abs(waveF1 - waveF2) < 0.05 && wavePhase === 0 ? 'Pure Constructive Amplification' : 'Acoustic Beat Modulation'}
              </div>
            </>
          )}

          {sim === 'orbit' && (
            <>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Gravity Constant G = {orbitG}</span>
                <input type="range" min="300" max="2200" step="50" value={orbitG} onChange={e => setOrbitG(Number(e.target.value))} />
              </label>
              <label style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>New Satellite Launch Speed = {orbitSpeed.toFixed(1)}</span>
                <input type="range" min="1.2" max="6.5" step="0.2" value={orbitSpeed} onChange={e => setOrbitSpeed(Number(e.target.value))} />
              </label>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() => {
                  orbitBodiesRef.current = [
                    { x: 0, y: -115, vx: 3.05, vy: 0, trail: [] },
                    { x: 0, y: 165, vx: -2.4, vy: 0.25, trail: [] },
                  ];
                }}
              >
                Reset Orbits
              </button>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, lineHeight: 1.6 }}>
                F = G·M·m / r²<br />
                Click anywhere on the dark orbital plane to inject a new satellite in tangential orbit.
              </div>
            </>
          )}

          {sim === 'logic' && (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['FULL_ADDER', 'XOR', 'AND', 'OR', 'NAND'] as const).map(g => (
                  <button key={g} type="button" className={gateType === g ? 'btn btn-primary' : 'btn btn-ghost'} style={{ padding: '6px 11px', fontSize: 12 }} onClick={() => setGateType(g)}>
                    {g.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-default)', fontSize: 12.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
                Modern CPUs execute arithmetic by chaining Full Adder circuits together — every 64-bit integer addition uses 64 binary full adders propagating carry bits in nanoseconds.
              </div>
            </>
          )}

          {/* PRO Lab Observation Exporter & Cross-Studio Bridge */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '7px 11px', fontSize: 11.5 }}
              onClick={() => {
                const summary = [
                  `# Lyceum STEM Visual Lab Observation (${sim.toUpperCase()})`,
                  `Timestamp: ${new Date().toISOString()}`,
                  sim === 'calculus'
                    ? `Function: ${calcFn} | x0=${calcX0.toFixed(2)} | f(x0)=${calcY0.toFixed(3)} | Secant=${calcSecantSlope.toFixed(4)} | Exact f'=${calcExactSlope.toFixed(4)} | Riemann [0,3]=${riemannArea.toFixed(4)}`
                    : sim === 'projectile'
                      ? `v0=${projV0} m/s | angle=${projAngle} deg | g=${projG} | T=${projT.toFixed(2)}s | H=${projH.toFixed(2)}m | R=${projR.toFixed(2)}m`
                      : sim === 'fourier'
                        ? `Wave=${fourierWave} | Harmonics N=${fourierN} | Speed=${fourierSpeed}x`
                        : sim === 'waves'
                          ? `f1=${waveF1} Hz | f2=${waveF2} Hz | Phase=${wavePhase} deg | Beat=${Math.abs(waveF1 - waveF2).toFixed(2)} Hz`
                          : sim === 'orbit'
                            ? `Gravity G=${orbitG} | Launch Speed=${orbitSpeed}`
                            : `Digital Logic Gate: ${gateType}`,
                ].join('\n');
                downloadTextFile(`lyceum-lab-${sim}-report.md`, summary, 'text/markdown;charset=utf-8');
                logStudyActivity('STEM Labs', `Exported ${sim} lab observation sheet`, 1);
              }}
            >
              Export Lab Report (.md)
            </button>
            <Link href="/graphing" className="btn btn-primary" style={{ padding: '7px 11px', fontSize: 11.5, textDecoration: 'none' }}>
              Open Graphing &amp; Calculus Lab
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
