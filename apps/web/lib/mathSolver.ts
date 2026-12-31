/**
 * Lyceum L05-C — Master Integrated Deterministic Math Solver
 *
 * Semantic merge of:
 * - eddb4c9 (Complete recursive-descent expression parsing, explicit operation ID, named cross product, teaching-mode metadata)
 * - b3a6314 (Expanded AP, Coordinate Geometry, Integration, Statistics, Probability, Mensuration)
 * - L05-C fixes (Compound scalar determinant expressions, full numerical precision for small decimals, strict rejection of unmatched compound terms)
 */

import type { TutorLanguage } from './tutorKnowledgeEngine';

export interface DeterministicSolveResult {
  topicId:
    | 'arithmetic'
    | 'matrices'
    | 'derivatives'
    | 'vectors'
    | 'trigonometry'
    | 'quadratics'
    | 'linear'
    | 'ap'
    | 'coordinate'
    | 'integration'
    | 'probability'
    | 'statistics'
    | 'mensuration';
  topicTitle: string;
  finalAnswer: string;
  formulaUsed: string;
  hint: string;
  commonMistakes: string;
  basicsIntro: string;
  explanation: string;
  sourceLabel: string;
}

function normalizeMathInput(raw: string): string {
  return raw
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5');
}

/**
 * High-precision numeric formatter:
 * Never rounds small non-zero values like 0.000001 down to 0!
 */
function fmtNum(n: number): string {
  if (Math.abs(n) < 1e-15) return '0';
  if (Number.isInteger(n)) return String(n);
  // For values >= 0.001, clean 4-6 decimal rounding; for smaller non-zero numbers, preserve full decimal digits
  if (Math.abs(n) >= 0.01) {
    const rounded = Math.round(n * 10000) / 10000;
    if (Math.abs(rounded - n) < 1e-7) return String(rounded);
    return String(Number(n.toPrecision(10)));
  }
  const exact = Number(n.toPrecision(10));
  const s = exact.toString();
  if (!/[eE]/.test(s)) return s;
  // Convert scientific notation like 1e-6 to plain decimal "0.000001"
  const fixed = exact.toFixed(12).replace(/0+$/, '').replace(/\.$/, '');
  return fixed || '0';
}

// --- SAFE RECURSIVE-DESCENT ARITHMETIC EVALUATOR (NO eval()) ---
function evalPureArithmetic(expr: string): number | null {
  const s = normalizeMathInput(expr).replace(/×/g, '*').replace(/\s+/g, '');
  if (!s || /[^0-9.+\-*/()]/.test(s)) return null;
  let pos = 0;

  function parseAddSub(): number | null {
    let left = parseMulDiv();
    if (left === null) return null;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const right = parseMulDiv();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv(): number | null {
    let left = parseAtom();
    if (left === null) return null;
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const right = parseAtom();
      if (right === null) return null;
      if (op === '/' && Math.abs(right) < 1e-15) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parseAtom(): number | null {
    let sign = 1;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      if (s[pos] === '-') sign *= -1;
      pos++;
    }
    if (pos < s.length && s[pos] === '(') {
      pos++;
      const inner = parseAddSub();
      if (inner === null || pos >= s.length || s[pos] !== ')') return null;
      pos++;
      return sign * inner;
    }
    const m = s.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!m) return null;
    pos += m[0].length;
    return sign * Number(m[0]);
  }

  const val = parseAddSub();
  if (val === null || pos !== s.length || !Number.isFinite(val)) return null;
  return val;
}

// --- COMPLETE POLYNOMIAL EXPRESSION PARSER (NO SILENT TERM DROPPING) ---
type Poly = Map<number, number>;

function addPoly(a: Poly, b: Poly, sign = 1): Poly {
  const out = new Map<number, number>(a);
  for (const [p, c] of b.entries()) {
    const next = (out.get(p) || 0) + sign * c;
    if (Math.abs(next) < 1e-12) out.delete(p);
    else out.set(p, next);
  }
  return out;
}

function mulPoly(a: Poly, b: Poly): Poly {
  const out = new Map<number, number>();
  for (const [pa, ca] of a.entries()) {
    for (const [pb, cb] of b.entries()) {
      const next = (out.get(pa + pb) || 0) + ca * cb;
      if (Math.abs(next) < 1e-12) out.delete(pa + pb);
      else out.set(pa + pb, next);
    }
  }
  return out;
}

function diffPoly(p: Poly): Poly {
  const out = new Map<number, number>();
  for (const [pow, coeff] of p.entries()) {
    if (pow > 0 && Math.abs(coeff) > 1e-12) {
      out.set(pow - 1, (out.get(pow - 1) || 0) + coeff * pow);
    }
  }
  return out;
}

function maxDegree(p: Poly): number {
  let d = 0;
  for (const [pow, coeff] of p.entries()) {
    if (Math.abs(coeff) > 1e-12 && pow > d) d = pow;
  }
  return d;
}

function formatPoly(p: Poly): string {
  const entries = Array.from(p.entries())
    .filter(([, c]) => Math.abs(c) > 1e-12)
    .sort((a, b) => b[0] - a[0]);
  if (entries.length === 0) return '0';
  return entries
    .map(([pow, coeff], idx) => {
      const sign = coeff < 0 ? (idx === 0 ? '-' : ' - ') : idx === 0 ? '' : ' + ';
      const absC = Math.abs(coeff);
      if (pow === 0) return `${sign}${fmtNum(absC)}`;
      const coeffPart = Math.abs(absC - 1) < 1e-12 ? '' : fmtNum(absC);
      const powPart = pow === 1 ? 'x' : `x^${pow}`;
      return `${sign}${coeffPart}${powPart}`;
    })
    .join('');
}

