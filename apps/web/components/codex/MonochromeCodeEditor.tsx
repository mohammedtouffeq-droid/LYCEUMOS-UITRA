'use client';

import React, { useMemo, useRef, useState } from 'react';

interface MonochromeCodeEditorProps {
  filename: string;
  value: string;
  onChange: (next: string) => void;
  fontSize?: number;
  onRun?: () => void;
}

const JS_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'switch', 'case', 'break', 'continue', 'class', 'new', 'this', 'import', 'export',
  'from', 'default', 'async', 'await', 'try', 'catch', 'finally', 'throw', 'typeof',
  'true', 'false', 'null', 'undefined', 'of', 'in',
]);

const PY_KEYWORDS = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and',
  'or', 'import', 'from', 'as', 'with', 'try', 'except', 'finally', 'raise', 'pass',
  'break', 'continue', 'lambda', 'yield', 'True', 'False', 'None', 'print', 'range', 'len',
]);

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightLine(line: string, lang: 'js' | 'py' | 'css' | 'html' | 'md'): string {
  if (!line) return ' ';
  const esc = escapeHtml(line);

  if (lang === 'py') {
    const commentIdx = esc.indexOf('#');
    const codePart = commentIdx >= 0 ? esc.slice(0, commentIdx) : esc;
    const commentPart = commentIdx >= 0 ? `<span class="cx-tok-comment">${esc.slice(commentIdx)}</span>` : '';
    const highlighted = codePart.replace(
      /(&quot;[^&]*?&quot;|"[^"]*?"|'[^']*?'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g,
      tok => {
        if (tok.startsWith('"') || tok.startsWith("'")) return `<span class="cx-tok-string">${tok}</span>`;
        if (/^\d/.test(tok)) return `<span class="cx-tok-num">${tok}</span>`;
        if (PY_KEYWORDS.has(tok)) return `<span class="cx-tok-kw">${tok}</span>`;
        return tok;
      }
    );
    return highlighted + commentPart;
  }

  if (lang === 'js') {
    const commentIdx = esc.indexOf('//');
    const codePart = commentIdx >= 0 ? esc.slice(0, commentIdx) : esc;
    const commentPart = commentIdx >= 0 ? `<span class="cx-tok-comment">${esc.slice(commentIdx)}</span>` : '';
    const highlighted = codePart.replace(
      /("[^"]*?"|'[^']*?'|`[^`]*?`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g,
      tok => {
        if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) return `<span class="cx-tok-string">${tok}</span>`;
        if (/^\d/.test(tok)) return `<span class="cx-tok-num">${tok}</span>`;
        if (JS_KEYWORDS.has(tok)) return `<span class="cx-tok-kw">${tok}</span>`;
        return tok;
      }
    );
    return highlighted + commentPart;
  }

  if (lang === 'html') {
    return esc.replace(
      /(&lt;\/?[a-zA-Z0-9-]+|\/?&gt;|"[^"]*?")/g,
      tok => {
        if (tok.startsWith('"')) return `<span class="cx-tok-string">${tok}</span>`;
        return `<span class="cx-tok-kw">${tok}</span>`;
      }
    );
  }

  if (lang === 'css') {
    return esc.replace(
      /(\/\*.*?\*\/|#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms)?\b|[a-z-]+(?=\s*:))/g,
      tok => {
        if (tok.startsWith('/*')) return `<span class="cx-tok-comment">${tok}</span>`;
        if (tok.startsWith('#') || /^\d/.test(tok)) return `<span class="cx-tok-num">${tok}</span>`;
        return `<span class="cx-tok-kw">${tok}</span>`;
      }
    );
  }

  if (esc.startsWith('#')) return `<span class="cx-tok-kw">${esc}</span>`;
  return esc;
}

