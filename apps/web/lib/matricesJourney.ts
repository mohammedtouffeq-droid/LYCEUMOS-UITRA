/**
 * Lyceum — Reviewed First Complete Learning Journey
 * Telangana Intermediate First Year (TSBIE) · MPC · Mathematics Paper 1A · Chapter 3: Matrices
 *
 * Operates 100% without paid AI APIs using clearly labelled reviewed educational explanations.
 */

export interface ConceptSection {
  id: string;
  title: string;
  summary: string;
  formulaBlock: string;
  workedExample: string;
  examTip: string;
}

export interface GuidedPracticeItem {
  id: string;
  prompt: string;
  hint: string;
  options: string[];
  correctIndex: number;
  stepByStepSolution: string;
}

export interface IndependentQuestionItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  rubricFeedback: string;
}

export interface DiagnosticItem {
  id: string;
  prompt: string;
  options: Array<{
    label: string;
    isCorrect: boolean;
    mistakeTag?: 'dimension-mismatch' | 'determinant-sign' | 'adjoint-sign';
    mistakeTitle?: string;
    prerequisiteExplanation?: string;
    guidedCorrection?: string;
  }>;
}

export interface MatricesJourneyProgress {
  diagnosticAnswers: Record<string, number>;
  diagnosedMistakes: string[];
  materialReviewed: boolean;
  lectureReviewed: boolean;
  tutorAsked: boolean;
  tutorQuestionsCount: number;
  guidedCompletedIds: string[];
  guidedCorrectIds: string[];
  independentSubmitted: boolean;
  independentCorrect: boolean;
  independentSelectedIndex: number | null;
  retrySubmitted: boolean;
  retryCorrect: boolean;
  retrySelectedIndex: number | null;
  revisionScheduledFor: string;
  updatedAt: string;
  storageScope: 'device-local' | 'authenticated';
}

export const MATRICES_PROGRESS_KEY = 'lyceum_matrices_journey_v1';

export const MATRICES_META = {
  curriculumId: 'ts-inter-mpc',
  curriculumLabel: 'Telangana Intermediate (TSBIE) — MPC · First Year',
  gradeOrYear: 'First Year',
  subject: 'Mathematics',
  paper: 'Mathematics Paper 1A',
  chapter: 'Matrices',
  lessonSlug: 'ts-inter-1-mpc-matrices',
  lessonTitle: 'Matrices: Order, Multiplication, Determinant & Inverse',
  estimatedMinutes: 35,
  reviewLabel: 'Reviewed TSBIE Paper 1A Study Material',
};