export function parseFullPolynomialExpression(expr: string): Poly | null {
  const s = normalizeMathInput(expr).replace(/×/g, '*').replace(/\s+/g, '');
  if (!s || /[^0-9xX.+\-*^()]/.test(s)) return null;

  let pos = 0;

  function parseExpr(): Poly | null {
    let left = parseTerm();
    if (!left) return null;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const right = parseTerm();
      if (!right) return null;
      left = addPoly(left, right, op === '+' ? 1 : -1);
    }
    return left;
  }

  function parseTerm(): Poly | null {
    let left = parseFactor();
    if (!left) return null;
    while (pos < s.length) {
      if (s[pos] === '*') {
        pos++;
        const right = parseFactor();
        if (!right) return null;
        left = mulPoly(left, right);
      } else if (s[pos] === '(' || s[pos] === 'x' || s[pos] === 'X') {
        const right = parseFactor();
        if (!right) return null;
        left = mulPoly(left, right);
      } else {
        break;
      }
    }
    return left;
  }

  function parseFactor(): Poly | null {
    let sign = 1;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      if (s[pos] === '-') sign *= -1;
      pos++;
    }
    let base: Poly | null = null;
    if (pos < s.length && s[pos] === '(') {
      pos++;
      base = parseExpr();
      if (!base || pos >= s.length || s[pos] !== ')') return null;
      pos++;
    } else if (pos < s.length && (s[pos] === 'x' || s[pos] === 'X')) {
      pos++;
      base = new Map([[1, 1]]);
    } else {
      const numMatch = s.slice(pos).match(/^\d+(?:\.\d+)?/);
      if (!numMatch) return null;
      pos += numMatch[0].length;
      base = new Map([[0, Number(numMatch[0])]]);
    }

    if (pos < s.length && s[pos] === '^') {
      pos++;
      const expMatch = s.slice(pos).match(/^\d+/);
      if (!expMatch) return null;
      const exp = Number(expMatch[0]);
      if (exp > 12) return null;
      pos += expMatch[0].length;
      let powRes: Poly = new Map([[0, 1]]);
      for (let i = 0; i < exp; i++) powRes = mulPoly(powRes, base);
      base = powRes;
    }

    if (sign === -1) {
      base = mulPoly(new Map([[0, -1]]), base);
    }
    return base;
  }

  const result = parseExpr();
  if (!result || pos !== s.length) return null;
  return result;
}

// 1. 2×2 Matrix Inverse, Single Determinant & Compound Scalar Determinant Expressions
function trySolveMatrix2x2(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  const s = normalizeMathInput(raw).trim();
  const matRegex =
    /\[\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*,\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*\]/g;
  const allMatrices = Array.from(s.matchAll(matRegex));
  if (allMatrices.length === 0) return null;

  const wantsInverse = /inverse|\^\s*-1|⁻¹/i.test(raw);
  const wantsDet = /determinant|\bdet\b|\|\s*[a-z]\s*\|/i.test(raw);

  // Case A: Matrix Inverse (must be a single matrix with no extra arithmetic operations)
  if (wantsInverse) {
    if (allMatrices.length !== 1) return null;
    const remainder = s
      .replace(allMatrices[0][0], '')
      .replace(/(?:find|compute|calculate|what\s+is|the|inverse|of|matrix|[A-Za-z]\s*=|\^\s*-1|⁻¹|[.,?!:\s])/gi, '');
    if (remainder.length > 0) return null; // Reject compound inverse expressions honestly!

    const [a, b, c, d] = [
      Number(allMatrices[0][1]),
      Number(allMatrices[0][2]),
      Number(allMatrices[0][3]),
      Number(allMatrices[0][4]),
    ];
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-15) {
      return {
        topicId: 'matrices',
        topicTitle: '2×2 Matrix Inverse (Singular Matrix)',
        finalAnswer: 'Does not exist (singular, |A| = 0)',
        formulaUsed: 'A⁻¹ = (1 / |A|) · adj(A), requires |A| ≠ 0',
        hint: `Compute |A| = (${a})(${d}) − (${b})(${c}) first to check whether A⁻¹ exists.`,
        commonMistakes: 'Attempting to divide by |A| = 0 without checking singularity first.',
        basicsIntro: 'A square matrix is invertible only when its determinant is non-zero.',
        explanation:
          `Given A = [[${a}, ${b}], [${c}, ${d}]].\n` +
          `1. Determinant: |A| = (${a})(${d}) − (${b})(${c}) = 0.\n` +
          `2. Because |A| = 0, A is singular and its inverse A⁻¹ does NOT exist.`,
        sourceLabel: `Deterministic Computation · 2×2 Matrix Inverse Solver (${lang})`,
      };
    }

    const invStr = `[[${fmtNum(d / det)}, ${fmtNum(-b / det)}], [${fmtNum(-c / det)}, ${fmtNum(a / det)}]]`;
    return {
      topicId: 'matrices',
      topicTitle: '2×2 Matrix Inverse',
      finalAnswer: invStr,
      formulaUsed: 'A⁻¹ = (1 / (ad − bc)) · [[d, −b], [−c, a]]',
      hint: `Hint (Answer withheld): Step 1 — compute |A| = (${a})(${d}) − (${b})(${c}). Step 2 — form adj(A) by swapping ${a} and ${d}, and negating ${b} and ${c}. Step 3 — divide every entry of adj(A) by |A|.`,
      commonMistakes:
        'Check your work for these 3 common inverse mistakes:\n1. Computing ad + bc instead of ad − bc.\n2. Forgetting to negate the off-diagonal entries (−b, −c) in adj(A).\n3. Stopping after computing |A| instead of multiplying adj(A) by 1/|A|.',
      basicsIntro: 'The inverse A⁻¹ undoes the transformation A so that A · A⁻¹ = I₂.',
      explanation:
        `Deterministic 2×2 Matrix Inverse Solution:\n` +
        `Given A = [[${a}, ${b}], [${c}, ${d}]].\n` +
        `1. Determinant: |A| = (${a})(${d}) − (${b})(${c}) = ${fmtNum(a * d)} − ${fmtNum(b * c)} = ${fmtNum(det)} ≠ 0.\n` +
        `2. Adjoint: adj(A) = [[${d}, ${fmtNum(-b)}], [${fmtNum(-c)}, ${a}]].\n` +
        `3. Divide by |A| = ${fmtNum(det)}: A⁻¹ = ${invStr}.`,
      sourceLabel: `Deterministic Computation · 2×2 Matrix Inverse Solver (${lang})`,
    };
  }

  if (!wantsDet) return null;

  // Case B: Compound scalar determinant expression — supports BOTH det([[...]]) AND natural-language "determinant of [[1,2],[3,4]] + 9"
  const detCallRegex =
    /(?:(?:the\s+)?(?:det|determinant)\s*\(\s*\[\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*,\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*\]\s*\)|(?:the\s+)?(?:det|determinant)\s+(?:of\s+)?(?:matrix\s+)?(?:[A-Za-z]\s*=\s*)?\[\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*,\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*\])/gi;
  const detCalls = Array.from(s.matchAll(detCallRegex));

  if (detCalls.length > 0) {
    const strippedExpr = s
      .replace(/^(?:find|compute|calculate|evaluate|what\s+is)\s+/i, '')
      .replace(/[.?!]\s*$/, '')
      .trim();

    const stepLines: string[] = [];
    let substituted = strippedExpr;
    let callIdx = 0;
    substituted = substituted.replace(detCallRegex, (_, a1, b1, c1, d1, a2, b2, c2, d2) => {
      callIdx += 1;
      const [a, b, c, d] = [
        Number(a1 ?? a2),
        Number(b1 ?? b2),
        Number(c1 ?? c2),
        Number(d1 ?? d2),
      ];
      const val = a * d - b * c;
      stepLines.push(
        `• Determinant #${callIdx}: |[[${a}, ${b}], [${c}, ${d}]]| = (${a})(${d}) − (${b})(${c}) = ${fmtNum(val)}`
      );
      return `(${val})`;
    });

    // Must be a COMPLETE pure arithmetic expression — reject if any unmatched tokens remain!
    const finalVal = evalPureArithmetic(substituted);
    if (finalVal === null) return null;
    const ansStr = fmtNum(finalVal);

    // If it was a single plain determinant with no extra operators, keep full localized explanation
    if (detCalls.length === 1 && strippedExpr.replace(/\s+/g, '') === detCalls[0][0].replace(/\s+/g, '')) {
      const [a, b, c, d] = [
        Number(detCalls[0][1] ?? detCalls[0][5]),
        Number(detCalls[0][2] ?? detCalls[0][6]),
        Number(detCalls[0][3] ?? detCalls[0][7]),
        Number(detCalls[0][4] ?? detCalls[0][8]),
      ];
      return buildSingleDetResult(a, b, c, d, finalVal, lang);
    }

    return {
      topicId: 'matrices',
      topicTitle: 'Compound Determinant Expression',
      finalAnswer: ansStr,
      formulaUsed: '|A| = a·d − b·c, then evaluate the full scalar expression',
      hint: `Hint (Answer withheld): Evaluate each 2×2 determinant using ad − bc first, then apply the remaining arithmetic operations in order.`,
      commonMistakes: 'Common mistake: evaluating only the first determinant and forgetting the remaining terms in the expression.',
      basicsIntro: 'Each 2×2 determinant evaluates to a scalar number, which then combines via standard arithmetic.',
      explanation:
        `Deterministic Compound Determinant Evaluation:\n` +
        `${stepLines.join('\n')}\n` +
        `Substitute back: ${substituted} = ${ansStr}.`,
      sourceLabel: `Deterministic Computation · Matrix Expression Solver (${lang})`,
    };
  }

  // Case C: Natural language single determinant ("Find determinant of [[7, 4], [3, 8]]")
  if (allMatrices.length !== 1) return null;
  const leftover = s
    .replace(allMatrices[0][0], '')
    .replace(/(?:find|compute|calculate|what\s+is|the|determinant|det|of|matrix|[A-Za-z]\s*=|[.,?!:\s])/gi, '');
  if (leftover.length > 0) return null; // Reject unmatched trailing terms like "+ 5" cleanly

  const [a, b, c, d] = [
    Number(allMatrices[0][1]),
    Number(allMatrices[0][2]),
    Number(allMatrices[0][3]),
    Number(allMatrices[0][4]),
  ];
  return buildSingleDetResult(a, b, c, d, a * d - b * c, lang);
}

