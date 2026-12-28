/**
 * Lyceum — Safe Mathematical & Scientific Equivalence Checker
 *
 * Zero eval() / zero new Function(). Uses deterministic parsers for:
 * - Unordered root sets (e.g. "x = 2, 3" ≡ "x = 3, 2" ≡ "3 and 2" ≡ "±0.5")
 * - Fractions & decimals (e.g. "1/2" ≡ "0.5", "3/2" ≡ "1.5")
 * - Equivalent polynomial expressions (e.g. "2x + 3" ≡ "3 + 2x", "(x-1)(x+1)" ≡ "x^2 - 1")
 * - Adaptive numeric tolerance (preserving small-decimal precision like 0.000001)
 * - Physical units & dimensions (e.g. "250 J" ≡ "0.25 kJ", "1.5 N" ≠ "1.5 J")
 * - Ordered matrices & vectors (e.g. "(0, 0, -1)" ≠ "(0, 0, 1)", "[[-2,1],[3/2,-1/2]]" ≡ "[[-2,1],[1.5,-0.5]]")
 *
 * Safely rejects ambiguous or malformed inputs.
 */

import { parseFullPolynomialExpression } from './mathSolver';

export interface EquivalenceResult {
  correct: boolean;
  reason: string;
  normalizedUser: string;
  answerType: 'matrix' | 'vector' | 'root-set' | 'quantity-unit' | 'polynomial' | 'number' | 'dimensions' | 'text' | 'invalid';
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
  '⁺': '+',
};

export function normalizeMathText(raw: string): string {
  let s = raw
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/');
  // Replace superscripts like 10⁻³ -> 10^-3 or x² -> x^2
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, match => {
    const mapped = match
      .split('')
      .map(ch => SUPERSCRIPT_MAP[ch] ?? ch)
      .join('');
    return `^${mapped}`;
  });
  return s.trim();
}

/**
 * Safe recursive-descent scalar evaluator for numbers, fractions, signs,
 * parentheses, scientific notation (e.g. 2*10^-3, 1e-6), and sqrt(...).
 * NO eval() or new Function().
 */
export function evalSafeScalar(raw: string): number | null {
  const s = normalizeMathText(raw)
    .replace(/\s+/g, '')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√(\d+(?:\.\d+)?)/g, 'sqrt($1)');
  if (!s) return null;
  // Reject any unexpected identifier other than 'e'/'E' in sci-notation or 'sqrt'
  const strippedCheck = s.replace(/sqrt/gi, '');
  if (/[^0-9.+\-*/()^eE]/.test(strippedCheck)) return null;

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
      if (exp === null || Math.abs(exp) > 100) return null;
      const out = Math.pow(base, exp);
      return Number.isFinite(out) ? out : null;
    }
    return base;
  }

  function parseAtom(): number | null {
    if (s.slice(pos, pos + 5).toLowerCase() === 'sqrt(') {
      pos += 5;
      const inner = parseAddSub();
      if (inner === null || inner < 0 || pos >= s.length || s[pos] !== ')') return null;
      pos++;
      return Math.sqrt(inner);
    }
    if (pos < s.length && s[pos] === '(') {
      pos++;
      const inner = parseAddSub();
      if (inner === null || pos >= s.length || s[pos] !== ')') return null;
      pos++;
      return inner;
    }
    const m = s.slice(pos).match(/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if (!m) return null;
    pos += m[0].length;
    const v = Number(m[0]);
    return Number.isFinite(v) ? v : null;
  }

  const out = parseAddSub();
  if (out === null || pos !== s.length || !Number.isFinite(out)) return null;
  return out;
}

function numbersMatch(expectedVal: number, userVal: number, expectedRaw: string): boolean {
  if (!Number.isFinite(expectedVal) || !Number.isFinite(userVal)) return false;
  if (expectedVal === 0) return Math.abs(userVal) <= 1e-9;
  const absExp = Math.abs(expectedVal);
  // Small values (< 0.01) use strict relative tolerance so 0 never matches 0.000001
  if (absExp < 0.01) {
    return Math.abs(expectedVal - userVal) <= Math.max(absExp * 1e-4, 1e-10);
  }
  // Exact integers require high precision (1e-6)
  if (Number.isInteger(expectedVal) && !expectedRaw.includes('.')) {
    return Math.abs(expectedVal - userVal) <= 1e-6;
  }
  // Decimal values with >= 3 decimal digits (e.g. 2.699, 153.938) allow 0.002 rounding tolerance
  const decMatch = expectedRaw.match(/\.(\d+)/);
  if (decMatch && decMatch[1].length >= 3) {
    return Math.abs(expectedVal - userVal) <= Math.max(0.002, absExp * 1e-3);
  }
  return Math.abs(expectedVal - userVal) <= Math.max(1e-4, absExp * 1e-4);
}

