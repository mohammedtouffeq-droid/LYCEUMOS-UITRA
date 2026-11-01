'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';

export type ToolType = 'pen' | 'highlighter' | 'line' | 'arrow' | 'rect' | 'circle' | 'text' | 'math' | 'eraser';

export interface DrawAction {
  id: string;
  tool: ToolType;
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>;
  text?: string;
}

interface ExcaliCanvasProps {
  roomCode?: string;
  onExport?: (dataUrl: string) => void;
  height?: string;
}

export default function ExcaliCanvas({ roomCode = 'ROOM-101', onExport, height = 'calc(100vh - 120px)' }: ExcaliCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTool, setActiveTool] = useState<ToolType>('pen');
  const [strokeColor, setStrokeColor] = useState<string>('#38bdf8');
  const [strokeSize, setStrokeSize] = useState<number>(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [redoStack, setRedoStack] = useState<DrawAction[]>([]);
  const currentActionRef = useRef<DrawAction | null>(null);
  const [peerCount, setPeerCount] = useState(1);
  const [syncStatus, setSyncStatus] = useState<'connected' | 'syncing'>('connected');

  // Broadcast channel for local multi-tab / peer sync
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      const bc = new BroadcastChannel(`lyceum_whiteboard_${roomCode}`);
      channelRef.current = bc;
      bc.onmessage = (event) => {
        if (event.data?.type === 'DRAW_ACTION') {
          setActions((prev) => [...prev, event.data.action]);
        } else if (event.data?.type === 'CLEAR') {
          setActions([]);
        }
      };
    } catch {
      // BroadcastChannel not available in some environments
    }

    return () => {
      channelRef.current?.close();
    };
  }, [roomCode]);

  // Adjust canvas size to parent container
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    redrawCanvas(actions);
  }, [actions]);

  useEffect(() => {
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  // Redraw the complete canvas from action list
  const redrawCanvas = useCallback((drawActions: DrawAction[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background grid dots (Excalidraw aesthetic)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    const dotSpacing = 24;
    for (let x = 0; x < canvas.width; x += dotSpacing) {
      for (let y = 0; y < canvas.height; y += dotSpacing) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // Render each action
    drawActions.forEach((act) => {
      ctx.save();
      ctx.strokeStyle = act.color;
      ctx.fillStyle = act.color;
      ctx.lineWidth = act.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (act.tool === 'highlighter') {
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = act.size * 3;
      }

      if (act.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = act.size * 5;
      }

      const pts = act.points;
      if (pts.length === 0) {
        ctx.restore();
        return;
      }

      if (act.tool === 'pen' || act.tool === 'highlighter' || act.tool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      } else if (act.tool === 'line') {
        const start = pts[0];
        const end = pts[pts.length - 1];
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      } else if (act.tool === 'arrow') {
        const start = pts[0];
        const end = pts[pts.length - 1];
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();

        // Arrow head
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const headLen = act.size * 3 + 8;
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - headLen * Math.cos(angle - Math.PI / 6), end.y - headLen * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - headLen * Math.cos(angle + Math.PI / 6), end.y - headLen * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      } else if (act.tool === 'rect') {
        const start = pts[0];
        const end = pts[pts.length - 1];
        ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
      } else if (act.tool === 'circle') {
        const start = pts[0];
        const end = pts[pts.length - 1];
        const radiusX = Math.abs(end.x - start.x) / 2;
        const radiusY = Math.abs(end.y - start.y) / 2;
        const centerX = Math.min(start.x, end.x) + radiusX;
        const centerY = Math.min(start.y, end.y) + radiusY;

        ctx.beginPath();
        ctx.ellipse(centerX, centerY, Math.max(radiusX, 1), Math.max(radiusY, 1), 0, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (act.tool === 'text' || act.tool === 'math') {
        ctx.font = `${act.size * 4 + 12}px monospace`;
        ctx.fillText(act.text || '', pts[0].x, pts[0].y);
      }

      ctx.restore();
    });
  }, []);

  useEffect(() => {
    redrawCanvas(actions);
  }, [actions, redrawCanvas]);

  // Pointer position helper (normalizes mouse vs touch coordinates)
  const getPointerPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    let clientX = 0;
    let clientY = 0;

    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e && e.touches.length > 1) return; // ignore pinch
    setIsDrawing(true);
    const pos = getPointerPos(e);

    const newAction: DrawAction = {
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      tool: activeTool,
      color: strokeColor,
      size: strokeSize,
      points: [pos],
    };

    if (activeTool === 'math') {
      const mathOptions = ['E = mc²', '∫ f(x) dx', '∇ × B = μ₀J', '∑ (x - μ)²', 'a² + b² = c²'];
      const chosen = prompt('Select or Enter Math Formula:', mathOptions[Math.floor(Math.random() * mathOptions.length)]);
      if (chosen) {
        newAction.text = chosen;
      } else {
        setIsDrawing(false);
        return;
      }
    } else if (activeTool === 'text') {
      const userText = prompt('Enter text for whiteboard:');
      if (userText) {
        newAction.text = userText;
      } else {
        setIsDrawing(false);
        return;
      }
    }

    currentActionRef.current = newAction;
  };

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !currentActionRef.current) return;
    const pos = getPointerPos(e);
    currentActionRef.current.points.push(pos);

    // Live preview by rendering actions + current stroke
    redrawCanvas([...actions, currentActionRef.current]);
  };

  const handlePointerUp = () => {
    if (!isDrawing || !currentActionRef.current) return;
    setIsDrawing(false);

    const completedAction = currentActionRef.current;
    currentActionRef.current = null;

    setActions((prev) => [...prev, completedAction]);
    setRedoStack([]); // clear redo stack

    // Broadcast action to peers in room
    try {
      channelRef.current?.postMessage({
        type: 'DRAW_ACTION',
        action: completedAction,
      });
    } catch {
      // ignore
    }
  };

  const handleUndo = () => {
    if (actions.length === 0) return;
    const last = actions[actions.length - 1];
    setRedoStack((prev) => [...prev, last]);
    setActions((prev) => prev.slice(0, prev.length - 1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const restored = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, prev.length - 1));
    setActions((prev) => [...prev, restored]);
  };

  const handleClear = () => {
    if (window.confirm('Clear all drawings on the whiteboard?')) {
      setActions([]);
      setRedoStack([]);
      channelRef.current?.postMessage({ type: 'CLEAR' });
    }
  };

  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    if (onExport) {
      onExport(dataUrl);
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `lyceum-whiteboard-${Date.now()}.png`;
      a.click();
    }
  };

  const colors = [
    { label: 'Cyan', hex: '#38bdf8' },
    { label: 'Violet', hex: '#a855f7' },
    { label: 'Emerald', hex: '#10b981' },
    { label: 'Amber', hex: '#fbbf24' },
    { label: 'Coral', hex: '#ef4444' },
    { label: 'White', hex: '#ffffff' },
  ];

  const tools: Array<{ id: ToolType; label: string; icon: string }> = [
    { id: 'pen', label: 'Pen', icon: '✏️' },
    { id: 'highlighter', label: 'Glow', icon: '🖌️' },
    { id: 'line', label: 'Line', icon: '📏' },
    { id: 'arrow', label: 'Arrow', icon: '➔' },
    { id: 'rect', label: 'Box', icon: '▢' },
    { id: 'circle', label: 'Circle', icon: '◯' },
    { id: 'math', label: 'Formula', icon: '∑' },
    { id: 'text', label: 'Text', icon: '🔤' },
    { id: 'eraser', label: 'Eraser', icon: '🧹' },
  ];

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      height: height,
      position: 'relative',
      backgroundColor: '#07090e',
      borderRadius: '16px',
      overflow: 'hidden',
      border: '1px solid rgba(255, 255, 255, 0.08)'
    }}>
      {/* Top Floating Control Bar */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        right: '12px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        background: 'rgba(15, 20, 32, 0.85)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        padding: '8px 12px',
        zIndex: 10
      }}>
        {/* Left: Tools Picker */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          overflowX: 'auto',
          maxWidth: '100%',
          paddingBottom: '2px'
        }}>
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTool(t.id)}
              title={t.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: activeTool === t.id ? '1px solid #38bdf8' : '1px solid transparent',
                background: activeTool === t.id ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                color: activeTool === t.id ? '#38bdf8' : '#94a3b8',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <span>{t.icon}</span>
              <span style={{ display: 'none' }}>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Right: Colors, Undo/Redo & Export */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Color Dots */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {colors.map((c) => (
              <button
                key={c.hex}
                onClick={() => setStrokeColor(c.hex)}
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: c.hex,
                  border: strokeColor === c.hex ? '2px solid #ffffff' : '1px solid rgba(0,0,0,0.5)',
                  cursor: 'pointer',
                  transform: strokeColor === c.hex ? 'scale(1.15)' : 'none',
                  transition: 'transform 0.1s ease'
                }}
              />
            ))}
          </div>

          <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.1)' }} />

          {/* Stroke Width Toggle */}
          <select
            value={strokeSize}
            onChange={(e) => setStrokeSize(parseInt(e.target.value, 10))}
            style={{
              background: '#161e30',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '6px',
              padding: '4px 6px',
              fontSize: '11px',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value={2}>Thin</option>
            <option value={4}>Medium</option>
            <option value={8}>Thick</option>
          </select>

          {/* Undo / Redo */}
          <button
            onClick={handleUndo}
            disabled={actions.length === 0}
            title="Undo"
            style={{
              padding: '6px 8px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.06)',
              border: 'none',
              color: actions.length === 0 ? '#475569' : '#f8fafc',
              cursor: actions.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            ↺
          </button>

          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo"
            style={{
              padding: '6px 8px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.06)',
              border: 'none',
              color: redoStack.length === 0 ? '#475569' : '#f8fafc',
              cursor: redoStack.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            ↻
          </button>

          <button
            onClick={handleClear}
            title="Clear Board"
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            Clear
          </button>

          {/* Export PNG */}
          <button
            onClick={handleExportPNG}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              background: '#0284c7',
              border: 'none',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Export 💾
          </button>
        </div>
      </div>

      {/* Main Drawing Canvas */}
      <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          style={{
            display: 'block',
            width: '100%',
            height: '100%',
            cursor: activeTool === 'eraser' ? 'cell' : 'crosshair',
            touchAction: 'none'
          }}
        />
      </div>

      {/* Bottom Room Status Indicator */}
      <div style={{
        position: 'absolute',
        bottom: '10px',
        left: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '11px',
        color: '#64748b',
        background: 'rgba(15, 20, 32, 0.7)',
        backdropFilter: 'blur(6px)',
        padding: '4px 10px',
        borderRadius: '20px',
        border: '1px solid rgba(255,255,255,0.06)'
      }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
        <span>Sync Room: <strong style={{ color: '#38bdf8' }}>{roomCode}</strong></span>
        <span>•</span>
        <span>Peers Active: 1</span>
      </div>
    </div>
  );
}