function buildSingleDetResult(
  a: number,
  b: number,
  c: number,
  d: number,
  det: number,
  lang: TutorLanguage
): DeterministicSolveResult {
  const detStr = fmtNum(det);
  const explanations: Record<TutorLanguage, string> = {
    English:
      `Deterministic 2×2 Determinant Solution:\n` +
      `Given A = [[${a}, ${b}], [${c}, ${d}]].\n` +
      `1. Formula: |A| = a·d − b·c.\n` +
      `2. Main diagonal: (${a})(${d}) = ${fmtNum(a * d)}.\n` +
      `3. Off-diagonal: (${b})(${c}) = ${fmtNum(b * c)}.\n` +
      `4. Subtract: |A| = ${fmtNum(a * d)} − ${fmtNum(b * c)} = ${detStr}.\n` +
      `Since |A| ${Math.abs(det) < 1e-15 ? '= 0, the matrix is singular (non-invertible).' : '≠ 0, the matrix is non-singular (invertible).'}`,
    Hindi:
      `2×2 सारणिक (Determinant) का चरण-दर-चरण हल:\n` +
      `दिया गया आव्यूह A = [[${a}, ${b}], [${c}, ${d}]]।\n` +
      `1. सूत्र: |A| = a·d − b·c।\n` +
      `2. मुख्य विकर्ण: (${a})(${d}) = ${fmtNum(a * d)}।\n` +
      `3. द्वितीयक विकर्ण: (${b})(${c}) = ${fmtNum(b * c)}।\n` +
      `4. घटाने पर: |A| = ${fmtNum(a * d)} − ${fmtNum(b * c)} = ${detStr}।`,
    'Roman Hindi':
      `2×2 Determinant ka step-by-step hal:\n` +
      `Matrix A = [[${a}, ${b}], [${c}, ${d}]].\n` +
      `1. Formula: |A| = a·d − b·c.\n` +
      `2. Main diagonal: (${a})(${d}) = ${fmtNum(a * d)}.\n` +
      `3. Off-diagonal: (${b})(${c}) = ${fmtNum(b * c)}.\n` +
      `4. Minus karne par: |A| = ${fmtNum(a * d)} − ${fmtNum(b * c)} = ${detStr}.`,
    Telugu:
      `2×2 నిర్ధారకం (Determinant) దశలవారీ పరిష్కారం:\n` +
      `మాత్రిక A = [[${a}, ${b}], [${c}, ${d}]].\n` +
      `1. సూత్రం: |A| = a·d − b·c.\n` +
      `2. ప్రధాన కర్ణం: (${a})(${d}) = ${fmtNum(a * d)}.\n` +
      `3. రెండవ కర్ణం: (${b})(${c}) = ${fmtNum(b * c)}.\n` +
      `4. తీసివేయగా: |A| = ${fmtNum(a * d)} − ${fmtNum(b * c)} = ${detStr}.`,
  };

  return {
    topicId: 'matrices',
    topicTitle: '2×2 Matrix Determinant',
    finalAnswer: detStr,
    formulaUsed: '|A| = a·d − b·c',
    hint: `Hint (Answer withheld): Use |A| = a·d − b·c. Multiply the main diagonal (${a} × ${d}) first, then subtract the off-diagonal product (${b} × ${c}).`,
    commonMistakes:
      `Share your step-by-step work if you want me to check it. For |A| = [[${a}, ${b}], [${c}, ${d}]], the two most common mistakes are:\n1. Adding (${a})(${d}) + (${b})(${c}) instead of subtracting.\n2. Reversing the order to bc − ad (which flips the sign).`,
    basicsIntro: 'For a 2×2 matrix [[a, b], [c, d]], the determinant measures signed area scaling via ad − bc.',
    explanation: explanations[lang],
    sourceLabel: `Deterministic Computation · 2×2 Matrix Solver (${lang})`,
  };
}

