'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CODERX_TEMPLATES, type CoderXTemplate } from '../../lib/coderxTemplates';
import {
  CODERX_CHALLENGES,
  gradeChallengeCode,
  type CodingChallenge,
  type ChallengeRunResult,
} from '../../lib/coderxChallenges';
import { MonochromeCodeEditor } from '../../components/codex/MonochromeCodeEditor';
import { logStudyActivity } from '../../lib/masteryStore';

interface ConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error' | 'sys';
  text: string;
  time: string;
}

interface Snapshot {
  id: string;
  label: string;
  time: string;
  files: Record<string, string>;
}

interface AuditIssue {
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
  file: string;
  line: number;
  message: string;
}

interface PendingDiff {
  mode: 'fix' | 'optimize';
  filename: string;
  oldCode: string;
  newCode: string;
  analysis: string;
}

const STORAGE_KEY = 'lyceum_coderx_ultra_v26';

function buildLiveHtmlBundle(files: Record<string, string>): string {
  const rawHtml =
    files['index.html'] ||
    '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Preview</title></head><body><div id="app"></div></body></html>';

  const cssBlocks = Object.entries(files)
    .filter(([k]) => k.endsWith('.css'))
    .map(([, v]) => `<style>\n${v}\n</style>`)
    .join('\n');

  const jsBlocks = Object.entries(files)
    .filter(([k]) => k.endsWith('.js') && !k.endsWith('.test.js'))
    .map(([, v]) => `<script>\n${v}\n</script>`)
    .join('\n');

  const consoleBridge = `<script>
(function(){
  function send(level, args){
    try {
      var text = Array.prototype.slice.call(args).map(function(a){
        if (typeof a === 'object') { try { return JSON.stringify(a); } catch(e) { return String(a); } }
        return String(a);
      }).join(' ');
      window.parent.postMessage({ __coderx_console: true, level: level, text: text }, '*');
    } catch(e){}
  }
  ['log','warn','error'].forEach(function(fn){
    var orig = console[fn];
    console[fn] = function(){ send(fn, arguments); return orig && orig.apply(console, arguments); };
  });
  window.addEventListener('error', function(e){
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
})();
</script>`;

  let doc = rawHtml
    .replace(/<link[^>]+href=["'][^"']+\.css["'][^>]*>/gi, '')
    .replace(/<script[^>]+src=["'][^"']+\.js["'][^>]*><\/script>/gi, '');

  if (doc.includes('</head>')) {
    doc = doc.replace('</head>', `${cssBlocks}\n${consoleBridge}\n</head>`);
  } else {
    doc = `${cssBlocks}\n${consoleBridge}\n${doc}`;
  }

  if (doc.includes('</body>')) {
    doc = doc.replace('</body>', `${jsBlocks}\n</body>`);
  } else {
    doc = `${doc}\n${jsBlocks}`;
  }

  return doc;
}

function runStaticInspector(files: Record<string, string>): AuditIssue[] {
  const issues: AuditIssue[] = [];
  for (const [file, content] of Object.entries(files)) {
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
      const n = idx + 1;
      if (/\beval\s*\(/.test(line)) {
        issues.push({ severity: 'HIGH', file, line: n, message: 'Avoid eval() — dynamic code execution creates XSS/injection risks.' });
      }
      if (/innerHTML\s*=/.test(line) && !/innerHTML\s*=\s*['"]['"]/.test(line)) {
        issues.push({ severity: 'MEDIUM', file, line: n, message: 'innerHTML assignment detected — prefer textContent or sanitized nodes.' });
      }
      if (/document\.write\s*\(/.test(line)) {
        issues.push({ severity: 'MEDIUM', file, line: n, message: 'Avoid document.write() — blocks parsing and breaks live bundles.' });
      }
      if (/(sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z_-]{25,}|gsk_[a-zA-Z0-9]{20,})/.test(line)) {
        issues.push({ severity: 'HIGH', file, line: n, message: 'Hardcoded API secret pattern detected — move keys to Settings vault.' });
      }
      if (/TODO|FIXME/.test(line)) {
        issues.push({ severity: 'INFO', file, line: n, message: 'Unresolved TODO / FIXME marker.' });
      }
    });
  }
  return issues;
}

function computeSimpleDiff(oldText: string, newText: string): Array<{ type: 'same' | 'del' | 'add'; line: string }> {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const out: Array<{ type: 'same' | 'del' | 'add'; line: string }> = [];
  const max = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < max; i++) {
    const a = oldLines[i];
    const b = newLines[i];
    if (a === b && a !== undefined) {
      out.push({ type: 'same', line: a });
    } else {
      if (a !== undefined) out.push({ type: 'del', line: a });
      if (b !== undefined) out.push({ type: 'add', line: b });
    }
  }
  return out;
}

