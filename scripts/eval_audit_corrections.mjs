/**
 * Independent Audit Correction Regression Suite (40 Cases)
 * - All 6 reproduced mathematical defects from independent quality review
 * - 30 additional varied mathematical inputs (edge cases, reordered terms, unsupported inputs)
 * - 4 teaching-mode checks on det([[7,4],[3,8]]) (basics, hint, test-me, find-mistake)
 */
import { registerHooks } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !specifier.endsWith('.ts') && !specifier.endsWith('.js') && context.parentURL) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const tsCandidate = path.resolve(parentDir, `${specifier}.ts`);
      if (fs.existsSync(tsCandidate)) {
        return { url: pathToFileURL(tsCandidate).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const { tryDeterministicMathSolve } = await import('../apps/web/lib/mathSolver.ts');
const { generateGroundedTutorReply } = await import('../apps/web/lib/tutorKnowledgeEngine.ts');

const MATH_CASES = [
  // --- 6 REPRODUCED AUDIT DEFECTS ---
  { id: 'A01', q: 'inverse of [[1,2],[3,4]]', expect: /\[\[-2, 1\], \[1\.5, -0\.5\]\]/ },
  { id: 'A02', q: 'differentiate (x+1)(x-1)+3x', expect: /^2x \+ 3$/ },
  { id: 'A03', q: 'max/min 3cosx+4sinx+2', expect: /^max = 7, min = -3$/ },
  { id: 'A04', q: 'x²=0.25', expect: /^x = -0\.5, 0\.5$/ },
  { id: 'A05', q: '2+x²-3x=0', expect: /^x = 1, 2$/ },
  { id: 'A06', q: 'cross product of B and A where A=(1,0,0), B=(0,1,0)', expect: /^\(0, 0, -1\)$/ },

  // --- 30 ADDITIONAL VARIED MATH CASES (EDGE CASES, REORDERED TERMS, UNSUPPORTED) ---
  { id: 'V01', q: 'inverse of [[2,1],[5,3]]', expect: /\[\[3, -1\], \[-5, 2\]\]/ },
  { id: 'V02', q: 'inverse of [[2,4],[1,2]]', expect: /singular/i },
  { id: 'V03', q: 'inverse of [[4,3],[1,2]]', expect: /\[\[0\.4, -0\.6\], \[-0\.2, 0\.8\]\]/ },
  { id: 'V04', q: 'det([[7,4],[3,8]])', expect: /^44$/ },
  { id: 'V05', q: 'determinant of [[-3, 5], [2, -4]]', expect: /^2$/ },
  { id: 'V06', q: 'differentiate (x^2-3)(4x^3+1)', expect: /^20x\^4 - 36x\^2 \+ 2x$/ },
  { id: 'V07', q: 'differentiate (x+2)^2 + 5x - 1', expect: /^2x \+ 9$/ },
  { id: 'V08', q: 'differentiate 3x(x^2-2) - 4x', expect: /^9x\^2 - 10$/ },
  { id: 'V09', q: 'differentiate 7', expect: /^0$/ },
  { id: 'V10', q: 'differentiate (2x-1)(x+3) - (x-1)(x+1)', expect: /^2x \+ 5$/ },
  { id: 'V11', q: 'differentiate sin(x^2) + x', expectNull: true }, // Must NOT silently drop sin(x^2)!
  { id: 'V12', q: 'max/min of 5cosx + 12sinx - 4', expect: /^max = 9, min = -17$/ },
  { id: 'V13', q: 'max/min of 4sinx - 3cosx + 10', expect: /^max = 15, min = 5$/ },
  { id: 'V14', q: 'max/min of 8cosx + 6sinx', expect: /^max = 10, min = -10$/ },
  { id: 'V15', q: 'max/min of 3cosx + 4sinx + x^2', expectNull: true }, // Must NOT silently drop +x^2!
  { id: 'V16', q: 'x^2 = 9', expect: /^x = -3, 3$/ },
  { id: 'V17', q: 'x^2 = 0', expect: /^x = 0$/ },
  { id: 'V18', q: 'x^2 = -4', expect: /No real roots/ },
  { id: 'V19', q: '6 - 5x + x^2 = 0', expect: /^x = 2, 3$/ },
  { id: 'V20', q: '3x - 2 = x^2', expect: /^x = 1, 2$/ },
  { id: 'V21', q: '2x^2 - 8 = 0', expect: /^x = -2, 2$/ },
  { id: 'V22', q: 'x^2 - 11x + 24 = 0', expect: /^x = 3, 8$/ },
  { id: 'V23', q: '(x-4)(x+2) = 0', expect: /^x = -2, 4$/ },
  { id: 'V24', q: '5x - 15 = 25', expect: /^x = 8$/ },
  { id: 'V25', q: '2x + 7 = 5x - 8', expect: /^x = 5$/ },
  { id: 'V26', q: 'x^3 - 1 = 0', expectNull: true }, // Cubic unsupported — must NOT mis-solve!
  { id: 'V27', q: 'A × B where A=(2,1,-1), B=(-1,2,4)', expect: /^\(6, -7, 5\)$/ },
  { id: 'V28', q: 'B × A where A=(2,1,-1), B=(-1,2,4)', expect: /^\(-6, 7, -5\)$/ },
  { id: 'V29', q: 'cross product of u and v where u=(0,0,1), v=(1,0,0)', expect: /^\(0, 1, 0\)$/ },
  { id: 'V30', q: 'cross product of v and u where u=(0,0,1), v=(1,0,0)', expect: /^\(0, -1, 0\)$/ },
];

let passed = 0;
const failures = [];

for (const c of MATH_CASES) {
  const res = tryDeterministicMathSolve(c.q, 'English');
  if (c.expectNull) {
    if (res === null) passed++;
    else failures.push({ id: c.id, q: c.q, expected: 'null (unsupported)', got: res.finalAnswer });
  } else {
    if (res && c.expect.test(res.finalAnswer)) passed++;
    else failures.push({ id: c.id, q: c.q, expected: String(c.expect), got: res?.finalAnswer ?? 'null' });
  }
}

// --- 4 TEACHING MODE REGRESSION CHECKS ON det([[7,4],[3,8]]) ---
const qDet = 'det([[7,4],[3,8]])';
const rBasics = generateGroundedTutorReply({ query: qDet, mode: 'basics', language: 'English' });
const rHint = generateGroundedTutorReply({ query: qDet, mode: 'hint', language: 'English' });
const rTest = generateGroundedTutorReply({ query: qDet, mode: 'test-me', language: 'English' });
const rMistake = generateGroundedTutorReply({ query: qDet, mode: 'find-mistake', language: 'English' });

const modeChecks = [
  { id: 'T01-basics', ok: rBasics.grounded && rBasics.answer.includes('44') && rBasics.answer.includes('area scaling') },
  { id: 'T02-hint', ok: rHint.grounded && !rHint.answer.includes('44') && rHint.answer.includes('7 × 8') },
  { id: 'T03-test-me', ok: rTest.grounded && !rTest.answer.includes('44') && rTest.checkQuestion?.expectedAnswer === '44' },
  { id: 'T04-find-mistake', ok: rMistake.grounded && !rMistake.answer.includes('44') && rMistake.answer.includes('Paste your worked steps') },
];

for (const mc of modeChecks) {
  if (mc.ok) passed++;
  else failures.push({ id: mc.id, got: 'mode check failed' });
}

const total = MATH_CASES.length + modeChecks.length;
console.log(`AUDIT_REGRESSION_TOTAL=${total} PASSED=${passed} FAILED=${failures.length}`);
if (failures.length > 0) {
  console.log('FAILURES:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
