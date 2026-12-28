/**
 * L05-C New Mathematical Regression Suite (Compound Matrix Expressions & Precision)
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

const NEW_CASES = [
  { id: 'N01', q: 'det([[1,2],[3,4]])+5', expect: /^3$/ },
  { id: 'N02', q: 'det([[1,2],[3,4]])-det([[1,0],[0,1]])', expect: /^-3$/ },
  { id: 'N03', q: 'det([[0.001,0],[0,0.001]])', expect: /^0\.000001$/ },
  { id: 'N04', q: '2 * det([[3,1],[2,4]]) - 5', expect: /^15$/ },
  { id: 'N05', q: 'det([[2,1],[1,3]]) + det([[4,2],[1,2]])', expect: /^11$/ },
  { id: 'N06', q: 'det([[1,2],[3,4]]) + x', expectNull: true },
  { id: 'N07', q: 'inverse of [[1,2],[3,4]] + 5', expectNull: true },
];

let passed = 0;
const failures = [];
for (const c of NEW_CASES) {
  const res = tryDeterministicMathSolve(c.q, 'English');
  if (c.expectNull) {
    if (res === null) passed++;
    else failures.push({ id: c.id, q: c.q, expected: 'null', got: res.finalAnswer });
  } else {
    if (res && c.expect.test(res.finalAnswer)) passed++;
    else failures.push({ id: c.id, q: c.q, expected: String(c.expect), got: res?.finalAnswer ?? 'null' });
  }
}

console.log(`L05C_NEW_MATH_TOTAL=${NEW_CASES.length} PASSED=${passed} FAILED=${failures.length}`);
if (failures.length > 0) {
  console.log('FAILURES:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