export const MATRICES_SECTIONS: ConceptSection[] = [
  {
    id: 'order-and-types',
    title: '1. Order of a Matrix & Core Types',
    summary:
      'A matrix is a rectangular array of numbers arranged in m rows and n columns, written with order m × n. Every entry aᵢⱼ lies in row i and column j.',
    formulaBlock:
      'A = [aᵢⱼ]ₘₓₙ\nSquare matrix: m = n\nIdentity matrix I₂ = [[1, 0], [0, 1]]\nSymmetric: Aᵀ = A   |   Skew-symmetric: Aᵀ = −A',
    workedExample:
      'If A = [[2, −1, 4], [0, 5, 3]], then A has 2 rows and 3 columns, so its order is 2 × 3. The entry a₂₃ (row 2, column 3) is 3.',
    examTip: 'TSBIE VSAQ (2 marks): Always write rows first, columns second (m × n). Never reverse to n × m.',
  },
  {
    id: 'operations-multiplication',
    title: '2. Matrix Addition, Multiplication & Transpose',
    summary:
      'Addition requires identical orders. Multiplication AB is defined ONLY when columns of A equal rows of B: (m × n)(n × p) → (m × p). In general, AB ≠ BA.',
    formulaBlock:
      '(AB)ᵢⱼ = Σₖ aᵢₖ bₖⱼ\n(A + B)ᵀ = Aᵀ + Bᵀ\n(AB)ᵀ = Bᵀ Aᵀ  (reversal law)',
    workedExample:
      'Let A = [[1, 2], [3, 4]] and B = [[2, 0], [1, 3]].\nRow 1 · Col 1 = 1(2) + 2(1) = 4; Row 1 · Col 2 = 1(0) + 2(3) = 6.\nRow 2 · Col 1 = 3(2) + 4(1) = 10; Row 2 · Col 2 = 3(0) + 4(3) = 12.\nResult: AB = [[4, 6], [10, 12]].',
    examTip: 'Remember the reversal law (AB)ᵀ = Bᵀ Aᵀ; this is a frequent 4-mark SAQ proof step.',
  },
  {
    id: 'determinant-inverse',
    title: '3. Determinant, Singular Matrices & Inverse',
    summary:
      'For a 2 × 2 matrix A = [[a, b], [c, d]], the determinant is |A| = ad − bc. A square matrix is non-singular and invertible if and only if |A| ≠ 0.',
    formulaBlock:
      '|A| = ad − bc\nadj(A) = [[d, −b], [−c, a]]\nA⁻¹ = (1 / |A|) · adj(A),  provided |A| ≠ 0',
    workedExample:
      'For A = [[3, 2], [1, 4]]: |A| = 3(4) − 2(1) = 10 ≠ 0.\nadj(A) = [[4, −2], [−1, 3]].\nTherefore A⁻¹ = (1/10) [[4, −2], [−1, 3]]. Check: A · A⁻¹ = I₂.',
    examTip: 'TSBIE LAQ (7 marks): In Cramer’s Rule and Matrix Inversion Method, always compute |A| first to prove a unique solution exists.',
  },
];

export const MATRICES_WALKTHROUGH_OUTLINE = [
  {
    step: '00:00 – 04:00',
    title: 'Visualizing rows × columns and matrix compatibility',
    note: 'Why a 2 × 3 matrix can multiply a 3 × 2 matrix (yielding 2 × 2), but cannot add to it.',
  },
  {
    step: '04:00 – 10:00',
    title: 'Row-by-column dot product drill',
    note: 'Tracing each entry (AB)ᵢⱼ without sign errors, and verifying AB ≠ BA with a 2 × 2 counterexample.',
  },
  {
    step: '10:00 – 16:00',
    title: 'Determinant, Adjoint & Inverse (2 × 2 and 3 × 3)',
    note: 'Swapping main diagonal entries and negating off-diagonal entries for 2 × 2 adjoint; cofactor transpose for 3 × 3.',
  },
];

export const GUIDED_PRACTICE_ITEMS: GuidedPracticeItem[] = [
  {
    id: 'gp-order-mult',
    prompt: 'Matrix A has order 2 × 3 and matrix B has order 3 × 4. What is the order of the product AB?',
    hint: 'Match the inner dimensions (columns of A = rows of B = 3). The outer dimensions give the product order.',
    options: ['2 × 4', '3 × 3', '4 × 2', 'Product AB is not defined'],
    correctIndex: 0,
    stepByStepSolution:
      'A is (2 × 3) and B is (3 × 4). Inner dimensions both equal 3, so AB is defined and takes the outer dimensions: 2 × 4.',
  },
  {
    id: 'gp-det-2x2',
    prompt: 'Find the determinant |A| for A = [[5, 3], [2, 4]]. Is A invertible?',
    hint: 'Use |A| = ad − bc with a = 5, b = 3, c = 2, d = 4. A matrix is invertible when |A| ≠ 0.',
    options: [
      '|A| = 14, invertible (non-singular)',
      '|A| = 26, invertible (non-singular)',
      '|A| = 14, not invertible (singular)',
      '|A| = 0, not invertible (singular)',
    ],
    correctIndex: 0,
    stepByStepSolution:
      '|A| = (5)(4) − (3)(2) = 20 − 6 = 14. Because |A| = 14 ≠ 0, A is non-singular and A⁻¹ exists.',
  },
];

