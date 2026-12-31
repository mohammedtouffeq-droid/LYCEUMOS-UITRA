/**
 * Lyceum L04-B — Grounded Personal AI Tutor & Deterministic Math Engine
 *
 * Operates 100% without paid AI APIs using reviewed educational material.
 * Clearly distinguishes Reviewed Offline Material from Live AI responses.
 * Never invents textbook page numbers, fake citations, or unsupported answer keys.
 */

import { tryDeterministicMathSolve } from './mathSolver';
import { queryPhysicsEngine } from './physicsEngine';
import { queryChemistryEngine } from './chemistryEngine';
import { checkMathematicalEquivalence, evalSafeScalar } from './mathEquivalence';

export type TeachingMode =
  | 'basics'
  | 'step-by-step'
  | 'classwork'
  | 'hint'
  | 'simpler'
  | 'test-me'
  | 'exam-prep'
  | 'quick-revision'
  | 'find-mistake'
  | 'alternative';

export type TutorLanguage = 'English' | 'Hindi' | 'Roman Hindi' | 'Telugu';

export type ReviewedMathTopicId =
  | 'matrices'
  | 'derivatives'
  | 'vectors'
  | 'trigonometry'
  | 'quadratics'
  | 'linear';

export interface ConversationFollowUpContext {
  lastTopicQuery?: string;
  lastFormulaUsed?: string;
  lastAnswer?: string;
}

export function interpretConversationalFollowUp(
  query: string,
  prev?: ConversationFollowUpContext
): { effectiveQuery: string; modeOverride?: TeachingMode; langOverride?: TutorLanguage; directNote?: string } | null {
  const q = query.trim().toLowerCase();
  if (!prev?.lastTopicQuery) return null;

  if (/explain from the beginning|start over|from scratch/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, modeOverride: 'basics' };
  }
  if (/did not understand|didn't understand|step 2|simpler|easier example/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, modeOverride: 'simpler' };
  }
  if (/roman hindi|hinglish/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, langOverride: 'Roman Hindi' };
  }
  if (/notebook-style|classwork|book-style/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, modeOverride: 'classwork' };
  }
  if (/test me without hints|test me|quiz me/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, modeOverride: 'test-me' };
  }
  if (/where did i make a mistake|find my mistake|my mistake/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, modeOverride: 'find-mistake' };
  }
  if (/exam tomorrow|quick revision|revision/i.test(q)) {
    return { effectiveQuery: prev.lastTopicQuery, modeOverride: 'exam-prep' };
  }
  if (/which formula|what formula/i.test(q)) {
    return {
      effectiveQuery: prev.lastTopicQuery,
      modeOverride: 'quick-revision',
      directNote: prev.lastFormulaUsed ? `Formula used in previous step: ${prev.lastFormulaUsed}\n\n` : '',
    };
  }
  return null;
}

export interface TeachingModeMeta {
  id: TeachingMode;
  label: string;
}

export const TEACHING_MODES: TeachingModeMeta[] = [
  { id: 'basics', label: 'Explain from basics' },
  { id: 'step-by-step', label: 'Step-by-step solution' },
  { id: 'classwork', label: 'Book / classwork answer' },
  { id: 'hint', label: 'Give me a hint' },
  { id: 'simpler', label: 'Explain in simpler words' },
  { id: 'test-me', label: 'Test my understanding' },
  { id: 'exam-prep', label: 'Exam preparation' },
  { id: 'quick-revision', label: 'Quick revision' },
  { id: 'find-mistake', label: 'Find my mistake' },
  { id: 'alternative', label: 'Alternative explanation' },
];

export interface TutorEngineReply {
  topicId: string;
  topicTitle: string;
  mode: TeachingMode;
  language: TutorLanguage;
  sourceLabel: string;
  grounded: boolean;
  answer: string;
  formulaUsed?: string;
  checkQuestion?: {
    prompt: string;
    expectedAnswer: string;
    hint: string;
    solution: string;
  };
  followUps: string[];
}

interface ReviewedTopicPack {
  id: ReviewedMathTopicId;
  title: string;
  keywords: string[];
  basics: string;
  stepByStep: string;
  classwork: string;
  hint: string;
  simpler: string;
  examPrep: string;
  quickRevision: string;
  findMistake: string;
  alternative: string;
  checkQuestion: {
    prompt: string;
    expectedAnswer: string;
    hint: string;
    solution: string;
  };
}

