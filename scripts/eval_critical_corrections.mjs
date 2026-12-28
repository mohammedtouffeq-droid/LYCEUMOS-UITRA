/**
 * Lyceum — Critical Corrections Regression Suite (45 Fresh Cases)
 *
 * Covers:
 * - All 7 reproduced classroom grading defects + 18 additional varied classroom grading & contradiction cases
 * - Basic arithmetic & natural-language compound determinant expressions ("What is 2+2?", "Find the determinant of [[1,2],[3,4]] + 9")
 * - Strict non-fallback guard: unsupported calculation requests NEVER return unrelated worked examples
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

const { evaluateClassroomStage, evaluateIndependentExit } = await import(
  '../apps/web/lib/matricesClassroomActivity.ts'
);
const { tryDeterministicMathSolve } = await import('../apps/web/lib/mathSolver.ts');
const { generateGroundedTutorReply } = await import('../apps/web/lib/tutorKnowledgeEngine.ts');

function ask(query, mode = 'step-by-step', language = 'English') {
  return generateGroundedTutorReply({ query, mode, language });
}

const CHECKS = [
  // --- 1. ALL 7 REPRODUCED CLASSROOM GRADING DEFECTS (MUST PASS STRICTLY) ---
  {
    id: 'CG01',
    desc: 'Reproduced #1: Baseline "AB is not defined. 2×4" -> INCORRECT',
    run: () => evaluateClassroomStage('baseline', 'AB is not defined. 2×4').correct === false,
  },
  {
    id: 'CG02',
    desc: 'Reproduced #2: Baseline "Yes, (2×3)(3×4) gives 2×4" -> CORRECT',
    run: () => evaluateClassroomStage('baseline', 'Yes, (2×3)(3×4) gives 2×4').correct === true,
  },
  {
    id: 'CG03',
    desc: 'Reproduced #3: Check Rule "Yes, BA is defined because the inner dimensions do not match" -> INCORRECT',
    run: () =>
      evaluateClassroomStage('check_rule', 'Yes, BA is defined because the inner dimensions do not match').correct ===
      false,
  },
  {
    id: 'CG04',
    desc: 'Reproduced #4: Check Rule "No, the inner dimensions match" -> INCORRECT (contradiction)',
    run: () => evaluateClassroomStage('check_rule', 'No, the inner dimensions match').correct === false,
  },
  {
    id: 'CG05',
    desc: 'Reproduced #5: Guided Practice "12 - 10 = -2" -> INCORRECT (never match 2 inside -2)',
    run: () => evaluateClassroomStage('guided_practice', '12 - 10 = -2').correct === false,
  },
  {
    id: 'CG06',
    desc: 'Reproduced #6: Follow-up 48h "10 - 18 = -80" -> INCORRECT (never match -8 inside -80)',
    run: () => evaluateClassroomStage('followup_48h', '10 - 18 = -80').correct === false,
  },
  {
    id: 'CG07',
    desc: 'Reproduced #7: Class Doubt "I have no idea what sign means" -> INCORRECT + needsTeacherReview',
    run: () => {
      const r = evaluateClassroomStage('class_doubt', 'I have no idea what sign means');
      return r.correct === false && r.needsTeacherReview === true;
    },
  },

  // --- 2. VARIED CLASSROOM GRADING, CONTRADICTION & NEEDS TEACHER REVIEW CASES (18 cases) ---
  {
    id: 'CG08',
    desc: 'Baseline "Yes, AB can be formed and its order is 2 by 4" -> CORRECT',
    run: () => evaluateClassroomStage('baseline', 'Yes, AB can be formed and its order is 2 by 4').correct === true,
  },
  {
    id: 'CG09',
    desc: 'Baseline "No, AB cannot be formed, 2x4" -> INCORRECT',
    run: () => evaluateClassroomStage('baseline', 'No, AB cannot be formed, 2x4').correct === false,
  },
  {
    id: 'CG10',
    desc: 'Baseline "Yes, (2×3)(3×4) gives 3×3" -> INCORRECT (wrong output dimensions)',
    run: () => evaluateClassroomStage('baseline', 'Yes, (2×3)(3×4) gives 3×3').correct === false,
  },
  {
    id: 'CG11',
    desc: 'Baseline "2x4" without stating Yes/can be formed -> Needs Teacher Review (not auto-correct)',
    run: () => {
      const r = evaluateClassroomStage('baseline', '2x4');
      return r.correct === false && r.status === 'needs_teacher_review';
    },
  },
  {
    id: 'CG12',
    desc: 'Check Rule "No, because 4 and 2 do not match" -> CORRECT',
    run: () => evaluateClassroomStage('check_rule', 'No, because 4 and 2 do not match').correct === true,
  },
  {
    id: 'CG13',
    desc: 'Check Rule "No, 4 != 2 so columns of B differ from rows of A" -> CORRECT',
    run: () => evaluateClassroomStage('check_rule', 'No, 4 != 2 so columns of B differ from rows of A').correct === true,
  },
  {
    id: 'CG14',
    desc: 'Check Rule "No, 4 = 2 so inner dimensions are equal" -> INCORRECT (contradiction)',
    run: () => evaluateClassroomStage('check_rule', 'No, 4 = 2 so inner dimensions are equal').correct === false,
  },
  {
    id: 'CG15',
    desc: 'Check Rule "No, I just think it feels wrong" -> Needs Teacher Review (not auto-correct)',
    run: () => {
      const r = evaluateClassroomStage('check_rule', 'No, I just think it feels wrong');
      return r.correct === false && r.status === 'needs_teacher_review';
    },
  },
  {
    id: 'CG16',
    desc: 'Guided Practice "12 + (-10) = 2" -> CORRECT',
    run: () => evaluateClassroomStage('guided_practice', '12 + (-10) = 2').correct === true,
  },
  {
    id: 'CG17',
    desc: 'Guided Practice "12 and -10 give 2" -> CORRECT',
    run: () => evaluateClassroomStage('guided_practice', '12 and -10 give 2').correct === true,
  },
  {
    id: 'CG18',
    desc: 'Guided Practice "12 + 10 = 22" -> INCORRECT with signErrorConfirmed',
    run: () => {
      const r = evaluateClassroomStage('guided_practice', '12 + 10 = 22');
      return r.correct === false && r.signErrorConfirmed === true;
    },
  },
  {
    id: 'CG19',
    desc: 'Guided Practice "12 - 10 = 20" -> INCORRECT (never match 2 inside 20)',
    run: () => evaluateClassroomStage('guided_practice', '12 - 10 = 20').correct === false,
  },
  {
    id: 'CG20',
    desc: 'Guided Practice "12 - 10 = 22" -> INCORRECT (arithmetic inconsistency)',
    run: () => evaluateClassroomStage('guided_practice', '12 - 10 = 22').correct === false,
  },
  {
    id: 'CG21',
    desc: 'Follow-up 48h "10 - 18 = -8" -> CORRECT',
    run: () => evaluateClassroomStage('followup_48h', '10 - 18 = -8').correct === true,
  },
  {
    id: 'CG22',
    desc: 'Follow-up 48h "10 + 18 = 28" -> INCORRECT with signErrorConfirmed',
    run: () => {
      const r = evaluateClassroomStage('followup_48h', '10 + 18 = 28');
      return r.correct === false && r.signErrorConfirmed === true;
    },
  },
  {
    id: 'CG23',
    desc: 'Follow-up 48h "10 - 18 = 8" -> INCORRECT (wrong sign)',
    run: () => evaluateClassroomStage('followup_48h', '10 - 18 = 8').correct === false,
  },
  {
    id: 'CG24',
    desc: 'Class Doubt open-ended prose explanation -> Needs Teacher Review (never auto-mastery)',
    run: () => {
      const r = evaluateClassroomStage('class_doubt', 'A negative number times a positive number gives a negative product');
      return r.correct === false && r.status === 'needs_teacher_review' && r.needsTeacherReview === true;
    },
  },
  {
    id: 'CG25',
    desc: 'Independent Exit "23" without first-product step stays ambiguous (does NOT confirm sign error prematurely)',
    run: () => {
      const r = evaluateIndependentExit('23', '1×1');
      return r.correct === false && r.signErrorStatus === 'ambiguous_needs_first_product';
    },
  },

  // --- 3. TUTOR ARITHMETIC & NATURAL-LANGUAGE COMPOUND DETERMINANTS (12 cases) ---
  {
    id: 'TA01',
    desc: 'Reproduced Tutor #1: "What is 2+2?" -> 4',
    run: () => tryDeterministicMathSolve('What is 2+2?', 'English')?.finalAnswer === '4',
  },
  {
    id: 'TA02',
    desc: 'Reproduced Tutor #2: "Find the determinant of [[1,2],[3,4]] + 9" -> 7',
    run: () => tryDeterministicMathSolve('Find the determinant of [[1,2],[3,4]] + 9', 'English')?.finalAnswer === '7',
  },
  {
    id: 'TA03',
    desc: 'Natural-language compound det subtraction: "determinant of [[2,1],[1,3]] - determinant of [[1,0],[0,1]]" -> 4',
    run: () =>
      tryDeterministicMathSolve('determinant of [[2,1],[1,3]] - determinant of [[1,0],[0,1]]', 'English')
        ?.finalAnswer === '4',
  },
  {
    id: 'TA04',
    desc: 'Natural-language scaled det: "Compute 3 * determinant of [[2,1],[1,4]] - 5" -> 16',
    run: () =>
      tryDeterministicMathSolve('Compute 3 * determinant of [[2,1],[1,4]] - 5', 'English')?.finalAnswer === '16',
  },
  {
    id: 'TA05',
    desc: 'Natural-language single det still works: "Find the determinant of [[7,4],[3,8]]" -> 44',
    run: () => tryDeterministicMathSolve('Find the determinant of [[7,4],[3,8]]', 'English')?.finalAnswer === '44',
  },
  {
    id: 'TA06',
    desc: 'Basic arithmetic BODMAS: "Calculate (12 - 5) * 3 + 4" -> 25',
    run: () => tryDeterministicMathSolve('Calculate (12 - 5) * 3 + 4', 'English')?.finalAnswer === '25',
  },
  {
    id: 'TA07',
    desc: 'Basic arithmetic powers & division: "Evaluate 2^5 / 4 + 3" -> 11',
    run: () => tryDeterministicMathSolve('Evaluate 2^5 / 4 + 3', 'English')?.finalAnswer === '11',
  },
  {
    id: 'TA08',
    desc: 'Basic arithmetic negative numbers: "What is -8 + 15?" -> 7',
    run: () => tryDeterministicMathSolve('What is -8 + 15?', 'English')?.finalAnswer === '7',
  },
  {
    id: 'TA09',
    desc: 'Basic arithmetic decimal: "Compute 1.5 * 4 - 0.5" -> 5.5',
    run: () => tryDeterministicMathSolve('Compute 1.5 * 4 - 0.5', 'English')?.finalAnswer === '5.5',
  },
  {
    id: 'TA10',
    desc: 'Basic arithmetic division by zero rejected cleanly (null)',
    run: () => tryDeterministicMathSolve('What is 10 / 0?', 'English') === null,
  },
  {
    id: 'TA11',
    desc: 'Tutor Hint mode on "What is 18 * 4 + 3?" withholds 75',
    run: () => {
      const r = ask('What is 18 * 4 + 3?', 'hint');
      return r.grounded && !r.answer.includes('75');
    },
  },
  {
    id: 'TA12',
    desc: 'Tutor Test-Me mode on "Find the determinant of [[1,2],[3,4]] + 9" withholds 7 and sets expectedAnswer=7',
    run: () => {
      const r = ask('Find the determinant of [[1,2],[3,4]] + 9', 'test-me');
      return r.grounded && !/\b7\b/.test(r.answer) && r.checkQuestion?.expectedAnswer === '7';
    },
  },

  // --- 4. NO UNRELATED WORKED EXAMPLES FOR UNSUPPORTED CALCULATIONS (8 cases) ---
  {
    id: 'NF01',
    desc: 'Unsupported compound inverse "inverse of [[1,2],[3,4]] + 5" does NOT dump Matrix Inverse worked example',
    run: () => {
      const r = ask('inverse of [[1,2],[3,4]] + 5');
      return !r.grounded && r.topicId === 'unsupported-calculation' && !r.answer.includes('[[2, 1], [5, 3]]');
    },
  },
  {
    id: 'NF02',
    desc: 'Unsupported symbolic det "det([[1,2],[3,4]]) + x" does NOT dump Matrix Inverse worked example',
    run: () => {
      const r = ask('det([[1,2],[3,4]]) + x');
      return !r.grounded && r.topicId === 'unsupported-calculation' && !r.answer.includes('[[2, 1], [5, 3]]');
    },
  },
  {
    id: 'NF03',
    desc: 'Unsupported 3x3 determinant "Find determinant of [[1,2,3],[4,5,6],[7,8,9]]" does NOT dump 2x2 worked example',
    run: () => {
      const r = ask('Find determinant of [[1,2,3],[4,5,6],[7,8,9]]');
      return !r.grounded && r.topicId === 'unsupported-calculation' && !r.answer.includes('[[2, 1], [5, 3]]');
    },
  },
  {
    id: 'NF04',
    desc: 'Unsupported non-polynomial derivative "Differentiate sin(x^2) + x" does NOT dump (3x^2+1)^4 worked example',
    run: () => {
      const r = ask('Differentiate sin(x^2) + x');
      return !r.grounded && r.topicId === 'unsupported-calculation' && !r.answer.includes('24x(3x');
    },
  },
  {
    id: 'NF05',
    desc: 'Unsupported cubic equation "Solve x^3 - 1 = 0" does NOT dump x^2 - 5x + 6 worked example',
    run: () => {
      const r = ask('Solve x^3 - 1 = 0');
      return !r.grounded && r.topicId === 'unsupported-calculation' && !r.answer.includes('x² − 5x + 6');
    },
  },
  {
    id: 'NF06',
    desc: 'Unsupported trig+poly extrema "Find max/min of 3cosx + 4sinx + x^2" does NOT dump sin 75 worked example',
    run: () => {
      const r = ask('Find max/min of 3cosx + 4sinx + x^2');
      return !r.grounded && r.topicId === 'unsupported-calculation' && !r.answer.includes('sin 75');
    },
  },
  {
    id: 'NF07',
    desc: 'Conceptual question "Explain Matrices inverse" STILL returns reviewed Matrices lesson',
    run: () => {
      const r = ask('Explain Matrices inverse', 'basics');
      return r.grounded && r.topicId === 'matrices' && r.answer.includes('ad − bc');
    },
  },
  {
    id: 'NF08',
    desc: 'Conceptual question "Quadratic equations discriminant" STILL returns reviewed Quadratics lesson',
    run: () => {
      const r = ask('Quadratic equations discriminant', 'basics');
      return r.grounded && r.topicId === 'quadratics' && r.answer.includes('b² − 4ac');
    },
  },
];

let passed = 0;
const failures = [];
for (const c of CHECKS) {
  try {
    const ok = Boolean(c.run());
    if (ok) passed += 1;
    else failures.push({ id: c.id, desc: c.desc });
  } catch (err) {
    failures.push({ id: c.id, desc: c.desc, error: String(err) });
  }
}

console.log(`CRITICAL_CORRECTIONS_EVAL_TOTAL=${CHECKS.length} PASSED=${passed} FAILED=${failures.length}`);
if (failures.length > 0) {
  console.log('FAILURES:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