export const INDEPENDENT_QUESTION: IndependentQuestionItem = {
  id: 'iq-tsbie-inverse',
  prompt:
    'Independent Check (TSBIE Pattern): For A = [[2, 1], [5, 3]], find A⁻¹.',
  options: [
    '[[3, −1], [−5, 2]]',
    '[[3, 1], [5, 2]]',
    '(1/11) [[3, −1], [−5, 2]]',
    'A⁻¹ does not exist because |A| = 0',
  ],
  correctIndex: 0,
  rubricFeedback:
    'Step 1: Compute |A| = (2)(3) − (1)(5) = 6 − 5 = 1 ≠ 0.\nStep 2: Swap the diagonal (2 and 3) and negate off-diagonal entries (1 → −1, 5 → −5) to get adj(A) = [[3, −1], [−5, 2]].\nStep 3: Divide by |A| = 1, giving A⁻¹ = [[3, −1], [−5, 2]]. Verification: A · A⁻¹ = [[6−5, −2+2], [15−15, −5+6]] = I₂.',
};

export const DIAGNOSTIC_ITEMS: DiagnosticItem[] = [
  {
    id: 'diag-det-sign',
    prompt: 'Diagnostic 1: Compute the determinant |M| for M = [[3, 2], [4, 5]].',
    options: [
      {
        label: '7',
        isCorrect: true,
      },
      {
        label: '23',
        isCorrect: false,
        mistakeTag: 'determinant-sign',
        mistakeTitle: 'Determinant Sign Error (added ad + bc instead of ad − bc)',
        prerequisiteExplanation:
          'A 2×2 determinant measures signed area scaling: main diagonal product (ad) MINUS off-diagonal product (bc). Adding them overstates the determinant.',
        guidedCorrection:
          'Compute main diagonal: 3 × 5 = 15. Compute off-diagonal: 2 × 4 = 8. Subtract: 15 − 8 = 7.',
      },
      {
        label: '−7',
        isCorrect: false,
        mistakeTag: 'determinant-sign',
        mistakeTitle: 'Reversed Diagonal Order (bc − ad instead of ad − bc)',
        prerequisiteExplanation:
          'Always start with the top-left to bottom-right diagonal (ad), then subtract the top-right to bottom-left diagonal (bc).',
        guidedCorrection:
          'Write (3)(5) first (= 15), then subtract (2)(4) (= 8) to get +7.',
      },
    ],
  },
  {
    id: 'diag-order',
    prompt: 'Diagnostic 2: If P is 2 × 3 and Q is 3 × 2, what is the order of PQ?',
    options: [
      {
        label: '2 × 2',
        isCorrect: true,
      },
      {
        label: '3 × 3',
        isCorrect: false,
        mistakeTag: 'dimension-mismatch',
        mistakeTitle: 'Inner vs Outer Dimension Confusion',
        prerequisiteExplanation:
          'In (m × n)(n × p), the matching inner number n cancels during row-by-column dot products; the resulting matrix has outer dimensions m × p.',
        guidedCorrection:
          'For (2 × 3)(3 × 2), the inner 3s match and cancel, leaving outer dimensions 2 × 2.',
      },
      {
        label: 'Product PQ is undefined',
        isCorrect: false,
        mistakeTag: 'dimension-mismatch',
        mistakeTitle: 'Confused Addition Rule with Multiplication Rule',
        prerequisiteExplanation:
          'Addition requires identical orders, but multiplication only requires columns of P = rows of Q.',
        guidedCorrection:
          'P has 3 columns and Q has 3 rows (3 = 3), so PQ IS defined with order 2 × 2.',
      },
    ],
  },
];

export const INDEPENDENT_RETRY_QUESTION: IndependentQuestionItem = {
  id: 'iq-tsbie-inverse-retry',
  prompt:
    'Independent Retry (Different Values): For B = [[4, 3], [1, 2]], find B⁻¹.',
  options: [
    '(1/5) [[2, −3], [−1, 4]]',
    '(1/11) [[2, −3], [−1, 4]]',
    '(1/5) [[2, 3], [1, 4]]',
    'B⁻¹ does not exist because |B| = 0',
  ],
  correctIndex: 0,
  rubricFeedback:
    'Step 1: |B| = (4)(2) − (3)(1) = 8 − 3 = 5 ≠ 0.\nStep 2: adj(B) = [[2, −3], [−1, 4]] (swap 4 & 2; negate 3 & 1).\nStep 3: B⁻¹ = (1/5) [[2, −3], [−1, 4]].',
};

