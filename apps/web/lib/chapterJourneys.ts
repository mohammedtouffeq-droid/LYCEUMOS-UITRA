/**
 * Lyceum Tier 2 — Multi-Chapter Interactive Mastery Journeys Engine
 *
 * Extends the proven Matrices recovery pattern (diagnostic -> mistake diagnosis ->
 * guided correction -> randomized independent retry -> FSRS mastery) across
 * Telangana SSC, Telangana Inter MPC & BiPC, CBSE 9-12, JEE Main, and NEET UG.
 */

import { checkMathematicalEquivalence } from './mathEquivalence';

export interface ChapterJourneyQuestion {
  id: string;
  concept: string;
  prompt: string;
  expectedAnswer: string;
  hint: string;
  mistakeDiagnostics: Array<{ pattern: RegExp; diagnosis: string }>;
  prerequisiteNote: string;
  retryVariant: {
    prompt: string;
    expectedAnswer: string;
    explanation: string;
  };
}

export interface ChapterJourneySpec {
  id: string;
  subject: 'Mathematics' | 'Physics' | 'Chemistry' | 'Biology';
  title: string;
  curricula: string[];
  classLabel: string;
  overview: string;
  keyFormulas: string[];
  recommendedVideoId?: string;
  questions: ChapterJourneyQuestion[];
}

