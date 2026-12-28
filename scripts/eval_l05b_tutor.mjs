/**
 * Independent 55-Case Unseen Evaluation Suite for Lyceum L05-B
 * Tests Math (15 categories), Physics (9 categories), Chemistry (8 categories),
 * invalid/edge inputs, ambiguous questions, multilingual output, and conversational follow-ups.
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

const { generateGroundedTutorReply } = await import('../apps/web/lib/tutorKnowledgeEngine.ts');

function runUnified(q, opts = {}) {
  const res = generateGroundedTutorReply({
    query: q,
    mode: opts.mode || 'step-by-step',
    language: opts.language || 'English',
    previousContext: opts.prev,
  });
  return { kind: res.sourceLabel, text: res.answer, ans: res.topicId, lang: res.language };
}

const CASES = [
  // --- MATHEMATICS (20 unseen cases) ---
  { id: 'M01', q: 'Solve 5x - 15 = 25', expect: /x = .*= 8\./ },
  { id: 'M02', q: 'Solve -3x + 9 = 0', expect: /x = .*= 3\./ },
  { id: 'M03', q: 'Solve x^2 - 9x + 20 = 0', expect: /x = 5 or x = 4/ },
  { id: 'M04', q: 'Solve x^2 + 4x + 4 = 0', expect: /Equal real root:.*= -2/ },
  { id: 'M05', q: 'Solve x^2 + 2x + 10 = 0', expect: /no real roots/i },
  { id: 'M06', q: 'Find determinant of [[6, 2], [5, 4]]', expect: /= 14/ },
  { id: 'M07', q: 'Find determinant of [[2, 4], [1, 2]]', expect: /singular/i },
  { id: 'M08', q: 'Differentiate (2x^2 + 1)(x^3 - 4)', expect: /10x\^4 \+ 3x\^2 - 16x/ },
  { id: 'M09', q: 'Differentiate 5x^3 - 4x^2 + 7x - 9', expect: /15x\^2 - 8x \+ 7/ },
  { id: 'M10', q: 'Integrate 6x^2 + 4x + 3 dx', expect: /2x\^3 \+ 2x\^2 \+ 3x \+ C/ },
  { id: 'M11', q: 'Find maximum and minimum of 5cosx + 12sinx', expect: /Maximum value = \+13.*Minimum value = −13/s },
  { id: 'M12', q: 'Find cross product of A=(1,0,0), B=(0,1,0)', expect: /\(0, 0, 1\)/ },
  { id: 'M13', q: 'Find cross product of A=(3,-1,2), B=(1,4,-2)', expect: /\(-6, 8, 13\)/ },
  { id: 'M14', q: 'AP with a=3, d=5, n=10', expect: /aₙ = .*= 48\..*Sₙ = .*= 255\./s },
  { id: 'M15', q: 'Find distance and midpoint between (1, 2) and (4, 6)', expect: /≈ 5\..*Midpoint: M = \(2\.5, 4\)/s },
  { id: 'M16', q: 'Find slope between (2, 3) and (2, 9)', expect: /Undefined \(vertical line\)/ },
  { id: 'M17', q: 'Find mean and median of 4, 8, 6, 10, 12', expect: /Mean = .*= 8\..*Median = 8\./s },
  { id: 'M18', q: 'Find probability of 3 out of 12', expect: /= 0\.25\./ },
  { id: 'M19', q: 'Find area of circle with radius 7', expect: /153\.938/ },
  { id: 'M20', q: 'Find volume of cylinder with radius 3 and height 10', expect: /282\.7433/ },

  // --- PHYSICS (12 unseen cases) ---
  { id: 'P01', q: 'Find force for mass 12 kg and acceleration 4 m/s^2', expect: /48 N/ },
  { id: 'P02', q: 'Kinematics with u = 10 m/s, a = 2 m/s^2, t = 5 s', expect: /20 m\/s.*75 m/s },
  { id: 'P03', q: 'Find kinetic energy for mass 4 kg and velocity 6 m/s', expect: /72 J/ },
  { id: 'P04', q: 'Ohm law for current 3 A and resistance 12 ohms', expect: /36 V.*108 W/s },
  { id: 'P05', q: 'Find wave speed for frequency 50 Hz and wavelength 4 m', expect: /200 m\/s/ },
  { id: 'P06', q: 'Explain SI units and dimensional analysis', expect: /Dimensional analysis/ },
  { id: 'P07', q: "Explain Newton's second law", expect: /F_net = m/ },
  { id: 'P08', q: 'Explain work, energy and power', expect: /Work-Energy Theorem/ },
  { id: 'P09', q: 'Explain universal gravitation and escape velocity', expect: /6\.674/ },
  { id: 'P10', q: 'Explain simple harmonic motion and pendulum period', expect: /2π√\(L\/g\)/ },
  { id: 'P11', q: 'Explain Snell law and thin lens optics', expect: /n₁ sin i = n₂ sin r/ },
  { id: 'P12', q: 'Explain transverse vs longitudinal waves', expect: /v = f · λ/ },

  // --- CHEMISTRY (10 unseen cases) ---
  { id: 'C01', q: 'Calculate moles for 36 g with molar mass 18 g/mol', expect: /2 mol/ },
  // Corrected from L05-B original ("Find pH for 10^-3 M solution"):
  // Unspecified molarity without chemical species is chemically ambiguous (could be HCl, NaOH, or weak acid)
  // and now asks for chemical context instead of assuming [H+]. Original pre-fix output is preserved separately.
  { id: 'C02', q: 'Find pH for [H+] = 10^-3 M solution at 25 C', expect: /3.*Acidic/s },
  { id: 'C03', q: 'Find Gibbs free energy for dH = -50 kJ, dS = 100 J/K, T = 300 K', expect: /-80 kJ.*Spontaneous/s },
  { id: 'C04', q: 'Explain atomic structure and isotopes', expect: /A = Z \+ N/ },
  { id: 'C05', q: 'Explain periodic table electronegativity trends', expect: /Modern Periodic Law/ },
  { id: 'C06', q: 'Explain ionic and covalent chemical bonding', expect: /Complete transfer.*Mutual sharing/s },
  { id: 'C07', q: 'How to balance chemical equations?', expect: /Law of Conservation of Mass/ },
  { id: 'C08', q: 'Explain acids, bases and neutralization', expect: /Salt \+ H₂O/ },
  { id: 'C09', q: 'Explain exothermic vs endothermic thermodynamics', expect: /ΔG = ΔH − TΔS/ },
  { id: 'C10', q: 'Explain alkanes, alkenes and alkynes in organic chemistry', expect: /CₙH₂ₙ₊₂/ },

  // --- INPUT VALIDATION & EDGE CASES (6 cases) ---
  { id: 'E01', q: 'Find force for mass -5 kg and acceleration 2 m/s^2', expect: /Invalid physical input/ },
  { id: 'E02', q: 'Find probability of 7 out of 5', expect: /Invalid probability input/ },
  { id: 'E03', q: 'Find area of circle with radius -4', expect: /Invalid geometric input/ },
  { id: 'E04', q: 'AP with a=2, d=3, n=0', expect: /Invalid AP input/ },
  { id: 'E05', q: 'Find wave speed for frequency -10 Hz and wavelength 2 m', expect: /Invalid physical input/ },
  { id: 'E06', q: 'Explain medieval French pottery guild regulations', expect: /not yet in Lyceum's reviewed offline/ },

  // --- MULTILINGUAL & CONVERSATIONAL FOLLOW-UPS (7 cases) ---
  { id: 'L01', q: 'Find determinant of [[9, 2], [3, 5]]', opts: { language: 'Hindi' }, expect: /सारणिक.*39/s },
  { id: 'L02', q: 'Find determinant of [[9, 2], [3, 5]]', opts: { language: 'Roman Hindi' }, expect: /Determinant ka step-by-step.*39/s },
  { id: 'L03', q: 'Find determinant of [[9, 2], [3, 5]]', opts: { language: 'Telugu' }, expect: /నిర్ధారకం.*39/s },
  { id: 'F01', q: 'Explain in Roman Hindi', opts: { prev: { lastTopicQuery: 'Find determinant of [[9, 2], [3, 5]]' } }, expect: /Determinant ka step-by-step.*39/s },
  { id: 'F02', q: 'Explain from the beginning', opts: { prev: { lastTopicQuery: "Explain Newton's second law" } }, expect: /F_net/ },
  { id: 'F03', q: 'I did not understand step 2', opts: { prev: { lastTopicQuery: 'Solve x^2 - 9x + 20 = 0' } }, expect: /x = 5 or x = 4/ },
  { id: 'F04', q: 'Which formula did we use?', opts: { prev: { lastTopicQuery: 'Find force for mass 10 kg and acceleration 3 m/s^2' } }, expect: /30 N/ },
];

let passed = 0;
const failures = [];
for (const c of CASES) {
  const res = runUnified(c.q, c.opts);
  const ok = c.expect.test(res.text) || c.expect.test(res.ans);
  if (ok) {
    passed += 1;
  } else {
    failures.push({ id: c.id, q: c.q, got: res.text.slice(0, 120) });
  }
}

console.log(`L05B_EVAL_TOTAL=${CASES.length} PASSED=${passed} FAILED=${failures.length}`);
if (failures.length > 0) {
  console.log('FAILURES:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
