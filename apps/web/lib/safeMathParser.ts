/**
 * Lyceum OS — Zero-Eval Safe Mathematical Expression Parser & Numerical Calculus Engine
 *
 * Supports:
 * - +, -, *, /, ^ (right-associative power, standard -x^2 = -(x^2) precedence)
 * - Implicit multiplication: 2x, 3sin(x), (x+1)(x-1), x(x+2), 2pi
 * - Constants: pi, e
 * - Functions: sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, sqrt, cbrt, abs, ln, log, exp, floor, ceil, sign
 * - High-precision central-difference derivatives, composite Simpson's integral, root & extrema detection
 */

type TokenType = 'num' | 'ident' | 'op' | 'lparen' | 'rparen';

interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS: Record<string, (v: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  sign: Math.sign,
};

function tokenize(raw: string): Token[] {
  const input = raw.trim().replace(/π/g, 'pi').replace(/−/g, '-');
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let seenDot = false;
      while (i < input.length && (/[0-9]/.test(input[i]) || (input[i] === '.' && !seenDot))) {
        if (input[i] === '.') seenDot = true;
        numStr += input[i++];
      }
      if (numStr === '.') throw new Error('Unexpected decimal point');
      tokens.push({ type: 'num', value: numStr });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        ident += input[i++];
      }
      const lower = ident.toLowerCase();
      if (lower in FUNCTIONS || lower === 'x' || lower === 'pi' || lower === 'e') {
        tokens.push({ type: 'ident', value: lower });
      } else {
        // Handle adjacent single-letter terms like "xe" or unknown identifiers clearly
        throw new Error(`Unknown symbol "${ident}"`);
      }
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }
    throw new Error(`Unsupported character "${ch}"`);
  }

  // Insert implicit '*' tokens where mathematically valid:
  // e.g. 2 x, 2 (, ) (, ) x, x (, pi x, 2 sin(x)
  const out: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    if (out.length > 0) {
      const prev = out[out.length - 1];
      const prevIsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !(prev.value in FUNCTIONS));
      const curStartsFactor = cur.type === 'lparen' || cur.type === 'ident' || cur.type === 'num';
      if (prevIsValue && curStartsFactor) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }

  return out;
}

type EvalNode = (x: number) => number;

export interface CompiledMathExpression {
  fn: EvalNode | null;
  error: string | null;
}

export function compileMathExpression(raw: string): CompiledMathExpression {
  const cleaned = raw.trim();
  if (!cleaned) return { fn: null, error: 'Empty expression' };

  try {
    const tokens = tokenize(cleaned);
    let pos = 0;

    function peek(): Token | undefined {
      return tokens[pos];
    }

    function consume(): Token {
      return tokens[pos++];
    }

    // expr := term (('+' | '-') term)*
    function parseExpr(): EvalNode {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        const l = left;
        left = op === '+' ? x => l(x) + right(x) : x => l(x) - right(x);
      }
      return left;
    }

    // term := unary (('*' | '/') unary)*
    function parseTerm(): EvalNode {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        const l = left;
        left = op === '*' ? x => l(x) * right(x) : x => l(x) / right(x);
      }
      return left;
    }

    // unary := ('+' | '-') unary | power
    function parseUnary(): EvalNode {
      if (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const operand = parseUnary();
        return op === '-' ? x => -operand(x) : operand;
      }
      return parsePower();
    }

    // power := primary ('^' unary)?   (right-associative, supports 2^-x)
    function parsePower(): EvalNode {
      const base = parsePrimary();
      if (peek()?.type === 'op' && peek()!.value === '^') {
        consume();
        const expNode = parseUnary();
        return x => Math.pow(base(x), expNode(x));
      }
      return base;
    }

    // primary := num | ident | ident '(' expr ')' | '(' expr ')'
    function parsePrimary(): EvalNode {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');

      if (tok.type === 'num') {
        consume();
        const val = Number(tok.value);
        return () => val;
      }

      if (tok.type === 'ident') {
        consume();
        if (tok.value === 'x') return x => x;
        if (tok.value === 'pi') return () => Math.PI;
        if (tok.value === 'e') return () => Math.E;
        if (tok.value in FUNCTIONS) {
          const fnImpl = FUNCTIONS[tok.value];
          if (peek()?.type !== 'lparen') {
            throw new Error(`Expected "(" after ${tok.value}`);
          }
          consume(); // '('
          const arg = parseExpr();
          if (peek()?.type !== 'rparen') {
            throw new Error(`Missing closing ")" for ${tok.value}(...)`);
          }
          consume(); // ')'
          return x => fnImpl(arg(x));
        }
        throw new Error(`Unknown identifier "${tok.value}"`);
      }

      if (tok.type === 'lparen') {
        consume();
        const inner = parseExpr();
        if (peek()?.type !== 'rparen') {
          throw new Error('Missing closing ")"');
        }
        consume();
        return inner;
      }

      throw new Error(`Unexpected token "${tok.value}"`);
    }

    const root = parseExpr();
    if (pos < tokens.length) {
      throw new Error(`Unexpected token "${tokens[pos].value}"`);
    }
    return { fn: root, error: null };
  } catch (err: any) {
    return { fn: null, error: err?.message || 'Invalid syntax' };
  }
}