export const CHAPTER_JOURNEYS: ChapterJourneySpec[] = [
  {
    id: 'quadratics',
    subject: 'Mathematics',
    title: 'Quadratic Equations & Discriminant',
    curricula: ['Telangana SSC Class 10', 'Telangana Inter 1st Year MPC', 'CBSE Class 10–11', 'JEE Main'],
    classLabel: 'Class 10 / Inter 1st Year',
    overview: 'Master root finding by factoring and quadratic formula, nature of roots via discriminant D = b² − 4ac, and Vieta sum/product relations.',
    keyFormulas: [
      'ax² + bx + c = 0  ⇒  x = (−b ± √(b² − 4ac)) / (2a)',
      'Discriminant D = b² − 4ac (> 0 two real roots, = 0 equal roots, < 0 complex roots)',
      'Sum of roots α + β = −b/a, Product of roots αβ = c/a',
    ],
    recommendedVideoId: 'lec-hi-quad-factor',
    questions: [
      {
        id: 'quad-1',
        concept: 'Factoring & Roots',
        prompt: 'Solve x² − 9x + 20 = 0 (enter both roots separated by a comma, e.g. 4, 5).',
        expectedAnswer: '4, 5',
        hint: 'Find two integers whose sum is +9 and product is +20.',
        mistakeDiagnostics: [
          { pattern: /-\s*4|-\s*5/, diagnosis: 'Sign flip error: (x − 4)(x − 5) = 0 gives positive roots x = 4 and x = 5, not negative.' },
          { pattern: /^\s*(4|5)\s*$/, diagnosis: 'You found only one root. A degree-2 polynomial with D > 0 has two roots.' },
        ],
        prerequisiteNote: 'When x² − Sx + P = 0 factors as (x − r₁)(x − r₂) = 0, setting each factor to zero flips the sign inside the parentheses.',
        retryVariant: {
          prompt: 'Independent retry: Solve x² − 11x + 28 = 0 (enter both roots separated by a comma).',
          expectedAnswer: '4, 7',
          explanation: 'x² − 11x + 28 = (x − 4)(x − 7) = 0 ⇒ x = 4, 7.',
        },
      },
      {
        id: 'quad-2',
        concept: 'Discriminant & Nature of Roots',
        prompt: 'Find the discriminant D = b² − 4ac of 2x² − 5x + 3 = 0.',
        expectedAnswer: '1',
        hint: 'Identify a = 2, b = −5, c = 3. Remember (−5)² = +25.',
        mistakeDiagnostics: [
          { pattern: /-49/, diagnosis: 'Sign error on b²: (−5)² is +25, not −25.' },
          { pattern: /49/, diagnosis: 'Sign error on −4ac: subtract 4(2)(3) = 24 from 25, do not add it.' },
        ],
        prerequisiteNote: 'Always wrap negative b in parentheses when squaring: (−b)² = +b².',
        retryVariant: {
          prompt: 'Independent retry: Find the discriminant D of 3x² − 7x + 2 = 0.',
          expectedAnswer: '25',
          explanation: 'D = (−7)² − 4(3)(2) = 49 − 24 = 25 (> 0, two distinct rational roots).',
        },
      },
    ],
  },
  {
    id: 'vectors',
    subject: 'Mathematics',
    title: 'Vector Algebra: Dot & Cross Products',
    curricula: ['Telangana Inter 1st Year MPC', 'CBSE Class 12', 'JEE Main'],
    classLabel: 'Inter 1st Year / Class 12',
    overview: 'Build geometric intuition and computational accuracy for 3D dot products, projections, cross products, and anti-commutativity (B × A = −(A × B)).',
    keyFormulas: [
      'A · B = a₁b₁ + a₂b₂ + a₃b₃ = |A||B| cos θ',
      'A × B = (a₂b₃ − a₃b₂, a₃b₁ − a₁b₃, a₁b₂ − a₂b₁)',
      'Anti-commutativity: B × A = −(A × B)',
    ],
    recommendedVideoId: 'lec-3b1b-lin-trans',
    questions: [
      {
        id: 'vec-1',
        concept: '3D Dot Product',
        prompt: 'Compute the dot product A · B for A = (2, −3, 4) and B = (5, 2, −1).',
        expectedAnswer: '0',
        hint: 'Multiply matching components and sum: 2(5) + (−3)(2) + 4(−1).',
        mistakeDiagnostics: [
          { pattern: /12|20/, diagnosis: 'Watch negative signs: (−3)(2) = −6 and (4)(−1) = −4, so 10 − 6 − 4 = 0 (orthogonal vectors!).' },
        ],
        prerequisiteNote: 'When A · B = 0 for non-zero vectors, A and B are perpendicular (90°).',
        retryVariant: {
          prompt: 'Independent retry: Compute A · B for A = (3, −1, 2) and B = (4, 5, −1).',
          expectedAnswer: '5',
          explanation: '3(4) + (−1)(5) + 2(−1) = 12 − 5 − 2 = 5.',
        },
      },
      {
        id: 'vec-2',
        concept: 'Cross Product & Orientation',
        prompt: 'Compute B × A where A = (1, 0, 0) and B = (0, 1, 0). Format: (x, y, z).',
        expectedAnswer: '(0, 0, -1)',
        hint: 'Order matters! i × j = +k, so j × i = −k.',
        mistakeDiagnostics: [
          { pattern: /\(\s*0\s*,\s*0\s*,\s*1\s*\)/, diagnosis: 'Order reversal mistake: A × B = (0, 0, 1), so B × A = −(A × B) = (0, 0, −1).' },
        ],
        prerequisiteNote: 'Cross product is anti-commutative: swapping the two vectors flips the sign of every component.',
        retryVariant: {
          prompt: 'Independent retry: Compute A × B where A = (0, 0, 2) and B = (3, 0, 0). Format: (x, y, z).',
          expectedAnswer: '(0, 6, 0)',
          explanation: '2k × 3i = 6(k × i) = 6j = (0, 6, 0).',
        },
      },
    ],
  },
  {
    id: 'differentiation',
    subject: 'Mathematics',
    title: 'Limits & Differentiation Rules',
    curricula: ['Telangana Inter 1st Year MPC', 'CBSE Class 11–12', 'JEE Main', 'AP Calculus'],
    classLabel: 'Class 11–12 / Inter 1B',
    overview: 'Master power, product, quotient, and chain rules along with critical-point maxima/minima checks.',
    keyFormulas: [
      'd/dx (xⁿ) = n·xⁿ⁻¹',
      'Product Rule: (uv)′ = u′v + uv′',
      'Chain Rule: d/dx f(g(x)) = f′(g(x)) · g′(x)',
    ],
    questions: [
      {
        id: 'diff-1',
        concept: 'Sum & Product Differentiation',
        prompt: 'Find the derivative of f(x) = (x + 1)(x − 1) + 3x at x = 2 (enter the exact number f′(2)).',
        expectedAnswer: '7',
        hint: 'Expand first: (x + 1)(x − 1) + 3x = x² − 1 + 3x, then differentiate every term.',
        mistakeDiagnostics: [
          { pattern: /^\s*4\s*$/, diagnosis: 'You differentiated x² (getting 2x = 4) but dropped the +3x term whose derivative is +3.' },
        ],
        prerequisiteNote: 'Differentiation is linear: differentiate ALL terms in a sum, never just the first product.',
        retryVariant: {
          prompt: 'Independent retry: Find f′(3) for f(x) = x² + 5x − 7 (enter the exact number).',
          expectedAnswer: '11',
          explanation: 'f′(x) = 2x + 5 ⇒ f′(3) = 2(3) + 5 = 11.',
        },
      },
      {
        id: 'diff-2',
        concept: 'Trigonometric Amplitude & Offset',
        prompt: 'Find the maximum value of y = 3 cos x + 4 sin x + 2.',
        expectedAnswer: '7',
        hint: 'The max of a cos x + b sin x is √(a² + b²), then add the constant vertical shift +2.',
        mistakeDiagnostics: [
          { pattern: /^\s*5\s*$/, diagnosis: 'You computed √(3² + 4²) = 5 correctly, but forgot to add the constant shift +2!' },
        ],
        prerequisiteNote: 'For a cos x + b sin x + c, range is [c − √(a² + b²), c + √(a² + b²)].',
        retryVariant: {
          prompt: 'Independent retry: Find the maximum value of y = 5 cos x + 12 sin x + 4.',
          expectedAnswer: '17',
          explanation: '√(5² + 12²) = 13, plus offset 4 gives max = 17.',
        },
      },
    ],
  },
  {
    id: 'kinematics',
    subject: 'Physics',
    title: 'Kinematics, Newton’s Laws & SI Units',
    curricula: ['Telangana Inter 1st Year MPC/BiPC', 'CBSE Class 11', 'JEE Main', 'NEET UG'],
    classLabel: 'Class 11 / Inter 1st Year',
    overview: 'Eliminate unit-conversion traps (g → kg, km/h → m/s) and master SUVAT equations, force, and kinetic energy.',
    keyFormulas: [
      'v = u + at,   s = ut + ½at²,   v² = u² + 2as',
      '1 km/h = 5/18 m/s (divide km/h by 3.6 to get m/s)',
      'F = ma (N = kg·m/s²),   KE = ½mv² (J)',
    ],
    recommendedVideoId: 'lec-hi-kinematics',
    questions: [
      {
        id: 'kin-1',
        concept: 'SI Unit Conversion in Force',
        prompt: 'Find the net force in Newtons (N) acting on a 500 g mass accelerating at 3 m/s² (enter number only).',
        expectedAnswer: '1.5',
        hint: 'Convert 500 g to kilograms first: 500 g = 0.5 kg.',
        mistakeDiagnostics: [
          { pattern: /^\s*1500\s*$/, diagnosis: 'Unit trap! 500 g = 0.5 kg, not 500 kg. F = 0.5 × 3 = 1.5 N.' },
        ],
        prerequisiteNote: '1 Newton = 1 kg·m/s². Mass MUST be converted from grams to kilograms before applying F = ma.',
        retryVariant: {
          prompt: 'Independent retry: Find the net force in Newtons on a 250 g block accelerating at 8 m/s² (number only).',
          expectedAnswer: '2',
          explanation: 'm = 0.25 kg ⇒ F = 0.25 × 8 = 2 N.',
        },
      },
      {
        id: 'kin-2',
        concept: 'Speed Unit Conversion & Kinetic Energy',
        prompt: 'Find the kinetic energy in Joules (J) of a 5 kg object moving at 36 km/h (enter number only).',
        expectedAnswer: '250',
        hint: 'Convert 36 km/h to m/s first: 36 × (5/18) = 10 m/s, then compute ½mv².',
        mistakeDiagnostics: [
          { pattern: /3240/, diagnosis: 'Unit trap! You plugged 36 km/h directly into ½mv². Convert 36 km/h = 10 m/s first ⇒ ½(5)(10²) = 250 J.' },
        ],
        prerequisiteNote: 'Always divide km/h by 3.6 (or multiply by 5/18) to obtain m/s before computing Joules.',
        retryVariant: {
          prompt: 'Independent retry: Find the kinetic energy in Joules of a 4 kg object moving at 72 km/h (number only).',
          expectedAnswer: '800',
          explanation: '72 km/h = 20 m/s ⇒ KE = 0.5 × 4 × 20² = 800 J.',
        },
      },
    ],
  },
  {
    id: 'stoichiometry',
    subject: 'Chemistry',
    title: 'Moles, Concentration & Acid-Base pH',
    curricula: ['Telangana Inter 1st Year MPC/BiPC', 'CBSE Class 11', 'NEET UG', 'JEE Main'],
    classLabel: 'Class 11 / Inter 1st Year',
    overview: 'Master mole stoichiometry independent of word order, strong acid vs strong base pH calculations, and Kw = 10⁻¹⁴ at 25°C.',
    keyFormulas: [
      'n = mass (g) / Molar Mass (g/mol)',
      'pH = −log₁₀[H⁺],   pOH = −log₁₀[OH⁻]',
      'At 25°C: pH + pOH = 14',
    ],
    recommendedVideoId: 'lec-hi-chem-molarity',
    questions: [
      {
        id: 'chem-1',
        concept: 'Moles from Mass & Molar Mass',
        prompt: 'A substance has molar mass 18 g/mol and sample mass 90 g. How many moles are present? (number only).',
        expectedAnswer: '5',
        hint: 'Moles = sample mass ÷ molar mass (always check units: g ÷ (g/mol) = mol).',
        mistakeDiagnostics: [
          { pattern: /^\s*0\.2\s*$/, diagnosis: 'Inverted ratio: you divided molar mass by sample mass (18/90). Divide mass (90 g) by molar mass (18 g/mol) = 5 mol.' },
        ],
        prerequisiteNote: 'Identify quantities by their units (g = mass, g/mol = molar mass), never by sentence order.',
        retryVariant: {
          prompt: 'Independent retry: Given molar mass 44 g/mol (CO₂) and sample mass 132 g, how many moles are present? (number only).',
          expectedAnswer: '3',
          explanation: 'n = 132 g / 44 g/mol = 3 mol.',
        },
      },
      {
        id: 'chem-2',
        concept: 'Strong Base pH at 25°C',
        prompt: 'Find the pH of a 10⁻³ M NaOH (strong base) aqueous solution at 25°C (number only).',
        expectedAnswer: '11',
        hint: 'NaOH produces [OH⁻] = 10⁻³ M, so pOH = 3. Then use pH = 14 − pOH.',
        mistakeDiagnostics: [
          { pattern: /^\s*3\s*$/, diagnosis: 'Acid/Base confusion! 3 is the pOH because NaOH is a strong BASE. pH = 14 − 3 = 11 (basic).' },
        ],
        prerequisiteNote: 'For strong bases (NaOH, KOH), −log₁₀(concentration) gives pOH, NOT pH. Subtract from 14 at 25°C.',
        retryVariant: {
          prompt: 'Independent retry: Find the pH of a 10⁻² M KOH solution at 25°C (number only).',
          expectedAnswer: '12',
          explanation: '[OH⁻] = 10⁻² M ⇒ pOH = 2 ⇒ pH = 14 − 2 = 12.',
        },
      },
    ],
  },
  {
    id: 'cell-biology',
    subject: 'Biology',
    title: 'Cell Structure, Organelles & Mitosis',
    curricula: ['Telangana SSC Class 10', 'Telangana Inter 1st Year BiPC', 'CBSE Class 9–11', 'NEET UG'],
    classLabel: 'Class 9–11 / BiPC / NEET',
    overview: 'Understand eukaryotic cell membranes, semi-autonomous organelles (mitochondria & plastids), and chromosome tracking through the cell cycle.',
    keyFormulas: [
      'Fluid Mosaic Model: Phospholipid bilayer + embedded proteins',
      'Semi-autonomous organelles (own circular DNA + 70S ribosomes): Mitochondria & Chloroplasts',
      'Mitosis (Equational division): 2n parent cell → two identical 2n daughter cells',
    ],
    recommendedVideoId: 'lec-te-bio-cell-membrane',
    questions: [
      {
        id: 'bio-1',
        concept: 'Mitosis Chromosome Conservation',
        prompt: 'A diploid human somatic cell has 46 chromosomes. After one complete mitotic division, how many chromosomes does EACH daughter cell contain? (number only).',
        expectedAnswer: '46',
        hint: 'Mitosis is equational division (DNA replicates in S-phase first, then splits equally).',
        mistakeDiagnostics: [
          { pattern: /^\s*23\s*$/, diagnosis: 'Mitosis vs Meiosis mix-up! Halving to 23 occurs in MEIOSIS (gametes). Mitosis preserves the diploid number: 46.' },
          { pattern: /^\s*92\s*$/, diagnosis: 'Chromatids separate during anaphase so each daughter cell receives 46 chromosomes, not 92.' },
        ],
        prerequisiteNote: 'Mitosis preserves chromosome number (2n → 2n); Meiosis halves it (2n → n).',
        retryVariant: {
          prompt: 'Independent retry: An onion root-tip cell has 2n = 16 chromosomes. After mitosis, how many chromosomes are in each daughter cell? (number only).',
          expectedAnswer: '16',
          explanation: 'Mitosis is equational division, so each daughter cell retains 2n = 16 chromosomes.',
        },
      },
      {
        id: 'bio-2',
        concept: 'DNA Synthesis Phase',
        prompt: 'During which sub-phase of Interphase does DNA replication occur? (enter G1, S, G2, or M).',
        expectedAnswer: 'S',
        hint: 'Interphase consists of G1 (growth), S (synthesis), and G2 (preparation for mitosis).',
        mistakeDiagnostics: [
          { pattern: /^m$/i, diagnosis: 'M-phase is nuclear/cell division (mitosis); DNA replication happens earlier in S-phase of interphase.' },
        ],
        prerequisiteNote: 'Cell cycle order: G1 → S (DNA doubles from 2C to 4C) → G2 → M.',
        retryVariant: {
          prompt: 'Independent retry: If a cell has 2C DNA content in G1 phase, what is its DNA content immediately after S phase? (enter 2C or 4C).',
          expectedAnswer: '4C',
          explanation: 'DNA doubles during S-phase from 2C to 4C while chromosome number stays 2n.',
        },
      },
    ],
  },
];

