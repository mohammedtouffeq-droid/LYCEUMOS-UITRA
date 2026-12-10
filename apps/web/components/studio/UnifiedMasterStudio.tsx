'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import CoursePlayer from '../learnhouse/CoursePlayer';
import FlashcardEngine from '../flashcards/FlashcardEngine';
import { logStudyActivity } from '../../lib/masteryStore';

type Tool = 'pen' | 'line' | 'arrow' | 'rect' | 'ellipse' | 'text' | 'eraser';
type GridMode = 'dots' | 'grid' | 'blank';

interface VecElement {
  id: string;
  tool: Exclude<Tool, 'eraser'>;
  color: string;
  width: number;
  points?: Array<{ x: number; y: number }>;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  text?: string;
}

const BOARD_STORAGE = 'lyceum_vector_whiteboard_v27';
const INKS = [
  { name: 'Chalk White', value: '#f4f4f5' },
  { name: 'Silver', value: '#a1a1aa' },
  { name: 'Slate', value: '#71717a' },
  { name: 'Obsidian Ink', value: '#18181b' },
];

function drawElement(ctx: CanvasRenderingContext2D, el: VecElement) {
  ctx.save();
  ctx.strokeStyle = el.color;
  ctx.fillStyle = el.color;
  ctx.lineWidth = el.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.tool === 'pen' && el.points && el.points.length > 0) {
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i++) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.stroke();
  } else if (el.tool === 'line' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
    ctx.beginPath();
    ctx.moveTo(el.x1, el.y1);
    ctx.lineTo(el.x2, el.y2);
    ctx.stroke();
  } else if (el.tool === 'arrow' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
    const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
    const head = Math.max(10, el.width * 4);
    ctx.beginPath();
    ctx.moveTo(el.x1, el.y1);
    ctx.lineTo(el.x2, el.y2);
    ctx.moveTo(el.x2, el.y2);
    ctx.lineTo(el.x2 - head * Math.cos(angle - Math.PI / 6), el.y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(el.x2, el.y2);
    ctx.lineTo(el.x2 - head * Math.cos(angle + Math.PI / 6), el.y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  } else if (el.tool === 'rect' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
    const x = Math.min(el.x1, el.x2);
    const y = Math.min(el.y1, el.y2);
    const w = Math.abs(el.x2 - el.x1);
    const h = Math.abs(el.y2 - el.y1);
    ctx.strokeRect(x, y, w, h);
  } else if (el.tool === 'ellipse' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
    const cx = (el.x1 + el.x2) / 2;
    const cy = (el.y1 + el.y2) / 2;
    const rx = Math.max(2, Math.abs(el.x2 - el.x1) / 2);
    const ry = Math.max(2, Math.abs(el.y2 - el.y1) / 2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (el.tool === 'text' && el.x1 !== undefined && el.y1 !== undefined && el.text) {
    ctx.font = `600 ${Math.max(14, el.width * 5)}px Inter, system-ui, sans-serif`;
    ctx.fillText(el.text, el.x1, el.y1);
  }
  ctx.restore();
}

function elementsToSvg(elements: VecElement[], width: number, height: number, paperDark: boolean): string {
  const bg = paperDark ? '#0b0b0e' : '#fafafa';
  const body = elements
    .map(el => {
      if (el.tool === 'pen' && el.points && el.points.length > 1) {
        const d = el.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        return `<path d="${d}" fill="none" stroke="${el.color}" stroke-width="${el.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      if ((el.tool === 'line' || el.tool === 'arrow') && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
        let extra = '';
        if (el.tool === 'arrow') {
          const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
          const head = Math.max(10, el.width * 4);
          const ax = el.x2 - head * Math.cos(angle - Math.PI / 6);
          const ay = el.y2 - head * Math.sin(angle - Math.PI / 6);
          const bx = el.x2 - head * Math.cos(angle + Math.PI / 6);
          const by = el.y2 - head * Math.sin(angle + Math.PI / 6);
          extra = `<path d="M${ax.toFixed(1)},${ay.toFixed(1)} L${el.x2.toFixed(1)},${el.y2.toFixed(1)} L${bx.toFixed(1)},${by.toFixed(1)}" fill="none" stroke="${el.color}" stroke-width="${el.width}" stroke-linecap="round"/>`;
        }
        return `<line x1="${el.x1.toFixed(1)}" y1="${el.y1.toFixed(1)}" x2="${el.x2.toFixed(1)}" y2="${el.y2.toFixed(1)}" stroke="${el.color}" stroke-width="${el.width}" stroke-linecap="round"/>${extra}`;
      }
      if (el.tool === 'rect' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
        const x = Math.min(el.x1, el.x2);
        const y = Math.min(el.y1, el.y2);
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.abs(el.x2 - el.x1).toFixed(1)}" height="${Math.abs(el.y2 - el.y1).toFixed(1)}" fill="none" stroke="${el.color}" stroke-width="${el.width}"/>`;
      }
      if (el.tool === 'ellipse' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
        return `<ellipse cx="${((el.x1 + el.x2) / 2).toFixed(1)}" cy="${((el.y1 + el.y2) / 2).toFixed(1)}" rx="${(Math.abs(el.x2 - el.x1) / 2).toFixed(1)}" ry="${(Math.abs(el.y2 - el.y1) / 2).toFixed(1)}" fill="none" stroke="${el.color}" stroke-width="${el.width}"/>`;
      }
      if (el.tool === 'text' && el.x1 !== undefined && el.y1 !== undefined && el.text) {
        const safe = el.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<text x="${el.x1.toFixed(1)}" y="${el.y1.toFixed(1)}" fill="${el.color}" font-family="Inter, sans-serif" font-size="${Math.max(14, el.width * 5)}" font-weight="600">${safe}</text>`;
      }
      return '';
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n  <rect width="100%" height="100%" fill="${bg}"/>\n  ${body}\n</svg>`;
}

function ArchitecturalVectorWhiteboard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [elements, setElements] = useState<VecElement[]>([]);
  const [redoStack, setRedoStack] = useState<VecElement[][]>([]);
  const [undoStack, setUndoStack] = useState<VecElement[][]>([]);
  const [draft, setDraft] = useState<VecElement | null>(null);

  const [tool, setTool] = useState<Tool>('pen');
  const [ink, setInk] = useState<string>('#f4f4f5');
  const [strokeWidth, setStrokeWidth] = useState<number>(2.5);
  const [gridMode, setGridMode] = useState<GridMode>('dots');
  const [paperDark, setPaperDark] = useState<boolean>(true);
  const [textDraftPos, setTextDraftPos] = useState<{ x: number; y: number } | null>(null);
  const [textDraftVal, setTextDraftVal] = useState<string>('');

  // Load persisted vector scene
  useEffect(() => {
    try {
      const saved = localStorage.getItem(BOARD_STORAGE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setElements(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOARD_STORAGE, JSON.stringify(elements));
    } catch {}
  }, [elements]);

  const commitElements = useCallback(
    (next: VecElement[]) => {
      setUndoStack(prev => [...prev.slice(-30), elements]);
      setRedoStack([]);
      setElements(next);
    },
    [elements]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevScene = undoStack[undoStack.length - 1];
    setRedoStack(r => [...r, elements]);
    setUndoStack(u => u.slice(0, -1));
    setElements(prevScene);
  }, [undoStack, elements]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextScene = redoStack[redoStack.length - 1];
    setUndoStack(u => [...u, elements]);
    setRedoStack(r => r.slice(0, -1));
    setElements(nextScene);
  }, [redoStack, elements]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo]);

  // Render scene whenever elements/draft/grid/paper change
  useEffect(() => {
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

    ctx.fillStyle = paperDark ? '#0b0b0e' : '#fafafa';
    ctx.fillRect(0, 0, w, h);

    if (gridMode === 'dots') {
      ctx.fillStyle = paperDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.15)';
      for (let gx = 24; gx < w; gx += 24) {
        for (let gy = 24; gy < h; gy += 24) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
    } else if (gridMode === 'grid') {
      ctx.strokeStyle = paperDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
    }

    elements.forEach(el => drawElement(ctx, el));
    if (draft) drawElement(ctx, draft);
  }, [elements, draft, gridMode, paperDark]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function eraseNear(pt: { x: number; y: number }) {
    const hit = elements.findIndex(el => {
      if (el.tool === 'pen' && el.points) {
        return el.points.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < 16);
      }
      if (el.x1 !== undefined && el.y1 !== undefined) {
        const cx = el.x2 !== undefined ? (el.x1 + el.x2) / 2 : el.x1;
        const cy = el.y2 !== undefined ? (el.y1 + el.y2) / 2 : el.y1;
        return Math.hypot(cx - pt.x, cy - pt.y) < 28 || Math.hypot(el.x1 - pt.x, el.y1 - pt.y) < 18;
      }
      return false;
    });
    if (hit >= 0) {
      commitElements(elements.filter((_, idx) => idx !== hit));
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const pt = getPoint(e);
    if (tool === 'text') {
      setTextDraftPos(pt);
      setTextDraftVal('');
      return;
    }
    if (tool === 'eraser') {
      eraseNear(pt);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    if (tool === 'pen') {
      setDraft({ id, tool: 'pen', color: ink, width: strokeWidth, points: [pt] });
    } else {
      setDraft({ id, tool, color: ink, width: strokeWidth, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!draft) return;
    const pt = getPoint(e);
    if (draft.tool === 'pen') {
      setDraft({ ...draft, points: [...(draft.points || []), pt] });
    } else {
      setDraft({ ...draft, x2: pt.x, y2: pt.y });
    }
  }

  function onPointerUp() {
    if (!draft) return;
    commitElements([...elements, draft]);
    setDraft(null);
    logStudyActivity('Whiteboard', `Drew ${draft.tool} diagram element`, 1);
  }

  function submitTextNote(e: React.FormEvent) {
    e.preventDefault();
    if (!textDraftPos || !textDraftVal.trim()) {
      setTextDraftPos(null);
      return;
    }
    const el: VecElement = {
      id: `txt_${Date.now()}`,
      tool: 'text',
      color: ink,
      width: strokeWidth,
      x1: textDraftPos.x,
      y1: textDraftPos.y,
      text: textDraftVal.trim(),
    };
    commitElements([...elements, el]);
    setTextDraftPos(null);
    setTextDraftVal('');
  }

  function exportPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `lyceum-whiteboard-${Date.now()}.png`;
    a.click();
  }

  function exportSvg() {
    const rect = canvasRef.current?.getBoundingClientRect();
    const w = Math.round(rect?.width || 1100);
    const h = Math.round(rect?.height || 540);
    const svg = elementsToSvg(elements, w, h, paperDark);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-whiteboard-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function insertAxesTemplate() {
    const template: VecElement[] = [
      { id: `ax_${Date.now()}_1`, tool: 'arrow', color: ink, width: 2, x1: 120, y1: 360, x2: 120, y2: 70 },
      { id: `ax_${Date.now()}_2`, tool: 'arrow', color: ink, width: 2, x1: 120, y1: 360, x2: 640, y2: 360 },
      { id: `ax_${Date.now()}_3`, tool: 'text', color: ink, width: 3, x1: 132, y1: 86, text: 'y (Output / Force)' },
      { id: `ax_${Date.now()}_4`, tool: 'text', color: ink, width: 3, x1: 540, y1: 386, text: 'x (Time / Input)' },
    ];
    commitElements([...elements, ...template]);
  }

  function togglePaper() {
    const nextDark = !paperDark;
    setPaperDark(nextDark);
    setInk(nextDark ? '#f4f4f5' : '#18181b');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Vector Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '10px 12px',
          borderRadius: 12,
          border: '1px solid var(--ly-color-border-default)',
          background: 'var(--ly-color-surface-subtle)',
        }}
      >
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {(
            [
              ['pen', 'Pen'],
              ['line', 'Line'],
              ['arrow', 'Arrow'],
              ['rect', 'Box'],
              ['ellipse', 'Circle'],
              ['text', 'Text'],
              ['eraser', 'Erase'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tool === id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 11px', fontSize: 12 }}
              onClick={() => setTool(id)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '5px 10px', fontSize: 11.5 }}
            onClick={insertAxesTemplate}
            title="Insert crisp X/Y STEM coordinate axes onto canvas"
          >
            + STEM Axes
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Monochrome Ink Swatches */}
          <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
            {INKS.map(sw => (
              <button
                key={sw.value}
                type="button"
                title={sw.name}
                aria-label={sw.name}
                onClick={() => setInk(sw.value)}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: sw.value,
                  border: ink === sw.value ? '2px solid var(--ly-color-primary-base)' : '1px solid var(--ly-color-border-strong)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            ))}
          </div>

          <select
            aria-label="Stroke width"
            className="select"
            value={strokeWidth}
            onChange={e => setStrokeWidth(Number(e.target.value))}
            style={{ padding: '4px 8px', fontSize: 11.5, borderRadius: 8 }}
          >
            <option value={1.5}>Thin (1.5px)</option>
            <option value={2.5}>Medium (2.5px)</option>
            <option value={4}>Bold (4px)</option>
            <option value={7}>Marker (7px)</option>
          </select>

          <button type="button" className="btn btn-ghost" style={{ padding: '5px 9px', fontSize: 11.5 }} onClick={() => setGridMode(g => (g === 'dots' ? 'grid' : g === 'grid' ? 'blank' : 'dots'))}>
            Grid: {gridMode}
          </button>
          <button type="button" className="btn btn-ghost" style={{ padding: '5px 9px', fontSize: 11.5 }} onClick={togglePaper}>
            {paperDark ? 'Dark Paper' : 'Light Paper'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={undoStack.length === 0} style={{ padding: '5px 9px', fontSize: 11.5 }} onClick={handleUndo}>
            Undo
          </button>
          <button type="button" className="btn btn-ghost" disabled={redoStack.length === 0} style={{ padding: '5px 9px', fontSize: 11.5 }} onClick={handleRedo}>
            Redo
          </button>
          <button type="button" className="btn btn-ghost" style={{ padding: '5px 9px', fontSize: 11.5 }} onClick={() => commitElements([])}>
            Clear
          </button>
          <button type="button" className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={exportSvg}>
            Export SVG
          </button>
          <button type="button" className="btn btn-primary" style={{ padding: '5px 11px', fontSize: 11.5 }} onClick={exportPng}>
            Export PNG
          </button>
        </div>
      </div>

      {/* Vector Canvas Surface */}
      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--ly-color-border-default)' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            width: '100%',
            height: 520,
            display: 'block',
            touchAction: 'none',
            cursor: tool === 'text' ? 'text' : tool === 'eraser' ? 'not-allowed' : 'crosshair',
          }}
        />
        {textDraftPos && (
          <form
            onSubmit={submitTextNote}
            style={{
              position: 'absolute',
              left: Math.min(textDraftPos.x, 560),
              top: Math.max(8, textDraftPos.y - 18),
              display: 'flex',
              gap: 6,
            }}
          >
            <input
              className="input"
              value={textDraftVal}
              onChange={e => setTextDraftVal(e.target.value)}
              placeholder="Type label or formula..."
              style={{ width: 200, padding: '6px 10px', fontSize: 12.5 }}
              autoFocus
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '5px 10px', fontSize: 11.5 }}>
              Place
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function UnifiedMasterStudio() {
  const [activeTab, setActiveTab] = useState<'whiteboard' | 'course' | 'flashcards'>('whiteboard');
  const [splitView, setSplitView] = useState<boolean>(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            ARCHITECTURAL VECTOR WHITEBOARD &amp; COURSE STUDIO
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 2 }}>
            Draw vector diagrams with arrows, shapes, text, Undo/Redo, SVG/PNG export, alongside Course Player &amp; SM-2 Flashcards.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(
            [
              ['whiteboard', 'Vector Whiteboard'],
              ['course', 'Course Player'],
              ['flashcards', 'SM-2 Flashcards'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={activeTab === id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className={splitView ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => setSplitView(v => !v)}
          >
            {splitView ? 'Single View' : 'Split View'}
          </button>
        </div>
      </section>

      {splitView ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 14 }}>
          <section className="card" style={{ padding: 14 }}>
            <ArchitecturalVectorWhiteboard />
          </section>
          <section className="card" style={{ padding: 14, overflow: 'hidden' }}>
            <FlashcardEngine isEmbedded />
          </section>
        </div>
      ) : (
        <section className="card" style={{ padding: 16 }}>
          {activeTab === 'whiteboard' && <ArchitecturalVectorWhiteboard />}
          {activeTab === 'course' && <CoursePlayer />}
          {activeTab === 'flashcards' && <FlashcardEngine isEmbedded />}
        </section>
      )}
    </div>
  );
}
