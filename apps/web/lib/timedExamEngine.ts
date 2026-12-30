/**
 * Lyceum Tier 2 — Timed Mock Exam & Negative-Marking Analytics Engine
 *
 * Supports authentic board & entrance scoring rules:
 * - NTA JEE Main (+4 correct, -1 wrong MCQ, 0 unattempted)
 * - NTA NEET UG (+4 correct, -1 wrong MCQ, 0 unattempted)
 * - TSBIE Intermediate MPC/BiPC, Telangana SSC Class 10, CBSE Board (0 negative marking)
 *
 * Computes accurate chapter-wise weak-area heatmaps and maps weak chapters directly
 * to Lyceum's interactive /learn/[chapterId] recovery journeys + FSRS scheduling.
 */

import type { StructuredExamPaper } from './globalExamPapers';

export interface ExamMarkingScheme {
  id: 'board' | 'jee_nta' | 'neet_nta';
  label: string;
  mcqCorrectMarks: number;
  mcqWrongPenalty: number; // positive number subtracted (e.g., 1 for -1 negative marking)
  unattemptedMarks: number;
  honestSourceNote: string;
}

export const EXAM_MARKING_SCHEMES: Record<ExamMarkingScheme['id'], ExamMarkingScheme> = {
  board: {
    id: 'board',
    label: 'Board Model Pattern (TSBIE / SSC / CBSE · No Negative Marking)',
    mcqCorrectMarks: 2,
    mcqWrongPenalty: 0,
    unattemptedMarks: 0,
    honestSourceNote: 'Reviewed practice model aligned to official board blueprint (not a leaked/copyrighted board scan).',
  },
  jee_nta: {
    id: 'jee_nta',
    label: 'JEE Main NTA Pattern (+4 Correct, −1 Wrong MCQ, 0 Unattempted)',
    mcqCorrectMarks: 4,
    mcqWrongPenalty: 1,
    unattemptedMarks: 0,
    honestSourceNote: 'Reviewed NTA-pattern timed mock with official +4/−1 negative marking rules.',
  },
  neet_nta: {
    id: 'neet_nta',
    label: 'NEET UG NTA Pattern (+4 Correct, −1 Wrong MCQ, 0 Unattempted)',
    mcqCorrectMarks: 4,
    mcqWrongPenalty: 1,
    unattemptedMarks: 0,
    honestSourceNote: 'Reviewed NEET UG-pattern timed mock with official +4/−1 negative marking rules.',
  },
};

export interface ChapterHeatmapEntry {
  chapter: string;
  earned: number;
  max: number;
  accuracyPct: number;
  band: 'STRONG' | 'MODERATE' | 'WEAK';
  recoveryHref: string | null;
}

export interface TimedExamEvaluation {
  scheme: ExamMarkingScheme;
  totalEarned: number;
  totalMax: number;
  percentage: number;
  mcqCorrect: number;
  mcqWrong: number;
  mcqUnattempted: number;
  negativeMarksDeducted: number;
  chapterHeatmap: ChapterHeatmapEntry[];
  items: Array<{
    qId: string;
    qNo: number;
    chapter: string;
    awarded: number;
    max: number;
    status: 'FULL MARKS' | 'PARTIAL CREDIT' | 'NEGATIVE PENALTY' | 'UNATTEMPTED' | 'NEEDS REVIEW';
    feedback: string;
  }>;
}

function mapChapterToJourneyHref(chapter: string): string | null {
  const c = chapter.toLowerCase();
  if (c.includes('matric')) return '/learn/matrices';
  if (c.includes('quadratic')) return '/learn/quadratics';
  if (c.includes('vector')) return '/learn/vectors';
  if (c.includes('calculus') || c.includes('diff')) return '/learn/differentiation';
  if (c.includes('kinematic') || c.includes('newton') || c.includes('motion')) return '/learn/kinematics';
  if (c.includes('mole') || c.includes('acid') || c.includes('stoich') || c.includes('equilib')) return '/learn/stoichiometry';
  if (c.includes('cell') || c.includes('mitosis') || c.includes('genetic')) return '/learn/cell-biology';
  return null;
}