const REVIEWED_TOPICS: ReviewedTopicPack[] = [
  {
    id: 'matrices',
    title: 'Matrices (Order, Multiplication, Determinant & Inverse)',
    keywords: ['matrix', 'matrices', 'determinant', 'adjoint', 'inverse', 'singular', 'transpose', 'cramer'],
    basics:
      'A matrix is a rectangular array of numbers arranged in m rows and n columns, written with order m × n. Matrix multiplication AB is defined only when columns of A equal rows of B. For a 2×2 matrix A = [[a, b], [c, d]], the determinant is |A| = ad − bc, and A⁻¹ = (1/|A|) · [[d, −b], [−c, a]] whenever |A| ≠ 0.',
    stepByStep:
      'Worked Example — Find A⁻¹ for A = [[2, 1], [5, 3]]:\n1. Compute determinant: |A| = (2)(3) − (1)(5) = 6 − 5 = 1.\n2. Check invertibility: Since |A| = 1 ≠ 0, A is non-singular.\n3. Form adjoint: Swap main diagonal (2, 3) and negate off-diagonal (1, 5) → adj(A) = [[3, −1], [−5, 2]].\n4. Divide by |A|: A⁻¹ = (1/1)[[3, −1], [−5, 2]] = [[3, −1], [−5, 2]].',
    classwork:
      'Given: A = [[a, b], [c, d]] with |A| ≠ 0.\nFormula: A⁻¹ = (1 / |A|) · adj(A), where |A| = ad − bc and adj(A) = [[d, −b], [−c, a]].\nProperty: A · A⁻¹ = A⁻¹ · A = I₂ and (AB)ᵀ = Bᵀ Aᵀ.',
    hint:
      'Hint (Answer withheld so you can try first): Before finding A⁻¹, check two things — (1) compute ad − bc (subtract, do not add), and (2) swap the main diagonal while flipping the signs of the other two entries.',
    simpler:
      'Think of a 2×2 matrix as a rule that stretches and turns a flat grid. Its determinant (ad − bc) tells you how much area grows. If the area collapses to 0, you cannot undo the move — so no inverse exists!',
    examPrep:
      'Board Exam Focus (TSBIE Paper 1A / CBSE): Always write |A| ≠ 0 explicitly before writing A⁻¹ (carries step marks). Verify (AB)ᵀ = Bᵀ Aᵀ order reversal in 4-mark proofs.',
    quickRevision:
      '• Order: m × n (rows × cols)\n• Product: (m×n)(n×p) → m×p; AB ≠ BA\n• Transpose: (AB)ᵀ = Bᵀ Aᵀ\n• 2×2 Det: |A| = ad − bc\n• Inverse: A⁻¹ = (1/|A|) adj(A) if |A| ≠ 0',
    findMistake:
      'Top 3 Matrix Mistakes to Check in Your Work:\n1. Adding ad + bc instead of subtracting ad − bc for |A|.\n2. Forgetting to negate off-diagonal entries (−b, −c) in adj(A).\n3. Assuming AB = BA when multiplying square matrices.',
    alternative:
      'Geometric View: Each column of A = [[a, b], [c, d]] is where the unit basis vectors (1,0) and (0,1) land. The determinant |A| = ad − bc is the signed area of the parallelogram formed by those two columns.',
    checkQuestion: {
      prompt: 'Find the determinant |A| of A = [[4, 3], [1, 2]] (enter a single integer).',
      expectedAnswer: '5',
      hint: 'Use |A| = (4)(2) − (3)(1).',
      solution: '|A| = 4×2 − 3×1 = 8 − 3 = 5.',
    },
  },
  {
    id: 'derivatives',
    title: 'Derivatives (Power, Product, Quotient & Chain Rule)',
    keywords: ['derivative', 'derivatives', 'differentiate', 'differentiation', 'chain rule', 'power rule', 'dy/dx', 'tangent'],
    basics:
      'The derivative f′(x) = lim(h→0) [f(x+h) − f(x)] / h measures the instantaneous rate of change (slope of the tangent line) at x. Core rules: d/dx(xⁿ) = n·xⁿ⁻¹, d/dx(sin x) = cos x, d/dx(eˣ) = eˣ.',
    stepByStep:
      'Worked Example — Differentiate y = (3x² + 1)⁴:\n1. Identify outer function u⁴ and inner function u = 3x² + 1.\n2. Apply Chain Rule: dy/dx = 4u³ · du/dx.\n3. Differentiate inner: du/dx = 6x.\n4. Combine: dy/dx = 4(3x² + 1)³ · 6x = 24x(3x² + 1)³.',
    classwork:
      'Let y = f(g(x)). By the Chain Rule, dy/dx = f′(g(x)) · g′(x).\nFor y = u·v: (uv)′ = u′v + uv′.\nFor y = u/v: (u/v)′ = (u′v − uv′) / v² (v ≠ 0).',
    hint:
      'Hint: Identify the outer layer and inner layer first. Differentiate the outer layer leaving the inside unchanged, then multiply by the derivative of the inside.',
    simpler:
      'A derivative is just a speedometer for any curve: it tells you how fast y is rising or falling at one exact point x.',
    examPrep:
      'Exam Checklist: State the differentiation rule used (Chain / Product / Quotient) on the first line. Never drop the inner derivative g′(x) in composite functions like sin(5x).',
    quickRevision:
      '• d/dx(c) = 0  |  d/dx(xⁿ) = n xⁿ⁻¹\n• (uv)′ = u′v + uv′\n• (u/v)′ = (u′v − uv′)/v²\n• Chain: d/dx[f(g(x))] = f′(g(x))·g′(x)\n• d/dx(ln x) = 1/x',
    findMistake:
      'Common Derivative Mistakes:\n1. Writing d/dx(sin 3x) = cos 3x and forgetting × 3 from the Chain Rule.\n2. Reversing the subtraction order in the Quotient Rule (must be u′v − uv′, not uv′ − u′v).\n3. Treating a constant like π² as a variable.',
    alternative:
      'Zoom-In Intuition: Zoom in infinitely close on any smooth curve at x₀. It looks like a straight line — its slope is f′(x₀).',
    checkQuestion: {
      prompt: 'If f(x) = 3x² + 2x, what is the value of f′(2)? (enter a single integer)',
      expectedAnswer: '14',
      hint: 'First find f′(x) = 6x + 2, then substitute x = 2.',
      solution: 'f′(x) = 6x + 2 → f′(2) = 6(2) + 2 = 14.',
    },
  },
  {
    id: 'vectors',
    title: 'Vectors (Magnitude, Dot Product & Cross Product)',
    keywords: ['vector', 'vectors', 'dot product', 'cross product', 'magnitude', 'orthogonal', 'perpendicular', 'unit vector'],
    basics:
      'A vector has both magnitude and direction: a = a₁i + a₂j + a₃k, with magnitude |a| = √(a₁² + a₂² + a₃²). The dot product a·b = a₁b₁ + a₂b₂ + a₃b₃ = |a||b|cosθ gives a scalar; the cross product a×b gives a vector perpendicular to both.',
    stepByStep:
      'Worked Example — Find a·b for a = (2, −1, 3) and b = (1, 4, 2):\n1. Multiply matching components: 2(1) + (−1)(4) + 3(2).\n2. Sum: 2 − 4 + 6 = 4.\n3. Because a·b = 4 ≠ 0, the vectors are not perpendicular.',
    classwork:
      'Dot Product: a · b = |a||b| cos θ = Σ aᵢbᵢ.\nOrthogonality Condition: a ⊥ b ⇔ a · b = 0.\nUnit Vector: â = a / |a|.',
    hint:
      'Hint: For perpendicularity, compute the dot product a₁b₁ + a₂b₂ + a₃b₃ and check whether it equals 0.',
    simpler:
      'Dot product measures how much two arrows point in the same direction (0 means right angle). Cross product creates a new arrow standing straight up out of the flat sheet containing both arrows.',
    examPrep:
      'Board Exam Focus: Always keep track of signs in the 3×3 determinant for a × b: +i(a₂b₃ − a₃b₂) − j(a₁b₃ − a₃b₁) + k(a₁b₂ − a₂b₁).',
    quickRevision:
      '• |a| = √(a₁² + a₂² + a₃²)\n• a·b = a₁b₁ + a₂b₂ + a₃b₃ = |a||b|cosθ\n• a ⊥ b ⇔ a·b = 0\n• |a×b| = |a||b|sinθ (parallelogram area)',
    findMistake:
      'Common Vector Mistakes:\n1. Returning a vector instead of a scalar for a·b.\n2. Forgetting the minus sign on the j-component when expanding a × b.\n3. Forgetting to divide by |a| when asked for a unit vector.',
    alternative:
      'Projection View: a·b equals the length of b multiplied by the shadow (projection) of a cast onto b.',
    checkQuestion: {
      prompt: 'Find the dot product a·b for a = (3, 2) and b = (4, −1) (enter a single integer).',
      expectedAnswer: '10',
      hint: 'Compute (3)(4) + (2)(−1).',
      solution: 'a·b = 3×4 + 2×(−1) = 12 − 2 = 10.',
    },
  },
  {
    id: 'trigonometry',
    title: 'Trigonometry (Identities & Compound Angles)',
    keywords: ['trig', 'trigonometry', 'sin', 'cos', 'tan', 'identity', 'identities', 'compound angle', 'radian'],
    basics:
      'On the unit circle, cos θ is the x-coordinate and sin θ is the y-coordinate, giving the fundamental identity sin²θ + cos²θ = 1. Compound angle laws expand sums/differences such as sin(A + B) = sin A cos B + cos A sin B.',
    stepByStep:
      'Worked Example — Find exact value of sin 75°:\n1. Rewrite 75° = 45° + 30°.\n2. Apply sin(A + B) = sin A cos B + cos A sin B.\n3. Substitute: (√2/2)(√3/2) + (√2/2)(1/2) = (√6 + √2) / 4.',
    classwork:
      'Fundamental Identities:\n1. sin²θ + cos²θ = 1\n2. 1 + tan²θ = sec²θ\n3. 1 + cot²θ = csc²θ\nDouble Angle: sin 2A = 2 sin A cos A; cos 2A = cos²A − sin²A.',
    hint:
      'Hint: Split non-standard angles like 75° or 15° into 45° ± 30° before applying compound-angle formulas.',
    simpler:
      'Sine and cosine simply track height (y) and horizontal position (x) as you walk around a circle of radius 1.',
    examPrep:
      'Exam Tip: When proving identities, start from the more complex side (usually LHS), convert everything to sin and cos, and avoid cross-multiplying across an unproven equals sign.',
    quickRevision:
      '• sin²θ + cos²θ = 1\n• sin(A±B) = sinA cosB ± cosA sinB\n• cos(A±B) = cosA cosB ∓ sinA sinB\n• sin 2A = 2 sinA cosA\n• cos 2A = 2cos²A − 1 = 1 − 2sin²A',
    findMistake:
      'Common Trigonometry Mistakes:\n1. Writing sin(A + B) = sin A + sin B (incorrect — sine is NOT linear).\n2. Flipping the sign in cos(A + B): plus becomes MINUS (cos A cos B − sin A sin B).\n3. Mixing degrees and radians in the same expression.',
    alternative:
      'Right-Triangle + Unit-Circle Bridge: Use SOH-CAH-TOA for acute angles (0°–90°), then extend via ASTC quadrant signs (All, Sin, Tan, Cos) for 0°–360°.',
    checkQuestion: {
      prompt: 'What is the exact value of sin²(37°) + cos²(37°)? (enter a single integer)',
      expectedAnswer: '1',
      hint: 'Recall the Pythagorean identity sin²θ + cos²θ for any angle θ.',
      solution: 'By the fundamental identity sin²θ + cos²θ = 1 for every real angle θ, the value is 1.',
    },
  },
  {
    id: 'quadratics',
    title: 'Quadratic Equations (Formula, Discriminant & Roots)',
    keywords: ['quadratic', 'quadratics', 'discriminant', 'parabola', 'roots', 'factor', 'b^2 - 4ac', 'ax^2'],
    basics:
      'A quadratic equation has standard form ax² + bx + c = 0 (a ≠ 0). Its roots are x = (−b ± √Δ) / (2a), where the discriminant Δ = b² − 4ac determines whether roots are real and distinct (Δ > 0), equal (Δ = 0), or complex (Δ < 0).',
    stepByStep:
      'Worked Example — Solve x² − 5x + 6 = 0:\n1. Identify a = 1, b = −5, c = 6.\n2. Compute Δ = (−5)² − 4(1)(6) = 25 − 24 = 1.\n3. Apply formula: x = (5 ± √1) / 2 → x = 3 or x = 2.\n4. Check: sum = 5 = −b/a, product = 6 = c/a.',
    classwork:
      'Standard Form: ax² + bx + c = 0, a ≠ 0.\nSum of roots: α + β = −b/a.\nProduct of roots: αβ = c/a.\nDiscriminant: Δ = b² − 4ac.',
    hint:
      'Hint: Identify a, b, and c with their signs first, then compute Δ = b² − 4ac before taking the square root.',
    simpler:
      'A quadratic draws a U-shaped curve (parabola). Solving ax² + bx + c = 0 simply finds the exact x-spots where the curve crosses the ground (y = 0).',
    examPrep:
      'Telangana SSC / CBSE Tip: Always check both roots by verifying α + β = −b/a and αβ = c/a — this catches sign errors in seconds.',
    quickRevision:
      '• x = (−b ± √(b² − 4ac)) / (2a)\n• Δ > 0: 2 distinct real roots\n• Δ = 0: 2 equal real roots\n• Δ < 0: no real roots\n• α + β = −b/a,  αβ = c/a',
    findMistake:
      'Common Quadratic Mistakes:\n1. Writing +b instead of −b in the numerator.\n2. Computing b² + 4ac instead of b² − 4ac when c is positive.\n3. Dividing only √Δ by 2a instead of dividing the entire (−b ± √Δ) by 2a.',
    alternative:
      'Completing the Square View: Dividing by a and shifting x by b/(2a) centers the parabola symmetrically, revealing why the two roots sit equally spaced ±√Δ/(2a) around the vertex −b/(2a).',
    checkQuestion: {
      prompt: 'For x² − 6x + 9 = 0, what is the discriminant Δ = b² − 4ac? (enter a single integer)',
      expectedAnswer: '0',
      hint: 'Substitute a = 1, b = −6, c = 9 into b² − 4ac.',
      solution: 'Δ = (−6)² − 4(1)(9) = 36 − 36 = 0 (equal real roots at x = 3).',
    },
  },
];