export function numDerivative(fn: EvalNode, x: number, h = 1e-4): number {
  const f1 = fn(x + h);
  const f_1 = fn(x - h);
  const f2 = fn(x + 2 * h);
  const f_2 = fn(x - 2 * h);
  if (![f1, f_1, f2, f_2].every(Number.isFinite)) {
    return (f1 - f_1) / (2 * h);
  }
  return (-f2 + 8 * f1 - 8 * f_1 + f_2) / (12 * h);
}

export function simpsonIntegral(fn: EvalNode, a: number, b: number, steps = 200): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (Math.abs(b - a) < 1e-9) return 0;
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  const fa = fn(a);
  const fb = fn(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;

  let sum = fa + fb;
  for (let i = 1; i < n; i++) {
    const val = fn(a + i * h);
    if (!Number.isFinite(val)) return null;
    sum += (i % 2 === 0 ? 2 : 4) * val;
  }
  const result = (sum * h) / 3;
  return Number.isFinite(result) ? result : null;
}

export interface CriticalPoint {
  kind: 'root' | 'max' | 'min';
  x: number;
  y: number;
}

function bisect(g: (x: number) => number, lo: number, hi: number, iterations = 28): number {
  let a = lo;
  let b = hi;
  let fa = g(a);
  for (let i = 0; i < iterations; i++) {
    const mid = 0.5 * (a + b);
    const fm = g(mid);
    if (!Number.isFinite(fm)) break;
    if (Math.abs(fm) < 1e-10) return mid;
    if ((fa > 0 && fm > 0) || (fa < 0 && fm < 0)) {
      a = mid;
      fa = fm;
    } else {
      b = mid;
    }
  }
  return 0.5 * (a + b);
}

export function findRootsAndExtrema(
  fn: EvalNode,
  xMin: number,
  xMax: number,
  samples = 320
): CriticalPoint[] {
  const points: CriticalPoint[] = [];
  const dx = (xMax - xMin) / samples;
  if (!Number.isFinite(dx) || dx <= 0) return points;

  const dedupePush = (pt: CriticalPoint) => {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
    const exists = points.some(
      p => p.kind === pt.kind && Math.abs(p.x - pt.x) < Math.max(0.05, dx * 2)
    );
    if (!exists && points.length < 18) points.push(pt);
  };

  let prevX = xMin;
  let prevY = fn(prevX);
  let prevD = numDerivative(fn, prevX);

  for (let i = 1; i <= samples; i++) {
    const curX = xMin + i * dx;
    const curY = fn(curX);
    const curD = numDerivative(fn, curX);

    // Root check (guard against vertical asymptote jump)
    if (Number.isFinite(prevY) && Number.isFinite(curY)) {
      if (Math.abs(curY) < 1e-6) {
        dedupePush({ kind: 'root', x: curX, y: 0 });
      } else if (prevY * curY < 0 && Math.abs(curY - prevY) < 40) {
        const rootX = bisect(fn, prevX, curX);
        const rootY = fn(rootX);
        if (Math.abs(rootY) < 0.05) {
          dedupePush({ kind: 'root', x: rootX, y: 0 });
        }
      }
    }

    // Local extrema check via derivative sign change
    if (Number.isFinite(prevD) && Number.isFinite(curD)) {
      if (prevD * curD < 0 && Math.abs(curD - prevD) < 80) {
        const extX = bisect(t => numDerivative(fn, t), prevX, curX);
        const extY = fn(extX);
        if (Number.isFinite(extY) && Math.abs(extY) < 1e4) {
          dedupePush({
            kind: prevD > 0 && curD < 0 ? 'max' : 'min',
            x: extX,
            y: extY,
          });
        }
      }
    }

    prevX = curX;
    prevY = curY;
    prevD = curD;
  }

  return points;
}