// --- 1. MATRIX PARSER (ORDER-PRESERVING) ---
function parseMatrix(raw: string): number[][] | null {
  let s = normalizeMathText(raw).replace(/^[A-Za-z](?:\^-1|⁻¹)?\s*=\s*/, '').trim();
  // Support scalar prefix like (1/5) [[2, -3], [-1, 4]]
  let scalar = 1;
  const prefixMatch = s.match(/^([+-]?(?:\(\s*[^)]+\s*\)|\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?))\s*\*?\s*(\[\[.+)$/);
  if (prefixMatch) {
    const sc = evalSafeScalar(prefixMatch[1]);
    if (sc === null) return null;
    scalar = sc;
    s = prefixMatch[2].trim();
  }
  if (!s.startsWith('[[') || !s.endsWith(']]')) return null;
  const inner = s.slice(1, -1).trim();
  const rowMatches = inner.match(/\[[^\[\]]+\]/g);
  if (!rowMatches) return null;
  // Ensure nothing extraneous outside the rows and commas
  const rebuilt = rowMatches.join(',');
  if (inner.replace(/\s+/g, '') !== rebuilt.replace(/\s+/g, '')) return null;

  const matrix: number[][] = [];
  let expectedCols = -1;
  for (const rowStr of rowMatches) {
    const cells = rowStr
      .slice(1, -1)
      .split(',')
      .map(c => evalSafeScalar(c));
    if (cells.length === 0 || cells.some(c => c === null)) return null;
    if (expectedCols === -1) expectedCols = cells.length;
    else if (cells.length !== expectedCols) return null;
    matrix.push((cells as number[]).map(v => v * scalar));
  }
  return matrix;
}

// --- 2. VECTOR PARSER (ORDER-PRESERVING) ---
function parseVector(raw: string): number[] | null {
  const s = normalizeMathText(raw).replace(/^[A-Za-z][A-Za-z0-9_×*]*\s*=\s*/, '').trim();
  const m = s.match(/^[\(<]([^()<>]+)[\)>]$/);
  if (!m) return null;
  const parts = m[1].split(',');
  if (parts.length < 2) return null;
  const nums = parts.map(p => evalSafeScalar(p));
  if (nums.some(n => n === null)) return null;
  return nums as number[];
}

// --- 3. MATRIX DIMENSIONS PARSER (e.g. "2×4", "1x1", "1 by 1") ---
function parseDimensions(raw: string): [number, number] | null {
  const s = normalizeMathText(raw).toLowerCase().trim();
  const m = s.match(/^(\d+)\s*(?:\*|x|by)\s*(\d+)$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2])];
}

// --- 4. UNIT & DIMENSION TABLE ---
interface UnitDef {
  dim: string;
  factor: number; // conversion factor to base unit for that dimension
}