// 2. Complete Expression Polynomial Derivative
function trySolveCompleteDerivative(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  const s = normalizeMathInput(raw);
  const m = s.match(/(?:differentiate|derivative\s+of|d\/dx(?:\s+of)?)\s+(.+?)(?:[.?!]\s*$|$)/i);
  if (!m) return null;
  const expr = m[1].trim().replace(/^y\s*=\s*/i, '').replace(/^f\(x\)\s*=\s*/i, '');
  const poly = parseFullPolynomialExpression(expr);
  if (!poly) return null;

  const expandedStr = formatPoly(poly);
  const deriv = diffPoly(poly);
  const ansStr = formatPoly(deriv);

  return {
    topicId: 'derivatives',
    topicTitle: 'Symbolic Polynomial Derivative',
    finalAnswer: ansStr,
    formulaUsed: 'd/dx(xⁿ) = n·xⁿ⁻¹  and  d/dx(f + g) = f′ + g′',
    hint: `Hint (Answer withheld): Expand the complete expression "${expr}" into standard polynomial form first, then apply d/dx(xⁿ) = n·xⁿ⁻¹ to every term.`,
    commonMistakes:
      'Common differentiation mistakes:\n1. Differentiating only a parenthesized product and forgetting additive terms outside it.\n2. Dropping the exponent reduction (n − 1).',
    basicsIntro: 'Differentiation is linear: differentiate every expanded term using d/dx(xⁿ) = n·xⁿ⁻¹.',
    explanation:
      `Deterministic Complete Derivative:\n` +
      `1. Expand complete expression: f(x) = ${expandedStr}.\n` +
      `2. Differentiate every term using Power Rule d/dx(xⁿ) = n·xⁿ⁻¹:\n` +
      `   f′(x) = ${ansStr}.`,
    sourceLabel: `Deterministic Computation · Complete Derivative Solver (${lang})`,
  };
}

// 3. Complete Basic Polynomial Integration
function trySolveBasicIntegration(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  const s = normalizeMathInput(raw);
  if (!/integrat|∫/i.test(s)) return null;
  const m = s.match(/(?:integrate|integral\s+of|∫)\s+(.+?)(?:\s*dx)?(?:[.?!]\s*$|$)/i);
  if (!m) return null;
  const poly = parseFullPolynomialExpression(m[1]);
  if (!poly) return null;
  const out = new Map<number, number>();
  for (const [pow, coeff] of poly.entries()) {
    out.set(pow + 1, (out.get(pow + 1) || 0) + coeff / (pow + 1));
  }
  const ans = `${formatPoly(out)} + C`;
  return {
    topicId: 'integration',
    topicTitle: 'Indefinite Polynomial Integration',
    finalAnswer: ans,
    formulaUsed: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C  (n ≠ −1)',
    hint: `Hint (Answer withheld): Increase each power of x by 1, divide each term by its new power, and add the constant of integration + C.`,
    commonMistakes: 'Common mistakes: forgetting + C on indefinite integrals or multiplying by (n+1) instead of dividing.',
    basicsIntro: 'Integration reverses differentiation: raise each exponent by 1 and divide by the new exponent.',
    explanation:
      `Apply Power Rule for Integration: ∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C.\n` +
      `Integrand: ${formatPoly(poly)}.\n` +
      `Result: ${ans}.`,
    sourceLabel: `Deterministic Computation · Integration Solver (${lang})`,
  };
}

// 4. Complete Trigonometric Linear Extrema: a cos x + b sin x + c
function trySolveTrigExtrema(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  if (!/max|min|extrem/i.test(raw)) return null;
  const s = normalizeMathInput(raw);
  const exprMatch =
    s.match(/(?:of|for|min(?:imum)?\s+of|max(?:imum)?\s+of)\s+(.+?)(?:[.?!]\s*$|$)/i) ||
    s.match(/max\/min\s+(.+?)(?:[.?!]\s*$|$)/i);
  if (!exprMatch) return null;
  const compact = exprMatch[1].replace(/\s+/g, '');
  const tokens = compact.match(/[+-]?[^+-]+/g);
  if (!tokens || tokens.length < 2) return null;

  let a = 0;
  let b = 0;
  let c = 0;
  let hasCos = false;
  let hasSin = false;

  for (const tok of tokens) {
    const mCos = tok.match(/^([+-]?\d*(?:\.\d+)?)cos\(?x\)?$/i);
    const mSin = tok.match(/^([+-]?\d*(?:\.\d+)?)sin\(?x\)?$/i);
    const mConst = tok.match(/^([+-]?\d+(?:\.\d+)?)$/);
    const parseC = (str: string) => (str === '' || str === '+' ? 1 : str === '-' ? -1 : Number(str));
    if (mCos) {
      a += parseC(mCos[1]);
      hasCos = true;
    } else if (mSin) {
      b += parseC(mSin[1]);
      hasSin = true;
    } else if (mConst) {
      c += Number(mConst[1]);
    } else {
      return null;
    }
  }
  if (!hasCos && !hasSin) return null;

  const sumSq = a * a + b * b;
  const r = Math.sqrt(sumSq);
  const maxStr = fmtNum(c + r);
  const minStr = fmtNum(c - r);
  const rStr = Number.isInteger(r) ? String(r) : `√${fmtNum(sumSq)} (≈ ${fmtNum(r)})`;

  return {
    topicId: 'trigonometry',
    topicTitle: 'Extrema of a cos x + b sin x + c',
    finalAnswer: `max = ${maxStr}, min = ${minStr}`,
    formulaUsed: 'For a·cos x + b·sin x + c: max = c + √(a² + b²), min = c − √(a² + b²)',
    hint: `Hint (Answer withheld): Compute R = √((${a})² + (${b})²), then shift BOTH +R and −R by c = ${c}.`,
    commonMistakes: `Common mistake: computing ±√(a² + b²) = ±${rStr} and forgetting the constant shift c = ${c}.`,
    basicsIntro: 'a·cos x + b·sin x oscillates between −R and +R where R = √(a² + b²); adding c shifts both bounds by c.',
    explanation:
      `Deterministic Trigonometric Extrema Solution:\n` +
      `Expression: (${a})cos x + (${b})sin x ${c >= 0 ? '+' : '−'} ${Math.abs(c)}.\n` +
      `1. Amplitude R = √((${a})² + (${b})²) = √${fmtNum(sumSq)} = ${rStr}.\n` +
      `2. Apply constant shift c = ${c}:\n` +
      `   • Maximum value = ${c === 0 ? `+${rStr}` : maxStr}\n` +
      `   • Minimum value = ${c === 0 ? `−${rStr}` : minStr}`,
    sourceLabel: `Deterministic Computation · Trigonometric Extrema Solver (${lang})`,
  };
}