export function emptyMatricesProgress(): MatricesJourneyProgress {
  return {
    diagnosticAnswers: {},
    diagnosedMistakes: [],
    materialReviewed: false,
    lectureReviewed: false,
    tutorAsked: false,
    tutorQuestionsCount: 0,
    guidedCompletedIds: [],
    guidedCorrectIds: [],
    independentSubmitted: false,
    independentCorrect: false,
    independentSelectedIndex: null,
    retrySubmitted: false,
    retryCorrect: false,
    retrySelectedIndex: null,
    revisionScheduledFor: '',
    updatedAt: '',
    storageScope: 'device-local',
  };
}

export function loadMatricesProgress(): MatricesJourneyProgress {
  if (typeof window === 'undefined') return emptyMatricesProgress();
  try {
    const raw = localStorage.getItem(MATRICES_PROGRESS_KEY);
    if (!raw) return emptyMatricesProgress();
    const parsed = JSON.parse(raw);
    return {
      ...emptyMatricesProgress(),
      ...parsed,
      diagnosticAnswers:
        parsed?.diagnosticAnswers && typeof parsed.diagnosticAnswers === 'object' ? parsed.diagnosticAnswers : {},
      diagnosedMistakes: Array.isArray(parsed?.diagnosedMistakes) ? parsed.diagnosedMistakes : [],
      guidedCompletedIds: Array.isArray(parsed?.guidedCompletedIds) ? parsed.guidedCompletedIds : [],
      guidedCorrectIds: Array.isArray(parsed?.guidedCorrectIds) ? parsed.guidedCorrectIds : [],
    };
  } catch {
    return emptyMatricesProgress();
  }
}

export function isMatricesMasteryEarned(p: MatricesJourneyProgress): boolean {
  // Mastery is NEVER awarded from video or material review alone.
  return Boolean((p.independentSubmitted && p.independentCorrect) || (p.retrySubmitted && p.retryCorrect));
}

export interface UnifiedMatricesSummary {
  completionPercent: number;
  assistedCorrect: number;
  assistedTotal: number;
  independentAttempted: boolean;
  independentMasteryEarned: boolean;
  independentStatusLabel: string;
}

export function getMatricesSummary(p: MatricesJourneyProgress): UnifiedMatricesSummary {
  const mastery = isMatricesMasteryEarned(p);
  const attempted = Boolean(p.independentSubmitted || p.retrySubmitted);
  return {
    completionPercent: computeMatricesCompletionPercent(p),
    assistedCorrect: p.guidedCorrectIds.length,
    assistedTotal: GUIDED_PRACTICE_ITEMS.length,
    independentAttempted: attempted,
    independentMasteryEarned: mastery,
    independentStatusLabel: mastery
      ? 'Mastery Earned (Independent)'
      : attempted
        ? 'Independent Check Needs Retry'
        : 'Independent Check Pending',
  };
}

