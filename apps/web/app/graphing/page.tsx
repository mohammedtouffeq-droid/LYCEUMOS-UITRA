'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  compileMathExpression,
  findRootsAndExtrema,
  numDerivative,
  simpsonIntegral,
} from '../../lib/safeMathParser';
import { logStudyActivity } from '../../lib/masteryStore';

interface CurveSpec {
  id: string;
  label: string;
  expr: string;
  visible: boolean;
  dash: number[];
  width: number;
  alpha: number;
  styleTag: string;
}

interface PresetSpec {
  name: string;
  subtitle: string;
  curves: string[];
  xRange: [number, number];
  yRange: [number, number];
  integralA: number;
  integralB: number;
  tangentX: number;
}

const CURVE_STYLES: Array<{ dash: number[]; width: number; alpha: number; styleTag: string }> = [
  { dash: [], width: 2.6, alpha: 1.0, styleTag: 'SOLID' },
  { dash: [8, 5], width: 2.0, alpha: 0.78, styleTag: 'DASHED' },
  { dash: [2, 4], width: 2.2, alpha: 0.65, styleTag: 'DOTTED' },
  { dash: [10, 4, 2, 4], width: 1.9, alpha: 0.52, styleTag: 'DASH-DOT' },
  { dash: [], width: 1.4, alpha: 0.4, styleTag: 'FINE' },
];

const PRESETS: PresetSpec[] = [
  {
    name: 'Cubic & Derivative',
    subtitle: 'Local extrema + inflection study',
    curves: ['0.25*x^3 - 1.5*x + 0.5', '0.75*x^2 - 1.5'],
    xRange: [-6, 6],
    yRange: [-5, 5],
    integralA: -2,
    integralB: 2,
    tangentX: 1.2,
  },
  {
    name: 'Damped Oscillation',
    subtitle: 'Underdamped harmonic physics',
    curves: ['2.4*exp(-0.22*abs(x))*cos(2.4*x)', '2.4*exp(-0.22*abs(x))', '-2.4*exp(-0.22*abs(x))'],
    xRange: [-8, 8],
    yRange: [-3.5, 3.5],
    integralA: 0,
    integralB: 3.14,
    tangentX: 0.8,
  },
  {
    name: 'Gaussian Bell Curve',
    subtitle: 'Normal distribution density',
    curves: ['2.5*exp(-0.5*x^2)', '1.2*exp(-0.18*(x-1.5)^2)'],
    xRange: [-6, 6],
    yRange: [-1, 3.5],
    integralA: -1,
    integralB: 1,
    tangentX: 1,
  },
  {
    name: 'Fourier Square Approx',
    subtitle: 'Odd harmonic superposition',
    curves: ['sin(x) + (1/3)*sin(3*x) + (1/5)*sin(5*x)', 'sin(x)'],
    xRange: [-7, 7],
    yRange: [-2.2, 2.2],
    integralA: 0,
    integralB: 3.1416,
    tangentX: 0.5,
  },
  {
    name: 'Logistic Growth',
    subtitle: 'Population & sigmoid dynamics',
    curves: ['4 / (1 + exp(-x))', '4*exp(-x) / (1 + exp(-x))^2'],
    xRange: [-7, 7],
    yRange: [-1, 5],
    integralA: -2,
    integralB: 2,
    tangentX: 0,
  },
  {
    name: 'Trig & Polynomial',
    subtitle: 'Intersections & root finding',
    curves: ['sin(x)*x', '0.15*x^2 - 1'],
    xRange: [-8, 8],
    yRange: [-6, 6],
    integralA: 0,
    integralB: 3.14,
    tangentX: 1.8,
  },
];

function makeInitialCurves(exprs: string[]): CurveSpec[] {
  return exprs.slice(0, 5).map((expr, idx) => {
    const st = CURVE_STYLES[idx % CURVE_STYLES.length];
    return {
      id: `f${idx + 1}`,
      label: `f${idx + 1}(x)`,
      expr,
      visible: true,
      ...st,
    };
  });
}

function niceStep(span: number): number {
  const rough = span / 8;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-6))));
  const frac = rough / pow;
  if (frac <= 1.5) return pow;
  if (frac <= 3.5) return 2 * pow;
  if (frac <= 7.5) return 5 * pow;
  return 10 * pow;
}