export default function CoderXUltraPage() {
  const defaultTpl = CODERX_TEMPLATES[0];
  const [files, setFiles] = useState<Record<string, string>>(defaultTpl.files);
  const [activeFile, setActiveFile] = useState<string>(defaultTpl.entryFile);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(defaultTpl.id);

  const [rightTab, setRightTab] = useState<'preview' | 'quests' | 'console' | 'ai' | 'audit'>('preview');
  const [activeChallenge, setActiveChallenge] = useState<CodingChallenge>(CODERX_CHALLENGES[0]);
  const [challengeResult, setChallengeResult] = useState<ChallengeRunResult | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [autoRun, setAutoRun] = useState<boolean>(true);
  const [fontSize, setFontSize] = useState<number>(13);
  const [splitPct, setSplitPct] = useState<number>(52);
  const [draggingSplit, setDraggingSplit] = useState<boolean>(false);

  const [previewDoc, setPreviewDoc] = useState<string>(() => buildLiveHtmlBundle(defaultTpl.files));
  const [previewKey, setPreviewKey] = useState<number>(1);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [lastRunMs, setLastRunMs] = useState<number>(0);

  // Python runtime mode: instant edge OR full in-browser CPython WebAssembly (Pyodide)
  const [pythonEngine, setPythonEngine] = useState<'edge' | 'pyodide'>('edge');
  const [pyodideState, setPyodideState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const pyodideRef = useRef<any>(null);

  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [showNewFile, setShowNewFile] = useState<boolean>(false);
  const [newFileName, setNewFileName] = useState<string>('');

  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [aiOutput, setAiOutput] = useState<string>(
    'CoderX Ultra 2.0 ready. Describe any interactive app, physics lab, or algorithm to synthesize, or click Explain / Fix / Optimize / Unit Tests on your active file.'
  );
  const [pendingDiff, setPendingDiff] = useState<PendingDiff | null>(null);

  const splitContainerRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const pushLog = useCallback((level: ConsoleEntry['level'], text: string) => {
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    setConsoleLogs(prev => [
      ...prev.slice(-140),
      { id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, level, text, time },
    ]);
  }, []);

  // Load saved workspace & solved challenges
  useEffect(() => {
    try {
      const solvedRaw = localStorage.getItem('lyceum_codex_solved_v29');
      if (solvedRaw) {
        const parsedSolved = JSON.parse(solvedRaw);
        if (Array.isArray(parsedSolved)) setSolvedIds(parsedSolved);
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.files && Object.keys(parsed.files).length > 0) {
          setFiles(parsed.files);
          const first = parsed.activeFile && parsed.files[parsed.activeFile] ? parsed.activeFile : Object.keys(parsed.files)[0];
          setActiveFile(first);
          setPreviewDoc(buildLiveHtmlBundle(parsed.files));
        }
      }
    } catch {}
  }, []);

  // Persist workspace
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ files, activeFile }));
    } catch {}
  }, [files, activeFile]);

  // Listen for iframe console bridge messages
  useEffect(() => {
    function onMsg(ev: MessageEvent) {
      if (ev.data && ev.data.__coderx_console) {
        pushLog(ev.data.level || 'log', String(ev.data.text || ''));
      }
    }
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [pushLog]);

  // Resizable split drag handler
  useEffect(() => {
    if (!draggingSplit) return;
    function onMove(e: MouseEvent) {
      const box = splitContainerRef.current?.getBoundingClientRect();
      if (!box) return;
      const pct = ((e.clientX - box.left) / box.width) * 100;
      setSplitPct(Math.min(74, Math.max(28, Math.round(pct))));
    }
    function onUp() {
      setDraggingSplit(false);
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingSplit]);

  const takeSnapshot = useCallback((label: string, currentFiles: Record<string, string>) => {
    const snap: Snapshot = {
      id: `snap_${Date.now()}`,
      label,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      files: { ...currentFiles },
    };
    setSnapshots(prev => [snap, ...prev].slice(0, 14));
  }, []);

  // Lazy-load real CPython 3 WebAssembly (Pyodide) on user demand
  const ensurePyodide = useCallback(async () => {
    if (pyodideRef.current) return pyodideRef.current;
    setPyodideState('loading');
    pushLog('sys', 'Loading full CPython 3 WebAssembly runtime (first load takes ~4s)...');
    try {
      const w = window as any;
      if (!w.loadPyodide) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Could not fetch Pyodide CDN'));
          document.head.appendChild(s);
        });
      }
      const py = await w.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
      pyodideRef.current = py;
      setPyodideState('ready');
      pushLog('sys', 'CPython 3 WebAssembly ready — full Python stdlib active in browser.');
      return py;
    } catch (err: any) {
      setPyodideState('error');
      pushLog('warn', `CPython WASM unavailable (${err?.message || 'offline'}) — falling back to Lyceum Edge Python.`);
      return null;
    }
  }, [pushLog]);

  const runWorkspace = useCallback(
    async (overrideFiles?: Record<string, string>) => {
      const targetFiles = overrideFiles || files;
      const t0 = performance.now();
      const hasHtml = Boolean(targetFiles['index.html'] || Object.keys(targetFiles).some(k => k.endsWith('.html')));

      if (activeFile.endsWith('.py') || (!hasHtml && Object.keys(targetFiles).some(k => k.endsWith('.py')))) {
        const pyName = activeFile.endsWith('.py') ? activeFile : Object.keys(targetFiles).find(k => k.endsWith('.py'))!;
        const pyCode = targetFiles[pyName] || '';
        setRightTab('console');
        pushLog('sys', `Running Python (${pyName}) via ${pythonEngine === 'pyodide' ? 'CPython WASM' : 'Edge Runtime'}...`);

        if (pythonEngine === 'pyodide') {
          const py = await ensurePyodide();
          if (py) {
            try {
              const outChunks: string[] = [];
              const errChunks: string[] = [];
              py.setStdout({ batched: (msg: string) => outChunks.push(msg) });
              py.setStderr({ batched: (msg: string) => errChunks.push(msg) });
              await py.runPythonAsync(pyCode);
              const dt = Math.round(performance.now() - t0);
              setLastRunMs(dt);
              if (outChunks.length) pushLog('log', outChunks.join('\n'));
              if (errChunks.length) pushLog('error', errChunks.join('\n'));
              if (!outChunks.length && !errChunks.length) pushLog('sys', `Finished (${dt}ms) with 0 output lines.`);
              logStudyActivity('CoderX', `Executed Python (${pyName}) in CPython WASM`, 2);
              return;
            } catch (e: any) {
              pushLog('error', String(e?.message || e));
              return;
            }
          }
        }

        try {
          const resp = await fetch('/api/codex/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: 'python', filename: pyName, code: pyCode }),
          });
          const data = await resp.json();
          const dt = Math.round(performance.now() - t0);
          setLastRunMs(dt);
          if (data.stdout) pushLog('log', String(data.stdout));
          if (data.stderr) pushLog('error', String(data.stderr));
          if (!data.stdout && !data.stderr) pushLog('sys', `Finished (${dt}ms) with no stdout.`);
          logStudyActivity('CoderX', `Executed Python (${pyName})`, 2);
        } catch (err: any) {
          pushLog('error', `Execution error: ${err?.message || 'Unable to execute Python'}`);
        }
        return;
      }

      setPreviewDoc(buildLiveHtmlBundle(targetFiles));
      setPreviewKey(k => k + 1);
      const dt = Math.round(performance.now() - t0);
      setLastRunMs(dt);
      pushLog('sys', `Bundled ${Object.keys(targetFiles).length} file(s) -> Live Preview (${dt}ms)`);
      logStudyActivity('CoderX', `Built live preview (${Object.keys(targetFiles).length} files)`, 1);
      if (rightTab !== 'preview') setRightTab('preview');
    },
    [files, activeFile, pushLog, rightTab, pythonEngine, ensurePyodide]
  );

  // Debounced auto-run for HTML/CSS/JS edits
  useEffect(() => {
    if (!autoRun) return;
    if (activeFile.endsWith('.py') || activeFile.endsWith('.md')) return;
    const timer = setTimeout(() => {
      setPreviewDoc(buildLiveHtmlBundle(files));
      setPreviewKey(k => k + 1);
    }, 650);
    return () => clearTimeout(timer);
  }, [files, autoRun, activeFile]);

  function loadChallenge(ch: CodingChallenge) {
    takeSnapshot(`Before Quest: ${ch.title}`, files);
    setActiveChallenge(ch);
    setChallengeResult(null);
    setShowHint(false);
    setFiles({ 'challenge.js': ch.starterCode });
    setActiveFile('challenge.js');
    setRightTab('quests');
    pushLog('sys', `Loaded Coding Quest: ${ch.title} (+${ch.xp} XP)`);
  }

  function runChallengeTests() {
    const code = files['challenge.js'] ?? files[activeFile] ?? '';
    const res = gradeChallengeCode(activeChallenge, code);
    setChallengeResult(res);
    setRightTab('quests');
    if (res.allPassed) {
      pushLog('sys', `QUEST PASSED: ${activeChallenge.title} (${res.passedCount}/${res.totalCount} tests) +${activeChallenge.xp} XP!`);
      logStudyActivity('CoderX', `Solved Coding Quest: ${activeChallenge.title}`, 3);
      if (!solvedIds.includes(activeChallenge.id)) {
        const next = [...solvedIds, activeChallenge.id];
        setSolvedIds(next);
        try {
          localStorage.setItem('lyceum_codex_solved_v29', JSON.stringify(next));
        } catch {}
      }
    } else {
      pushLog('warn', `Quest ${activeChallenge.title}: ${res.passedCount}/${res.totalCount} tests passed.`);
    }
  }

  function loadTemplate(tpl: CoderXTemplate) {
    takeSnapshot(`Before ${tpl.name}`, files);
    setFiles({ ...tpl.files });
    setActiveFile(tpl.entryFile);
    setActiveTemplateId(tpl.id);
    setConsoleLogs([]);
    setPendingDiff(null);
    setAiOutput(`Loaded template: ${tpl.name} (${tpl.complexity}). ${tpl.description}`);
    if (tpl.entryFile.endsWith('.py')) {
      setRightTab('console');
      setTimeout(() => runWorkspace(tpl.files), 60);
    } else {
      setPreviewDoc(buildLiveHtmlBundle(tpl.files));
      setPreviewKey(k => k + 1);
      setRightTab('preview');
    }
  }

  function addFile() {
    const clean = newFileName.trim().replace(/[^a-zA-Z0-9._-]/g, '');
    if (!clean) return;
    if (!files[clean]) {
      setFiles(prev => ({ ...prev, [clean]: clean.endsWith('.py') ? '# New Python module\nprint("Ready")\n' : '' }));
    }
    setActiveFile(clean);
    setNewFileName('');
    setShowNewFile(false);
  }

  function deleteFile(name: string) {
    const keys = Object.keys(files);
    if (keys.length <= 1) return;
    takeSnapshot(`Before deleting ${name}`, files);
    const next = { ...files };
    delete next[name];
    setFiles(next);
    if (activeFile === name) setActiveFile(Object.keys(next)[0]);
  }

  function downloadStandaloneHtml() {
    const html = buildLiveHtmlBundle(files);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-coderx-${activeTemplateId}.html`;
    a.click();
    URL.revokeObjectURL(url);
    pushLog('sys', 'Exported standalone self-contained HTML bundle.');
  }

  function exportProjectJson() {
    const payload = JSON.stringify({ name: activeTemplateId, exportedAt: new Date().toISOString(), files }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-project-${activeTemplateId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushLog('sys', 'Exported full multi-file project snapshot (.json).');
  }

  function importProjectJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const incoming = parsed?.files && typeof parsed.files === 'object' ? parsed.files : parsed;
        const keys = Object.keys(incoming || {});
        if (keys.length > 0) {
          takeSnapshot('Before Project Import', files);
          setFiles(incoming);
          setActiveFile(keys[0]);
          setPreviewDoc(buildLiveHtmlBundle(incoming));
          setPreviewKey(k => k + 1);
          pushLog('sys', `Imported ${keys.length} project file(s) from ${file.name}.`);
        }
      } catch {
        pushLog('error', 'Invalid project JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function getUserApiHeaders(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      const gk = localStorage.getItem('lyceum_gemini_api_key');
      const gr = localStorage.getItem('lyceum_groq_api_key');
      if (gk) h['X-Gemini-Key'] = gk;
      if (gr) h['X-Groq-Key'] = gr;
    } catch {}
    return h;
  }

  async function synthesizeFromPrompt(custom?: string) {
    const prompt = (custom || aiPrompt).trim();
    if (!prompt || aiBusy) return;
    setAiBusy(true);
    setRightTab('ai');
    setAiOutput(`Synthesizing multi-file workspace for: "${prompt}"...`);
    try {
      const resp = await fetch('/api/codex/generate', {
        method: 'POST',
        headers: getUserApiHeaders(),
        body: JSON.stringify({ prompt, current_files: files }),
      });
      const data = await resp.json();
      if (data && data.files && Object.keys(data.files).length > 0) {
        takeSnapshot(`Before AI: ${prompt.slice(0, 28)}`, files);
        setFiles(data.files);
        const entry = data.files['index.html'] ? 'index.html' : Object.keys(data.files)[0];
        setActiveFile(entry);
        setPreviewDoc(buildLiveHtmlBundle(data.files));
        setPreviewKey(k => k + 1);
        setAiOutput(data.explanation || `Synthesized ${Object.keys(data.files).length} files. Click Preview to interact or Undo Snapshot to revert.`);
        setRightTab(entry.endsWith('.html') ? 'preview' : 'console');
        setAiPrompt('');
        pushLog('sys', `AI synthesized ${Object.keys(data.files).length} file(s) from prompt.`);
        logStudyActivity('CoderX', `Synthesized app: ${prompt.slice(0, 36)}`, 2);
      } else {
        setAiOutput(data?.error || 'Could not synthesize files. Try refining your prompt.');
      }
    } catch (err: any) {
      setAiOutput(`Synthesis error: ${err?.message || 'Network error'}`);
    } finally {
      setAiBusy(false);
    }
  }

  async function runCodeAssist(mode: 'explain' | 'fix' | 'optimize' | 'tests') {
    if (aiBusy) return;
    setAiBusy(true);
    setRightTab('ai');
    const code = files[activeFile] || '';
    const lastErr = [...consoleLogs].reverse().find(l => l.level === 'error')?.text || '';
    setAiOutput(`Running CoderX AI [${mode.toUpperCase()}] on ${activeFile}...`);
    try {
      const resp = await fetch('/api/codex/assist', {
        method: 'POST',
        headers: getUserApiHeaders(),
        body: JSON.stringify({ mode, filename: activeFile, code, error_context: lastErr }),
      });
      const data = await resp.json();

      // Open Cursor-style Diff Review modal instead of blindly overwriting!
      if (data.updated_code && data.updated_code !== code && (mode === 'fix' || mode === 'optimize')) {
        setPendingDiff({
          mode,
          filename: activeFile,
          oldCode: code,
          newCode: data.updated_code,
          analysis: data.analysis || 'Proposed refactor ready for review.',
        });
      }

      if (data.test_filename && data.test_code && mode === 'tests') {
        takeSnapshot(`Before generating ${data.test_filename}`, files);
        setFiles(prev => ({ ...prev, [data.test_filename]: data.test_code }));
        setActiveFile(data.test_filename);
      }

      setAiOutput(data.analysis || data.reply || 'Completed.');
      pushLog('sys', `AI ${mode} completed on ${activeFile}.`);
    } catch (err: any) {
      setAiOutput(`Assist error: ${err?.message || 'Network error'}`);
    } finally {
      setAiBusy(false);
    }
  }

  function acceptPendingDiff() {
    if (!pendingDiff) return;
    takeSnapshot(`Before AI ${pendingDiff.mode} (${pendingDiff.filename})`, files);
    const next = { ...files, [pendingDiff.filename]: pendingDiff.newCode };
    setFiles(next);
    setPreviewDoc(buildLiveHtmlBundle(next));
    setPreviewKey(k => k + 1);
    pushLog('sys', `Accepted AI ${pendingDiff.mode} patch on ${pendingDiff.filename}.`);
    setPendingDiff(null);
  }

  const staticIssues = useMemo(() => runStaticInspector(files), [files]);
  const activeCode = files[activeFile] || '';
  const diffRows = useMemo(() => (pendingDiff ? computeSimpleDiff(pendingDiff.oldCode, pendingDiff.newCode) : []), [pendingDiff]);
  const previewWidth = viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '100%';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Top AI Co-Architect Synthesizer Bar */}
      <section className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              CODERX ULTRA 2.0 · SYNTAX IDE, LIVE SANDBOX, CPYTHON WASM &amp; AI DIFF
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 2 }}>
              10 interactive engineering templates, monochrome syntax highlighting, Find &amp; Replace, Diff Review, and in-browser Python 3.{' '}
              <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11.5, opacity: 0.85 }}>
                [{Object.keys(files).length} files · {activeCode.split('\n').length} lines · {staticIssues.length} lint]
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              aria-label="Starter Template"
              value={activeTemplateId}
              onChange={e => {
                const found = CODERX_TEMPLATES.find(t => t.id === e.target.value);
                if (found) loadTemplate(found);
              }}
              className="select"
              style={{ padding: '6px 10px', fontSize: 12, borderRadius: 999 }}
            >
              {CODERX_TEMPLATES.map(t => (
                <option key={t.id} value={t.id}>
                  Template: {t.name}
                </option>
              ))}
            </select>

            {activeFile.endsWith('.py') && (
              <button
                type="button"
                className={pythonEngine === 'pyodide' ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '6px 11px', fontSize: 11.5 }}
                onClick={() => setPythonEngine(m => (m === 'edge' ? 'pyodide' : 'edge'))}
                title="Switch between instant Edge Python and full CPython 3 WebAssembly in-browser"
              >
                {pythonEngine === 'pyodide'
                  ? pyodideState === 'loading'
                    ? 'Loading CPython...'
                    : 'Engine: CPython WASM'
                  : 'Engine: Edge Fast'}
              </button>
            )}

            <button type="button" className="btn btn-primary" style={{ padding: '6px 14px', fontSize: 12 }} onClick={() => runWorkspace()}>
              Run (Ctrl+Enter)
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '6px 11px', fontSize: 12 }}
              onClick={() => {
                try {
                  navigator.clipboard?.writeText(activeCode);
                  pushLog('sys', `Copied ${activeFile} (${activeCode.split('\n').length} lines) to clipboard.`);
                } catch {}
              }}
            >
              Copy Code
            </button>
            <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 12 }} onClick={downloadStandaloneHtml}>
              Export HTML
            </button>
            <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 12 }} onClick={exportProjectJson}>
              Export JSON
            </button>
            <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 12 }} onClick={() => importInputRef.current?.click()}>
              Import
            </button>
            <input ref={importInputRef} type="file" accept=".json" style={{ display: 'none' }} onChange={importProjectJson} />
          </div>
        </div>

        {/* AI Prompt + Co-Architect Actions */}
        <form
          onSubmit={e => {
            e.preventDefault();
            synthesizeFromPrompt();
          }}
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 220, padding: '8px 12px', fontSize: 13, borderRadius: 10 }}
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            placeholder="Describe any app, simulation, or algorithm to synthesize (e.g., Double Pendulum Chaos Simulator)..."
          />
          <button type="submit" className="btn btn-primary" disabled={aiBusy} style={{ padding: '8px 15px', fontSize: 12 }}>
            {aiBusy ? 'Working...' : 'Synthesize App'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={aiBusy} style={{ padding: '7px 11px', fontSize: 12 }} onClick={() => runCodeAssist('explain')}>
            Explain
          </button>
          <button type="button" className="btn btn-ghost" disabled={aiBusy} style={{ padding: '7px 11px', fontSize: 12 }} onClick={() => runCodeAssist('fix')}>
            Fix (Diff)
          </button>
          <button type="button" className="btn btn-ghost" disabled={aiBusy} style={{ padding: '7px 11px', fontSize: 12 }} onClick={() => runCodeAssist('optimize')}>
            Optimize
          </button>
          <button type="button" className="btn btn-ghost" disabled={aiBusy} style={{ padding: '7px 11px', fontSize: 12 }} onClick={() => runCodeAssist('tests')}>
            Unit Tests
          </button>
        </form>
      </section>

      {/* Resizable Split IDE Workbench */}
      <div
        ref={splitContainerRef}
        style={{
          display: 'grid',
          gridTemplateColumns: `minmax(300px, ${splitPct}%) 6px minmax(300px, 1fr)`,
          gap: 6,
          height: 'calc(100vh - 245px)',
          minHeight: 540,
        }}
      >
        {/* LEFT PANE: File Tabs + Syntax Highlighted Editor */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
          {/* File Tab Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              padding: '8px 10px',
              borderBottom: '1px solid var(--ly-color-border-default)',
              background: 'var(--ly-color-surface-subtle)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              {Object.keys(files).map(fname => {
                const isActive = fname === activeFile;
                return (
                  <div
                    key={fname}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 7,
                      fontSize: 12,
                      fontFamily: 'var(--ly-font-family-mono)',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      background: isActive ? 'var(--ly-color-surface-active)' : 'transparent',
                      border: isActive ? '1px solid var(--ly-color-border-strong)' : '1px solid transparent',
                      color: isActive ? 'var(--ly-color-text-primary)' : 'var(--ly-color-text-muted)',
                    }}
                    onClick={() => setActiveFile(fname)}
                  >
                    <span>{fname}</span>
                    {Object.keys(files).length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete ${fname}`}
                        onClick={e => {
                          e.stopPropagation();
                          deleteFile(fname);
                        }}
                        style={{ background: 'none', border: 'none', color: 'inherit', opacity: 0.65, cursor: 'pointer', padding: 0, fontSize: 12 }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}

              {showNewFile ? (
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    addFile();
                  }}
                  style={{ display: 'inline-flex', gap: 4 }}
                >
                  <input
                    className="input"
                    value={newFileName}
                    onChange={e => setNewFileName(e.target.value)}
                    placeholder="utils.js"
                    style={{ width: 96, padding: '3px 7px', fontSize: 11.5 }}
                    autoFocus
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '3px 8px', fontSize: 11 }}>
                    Add
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '3px 9px', fontSize: 11.5 }}
                  onClick={() => setShowNewFile(true)}
                >
                  + File
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input type="checkbox" checked={autoRun} onChange={e => setAutoRun(e.target.checked)} />
                Auto
              </label>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '2px 7px', fontSize: 11 }}
                onClick={() => setFontSize(s => (s >= 16 ? 12 : s + 1))}
                title="Cycle editor font size"
              >
                {fontSize}px
              </button>
              {snapshots.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '2px 8px', fontSize: 11 }}
                  onClick={() => {
                    const snap = snapshots[0];
                    setFiles(snap.files);
                    setActiveFile(Object.keys(snap.files)[0]);
                    setPreviewDoc(buildLiveHtmlBundle(snap.files));
                    setPreviewKey(k => k + 1);
                    setSnapshots(prev => prev.slice(1));
                    pushLog('sys', `Rolled back to snapshot: ${snap.label} (${snap.time})`);
                  }}
                >
                  Undo ({snapshots.length})
                </button>
              )}
            </div>
          </div>

          <MonochromeCodeEditor
            filename={activeFile}
            value={activeCode}
            fontSize={fontSize}
            onRun={() => runWorkspace()}
            onChange={nextVal => setFiles(prev => ({ ...prev, [activeFile]: nextVal }))}
          />
        </section>

        {/* RESIZE HANDLE */}
        <div
          role="separator"
          aria-orientation="vertical"
          title="Drag to resize editor and preview"
          onMouseDown={() => setDraggingSplit(true)}
          style={{
            cursor: 'col-resize',
            borderRadius: 4,
            background: draggingSplit ? 'var(--ly-color-border-strong)' : 'transparent',
            transition: 'background 0.15s',
          }}
        />

        {/* RIGHT PANE: Preview / Console / AI Output / Security Audit */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 10px',
              borderBottom: '1px solid var(--ly-color-border-default)',
              background: 'var(--ly-color-surface-subtle)',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {(
                [
                  ['preview', 'Live Preview'],
                  ['quests', `Quests (${solvedIds.length}/${CODERX_CHALLENGES.length})`],
                  ['console', `Console (${consoleLogs.length})`],
                  ['ai', 'AI Co-Architect'],
                  ['audit', `Audit (${staticIssues.length})`],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  className={rightTab === tab ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                  onClick={() => setRightTab(tab)}
                >
                  {label}
                </button>
              ))}
            </div>

            {rightTab === 'preview' && (
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                {(['desktop', 'tablet', 'mobile'] as const).map(vp => (
                  <button
                    key={vp}
                    type="button"
                    className={viewport === vp ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ padding: '3px 8px', fontSize: 11, textTransform: 'capitalize' }}
                    onClick={() => setViewport(vp)}
                  >
                    {vp}
                  </button>
                ))}
                {lastRunMs > 0 && (
                  <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', marginLeft: 4 }}>
                    {lastRunMs}ms
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Pane Content */}
          {rightTab === 'preview' && (
            <div
              style={{
                flex: 1,
                background: '#050507',
                display: 'flex',
                justifyContent: 'center',
                overflow: 'auto',
                padding: viewport === 'desktop' ? 0 : 14,
              }}
            >
              <iframe
                key={previewKey}
                title="CoderX Live Sandbox Preview"
                sandbox="allow-scripts allow-forms allow-modals"
                srcDoc={previewDoc}
                style={{
                  width: previewWidth,
                  maxWidth: '100%',
                  height: '100%',
                  border: viewport === 'desktop' ? 'none' : '1px solid var(--ly-color-border-strong)',
                  borderRadius: viewport === 'desktop' ? 0 : 12,
                  background: '#09090b',
                }}
              />
            </div>
          )}

          {rightTab === 'quests' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  GUIDED CODING QUESTS · LIVE AUTO-GRADER
                </div>
                <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11 }}>
                  Solved {solvedIds.length}/{CODERX_CHALLENGES.length}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {CODERX_CHALLENGES.map(ch => {
                  const isCur = activeChallenge.id === ch.id;
                  const isSolved = solvedIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={isCur ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                      onClick={() => loadChallenge(ch)}
                    >
                      {isSolved ? '[DONE] ' : ''}{ch.title}
                    </button>
                  );
                })}
              </div>

              <div style={{ padding: 14, borderRadius: 11, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 15 }}>{activeChallenge.title}</strong>
                  <span style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {activeChallenge.difficulty} · {activeChallenge.topic} · +{activeChallenge.xp} XP
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
                  {activeChallenge.description}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  <button type="button" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={runChallengeTests}>
                    Run Automated Tests
                  </button>
                  <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => loadChallenge(activeChallenge)}>
                    Load Starter Code
                  </button>
                  <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setShowHint(h => !h)}>
                    {showHint ? 'Hide Hint' : 'Show Hint'}
                  </button>
                </div>
                {showHint && (
                  <div style={{ padding: '9px 11px', borderRadius: 8, border: '1px solid var(--ly-color-border-default)', fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                    <strong>Hint:</strong> {activeChallenge.hint}
                  </div>
                )}
              </div>

              {challengeResult && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>
                    RESULT: {challengeResult.passedCount} / {challengeResult.totalCount} TESTS PASSED {challengeResult.allPassed ? `· +${activeChallenge.xp} XP EARNED` : ''}
                  </div>
                  {challengeResult.cases.map((tc, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: tc.passed ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
                        background: 'var(--ly-color-surface-inset)',
                        fontFamily: 'var(--ly-font-family-mono)',
                        fontSize: 11.5,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>{tc.label}</span>
                        <span>{tc.passed ? 'PASS' : 'FAIL'}</span>
                      </div>
                      <div style={{ opacity: 0.72, marginTop: 3 }}>
                        Expected: {tc.expected} · Actual: {tc.actual}
                        {tc.error ? ` (${tc.error})` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {rightTab === 'console' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid var(--ly-color-border-default)', fontSize: 11.5 }}>
                <span style={{ color: 'var(--ly-color-text-muted)' }}>Live Runtime &amp; Python Stdout</span>
                <button type="button" className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => setConsoleLogs([])}>
                  Clear
                </button>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: 12, fontFamily: 'var(--ly-font-family-mono)', fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {consoleLogs.length === 0 ? (
                  <div style={{ color: 'var(--ly-color-text-muted)' }}>No output yet. Click Run (Ctrl+Enter) to execute.</div>
                ) : (
                  consoleLogs.map(entry => (
                    <div
                      key={entry.id}
                      style={{
                        padding: '6px 9px',
                        borderRadius: 7,
                        background: 'var(--ly-color-surface-inset)',
                        border: entry.level === 'error' ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
                        whiteSpace: 'pre-wrap',
                        lineHeight: 1.55,
                      }}
                    >
                      <span style={{ opacity: 0.5, marginRight: 8 }}>[{entry.time}]</span>
                      <span style={{ fontWeight: 700, marginRight: 8, textTransform: 'uppercase', fontSize: 10.5 }}>{entry.level}</span>
                      <span>{entry.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {rightTab === 'ai' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                AI CO-ARCHITECT REPORT
              </div>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--ly-font-family-sans)',
                  fontSize: 13.5,
                  lineHeight: 1.65,
                  color: 'var(--ly-color-text-primary)',
                }}
              >
                {aiOutput}
              </pre>
            </div>
          )}

          {rightTab === 'audit' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                REAL-TIME STATIC SECURITY &amp; QUALITY AUDIT
              </div>
              {staticIssues.length === 0 ? (
                <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-default)', fontSize: 13, color: 'var(--ly-color-text-secondary)' }}>
                  0 security or quality warnings detected across {Object.keys(files).length} workspace file(s).
                </div>
              ) : (
                staticIssues.map((iss, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 9,
                      border: '1px solid var(--ly-color-border-default)',
                      background: 'var(--ly-color-surface-inset)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--ly-font-family-mono)' }}>
                      <strong>{iss.severity}</strong>
                      <span style={{ color: 'var(--ly-color-text-muted)' }}>
                        {iss.file}:{iss.line}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>{iss.message}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </div>

      {/* Cursor-Style AI Diff Review Modal */}
      {pendingDiff && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.78)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="card"
            style={{
              width: 'min(860px, 96vw)',
              maxHeight: '86vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              padding: 0,
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--ly-color-border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                  AI DIFF REVIEW · {pendingDiff.mode.toUpperCase()}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{pendingDiff.filename}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-ghost" style={{ padding: '6px 14px', fontSize: 12 }} onClick={() => setPendingDiff(null)}>
                  Reject
                </button>
                <button type="button" className="btn btn-primary" style={{ padding: '6px 14px', fontSize: 12 }} onClick={acceptPendingDiff}>
                  Accept Patch
                </button>
              </div>
            </div>
            <div style={{ padding: '10px 18px', borderBottom: '1px solid var(--ly-color-border-default)', fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
              {pendingDiff.analysis}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 12, fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, lineHeight: 1.55, background: 'var(--ly-color-surface-inset)' }}>
              {diffRows.map((row, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '1px 8px',
                    whiteSpace: 'pre',
                    background:
                      row.type === 'add'
                        ? 'var(--ly-color-surface-active)'
                        : row.type === 'del'
                        ? 'var(--ly-color-surface-subtle)'
                        : 'transparent',
                    opacity: row.type === 'del' ? 0.55 : 1,
                    textDecoration: row.type === 'del' ? 'line-through' : 'none',
                  }}
                >
                  <span style={{ display: 'inline-block', width: 16, fontWeight: 700 }}>
                    {row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' '}
                  </span>
                  {row.line}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