export function evaluateTimedExam(
  paper: StructuredExamPaper,
  mcqAnswers: Record<string, number>,
  textAnswers: Record<string, string>,
  schemeId: ExamMarkingScheme['id'] = 'board'
): TimedExamEvaluation {
  const scheme = EXAM_MARKING_SCHEMES[schemeId];
  let totalEarned = 0;
  let totalMax = 0;
  let mcqCorrect = 0;
  let mcqWrong = 0;
  let mcqUnattempted = 0;
  let negativeMarksDeducted = 0;

  const chapterMap = new Map<string, { earned: number; max: number }>();
  const items: TimedExamEvaluation['items'] = [];

  for (const q of paper.questions) {
    const isMcq = Array.isArray(q.options) && q.correctOptionIndex !== undefined;
    const maxForQ = isMcq ? scheme.mcqCorrectMarks : q.marks;
    totalMax += maxForQ;

    const bucket = chapterMap.get(q.chapter) ?? { earned: 0, max: 0 };
    bucket.max += maxForQ;

    if (isMcq) {
      const picked = mcqAnswers[q.id];
      if (picked === undefined) {
        mcqUnattempted += 1;
        items.push({
          qId: q.id,
          qNo: q.qNo,
          chapter: q.chapter,
          awarded: scheme.unattemptedMarks,
          max: maxForQ,
          status: 'UNATTEMPTED',
          feedback: `Skipped (0 marks). Correct answer: ${q.options![q.correctOptionIndex!]}.`,
        });
      } else if (picked === q.correctOptionIndex) {
        mcqCorrect += 1;
        totalEarned += maxForQ;
        bucket.earned += maxForQ;
        items.push({
          qId: q.id,
          qNo: q.qNo,
          chapter: q.chapter,
          awarded: maxForQ,
          max: maxForQ,
          status: 'FULL MARKS',
          feedback: `Correct (+${maxForQ}). ${q.markingScheme}`,
        });
      } else {
        mcqWrong += 1;
        const penalty = scheme.mcqWrongPenalty;
        totalEarned -= penalty;
        bucket.earned -= penalty;
        negativeMarksDeducted += penalty;
        items.push({
          qId: q.id,
          qNo: q.qNo,
          chapter: q.chapter,
          awarded: -penalty,
          max: maxForQ,
          status: penalty > 0 ? 'NEGATIVE PENALTY' : 'NEEDS REVIEW',
          feedback: `${penalty > 0 ? `Incorrect (−${penalty} negative mark). ` : 'Incorrect (0). '}Expected: ${q.options![q.correctOptionIndex!]}. ${q.markingScheme}`,
        });
      }
    } else {
      const response = (textAnswers[q.id] || '').trim().toLowerCase();
      if (!response) {
        items.push({
          qId: q.id,
          qNo: q.qNo,
          chapter: q.chapter,
          awarded: 0,
          max: maxForQ,
          status: 'UNATTEMPTED',
          feedback: `No written response submitted. Rubric: ${q.markingScheme}`,
        });
      } else {
        const matched = q.keyRubricTerms.filter((term) => response.includes(term.toLowerCase()));
        const ratio = q.keyRubricTerms.length > 0 ? matched.length / q.keyRubricTerms.length : 0;
        const awarded = Math.round(ratio * maxForQ * 2) / 2;
        totalEarned += awarded;
        bucket.earned += awarded;
        items.push({
          qId: q.id,
          qNo: q.qNo,
          chapter: q.chapter,
          awarded,
          max: maxForQ,
          status: awarded >= maxForQ * 0.85 ? 'FULL MARKS' : awarded > 0 ? 'PARTIAL CREDIT' : 'NEEDS REVIEW',
          feedback: `Matched ${matched.length}/${q.keyRubricTerms.length} rubric concepts (${matched.join(', ') || 'none'}). Marking scheme: ${q.markingScheme}`,
        });
      }
    }

    chapterMap.set(q.chapter, bucket);
  }

  const chapterHeatmap: ChapterHeatmapEntry[] = Array.from(chapterMap.entries())
    .map(([chapter, stats]) => {
      const pct = stats.max > 0 ? Math.max(0, Math.round((stats.earned / stats.max) * 100)) : 0;
      const band: ChapterHeatmapEntry['band'] = pct >= 75 ? 'STRONG' : pct >= 45 ? 'MODERATE' : 'WEAK';
      return {
        chapter,
        earned: stats.earned,
        max: stats.max,
        accuracyPct: pct,
        band,
        recoveryHref: mapChapterToJourneyHref(chapter),
      };
    })
    .sort((a, b) => a.accuracyPct - b.accuracyPct);

  return {
    scheme,
    totalEarned,
    totalMax,
    percentage: totalMax > 0 ? Math.max(0, Math.round((totalEarned / totalMax) * 100)) : 0,
    mcqCorrect,
    mcqWrong,
    mcqUnattempted,
    negativeMarksDeducted,
    chapterHeatmap,
    items,
  };
}