const UNIT_MAP: Record<string, UnitDef> = {
  // Mass (base: g)
  kg: { dim: 'mass', factor: 1000 },
  kilogram: { dim: 'mass', factor: 1000 },
  kilograms: { dim: 'mass', factor: 1000 },
  g: { dim: 'mass', factor: 1 },
  gram: { dim: 'mass', factor: 1 },
  grams: { dim: 'mass', factor: 1 },
  mg: { dim: 'mass', factor: 0.001 },
  // Force (base: N)
  n: { dim: 'force', factor: 1 },
  newton: { dim: 'force', factor: 1 },
  newtons: { dim: 'force', factor: 1 },
  kn: { dim: 'force', factor: 1000 },
  // Energy / Work (base: J)
  j: { dim: 'energy', factor: 1 },
  joule: { dim: 'energy', factor: 1 },
  joules: { dim: 'energy', factor: 1 },
  kj: { dim: 'energy', factor: 1000 },
  // Power (base: W)
  w: { dim: 'power', factor: 1 },
  watt: { dim: 'power', factor: 1 },
  watts: { dim: 'power', factor: 1 },
  kw: { dim: 'power', factor: 1000 },
  // Velocity (base: m/s)
  'm/s': { dim: 'velocity', factor: 1 },
  'ms^-1': { dim: 'velocity', factor: 1 },
  'km/h': { dim: 'velocity', factor: 1 / 3.6 },
  'km/hr': { dim: 'velocity', factor: 1 / 3.6 },
  kmph: { dim: 'velocity', factor: 1 / 3.6 },
  'cm/s': { dim: 'velocity', factor: 0.01 },
  // Acceleration (base: m/s^2)
  'm/s^2': { dim: 'acceleration', factor: 1 },
  'm/s2': { dim: 'acceleration', factor: 1 },
  'ms^-2': { dim: 'acceleration', factor: 1 },
  'cm/s^2': { dim: 'acceleration', factor: 0.01 },
  // Length (base: m)
  m: { dim: 'length', factor: 1 },
  meter: { dim: 'length', factor: 1 },
  meters: { dim: 'length', factor: 1 },
  metre: { dim: 'length', factor: 1 },
  metres: { dim: 'length', factor: 1 },
  cm: { dim: 'length', factor: 0.01 },
  mm: { dim: 'length', factor: 0.001 },
  km: { dim: 'length', factor: 1000 },
  // Time (base: s)
  s: { dim: 'time', factor: 1 },
  sec: { dim: 'time', factor: 1 },
  second: { dim: 'time', factor: 1 },
  seconds: { dim: 'time', factor: 1 },
  ms: { dim: 'time', factor: 0.001 },
  min: { dim: 'time', factor: 60 },
  h: { dim: 'time', factor: 3600 },
  hr: { dim: 'time', factor: 3600 },
  // Amount of substance (base: mol)
  mol: { dim: 'amount', factor: 1 },
  mole: { dim: 'amount', factor: 1 },
  moles: { dim: 'amount', factor: 1 },
  mmol: { dim: 'amount', factor: 0.001 },
  // Molar mass (base: g/mol)
  'g/mol': { dim: 'molar_mass', factor: 1 },
  'kg/mol': { dim: 'molar_mass', factor: 1000 },
  // Electricity
  v: { dim: 'voltage', factor: 1 },
  volt: { dim: 'voltage', factor: 1 },
  volts: { dim: 'voltage', factor: 1 },
  mv: { dim: 'voltage', factor: 0.001 },
  a: { dim: 'current', factor: 1 },
  amp: { dim: 'current', factor: 1 },
  amps: { dim: 'current', factor: 1 },
  ma: { dim: 'current', factor: 0.001 },
  ohm: { dim: 'resistance', factor: 1 },
  ohms: { dim: 'resistance', factor: 1 },
  'ω': { dim: 'resistance', factor: 1 },
  'kω': { dim: 'resistance', factor: 1000 },
  // Frequency (base: Hz)
  hz: { dim: 'frequency', factor: 1 },
  khz: { dim: 'frequency', factor: 1000 },
  mhz: { dim: 'frequency', factor: 1e6 },
};

function parseQuantityWithUnit(raw: string): { value: number; unit: UnitDef; rawNum: string; unitText: string } | null {
  const s = normalizeMathText(raw)
    .replace(/^(?:[A-Za-zΔ_]+)\s*=\s*/, '')
    .replace(/\([^)]*\)$/, '')
    .trim();
  const m = s.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/\d+(?:\.\d+)?)?(?:[eE][+-]?\d+)?)\s*([A-Za-zΩω/^\-\d]+)$/);
  if (!m) return null;
  const val = evalSafeScalar(m[1]);
  if (val === null) return null;
  const unitKey = m[2].replace(/\s+/g, '').toLowerCase();
  const unit = UNIT_MAP[unitKey];
  if (!unit) return null;
  return { value: val, unit, rawNum: m[1], unitText: m[2] };
}