export function MonochromeCodeEditor({
  filename,
  value,
  onChange,
  fontSize = 13,
  onRun,
}: MonochromeCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [showFind, setShowFind] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');

  const lang = useMemo<'js' | 'py' | 'css' | 'html' | 'md'>(() => {
    if (filename.endsWith('.py')) return 'py';
    if (filename.endsWith('.html')) return 'html';
    if (filename.endsWith('.css')) return 'css';
    if (filename.endsWith('.md')) return 'md';
    return 'js';
  }, [filename]);

  const lines = useMemo(() => value.split('\n'), [value]);

  const highlightedHtml = useMemo(() => {
    return lines.map(l => highlightLine(l, lang)).join('\n') + '\n';
  }, [lines, lang]);

  const matchCount = useMemo(() => {
    if (!findQuery) return 0;
    const lower = value.toLowerCase();
    const needle = findQuery.toLowerCase();
    let count = 0;
    let pos = 0;
    while ((pos = lower.indexOf(needle, pos)) !== -1) {
      count++;
      pos += needle.length;
    }
    return count;
  }, [value, findQuery]);

  function syncScroll() {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  }

  function updateCursor() {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart || 0;
    const before = value.slice(0, pos);
    const line = before.split('\n').length;
    const col = pos - before.lastIndexOf('\n');
    setCursor({ line, col });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    // Ctrl+F -> Toggle Find & Replace
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setShowFind(v => !v);
      return;
    }

    // Ctrl+Enter -> Run Workspace
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onRun) {
      e.preventDefault();
      onRun();
      return;
    }

    // Ctrl+/ -> Toggle Comment
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
      e.preventDefault();
      const prefix = lang === 'py' ? '# ' : '// ';
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const lineEndIdx = value.indexOf('\n', end);
      const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
      const selectedBlock = value.slice(lineStart, lineEnd);
      const blockLines = selectedBlock.split('\n');
      const allCommented = blockLines.every(l => l.trimStart().startsWith(prefix.trim()));
      const toggled = blockLines
        .map(l => {
          if (allCommented) {
            return l.replace(new RegExp(`^(\\s*)${prefix.trim().replace('/', '\\/')}\\s?`), '$1');
          }
          return `${prefix}${l}`;
        })
        .join('\n');
      const next = value.slice(0, lineStart) + toggled + value.slice(lineEnd);
      onChange(next);
      return;
    }

    // Tab / Shift+Tab indentation
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (value.slice(lineStart, lineStart + 2) === '  ') {
          const next = value.slice(0, lineStart) + value.slice(lineStart + 2);
          onChange(next);
          requestAnimationFrame(() => {
            ta.selectionStart = Math.max(lineStart, start - 2);
            ta.selectionEnd = Math.max(lineStart, end - 2);
          });
        }
      } else {
        const next = value.slice(0, start) + '  ' + value.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
          ta.selectionStart = ta.selectionEnd = start + 2;
        });
      }
      return;
    }

    // Auto-close brackets & quotes
    const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
    if (pairs[e.key] && start === end) {
      e.preventDefault();
      const close = pairs[e.key];
      const next = value.slice(0, start) + e.key + close + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 1;
      });
    }
  }

  function replaceAll() {
    if (!findQuery) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const next = value.replace(new RegExp(escaped, 'gi'), replaceText);
    onChange(next);
  }

  const lineHeight = Math.round(fontSize * 1.6);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, position: 'relative' }}>
      {showFind && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 10px',
            borderBottom: '1px solid var(--ly-color-border-default)',
            background: 'var(--ly-color-surface-subtle)',
            flexWrap: 'wrap',
          }}
        >
          <input
            className="input"
            value={findQuery}
            onChange={e => setFindQuery(e.target.value)}
            placeholder="Find..."
            style={{ width: 150, padding: '4px 8px', fontSize: 12 }}
            autoFocus
          />
          <input
            className="input"
            value={replaceText}
            onChange={e => setReplaceText(e.target.value)}
            placeholder="Replace with..."
            style={{ width: 150, padding: '4px 8px', fontSize: 12 }}
          />
          <span style={{ fontSize: 11, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
            {matchCount} match{matchCount === 1 ? '' : 'es'}
          </span>
          <button type="button" className="btn btn-primary" style={{ padding: '4px 10px', fontSize: 11 }} onClick={replaceAll}>
            Replace All
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '4px 8px', fontSize: 11, marginLeft: 'auto' }}
            onClick={() => setShowFind(false)}
          >
            Close
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          style={{
            width: 46,
            padding: '12px 8px 12px 4px',
            textAlign: 'right',
            fontFamily: 'var(--ly-font-family-mono)',
            fontSize,
            lineHeight: `${lineHeight}px`,
            color: 'var(--ly-color-text-muted)',
            background: 'var(--ly-color-surface-subtle)',
            borderRight: '1px solid var(--ly-color-border-default)',
            userSelect: 'none',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {lines.map((_, idx) => (
            <div
              key={idx}
              style={{
                color: cursor.line === idx + 1 ? 'var(--ly-color-text-primary)' : undefined,
                fontWeight: cursor.line === idx + 1 ? 700 : 400,
              }}
            >
              {idx + 1}
            </div>
          ))}
        </div>

        {/* Highlighted Mirror + Transparent Interactive Textarea */}
        <div style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden', background: 'var(--ly-color-surface-inset)' }}>
          <pre
            ref={preRef}
            aria-hidden="true"
            className="cx-highlight-layer"
            style={{
              position: 'absolute',
              inset: 0,
              margin: 0,
              padding: '12px 14px',
              fontFamily: 'var(--ly-font-family-mono)',
              fontSize,
              lineHeight: `${lineHeight}px`,
              whiteSpace: 'pre',
              overflow: 'hidden',
              pointerEvents: 'none',
              color: 'var(--ly-color-text-primary)',
              tabSize: 2,
            }}
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
          <textarea
            ref={textareaRef}
            aria-label={`Code editor for ${filename}`}
            value={value}
            onChange={e => {
              onChange(e.target.value);
              updateCursor();
            }}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onKeyUp={updateCursor}
            onClick={updateCursor}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              margin: 0,
              padding: '12px 14px',
              border: 0,
              outline: 'none',
              resize: 'none',
              background: 'transparent',
              color: 'transparent',
              caretColor: 'var(--ly-color-text-primary)',
              fontFamily: 'var(--ly-font-family-mono)',
              fontSize,
              lineHeight: `${lineHeight}px`,
              whiteSpace: 'pre',
              overflow: 'auto',
              tabSize: 2,
            }}
          />
        </div>
      </div>

      {/* Editor Status Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 12px',
          borderTop: '1px solid var(--ly-color-border-default)',
          background: 'var(--ly-color-surface-subtle)',
          fontSize: 11,
          fontFamily: 'var(--ly-font-family-mono)',
          color: 'var(--ly-color-text-muted)',
          gap: 10,
        }}
      >
        <span>
          Ln {cursor.line}, Col {cursor.col} · {lines.length} lines · {value.length} chars
        </span>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setShowFind(v => !v)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ly-color-text-secondary)',
              cursor: 'pointer',
              fontSize: 11,
              fontFamily: 'inherit',
            }}
          >
            Find (Ctrl+F)
          </button>
          <span>Tab: 2sp · Ctrl+/: Comment · {lang.toUpperCase()}</span>
        </div>
      </div>
    </div>
  );
}
