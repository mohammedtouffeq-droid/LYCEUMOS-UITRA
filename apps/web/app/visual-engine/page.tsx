'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AppShell } from '../../lib/shell/AppShell';
import { PageHeader } from '../../lib/shell/PageHeader';
import { ContentContainer } from '../../lib/shell/ContentContainer';
import { StatusBadge } from '../../lib/experience/StatusBadge';
import Icon from '../../components/Icons';
import { VISUAL_CONCEPTS_CATALOG, CATEGORIES_LIST, ConceptModel } from '../../lib/visualCatalog';

export default function VisualEnginePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTab, setActiveTab] = useState<'animator' | 'protege'>('animator');
  
  // 86+ STEM Visual Models initialized directly
  const [presets, setPresets] = useState<ConceptModel[]>(VISUAL_CONCEPTS_CATALOG);
  const [selectedConcept, setSelectedConcept] = useState<ConceptModel | null>(VISUAL_CONCEPTS_CATALOG[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All (80+)');
  const [prompt, setPrompt] = useState('');
  const [compiling, setCompiling] = useState(false);

  // Search & Category Filter Computation
  const filteredConcepts = useMemo(() => {
    let list = presets;
    if (selectedCategory && selectedCategory !== 'All (80+)') {
      list = list.filter(c => c.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        (c.formula && c.formula.toLowerCase().includes(q)) ||
        c.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [presets, selectedCategory, searchQuery]);

  // Playback & Animation state
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackTime, setPlaybackTime] = useState(0); // in seconds
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [controls, setControls] = useState<Record<string, number>>(VISUAL_CONCEPTS_CATALOG[0].default_controls || { a: 150, b: 90 });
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

  // 1. Fetch presets on mount (with fallback to VISUAL_CONCEPTS_CATALOG)
  useEffect(() => {
    fetch('/api/visual-engine/presets')
      .then(r => r.json())
      .then(data => {
        if (data.presets && data.presets.length > 0) {
          const ids = new Set(VISUAL_CONCEPTS_CATALOG.map(p => p.id));
          const additions = data.presets.filter((p: any) => !ids.has(p.id));
          if (additions.length > 0) {
            setPresets([...VISUAL_CONCEPTS_CATALOG, ...additions]);
          }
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
    const rType = concept.renderType || '';

    if (concept.id === 'algebra_expansion' || rType === 'algebra') {
      renderAlgebraExpansion(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'eigenvectors' || rType === 'eigenvectors') {
      renderEigenvectors(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'calculus_derivative' || rType === 'calculus') {
      renderCalculusDerivative(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'fourier_epicycles' || rType === 'fourier') {
      renderFourierEpicycles(ctx, cx, cy, ctrls, time);
    } else if (concept.id === 'pythagoras_proof' || rType === 'pythagoras') {
      renderPythagoras(ctx, cx, cy, ctrls, time);
    } else if (rType === 'orbit') {
      renderOrbitSystem(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'wave') {
      renderWaveSystem(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'pendulum') {
      renderPendulumSystem(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'bohr') {
      renderBohrAtom(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'neural') {
      renderNeuralNetwork(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'dna') {
      renderDNAHelix(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'sorting') {
      renderSortingTree(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'fractal') {
      renderFractalSystem(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'doppler') {
      renderDopplerSystem(ctx, cx, cy, concept, ctrls, time);
    } else if (rType === 'optics') {
      renderOpticsSystem(ctx, cx, cy, concept, ctrls, time);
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
    if (concept.formula) {
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(concept.formula, cx, cy + 175);
    }
  }

  // --- MODEL 6: ORBITAL & GRAVITATIONAL DYNAMICS (Kepler, Black Hole, Coriolis) ---
  function renderOrbitSystem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const ecc = (ctrls.eccentricity || 50) / 100;
    const a = 160;
    const b = a * Math.sqrt(1 - ecc * ecc);
    const focusX = cx - Math.sqrt(a * a - b * b);

    // Glowing Central Body (Star / Singularity)
    const starGrad = ctx.createRadialGradient(focusX, cy, 4, focusX, cy, 32);
    starGrad.addColorStop(0, '#fef08a');
    starGrad.addColorStop(0.3, '#f59e0b');
    starGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.arc(focusX, cy, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(focusX, cy, 9, 0, Math.PI * 2);
    ctx.fill();

    // Orbit Ellipse Path
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Keplerian Anomaly Parameter Calculation
    const M = time * 0.8;
    let E = M;
    for (let k = 0; k < 3; k++) E = E - (E - ecc * Math.sin(E) - M) / (1 - ecc * Math.cos(E));
    const px = cx + a * Math.cos(E);
    const py = cy + b * Math.sin(E);

    // Swept Area Sector Triangle (Kepler 2nd Law)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.beginPath();
    ctx.moveTo(focusX, cy);
    const prevE = E - 0.2;
    ctx.lineTo(cx + a * Math.cos(prevE), cy + b * Math.sin(prevE));
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();

    // Radius Vector r
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(focusX, cy);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);

    // Planet Bob
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // HUD Info
    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 140);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(concept.formula || 'dA/dt = const · T² ∝ a³', cx, cy + 170);
  }

  // --- MODEL 7: WAVE INTERFERENCE & SUPERPOSITION ---
  function renderWaveSystem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const waveLen = ctrls.wavelength || 35;
    const slitY1 = cy - 45;
    const slitY2 = cy + 45;
    const slitX = cx - 120;
    const screenX = cx + 220;

    // Double Slit Barrier
    ctx.fillStyle = '#334155';
    ctx.fillRect(slitX, cy - 160, 10, 105);
    ctx.fillRect(slitX, cy - 35, 10, 70);
    ctx.fillRect(slitX, cy + 55, 10, 105);

    // Circular Ripples from Slit 1 & 2
    for (let r = 10; r < 280; r += waveLen) {
      const currentR = (r + (time * 40) % waveLen);
      const alpha = Math.max(0, 1 - currentR / 280);
      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.4})`;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.arc(slitX + 5, slitY1, currentR, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(168, 85, 247, ${alpha * 0.4})`;
      ctx.beginPath();
      ctx.arc(slitX + 5, slitY2, currentR, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }

    // Detector Screen
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(screenX, cy - 160, 6, 320);

    // Interference Pattern Intensity Curve on Screen
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let y = -160; y <= 160; y += 4) {
      const d1 = Math.hypot(screenX - slitX, (cy + y) - slitY1);
      const d2 = Math.hypot(screenX - slitX, (cy + y) - slitY2);
      const phaseDiff = (2 * Math.PI * (d1 - d2)) / waveLen;
      const intensity = Math.pow(Math.cos(phaseDiff / 2), 2) * 55;
      const plotX = screenX + 12 + intensity;
      if (y === -160) ctx.moveTo(plotX, cy + y);
      else ctx.lineTo(plotX, cy + y);
    }
    ctx.stroke();

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 180);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('Bright Fringes: d·sin(θ) = m·λ', cx, cy + 185);
  }

  // --- MODEL 8: PENDULUM OSCILLATIONS & CHAOS ---
  function renderPendulumSystem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const l1 = 90;
    const l2 = 80;
    const pivotX = cx;
    const pivotY = cy - 80;

    const theta1 = 0.8 * Math.sin(time * 1.8);
    const theta2 = 1.1 * Math.sin(time * 2.7);

    const x1 = pivotX + l1 * Math.sin(theta1);
    const y1 = pivotY + l1 * Math.cos(theta1);
    const x2 = x1 + l2 * Math.sin(theta2);
    const y2 = y1 + l2 * Math.cos(theta2);

    // Rod 1
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Rod 2
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Pivot & Bobs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(x1, y1, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x2, y2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 140);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('Deterministic Chaos · Lyapunov Exponent λ > 0', cx, cy + 160);
  }

  // --- MODEL 9: BOHR ATOMIC QUANTIZATION & PHOTON BURST ---
  function renderBohrAtom(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    // Dense Nucleus
    const nucGrad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 20);
    nucGrad.addColorStop(0, '#f87171');
    nucGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = nucGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('+Ze', cx, cy + 4);

    // Quantized Shells (n=1, n=2, n=3)
    const shells = [50, 95, 140];
    shells.forEach((r, idx) => {
      ctx.strokeStyle = idx === 1 ? 'rgba(56, 189, 248, 0.6)' : 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '10px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`n=${idx+1}`, cx + r - 8, cy - 6);
    });

    // Orbiting Electron
    const eAngle = time * 2.2;
    const rCurrent = 95;
    const ex = cx + rCurrent * Math.cos(eAngle);
    const ey = cy + rCurrent * Math.sin(eAngle);

    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(ex, ey, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Emitted Photon Wave Burst
    const photonX = cx + (time * 60) % 180;
    const photonY = cy - 30;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const px = photonX - i;
      const py = photonY + Math.sin(i * 0.5) * 8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText('Photon hf (ΔE = E₂ - E₁)', photonX, photonY - 14);

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(concept.title, cx, cy - 170);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(concept.formula || 'ΔE = h·f = h·c / λ', cx, cy + 175);
  }

  // --- MODEL 10: ARTIFICIAL NEURAL NETWORK ---
  function renderNeuralNetwork(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const layers = [
      { x: cx - 180, count: 3, label: 'Inputs x' },
      { x: cx - 60, count: 5, label: 'Hidden 1' },
      { x: cx + 60, count: 5, label: 'Hidden 2' },
      { x: cx + 180, count: 2, label: 'Output y' }
    ];

    // Synaptic Connections
    for (let l = 0; l < layers.length - 1; l++) {
      const l1 = layers[l];
      const l2 = layers[l + 1];
      for (let i = 0; i < l1.count; i++) {
        const y1 = cy - ((l1.count - 1) * 35) / 2 + i * 35;
        for (let j = 0; j < l2.count; j++) {
          const y2 = cy - ((l2.count - 1) * 35) / 2 + j * 35;
          const pulse = (Math.sin(time * 3 + i * 0.5 + j * 0.3) + 1) / 2;
          ctx.strokeStyle = `rgba(99, 102, 241, ${0.15 + pulse * 0.35})`;
          ctx.lineWidth = 1 + pulse;
          ctx.beginPath();
          ctx.moveTo(l1.x, y1);
          ctx.lineTo(l2.x, y2);
          ctx.stroke();
        }
      }
    }

    // Neurons
    layers.forEach(l => {
      for (let i = 0; i < l.count; i++) {
        const y = cy - ((l.count - 1) * 35) / 2 + i * 35;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(l.x, y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(l.x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '11px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText(l.label, l.x, cy + 120);
    });

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 145);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(concept.formula || 'a^[l] = σ(W^[l]·a^[l-1] + b^[l])', cx, cy + 160);
  }

  // --- MODEL 11: DNA DOUBLE HELIX ROTATION ---
  function renderDNAHelix(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const rungs = 24;
    const spacing = 18;
    const startX = cx - (rungs * spacing) / 2;
    const radius = 55;

    for (let i = 0; i < rungs; i++) {
      const x = startX + i * spacing;
      const angle = time * 2.5 + i * 0.45;
      const y1 = cy + Math.sin(angle) * radius;
      const y2 = cy - Math.sin(angle) * radius;
      const z = Math.cos(angle);

      // Base Pair Rung
      ctx.strokeStyle = z > 0 ? '#38bdf8' : '#64748b';
      ctx.lineWidth = Math.max(1, (z + 1.2) * 2);
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      // Strand 1 Nucleotide
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(x, y1, Math.max(3, 4 + z * 2), 0, Math.PI * 2);
      ctx.fill();

      // Strand 2 Nucleotide
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(x, y2, Math.max(3, 4 - z * 2), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 130);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(concept.formula || 'A=T (2 H-bonds) · G≡C (3 H-bonds)', cx, cy + 140);
  }

  // --- MODEL 12: SORTING & DATA STRUCTURE TREES ---
  function renderSortingTree(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const bars = [25, 60, 45, 90, 30, 75, 110, 40, 85, 95, 20, 65, 105, 50];
    const barWidth = 18;
    const startX = cx - (bars.length * (barWidth + 6)) / 2;
    const baseY = cy + 80;

    bars.forEach((val, idx) => {
      const x = startX + idx * (barWidth + 6);
      const isPivot = idx === Math.floor((time * 2) % bars.length);
      ctx.fillStyle = isPivot ? '#f59e0b' : '#38bdf8';
      ctx.fillRect(x, baseY - val, barWidth, val);

      ctx.fillStyle = '#ffffff';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), x + barWidth / 2, baseY + 16);
    });

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 130);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(concept.formula || 'Divide & Conquer · O(N log N) / O(log N)', cx, cy + 140);
  }

  // --- MODEL 13: FRACTAL & SELF-SIMILAR PATTERNS ---
  function renderFractalSystem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const depth = 5;
    function drawSierpinski(x: number, y: number, size: number, d: number) {
      if (d === 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(x, y - size / 2);
        ctx.lineTo(x - size / 2, y + size / 2);
        ctx.lineTo(x + size / 2, y + size / 2);
        ctx.closePath();
        ctx.fill();
        return;
      }
      const half = size / 2;
      drawSierpinski(x, y - half / 2, half, d - 1);
      drawSierpinski(x - half / 2, y + half / 2, half, d - 1);
      drawSierpinski(x + half / 2, y + half / 2, half, d - 1);
    }
    drawSierpinski(cx, cy + 10, 240, depth);

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 140);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(concept.formula || 'Hausdorff Dimension D = log(3)/log(2) ≈ 1.585', cx, cy + 160);
  }

  // --- MODEL 14: DOPPLER SOUND & LIGHT COMPRESSION ---
  function renderDopplerSystem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    const vSource = 35;
    const waveSpeed = 80;
    const period = 0.5;

    for (let i = 0; i < 7; i++) {
      const age = (time % period) + i * period;
      const sourceX = cx + (time - age) * vSource - 60;
      const r = age * waveSpeed;
      if (r > 10 && r < 240) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0.1, 1 - r / 240)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sourceX, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const currentX = cx + (time * vSource) % 120 - 60;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(currentX, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 12px "Inter", sans-serif';
    ctx.fillStyle = '#60a5fa';
    ctx.textAlign = 'center';
    ctx.fillText('◀ Blueshift (High Frequency)', cx + 130, cy - 60);
    ctx.fillStyle = '#f87171';
    ctx.fillText('Redshift (Low Frequency) ▶', cx - 130, cy - 60);

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(concept.title, cx, cy - 140);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(concept.formula || "f' = f · (v / (v ∓ v_s))", cx, cy + 155);
  }

  // --- MODEL 15: OPTICS, SNELL'S LAW & AIRFOIL LIFT ---
  function renderOpticsSystem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    concept: ConceptModel,
    ctrls: Record<string, number>,
    time: number
  ) {
    // Media Boundary
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(cx - 240, cy - 120, 480, 120);
    ctx.fillStyle = 'rgba(14, 116, 144, 0.25)';
    ctx.fillRect(cx - 240, cy, 480, 120);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 240, cy);
    ctx.lineTo(cx + 240, cy);
    ctx.stroke();

    // Normal Dash Line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 110);
    ctx.lineTo(cx, cy + 110);
    ctx.stroke();
    ctx.setLineDash([]);

    // Incident Ray
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 100, cy - 80);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    // Refracted Ray (Bending toward normal)
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 60, cy + 90);
    ctx.stroke();

    ctx.font = '12px monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText('Medium 1 (Air, n₁ = 1.0)', cx - 140, cy - 40);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Medium 2 (Glass, n₂ = 1.5)', cx - 140, cy + 40);

    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(concept.title, cx, cy - 140);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(concept.formula || 'n₁ · sin(θ₁) = n₂ · sin(θ₂)', cx, cy + 160);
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
              {/* Category Filter Chips Bar */}
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 12 }}>
                {CATEGORIES_LIST.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      padding: '7px 16px',
                      borderRadius: 999,
                      background: selectedCategory === cat ? 'linear-gradient(135deg, #0284c7, #38bdf8)' : 'rgba(255,255,255,0.05)',
                      border: selectedCategory === cat ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
                      color: selectedCategory === cat ? '#000000' : '#cbd5e1',
                      fontWeight: selectedCategory === cat ? 800 : 600,
                      fontSize: 12,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Instant Search Bar & Counter */}
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <span style={{ position: 'absolute', left: 14, top: 11, color: '#94a3b8', fontSize: 15 }}>🔍</span>
                  <input
                    className="input"
                    style={{
                      width: '100%',
                      padding: '11px 16px 11px 40px',
                      background: '#0f172a',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      borderRadius: 12,
                      color: '#ffffff',
                      fontSize: 13,
                    }}
                    placeholder="Search 86 visual models (e.g. Pythagoras, Newton, Kepler, Fourier, DNA, Transformer, Bohr, Entropy)..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{ position: 'absolute', right: 12, top: 10, background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 14 }}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap', padding: '0 6px' }}>
                  Showing <strong style={{ color: '#38bdf8' }}>{filteredConcepts.length}</strong> of {presets.length} models
                </div>
              </div>

              {/* 86-Concept Interactive Visual Cards Carousel */}
              <div style={{
                display: 'flex',
                gap: 10,
                overflowX: 'auto',
                paddingBottom: 12,
                marginBottom: 16,
                maxHeight: 180,
                scrollbarWidth: 'thin'
              }}>
                {filteredConcepts.map(p => {
                  const isSelected = selectedConcept?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedConcept(p);
                        setControls(p.default_controls || {});
                        setPlaybackTime(0);
                        setIsPlaying(true);
                      }}
                      style={{
                        minWidth: 240,
                        maxWidth: 260,
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(15, 23, 42, 0.75)',
                        border: isSelected ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        transition: 'all 0.15s ease',
                        boxShadow: isSelected ? '0 0 16px rgba(56, 189, 248, 0.25)' : 'none',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#38bdf8' }}>
                            {p.category}
                          </span>
                          {p.formula && (
                            <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#fbbf24', background: 'rgba(251, 191, 36, 0.1)', padding: '1px 6px', borderRadius: 4 }}>
                              {p.formula.length > 18 ? p.formula.slice(0, 16) + '…' : p.formula}
                            </span>
                          )}
                        </div>
                        <h4 style={{ margin: '2px 0 4px', fontSize: 13, fontWeight: 700, color: isSelected ? '#ffffff' : '#e2e8f0', lineHeight: 1.3 }}>
                          {p.title}
                        </h4>
                      </div>
                      <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {p.summary}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Optional Custom AI Compile Form */}
              <form onSubmit={handleCompilePrompt} style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
                <input
                  className="input"
                  style={{ flex: 1, padding: '11px 16px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, fontSize: 13 }}
                  placeholder="Or enter ANY custom STEM prompt to animate with AI (e.g. 'Entropy in thermodynamics', 'Euler Lagrange mechanics')..."
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={compiling || !prompt.trim()}
                  className="btn btn-brand"
                  style={{ whiteSpace: 'nowrap', padding: '11px 20px', fontWeight: 700, borderRadius: 10 }}
                >
                  {compiling ? 'Compiling…' : '✨ Custom Animate'}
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