export default function GraphingLabPage() {
  const [curves, setCurves] = useState<CurveSpec[]>(() => makeInitialCurves(PRESETS[0].curves));
  const [xMin, setXMin] = useState(-6);
  const [xMax, setXMax] = useState(6);
  const [yMin, setYMin] = useState(-5);
  const [yMax, setYMax] = useState(5);

  // Calculus overlays (applied to primary active curve f1)
  const [showTangent, setShowTangent] = useState(true);
  const [tangentX, setTangentX] = useState(1.2);
  const [showIntegral, setShowIntegral] = useState(true);
  const [integralA, setIntegralA] = useState(-2);
  const [integralB, setIntegralB] = useState(2);
  const [showCritical, setShowCritical] = useState(true);
  const [showDerivativeCurve, setShowDerivativeCurve] = useState(false);

  // Live hover crosshair
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ px: number; py: number; xMin: number; xMax: number; yMin: number; yMax: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loggedRef = useRef(false);

  const compiled = useMemo(
    () => curves.map(c => ({ ...c, ...compileMathExpression(c.expr) })),
    [curves]
  );

  const primaryCurve = compiled.find(c => c.visible && c.fn) || compiled[0];
  const primaryFn = primaryCurve?.fn || null;

  const integralValue = useMemo(() => {
    if (!primaryFn || !showIntegral) return null;
    return simpsonIntegral(primaryFn, integralA, integralB, 220);
  }, [primaryFn, showIntegral, integralA, integralB]);

  const tangentInfo = useMemo(() => {
    if (!primaryFn || !showTangent) return null;
    const y0 = primaryFn(tangentX);
    const slope = numDerivative(primaryFn, tangentX);
    if (!Number.isFinite(y0) || !Number.isFinite(slope)) return null;
    const intercept = y0 - slope * tangentX;
    return { x0: tangentX, y0, slope, intercept };
  }, [primaryFn, showTangent, tangentX]);

  const criticalPoints = useMemo(() => {
    if (!primaryFn || !showCritical) return [];
    return findRootsAndExtrema(primaryFn, xMin, xMax, 300);
  }, [primaryFn, showCritical, xMin, xMax]);

  useEffect(() => {
    if (!loggedRef.current) {
      loggedRef.current = true;
      logStudyActivity('Graphing Lab', 'Opened Scientific Graphing & Calculus Lab', 2);
    }
  }, []);

  // High-DPI 60fps Canvas Render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width || 760));
    const height = Math.max(300, Math.floor(rect.height || 460));

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Read adaptive monochrome tokens from active theme
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--ly-color-text-primary').trim() || '#111111';
    const muted = cs.getPropertyValue('--ly-color-text-muted').trim() || '#666666';
    const bg = cs.getPropertyValue('--ly-color-surface-inset').trim() || cs.getPropertyValue('--ly-color-bg-canvas').trim() || '#ffffff';

    // Fill crisp canvas background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
    const toPxY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;

    // 1. Grid lines
    const xStep = niceStep(xMax - xMin);
    const yStep = niceStep(yMax - yMin);

    ctx.strokeStyle = muted;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const xStart = Math.ceil(xMin / xStep) * xStep;
    for (let x = xStart; x <= xMax + 1e-9; x += xStep) {
      const px = toPxX(x);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    const yStart = Math.ceil(yMin / yStep) * yStep;
    for (let y = yStart; y <= yMax + 1e-9; y += yStep) {
      const py = toPxY(y);
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();

    // 2. Axes
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (yMin <= 0 && yMax >= 0) {
      const ay = toPxY(0);
      ctx.moveTo(0, ay);
      ctx.lineTo(width, ay);
    }
    if (xMin <= 0 && xMax >= 0) {
      const ax = toPxX(0);
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax, height);
    }
    ctx.stroke();

    // Axis ticks & numeric labels
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = muted;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    const axisY = yMin <= 0 && yMax >= 0 ? Math.min(height - 16, Math.max(14, toPxY(0) + 14)) : height - 8;
    const axisX = xMin <= 0 && xMax >= 0 ? Math.min(width - 36, Math.max(6, toPxX(0) + 6)) : 8;

    for (let x = xStart; x <= xMax + 1e-9; x += xStep) {
      if (Math.abs(x) < 1e-9) continue;
      const px = toPxX(x);
      ctx.fillText(Number(x.toFixed(2)).toString(), px + 3, axisY);
    }
    for (let y = yStart; y <= yMax + 1e-9; y += yStep) {
      if (Math.abs(y) < 1e-9) continue;
      const py = toPxY(y);
      ctx.fillText(Number(y.toFixed(2)).toString(), axisX, py - 3);
    }

    // 3. Definite Integral Shaded Region (f1 between a and b)
    if (showIntegral && primaryFn && Number.isFinite(integralA) && Number.isFinite(integralB) && Math.abs(integralB - integralA) > 1e-6) {
      const lo = Math.min(integralA, integralB);
      const hi = Math.max(integralA, integralB);
      const steps = 160;
      const zeroY = toPxY(0);

      ctx.save();
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.moveTo(toPxX(lo), zeroY);
      for (let i = 0; i <= steps; i++) {
        const xv = lo + ((hi - lo) * i) / steps;
        const yv = primaryFn(xv);
        if (Number.isFinite(yv)) {
          ctx.lineTo(toPxX(xv), toPxY(Math.max(yMin - 50, Math.min(yMax + 50, yv))));
        }
      }
      ctx.lineTo(toPxX(hi), zeroY);
      ctx.closePath();
      ctx.fill();

      // Boundary markers at a and b
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = ink;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      [lo, hi].forEach(bound => {
        const bx = toPxX(bound);
        const by = toPxY(primaryFn(bound));
        if (Number.isFinite(by)) {
          ctx.moveTo(bx, zeroY);
          ctx.lineTo(bx, by);
        }
      });
      ctx.stroke();
      ctx.restore();
    }

    // 4. Plot every visible compiled function
    const sampleCount = Math.min(900, Math.max(420, Math.floor(width * 1.15)));
    compiled.forEach(curve => {
      if (!curve.visible || !curve.fn) return;
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = curve.alpha;
      ctx.lineWidth = curve.width;
      ctx.setLineDash(curve.dash);
      ctx.beginPath();

      let penDown = false;
      let prevPy = 0;

      for (let i = 0; i <= sampleCount; i++) {
        const x = xMin + ((xMax - xMin) * i) / sampleCount;
        const y = curve.fn(x);
        if (!Number.isFinite(y) || Math.abs(y) > 1e5) {
          penDown = false;
          continue;
        }
        const px = toPxX(x);
        const py = toPxY(y);
        // Break stroke across vertical asymptotes (e.g. tan(x), 1/x)
        if (penDown && Math.abs(py - prevPy) > height * 0.9) {
          penDown = false;
        }
        if (!penDown) {
          ctx.moveTo(px, py);
          penDown = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevPy = py;
      }
      ctx.stroke();
      ctx.restore();
    });

    // 4b. Optional Live Derivative Curve f1'(x) Overlay (PRO)
    if (showDerivativeCurve && primaryFn) {
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      let dDown = false;
      let prevDpy = 0;
      for (let i = 0; i <= sampleCount; i++) {
        const x = xMin + ((xMax - xMin) * i) / sampleCount;
        const dy = numDerivative(primaryFn, x);
        if (!Number.isFinite(dy) || Math.abs(dy) > 1e4) {
          dDown = false;
          continue;
        }
        const px = toPxX(x);
        const py = toPxY(dy);
        if (dDown && Math.abs(py - prevDpy) > height * 0.9) dDown = false;
        if (!dDown) {
          ctx.moveTo(px, py);
          dDown = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevDpy = py;
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. Tangent Line Overlay at tangentX
    if (showTangent && tangentInfo) {
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      const yLeft = tangentInfo.y0 + tangentInfo.slope * (xMin - tangentInfo.x0);
      const yRight = tangentInfo.y0 + tangentInfo.slope * (xMax - tangentInfo.x0);
      ctx.beginPath();
      ctx.moveTo(toPxX(xMin), toPxY(yLeft));
      ctx.lineTo(toPxX(xMax), toPxY(yRight));
      ctx.stroke();

      // Tangency point dot
      ctx.setLineDash([]);
      ctx.fillStyle = ink;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(toPxX(tangentInfo.x0), toPxY(tangentInfo.y0), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Auto-Detected Roots & Local Extrema Markers
    if (showCritical && criticalPoints.length > 0) {
      ctx.save();
      criticalPoints.forEach(pt => {
        const px = toPxX(pt.x);
        const py = toPxY(pt.y);
        if (px < 0 || px > width || py < 0 || py > height) return;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        if (pt.kind === 'root') {
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = ink;
          ctx.stroke();
        } else {
          ctx.fillStyle = ink;
          ctx.fill();
        }
      });
      ctx.restore();
    }

    // 7. Interactive Hover Crosshair
    if (hoverX !== null && primaryFn) {
      const hy = primaryFn(hoverX);
      const hpx = toPxX(hoverX);
      ctx.save();
      ctx.strokeStyle = muted;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hpx, 0);
      ctx.lineTo(hpx, height);
      if (Number.isFinite(hy)) {
        const hpy = toPxY(hy);
        ctx.moveTo(0, hpy);
        ctx.lineTo(width, hpy);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = bg;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hpx, hpy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }, [compiled, primaryFn, xMin, xMax, yMin, yMax, showTangent, tangentInfo, showIntegral, integralA, integralB, showCritical, criticalPoints, hoverX, showDerivativeCurve]);

  function zoom(factor: number) {
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    const hw = ((xMax - xMin) / 2) * factor;
    const hh = ((yMax - yMin) / 2) * factor;
    if (hw < 0.05 || hw > 5000) return;
    setXMin(cx - hw);
    setXMax(cx + hw);
    setYMin(cy - hh);
    setYMax(cy + hh);
  }

  function applyPreset(p: PresetSpec) {
    setCurves(makeInitialCurves(p.curves));
    setXMin(p.xRange[0]);
    setXMax(p.xRange[1]);
    setYMin(p.yRange[0]);
    setYMax(p.yRange[1]);
    setIntegralA(p.integralA);
    setIntegralB(p.integralB);
    setTangentX(p.tangentX);
    logStudyActivity('Graphing Lab', `Loaded preset: ${p.name}`, 1);
  }

  function addCurve() {
    if (curves.length >= 5) return;
    const idx = curves.length;
    const st = CURVE_STYLES[idx % CURVE_STYLES.length];
    setCurves([
      ...curves,
      {
        id: `f${idx + 1}_${Date.now()}`,
        label: `f${idx + 1}(x)`,
        expr: 'cos(x)',
        visible: true,
        ...st,
      },
    ]);
  }

  function updateCurveExpr(id: string, expr: string) {
    setCurves(prev => prev.map(c => (c.id === id ? { ...c, expr } : c)));
  }

  function toggleCurve(id: string) {
    setCurves(prev => prev.map(c => (c.id === id ? { ...c, visible: !c.visible } : c)));
  }

  function removeCurve(id: string) {
    if (curves.length <= 1) return;
    setCurves(prev => prev.filter(c => c.id !== id));
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    setDragging(true);
    dragStartRef.current = { px: e.clientX, py: e.clientY, xMin, xMax, yMin, yMax };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    setHoverX(xMin + relX * (xMax - xMin));

    if (dragging && dragStartRef.current) {
      const dxPx = e.clientX - dragStartRef.current.px;
      const dyPx = e.clientY - dragStartRef.current.py;
      const dxMath = (dxPx / Math.max(1, rect.width)) * (dragStartRef.current.xMax - dragStartRef.current.xMin);
      const dyMath = (dyPx / Math.max(1, rect.height)) * (dragStartRef.current.yMax - dragStartRef.current.yMin);
      setXMin(dragStartRef.current.xMin - dxMath);
      setXMax(dragStartRef.current.xMax - dxMath);
      setYMin(dragStartRef.current.yMin + dyMath);
      setYMax(dragStartRef.current.yMax + dyMath);
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    setDragging(false);
    dragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  }

  function handleWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.14 : 0.88);
  }

  function exportPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-graph-${Date.now()}.png`;
    a.click();
  }

  const hoverEval = useMemo(() => {
    if (hoverX === null || !primaryFn) return null;
    const y = primaryFn(hoverX);
    const dy = numDerivative(primaryFn, hoverX);
    return {
      x: hoverX,
      y: Number.isFinite(y) ? y : null,
      dy: Number.isFinite(dy) ? dy : null,
    };
  }, [hoverX, primaryFn]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Header */}
      <section className="card" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              60FPS SCIENTIFIC GRAPHING &amp; CALCULUS LAB — ZERO EXTERNAL TOOLS NEEDED
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Plot Multi-Function Equations, Tangents, Integrals &amp; Critical Points Live.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Built directly inside Lyceum OS with a safe recursive-descent math engine. Pan, zoom, differentiate at any point, compute Simpson&apos;s definite integrals, detect roots and local extrema, and export crisp PNG plates for your lab reports.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => zoom(0.75)}>
              Zoom In +
            </button>
            <button type="button" className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => zoom(1.33)}>
              Zoom Out -
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '8px 12px', fontSize: 12 }}
              onClick={() => {
                setXMin(-6);
                setXMax(6);
                setYMin(-5);
                setYMax(5);
              }}
            >
              Reset View
            </button>
            <button type="button" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }} onClick={exportPng}>
              Export PNG
            </button>
          </div>
        </div>

        {/* One-Click STEM Presets */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
          {PRESETS.map(p => (
            <button
              key={p.name}
              type="button"
              className="btn btn-ghost"
              style={{ padding: '6px 11px', fontSize: 11.5 }}
              onClick={() => applyPreset(p)}
              title={p.subtitle}
            >
              {p.name}
            </button>
          ))}
        </div>
      </section>

      {/* Main Graphing Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(290px, 340px) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        {/* Left: Equations + Calculus Controls */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Equation List */}
          <section className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                EQUATIONS ({curves.length}/5)
              </div>
              {curves.length < 5 && (
                <button type="button" className="btn btn-ghost" style={{ padding: '4px 9px', fontSize: 11 }} onClick={addCurve}>
                  + Add f(x)
                </button>
              )}
            </div>

            {compiled.map((c, idx) => (
              <div
                key={c.id}
                style={{
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--ly-color-border-subtle)',
                  background: c.visible ? 'var(--ly-color-surface-elevated)' : 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '2px 7px', fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)' }}
                      onClick={() => toggleCurve(c.id)}
                    >
                      {c.visible ? 'ON' : 'OFF'}
                    </button>
                    <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>
                      f{idx + 1}(x) =
                    </span>
                    <span style={{ fontSize: 10, letterSpacing: '0.08em', color: 'var(--ly-color-text-muted)' }}>
                      {c.styleTag}
                    </span>
                  </div>
                  {curves.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '2px 7px', fontSize: 10.5 }}
                      onClick={() => removeCurve(c.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  className="input"
                  value={c.expr}
                  onChange={e => updateCurveExpr(c.id, e.target.value)}
                  placeholder="e.g. sin(x) + 0.2*x^2"
                  style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 12.5, padding: '7px 9px' }}
                />
                {c.error && (
                  <div style={{ fontSize: 11, color: 'var(--ly-color-text-primary)', fontWeight: 600 }}>
                    Syntax note: {c.error}
                  </div>
                )}
              </div>
            ))}

            <div style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--ly-color-text-muted)' }}>
              Supported: <code>+ - * / ^</code>, implicit multiplication (<code>2x</code>, <code>3sin(x)</code>), <code>sin cos tan sqrt abs ln log exp pi e</code>.
            </div>
          </section>

          {/* Calculus Overlays */}
          <section className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              CALCULUS ENGINE (ON {primaryCurve?.label || 'f1(x)'})
            </div>

            {/* Tangent Line Control */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 10, borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                <span>Live Tangent Line at x0</span>
                <input type="checkbox" checked={showTangent} onChange={e => setShowTangent(e.target.checked)} />
              </label>
              {showTangent && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="range"
                      min={Number(xMin.toFixed(1))}
                      max={Number(xMax.toFixed(1))}
                      step={0.1}
                      value={tangentX}
                      onChange={e => setTangentX(Number(e.target.value))}
                      style={{ flex: 1 }}
                    />
                    <span style={{ fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', width: 52, textAlign: 'right' }}>
                      {tangentX.toFixed(2)}
                    </span>
                  </div>
                  {tangentInfo && (
                    <div style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', lineHeight: 1.55, color: 'var(--ly-color-text-secondary)' }}>
                      <div>f({tangentInfo.x0.toFixed(2)}) = {tangentInfo.y0.toFixed(4)}</div>
                      <div>Slope f&apos;({tangentInfo.x0.toFixed(2)}) = {tangentInfo.slope.toFixed(4)}</div>
                      <div>
                        y = {tangentInfo.slope.toFixed(2)}x {tangentInfo.intercept >= 0 ? '+' : '-'} {Math.abs(tangentInfo.intercept).toFixed(2)}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Definite Integral Control */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 10, borderBottom: '1px solid var(--ly-color-border-subtle)' }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                <span>Definite Integral Shade [a, b]</span>
                <input type="checkbox" checked={showIntegral} onChange={e => setShowIntegral(e.target.checked)} />
              </label>
              {showIntegral && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>Lower bound a</span>
                      <input
                        type="number"
                        step={0.25}
                        className="input"
                        value={integralA}
                        onChange={e => setIntegralA(Number(e.target.value))}
                        style={{ padding: '6px 8px', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12 }}
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>Upper bound b</span>
                      <input
                        type="number"
                        step={0.25}
                        className="input"
                        value={integralB}
                        onChange={e => setIntegralB(Number(e.target.value))}
                        style={{ padding: '6px 8px', fontFamily: 'var(--ly-font-family-mono)', fontSize: 12 }}
                      />
                    </label>
                  </div>
                  <div
                    data-testid="integral-readout"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--ly-color-border-strong)',
                      fontFamily: 'var(--ly-font-family-mono)',
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    Integral [{integralA}, {integralB}] = {integralValue !== null ? integralValue.toFixed(5) : 'Undefined'}
                  </div>
                </>
              )}
            </div>

            {/* Roots & Extrema */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                <span>Plot Derivative Curve f1&apos;(x)</span>
                <input type="checkbox" checked={showDerivativeCurve} onChange={e => setShowDerivativeCurve(e.target.checked)} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                <span>Auto-Detect Roots &amp; Extrema</span>
                <input type="checkbox" checked={showCritical} onChange={e => setShowCritical(e.target.checked)} />
              </label>
              {showCritical && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {criticalPoints.length === 0 ? (
                    <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>No roots or turning points in current view.</span>
                  ) : (
                    criticalPoints.slice(0, 8).map((pt, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: 10.5,
                          fontFamily: 'var(--ly-font-family-mono)',
                          padding: '3px 7px',
                          borderRadius: 999,
                          border: '1px solid var(--ly-color-border-subtle)',
                        }}
                      >
                        {pt.kind.toUpperCase()} ({pt.x.toFixed(2)}, {pt.y.toFixed(2)})
                      </span>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>
        </aside>

        {/* Right: Interactive Coordinate Canvas */}
        <section className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              VIEWPORT X:[{xMin.toFixed(1)}, {xMax.toFixed(1)}] Y:[{yMin.toFixed(1)}, {yMax.toFixed(1)}] — DRAG TO PAN, SCROLL TO ZOOM
            </div>
            <div style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 600 }}>
              {hoverEval
                ? `x=${hoverEval.x.toFixed(3)} | f(x)=${hoverEval.y !== null ? hoverEval.y.toFixed(3) : 'undef'} | f'(x)=${hoverEval.dy !== null ? hoverEval.dy.toFixed(3) : 'undef'}`
                : 'Hover canvas for live coordinates & slope'}
            </div>
          </div>

          <canvas
            ref={canvasRef}
            data-testid="graphing-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setDragging(false);
              setHoverX(null);
            }}
            onWheel={handleWheel}
            style={{
              width: '100%',
              height: 490,
              display: 'block',
              borderRadius: 10,
              border: '1px solid var(--ly-color-border-subtle)',
              cursor: dragging ? 'grabbing' : 'crosshair',
              touchAction: 'none',
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
            <span>Hollow circles = x-intercepts (roots). Solid dots = local maxima / minima. Shaded region = Riemann/Simpson definite integral.</span>
            <span style={{ fontFamily: 'var(--ly-font-family-mono)' }}>100% LOCAL · ZERO EVAL</span>
          </div>

          {/* PRO Live Numerical Value Table */}
          {primaryFn && (
            <div style={{ overflowX: 'auto', paddingTop: 6, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--ly-font-family-mono)', fontSize: 11.5 }}>
                <thead>
                  <tr style={{ color: 'var(--ly-color-text-muted)', textAlign: 'right' }}>
                    <th style={{ textAlign: 'left', padding: '4px 6px' }}>x</th>
                    {[-3, -2, -1, 0, 1, 2, 3].map(xv => (
                      <th key={xv} style={{ padding: '4px 6px' }}>{xv}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderTop: '1px solid var(--ly-color-border-subtle)', textAlign: 'right' }}>
                    <td style={{ textAlign: 'left', padding: '4px 6px', fontWeight: 700 }}>f1(x)</td>
                    {[-3, -2, -1, 0, 1, 2, 3].map(xv => {
                      const val = primaryFn(xv);
                      return <td key={xv} style={{ padding: '4px 6px' }}>{Number.isFinite(val) ? val.toFixed(2) : 'undef'}</td>;
                    })}
                  </tr>
                  <tr style={{ borderTop: '1px solid var(--ly-color-border-subtle)', textAlign: 'right', color: 'var(--ly-color-text-secondary)' }}>
                    <td style={{ textAlign: 'left', padding: '4px 6px', fontWeight: 700 }}>f1&apos;(x)</td>
                    {[-3, -2, -1, 0, 1, 2, 3].map(xv => {
                      const val = numDerivative(primaryFn, xv);
                      return <td key={xv} style={{ padding: '4px 6px' }}>{Number.isFinite(val) ? val.toFixed(2) : 'undef'}</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