const LANGUAGE_FRAMING: Record<TutorLanguage, { intro: string; notationNote: string }> = {
  English: {
    intro: '',
    notationNote: '',
  },
  Hindi: {
    intro: 'समीक्षित गणित व्याख्या (गणितीय संकेतन और सूत्र मूल रूप में रखे गए हैं):\n\n',
    notationNote: '\n\n(संकेत: सभी सूत्र और प्रतीक मानक गणितीय रूप में हैं।)',
  },
  'Roman Hindi': {
    intro: 'Reviewed Study Guide (Simple Roman Hindi — math symbols original rakhe gaye hain):\n\n',
    notationNote: '\n\nTip: Pehle step-by-step rule samjho, phir khud ek independent question solve karke check karo.',
  },
  Telugu: {
    intro: 'సమీక్షించిన గణిత వివరణ (గణిత సూత్రాలు మరియు సంకేతాలు యథాతథంగా ఉంచబడ్డాయి):\n\n',
    notationNote: '\n\n(గమనిక: సూత్రాలను ఒకసారి స్వయంగా రాసి సాధన చేయండి.)',
  },
};

export function detectReviewedMathTopic(query: string): ReviewedTopicPack | null {
  const q = query.toLowerCase();
  for (const pack of REVIEWED_TOPICS) {
    if (pack.keywords.some(kw => q.includes(kw))) {
      return pack;
    }
  }
  return null;
}

