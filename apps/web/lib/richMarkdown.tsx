'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Formats LaTeX-style expressions cleanly into crisp readable mathematical typography
 * without external KaTeX bundle bloat or broken raw backslashes.
 */
export function prettifyMath(expr: string): string {
  let s = expr
    // Unwrap nested inner commands BEFORE matching \frac{num}{den}
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^{}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^{}]*)\}/g, '$1')
    .replace(/\\textbf\{([^{}]*)\}/g, '$1')
    .replace(/\\boldsymbol\{([^{}]*)\}/g, '$1')
    .replace(/\^\\circ\b/g, '°')
    .replace(/\^\{\\circ\}/g, '°')
    .replace(/\\parallel\b/g, '∥')
    .replace(/\\perp\b/g, '⊥')
    .replace(/\\cdots\b/g, '⋯')
    .replace(/\\dots\b/g, '…')
    .replace(/\\in\b/g, ' ∈ ')
    .replace(/\\vec\{([^{}]+)\}/g, '$1\u20D7')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/_\{([^{}]+)\}/g, '_$1')
    .replace(/\^\{([^{}]+)\}/g, '^($1)');

  // Fractions: \frac{a}{b} -> (a) / (b) (run iteratively for nested fractions)
  for (let i = 0; i < 4; i++) {
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, a, b) => {
      const cleanA = a.trim();
      const cleanB = b.trim();
      const num = cleanA.length <= 6 && !cleanA.includes(' ') ? cleanA : `(${cleanA})`;
      const den = cleanB.length <= 6 && !cleanB.includes(' ') ? cleanB : `(${cleanB})`;
      return `${num} / ${den}`;
    });
  }
  s = s
    .replace(/\\xrightarrow\{([^{}]*)\}/g, ' —[$1]→ ')
    .replace(/\\longrightarrow/g, ' → ')
    .replace(/\\implies/g, ' ⇒ ')
    .replace(/\\iff/g, ' ⇔ ')
    .replace(/\\to\b/g, ' → ')
    .replace(/\\lim_\{([^{}]+)\}/g, 'lim($1) ')
    .replace(/\\lim_([^\s]+)/g, 'lim($1) ')
    .replace(/\\sum_\{([^{}]+)\}\^\{([^{}]+)\}/g, '∑[$1 → $2] ')
    .replace(/\\int_\{?([^\s^]+)\}?\^\{?([^\s]+)\}?/g, '∫[$1 → $2] ')
    .replace(/\\int\b/g, '∫ ')
    .replace(/\\sum\b/g, '∑ ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\Omega\b/g, 'Ω')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\lambda\b/g, 'λ')
    .replace(/\\mu\b/g, 'μ')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\varepsilon\b/g, 'ε')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\tau\b/g, 'τ')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\pm\b/g, '±')
    .replace(/\\mp\b/g, '∓')
    .replace(/\\le\b/g, '≤')
    .replace(/\\ge\b/g, '≥')
    .replace(/\\neq\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\sim\b/g, '~')
    .replace(/\^\\circ\b/g, '°')
    .replace(/\\circ\b/g, '°')
    .replace(/\\sin\b/g, 'sin')
    .replace(/\\cos\b/g, 'cos')
    .replace(/\\tan\b/g, 'tan')
    .replace(/\\sec\b/g, 'sec')
    .replace(/\\csc\b/g, 'csc')
    .replace(/\\cot\b/g, 'cot')
    .replace(/\\ln\b/g, 'ln')
    .replace(/\\log\b/g, 'log')
    .replace(/\\det\b/g, 'det')
    .replace(/\\quad/g, '   ')
    .replace(/\\,/g, ' ')
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g, (_, body) => `[ ${body.replace(/\\\\/g, ' ; ').replace(/&/g, ', ').trim()} ]`)
    .replace(/\^2\b/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return s;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+\$|\*[^*\n]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(<React.Fragment key={key++}>{text.slice(last, match.index)}</React.Fragment>);
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} style={{ fontWeight: 700, color: 'var(--ly-color-text-primary)' }}>
          {renderInline(token.slice(2, -2))}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          style={{
            fontFamily: 'var(--ly-font-family-mono)',
            fontSize: '0.88em',
            padding: '1px 6px',
            borderRadius: 5,
            background: 'var(--ly-color-surface-inset)',
            border: '1px solid var(--ly-color-border-default)',
            color: 'var(--ly-color-text-primary)',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      parts.push(
        <span
          key={key++}
          style={{
            fontFamily: 'var(--ly-font-family-mono)',
            fontSize: '0.92em',
            padding: '1px 5px',
            borderRadius: 5,
            background: 'var(--ly-color-surface-subtle)',
            color: 'var(--ly-color-text-primary)',
          }}
        >
          {prettifyMath(token.slice(1, -1))}
        </span>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }

  if (last < text.length) {
    parts.push(<React.Fragment key={key++}>{text.slice(last)}</React.Fragment>);
  }
  return parts;
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  function openInCoderX() {
    const ext = lang.includes('py') ? 'py' : lang.includes('html') ? 'html' : lang.includes('css') ? 'css' : 'js';
    const file = ext === 'py' ? 'main.py' : ext === 'html' ? 'index.html' : ext === 'css' ? 'style.css' : 'app.js';
    try {
      const existing = localStorage.getItem('lyceum_coderx_ultra_v26');
      const parsed = existing ? JSON.parse(existing) : { files: {}, activeFile: file };
      const nextFiles = ext === 'py' ? { 'main.py': code } : { ...(parsed.files || {}), [file]: code };
      localStorage.setItem('lyceum_coderx_ultra_v26', JSON.stringify({ files: nextFiles, activeFile: file }));
    } catch {}
    router.push('/codex');
  }

  return (
    <div
      style={{
        margin: '10px 0',
        borderRadius: 10,
        border: '1px solid var(--ly-color-border-default)',
        background: 'var(--ly-color-surface-inset)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          borderBottom: '1px solid var(--ly-color-border-default)',
          fontSize: 11,
          fontFamily: 'var(--ly-font-family-mono)',
          color: 'var(--ly-color-text-muted)',
        }}
      >
        <span>{(lang || 'code').toUpperCase()}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '2px 9px', fontSize: 11 }}
            onClick={() => {
              navigator.clipboard?.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '2px 9px', fontSize: 11 }}
            onClick={openInCoderX}
          >
            Run in CoderX
          </button>
        </div>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '12px 14px',
          overflowX: 'auto',
          fontSize: 12.5,
          lineHeight: 1.6,
          fontFamily: 'var(--ly-font-family-mono)',
          color: 'var(--ly-color-text-primary)',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function RichAcademicMarkdown({ content }: { content: string }) {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push(<CodeBlock key={k++} lang={lang} code={codeLines.join('\n')} />);
      continue;
    }

    // Display math block $$ ... $$
    if (trimmed.startsWith('$$')) {
      let mathText = trimmed.slice(2);
      if (mathText.endsWith('$$') && mathText.length >= 2) {
        mathText = mathText.slice(0, -2);
        i++;
      } else {
        const mLines = [mathText];
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          mLines.push(lines[i].trim().slice(0, -2));
          i++;
        }
        mathText = mLines.join(' ');
      }
      blocks.push(
        <div
          key={k++}
          style={{
            margin: '10px 0',
            padding: '10px 14px',
            borderRadius: 9,
            border: '1px solid var(--ly-color-border-default)',
            background: 'var(--ly-color-surface-inset)',
            fontFamily: 'var(--ly-font-family-mono)',
            fontSize: 13.5,
            fontWeight: 600,
            color: 'var(--ly-color-text-primary)',
            overflowX: 'auto',
            textAlign: 'center',
          }}
        >
          {prettifyMath(mathText)}
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^-{3,}$/.test(trimmed)) {
      blocks.push(
        <hr
          key={k++}
          style={{ border: 0, borderTop: '1px solid var(--ly-color-border-default)', margin: '12px 0' }}
        />
      );
      i++;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      blocks.push(
        <div
          key={k++}
          style={{
            fontSize: level <= 2 ? 15.5 : 13.8,
            fontWeight: 700,
            letterSpacing: '-0.015em',
            margin: level <= 2 ? '12px 0 6px' : '10px 0 4px',
            color: 'var(--ly-color-text-primary)',
          }}
        >
          {renderInline(hMatch[2])}
        </div>
      );
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(c => c.trim());
      const headers = parseRow(lines[i]);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={k++}
          style={{
            margin: '10px 0',
            overflowX: 'auto',
            borderRadius: 9,
            border: '1px solid var(--ly-color-border-default)',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: 'var(--ly-color-surface-inset)' }}>
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderBottom: '1px solid var(--ly-color-border-default)',
                      fontWeight: 700,
                      color: 'var(--ly-color-text-primary)',
                    }}
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((cell, ci) => (
                    <td
                      key={ci}
                      style={{
                        padding: '7px 10px',
                        borderBottom: ri < rows.length - 1 ? '1px solid var(--ly-color-border-default)' : 'none',
                        color: 'var(--ly-color-text-secondary)',
                      }}
                    >
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={k++} style={{ margin: '6px 0 8px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {items.map((it, idx) => (
            <li key={idx} style={{ lineHeight: 1.6 }}>
              {renderInline(it)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={k++} style={{ margin: '6px 0 8px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {items.map((it, idx) => (
            <li key={idx} style={{ lineHeight: 1.6 }}>
              {renderInline(it)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !lines[i].trim().startsWith('|') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={k++} style={{ margin: '6px 0', lineHeight: 1.68 }}>
        {renderInline(paraLines.join(' '))}
      </p>
    );
  }

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{blocks}</div>;
}
