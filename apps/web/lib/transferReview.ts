import { transferBank } from './matrixTransferBank';

export type Result = 'sign' | 'products' | 'addition' | 'shape' | 'correct';
export type Attempt = {
  item: number;
  result: Result;
  first: number;
  second: number;
  sum: number;
  size: string;
  at: string;
};
type Evidence = {
  independentExit: null | { correct: boolean; submittedAt: string; signErrorStatus: string };
  followup48h: null | { correct: boolean; review?: boolean };
  transfers?: Attempt[];
};
export const followupDelay = 48 * 3600_000;

// Alternate operand positions after success. A sign mistake first gets a
// fresh example in the same position. Never recycle a scored item.
export function nextTransfer(evidence: Evidence, seat: number) {
  const exit = evidence.independentExit;
  const history = evidence.transfers ?? [];
  if (!exit || exit.signErrorStatus === 'ambiguous_needs_first_product' || history.length >= transferBank.length) return null;
  const last = history.at(-1);
  const used = new Set(history.map(t => t.item));
  const target = last ? (Math.floor(last.item % 8 / 2) + (last.result === 'sign' ? 0 : 1)) % 4
    : exit.signErrorStatus === 'confirmed_sign_error' ? 0 : seat % 4;
  const start = ((seat * 3 + history.length) * 8 + target * 2 + history.length % 2) % transferBank.length;
  for (const stride of [8, 2, 1]) {
    for (let j = 0; j < transferBank.length; j += stride) {
      const item = (start + j) % transferBank.length;
      if (used.has(item)) continue;
      const [a,b,c,d] = transferBank[item];
      return { item, prompt: `[ ${a}, ${b} ] × [ ${c}, ${d} ]ᵀ` };
    }
  }
  return null;
}

export function gradeTransfer(item: number, body: Record<string, unknown>, at: string): Attempt | null {
  const values = [body.first, body.second, body.sum].map(x =>
    String(x ?? '')
      .trim()
      .replace(/[−–—]/g, '-')
      .replace(/^([+-])\s+(\d)/, '$1$2')
      .replace(/\.0+$/, '')
  );
  const size = String(body.size ?? '').trim().replace(/^(\d+)\s*(?:x|×|by|\*)\s*(\d+)$/i,'$1×$2');
  if (!transferBank[item] || !/^[1-9]\d?×[1-9]\d?$/.test(size) || !values.every(x => /^[+-]?\d{1,4}$/.test(x))) return null;
  const [first, second, sum] = values.map(Number);
  const [a,b,c,d] = transferBank[item];
  const left = a*c, right = b*d;
  const result: Result = Math.abs(first) !== Math.abs(left) || Math.abs(second) !== Math.abs(right)
    ? 'products' : first !== left || second !== right ? 'sign'
    : sum !== left + right ? 'addition' : size !== '1×1' ? 'shape' : 'correct';
  return { item, first, second, sum, size, result, at };
}

export const explanations = {
  sign: ['The magnitudes match. Decide the sign of each product before multiplying.', 'Dono products ki value sahi hai. Pehle har product ka sign check karo.'],
  products: ['Multiply corresponding entries in order. Check both products before adding.', 'Pehla number pehle se, doosra doosre se multiply karo.'],
  addition: ['Both products match. Add the signed numbers on a number line.', 'Dono products sahi hain. Ab sign ke saath jodo.'],
  shape: ['The sum matches. Use the outside dimensions for the output size.', 'Sum sahi hai. Bahar wale dimensions se size likho.'],
  correct: ['All four entries match. Now try a different position for the negative number.', 'Chaaron sahi hain. Ab negative number ko doosri jagah rakh kar dekho.']
};

export function describeAttempt(a: Attempt) {
  const [w,x,y,z] = transferBank[a.item];
  return { ...a, solution: `(${w}) × (${y}) + (${x}) × (${z}) = ${w*y} + (${x*z}) = ${w*y+x*z} · 1×1` };
}

export function classEvidence(group: Evidence[], now = Date.now()) {
  const totals = { tried:0, firstCorrect:0, latestCorrect:0, recovered:0, due:0, scheduled:0, pending:0,
    held:0, improved:0, slipped:0, revisit:0, sign:0, shape:0, addition:0, products:0 };
  for (const learner of group) {
    const attempts = learner.transfers ?? [];
    const last = attempts.at(-1);
    if (last) {
      totals.tried++;
      if (attempts[0].result === 'correct') totals.firstCorrect++;
      if (last.result === 'correct') {
        totals.latestCorrect++;
        if (attempts[0].result !== 'correct') totals.recovered++;
      } else totals[last.result]++;
    }
    const exit = learner.independentExit;
    if (!exit) continue;
    const later = learner.followup48h;
    if (later?.review) totals.pending++;
    else if (later) {
      if (later.correct) exit.correct ? totals.held++ : totals.improved++;
      else exit.correct ? totals.slipped++ : totals.revisit++;
    } else if (now >= Date.parse(exit.submittedAt) + followupDelay) totals.due++;
    else totals.scheduled++;
  }
  return totals;
}

export type TransferView = {
  next: ReturnType<typeof nextTransfer>;
  last: ReturnType<typeof describeAttempt> | null;
  count: number;
};