interface UnifiedModePayload {
  topicId: string;
  topicTitle: string;
  sourceLabel: string;
  formulaUsed: string;
  explanation: string;
  finalAnswer?: string;
  hint?: string;
  commonMistakes?: string;
  basicsIntro?: string;
  simpler?: string;
  isValidationOrClarification?: boolean;
}

function extractStudentAttemptFromQuery(query: string): string | null {
  const m = query.match(/(?:i\s+got|my\s+answer\s*(?:is|=|:)?|i\s+calculated|my\s+result\s*(?:is|=|:)?)\s*([^.,;\n]+)/i);
  if (!m) return null;
  const candidate = m[1].trim();
  return candidate.length > 0 && candidate.length <= 60 ? candidate : null;
}

function applySharedTeachingModePolicy(
  payload: UnifiedModePayload,
  opts: {
    query: string;
    mode: TeachingMode;
    language: TutorLanguage;
    ctxPrefix: string;
    directNote: string;
  }
): TutorEngineReply {
  const { query, mode, language, ctxPrefix, directNote } = opts;

  // Input validation & ambiguity clarifications are always shown directly so errors are never masked.
  if (payload.isValidationOrClarification) {
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: payload.sourceLabel,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer: `${ctxPrefix}${directNote}${payload.explanation}`,
      followUps: ['Check units and chemical species', 'Explain formula basics'],
    };
  }

  const hintBody =
    payload.hint ||
    `Hint (Answer withheld): Identify the known quantities and units, match them to ${payload.formulaUsed}, and complete the next algebraic step yourself.`;
  const mistakesBody =
    payload.commonMistakes ||
    `Check your work for unit conversion errors, sign mistakes, or inverted formula ratios in ${payload.formulaUsed}.`;
  const basicsBody = payload.basicsIntro
    ? `${payload.basicsIntro}\nFormula: ${payload.formulaUsed}\n\n${payload.explanation}`
    : `Formula: ${payload.formulaUsed}\n\n${payload.explanation}`;

  if (mode === 'hint') {
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · Hint Mode (Answer Withheld)`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer: `${ctxPrefix}${directNote}${hintBody}`,
      followUps: ['Reveal step-by-step solution', 'Test my understanding', 'Find my mistake'],
    };
  }

  if (mode === 'test-me') {
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · Test Mode (Answer Withheld)`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer:
        `${ctxPrefix}${directNote}Test Your Understanding (Unassisted — Answer Withheld):\n` +
        `Solve: ${query}\n\n` +
        `Formula reminder: ${payload.formulaUsed}\n` +
        `Enter your answer in the checker below to verify independently.`,
      checkQuestion: payload.finalAnswer
        ? {
            prompt: `Your answer for: ${query}`,
            expectedAnswer: payload.finalAnswer,
            hint: hintBody,
            solution: payload.explanation,
          }
        : undefined,
      followUps: ['Give me a hint', 'Reveal step-by-step solution'],
    };
  }

  if (mode === 'find-mistake') {
    const attempt = extractStudentAttemptFromQuery(query);
    if (attempt && payload.finalAnswer) {
      const check = checkMathematicalEquivalence(payload.finalAnswer, attempt);
      if (check.correct) {
        return {
          topicId: payload.topicId,
          topicTitle: payload.topicTitle,
          mode,
          language,
          sourceLabel: `${payload.sourceLabel} · Mistake Diagnosis Mode`,
          grounded: true,
          formulaUsed: payload.formulaUsed,
          answer:
            `${ctxPrefix}${directNote}Your submitted attempt ("${attempt}") is mathematically equivalent to the verified result (${check.reason}). No error detected!`,
          followUps: ['Test my understanding', 'Quick revision'],
        };
      }
      return {
        topicId: payload.topicId,
        topicTitle: payload.topicTitle,
        mode,
        language,
        sourceLabel: `${payload.sourceLabel} · Mistake Diagnosis Mode`,
        grounded: true,
        formulaUsed: payload.formulaUsed,
        answer:
          `${ctxPrefix}${directNote}Diagnostic Check on your attempt ("${attempt}"):\n` +
          `Status: Not equivalent (${check.reason}).\n\n` +
          `Next step to locate your mistake (answer withheld):\n${hintBody}\n\n${mistakesBody}`,
        followUps: ['Give me a hint', 'Show step-by-step solution'],
      };
    }
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · Mistake Diagnosis Mode`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer: `${ctxPrefix}${directNote}${mistakesBody}\n\nPaste your worked steps or intermediate answer and I will pinpoint the exact step where it diverged.`,
      followUps: ['Give me a hint', 'Show step-by-step solution'],
    };
  }

  if (mode === 'simpler') {
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · Simpler Words`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer: payload.simpler
        ? `${ctxPrefix}${directNote}Simpler Explanation:\n${payload.simpler}\n\nFormula: ${payload.formulaUsed}`
        : `${ctxPrefix}${directNote}${basicsBody}`,
      followUps: ['Show step-by-step solution', 'Test my understanding', 'Quick revision'],
    };
  }

  if (mode === 'basics') {
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · From Basics`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer: `${ctxPrefix}${directNote}${basicsBody}`,
      followUps: ['Test my understanding', 'Find my mistake', 'Quick revision'],
    };
  }

  if (mode === 'exam-prep' || mode === 'classwork') {
    const heading = mode === 'exam-prep' ? 'Structured Exam-Ready Answer' : 'Notebook / Classwork Format';
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · ${heading}`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer:
        `${ctxPrefix}${directNote}${heading}:\n` +
        `Formula: ${payload.formulaUsed}\n\n` +
        `${payload.explanation}` +
        (payload.finalAnswer ? `\n\nFinal Boxed Answer: ${payload.finalAnswer}` : ''),
      followUps: ['Test my understanding', 'Quick revision'],
    };
  }

  if (mode === 'quick-revision') {
    return {
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      mode,
      language,
      sourceLabel: `${payload.sourceLabel} · Quick Revision`,
      grounded: true,
      formulaUsed: payload.formulaUsed,
      answer: payload.finalAnswer
        ? `${ctxPrefix}${directNote}Formula: ${payload.formulaUsed}\nVerified Answer: ${payload.finalAnswer}`
        : `${ctxPrefix}${directNote}Formula: ${payload.formulaUsed}\n\n${payload.explanation}`,
      followUps: ['Show step-by-step solution', 'Test my understanding'],
    };
  }

  return {
    topicId: payload.topicId,
    topicTitle: payload.topicTitle,
    mode,
    language,
    sourceLabel: payload.sourceLabel,
    grounded: true,
    formulaUsed: payload.formulaUsed,
    answer: `${ctxPrefix}${directNote}${payload.explanation}`,
    followUps: [
      `Switch to "Give me a hint" on ${payload.topicId}`,
      `Switch to "Find my mistake" on ${payload.topicId}`,
      `Switch to "Test my understanding" on ${payload.topicId}`,
    ],
  };
}