// --- 5. UNORDERED ROOT SET PARSER ---
function parseRootSet(raw: string): number[] | null {
  let s = normalizeMathText(raw).trim();
  // Must NOT be a vector or matrix
  if (s.startsWith('[') || s.startsWith('(') || s.startsWith('<')) return null;

  // Handle ± notation like "x = ±0.5" or "± 1/2"
  const pmMatch = s.match(/^(?:[a-z]\s*=\s*)?(?:±|\+\/-)\s*(.+)$/i);
  if (pmMatch) {
    const v = evalSafeScalar(pmMatch[1]);
    if (v === null) return null;
    return [-Math.abs(v), Math.abs(v)].sort((a, b) => a - b);
  }

  // Strip surrounding set braces {2, 3}
  if (s.startsWith('{') && s.endsWith('}')) {
    s = s.slice(1, -1).trim();
  }

  // Strip leading variable label like "x =" or "roots ="
  s = s.replace(/^(?:roots?\s*(?:are|=|:)?|[a-z]\s*=\s*)/i, '').trim();

  // Split by comma, semicolon, "and", or "or"
  const rawParts = s
    .split(/(?:,|;|\band\b|\bor\b)/i)
    .map(p => p.replace(/^[a-z]\s*=\s*/i, '').trim())
    .filter(Boolean);

  if (rawParts.length < 2) return null;
  const nums = rawParts.map(p => evalSafeScalar(p));
  if (nums.some(n => n === null)) return null;
  return (nums as number[]).sort((a, b) => a - b);
}

