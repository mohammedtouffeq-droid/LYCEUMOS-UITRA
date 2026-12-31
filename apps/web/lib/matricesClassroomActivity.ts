/**
 * Lyceum — Original Classroom Activity: Matrices (Multiplication, Dimensions & Negative Signs)
 *
 * Classroom activity for educator review with strict separation between learner prompts
 * and teacher answer keys. Fictional demo roster for Telangana Intermediate 1st Year MPC.
 */

import { checkMathematicalEquivalence, evalSafeScalar } from './mathEquivalence';

export type ClassroomStageId =
  | 'baseline'
  | 'check_rule'
  | 'guided_practice'
  | 'class_doubt'
  | 'independent_exit'
  | 'followup_48h';

export interface ActivityStageSpec {
  id: ClassroomStageId;
  title: string;
  stageLabel: string;
  learnerPrompt: string;
  teacherKey: string;
  hintEnglish?: string;
  hintRomanHindi?: string;
  isIndependentExit?: boolean;
  isFollowUp48h?: boolean;
  isClassDoubt?: boolean;
}

export interface DemoPersona {
  actorId: string;
  displayName: string;
  role: 'teacher' | 'student';
  institutionId: string;
  institutionName: string;
  sectionId: string;
  sectionName: string;
  note: string;
}

export const MATRICES_CLASSROOM_ACTIVITY = {
  id: 'act-tsbie-matrices-mult-01',
  title: 'Matrices: Multiplication Compatibility, Output Dimensions & Negative Signs',
  curriculum: 'Telangana Intermediate (TSBIE) — MPC · First Year',
  subject: 'Mathematics',
  chapter: 'Matrices',
  lessonTitle: 'Matrix Multiplication & Sign Accuracy',
  objective:
    'Determine whether two matrices can be multiplied, find output dimensions, and retain negative signs.',
  reteachRuleConfirmedSignError:
    '5-Minute Reteach: Ask the class to predict the sign of each product (+ × + = +, − × + = −) BEFORE calculating numbers, then check two row-by-column pairs together.',
  reteachRuleAmbiguous23:
    '5-Minute Diagnostic Check: Ask learners who answered 23 on the exit item to write their first product (−2 × 4) separately before assigning a sign error.',
  stages: [
    {
      id: 'baseline',
      title: '1. Baseline',
      stageLabel: 'Baseline',
      learnerPrompt: 'A is 2×3 and B is 3×4. Can AB be formed? What size is it?',
      teacherKey: 'Yes. Inner dimensions match. Outer dimensions give 2×4.',
    },
    {
      id: 'check_rule',
      title: '2. Check the rule',
      stageLabel: 'Check the rule',
      learnerPrompt: 'Can BA be formed with the same matrices? Explain.',
      teacherKey: 'No. 4 and 2 do not match.',
    },
    {
      id: 'guided_practice',
      title: '3. Guided practice',
      stageLabel: 'Guided practice',
      learnerPrompt: 'Multiply the row [3, −2] by the column [4, 5]ᵀ. Write both products before adding.',
      teacherKey: '12 and −10 give 2.',
      hintEnglish: 'Write the two products separately. What sign does each product have?',
      hintRomanHindi: 'Pehle dono products alag likho. Har product ka sign kya hoga?',
    },
    {
      id: 'class_doubt',
      title: '4. Class doubt',
      stageLabel: 'Class doubt',
      learnerPrompt: 'Why does the second product reduce the total?',
      teacherKey: 'A negative multiplied by a positive is negative. Invite a peer to explain with another example.',
      isClassDoubt: true,
    },
    {
      id: 'independent_exit',
      title: '5. Independent exit',
      stageLabel: 'Independent exit',
      learnerPrompt: 'Multiply [−2, 3] by [4, 5]ᵀ. State the result and output dimensions.',
      teacherKey: '−8 + 15 = 7. Output is 1×1.',
      isIndependentExit: true,
    },
    {
      id: 'followup_48h',
      title: '6. Follow-up after 48 hours',
      stageLabel: 'Follow-up (48h)',
      learnerPrompt: 'Multiply [5, −3] by [2, 6]ᵀ.',
      teacherKey: '10 − 18 = −8. Record only once actually attempted.',
      isFollowUp48h: true,
    },
  ] as ActivityStageSpec[],
};

