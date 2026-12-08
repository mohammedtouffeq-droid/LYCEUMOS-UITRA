'use client';

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {CODERX_TEMPLATES, type CoderXTemplate} from '../../lib/coderxTemplates';

type RightTab = 'preview' | 'console' | 'ai' | 'inspect';
type ViewportSize = 'desktop' | 'tablet' | 'mobile';

interface ConsoleEntry {
  id: number;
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

const STORAGE_KEY = 'lyceum_coderx_ultra_v26';

function detectLang(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (ext === 'html' || ext === 'htm') return 'HTML';
  if (ext === 'css') return 'CSS';
  if (ext === 'js' || ext === 'mjs') return 'JS';
  if (ext === 'ts' || ext === 'tsx') return 'TS';
  if (ext === 'py') return 'PY';
  if (ext === 'json') return 'JSON';
  if (ext === 'md') return 'MD';
  return 'TXT';
}

function buildLiveHtmlBundle(files: Record<string, string>): string {
  const htmlFile = files['index.html'] || Object.entries(files).find(([k]) => k.endsWith('.html'))?.[1];
  const cssCombined = Object.entries(files)
    .filter(([k]) => k.endsWith('.css'))
    .map(([, v]) => v)
    .join('\n\n');
  const jsCombined = Object.entries(files)
    .filter(([k]) => k.endsWith('.js'))
    .map(([, v]) => v)
    .join('\n\n');

  const bridgeScript = `<script>
(function(){
  function send(level, args){
    try {
      var text = Array.prototype.slice.call(args).map(function(a){
        if (typeof a === 'object') { try { return JSON.stringify(a); } catch(_) { return String(a); } }
        return String(a);
      }).join(' ');
      window.parent.postMessage({ __coderx_console: true, level: level, text: text }, '*');
    } catch(_) {}
  }
  ['log','warn','error'].forEach(function(lv){
    var orig = console[lv];
    console[lv] = function(){ send(lv, arguments); if(orig) orig.apply(console, arguments); };
  });
  window.addEventListener('error', function(e){
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
})();
</script>`;

  if (!htmlFile) {
    return `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#09090b;color:#f4f4f5;font-family:Inter,system-ui,sans-serif;}</style></head><body>${bridgeScript}<p style="opacity:.7">No index.html in this workspace. Run Python or JS files via the Run button to view Console output.</p></body></html>`;
  }

  let doc = htmlFile;
  doc = doc.replace(/<link[^>]+href=["'][^"']+\.css["'][^>]*>/gi, '');
  doc = doc.replace(/<script[^>]+src=["'][^"']+\.js["'][^>]*><\/script>/gi, '');

  const headInject = `${bridgeScript}${cssCombined ? `<style>${cssCombined}</style>` : ''}`;
  if (/<\/head>/i.test(doc)) {
    doc = doc.replace(/<\/head>/i, `${headInject}</head>`);
  } else {
    doc = headInject + doc;
  }

  if (jsCombined) {
    const scriptTag = `<script>${jsCombined}</script>`;
    if (/<\/body>/i.test(doc)) {
      doc = doc.replace(/<\/body>/i, `${scriptTag}</body>`);
    } else {
      doc = doc + scriptTag;
    }
  }
  return doc;
}

function runStaticInspector(files: Record<string, string>): Array<{file: string; severity: string; message: string}> {
  const issues: Array<{file: string; severity: string; message: string}> = [];
  for (const [name, content] of Object.entries(files)) {
    if (/\beval\s*\(/.test(content)) {
      issues.push({file: name, severity: 'HIGH', message: 'Avoid eval(); use safe parsers or structured expressions.'});
    }
    if (/document\.write\s*\(/.test(content)) {
      issues.push({file: name, severity: 'MED', message: 'document.write() can break rendering; prefer DOM APIs.'});
    }
    if (/while\s*\(\s*true\s*\)/.test(content) && !/\bbreak\b/.test(content)) {
      issues.push({file: name, severity: 'HIGH', message: 'Potential infinite while(true) loop without break.'});
    }
    if (name.endsWith('.html') && !/<!doctype\s+html>/i.test(content)) {
      issues.push({file: name, severity: 'LOW', message: 'Missing <!DOCTYPE html> declaration.'});
    }
    if (name.endsWith('.json')) {
      try {
        JSON.parse(content);
      } catch (e: any) {
        issues.push({file: name, severity: 'HIGH', message: `Invalid JSON: ${e?.message || 'syntax error'}`});
      }
    }
  }
  return issues;
}

export default function CoderXUltraPage() {
  const [files, setFiles] = useState<Record<string, string>>(CODERX_TEMPLATES[0].files);
  const [activeFile, setActiveFile] = useState<string>(CODERX_TEMPLATES[0].entryFile);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(CODERX_TEMPLATES[0].id);
  const [rightTab, setRightTab] = useState<RightTab>('preview');
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [autoRun, setAutoRun] = useState<boolean>(true);
  const [previewKey, setPreviewKey] = useState<number>(1);
  const [previewDoc, setPreviewDoc] = useState<string>(() => buildLiveHtmlBundle(CODERX_TEMPLATES[0].files));
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [newFileName, setNewFileName] = useState<string>('');
  const [showNewFile, setShowNewFile] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(13);

  // AI Co-Architect state
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [aiOutput, setAiOutput] = useState<string>(
    'CoderX Ultra Co-Architect ready. Describe any interactive app, simulation, calculator, game, or algorithm above — or select Explain / Fix Bugs / Optimize / Unit Tests on your current file.'
  );
  const [lastRunMs, setLastRunMs] = useState<number | null>(null);
  const logIdRef = useRef(1);

  const pushLog = useCallback((level: ConsoleEntry['level'], text: string) => {
    const now = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit'});
    setConsoleLogs(prev => [...prev.slice(-120), {id: logIdRef.current++, level, text, time: now}]);
  }, []);

  // Load saved workspace on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.files && Object.keys(parsed.files).length > 0) {
          setFiles(parsed.files);
          const first = parsed.activeFile && parsed.files[parsed.activeFile] ? parsed.activeFile : Object.keys(parsed.files)[0];
          setActiveFile(first);
          setPreviewDoc(buildLiveHtmlBundle(parsed.files));
        }
      }
    } catch {}
  }, []);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({files, activeFile, updatedAt: Date.now()}));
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

  const takeSnapshot = useCallback((label: string, currentFiles: Record<string, string>) => {
    const snap: Snapshot = {
      id: `snap_${Date.now()}`,
      label,
      time: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
      files: {...currentFiles},
    };
    setSnapshots(prev => [snap, ...prev].slice(0, 12));
  }, []);

  const runWorkspace = useCallback(
    async (overrideFiles?: Record<string, string>) => {
      const targetFiles = overrideFiles || files;
      const t0 = performance.now();
      const hasHtml = Boolean(targetFiles['index.html'] || Object.keys(targetFiles).some(k => k.endsWith('.html')));

      if (activeFile.endsWith('.py') || (!hasHtml && Object.keys(targetFiles).some(k => k.endsWith('.py')))) {
        const pyName = activeFile.endsWith('.py') ? activeFile : Object.keys(targetFiles).find(k => k.endsWith('.py'))!;
        const pyCode = targetFiles[pyName] || '';
        setRightTab('console');
        pushLog('sys', `Running Python (${pyName})...`);
        try {
          const resp = await fetch('/api/codex/run', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({language: 'python', filename: pyName, code: pyCode}),
          });
          const data = await resp.json();
          const dt = Math.round(performance.now() - t0);
          setLastRunMs(dt);
          if (data.stdout) pushLog('log', String(data.stdout));
          if (data.stderr) pushLog('error', String(data.stderr));
          if (!data.stdout && !data.stderr) pushLog('sys', `Finished (${dt}ms) with no stdout.`);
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
      if (rightTab !== 'preview') setRightTab('preview');
    },
    [files, activeFile, pushLog, rightTab]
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

  // Ctrl+Enter to run
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runWorkspace();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [runWorkspace]);

  function loadTemplate(tpl: CoderXTemplate) {
    takeSnapshot(`Before ${tpl.name}`, files);
    setFiles({...tpl.files});
    setActiveFile(tpl.entryFile);
    setActiveTemplateId(tpl.id);
    setConsoleLogs([]);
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
      setFiles(prev => ({...prev, [clean]: clean.endsWith('.py') ? '# New Python module\nprint("Ready")\n' : ''}));
    }
    setActiveFile(clean);
    setNewFileName('');
    setShowNewFile(false);
  }

  function deleteFile(name: string) {
    const keys = Object.keys(files);
    if (keys.length <= 1) return;
    takeSnapshot(`Before deleting ${name}`, files);
    const next = {...files};
    delete next[name];
    setFiles(next);
    if (activeFile === name) setActiveFile(Object.keys(next)[0]);
  }

  function downloadStandaloneHtml() {
    const html = buildLiveHtmlBundle(files);
    const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-coderx-${activeTemplateId}.html`;
    a.click();
    URL.revokeObjectURL(url);
    pushLog('sys', 'Exported standalone self-contained HTML bundle.');
  }

  function getUserApiHeaders(): Record<string, string> {
    const h: Record<string, string> = {'Content-Type': 'application/json'};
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
        body: JSON.stringify({prompt, current_files: files}),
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
        body: JSON.stringify({mode, filename: activeFile, code, error_context: lastErr}),
      });
      const data = await resp.json();
      if (data.updated_code && (mode === 'fix' || mode === 'optimize')) {
        takeSnapshot(`Before AI ${mode} (${activeFile})`, files);
        const next = {...files, [activeFile]: data.updated_code};
        setFiles(next);
        setPreviewDoc(buildLiveHtmlBundle(next));
        setPreviewKey(k => k + 1);
      }
      if (data.test_filename && data.test_code && mode === 'tests') {
        takeSnapshot(`Before generating ${data.test_filename}`, files);
        setFiles(prev => ({...prev, [data.test_filename]: data.test_code}));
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

  const staticIssues = useMemo(() => runStaticInspector(files), [files]);
  const activeCode = files[activeFile] || '';
  const lineCount = activeCode.split('\n').length;

  const previewWidth = viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '100%';

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      {/* Top AI Co-Architect Synthesizer Bar */}
      <section
        className="card"
        style={{
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10}}>
          <div>
            <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
              CODERX ULTRA IDE · LIVE SANDBOX &amp; AI CO-ARCHITECT
            </div>
            <div style={{fontSize: 13, color: 'var(--ly-color-text-secondary)', marginTop: 2}}>
              Multi-file IDE with live preview, console capture, 1-click rollback, static security audit, and AI synthesis.
            </div>
          </div>
          <div style={{display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center'}}>
            <select
              aria-label="Starter Template"
              value={activeTemplateId}
              onChange={e => {
                const found = CODERX_TEMPLATES.find(t => t.id === e.target.value);
                if (found) loadTemplate(found);
              }}
              className="select"
              style={{width: 'auto', padding: '6px 12px', fontSize: 12, borderRadius: 999}}
            >
              {CODERX_TEMPLATES.map(t => (
                <option key={t.id} value={t.id}>
                  Template: {t.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-ghost" style={{padding: '6px 12px', fontSize: 12}} onClick={downloadStandaloneHtml}>
              Export HTML
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{padding: '6px 15px', fontSize: 12}}
              onClick={() => runWorkspace()}
            >
              Run (Ctrl+Enter)
            </button>
          </div>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            synthesizeFromPrompt();
          }}
          style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}
        >
          <input
            type="text"
            className="input"
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            placeholder="Describe any app, physics sim, calculator, visualizer, or Python script to generate..."
            style={{flex: 1, minWidth: 240, padding: '9px 13px', fontSize: 13}}
          />
          <button type="submit" disabled={aiBusy} className="btn btn-primary" style={{padding: '8px 16px', fontSize: 12.5}}>
            {aiBusy ? 'Building...' : 'Synthesize App'}
          </button>
          <button type="button" disabled={aiBusy} className="btn btn-ghost" style={{padding: '8px 12px', fontSize: 12}} onClick={() => runCodeAssist('explain')}>
            Explain
          </button>
          <button type="button" disabled={aiBusy} className="btn btn-ghost" style={{padding: '8px 12px', fontSize: 12}} onClick={() => runCodeAssist('fix')}>
            Fix Bugs
          </button>
          <button type="button" disabled={aiBusy} className="btn btn-ghost" style={{padding: '8px 12px', fontSize: 12}} onClick={() => runCodeAssist('optimize')}>
            Optimize
          </button>
          <button type="button" disabled={aiBusy} className="btn btn-ghost" style={{padding: '8px 12px', fontSize: 12}} onClick={() => runCodeAssist('tests')}>
            Unit Tests
          </button>
        </form>
      </section>

      {/* Main Split IDE Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(300px, 1fr) minmax(300px, 1fr)',
          gap: 14,
          minHeight: '68vh',
        }}
      >
        {/* Left Pane: File Explorer + Code Editor */}
        <section
          className="card"
          style={{
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minHeight: 540,
          }}
        >
          {/* File Tabs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '8px 10px',
              borderBottom: '1px solid var(--ly-color-border-default)',
              background: 'var(--ly-color-bg-subtle)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center'}}>
              {Object.keys(files).map(fname => {
                const isAct = fname === activeFile;
                return (
                  <div
                    key={fname}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 10px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontFamily: 'var(--ly-font-family-mono)',
                      cursor: 'pointer',
                      background: isAct ? 'var(--ly-color-surface-active)' : 'transparent',
                      border: isAct ? '1px solid var(--ly-color-border-strong)' : '1px solid transparent',
                      color: isAct ? 'var(--ly-color-text-primary)' : 'var(--ly-color-text-muted)',
                    }}
                    onClick={() => setActiveFile(fname)}
                  >
                    <span style={{fontSize: 9.5, opacity: 0.65}}>{detectLang(fname)}</span>
                    <span>{fname}</span>
                    {Object.keys(files).length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete ${fname}`}
                        onClick={e => {
                          e.stopPropagation();
                          deleteFile(fname);
                        }}
                        style={{background: 'transparent', border: 0, color: 'inherit', opacity: 0.55, cursor: 'pointer', padding: '0 2px'}}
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
                  style={{display: 'inline-flex', gap: 4}}
                >
                  <input
                    autoFocus
                    value={newFileName}
                    onChange={e => setNewFileName(e.target.value)}
                    placeholder="utils.js"
                    className="input"
                    style={{width: 110, padding: '3px 8px', fontSize: 11.5}}
                  />
                  <button type="submit" className="btn btn-primary" style={{padding: '3px 9px', fontSize: 11}}>
                    Add
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{padding: '4px 9px', fontSize: 11.5}}
                  onClick={() => setShowNewFile(true)}
                >
                  + File
                </button>
              )}
            </div>

            <div style={{display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--ly-color-text-muted)'}}>
              <span>{lineCount}L</span>
              <button
                type="button"
                className="btn btn-ghost"
                style={{padding: '2px 7px', fontSize: 11}}
                onClick={() => setFontSize(s => (s >= 16 ? 12 : s + 1))}
                title="Cycle Editor Font Size"
              >
                {fontSize}px
              </button>
              {snapshots.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{padding: '2px 8px', fontSize: 11}}
                  onClick={() => {
                    const last = snapshots[0];
                    setFiles({...last.files});
                    setSnapshots(prev => prev.slice(1));
                    pushLog('sys', `Rolled back to snapshot: ${last.label} (${last.time})`);
                  }}
                  title={`Undo to: ${snapshots[0].label}`}
                >
                  Rollback ({snapshots.length})
                </button>
              )}
            </div>
          </div>

          {/* Code Editor Surface */}
          <div style={{flex: 1, display: 'flex', overflow: 'hidden', background: 'var(--ly-color-surface-inset)'}}>
            <pre
              aria-hidden="true"
              style={{
                margin: 0,
                padding: '14px 10px 14px 12px',
                fontFamily: 'var(--ly-font-family-mono)',
                fontSize,
                lineHeight: 1.6,
                color: 'var(--ly-color-text-muted)',
                opacity: 0.45,
                textAlign: 'right',
                userSelect: 'none',
                borderRight: '1px solid var(--ly-color-border-subtle)',
                overflow: 'hidden',
                minWidth: 42,
              }}
            >
              {Array.from({length: lineCount}, (_, i) => i + 1).join('\n')}
            </pre>
            <textarea
              aria-label={`Code editor for ${activeFile}`}
              value={activeCode}
              onChange={e => setFiles(prev => ({...prev, [activeFile]: e.target.value}))}
              spellCheck={false}
              style={{
                flex: 1,
                width: '100%',
                minHeight: 460,
                padding: 14,
                border: 0,
                outline: 'none',
                resize: 'none',
                background: 'transparent',
                color: 'var(--ly-color-text-primary)',
                fontFamily: 'var(--ly-font-family-mono)',
                fontSize,
                lineHeight: 1.6,
                tabSize: 2,
              }}
            />
          </div>
        </section>

        {/* Right Pane: Live Preview / Console / AI Co-Architect / Static Inspector */}
        <section
          className="card"
          style={{
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minHeight: 540,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '8px 12px',
              borderBottom: '1px solid var(--ly-color-border-default)',
              background: 'var(--ly-color-bg-subtle)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{display: 'flex', gap: 4}}>
              {(
                [
                  ['preview', 'Live Preview'],
                  ['console', `Console (${consoleLogs.length})`],
                  ['ai', 'AI Architect'],
                  ['inspect', `Audit (${staticIssues.length})`],
                ] as Array<[RightTab, string]>
              ).map(([tid, label]) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setRightTab(tid)}
                  className={rightTab === tid ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{padding: '4px 11px', fontSize: 11.5}}
                >
                  {label}
                </button>
              ))}
            </div>

            {rightTab === 'preview' && (
              <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                {(['desktop', 'tablet', 'mobile'] as ViewportSize[]).map(vp => (
                  <button
                    key={vp}
                    type="button"
                    className={viewport === vp ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{padding: '2px 8px', fontSize: 10.5, textTransform: 'capitalize'}}
                    onClick={() => setViewport(vp)}
                  >
                    {vp}
                  </button>
                ))}
                <label style={{display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--ly-color-text-muted)', cursor: 'pointer'}}>
                  <input type="checkbox" checked={autoRun} onChange={e => setAutoRun(e.target.checked)} />
                  Auto
                </label>
              </div>
            )}
          </div>

          <div style={{flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--ly-color-surface-inset)'}}>
            {rightTab === 'preview' && (
              <div style={{flex: 1, display: 'flex', justifyContent: 'center', overflow: 'auto', padding: viewport === 'desktop' ? 0 : 14}}>
                <iframe
                  key={previewKey}
                  title="CoderX Live Preview"
                  sandbox="allow-scripts allow-modals allow-forms"
                  srcDoc={previewDoc}
                  style={{
                    width: previewWidth,
                    height: '100%',
                    minHeight: 470,
                    border: viewport === 'desktop' ? '0' : '1px solid var(--ly-color-border-strong)',
                    borderRadius: viewport === 'desktop' ? 0 : 12,
                    background: '#09090b',
                  }}
                />
              </div>
            )}

            {rightTab === 'console' && (
              <div style={{flex: 1, display: 'flex', flexDirection: 'column', padding: 14, gap: 8, overflowY: 'auto'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span style={{fontSize: 11.5, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)'}}>
                    LIVE RUNTIME STDOUT / STDERR {lastRunMs !== null ? `· Last run ${lastRunMs}ms` : ''}
                  </span>
                  <button type="button" className="btn btn-ghost" style={{padding: '3px 10px', fontSize: 11}} onClick={() => setConsoleLogs([])}>
                    Clear
                  </button>
                </div>
                {consoleLogs.length === 0 ? (
                  <div style={{fontSize: 12.5, color: 'var(--ly-color-text-muted)', padding: '20px 0'}}>
                    No output yet. Press Run (Ctrl+Enter) to execute your workspace.
                  </div>
                ) : (
                  consoleLogs.map(entry => (
                    <div
                      key={entry.id}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--ly-color-border-subtle)',
                        background: entry.level === 'error' ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-default)',
                        fontFamily: 'var(--ly-font-family-mono)',
                        fontSize: 12,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      <span style={{opacity: 0.5, marginRight: 8}}>[{entry.time}]</span>
                      <span style={{fontWeight: 700, marginRight: 8, textTransform: 'uppercase', fontSize: 10.5}}>{entry.level}</span>
                      <span>{entry.text}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {rightTab === 'ai' && (
              <div style={{flex: 1, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
                  CODERX AI CO-ARCHITECT OUTPUT
                </div>
                <pre
                  style={{
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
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

            {rightTab === 'inspect' && (
              <div style={{flex: 1, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10}}>
                <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
                  STATIC SECURITY &amp; QUALITY AUDIT
                </div>
                {staticIssues.length === 0 ? (
                  <div className="card" style={{padding: 16, fontSize: 13}}>
                    0 issues found across {Object.keys(files).length} workspace file(s). Clean syntax, no unsafe eval(), no infinite loops.
                  </div>
                ) : (
                  staticIssues.map((iss, idx) => (
                    <div key={idx} className="card" style={{padding: 12, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center'}}>
                      <div>
                        <div style={{fontSize: 12, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700}}>{iss.file}</div>
                        <div style={{fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 3}}>{iss.message}</div>
                      </div>
                      <span className="badge">{iss.severity}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