export function generateGroundedTutorReply(opts: {
  query: string;
  mode: TeachingMode;
  language: TutorLanguage;
  curriculumLabel?: string;
  previousContext?: ConversationFollowUpContext;
}): TutorEngineReply {
  const followUp = interpretConversationalFollowUp(opts.query, opts.previousContext);
  const query = followUp ? followUp.effectiveQuery : opts.query;
  const mode = followUp?.modeOverride ?? opts.mode;
  const language = followUp?.langOverride ?? opts.language;
  const directNote = followUp?.directNote ?? '';
  const { curriculumLabel } = opts;
  const ctxPrefix = curriculumLabel ? `[Context: ${curriculumLabel}]\n` : '';

  // 1. General-purpose deterministic Math solver — uses shared teaching-mode policy

  const normalized=query.trim().replace(/[?]$/,'').replace(/\b(?:the\s+)?determinant\s+of\s*(\[\s*\[[\d\s,.\-]+\]\s*,\s*\[[\d\s,.\-]+\]\s*\])/ig,'det($1)')
  const expr=normalized.replace(/^(?:what is|compute|evaluate|calculate|solve|find)\s+/i,'').replace(/(\d)\s*x\s*(?=\d)/gi,'$1*')
  if (/^[\d\s()+\-−*/×÷.^]+$/.test(expr) && /\d/.test(expr)) {
    const n=/\d\s+\d/.test(expr)||/\d{16}/.test(expr)?null:evalSafeScalar(expr)
    const ok=n!==null && Number.isFinite(n) && Math.abs(n)<Number.MAX_SAFE_INTEGER
    const value=ok?String(Number(n!.toPrecision(14))):''
    return applySharedTeachingModePolicy({topicId:'arithmetic',topicTitle:'Arithmetic',sourceLabel:'Local calculator',formulaUsed:'Order of operations',finalAnswer:value,
      hint:'Work inside parentheses first. Then powers, multiplication and division, then addition and subtraction.',
      explanation:ok?expr+' = '+value:'Check the expression, brackets, number size and division by zero.',isValidationOrClarification:!ok},{query,mode,language,ctxPrefix,directNote})
  }
  const solved = tryDeterministicMathSolve(normalized, language);

  if (solved) {
    return applySharedTeachingModePolicy(
      {
        topicId: solved.topicId,
        topicTitle: solved.topicTitle,
        sourceLabel: solved.sourceLabel,
        formulaUsed: solved.formulaUsed,
        explanation: solved.explanation,
        finalAnswer: solved.finalAnswer,
        hint: solved.hint,
        commonMistakes: solved.commonMistakes,
        basicsIntro: solved.basicsIntro,
      },
      { query, mode, language, ctxPrefix, directNote }
    );
  }

  // 2. Physics Learning Engine — uses the SAME shared teaching-mode policy
  const phys = queryPhysicsEngine(query, language);
  if (phys) {
    return applySharedTeachingModePolicy(
      {
        topicId: phys.topicId,
        topicTitle: phys.topicTitle,
        sourceLabel: phys.sourceLabel,
        formulaUsed: phys.formulaUsed,
        explanation: phys.answer,
        finalAnswer: phys.finalAnswer,
        hint: phys.hint,
        commonMistakes: phys.commonMistakes,
        basicsIntro: phys.basicsIntro,
        simpler: phys.simpler,
        isValidationOrClarification: phys.isValidationOrClarification,
      },
      { query, mode, language, ctxPrefix, directNote }
    );
  }

  // 3. Chemistry Learning Engine — uses the SAME shared teaching-mode policy
  const chem = queryChemistryEngine(query, language);
  if (chem) {
    return applySharedTeachingModePolicy(
      {
        topicId: chem.topicId,
        topicTitle: chem.topicTitle,
        sourceLabel: chem.sourceLabel,
        formulaUsed: chem.formulaUsed,
        explanation: chem.answer,
        finalAnswer: chem.finalAnswer,
        hint: chem.hint,
        commonMistakes: chem.commonMistakes,
        basicsIntro: chem.basicsIntro,
        simpler: chem.simpler,
        isValidationOrClarification: chem.isValidationOrClarification,
      },
      { query, mode, language, ctxPrefix, directNote }
    );
  }

  // Guard: NEVER substitute an unrelated worked example for an unsupported specific calculation request!
  const looksLikeSpecificCalculation =
    /\[\s*\[/.test(query) ||
    /=/.test(query) ||
    (/\b(solve|differentiate|integrate|calculate|compute|evaluate|find\s+(?:the\s+)?(?:determinant|inverse|roots|max|min|derivative|integral|cross\s+product|value))\b/i.test(
      query
    ) &&
      (/\d/.test(query) || /\([^)]*[xX][^)]*\)/.test(query)));

  if (looksLikeSpecificCalculation) {
    return {
      topicId: 'unsupported-calculation',
      topicTitle: 'Unsupported Calculation in Offline Engine',
      mode,
      language,
      sourceLabel: 'Honest Coverage Notice · Unsupported Calculation (No Unrelated Example Substituted)',
      grounded: false,
      answer:
        `${ctxPrefix}Lyceum's offline deterministic solver cannot compute "${query}" reliably yet.\n\n` +
        `Rather than substituting an unrelated worked example, please check the expression syntax or switch to a supported calculation type (basic arithmetic, 2×2 determinants/inverses, polynomial derivatives/integrals, linear/quadratic equations, trig extrema, 3D cross products, unit-validated Physics, or Chemistry moles/pH/Gibbs).`,
      followUps: ['Find the determinant of [[1,2],[3,4]] + 9', 'Solve x^2 - 5x + 6 = 0', 'What is 2+2?'],
    };
  }

  const pack = detectReviewedMathTopic(query);
  const frame = LANGUAGE_FRAMING[language] || LANGUAGE_FRAMING.English;

  // Natural conversational greetings & mentor onboarding (no robotic error wall for "yoo" / "hi" / "whats up")
  const trimmedLower = query.trim().toLowerCase().replace(/[!?.,]+$/g, '').trim();
  const isGreeting =
    /^(yo+|yoo+|hey+|hi+|hello+|hii+|heyy+|sup|whats\s*up|what'?s\s*up|wassup|how\s+are\s+you|good\s+(morning|afternoon|evening)|namaste|salam|assalam\s*alaikum|bro+|bhai+)$/i.test(
      trimmedLower
    ) ||
    /^(who\s+are\s+you|what\s+can\s+you\s+do|help\s+me|start|menu)$/i.test(trimmedLower);

  if (!pack && isGreeting) {
    const greetingMap: Record<TutorLanguage, string> = {
      English:
        `${ctxPrefix}Hey! I'm your Lyceum Academic Tutor — ready to help you actually master your syllabus.\n\n` +
        `Tell me what you're studying right now, or try one of these:\n` +
        `• Paste any Math, Physics, or Chemistry problem (works 100% offline with zero key)\n` +
        `• Connect a free Gemini or Groq key above for live worldwide syllabus tutoring (any country, board, Biology, CS, History, JEE, NEET, SAT, or University)\n` +
        `• Pick a teaching mode above (Hint, Find my mistake, Exam prep, or Test my understanding)`,
      'Roman Hindi':
        `${ctxPrefix}Hey! Main hoon tera Lyceum Academic Tutor — chal aaj sach mein padhai aasan banate hain.\n\n` +
        `Bata kaunsa subject ya chapter padhna hai:\n` +
        `• Maths, Physics, ya Chemistry ka koi bhi sawal bhej (bina API key ke offline verified solver turant solve karega)\n` +
        `• Upar apni free Gemini ya Groq key jod kar duniya ke kisi bhi syllabus (CBSE, TSBIE, JEE, NEET, Biology, CS, University) ke liye live AI tutor chala sakta hai\n` +
        `• Upar se Hint, Step-by-Step, ya Find My Mistake mode choose kar`,
      Hindi:
        `${ctxPrefix}नमस्ते! मैं आपका Lyceum Academic Tutor हूँ — चलिए आज पढ़ाई को आसान बनाते हैं।\n\n` +
        `बताइए आप कौन-सा विषय या अध्याय पढ़ना चाहते हैं:\n` +
        `• गणित, भौतिकी या रसायन विज्ञान का कोई भी प्रश्न पूछें (बिना API key के ऑफलाइन Verified Solver तुरंत मदद करेगा)\n` +
        `• ऊपर अपनी मुफ़्त Gemini या Groq कुंजी जोड़कर किसी भी देश या बोर्ड के पूरे पाठ्यक्रम के लिए लाइव AI ट्यूटर चलाएँ`,
      Telugu:
        `${ctxPrefix}హాయ్! నేను మీ Lyceum Academic Tutor — ఈరోజు ఏ సబ్జెక్ట్ లేదా చాప్టర్ చదువుదామో చెప్పండి.\n\n` +
        `• Maths, Physics, లేదా Chemistry ప్రశ్న అడగండి (API key లేకుండానే ఆఫ్‌లైన్ Verified Solver పనిచేస్తుంది)\n` +
        `• పైన ఉచిత Gemini లేదా Groq key కలిపితే ప్రపంచంలోని ఏ సిలబస్ అయినా లైవ్ AI ట్యూటర్‌తో చదువుకోవచ్చు`,
    };
    return {
      topicId: 'mentor-greeting',
      topicTitle: 'Lyceum Tutor Ready',
      mode,
      language,
      sourceLabel: `Lyceum Study Mentor · Ready (${language})`,
      grounded: true,
      answer: greetingMap[language] || greetingMap.English,
      followUps: [
        'Explain Matrices determinant and 2x2 inverse',
        'Solve x^2 - 5x + 6 = 0',
        "Explain Newton's second law",
      ],
    };
  }

  if (!pack) {
    return {
      topicId: 'unsupported',
      topicTitle: 'Connect Live AI or Ask Verified STEM',
      mode,
      language,
      sourceLabel: 'Offline Verified STEM Mode · Connect Free Gemini/Groq Key for All Subjects',
      grounded: false,
      answer:
        `${ctxPrefix}This question is outside the offline verified STEM bank. Connect a free Gemini or Groq API key in the "Live Global AI" bar above to answer ANY subject, country board, textbook, or university question with live streaming.\n\n` +
        `What works right now with zero key (100% offline verified):\n` +
        `• Mathematics: Linear & Quadratic Equations, AP, Coordinate Geometry, Matrices/Determinants, Vectors, Trigonometry, Differentiation, Integration, Probability, Statistics, Mensuration\n` +
        `• Physics: Units, Motion, Newton's Laws, Work/Energy/Power, Gravitation, Oscillations, Waves, Electricity, Optics\n` +
        `• Chemistry: Atomic Structure, Periodic Table, Bonding, Mole Concept, Equations, Acids/Bases/pH, Thermodynamics, Organic Fundamentals`,
      followUps: ['Explain Matrices inverse step by step', "Explain Newton's second law", 'Explain ionic and covalent bonding'],
    };
  }

  const modeBodyMap: Record<TeachingMode, string> = {
    basics: pack.basics,
    'step-by-step': pack.stepByStep,
    classwork: pack.classwork,
    hint: pack.hint,
    simpler: pack.simpler,
    'test-me': `Check Your Understanding (Unassisted — Answer Withheld):\n${pack.checkQuestion.prompt}\n\nUse the deterministic answer checker below to verify your solution.`,
    'exam-prep': pack.examPrep,
    'quick-revision': pack.quickRevision,
    'find-mistake': pack.findMistake,
    alternative: pack.alternative,
  };

  const modeLabel = TEACHING_MODES.find(m => m.id === mode)?.label || mode;

  return {
    topicId: pack.id,
    topicTitle: pack.title,
    mode,
    language,
    sourceLabel: `Reviewed Offline Lesson Material · ${modeLabel} (${language})`,
    grounded: true,
    answer: `${ctxPrefix}${frame.intro}${modeBodyMap[mode]}${frame.notationNote}`,
    checkQuestion: mode === 'hint' ? undefined : pack.checkQuestion,
    followUps:
      mode === 'hint' || mode === 'test-me'
        ? ['Give me a hint', 'Reveal step-by-step solution']
        : [
            `Switch to "Give me a hint" on ${pack.id}`,
            `Switch to "Find my mistake" on ${pack.id}`,
            `Switch to "Test my understanding" on ${pack.id}`,
          ],
  };
}

export function checkDeterministicMathAnswer(
  expected: string,
  userAnswer: string
): { correct: boolean; normalizedUser: string; reason: string } {
  const res = checkMathematicalEquivalence(expected, userAnswer);
  return {
    correct: res.correct,
    normalizedUser: res.normalizedUser,
    reason: res.reason,
  };
}