export function saveMatricesProgress(progress: MatricesJourneyProgress): MatricesJourneyProgress {
  const next: MatricesJourneyProgress = {
    ...progress,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(MATRICES_PROGRESS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function computeMatricesCompletionPercent(p: MatricesJourneyProgress): number {
  let done = 0;
  const total = 5;
  if (p.materialReviewed) done += 1;
  if (p.lectureReviewed) done += 1;
  if (p.tutorAsked) done += 1;
  if (p.guidedCompletedIds.length >= GUIDED_PRACTICE_ITEMS.length) done += 1;
  if (p.independentSubmitted || p.retrySubmitted) done += 1;
  return Math.round((done / total) * 100);
}

/**
 * Deterministic reviewed explanation engine for AI-disabled / offline mode.
 * Clearly labelled as reviewed educational content (never claims to be a live LLM).
 */
export function getReviewedMatricesExplanation(question: string): {
  title: string;
  body: string;
  sourceLabel: string;
} {
  const q = question.toLowerCase();

  if (q.includes('commut') || q.includes('ab') || q.includes('ba') || q.includes('multipl')) {
    return {
      title: 'Why Matrix Multiplication Is Generally Not Commutative (AB ≠ BA)',
      sourceLabel: 'Reviewed Educational Explanation · TSBIE Paper 1A (AI-Disabled Mode)',
      body:
        '1. Compatibility check: If A is m × n and B is n × p, then AB has order m × p, while BA may not even be defined unless p = m.\n' +
        '2. Even for 2 × 2 square matrices, row-by-column dot products combine different entries.\n' +
        '3. Concrete counterexample: Let A = [[1, 0], [0, 0]] and B = [[0, 1], [0, 0]]. Then AB = [[0, 1], [0, 0]], whereas BA = [[0, 0], [0, 0]]. Hence AB ≠ BA.',
    };
  }

  if (q.includes('inverse') || q.includes('singular') || q.includes('adjoint') || q.includes('determinant')) {
    return {
      title: 'Determinant, Singular Matrices & Finding A⁻¹',
      sourceLabel: 'Reviewed Educational Explanation · TSBIE Paper 1A (AI-Disabled Mode)',
      body:
        '1. Compute the determinant |A|. For 2 × 2 matrix [[a, b], [c, d]], |A| = ad − bc.\n' +
        '2. If |A| = 0, the matrix is singular and has NO inverse because dividing by |A| is undefined.\n' +
        '3. If |A| ≠ 0, form adj(A) = [[d, −b], [−c, a]] (swap main diagonal, negate off-diagonal) and compute A⁻¹ = (1 / |A|) · adj(A).\n' +
        '4. Always verify: A · A⁻¹ = I₂.',
    };
  }

  if (q.includes('transpose') || q.includes('symmetric') || q.includes('skew')) {
    return {
      title: 'Transpose, Symmetric & Skew-Symmetric Matrices',
      sourceLabel: 'Reviewed Educational Explanation · TSBIE Paper 1A (AI-Disabled Mode)',
      body:
        '1. The transpose Aᵀ swaps rows and columns: (Aᵀ)ᵢⱼ = Aⱼᵢ.\n' +
        '2. Reversal law: (AB)ᵀ = Bᵀ Aᵀ (order reverses!).\n' +
        '3. Symmetric: Aᵀ = A. Skew-symmetric: Aᵀ = −A (every main-diagonal element of a skew-symmetric matrix must be 0).',
    };
  }

  if (q.includes('cramer') || q.includes('system') || q.includes('linear')) {
    return {
      title: 'Solving Linear Equations with Matrices & Cramer’s Rule',
      sourceLabel: 'Reviewed Educational Explanation · TSBIE Paper 1A (AI-Disabled Mode)',
      body:
        'Write the system as AX = B, where A is the coefficient matrix, X is the column of unknowns, and B is the constants column.\n' +
        '• Matrix Inversion Method: If Δ = |A| ≠ 0, then X = A⁻¹ B.\n' +
        '• Cramer’s Rule: x = Δ₁ / Δ, y = Δ₂ / Δ, z = Δ₃ / Δ, where Δᵢ replaces column i of A with B.',
    };
  }

  return {
    title: 'Reviewed Matrices Concept Guide (TSBIE First Year MPC)',
    sourceLabel: 'Reviewed Educational Explanation · TSBIE Paper 1A (AI-Disabled Mode)',
    body:
      'For any Matrices problem in Telangana Intermediate Paper 1A, follow this 3-step check:\n' +
      '1. Order check: Confirm m × n before adding (same order) or multiplying (inner dimensions equal).\n' +
      '2. Algebraic laws: (AB)ᵀ = Bᵀ Aᵀ, AB ≠ BA in general, and A · I = I · A = A.\n' +
      '3. Invertibility check: Compute |A| first. If |A| ≠ 0, use A⁻¹ = (1 / |A|) · adj(A).\n' +
      'Tip: Try asking specifically about "multiplication order", "inverse", "transpose", or "Cramer’s rule" for a focused worked proof.',
  };
}