// 5. Complete Equation Solver (LHS = RHS, Degree 1 or 2)
function trySolveCompleteEquation(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  const s = normalizeMathInput(raw);
  if (/determinant|inverse|cross|matrix|matrices|cos|sin|differentiate|\bap\b|arithmetic progression|mass|velocity|ohm|gibbs/i.test(s)) return null;
  if (!s.includes('=')) return null;

  const stripped = s
    .replace(/^(?:solve(?:\s+for\s+x)?|find\s+x(?:\s+if)?|equation)\s*:?\s*/i, '')
    .replace(/[.?!]\s*$/, '')
    .trim();

  const parts = stripped.split('=');
  if (parts.length !== 2) return null;
  const lhs = parseFullPolynomialExpression(parts[0]);
  const rhs = parseFullPolynomialExpression(parts[1]);
  if (!lhs || !rhs) return null;

  const poly = addPoly(lhs, rhs, -1);
  const deg = maxDegree(poly);

  if (deg === 2) {
    const a = poly.get(2) || 0;
    const b = poly.get(1) || 0;
    const c = poly.get(0) || 0;
    const disc = b * b - 4 * a * c;
    let finalAnswer = '';
    let rootSteps = '';
    if (disc > 1e-12) {
      const sqrtD = Math.sqrt(disc);
      const r1 = (-b + sqrtD) / (2 * a);
      const r2 = (-b - sqrtD) / (2 * a);
      const sorted = [r1, r2].sort((x, y) => x - y);
      finalAnswer = `x = ${fmtNum(sorted[0])}, ${fmtNum(sorted[1])}`;
      rootSteps = `x = (${fmtNum(-b)} ± √${fmtNum(disc)}) / ${fmtNum(2 * a)} → x = ${fmtNum(sorted[1])} or x = ${fmtNum(sorted[0])}.`;
    } else if (Math.abs(disc) <= 1e-12) {
      const r = -b / (2 * a);
      finalAnswer = `x = ${fmtNum(r)}`;
      rootSteps = `Equal real root: x = ${fmtNum(r)}.`;
    } else {
      finalAnswer = `No real roots (Δ = ${fmtNum(disc)} < 0)`;
      rootSteps = `Δ = ${fmtNum(disc)} < 0 → complex conjugate roots (no real roots).`;
    }

    return {
      topicId: 'quadratics',
      topicTitle: 'Complete Quadratic Equation Solver',
      finalAnswer,
      formulaUsed: 'x = (−b ± √(b² − 4ac)) / (2a)',
      hint: `Hint (Answer withheld): Rewrite in standard form ${formatPoly(poly)} = 0 so a = ${a}, b = ${b}, c = ${c}, then compute Δ = b² − 4ac.`,
      commonMistakes:
        'Check your work for:\n1. Reading coefficients before moving all terms to one side (= 0).\n2. Forgetting the negative root (±) when solving x² = k.',
      basicsIntro: 'Move all terms to one side to get ax² + bx + c = 0, then apply the quadratic formula.',
      explanation:
        `Deterministic Quadratic Solution:\n` +
        `1. Rearrange complete equation to standard form: ${formatPoly(poly)} = 0  (a = ${a}, b = ${b}, c = ${c}).\n` +
        `2. Discriminant: Δ = (${b})² − 4(${a})(${c}) = ${fmtNum(disc)}.\n` +
        `3. Roots: ${rootSteps}`,
      sourceLabel: `Deterministic Computation · Quadratic Solver (${lang})`,
    };
  }

  if (deg === 1) {
    const a = poly.get(1) || 0;
    const b = poly.get(0) || 0;
    const x = -b / a;
    return {
      topicId: 'linear',
      topicTitle: 'Complete Linear Equation Solver',
      finalAnswer: `x = ${fmtNum(x)}`,
      formulaUsed: 'ax + b = 0  ⇒  x = −b / a',
      hint: `Hint (Answer withheld): Move all terms to one side to get ${formatPoly(poly)} = 0, then isolate x.`,
      commonMistakes: 'Check sign changes when moving terms across the equals sign.',
      basicsIntro: 'Collect x-terms on one side and constants on the other, then divide by the coefficient of x.',
      explanation:
        `Deterministic Linear Equation Solution:\n` +
        `1. Rearrange: ${formatPoly(poly)} = 0.\n` +
        `2. Solve: x = ${fmtNum(-b)} / ${fmtNum(a)} = ${fmtNum(x)}.`,
      sourceLabel: `Deterministic Computation · Linear Solver (${lang})`,
    };
  }

  return null;
}

