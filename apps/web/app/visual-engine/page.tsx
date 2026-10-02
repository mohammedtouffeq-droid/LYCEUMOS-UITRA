'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AppShell } from '../../lib/shell/AppShell';
import { PageHeader } from '../../lib/shell/PageHeader';
import { ContentContainer } from '../../lib/shell/ContentContainer';
import { StatusBadge } from '../../lib/experience/StatusBadge';
import Icon from '../../components/Icons';

interface ConceptStep {
  t: number;
  action: string;
  label: string;
  highlight: string;
}

interface ConceptModel {
  id: string;
  title: string;
  category: string;
  summary: string;
  duration_seconds: number;
  default_controls: Record<string, number>;
  narration: string[];
  steps: ConceptStep[];
}

const DEFAULT_PRESETS: ConceptModel[] = [
  {
    id: 'algebra_expansion',
    title: '(a + b)² Geometric Algebraic Dissection',
    category: 'Algebra & Geometry',
    summary: 'Visual proof of (a+b)² = a² + 2ab + b² by dissecting a square into 4 sub-areas.',
    duration_seconds: 12,
    default_controls: { a: 150, b: 90 },
    narration: [
      'We start with a square of total side length a plus b.',
      'Dissecting into sub-regions reveals a square of area a squared, another of b squared, and two rectangles of area a times b.',
      'Summing the four sub-areas gives a squared plus two a b plus b squared.'
    ],
    steps: [
      { t: 0, action: 'init', label: 'Total Square (a+b)²', highlight: 'outer' },
      { t: 4, action: 'slice', label: 'Dissecting Sub-areas', highlight: 'inner' },
      { t: 8, action: 'label', label: 'Summing: a² + 2ab + b²', highlight: 'sum' }
    ]
  },
  {
    id: 'calculus_derivative',
    title: 'Calculus: Secant to Tangent Derivative Limit',
    category: 'Calculus',
    summary: 'Watch the secant line between (x, f(x)) and (x+Δx, f(x+Δx)) converge into the exact instantaneous tangent line as Δx → 0.',
    duration_seconds: 12,
    default_controls: { deltaX: 80 },
    narration: [
      'Consider the curve f of x equals x squared.',
      'The secant line measures the average rate of change between two points separated by delta x.',
      'As delta x shrinks towards zero, the secant line rotates into the exact instantaneous tangent line.'
    ],
    steps: [
      { t: 0, action: 'curve', label: 'Function f(x) = x²', highlight: 'curve' },
      { t: 4, action: 'secant', label: 'Secant Line (Average Rate)', highlight: 'secant' },
      { t: 8, action: 'limit', label: 'Limit Δx → 0 (Derivative f\'(x))', highlight: 'tangent' }
    ]
  },
  {
    id: 'fourier_epicycles',
    title: 'Fourier Series: Epicycles & Harmonic Waves',
    category: 'Analysis & Signals',
    summary: 'Approximating a square wave by summing rotating circular epicycles at odd harmonics (1, 3, 5, 7, ...).',
    duration_seconds: 15,
    default_controls: { harmonics: 5 },
    narration: [
      'Any periodic waveform can be decomposed into an infinite sum of simple sine waves.',
      'Rotating circular vectors called epicycles trace out harmonic components at odd frequencies.',
      'Adding more harmonics sharpens the edges, synthesizing a crisp square wave.'
    ],
    steps: [
      { t: 0, action: 'first_circle', label: 'Fundamental Frequency (n=1)', highlight: 'circle1' },
      { t: 5, action: 'harmonics', label: 'Adding Odd Harmonics (n=3, 5)', highlight: 'circles' },
      { t: 10, action: 'wave', label: 'Synthesized Square Wave', highlight: 'wave' }
    ]
  },
  {
    id: 'pythagoras_proof',
    title: 'Pythagorean Theorem: Geometric Square Dissection',
    category: 'Geometry',
    summary: 'Visual dynamic proof that the square on the hypotenuse equals the sum of the squares on the two adjacent sides: a² + b² = c².',
    duration_seconds: 12,
    default_controls: { a: 120, b: 160 },
    narration: [
      'Take a right-angled triangle with legs a and b, and hypotenuse c.',
      'Construct squares on all three sides with areas a squared, b squared, and c squared.',
      'The sum of the blue square area and the green square area exactly equals the golden hypotenuse square.'
    ],
    steps: [
      { t: 0, action: 'triangle', label: 'Right Triangle ABC', highlight: 'triangle' },
      { t: 4, action: 'squares', label: 'Constructing Squares a² and b²', highlight: 'legs' },
      { t: 8, action: 'proof', label: 'a² + b² = c²', highlight: 'hypotenuse' }
    ]
  },
  {
    id: 'eigenvectors',
    title: 'Linear Algebra: Eigenvectors & Matrix Transformation',
    category: 'Linear Algebra',
    summary: 'Visualizing how matrices transform the 2D plane and discovering the special directions that do not rotate: A·v = λ·v.',
    duration_seconds: 12,
    default_controls: { theta: 45 },
    narration: [
      'A matrix transformation stretches and rotates the two-dimensional coordinate grid.',
      'Most vectors change their direction during the transformation.',
      'Eigenvectors are the invariant axes that only stretch or shrink by a factor of lambda without rotating.'
    ],
    steps: [
      { t: 0, action: 'grid', label: 'Standard Coordinate Grid', highlight: 'grid' },
      { t: 4, action: 'transform', label: 'Matrix Linear Shear & Stretch', highlight: 'shear' },
      { t: 8, action: 'eigen', label: 'Eigenvectors Invariant Directions (Av = λv)', highlight: 'eigen' }
    ]
  }
];

