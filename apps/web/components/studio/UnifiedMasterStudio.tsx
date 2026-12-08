'use client';

import React, {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import CoursePlayer from '../learnhouse/CoursePlayer';
import FlashcardEngine from '../flashcards/FlashcardEngine';

export type StudioTab = 'whiteboard' | 'course' | 'flashcards';

interface UnifiedMasterStudioProps {
  initialTab?: StudioTab;
}

function MonochromeWhiteboard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef<boolean>(false);
  const lastRef = useRef<{x: number; y: number} | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [strokeWidth, setStrokeWidth] = useState<number>(2.5);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(600, Math.floor(rect.width));
    canvas.height = Math.max(460, Math.floor(rect.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0b0b0e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {x: e.clientX - rect.left, y: e.clientY - rect.top};
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    drawingRef.current = true;
    lastRef.current = getPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !lastRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = tool === 'eraser' ? '#0b0b0e' : '#f4f4f5';
    ctx.lineWidth = tool === 'eraser' ? strokeWidth * 6 : strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastRef.current = pt;
  }

  function onUp() {
    drawingRef.current = false;
    lastRef.current = null;
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#0b0b0e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function exportPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `lyceum-whiteboard-${Date.now()}.png`;
    a.click();
  }

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 10, height: '100%'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8}}>
        <div style={{display: 'flex', gap: 6, alignItems: 'center'}}>
          <button type="button" className={tool === 'pen' ? 'btn btn-primary' : 'btn btn-ghost'} style={{padding: '5px 12px', fontSize: 12}} onClick={() => setTool('pen')}>
            Pen
          </button>
          <button type="button" className={tool === 'eraser' ? 'btn btn-primary' : 'btn btn-ghost'} style={{padding: '5px 12px', fontSize: 12}} onClick={() => setTool('eraser')}>
            Eraser
          </button>
          <label style={{fontSize: 12, color: 'var(--ly-color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 6}}>
            Width
            <input type="range" min={1} max={10} step={0.5} value={strokeWidth} onChange={e => setStrokeWidth(Number(e.target.value))} />
          </label>
        </div>
        <div style={{display: 'flex', gap: 6}}>
          <button type="button" className="btn btn-ghost" style={{padding: '5px 12px', fontSize: 12}} onClick={clearCanvas}>
            Clear Board
          </button>
          <button type="button" className="btn btn-primary" style={{padding: '5px 12px', fontSize: 12}} onClick={exportPng}>
            Export PNG
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        style={{
          width: '100%',
          height: 520,
          borderRadius: 12,
          border: '1px solid var(--ly-color-border-default)',
          touchAction: 'none',
          cursor: 'crosshair',
          display: 'block',
        }}
      />
    </div>
  );
}

export default function UnifiedMasterStudio({initialTab = 'whiteboard'}: UnifiedMasterStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [splitMode, setSplitMode] = useState<boolean>(false);

  const tabs: Array<{id: StudioTab; label: string}> = [
    {id: 'whiteboard', label: 'Whiteboard Canvas'},
    {id: 'course', label: 'Course Studio'},
    {id: 'flashcards', label: 'SM-2 Memory'},
  ];

  function renderPanel(tab: StudioTab) {
    if (tab === 'course') return <CoursePlayer />;
    if (tab === 'flashcards') return <FlashcardEngine isEmbedded={true} />;
    return <MonochromeWhiteboard />;
  }

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      <section className="card" style={{padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10}}>
        <div style={{display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center'}}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{padding: '6px 14px', fontSize: 12.5}}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
          <button
            type="button"
            className={splitMode ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{padding: '6px 13px', fontSize: 12}}
            onClick={() => setSplitMode(s => !s)}
          >
            {splitMode ? 'Split View: On' : 'Split View'}
          </button>
          <Link href="/codex" className="btn btn-ghost" style={{padding: '6px 13px', fontSize: 12, textDecoration: 'none'}}>
            Open CoderX Ultra
          </Link>
        </div>
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: splitMode ? 'repeat(auto-fit, minmax(360px, 1fr))' : '1fr',
          gap: 14,
        }}
      >
        <section className="card" style={{padding: 18, minHeight: 560, overflow: 'hidden'}}>
          {renderPanel(activeTab)}
        </section>
        {splitMode && (
          <section className="card" style={{padding: 18, minHeight: 560, overflow: 'hidden'}}>
            {renderPanel(activeTab === 'whiteboard' ? 'course' : 'whiteboard')}
          </section>
        )}
      </div>
    </div>
  );
}