export function getChapterJourney(chapterId: string): ChapterJourneySpec | undefined {
  return CHAPTER_JOURNEYS.find((c) => c.id === chapterId.toLowerCase());
}

export function evaluateChapterAnswer(
  question: ChapterJourneyQuestion,
  studentInput: string,
  isRetry = false
): { correct: boolean; diagnosis: string } {
  const cleaned = studentInput.trim();
  const target = isRetry ? question.retryVariant.expectedAnswer : question.expectedAnswer;
  if (!cleaned) {
    return { correct: false, diagnosis: 'Enter your answer first so we can diagnose your reasoning.' };
  }

  // Exact case-insensitive match or mathematical equivalence (handles x=3,2 == 2,3, decimals, vectors)
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
  if (norm(cleaned) === norm(target) || checkMathematicalEquivalence(cleaned, target).correct) {
    return {
      correct: true,
      diagnosis: isRetry
        ? `Independent mastery verified! ${question.retryVariant.explanation}`
        : 'Correct! Now confirm true independent mastery on a fresh retry variant with new numbers.',
    };
  }

  if (!isRetry) {
    for (const rule of question.mistakeDiagnostics) {
      if (rule.pattern.test(cleaned)) {
        return { correct: false, diagnosis: rule.diagnosis };
      }
    }
  }

  return {
    correct: false,
    diagnosis: isRetry
      ? `Not quite yet. Review the core rule: ${question.prerequisiteNote}`
      : `Mismatch detected. Hint: ${question.hint}`,
  };
}