export default function VisualEnginePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTab, setActiveTab] = useState<'animator' | 'protege'>('animator');
  
  // Model state initialized with rich presets
  const [presets, setPresets] = useState<ConceptModel[]>(DEFAULT_PRESETS);
  const [selectedConcept, setSelectedConcept] = useState<ConceptModel | null>(DEFAULT_PRESETS[0]);
  const [prompt, setPrompt] = useState('');
  const [compiling, setCompiling] = useState(false);

  // Playback & Animation state
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackTime, setPlaybackTime] = useState(0); // in seconds
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [controls, setControls] = useState<Record<string, number>>(DEFAULT_PRESETS[0].default_controls || { a: 150, b: 90 });
  const lastSpokenIndexRef = useRef<number>(-1);

  // Protégé Engine State
  const [protegeTopic, setProtegeTopic] = useState("Newton's Third Law (Horse & Cart Paradox)");
  const [userExplanation, setUserExplanation] = useState("");
  const [protegeBusy, setProtegeBusy] = useState(false);
  const [protegeFeedback, setProtegeFeedback] = useState<any>(null);
  const [crashSimState, setCrashSimState] = useState<{ active: boolean; type: string; progress: number }>({
    active: false,
    type: 'idle',
    progress: 0
  });

  // 1. Fetch presets on mount (with fallback to DEFAULT_PRESETS)
  useEffect(() => {
    fetch('/api/visual-engine/presets')
      .then(r => r.json())
      .then(data => {
        if (data.presets && data.presets.length > 0) {
          setPresets(data.presets);
          setSelectedConcept(data.presets[0]);
          setControls(data.presets[0].default_controls || {});
        }
      })
      .catch(() => {});
  }, []);

  // 2. Playback Timer Loop
  useEffect(() => {
    if (!isPlaying || !selectedConcept) return;

    const interval = 50; // ms
    const timer = setInterval(() => {
      setPlaybackTime(prev => {
        const next = prev + (interval / 1000) * playbackSpeed;
        if (next >= selectedConcept.duration_seconds) {
          return 0; // Loop or clamp
        }
        return next;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isPlaying, selectedConcept, playbackSpeed]);

  // 3. Voice Narration Sync
  useEffect(() => {
    if (!voiceEnabled || !selectedConcept || !window.speechSynthesis) return;

    const narrations = selectedConcept.narration || [];
    if (!narrations.length) return;

    const stepInterval = selectedConcept.duration_seconds / narrations.length;
    const currentStepIndex = Math.min(
      Math.floor(playbackTime / stepInterval),
      narrations.length - 1
    );

    if (currentStepIndex !== lastSpokenIndexRef.current && currentStepIndex >= 0) {
      lastSpokenIndexRef.current = currentStepIndex;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(narrations[currentStepIndex]);
      utterance.rate = 1.0;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  }, [playbackTime, voiceEnabled, selectedConcept]);

  // Reset spoken state when concept changes
  useEffect(() => {
    lastSpokenIndexRef.current = -1;
    setPlaybackTime(0);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }, [selectedConcept?.id]);

  // 4. Main 60fps Vector Chalkboard Canvas Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Dark 3Blue1Brown Velvet Slate Background
      ctx.fillStyle = '#0c101d';
      ctx.fillRect(0, 0, width, height);

      // Fine mathematical coordinate grid
      drawCoordinateGrid(ctx, width, height);

      if (activeTab === 'protege') {
        renderProtegeSimulation(ctx, width, height, crashSimState);
      } else if (selectedConcept) {
        renderConceptModel(ctx, width, height, selectedConcept, playbackTime, controls);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [activeTab, selectedConcept, playbackTime, controls, crashSimState]);

  // Dynamic Drawing Helpers
  function drawCoordinateGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const gridSize = 35;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;

    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  function renderConceptModel(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    concept: ConceptModel,
    time: number,
    ctrls: Record<string, number>
  ) {
    const cx = w / 2;
    const cy = h / 2;

    if (concept.id === 'algebra_expansion') {
      renderAlgebraExpansion(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'eigenvectors') {
      renderEigenvectors(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'calculus_derivative') {
      renderCalculusDerivative(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'fourier_epicycles') {
      renderFourierEpicycles(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'pythagoras_proof') {
      renderPythagoras(ctx, cx, cy, ctrls, time);
    } else {
      renderGenericDynamicConcept(ctx, cx, cy, concept, time);
    }
  }

  // --- MODEL 1: (a+b)^2 GEOMETRIC DISSECTION ---
  function renderAlgebraExpansion(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    ctrls: Record<string, number>,
    time: number
  ) {
    const a = ctrls.a || 150;
    const b = ctrls.b || 90;
    const total = a + b;
    const startX = cx - total / 2;
    const startY = cy - total / 2;

    const progress = Math.min(time / 4, 1);

    // 1. Full perimeter glow
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, startY, total, total);

    // a^2 Blue Square
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.fillRect(startX, startY, a, a);
    ctx.strokeRect(startX, startY, a, a);

    // b^2 Green Square (Bottom Right)
    ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.5;
    ctx.fillRect(startX + a, startY + a, b, b);
    ctx.strokeRect(startX + a, startY + a, b, b);

    // 2ab Purple Rectangles
    ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    // Top-right
    ctx.fillRect(startX + a, startY, b, a);
    ctx.strokeRect(startX + a, startY, b, a);
    // Bottom-left
    ctx.fillRect(startX, startY + a, a, b);
    ctx.strokeRect(startX, startY + a, a, b);

    // Mathematical Labels (LaTeX / Chalk Style)
    ctx.font = 'bold 18px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#bae6fd';
    ctx.fillText(`a² (${Math.round((a*a)/100)})`, startX + a / 2, startY + a / 2);

    ctx.fillStyle = '#bbf7d0';
    ctx.fillText(`b² (${Math.round((b*b)/100)})`, startX + a + b / 2, startY + a + b / 2);

    ctx.fillStyle = '#e9d5ff';
    ctx.fillText('ab', startX + a + b / 2, startY + a / 2);
    ctx.fillText('ab', startX + a / 2, startY + a + b / 2);

    // Dimension Annotations
    ctx.font = '13px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`a = ${Math.round(a)}`, startX + a / 2, startY - 14);
    ctx.fillText(`b = ${Math.round(b)}`, startX + a + b / 2, startY - 14);

    // Formula Banner at bottom
    ctx.font = 'bold 20px "Inter", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`(a + b)² = a² + 2ab + b²`, cx, cy + total / 2 + 38);
    ctx.font = '14px "Inter", sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`Total Area = ${Math.round(total*total/100)} sq units`, cx, cy + total / 2 + 64);
  }

  // --- MODEL 2: LINEAR ALGEBRA & EIGENVECTORS ---
  function renderEigenvectors(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    ctrls: Record<string, number>,
    time: number
  ) {
    const m00 = ctrls.m00 ?? 1.8;
    const m01 = ctrls.m01 ?? 0.8;
    const m10 = ctrls.m10 ?? 0.0;
    const m11 = ctrls.m11 ?? 1.4;

    // Linear interpolation of transformation matrix based on time
    const tCycle = (Math.sin(time * 0.8) + 1) / 2;
    const a = 1 + (m00 - 1) * tCycle;
    const b = m01 * tCycle;
    const c = m10 * tCycle;
    const d = 1 + (m11 - 1) * tCycle;

    const scale = 50;

    // Draw Transformed Grid Lines
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.25)';
    for (let i = -6; i <= 6; i++) {
      // vertical transformed line
      const x1 = (i * a - 6 * b) * scale + cx;
      const y1 = cy - (i * c - 6 * d) * scale;
      const x2 = (i * a + 6 * b) * scale + cx;
      const y2 = cy - (i * c + 6 * d) * scale;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // horizontal transformed line
      const hx1 = (-6 * a + i * b) * scale + cx;
      const hy1 = cy - (-6 * c + i * d) * scale;
      const hx2 = (6 * a + i * b) * scale + cx;
      const hy2 = cy - (6 * c + i * d) * scale;
      ctx.beginPath();
      ctx.moveTo(hx1, hy1);
      ctx.lineTo(hx2, hy2);
      ctx.stroke();
    }

    // Origin Axes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 200, cy);
    ctx.lineTo(cx + 200, cy);
    ctx.moveTo(cx, cy - 200);
    ctx.lineTo(cx, cy + 200);
    ctx.stroke();

    // Basis Vectors i-hat (red) and j-hat (green)
    drawVector(ctx, cx, cy, cx + a * scale, cy - c * scale, '#ef4444', 'î');
    drawVector(ctx, cx, cy, cx + b * scale, cy - d * scale, '#22c55e', 'ĵ');

    // Rotating General Vector (shows deviation)
    const rotAngle = time * 0.7;
    const vx = Math.cos(rotAngle);
    const vy = Math.sin(rotAngle);
    const tvx = a * vx + b * vy;
    const tvy = c * vx + d * vy;
    drawVector(ctx, cx, cy, cx + tvx * scale, cy - tvy * scale, '#94a3b8', 'v');

    // Invariant EIGENVECTOR (Golden Arrow)
    // For triangular matrix with m10 = 0, [1, 0] is an eigenvector!
    const evx = a * scale * 1.5;
    const evy = 0;
    // Draw span dashed line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx - 220, cy);
    ctx.lineTo(cx + 220, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    drawVector(ctx, cx, cy, cx + evx, cy, '#fbbf24', 'Eigenvector λv', 3.5);

    // Matrix display box
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Matrix M = [ ${a.toFixed(1)}  ${b.toFixed(1)} ]`, cx, cy + 180);
    ctx.fillText(`           [ ${c.toFixed(1)}  ${d.toFixed(1)} ]`, cx, cy + 200);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`Eigenvalue λ₁ = ${(a).toFixed(2)} (Direction Unchanged!)`, cx, cy + 230);
  }

  // --- MODEL 3: CALCULUS LIMIT DERIVATIVE ---
  function renderCalculusDerivative(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    ctrls: Record<string, number>,
    time: number
  ) {
    const x0 = ctrls.x0 ?? 1.5;
    // Oscillating dx from 2.0 down to 0.05
    const dx = 0.05 + 1.8 * ((Math.cos(time * 0.9) + 1) / 2);

    const f = (x: number) => 0.4 * (x * x);
    const scaleX = 70;
    const scaleY = 70;

    // Plot Curve f(x)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let px = -3.5; px <= 3.5; px += 0.05) {
      const sx = cx + px * scaleX;
      const sy = cy + 120 - f(px) * scaleY;
      if (px === -3.5) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Two points on curve: x0 and x0 + dx
    const y0 = f(x0);
    const x1 = x0 + dx;
    const y1 = f(x1);

    const sx0 = cx + x0 * scaleX;
    const sy0 = cy + 120 - y0 * scaleY;
    const sx1 = cx + x1 * scaleX;
    const sy1 = cy + 120 - y1 * scaleY;

    // Secant Line
    const slope = (y1 - y0) / (x1 - x0);
    ctx.strokeStyle = dx < 0.15 ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const lineLen = 2.2;
    ctx.moveTo(sx0 - lineLen * scaleX, sy0 + lineLen * slope * scaleY);
    ctx.lineTo(sx0 + lineLen * scaleX, sy0 - lineLen * slope * scaleY);
    ctx.stroke();

    // Draw Points
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx0, sy0, 6, 0, Math.PI * 2);
    ctx.arc(sx1, sy1, 6, 0, Math.PI * 2);
    ctx.fill();

    // Delta Triangles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx1, sy0);
    ctx.lineTo(sx1, sy1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Text details
    ctx.font = 'bold 16px "Inter", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(`Δx = ${dx.toFixed(2)}`, (sx0 + sx1) / 2, sy0 + 18);
    ctx.fillText(`Slope = ${slope.toFixed(2)}`, cx, cy + 190);

    ctx.font = 'bold 19px "Inter", sans-serif';
    if (dx < 0.2) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`lim(Δx → 0) Δy/Δx = Instantaneous Tangent f'(x) = ${(0.8 * x0).toFixed(2)}`, cx, cy + 220);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`Secant Rate of Change (Shrinking Δx toward 0…)`, cx, cy + 220);
    }
  }

  // --- MODEL 4: FOURIER ROTATING EPICYCLES ---
  function renderFourierEpicycles(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    ctrls: Record<string, number>,
    time: number
  ) {
    const harmonics = ctrls.harmonics || 5;
    let x = cx - 180;
    let y = cy;

    const baseRadius = 85;

    for (let i = 0; i < harmonics; i++) {
      const n = 2 * i + 1; // odd harmonics: 1, 3, 5, 7...
      const radius = baseRadius * (4 / (n * Math.PI));
      const prevX = x;
      const prevY = y;
      const angle = n * time * 1.5;

      x += radius * Math.cos(angle);
      y += radius * Math.sin(angle);

      // Circle
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(prevX, prevY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Connecting Arm
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    // Pen Tip & Wave Output Line
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();

    const waveStartX = cx + 20;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(waveStartX, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Synthesized Square Wave Plot
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let px = 0; px < 260; px += 2) {
      let py = 0;
      for (let i = 0; i < harmonics; i++) {
        const n = 2 * i + 1;
        const r = baseRadius * (4 / (n * Math.PI));
        py += r * Math.sin(n * (time * 1.5 - px * 0.03));
      }
      const wx = waveStartX + px;
      const wy = cy + py;
      if (px === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    ctx.font = 'bold 16px "Inter", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(`Fourier Series: ${harmonics} Harmonics Synthesizing Square Wave`, cx, cy + 180);
  }

  // --- MODEL 5: PYTHAGOREAN THEOREM ---
  function renderPythagoras(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    ctrls: Record<string, number>,
    time: number
  ) {
    const a = (ctrls.a || 120) * 0.7;
    const b = (ctrls.b || 160) * 0.7;
    const c = Math.sqrt(a * a + b * b);

    const ox = cx - a / 2;
    const oy = cy + 40;

    // Right Triangle ABC
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + a, oy);
    ctx.lineTo(ox, oy - b);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Square on side a (bottom)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.strokeStyle = '#38bdf8';
    ctx.fillRect(ox, oy, a, a);
    ctx.strokeRect(ox, oy, a, a);

    // Square on side b (left)
    ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
    ctx.strokeStyle = '#22c55e';
    ctx.fillRect(ox - b, oy - b, b, b);
    ctx.strokeRect(ox - b, oy - b, b, b);

    // Square on Hypotenuse c (angled)
    const angle = Math.atan2(b, a);
    ctx.save();
    ctx.translate(ox, oy - b);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.strokeStyle = '#f59e0b';
    ctx.fillRect(0, -c, c, c);
    ctx.strokeRect(0, -c, c, c);
    ctx.restore();

    ctx.font = 'bold 18px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(`a² (${Math.round(a*a)})`, ox + a / 2, oy + a / 2);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText(`b² (${Math.round(b*b)})`, ox - b / 2, oy - b / 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`c² = a² + b² (${Math.round(c*c)})`, cx, cy - 140);

    ctx.font = 'bold 20px "Inter", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`a² + b² = c²`, cx, cy + 180);
  }

  // --- GENERIC DYNAMIC CONSTRUCTOR ---
  function renderGenericDynamicConcept(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    time: number
  ) {
    ctx.font = 'bold 22px "Inter", sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 120);

    // Rotating orbital rings
    for (let r = 50; r <= 150; r += 50) {
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const px = cx + r * Math.cos(time * (100 / r));
      const py = cy + r * Math.sin(time * (100 / r));
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '15px "Inter", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(concept.summary, cx, cy + 140);
  }

  // --- PROTÉGÉ FAILURE SIMULATOR RENDER ---
  function renderProtegeSimulation(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    simState: { active: boolean; type: string; progress: number }
  ) {
    const cx = w / 2;
    const cy = h / 2;

    // Road / Ground
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, cy + 80, w, 100);
    ctx.strokeStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(0, cy + 80);
    ctx.lineTo(w, cy + 80);
    ctx.stroke();

    if (simState.type === 'car_crash') {
      // Absurd Misconception Simulation: Car flies backwards and explodes!
      const p = simState.progress;
      const carX = cx - p * 300;
      const carY = cy + 40 - p * p * 180;
      const rotation = p * 1.5;

      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(-rotation);

      // Car Body
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-50, -25, 100, 35);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(-30, 15, 12, 0, Math.PI * 2);
      ctx.arc(30, 15, 12, 0, Math.PI * 2);
      ctx.fill();

      // Explosion sparks
      if (p > 0.4) {
        ctx.fillStyle = '#f59e0b';
        for (let i = 0; i < 8; i++) {
          const spX = (Math.random() - 0.5) * 80;
          const spY = (Math.random() - 0.5) * 80;
          ctx.beginPath();
          ctx.arc(spX, spY, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.font = 'bold 22px "Inter", sans-serif';
      ctx.fillStyle = '#f87171';
      ctx.textAlign = 'center';
      ctx.fillText('💥 MISCONCEPTION CRASH: Newton III Violation!', cx, cy - 80);
      ctx.font = '15px "Inter", sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('If Action > Reaction, momentum is violated and the car explodes backwards!', cx, cy - 50);

    } else if (simState.type === 'motionless_idle') {
      // Zero Effort / "idk" State: Frozen motionless cart with large red ???
      const carX = cx - 45;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(carX, cy + 30, 90, 35);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(carX + 20, cy + 65, 12, 0, Math.PI * 2);
      ctx.arc(carX + 70, cy + 65, 12, 0, Math.PI * 2);
      ctx.fill();

      // Floating question marks ???
      ctx.font = 'bold 36px "Inter", sans-serif';
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'center';
      ctx.fillText('? ? ?', cx, cy);

      ctx.font = 'bold 20px "Inter", sans-serif';
      ctx.fillStyle = '#f87171';
      ctx.fillText('❌ NO FORCE DETECTED: Zero Explanation Provided (0 XP)', cx, cy - 80);
      ctx.font = '14px "Inter", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Cart is completely frozen. Please explain the real physics to give it motion!', cx, cy - 50);

    } else if (simState.type === 'equilibrium_confusion') {
      // Incomplete / Partial Logic: Rapid horizontal wobble in place
      const wobbleOffset = Math.sin(simState.progress * 16) * 10;
      const carX = (cx - 45) + wobbleOffset;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(carX, cy + 30, 90, 35);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(carX + 20, cy + 65, 12, 0, Math.PI * 2);
      ctx.arc(carX + 70, cy + 65, 12, 0, Math.PI * 2);
      ctx.fill();

      // Opposing balanced vectors canceling each other out
      drawVector(ctx, carX + 90, cy + 45, carX + 150, cy + 45, '#ef4444', 'Action (50N)');
      drawVector(ctx, carX, cy + 45, carX - 60, cy + 45, '#ef4444', 'Reaction (-50N)');

      ctx.font = 'bold 20px "Inter", sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ CONFUSION LOCK: Forces Appear Balanced (Incomplete Logic)', cx, cy - 80);
      ctx.font = '14px "Inter", sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Explain why they act on DIFFERENT bodies & how GROUND pushes horse forward!', cx, cy - 50);

    } else if (simState.type === 'stable_motion') {
      // Correct Logic: Smooth Horse & Cart Motion
      const carX = (cx - 150) + ((simState.progress * 400) % w);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(carX, cy + 30, 90, 35);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(carX + 20, cy + 65, 12, 0, Math.PI * 2);
      ctx.arc(carX + 70, cy + 65, 12, 0, Math.PI * 2);
      ctx.fill();

      // Forward Earth Friction vector
      drawVector(ctx, carX + 90, cy + 45, carX + 160, cy + 45, '#38bdf8', 'F_ground > f_cart');

      ctx.font = 'bold 22px "Inter", sans-serif';
      ctx.fillStyle = '#4ade80';
      ctx.textAlign = 'center';
      ctx.fillText('✅ PERFECT PHYSICAL LAW: Stable Acceleration!', cx, cy - 80);
    } else {
      // Idle state
      ctx.font = 'bold 20px "Inter", sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText("Protégé Ready: Explain Newton's 3rd Law below to test your logic!", cx, cy - 40);
      ctx.font = '14px "Inter", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText("If your explanation contains a fallacy, the visual simulation will physically crash!", cx, cy - 10);
    }
  }

  function drawVector(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    label: string,
    width = 2.5
  ) {
    const headlen = 10;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const angle = Math.atan2(dy, dx);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;

    // Line
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Label
    if (label) {
      ctx.font = 'bold 14px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x2 + 14 * Math.cos(angle), y2 + 14 * Math.sin(angle));
    }
  }

  // Handle On-the-fly Compile
  async function handleCompilePrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || compiling) return;

    setCompiling(true);
    try {
      const res = await fetch('/api/visual-engine/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data: ConceptModel = await res.json();
      setSelectedConcept(data);
      setControls(data.default_controls || {});
      setPlaybackTime(0);
      setIsPlaying(true);
    } catch {
      // Fallback to current
    } finally {
      setCompiling(false);
    }
  }

  // Handle Protégé Submission
  async function handleProtegeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userExplanation.trim() || protegeBusy) return;

    setProtegeBusy(true);
    try {
      const res = await fetch('/api/visual-engine/protege-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: protegeTopic,
          user_explanation: userExplanation,
        }),
      });
      const data = await res.json();
      setProtegeFeedback(data);

      if (data.status === 'misconception_detected') {
        // Trigger Crash Animation
        let p = 0;
        const crashTimer = setInterval(() => {
          p += 0.03;
          if (p >= 1) clearInterval(crashTimer);
          setCrashSimState({ active: true, type: 'car_crash', progress: Math.min(p, 1) });
        }, 30);
      } else if (data.status === 'no_effort') {
        // Trigger Motionless State (0 XP)
        setCrashSimState({ active: true, type: 'motionless_idle', progress: 0 });
      } else if (data.status === 'partial_explanation') {
        // Trigger Wobble Animation
        let p = 0;
        const wobbleTimer = setInterval(() => {
          p += 0.04;
          if (p >= 2) clearInterval(wobbleTimer);
          setCrashSimState({ active: true, type: 'equilibrium_confusion', progress: p });
        }, 30);
      } else {
        // Trigger Smooth Acceleration Animation
        let p = 0;
        const smoothTimer = setInterval(() => {
          p += 0.02;
          if (p >= 1) clearInterval(smoothTimer);
          setCrashSimState({ active: true, type: 'stable_motion', progress: Math.min(p, 1) });
        }, 30);
      }
    } catch {} finally {
      setProtegeBusy(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="3Blue1Brown Mathematical & Visual Engine"
        eyebrow="AUTONOMOUS GEOMETRIC REASONING CORE"
        description="Transform any abstract mathematical equation or physical law into an intuitive, interactive, animated proof on the fly."
        actions={<StatusBadge intent="success">Real-time AST Vector Canvas</StatusBadge>}
      />

      <ContentContainer>
        <div style={{ maxWidth: 1240, margin: '0 auto', color: '#f8fafc', paddingBottom: 60 }}>
          
          {/* Mode Switcher Tabs */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => setActiveTab('animator')}
              style={{
                padding: '10px 22px',
                borderRadius: 12,
                background: activeTab === 'animator' ? '#2563eb' : 'rgba(255,255,255,0.06)',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>✨</span> 3Blue1Brown Concept Animator
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('protege')}
              style={{
                padding: '10px 22px',
                borderRadius: 12,
                background: activeTab === 'protege' ? '#ea580c' : 'rgba(255,255,255,0.06)',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>🚗</span> The Protégé Failure Engine (Reverse Teaching)
            </button>
          </div>

          {activeTab === 'animator' ? (
            <>
              {/* Presets Gallery Bar */}
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, marginBottom: 16 }}>
                {presets.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedConcept(p);
                      setControls(p.default_controls || {});
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      background: selectedConcept?.id === p.id ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                      border: selectedConcept?.id === p.id ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                      color: selectedConcept?.id === p.id ? '#38bdf8' : '#94a3b8',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.title.split(':')[0]}
                  </button>
                ))}
              </div>

              {/* On-The-Fly Prompt Compiler Form */}
              <form onSubmit={handleCompilePrompt} style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
                <input
                  className="input"
                  style={{ flex: 1, padding: '12px 16px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.15)' }}
                  placeholder="Ask ANY concept to visually animate (e.g. 'Why is (a+b)²', 'Eigenvectors meaning', 'Calculus derivative limit')..."
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={compiling || !prompt.trim()}
                  className="btn btn-brand"
                  style={{ whiteSpace: 'nowrap', padding: '12px 24px', fontWeight: 700 }}
                >
                  {compiling ? 'Compiling AST…' : '✨ Animate Concept'}
                </button>
              </form>

              {/* Main Vector Chalkboard Screen */}
              <div style={{
                position: 'relative',
                background: '#0c101d',
                borderRadius: 20,
                border: '1px solid rgba(56, 189, 248, 0.25)',
                overflow: 'hidden',
                boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
              }}>
                {/* Header Metadata */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 20px',
                  background: 'rgba(15, 23, 42, 0.95)',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {selectedConcept?.category}
                    </span>
                    <h2 style={{ fontSize: 18, fontWeight: 800, margin: '2px 0 0 0', color: '#ffffff' }}>
                      {selectedConcept?.title}
                    </h2>
                  </div>

                  {/* Audio Narration Toggle */}
                  <button
                    type="button"
                    onClick={() => setVoiceEnabled(!voiceEnabled)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 8,
                      background: voiceEnabled ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255,255,255,0.05)',
                      border: voiceEnabled ? '1px solid #22c55e' : '1px solid rgba(255,255,255,0.1)',
                      color: voiceEnabled ? '#4ade80' : '#94a3b8',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span>{voiceEnabled ? '🔊 Voice Narration ON' : '🔇 Voice Narration OFF'}</span>
                  </button>
                </div>

                {/* 60fps Vector Chalkboard */}
                <canvas
                  ref={canvasRef}
                  width={1000}
                  height={520}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />

                {/* Scrubber & Playback Controls Bar */}
                <div style={{
                  padding: '12px 20px',
                  background: 'rgba(15, 23, 42, 0.95)',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                }}>
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: '#2563eb',
                      border: 'none',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 16,
                    }}
                  >
                    {isPlaying ? '❚❚' : '▶'}
                  </button>

                  {/* Scrubber Range */}
                  <input
                    type="range"
                    min={0}
                    max={selectedConcept?.duration_seconds || 15}
                    step={0.1}
                    value={playbackTime}
                    onChange={e => setPlaybackTime(parseFloat(e.target.value))}
                    style={{ flex: 1, accentColor: '#38bdf8' }}
                  />

                  <span style={{ fontSize: 13, fontFamily: 'monospace', color: '#94a3b8', minWidth: 60 }}>
                    {playbackTime.toFixed(1)}s / {selectedConcept?.duration_seconds}s
                  </span>

                  {/* Speed Selector */}
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0.5, 1.0, 1.5, 2.0].map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPlaybackSpeed(s)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 6,
                          background: playbackSpeed === s ? '#38bdf8' : 'transparent',
                          color: playbackSpeed === s ? '#000000' : '#94a3b8',
                          border: 'none',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Dynamic Parameter Sliders */}
                <div style={{
                  padding: '14px 20px',
                  background: 'rgba(2, 6, 23, 0.95)',
                  borderTop: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  gap: 24,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase' }}>
                    🎮 Playable Math Sliders:
                  </span>
                  {Object.entries(controls).map(([key, val]) => (
                    <label key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#e2e8f0' }}>
                      <strong style={{ color: '#38bdf8' }}>{key}:</strong>
                      <input
                        type="range"
                        min={key === 'm00' || key === 'm11' ? -3 : 20}
                        max={key === 'm00' || key === 'm11' ? 3 : 220}
                        step={key.startsWith('m') ? 0.1 : 5}
                        value={val}
                        onChange={e => setControls({ ...controls, [key]: parseFloat(e.target.value) })}
                        style={{ accentColor: '#38bdf8', width: 110 }}
                      />
                      <span style={{ minWidth: 30, fontSize: 12, fontFamily: 'monospace' }}>{val.toFixed(1)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* PROTÉGÉ FAILURE ENGINE (REVERSE TEACHING) */
            <div style={{
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)',
              border: '1px solid rgba(234, 88, 12, 0.35)',
              borderRadius: 20,
              padding: 24,
              boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: 28 }}>🚗</span>
                <div>
                  <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: '#ffffff' }}>
                    The Protégé Failure Engine (Feynman Reverse Teaching)
                  </h2>
                  <p style={{ fontSize: 13, color: '#94a3b8', margin: '4px 0 0 0' }}>
                    Duniya ka sabse behtareen tareeqa seekhne ka hai kisi aur ko sikhana. Yahan AI aapse sawal puchega — agar aapne galat physics logic diya, toh screen par car explode/crash ho jayegi!
                  </p>
                </div>
              </div>

              {/* Simulation Canvas */}
              <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', marginBottom: 20 }}>
                <canvas
                  ref={canvasRef}
                  width={1000}
                  height={320}
                  style={{ width: '100%', height: 'auto', display: 'block', background: '#0c101d' }}
                />
              </div>

              {/* AI Novice Question Card */}
              <div style={{
                background: 'rgba(234, 88, 12, 0.1)',
                border: '1px solid rgba(234, 88, 12, 0.3)',
                borderRadius: 12,
                padding: '16px 20px',
                marginBottom: 18,
              }}>
                <b style={{ color: '#fb923c', fontSize: 14, display: 'block', marginBottom: 4 }}>
                  🤖 Novice Student (Kavya) asks:
                </b>
                <p style={{ margin: 0, fontSize: 15, color: '#f1f5f9', fontStyle: 'italic' }}>
                  &quot;Newton ka 3rd law kehta hai: Har Action ka Equal and Opposite Reaction hota hai. Agar horse cart par aage 50N force lagata hai, aur cart horse ko piche 50N se khinchti hai, toh forces ek dusre ko cancel kyun nahi karti? Cart aage kaise badh jati hai?&quot;
                </p>
              </div>

              {/* User Explanation Submission */}
              <form onSubmit={handleProtegeSubmit}>
                <label style={{ display: 'block', fontWeight: 700, fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>
                  Aapka Jawab (Explain in your own words):
                </label>
                <textarea
                  className="input"
                  rows={4}
                  style={{ width: '100%', padding: '12px 16px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.15)' }}
                  placeholder="Jaise: 'Cart isliye chalti hai kyunki horse ground ko piche push karta hai...' ya 'Action force bada hota hai...'"
                  value={userExplanation}
                  onChange={e => setUserExplanation(e.target.value)}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setUserExplanation("Action force reaction se bada hota hai isliye cart aage chali jati hai.")}
                      style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', fontSize: 12, cursor: 'pointer' }}
                    >
                      🧪 Test Fallacy: &quot;Action is bigger&quot;
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserExplanation("Action aur reaction forces do alag bodies par lagti hain, aur ground ki friction horse ko aage push karti hai.")}
                      style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#86efac', fontSize: 12, cursor: 'pointer' }}
                    >
                      ✅ Test Correct: &quot;Acts on different bodies&quot;
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={protegeBusy || !userExplanation.trim()}
                    className="btn btn-brand"
                    style={{ padding: '10px 24px', fontWeight: 700, background: '#ea580c' }}
                  >
                    {protegeBusy ? 'Evaluating Physics Simulation…' : '🚀 Test My Logic in Simulator'}
                  </button>
                </div>
              </form>

              {/* Feedback Card */}
              {protegeFeedback && (() => {
                const isNoEffort = protegeFeedback.status === 'no_effort';
                const isMisconception = protegeFeedback.status === 'misconception_detected';
                const isPartial = protegeFeedback.status === 'partial_explanation';
                const isMastery = protegeFeedback.status === 'mastery_achieved';

                let badgeText = '🏆 100% Physics Mastery Verified!';
                let badgeColor = '#86efac';
                let bgStyle = 'rgba(34, 197, 94, 0.15)';
                let borderStyle = '1px solid rgba(34, 197, 94, 0.4)';

                if (isNoEffort) {
                  badgeText = '❌ Zero Attempt / Low Effort Detected';
                  badgeColor = '#f87171';
                  bgStyle = 'rgba(239, 68, 68, 0.15)';
                  borderStyle = '1px solid rgba(239, 68, 68, 0.5)';
                } else if (isMisconception) {
                  badgeText = '💥 Physical Fallacy Detected!';
                  badgeColor = '#fca5a5';
                  bgStyle = 'rgba(239, 68, 68, 0.18)';
                  borderStyle = '1px solid rgba(239, 68, 68, 0.5)';
                } else if (isPartial) {
                  badgeText = '⚠️ Incomplete Logic (Not Verified)';
                  badgeColor = '#fcd34d';
                  bgStyle = 'rgba(245, 158, 11, 0.15)';
                  borderStyle = '1px solid rgba(245, 158, 11, 0.4)';
                }

                return (
                  <div style={{
                    marginTop: 20,
                    padding: 18,
                    borderRadius: 12,
                    background: bgStyle,
                    border: borderStyle,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <b style={{ color: badgeColor, fontSize: 15 }}>
                        {badgeText}
                      </b>
                      <span style={{
                        fontSize: 13,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 8,
                        background: isNoEffort ? '#ef4444' : isMisconception ? '#dc2626' : isPartial ? '#d97706' : '#16a34a',
                        color: '#ffffff'
                      }}>
                        Score: {protegeFeedback.score_awarded}/100 XP
                      </span>
                    </div>
                    <p style={{ margin: '0 0 10px 0', fontSize: 14, color: '#e2e8f0', lineHeight: 1.5 }}>
                      {protegeFeedback.protege_reaction}
                    </p>
                    <div style={{ fontSize: 13, color: '#cbd5e1', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 10 }}>
                      <strong style={{ color: '#fbbf24' }}>Physical Reality: </strong>
                      {protegeFeedback.crash_simulation?.correct_intuition}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

        </div>
      </ContentContainer>
    </AppShell>
  );
}
