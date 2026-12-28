/**
 * Lyceum L05-D & Today Delivery — Fresh 40-Case Regression Suite
 *
 * Covers:
 * - Chemistry semantic quantity order-independence, unit conversions, scientific notation pH,
 *   hydroxide/base pH at 25°C, and ambiguous molarity / temperature / weak-acid rejections
 * - Physics unit conversions (g->kg, km/h->m/s, cm/s^2, kOhm, mA) and strict dimensional validation
 *   with zero generic-lesson fallback on invalid calculations
 * - Safe Mathematical Equivalence Checking (unordered root sets, fractions/decimals, polynomials,
 *   adaptive small-decimal tolerance, units & dimensions, ordered matrices & vectors, unsafe syntax rejection)
 * - Shared Teaching-Mode Policy across Math, Physics & Chemistry (hint, test-me, find-mistake, simpler, exam-prep)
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

const { generateGroundedTutorReply, checkDeterministicMathAnswer } = await import(
  '../apps/web/lib/tutorKnowledgeEngine.ts'
);
const { checkMathematicalEquivalence } = await import('../apps/web/lib/mathEquivalence.ts');

function ask(query, mode = 'step-by-step', language = 'English') {
  return generateGroundedTutorReply({ query, mode, language });
}

const CHECKS = [
  // --- 1. CHEMISTRY SEMANTIC PARSING & ACID-BASE (12 cases) ---
  {
    id: 'CH01',
    desc: 'Mass first, molar mass second -> 5 mol',
    run: () => /5 mol/.test(ask('90 g mass, 18 g/mol molar mass').answer),
  },
  {
    id: 'CH02',
    desc: 'Molar mass first, mass second -> 5 mol (order-independent)',
    run: () => /5 mol/.test(ask('Calculate moles for molar mass 18 g/mol and mass 90 g').answer),
  },
  {
    id: 'CH03',
    desc: 'Unseen reordered mole question with kg conversion (0.176 kg, 44 g/mol -> 4 mol)',
    run: () => /4 mol/.test(ask('Molar mass is 44 g/mol and sample mass is 0.176 kg, find moles').answer),
  },
  {
    id: 'CH04',
    desc: 'Mass from moles calculation (molar mass 58.5 g/mol, 2 mol -> 117 g)',
    run: () => /117 g/.test(ask('Find mass for 2 mol with molar mass 58.5 g/mol').answer),
  },
  {
    id: 'CH05',
    desc: '[H+] = 2 x 10^-3 M -> pH ≈ 2.699',
    run: () => /2\.699/.test(ask('Find pH for [H+] = 2 × 10^-3 M').answer),
  },
  {
    id: 'CH06',
    desc: 'Unseen sci-notation [H+] = 5 x 10^-4 M (Unicode superscript) -> pH ≈ 3.301',
    run: () => /3\.301/.test(ask('Find pH for [H⁺] = 5 × 10⁻⁴ M').answer),
  },
  {
    id: 'CH07',
    desc: '10^-3 M NaOH at 25 C -> pH = 11 Basic (NOT 3 acidic!)',
    run: () => {
      const a = ask('Find pH for 10^-3 M NaOH at 25 C').answer;
      return /\b11\b/.test(a) && /Basic/i.test(a) && !/Acidic/i.test(a);
    },
  },
  {
    id: 'CH08',
    desc: 'Unseen strong base 2 x 10^-4 M KOH at 25 C -> pH ≈ 10.301 Basic',
    run: () => {
      const a = ask('Calculate pH of 2 × 10^-4 M KOH at 25 °C').answer;
      return /10\.301/.test(a) && /Basic/i.test(a);
    },
  },
  {
    id: 'CH09',
    desc: 'Diprotic strong base 5 x 10^-4 M Ca(OH)2 -> [OH-] = 10^-3 -> pH = 11',
    run: () => /\b11\b/.test(ask('Find pH for 5 × 10^-4 M Ca(OH)2 at 25 C').answer),
  },
  {
    id: 'CH10',
    desc: 'Ambiguous molarity alone ("Find pH for 10^-3 M solution") asks for missing chemical context',
    run: () => {
      const a = ask('Find pH for 10^-3 M solution').answer;
      return /Missing chemical context|ambiguous|specify/i.test(a) && !/Classification at 25 °C: Acidic/i.test(a);
    },
  },
  {
    id: 'CH11',
    desc: 'Weak acid without Ka ("0.1 M CH3COOH") asks for Ka instead of guessing',
    run: () => /Ka or Kb|weak acid/i.test(ask('Find pH for 0.1 M CH3COOH').answer),
  },
  {
    id: 'CH12',
    desc: 'Non-25°C base pH ("10^-3 M NaOH at 60 °C") flags temperature / Kw assumption',
    run: () => /Non-standard temperature|Kw/i.test(ask('Find pH for 10^-3 M NaOH at 60 °C').answer),
  },

  // --- 2. PHYSICS UNIT CONVERSION & DIMENSIONAL VALIDATION (8 cases) ---
  {
    id: 'PH01',
    desc: 'Force for 500 g and 3 m/s^2 -> 1.5 N',
    run: () => /1\.5 N/.test(ask('Find force for 500 g and 3 m/s²').answer),
  },
  {
    id: 'PH02',
    desc: 'Kinetic energy for 5 kg at 36 km/h -> 250 J',
    run: () => /250 J/.test(ask('Find kinetic energy for 5 kg at 36 km/h').answer),
  },
  {
    id: 'PH03',
    desc: 'Unseen KE with grams and km/h: 2000 g at 72 km/h -> 0.5*2*20^2 = 400 J',
    run: () => /400 J/.test(ask('Calculate kinetic energy for mass 2000 g and speed 72 km/h').answer),
  },
  {
    id: 'PH04',
    desc: 'Unseen Force with cm/s^2: 4 kg at 250 cm/s^2 -> 4*2.5 = 10 N',
    run: () => /10 N/.test(ask('Calculate force for mass 4 kg and acceleration 250 cm/s^2').answer),
  },
  {
    id: 'PH05',
    desc: 'Acceleration supplied in m/s rejected cleanly (NO generic lesson fallback)',
    run: () => {
      const a = ask('Find force for mass 5 kg and acceleration 3 m/s').answer;
      return /Invalid acceleration unit|wrong physical dimension/i.test(a) && !/First Law \(Inertia\)/i.test(a);
    },
  },
  {
    id: 'PH06',
    desc: 'Incomplete force calculation does NOT fall back to generic Newton lesson',
    run: () => {
      const a = ask('Calculate force for mass 5 kg').answer;
      return /Cannot compute Force|clarify|provide both/i.test(a) && !/First Law \(Inertia\)/i.test(a);
    },
  },
  {
    id: 'PH07',
    desc: 'Ohm law with mA and kOhm: 20 mA and 2 kOhm -> 40 V',
    run: () => /40 V/.test(ask('Find voltage using Ohm law for current 20 mA and resistance 2 kOhm').answer),
  },
  {
    id: 'PH08',
    desc: 'Wave speed with kHz and cm: 2 kHz and 15 cm -> 300 m/s',
    run: () => /300 m\/s/.test(ask('Find wave speed for frequency 2 kHz and wavelength 15 cm').answer),
  },

  // --- 3. MATHEMATICAL EQUIVALENCE CHECKER (12 cases) ---
  {
    id: 'EQ01',
    desc: 'Unordered roots: x = 2, 3 matches x = 3, 2',
    run: () => checkDeterministicMathAnswer('x = 2, 3', 'x = 3, 2').correct === true,
  },
  {
    id: 'EQ02',
    desc: 'Unordered roots with text: x = 2, 3 matches "3 and 2"',
    run: () => checkMathematicalEquivalence('x = 2, 3', '3 and 2').correct === true,
  },
  {
    id: 'EQ03',
    desc: 'Plus-minus root equivalence: x = -0.5, 0.5 matches ±1/2',
    run: () => checkMathematicalEquivalence('x = -0.5, 0.5', '±1/2').correct === true,
  },
  {
    id: 'EQ04',
    desc: 'Fraction equals decimal: 0.5 matches 1/2 and 2/4',
    run: () => checkMathematicalEquivalence('0.5', '1/2').correct && checkMathematicalEquivalence('1/2', '0.50').correct,
  },
  {
    id: 'EQ05',
    desc: 'Equivalent reordered polynomial: 2x + 3 matches 3 + 2x',
    run: () => checkMathematicalEquivalence('2x + 3', '3 + 2x').correct === true,
  },
  {
    id: 'EQ06',
    desc: 'Factored vs expanded polynomial: x^2 - 1 matches (x - 1)(x + 1)',
    run: () => checkMathematicalEquivalence('x^2 - 1', '(x - 1)(x + 1)').correct === true,
  },
  {
    id: 'EQ07',
    desc: 'Small-decimal precision: 0.000001 matches 1e-6 and REJECTS 0',
    run: () =>
      checkMathematicalEquivalence('0.000001', '1e-6').correct === true &&
      checkMathematicalEquivalence('0.000001', '0').correct === false,
  },
  {
    id: 'EQ08',
    desc: 'Unit conversion equivalence: 250 J matches 0.25 kJ and REJECTS 250 N',
    run: () =>
      checkMathematicalEquivalence('250 J', '0.25 kJ').correct === true &&
      checkMathematicalEquivalence('250 J', '250 N').correct === false,
  },
  {
    id: 'EQ09',
    desc: 'Matrix equivalence preserves order & converts fractions: [[-2, 1], [1.5, -0.5]] matches [[-2, 1], [3/2, -1/2]]',
    run: () =>
      checkMathematicalEquivalence('[[-2, 1], [1.5, -0.5]]', '[[-2, 1], [3/2, -1/2]]').correct === true &&
      checkMathematicalEquivalence('[[-2, 1], [1.5, -0.5]]', '[[1, -2], [-0.5, 1.5]]').correct === false,
  },
  {
    id: 'EQ10',
    desc: 'Vector equivalence preserves component order: (0, 0, -1) matches <0, 0, -1> and REJECTS (0, 0, 1)',
    run: () =>
      checkMathematicalEquivalence('(0, 0, -1)', '<0, 0, -1>').correct === true &&
      checkMathematicalEquivalence('(0, 0, -1)', '(0, 0, 1)').correct === false,
  },
  {
    id: 'EQ11',
    desc: 'Indefinite integral requires + C when expected',
    run: () =>
      checkMathematicalEquivalence('2x^3 + 3x + C', '3x + 2x^3 + C').correct === true &&
      checkMathematicalEquivalence('2x^3 + 3x + C', '2x^3 + 3x').correct === false,
  },
  {
    id: 'EQ12',
    desc: 'Unsafe/malformed syntax safely rejected without eval',
    run: () => checkMathematicalEquivalence('5', 'process.exit(1); 5').correct === false,
  },

  // --- 4. SHARED TEACHING-MODE POLICY ACROSS ALL SUBJECTS (8 cases) ---
  {
    id: 'TM01',
    desc: 'Physics Hint mode withholds final answer (250 J) from answer & followUps',
    run: () => {
      const r = ask('Find kinetic energy for 5 kg at 36 km/h', 'hint');
      return !r.answer.includes('250') && r.followUps.every(f => !f.includes('250'));
    },
  },
  {
    id: 'TM02',
    desc: 'Physics Test Me mode withholds final answer (1.5 N) and supplies checkQuestion',
    run: () => {
      const r = ask('Find force for 500 g and 3 m/s^2', 'test-me');
      return (
        !r.answer.includes('1.5') &&
        r.followUps.every(f => !f.includes('1.5')) &&
        r.checkQuestion?.expectedAnswer === '1.5 N'
      );
    },
  },
  {
    id: 'TM03',
    desc: 'Chemistry Hint mode withholds final answer (5 mol) from answer & followUps',
    run: () => {
      const r = ask('Calculate moles for molar mass 18 g/mol and mass 90 g', 'hint');
      return !r.answer.includes('5 mol') && !/\b5\b/.test(r.answer) && r.followUps.every(f => !f.includes('5'));
    },
  },
  {
    id: 'TM04',
    desc: 'Chemistry Test Me mode withholds pH = 11 for 10^-3 M NaOH and attaches checkQuestion',
    run: () => {
      const r = ask('Find pH for 10^-3 M NaOH at 25 C', 'test-me');
      return !/\b11\b/.test(r.answer) && r.checkQuestion?.expectedAnswer === '11';
    },
  },
  {
    id: 'TM05',
    desc: 'Chemistry Find Mistake evaluates actual student attempt ("I got 1 mol") without dumping 5 mol',
    run: () => {
      const r = ask('Calculate moles for molar mass 18 g/mol and mass 90 g, I got 1 mol', 'find-mistake');
      return /Not equivalent|Diagnostic Check/i.test(r.answer) && !r.answer.includes('5 mol');
    },
  },
  {
    id: 'TM06',
    desc: 'Physics Find Mistake evaluates actual student attempt ("my answer is 1500 N")',
    run: () => {
      const r = ask('Find force for 500 g and 3 m/s^2, my answer is 1500 N', 'find-mistake');
      return /Not equivalent|Diagnostic Check/i.test(r.answer) && !r.answer.includes('1.5 N');
    },
  },
  {
    id: 'TM07',
    desc: 'Chemistry Simpler mode simplifies terminology cleanly',
    run: () => {
      const r = ask('Find pH for 10^-3 M NaOH at 25 C', 'simpler');
      return /Simpler Explanation/i.test(r.answer) && /\b11\b/.test(r.answer);
    },
  },
  {
    id: 'TM08',
    desc: 'Physics Exam mode produces structured exam-ready output',
    run: () => {
      const r = ask('Find force for 500 g and 3 m/s^2', 'exam-prep');
      return /Structured Exam-Ready Answer/i.test(r.answer) && /Final Boxed Answer: 1\.5 N/.test(r.answer);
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

console.log(`L05D_TODAY_EVAL_TOTAL=${CHECKS.length} PASSED=${passed} FAILED=${failures.length}`);
if (failures.length > 0) {
  console.log('FAILURES:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