// 6. Named-Order 3D Vector Cross Product
function trySolveCrossProduct(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  const s = normalizeMathInput(raw);
  if (!/cross\s*product|×|\b[a-z]\s*x\s*[a-z]\b/i.test(raw)) return null;

  const named = new Map<string, [number, number, number]>();
  for (const m of s.matchAll(/\b([A-Za-z])\s*=\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)) {
    named.set(m[1].toUpperCase(), [Number(m[2]), Number(m[3]), Number(m[4])]);
  }

  let firstName = 'A';
  let secondName = 'B';
  let v1: [number, number, number] | undefined;
  let v2: [number, number, number] | undefined;

  const orderMatch =
    raw.match(/\b([A-Za-z])\s*[×x]\s*([A-Za-z])\b/) ||
    raw.match(/cross\s+product\s+of\s+([A-Za-z])\s+(?:and|with)\s+([A-Za-z])\b/i);

  if (orderMatch && named.has(orderMatch[1].toUpperCase()) && named.has(orderMatch[2].toUpperCase())) {
    firstName = orderMatch[1].toUpperCase();
    secondName = orderMatch[2].toUpperCase();
    v1 = named.get(firstName);
    v2 = named.get(secondName);
  } else {
    const rawVecs = Array.from(
      s.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)
    );
    if (rawVecs.length < 2) return null;
    v1 = [Number(rawVecs[0][1]), Number(rawVecs[0][2]), Number(rawVecs[0][3])];
    v2 = [Number(rawVecs[1][1]), Number(rawVecs[1][2]), Number(rawVecs[1][3])];
  }

  if (!v1 || !v2) return null;
  const [a1, a2, a3] = v1;
  const [b1, b2, b3] = v2;
  const cx = a2 * b3 - a3 * b2;
  const cy = a3 * b1 - a1 * b3;
  const cz = a1 * b2 - a2 * b1;
  const vecAns = `(${fmtNum(cx)}, ${fmtNum(cy)}, ${fmtNum(cz)})`;

  return {
    topicId: 'vectors',
    topicTitle: `3D Vector Cross Product (${firstName} × ${secondName})`,
    finalAnswer: vecAns,
    formulaUsed: 'u × v = (u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁)',
    hint: `Hint (Answer withheld): Put ${firstName} = (${a1}, ${a2}, ${a3}) in Row 2 and ${secondName} = (${b1}, ${b2}, ${b3}) in Row 3 of the 3×3 determinant.`,
    commonMistakes: `Common mistakes: reversing operand order (${firstName} × ${secondName} ≠ ${secondName} × ${firstName}) or dropping the minus sign on the j-component.`,
    basicsIntro: 'The cross product gives a vector perpendicular to both inputs; reversing operand order negates the result.',
    explanation:
      `Deterministic 3D Cross Product (${firstName} × ${secondName}):\n` +
      `First vector ${firstName} = (${a1}, ${a2}, ${a3}), Second vector ${secondName} = (${b1}, ${b2}, ${b3}).\n` +
      `1. i-component: (${a2})(${b3}) − (${a3})(${b2}) = ${fmtNum(cx)}.\n` +
      `2. j-component: (${a3})(${b1}) − (${a1})(${b3}) = ${fmtNum(cy)}.\n` +
      `3. k-component: (${a1})(${b2}) − (${a2})(${b1}) = ${fmtNum(cz)}.\n` +
      `Result: ${firstName} × ${secondName} = ${vecAns}.`,
    sourceLabel: `Deterministic Computation · 3D Vector Solver (${lang})`,
  };
}

// 7–12. Expanded L05-B Solvers (AP, Coordinate Geometry, Statistics, Probability, Mensuration)
function trySolveAP(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  if (!/\bap\b|arithmetic progression|nth term/i.test(raw)) return null;
  const aM = raw.match(/\ba\s*=\s*(-?\d+(?:\.\d+)?)/i);
  const dM = raw.match(/\bd\s*=\s*(-?\d+(?:\.\d+)?)/i);
  const nM = raw.match(/\bn\s*=\s*(-?\d+)/i);
  if (!aM || !dM || !nM) return null;
  const [a, d, n] = [Number(aM[1]), Number(dM[1]), Number(nM[1])];
  if (n <= 0 || !Number.isInteger(n)) {
    return {
      topicId: 'ap',
      topicTitle: 'Arithmetic Progression (Input Validation)',
      finalAnswer: 'Invalid AP input',
      formulaUsed: 'aₙ = a + (n − 1)d (requires integer n ≥ 1)',
      hint: 'Check that n is a positive integer.',
      commonMistakes: 'Using n ≤ 0 for term count.',
      basicsIntro: 'Term count n in an AP must be a positive integer.',
      explanation: `Invalid AP input: number of terms n = ${n} must be a positive integer (n ≥ 1).`,
      sourceLabel: `Deterministic Computation · AP Validator (${lang})`,
    };
  }
  const an = a + (n - 1) * d;
  const sn = (n / 2) * (2 * a + (n - 1) * d);
  return {
    topicId: 'ap',
    topicTitle: 'Arithmetic Progression (AP)',
    finalAnswer: `a_${n} = ${fmtNum(an)}, S_${n} = ${fmtNum(sn)}`,
    formulaUsed: 'aₙ = a + (n − 1)d;  Sₙ = (n/2)(a + aₙ)',
    hint: `Hint (Answer withheld): Substitute a = ${a}, d = ${d}, n = ${n} into aₙ = a + (n − 1)d first.`,
    commonMistakes: 'Multiplying d by n instead of (n − 1).',
    basicsIntro: 'Each AP term increases by constant difference d from the previous term.',
    explanation:
      `Given AP: first term a = ${a}, common difference d = ${d}, n = ${n}.\n` +
      `1. nth term: aₙ = a + (n − 1)d = ${a} + (${n - 1})(${d}) = ${fmtNum(an)}.\n` +
      `2. Sum of n terms: Sₙ = (n/2)(a + aₙ) = (${n}/2)(${a} + ${fmtNum(an)}) = ${fmtNum(sn)}.`,
    sourceLabel: `Deterministic Computation · AP Solver (${lang})`,
  };
}

function trySolveCoordinateGeometry(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  if (!/distance|midpoint|slope|coordinate/i.test(raw)) return null;
  const pts = Array.from(raw.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g));
  if (pts.length < 2) return null;
  const [x1, y1] = [Number(pts[0][1]), Number(pts[0][2])];
  const [x2, y2] = [Number(pts[1][1]), Number(pts[1][2])];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);
  const mid = `(${fmtNum((x1 + x2) / 2)}, ${fmtNum((y1 + y2) / 2)})`;
  const slope = Math.abs(dx) < 1e-15 ? 'Undefined (vertical line)' : fmtNum(dy / dx);
  return {
    topicId: 'coordinate',
    topicTitle: 'Coordinate Geometry (2D)',
    finalAnswer: `distance = ${fmtNum(dist)}, midpoint = ${mid}, slope = ${slope}`,
    formulaUsed: 'd = √((x₂−x₁)² + (y₂−y₁)²);  M = ((x₁+x₂)/2, (y₁+y₂)/2);  m = (y₂−y₁)/(x₂−x₁)',
    hint: `Hint (Answer withheld): Compute Δx = ${x2} − ${x1} and Δy = ${y2} − ${y1} first.`,
    commonMistakes: 'Reversing Δx/Δy in the slope formula or forgetting to take the square root in distance.',
    basicsIntro: 'Distance uses the Pythagorean theorem on Δx and Δy; midpoint averages each coordinate.',
    explanation:
      `Points: P₁(${x1}, ${y1}) and P₂(${x2}, ${y2}).\n` +
      `1. Distance: d = √((${x2}−${x1})² + (${y2}−${y1})²) = √${fmtNum(distSq)} ≈ ${fmtNum(dist)}.\n` +
      `2. Midpoint: M = ${mid}.\n` +
      `3. Slope: m = (${y2}−${y1}) / (${x2}−${x1}) = ${slope}.`,
    sourceLabel: `Deterministic Computation · Coordinate Geometry Solver (${lang})`,
  };
}