export interface DemoSectionRoster {
  institutionId: string;
  institutionName: string;
  sectionId: string;
  sectionName: string;
  instructor: DemoPersona;
  learners: DemoPersona[];
}

export const DEMO_SECTIONS: DemoSectionRoster[] = [
  {
    institutionId: 'inst-deccan-mpc-demo',
    institutionName: 'Deccan Model Junior College (Demo)',
    sectionId: 'sec-mpc-a',
    sectionName: 'Intermediate 1st Year MPC · Section A',
    instructor: {
      actorId: 'teacher-kavitha-sec-a',
      displayName: 'Ms. Kavitha Rao',
      role: 'teacher',
      institutionId: 'inst-deccan-mpc-demo',
      institutionName: 'Deccan Model Junior College (Demo)',
      sectionId: 'sec-mpc-a',
      sectionName: 'Intermediate 1st Year MPC · Section A',
      note: 'Mathematics Lecturer (Fictional Demo Account)',
    },
    learners: [
      {
        actorId: 'learner-aarav-sec-a',
        displayName: 'Aarav Reddy',
        role: 'student',
        institutionId: 'inst-deccan-mpc-demo',
        institutionName: 'Deccan Model Junior College (Demo)',
        sectionId: 'sec-mpc-a',
        sectionName: 'Intermediate 1st Year MPC · Section A',
        note: 'Participating Learner A (Fictional)',
      },
      {
        actorId: 'learner-meera-sec-a',
        displayName: 'Meera Nair',
        role: 'student',
        institutionId: 'inst-deccan-mpc-demo',
        institutionName: 'Deccan Model Junior College (Demo)',
        sectionId: 'sec-mpc-a',
        sectionName: 'Intermediate 1st Year MPC · Section A',
        note: 'Participating Learner B (Fictional)',
      },
      {
        actorId: 'learner-rohan-sec-a',
        displayName: 'Rohan Verma',
        role: 'student',
        institutionId: 'inst-deccan-mpc-demo',
        institutionName: 'Deccan Model Junior College (Demo)',
        sectionId: 'sec-mpc-a',
        sectionName: 'Intermediate 1st Year MPC · Section A',
        note: 'Absent Learner C (Fictional)',
      },
    ],
  },
  {
    institutionId: 'inst-nizamabad-mpc-demo',
    institutionName: 'Nizamabad Junior College (Demo)',
    sectionId: 'sec-mpc-b',
    sectionName: 'Intermediate 1st Year MPC · Section B',
    instructor: {
      actorId: 'teacher-srinivas-sec-b',
      displayName: 'Mr. Srinivas Rao',
      role: 'teacher',
      institutionId: 'inst-nizamabad-mpc-demo',
      institutionName: 'Nizamabad Junior College (Demo)',
      sectionId: 'sec-mpc-b',
      sectionName: 'Intermediate 1st Year MPC · Section B',
      note: 'Second Institution Lecturer (Fictional)',
    },
    learners: [
      {
        actorId: 'learner-divya-sec-b',
        displayName: 'Divya Sharma',
        role: 'student',
        institutionId: 'inst-nizamabad-mpc-demo',
        institutionName: 'Nizamabad Junior College (Demo)',
        sectionId: 'sec-mpc-b',
        sectionName: 'Intermediate 1st Year MPC · Section B',
        note: 'Second Institution Learner 1 (Fictional)',
      },
      {
        actorId: 'learner-karthik-sec-b',
        displayName: 'Karthik Rao',
        role: 'student',
        institutionId: 'inst-nizamabad-mpc-demo',
        institutionName: 'Nizamabad Junior College (Demo)',
        sectionId: 'sec-mpc-b',
        sectionName: 'Intermediate 1st Year MPC · Section B',
        note: 'Second Institution Learner 2 (Fictional)',
      },
    ],
  },
];

