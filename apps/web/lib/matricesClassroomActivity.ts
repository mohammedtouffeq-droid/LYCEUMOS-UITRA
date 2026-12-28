/**
 * Lyceum — Original Classroom Activity: Matrices (Multiplication, Dimensions & Negative Signs)
 *
 * Classroom activity for educator review with strict separation between learner prompts
 * and teacher answer keys. Fictional demo roster for Telangana Intermediate 1st Year MPC.
 */

import { evalSafeScalar } from './mathEquivalence';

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


export function evaluateClassroomStage(stageId: ClassroomStageId, answerRaw: string) {
  const text = answerRaw.trim().toLowerCase().replace(/[−–]/g,'-').replace(/[×*]/g,'x').replace(/\s+/g,' ').replace(/[.!]$/,'')
  const mark=(correct:boolean, feedback:string, review=false, signErrorConfirmed=false)=>({correct,feedback,review,signErrorConfirmed})
  const pending=mark(false,'Needs teacher review. This response has not been scored.',true)
  if(stageId==='baseline'){
    const statement=text.replace(/\s*by\s*|\s*x\s*/g,'x')
    if(/^(?:yes[,.: ]*|ab is defined[,.: ]*)(?:(?:\(2x3\)\s*\(3x4\)|2x3 times 3x4) (?:gives|=) )?(?:(?:ab|the result|the size) (?:is |has size ))?2x4$/.test(statement))return mark(true,'Correct. The inner 3s match and the outer dimensions give 2 × 4.')
    if(/\b(no|not|cannot|undefined)\b|^yes[ ,]*\d+x\d+$/.test(statement))return mark(false,'Compare the inner dimensions. The outer dimensions give the size.')
    return pending
  }
  if(stageId==='check_rule'){
    if(/^no[,.: ]+(?:because )?(?:the )?(?:inner dimensions|4 and 2|columns of b and rows of a) (?:do not match|don't match|differ|are different)$|^no[,.: ]+4 *(?:!=|≠) *2$/.test(text))return mark(true,'Right. B has 4 columns, A has 2 rows.')
    if(/^yes\b|inner dimensions match$/.test(text))return mark(false,'Compare the columns of B with the rows of A again.')
    return pending
  }
  if(stageId!=='guided_practice'&&stageId!=='followup_48h')return pending
  const g=stageId==='guided_practice', a=g?12:10,b=g?-10:-18
  const match=text.replace(/\-\s+/g,'-').match(/^([+-]?\d+)\s*(?:\+\s*|,\s*|and\s+|(?=-))(\(?[+-]?\d+\)?)\s*(?:=|give|gives)\s*([+-]?\d+)$/)
  if(!match && (g || !/^-?\d+$/.test(text)))return pending
  const valid=match?Number(match[1])===a && evalSafeScalar(match[2])===b && Number(match[3])===a+b:Number(text)===a+b
  if(valid)return mark(true, match ? 'Verified. Both products and the sum agree.' : 'Verified. The result agrees.')
  const sign=!!match && Number(match[1])===a && evalSafeScalar(match[2])===-b
  return mark(false,sign?'Sign error detected. Recheck the second product.':'Recheck both products and the final sum.',false,sign)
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