function trySolveStatistics(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  if (!/mean|median|average|variance|statistics/i.test(raw)) return null;
  const listMatch = raw.match(/(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){2,})/);
  if (!listMatch) return null;
  const nums = listMatch[1].split(',').map(x => Number(x.trim())).filter(Number.isFinite);
  if (nums.length < 3) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / nums.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const variance = nums.reduce((acc, v) => acc + (v - mean) ** 2, 0) / nums.length;
  return {
    topicId: 'statistics',
    topicTitle: 'Descriptive Statistics',
    finalAnswer: `mean = ${fmtNum(mean)}, median = ${fmtNum(median)}, variance = ${fmtNum(variance)}`,
    formulaUsed: 'Mean = (Σxᵢ)/n;  Median = middle sorted value;  σ² = Σ(xᵢ−μ)²/n',
    hint: 'Hint (Answer withheld): Sort the dataset in ascending order first before finding the median.',
    commonMistakes: 'Taking the middle value without sorting the data first.',
    basicsIntro: 'Mean measures arithmetic average; median measures the middle value after sorting.',
    explanation:
      `Dataset (n = ${nums.length}, sorted): [${sorted.join(', ')}].\n` +
      `1. Mean = ${fmtNum(sum)} / ${nums.length} = ${fmtNum(mean)}.\n` +
      `2. Median = ${fmtNum(median)}.\n` +
      `3. Population Variance σ² = ${fmtNum(variance)}.`,
    sourceLabel: `Deterministic Computation · Statistics Solver (${lang})`,
  };
}

function trySolveProbability(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  if (!/probability/i.test(raw)) return null;
  const m = raw.match(/(-?\d+)\s*(?:out of|\/)\s*(-?\d+)/i);
  if (!m) return null;
  const [fav, tot] = [Number(m[1]), Number(m[2])];
  if (tot <= 0 || fav < 0 || fav > tot) {
    return {
      topicId: 'probability',
      topicTitle: 'Probability (Input Validation)',
      finalAnswer: 'Invalid probability input',
      formulaUsed: '0 ≤ P(E) = favorable / total ≤ 1',
      hint: 'Verify that 0 ≤ favorable ≤ total and total > 0.',
      commonMistakes: 'Allowing probability > 1 or negative counts.',
      basicsIntro: 'Every probability lies between 0 and 1 inclusive.',
      explanation: `Invalid probability input: favorable outcomes (${fav}) must satisfy 0 ≤ favorable ≤ total (${tot}) with total > 0.`,
      sourceLabel: `Deterministic Computation · Probability Validator (${lang})`,
    };
  }
  const p = fav / tot;
  return {
    topicId: 'probability',
    topicTitle: 'Probability Calculation',
    finalAnswer: `P(E) = ${fmtNum(p)}`,
    formulaUsed: 'P(E) = favorable / total;  P(E′) = 1 − P(E)',
    hint: `Hint (Answer withheld): Divide favorable outcomes (${fav}) by total outcomes (${tot}).`,
    commonMistakes: 'Inverting the ratio as total / favorable.',
    basicsIntro: 'Classical probability is the ratio of favorable equally-likely outcomes to total outcomes.',
    explanation:
      `Formula: P(E) = favorable / total = ${fav} / ${tot} = ${fmtNum(p)}.\n` +
      `Complement: P(not E) = 1 − P(E) = ${fmtNum(1 - p)}.`,
    sourceLabel: `Deterministic Computation · Probability Solver (${lang})`,
  };
}