export function findDemoSection(institutionId: string, sectionId: string): DemoSectionRoster | null {
  return DEMO_SECTIONS.find(s => s.institutionId === institutionId && s.sectionId === sectionId) || null;
}

export function findDemoPersona(
  institutionId: string,
  sectionId: string,
  actorId: string
): DemoPersona | null {
  const sec = findDemoSection(institutionId, sectionId);
  if (!sec) return null;
  if (sec.instructor.actorId === actorId) return sec.instructor;
  return sec.learners.find(l => l.actorId === actorId) || null;
}

export type GradingStatus = 'correct' | 'incorrect' | 'needs_teacher_review';

export interface StageEvaluationResult {
  correct: boolean;
  status: GradingStatus;
  review: boolean;
  needsTeacherReview: boolean;
  signErrorConfirmed: boolean;
  feedback: string;
}

/**
 * Extracts the final numeric value from a learner's arithmetic/worded expression:
 * - If "=" is present, evaluates the expression after the LAST "=" (and checks all intermediate "=" parts for consistency).
 * - If worded like "12 and -10 give 2" or "12 and -10 equals 2", extracts the value after the result verb.
 * - Otherwise evaluates the full expression as a safe scalar if pure arithmetic.
 */
function extractFinalCalculatedValue(raw: string): {
  value: number | null;
  hasInconsistentEquation: boolean;
  lhsValue: number | null;
} {
  const norm = raw
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .trim();

  // Case 1: Equation with "=" (e.g. "12 - 10 = -2" or "12 + (-10) = 2")
  if (norm.includes('=')) {
    const parts = norm.split('=').map(p => p.trim()).filter(Boolean);
    if (parts.length < 2) return { value: null, hasInconsistentEquation: false, lhsValue: null };
    const lastRhs = evalSafeScalar(parts[parts.length - 1]);
    const prevLhs = evalSafeScalar(parts[parts.length - 2]);
    if (lastRhs === null) return { value: null, hasInconsistentEquation: false, lhsValue: prevLhs };
    const inconsistent = prevLhs !== null && Math.abs(prevLhs - lastRhs) > 1e-6;
    return { value: lastRhs, hasInconsistentEquation: inconsistent, lhsValue: prevLhs };
  }

  // Case 2: Worded result like "12 and -10 give 2", "10 and -18 gives -8", "result is 2"
  const worded = norm.match(/(?:gives?|equals?|is|result\s*(?:is|:)?|sum\s*(?:is|:)?|total\s*(?:is|:)?|->|→)\s*([+-]?\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?)\s*\.?$/i);
  if (worded) {
    const val = evalSafeScalar(worded[1]);
    return { value: val, hasInconsistentEquation: false, lhsValue: null };
  }

  // Case 3: Pure scalar / pure arithmetic expression (e.g. "2", "-8", "12 - 10")
  const direct = evalSafeScalar(norm);
  if (direct !== null) {
    return { value: direct, hasInconsistentEquation: false, lhsValue: direct };
  }

  return { value: null, hasInconsistentEquation: false, lhsValue: null };
}