// --- 6. POLYNOMIAL / ALGEBRAIC EQUIVALENCE ---
function parsePolynomialAnswer(raw: string): { poly: Map<number, number>; hasConstC: boolean } | null {
  let s = normalizeMathText(raw)
    .replace(/^(?:f['′]\(x\)|dy\/dx|y|f\(x\))\s*=\s*/i, '')
    .trim();
  const hasConstC = /\+\s*c\s*$/i.test(s);
  if (hasConstC) {
    s = s.replace(/\+\s*c\s*$/i, '').trim();
  }
  if (!/[xX]/.test(s)) return null;
  const poly = parseFullPolynomialExpression(s);
  if (!poly) return null;
  return { poly, hasConstC };
}

function polynomialsEqual(a: Map<number, number>, b: Map<number, number>): boolean {
  const keys = new Set<number>([...a.keys(), ...b.keys()]);
  for (const k of keys) {
    const va = a.get(k) || 0;
    const vb = b.get(k) || 0;
    if (Math.abs(va - vb) > 1e-5) return false;
  }
  return true;
}

// --- MASTER EQUIVALENCE ENTRY POINT ---
export function checkMathematicalEquivalence(expectedRaw: string, userRaw: string): EquivalenceResult {
  const normalizedUser = normalizeMathText(userRaw);
  const normalizedExpected = normalizeMathText(expectedRaw);

  if (!normalizedUser) {
    return { correct: false, reason: 'Empty answer submitted.', normalizedUser: '', answerType: 'invalid' };
  }

  // Reject unsafe or clearly invalid syntax patterns
  if (/[;`${}\[\]]/.test(normalizedUser) && !normalizedUser.startsWith('[[') && !normalizedUser.startsWith('{')) {
    if (/eval|function|script|=>|alert|window|process/i.test(normalizedUser)) {
      return { correct: false, reason: 'Unsupported syntax rejected.', normalizedUser, answerType: 'invalid' };
    }
  }

  // 1. Matrix comparison (order preserved)
  const expMat = parseMatrix(expectedRaw);
  if (expMat) {
    const usrMat = parseMatrix(userRaw);
    if (!usrMat) {
      return {
        correct: false,
        reason: 'Expected a 2D matrix in [[a, b], [c, d]] format with preserved entry order.',
        normalizedUser,
        answerType: 'matrix',
      };
    }
    if (expMat.length !== usrMat.length || expMat[0].length !== usrMat[0].length) {
      return { correct: false, reason: 'Matrix dimensions do not match.', normalizedUser, answerType: 'matrix' };
    }
    for (let r = 0; r < expMat.length; r++) {
      for (let c = 0; c < expMat[r].length; c++) {
        if (!numbersMatch(expMat[r][c], usrMat[r][c], String(expMat[r][c]))) {
          return {
            correct: false,
            reason: `Matrix entry (${r + 1}, ${c + 1}) does not match.`,
            normalizedUser,
            answerType: 'matrix',
          };
        }
      }
    }
    return { correct: true, reason: 'Matrix entries and order verified.', normalizedUser, answerType: 'matrix' };
  }

  // 2. Vector comparison (order preserved)
  const expVec = parseVector(expectedRaw);
  if (expVec) {
    const usrVec = parseVector(userRaw);
    if (!usrVec) {
      return {
        correct: false,
        reason: 'Expected a vector in ordered (x, y, z) form.',
        normalizedUser,
        answerType: 'vector',
      };
    }
    if (expVec.length !== usrVec.length) {
      return { correct: false, reason: 'Vector dimension mismatch.', normalizedUser, answerType: 'vector' };
    }
    for (let i = 0; i < expVec.length; i++) {
      if (!numbersMatch(expVec[i], usrVec[i], String(expVec[i]))) {
        return {
          correct: false,
          reason: `Vector component ${i + 1} does not match (component order matters).`,
          normalizedUser,
          answerType: 'vector',
        };
      }
    }
    return { correct: true, reason: 'Ordered vector components verified.', normalizedUser, answerType: 'vector' };
  }

  // 3. Matrix order / dimensions (e.g. "2×4", "1×1")
  const expDims = parseDimensions(expectedRaw);
  if (expDims) {
    const usrDims = parseDimensions(userRaw);
    if (!usrDims) {
      return { correct: false, reason: 'Expected dimensions in m×n format.', normalizedUser, answerType: 'dimensions' };
    }
    const ok = expDims[0] === usrDims[0] && expDims[1] === usrDims[1];
    return {
      correct: ok,
      reason: ok ? 'Dimensions verified (rows × columns).' : 'Dimension order does not match (rows × columns).',
      normalizedUser,
      answerType: 'dimensions',
    };
  }

  // 4. Unordered root set comparison (e.g., "x = 2, 3" ≡ "x = 3, 2" ≡ "3 and 2")
  const expRoots = parseRootSet(expectedRaw);
  if (expRoots) {
    const usrRoots = parseRootSet(userRaw);
    if (!usrRoots) {
      return {
        correct: false,
        reason: 'Expected all roots (e.g., x = 2, 3 in any order).',
        normalizedUser,
        answerType: 'root-set',
      };
    }
    if (expRoots.length !== usrRoots.length) {
      return {
        correct: false,
        reason: `Expected ${expRoots.length} roots, received ${usrRoots.length}.`,
        normalizedUser,
        answerType: 'root-set',
      };
    }
    for (let i = 0; i < expRoots.length; i++) {
      if (!numbersMatch(expRoots[i], usrRoots[i], String(expRoots[i]))) {
        return { correct: false, reason: 'One or more roots do not match.', normalizedUser, answerType: 'root-set' };
      }
    }
    return {
      correct: true,
      reason: 'Equivalent unordered root set verified.',
      normalizedUser,
      answerType: 'root-set',
    };
  }

  // 5. Physical quantity with units (dimensional check + conversion)
  const expQty = parseQuantityWithUnit(expectedRaw);
  if (expQty) {
    const usrQty = parseQuantityWithUnit(userRaw);
    if (!usrQty) {
      const bareNum = evalSafeScalar(userRaw.replace(/^[A-Za-z]+\s*=\s*/, ''));
      if (bareNum !== null) {
        return {
          correct: false,
          reason: `Include the physical unit (expected dimension: ${expQty.unit.dim}, e.g., ${expQty.unitText}).`,
          normalizedUser,
          answerType: 'quantity-unit',
        };
      }
      return {
        correct: false,
        reason: `Unrecognized unit or format (expected ${expQty.unitText}).`,
        normalizedUser,
        answerType: 'quantity-unit',
      };
    }
    if (expQty.unit.dim !== usrQty.unit.dim) {
      return {
        correct: false,
        reason: `Unit dimension mismatch: submitted ${usrQty.unit.dim} (${usrQty.unitText}), expected ${expQty.unit.dim} (${expQty.unitText}).`,
        normalizedUser,
        answerType: 'quantity-unit',
      };
    }
    const expBase = expQty.value * expQty.unit.factor;
    const usrBase = usrQty.value * usrQty.unit.factor;
    const ok = numbersMatch(expBase, usrBase, expQty.rawNum);
    return {
      correct: ok,
      reason: ok ? 'Equivalent physical quantity and unit verified.' : 'Numerical value does not match after unit conversion.',
      normalizedUser,
      answerType: 'quantity-unit',
    };
  }

  // 6. Polynomial / algebraic expression equivalence (2x + 3 ≡ 3 + 2x, (x-1)(x+1) ≡ x^2 - 1)
  const expPoly = parsePolynomialAnswer(expectedRaw);
  if (expPoly) {
    const usrPoly = parsePolynomialAnswer(userRaw);
    if (!usrPoly) {
      return {
        correct: false,
        reason: 'Expected an equivalent algebraic expression in x.',
        normalizedUser,
        answerType: 'polynomial',
      };
    }
    if (expPoly.hasConstC !== usrPoly.hasConstC) {
      return {
        correct: false,
        reason: expPoly.hasConstC ? 'Include the constant of integration (+ C).' : 'Unexpected + C term.',
        normalizedUser,
        answerType: 'polynomial',
      };
    }
    const ok = polynomialsEqual(expPoly.poly, usrPoly.poly);
    return {
      correct: ok,
      reason: ok ? 'Algebraically equivalent polynomial expression verified.' : 'Polynomial terms are not algebraically equivalent.',
      normalizedUser,
      answerType: 'polynomial',
    };
  }

  // 7. Single numeric / fraction / single-root comparison (e.g. "x = 8" ≡ "8", "1/2" ≡ "0.5", "pH = 2.699" ≡ "2.70")
  const expScalarStr = normalizedExpected.replace(/^(?:[a-zA-Z]{1,4}\s*=\s*)/, '').trim();
  const usrScalarStr = normalizedUser.replace(/^(?:[a-zA-Z]{1,4}\s*=\s*)/, '').trim();
  const expScalar = evalSafeScalar(expScalarStr);
  if (expScalar !== null) {
    // Make sure user didn't pass a mismatched unit like "5 J" for dimensionless "5"
    const usrScalar = evalSafeScalar(usrScalarStr);
    if (usrScalar === null) {
      return {
        correct: false,
        reason: 'Expected a valid numeric or fractional value.',
        normalizedUser,
        answerType: 'number',
      };
    }
    const ok = numbersMatch(expScalar, usrScalar, expScalarStr);
    return {
      correct: ok,
      reason: ok ? 'Equivalent numeric/fractional value verified.' : 'Numerical value does not match.',
      normalizedUser,
      answerType: 'number',
    };
  }

  // 8. Max/min pair comparison (e.g. "max = 7, min = -3" ≡ "min = -3, max = 7")
  const expMax = normalizedExpected.match(/max(?:imum)?\s*=\s*([+-]?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)/i);
  const expMin = normalizedExpected.match(/min(?:imum)?\s*=\s*([+-]?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)/i);
  if (expMax && expMin) {
    const usrMax = normalizedUser.match(/max(?:imum)?\s*=\s*([+-]?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)/i);
    const usrMin = normalizedUser.match(/min(?:imum)?\s*=\s*([+-]?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)/i);
    if (usrMax && usrMin) {
      const eMax = evalSafeScalar(expMax[1]);
      const eMin = evalSafeScalar(expMin[1]);
      const uMax = evalSafeScalar(usrMax[1]);
      const uMin = evalSafeScalar(usrMin[1]);
      if (eMax !== null && eMin !== null && uMax !== null && uMin !== null) {
        const ok = numbersMatch(eMax, uMax, expMax[1]) && numbersMatch(eMin, uMin, expMin[1]);
        return {
          correct: ok,
          reason: ok ? 'Maximum and minimum bounds verified.' : 'Maximum or minimum value does not match.',
          normalizedUser,
          answerType: 'number',
        };
      }
    }
  }

  // 9. Fallback strict case-insensitive compact text match
  const compactE = normalizedExpected.replace(/\s+/g, '').toLowerCase();
  const compactU = normalizedUser.replace(/\s+/g, '').toLowerCase();
  const ok = compactU.length > 0 && compactU === compactE;
  return {
    correct: ok,
    reason: ok ? 'Exact match verified.' : 'Answer does not match expected result.',
    normalizedUser,
    answerType: 'text',
  };
}