function trySolveMensuration(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  if (!/circle|cylinder|sphere|cone|volume|area|mensuration/i.test(raw)) return null;
  const rM = raw.match(/(?:radius|r)\s*(?:=|of|is)?\s*(-?\d+(?:\.\d+)?)/i);
  if (!rM) return null;
  const r = Number(rM[1]);
  if (r <= 0) {
    return {
      topicId: 'mensuration',
      topicTitle: 'Mensuration (Input Validation)',
      finalAnswer: 'Invalid geometric input',
      formulaUsed: 'Radius r > 0',
      hint: 'Radius must be strictly positive.',
      commonMistakes: 'Using a negative or zero radius.',
      basicsIntro: 'Physical lengths and radii must be strictly positive.',
      explanation: `Invalid geometric input: radius r = ${r} must be strictly positive (r > 0).`,
      sourceLabel: `Deterministic Computation · Mensuration Validator (${lang})`,
    };
  }
  const hM = raw.match(/(?:height|h)\s*(?:=|of|is)?\s*(-?\d+(?:\.\d+)?)/i);
  if (/cylinder/i.test(raw) && hM) {
    const h = Number(hM[1]);
    if (h <= 0) return null;
    const vol = Math.PI * r * r * h;
    const tsa = 2 * Math.PI * r * (r + h);
    return {
      topicId: 'mensuration',
      topicTitle: 'Cylinder Mensuration',
      finalAnswer: `V ≈ ${fmtNum(vol)}, TSA ≈ ${fmtNum(tsa)}`,
      formulaUsed: 'V = πr²h;  TSA = 2πr(r + h)',
      hint: `Hint (Answer withheld): Substitute r = ${r} and h = ${h} into V = πr²h.`,
      commonMistakes: 'Forgetting to square r in πr²h.',
      basicsIntro: 'A cylinder’s volume is base circle area (πr²) multiplied by height h.',
      explanation:
        `Cylinder with r = ${r}, h = ${h}:\n` +
        `1. Volume V = πr²h = π(${r}²)(${h}) ≈ ${fmtNum(vol)} cubic units.\n` +
        `2. Total Surface Area = 2πr(r + h) ≈ ${fmtNum(tsa)} sq units.`,
      sourceLabel: `Deterministic Computation · Mensuration Solver (${lang})`,
    };
  }
  if (/sphere/i.test(raw)) {
    const vol = (4 / 3) * Math.PI * r * r * r;
    const sa = 4 * Math.PI * r * r;
    return {
      topicId: 'mensuration',
      topicTitle: 'Sphere Mensuration',
      finalAnswer: `V ≈ ${fmtNum(vol)}, SA ≈ ${fmtNum(sa)}`,
      formulaUsed: 'V = (4/3)πr³;  SA = 4πr²',
      hint: `Hint (Answer withheld): Substitute r = ${r} into V = (4/3)πr³.`,
      commonMistakes: 'Using r² instead of r³ for sphere volume.',
      basicsIntro: 'Sphere volume scales with r³ while surface area scales with r².',
      explanation:
        `Sphere with r = ${r}:\n` +
        `1. Volume V = (4/3)πr³ ≈ ${fmtNum(vol)} cubic units.\n` +
        `2. Surface Area = 4πr² ≈ ${fmtNum(sa)} sq units.`,
      sourceLabel: `Deterministic Computation · Mensuration Solver (${lang})`,
    };
  }
  if (/circle/i.test(raw)) {
    const area = Math.PI * r * r;
    const circ = 2 * Math.PI * r;
    return {
      topicId: 'mensuration',
      topicTitle: 'Circle Mensuration',
      finalAnswer: `Area ≈ ${fmtNum(area)}, Circumference ≈ ${fmtNum(circ)}`,
      formulaUsed: 'Area = πr²;  Circumference = 2πr',
      hint: `Hint (Answer withheld): Square r = ${r} and multiply by π for area.`,
      commonMistakes: 'Confusing 2πr (circumference) with πr² (area).',
      basicsIntro: 'Circle area is πr²; perimeter (circumference) is 2πr.',
      explanation:
        `Circle with r = ${r}:\n` +
        `1. Area = πr² ≈ ${fmtNum(area)} sq units.\n` +
        `2. Circumference = 2πr ≈ ${fmtNum(circ)} units.`,
      sourceLabel: `Deterministic Computation · Mensuration Solver (${lang})`,
    };
  }
  return null;
}

// 12. Basic Arithmetic & Natural-Language Arithmetic Expressions (e.g., "What is 2+2?", "Calculate (12 - 5) * 3")
function evalPureArithmeticWithPowers(expr: string): number | null {
  const s = normalizeMathInput(expr).replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!s || /[^0-9.+\-*/()^]/.test(s)) return null;
  let pos = 0;

  function parseAddSub(): number | null {
    let left = parseMulDiv();
    if (left === null) return null;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const right = parseMulDiv();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv(): number | null {
    let left = parseUnary();
    if (left === null) return null;
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const right = parseUnary();
      if (right === null) return null;
      if (op === '/' && Math.abs(right) < 1e-15) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parseUnary(): number | null {
    let sign = 1;
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      if (s[pos] === '-') sign *= -1;
      pos++;
    }
    const val = parsePower();
    if (val === null) return null;
    return sign * val;
  }

  function parsePower(): number | null {
    const base = parseAtom();
    if (base === null) return null;
    if (pos < s.length && s[pos] === '^') {
      pos++;
      const exp = parseUnary();
      if (exp === null || Math.abs(exp) > 50) return null;
      const out = Math.pow(base, exp);
      return Number.isFinite(out) ? out : null;
    }
    return base;
  }

  function parseAtom(): number | null {
    if (pos < s.length && s[pos] === '(') {
      pos++;
      const inner = parseAddSub();
      if (inner === null || pos >= s.length || s[pos] !== ')') return null;
      pos++;
      return inner;
    }
    const m = s.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!m) return null;
    pos += m[0].length;
    return Number(m[0]);
  }

  const out = parseAddSub();
  if (out === null || pos !== s.length || !Number.isFinite(out)) return null;
  return out;
}

function trySolveBasicArithmetic(raw: string, lang: TutorLanguage): DeterministicSolveResult | null {
  const s = normalizeMathInput(raw)
    .replace(/^(?:what\s+is|what's|calculate|compute|evaluate|find|solve|simplify)\s+(?:the\s+value\s+of\s+)?/i, '')
    .replace(/[=?.\s]+$/, '')
    .trim();
  // Require at least one operator so bare numbers or prose sentences don't trigger arithmetic
  if (!/[+\-*/×÷^]/.test(s)) return null;
  // Must NOT contain letters or units
  if (/[a-zA-Z]/.test(s)) return null;
  const val = evalPureArithmeticWithPowers(s);
  if (val === null) return null;
  const ansStr = fmtNum(val);
  return {
    topicId: 'arithmetic',
    topicTitle: 'Arithmetic Evaluation',
    finalAnswer: ansStr,
    formulaUsed: 'Standard Order of Operations (BODMAS / PEMDAS)',
    hint: `Hint (Answer withheld): Evaluate parentheses and exponents first, then multiplication/division, then addition/subtraction for ${s}.`,
    commonMistakes: 'Common arithmetic mistake: adding or subtracting before completing multiplication, division, or parentheses.',
    basicsIntro: 'Evaluate arithmetic expressions step by step following standard order of operations (parentheses, exponents, multiplication/division, addition/subtraction).',
    explanation: `Deterministic Arithmetic Evaluation:\nExpression: ${s}\nResult: ${s} = ${ansStr}.`,
    sourceLabel: `Deterministic Computation · Arithmetic Solver (${lang})`,
  };
}

export function tryDeterministicMathSolve(
  query: string,
  lang: TutorLanguage
): DeterministicSolveResult | null {
  return (
    trySolveMatrix2x2(query, lang) ||
    trySolveCompleteDerivative(query, lang) ||
    trySolveBasicIntegration(query, lang) ||
    trySolveTrigExtrema(query, lang) ||
    trySolveCompleteEquation(query, lang) ||
    trySolveCrossProduct(query, lang) ||
    trySolveAP(query, lang) ||
    trySolveCoordinateGeometry(query, lang) ||
    trySolveStatistics(query, lang) ||
    trySolveProbability(query, lang) ||
    trySolveMensuration(query, lang) ||
    trySolveBasicArithmetic(query, lang)
  );
}