export function evaluateClassroomStage(
  stageId: ClassroomStageId,
  answerRaw: string
): StageEvaluationResult {
  const text = answerRaw.trim();
  const lower = text.toLowerCase();

  if (!text) {
    return {
      correct: false,
      status: 'incorrect',
      review: false,
      needsTeacherReview: false,
      signErrorConfirmed: false,
      feedback: 'Please enter an answer before submitting.',
    };
  }

  if (stageId === 'baseline') {
    // Reject any negation / denial of AB being defined (e.g., "AB is not defined. 2×4")
    const hasNegation =
      /\b(no|not\s+defined|not\s+possible|cannot|can't|cant|impossible|undefined|does\s+not\s+exist|doesn't\s+exist)\b/i.test(
        lower
      );
    if (hasNegation) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback:
          'Incorrect: your answer states AB is not defined/cannot be formed. Because columns of A (3) equal rows of B (3), AB IS defined with size 2×4.',
      };
    }

    const hasAffirmative = /\b(yes|can\s+be\s+formed|is\s+defined|defined|possible|can)\b/i.test(lower);
    // Extract ALL dimension pairs so restated inputs like "(2×3)(3×4) gives 2×4" do not hide the output size
    const explicitOutputMatch = text.match(
      /(?:gives?|size\s*(?:is|of|:)?|order\s*(?:is|of|:)?|output\s*(?:is|size|:)?|product\s*(?:is|size|order)?|result\s*(?:is)?|->|→|=)\s*\(?(\d+\s*(?:×|x|\*|by)\s*\d+)\)?/i
    );
    const allDims = Array.from(text.matchAll(/(\d+\s*(?:×|x|\*|by)\s*\d+)/gi)).map(m => m[1]);

    let dimsOk = false;
    if (explicitOutputMatch) {
      dimsOk = checkMathematicalEquivalence('2×4', explicitOutputMatch[1]).correct;
    } else if (allDims.length > 0) {
      // Check the last stated dimension pair (the output size)
      dimsOk = checkMathematicalEquivalence('2×4', allDims[allDims.length - 1]).correct;
    }

    if (hasAffirmative && dimsOk) {
      return {
        correct: true,
        status: 'correct',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: 'Correct: inner dimensions match (3 = 3), giving a 2×4 product matrix.',
      };
    }

    if (dimsOk && !hasAffirmative) {
      return {
        correct: false,
        status: 'needs_teacher_review',
        review: true,
      needsTeacherReview: true,
        signErrorConfirmed: false,
        feedback: 'Needs Teacher Review: output size 2×4 is stated, but please also state explicitly whether AB can be formed.',
      };
    }

    return {
      correct: false,
      status: 'incorrect',
      review: false,
      needsTeacherReview: false,
      signErrorConfirmed: false,
      feedback: 'Check whether the inner dimensions (columns of A = 3, rows of B = 3) match and state the outer output dimensions (2×4).',
    };
  }

  if (stageId === 'check_rule') {
    // Reject affirmative contradictions (e.g., "Yes, BA is defined because the inner dimensions do not match")
    const claimsAffirmative =
      /\byes\b/i.test(lower) ||
      (/\b(is\s+defined|can\s+be\s+formed|possible)\b/i.test(lower) &&
        !/\b(not\s+defined|cannot\s+be\s+formed|can't\s+be\s+formed|not\s+possible|impossible)\b/i.test(lower));
    if (claimsAffirmative) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback:
          'Incorrect: BA cannot be formed because B is 3×4 and A is 2×3, and the inner dimensions (4 and 2) do not match.',
      };
    }

    const hasNegative = /\b(no|cannot|can't|cant|not\s+defined|undefined|not\s+possible|impossible)\b/i.test(lower);
    if (!hasNegative) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: 'State clearly whether BA can be formed ("No") and compare columns of B (4) with rows of A (2).',
      };
    }

    // Contradiction check: "No, the inner dimensions match" claims they match WITHOUT negation!
    const statesMismatch =
      /\b(do\s+not\s+match|don't\s+match|dont\s+match|does\s+not\s+match|doesn't\s+match|not\s+match|mismatch|not\s+equal|unequal|differ|different)\b|!=|≠/i.test(
        lower
      );
    const claimsTheyMatch =
      /\b(dimensions?\s+(?:are\s+)?(?:equal|same|match)|inner\s+dimensions?\s+match|4\s*=\s*2|columns?\s+(?:of\s+b\s+)?(?:match|equal)\s+rows?)\b/i.test(
        lower
      );

    if (claimsTheyMatch && !statesMismatch) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback:
          'Contradictory reasoning: you answered No, but stated that the inner dimensions match. In BA = (3×4)(2×3), 4 ≠ 2, so the inner dimensions do NOT match.',
      };
    }

    const mentions4And2 = /\b4\b/.test(lower) && /\b2\b/.test(lower);
    if (statesMismatch && (mentions4And2 || /inner|column|row/i.test(lower))) {
      return {
        correct: true,
        status: 'correct',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: 'Correct: BA is not defined because columns of B (4) do not match rows of A (2).',
      };
    }

    // Stated "No" without clearly verifiable mathematical justification -> Needs Teacher Review (never auto-correct!)
    return {
      correct: false,
      status: 'needs_teacher_review',
      review: true,
      needsTeacherReview: true,
      signErrorConfirmed: false,
      feedback:
        'Needs Teacher Review: you answered No, but the explanation could not be verified automatically. Mention explicitly that inner dimensions 4 and 2 do not match.',
    };
  }

  if (stageId === 'guided_practice') {
    // Expected: 3*4 = 12 and (-2)*5 = -10, giving 2.
    const calc = extractFinalCalculatedValue(text);
    const wrongSign22 =
      (calc.value !== null && Math.abs(calc.value - 22) < 1e-6) ||
      (/(?:\+|and)\s*\+?10\b/.test(text) && !/(?:-|−)\s*10\b/.test(text) && /\b12\b/.test(text));

    if (calc.hasInconsistentEquation) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: `Arithmetic mismatch: the expression on the left evaluates to ${calc.lhsValue}, which does not equal ${calc.value}. Re-check your subtraction carefully.`,
      };
    }

    if (calc.value !== null && Math.abs(calc.value - 2) < 1e-6) {
      return {
        correct: true,
        status: 'correct',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: 'Verified: 3×4 = 12 and (−2)×5 = −10, so 12 + (−10) = 2.',
      };
    }

    if (wrongSign22) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: true,
        feedback:
          'Sign error detected on the second product: (−2) × 5 is negative (−10), not +10. Try requesting a hint and writing both signs before adding.',
      };
    }

    if (calc.value === null) {
      return {
        correct: false,
        status: 'needs_teacher_review',
        review: true,
        needsTeacherReview: true,
        signErrorConfirmed: false,
        feedback: 'Needs Teacher Review: could not parse a numeric result. Write both products separately (3×4 = 12 and −2×5 = −10) and their sum.',
      };
    }

    return {
      correct: false,
      status: 'incorrect',
      review: false,
      needsTeacherReview: false,
      signErrorConfirmed: false,
      feedback: 'Incorrect result. Write both products separately first (3×4 = 12 and −2×5 = −10), then combine them with their signs.',
    };
  }

  if (stageId === 'followup_48h') {
    // Expected: 5*2 = 10 and (-3)*6 = -18, giving -8.
    const calc = extractFinalCalculatedValue(text);

    if (calc.hasInconsistentEquation) {
      return {
        correct: false,
        status: 'incorrect',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: `Arithmetic mismatch: the left side equals ${calc.lhsValue}, not ${calc.value}. Re-check 10 − 18 carefully.`,
      };
    }

    if (calc.value !== null && Math.abs(calc.value - -8) < 1e-6) {
      return {
        correct: true,
        status: 'correct',
        review: false,
      needsTeacherReview: false,
        signErrorConfirmed: false,
        feedback: 'Verified: 5×2 = 10 and (−3)×6 = −18, giving 10 − 18 = −8.',
      };
    }

    if (calc.value === null) {
      return {
        correct: false,
        status: 'needs_teacher_review',
        review: true,
        needsTeacherReview: true,
        signErrorConfirmed: false,
        feedback: 'Needs Teacher Review: could not parse a numeric result. Compute 5×2 and (−3)×6 separately before adding.',
      };
    }

    const wrongSign28 = Math.abs(calc.value - 28) < 1e-6;
    return {
      correct: false,
      status: 'incorrect',
      review: false,
      needsTeacherReview: false,
      signErrorConfirmed: wrongSign28,
      feedback: wrongSign28
        ? 'Sign error detected: (−3) × 6 is −18, not +18.'
        : 'Incorrect result. Compute 5×2 and (−3)×6 separately with their signs before adding.',
    };
  }

  // Stage 4: Class doubt (open-ended conceptual explanation)
  // Detect explicit confusion / non-answers first (e.g., "I have no idea what sign means")
  const isNonAnswer =
    /\b(no\s+idea|don't\s+know|dont\s+know|do\s+not\s+know|not\s+sure|confused|idk|clueless|no\s+clue|help\s+me)\b/i.test(
      lower
    ) || text.length < 10;

  if (isNonAnswer) {
    return {
      correct: false,
      status: 'incorrect',
      review: true,
      needsTeacherReview: true,
      signErrorConfirmed: false,
      feedback:
        'Not graded as correct — flagged for Teacher Review. Ask your question in the Class Doubt thread so a peer or teacher can explain why negative × positive is negative.',
    };
  }

  // Free-text conceptual explanations cannot be auto-awarded mastery reliably -> Needs Teacher Review!
  return {
    correct: false,
    status: 'needs_teacher_review',
    review: true,
      needsTeacherReview: true,
    signErrorConfirmed: false,
    feedback:
      'Recorded — Needs Teacher Review. Open-ended explanations are reviewed by your instructor rather than auto-graded by keyword matching.',
  };
}

export interface ExitEvaluationResult {
  correct: boolean;
  signErrorStatus: 'none' | 'ambiguous_needs_first_product' | 'confirmed_sign_error' | 'other_error';
  followUpPrompt?: string;
  feedback: string;
}

export function evaluateIndependentExit(
  resultRaw: string,
  dimsRaw: string,
  firstProductRaw?: string
): ExitEvaluationResult {
  const resText = resultRaw.trim();
  const dimText = dimsRaw.trim();

  const valOk = evalSafeScalar(resText) === 7 && !/\d\s+\d/.test(resText);
  const dimsOk = /^1\s*(?:×|x|by|\*)\s*1$/i.test(dimText);

  if (valOk && dimsOk) {
    return {
      correct: true,
      signErrorStatus: 'none',
      feedback: 'Independent exit verified correct: result is 7 and output dimensions are 1×1.',
    };
  }

  const numVal = evalSafeScalar(resText.replace(/^[a-zA-Z\s=]+/, ''));
  if (numVal !== null && Math.abs(numVal - 23) < 1e-6) {
    // Section 4 exact rule: If exit answer is 23, ask for first product before assigning a sign error!
    if (!firstProductRaw || !firstProductRaw.trim()) {
      return {
        correct: false,
        signErrorStatus: 'ambiguous_needs_first_product',
        followUpPrompt:
          'You entered 23. Before confirming the cause, what did you get for the first product (−2 × 4)?',
        feedback:
          'Result is not yet verified. Because 23 alone cannot confirm whether this was a sign error or arithmetic slip, please enter your first product (−2 × 4) below.',
      };
    }

    const fpVal = evalSafeScalar(firstProductRaw.trim().replace(/^[a-zA-Z\s=]+/, ''));
    if (fpVal !== null && Math.abs(fpVal - 8) < 1e-6) {
      return {
        correct: false,
        signErrorStatus: 'confirmed_sign_error',
        feedback:
          'Confirmed sign error: you wrote +8 for (−2 × 4). A negative times a positive is negative (−8), then −8 + 15 = 7.',
      };
    }
    return {
      correct: false,
      signErrorStatus: 'other_error',
      feedback:
        'Thank you for sharing the first product. Re-check both products (−2 × 4 and 3 × 5) and add them with their signs, plus confirm output dimensions (1×2 by 2×1 → 1×1).',
    };
  }

  if (valOk && !dimsOk) {
    return {
      correct: false,
      signErrorStatus: 'other_error',
      feedback: 'Numeric value matches, but check the output dimensions of a (1×2) row multiplied by a (2×1) column.',
    };
  }

  return {
    correct: false,
    signErrorStatus: 'other_error',
    feedback: 'Not yet correct. Re-check the sign of each product and the outer dimensions (rows of first × columns of second).',
  };
}
