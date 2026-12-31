/**
 * Lyceum Tier 2 — True FSRS-4.5 Spaced-Repetition & Adaptive Mastery Graph
 *
 * Implements the FSRS power-law forgetting curve:
 *   R(t, S) = (1 + (19/81) * (t / S)) ^ (-0.5)
 *
 * HONESTY GUARANTEE:
 * - Exam Readiness % is computed ONLY from genuine independent (unassisted) attempts
 *   weighted by current FSRS memory retrievability R(t, S).
 * - Watching videos or viewing assisted hints contributes 0% to independent Exam Readiness.
 * - For a new student with 0 independent attempts, Exam Readiness is honestly 0% (Not yet assessed).
 */

export type FsrsGrade = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface FsrsChapterNode {
  chapterId: string;
  subject: string;
  title: string;
  curriculumId: string;
  // FSRS memory state
  stabilityDays: number;     // S: expected days until retrievability drops to 90%
  difficulty: number;        // D: [1.0 .. 10.0]
  reps: number;              // independent review count
  lapses: number;            // failures after learning
  lastReviewIso: string | null;
  nextReviewIso: string | null;
  // Independent vs assisted separation
  independentAttempts: number;
  independentCorrect: number;
  assistedAttempts: number;
  lastErrorTag?: string;
}

export interface AdaptiveMasteryGraphState {
  version: 1;
  desiredRetention: number; // default 0.90
  nodes: Record<string, FsrsChapterNode>;
  updatedAt: string;
}

export const FSRS_STORAGE_KEY = 'lyceum_fsrs_mastery_graph_v1';

// Core FSRS-4.5 calibrated initial stability (days) for grades 1..4
const INIT_STABILITY: Record<FsrsGrade, number> = {
  1: 0.4,
  2: 1.2,
  3: 3.1,
  4: 7.4,
};

const INIT_DIFFICULTY: Record<FsrsGrade, number> = {
  1: 7.2,
  2: 6.1,
  3: 4.9,
  4: 3.3,
};

const FSRS_FACTOR = 19 / 81;
const FSRS_DECAY = -0.5;

/**
 * Exact FSRS power-law retrievability R(t, S) in [0, 1].
 * At elapsedDays == stabilityDays, R == 0.90 exactly.
 */
export function computeRetrievability(elapsedDays: number, stabilityDays: number): number {
  if (stabilityDays <= 0) return 0;
  if (elapsedDays <= 0) return 1;
  return Math.max(0, Math.min(1, Math.pow(1 + FSRS_FACTOR * (elapsedDays / stabilityDays), FSRS_DECAY)));
}

/**
 * Computes optimal next interval in days for target retention (default 0.90).
 */
export function computeNextIntervalDays(stabilityDays: number, desiredRetention = 0.9): number {
  const r = Math.max(0.7, Math.min(0.98, desiredRetention));
  const raw = (stabilityDays / FSRS_FACTOR) * (Math.pow(r, 1 / FSRS_DECAY) - 1);
  return Math.max(1, Math.min(365, Math.round(raw)));
}

/**
 * Updates a chapter node using FSRS-4.5 scheduling rules.
 * IMPORTANT: Only independent attempts advance stability and mastery.
 */
export function scheduleFsrsReview(
  existing: FsrsChapterNode | undefined,
  meta: { chapterId: string; subject: string; title: string; curriculumId: string },
  grade: FsrsGrade,
  options: { independent: boolean; errorTag?: string; now?: Date; desiredRetention?: number }
): FsrsChapterNode {
  const now = options.now ?? new Date();
  const desiredRetention = options.desiredRetention ?? 0.9;

  const base: FsrsChapterNode = existing ?? {
    chapterId: meta.chapterId,
    subject: meta.subject,
    title: meta.title,
    curriculumId: meta.curriculumId,
    stabilityDays: 0,
    difficulty: 5.0,
    reps: 0,
    lapses: 0,
    lastReviewIso: null,
    nextReviewIso: null,
    independentAttempts: 0,
    independentCorrect: 0,
    assistedAttempts: 0,
  };

  // Assisted attempts are tracked honestly but NEVER boost independent stability or exam readiness!
  if (!options.independent) {
    return {
      ...base,
      assistedAttempts: base.assistedAttempts + 1,
      lastErrorTag: options.errorTag ?? base.lastErrorTag,
    };
  }

  const elapsedDays = base.lastReviewIso
    ? Math.max(0, (now.getTime() - new Date(base.lastReviewIso).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  let nextS: number;
  let nextD: number;
  let nextLapses = base.lapses;

  if (base.reps === 0 || base.stabilityDays <= 0) {
    nextS = INIT_STABILITY[grade];
    nextD = INIT_DIFFICULTY[grade];
    if (grade === 1) nextLapses += 1;
  } else {
    const r = computeRetrievability(elapsedDays, base.stabilityDays);
    // Mean-reverting difficulty update
    const deltaD = -(grade - 3) * 0.65;
    nextD = Math.max(1.0, Math.min(10.0, 0.9 * (base.difficulty + deltaD) + 0.1 * 5.0));

    if (grade === 1) {
      // Lapse: stability shrinks sharply so forgetting is corrected quickly
      nextLapses += 1;
      nextS = Math.max(0.4, Number((base.stabilityDays * 0.32).toFixed(2)));
    } else {
      const hardPenalty = grade === 2 ? 0.72 : 1.0;
      const easyBonus = grade === 4 ? 1.32 : 1.0;
      const growth =
        1 +
        Math.exp(1.1) *
          (11 - nextD) *
          Math.pow(base.stabilityDays, -0.18) *
          (Math.exp(0.85 * (1 - r)) - 1) *
          hardPenalty *
          easyBonus;
      nextS = Math.max(base.stabilityDays + 0.5, Number((base.stabilityDays * Math.max(1.15, growth)).toFixed(2)));
    }
  }

  const intervalDays = grade === 1 ? 1 : computeNextIntervalDays(nextS, desiredRetention);
  const nextDue = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000).toISOString();

  return {
    ...base,
    stabilityDays: Number(nextS.toFixed(2)),
    difficulty: Number(nextD.toFixed(2)),
    reps: base.reps + 1,
    lapses: nextLapses,
    lastReviewIso: now.toISOString(),
    nextReviewIso: nextDue,
    independentAttempts: base.independentAttempts + 1,
    independentCorrect: base.independentCorrect + (grade >= 3 ? 1 : 0),
    lastErrorTag: grade <= 2 ? options.errorTag ?? base.lastErrorTag : undefined,
  };
}

export interface ExamReadinessReport {
  assessed: boolean;
  readinessPercent: number;
  totalChaptersTracked: number;
  dueNowCount: number;
  strongChapters: string[];
  weakChapters: string[];
  chapterMetrics: Array<{
    chapterId: string;
    subject: string;
    title: string;
    independentAccuracyPct: number;
    retrievabilityPct: number;
    effectiveMasteryPct: number;
    stabilityDays: number;
    dueNow: boolean;
    nextReviewIso: string | null;
    independentAttempts: number;
    assistedAttempts: number;
  }>;
}

/**
 * Honest Exam Readiness %:
 * - Zero independent attempts => assessed=false, readinessPercent=0.
 * - For each assessed chapter: effectiveMastery = independentAccuracy * currentRetrievability.
 */
export function computeExamReadiness(
  state: AdaptiveMasteryGraphState,
  now: Date = new Date()
): ExamReadinessReport {
  const nodes = Object.values(state.nodes);
  const assessedNodes = nodes.filter((n) => n.independentAttempts > 0);
  if (assessedNodes.length === 0) {
    return {
      assessed: false,
      readinessPercent: 0,
      totalChaptersTracked: nodes.length,
      dueNowCount: 0,
      strongChapters: [],
      weakChapters: [],
      chapterMetrics: [],
    };
  }

  const chapterMetrics = assessedNodes.map((n) => {
    const elapsedDays = n.lastReviewIso
      ? Math.max(0, (now.getTime() - new Date(n.lastReviewIso).getTime()) / (1000 * 60 * 60 * 24))
      : 0;
    const acc = n.independentCorrect / n.independentAttempts;
    const retr = computeRetrievability(elapsedDays, n.stabilityDays);
    const effective = Math.round(acc * retr * 100);
    const dueNow = !n.nextReviewIso || new Date(n.nextReviewIso).getTime() <= now.getTime();
    return {
      chapterId: n.chapterId,
      subject: n.subject,
      title: n.title,
      independentAccuracyPct: Math.round(acc * 100),
      retrievabilityPct: Math.round(retr * 100),
      effectiveMasteryPct: effective,
      stabilityDays: n.stabilityDays,
      dueNow,
      nextReviewIso: n.nextReviewIso,
      independentAttempts: n.independentAttempts,
      assistedAttempts: n.assistedAttempts,
    };
  });

  const avg = Math.round(
    chapterMetrics.reduce((sum, item) => sum + item.effectiveMasteryPct, 0) / chapterMetrics.length
  );

  return {
    assessed: true,
    readinessPercent: avg,
    totalChaptersTracked: assessedNodes.length,
    dueNowCount: chapterMetrics.filter((m) => m.dueNow).length,
    strongChapters: chapterMetrics.filter((m) => m.effectiveMasteryPct >= 75).map((m) => m.title),
    weakChapters: chapterMetrics.filter((m) => m.effectiveMasteryPct < 60).map((m) => m.title),
    chapterMetrics: chapterMetrics.sort((a, b) => a.effectiveMasteryPct - b.effectiveMasteryPct),
  };
}

export function loadFsrsMasteryGraph(): AdaptiveMasteryGraphState {
  if (typeof window === 'undefined') {
    return { version: 1, desiredRetention: 0.9, nodes: {}, updatedAt: new Date(0).toISOString() };
  }
  try {
    const raw = localStorage.getItem(FSRS_STORAGE_KEY);
    if (!raw) return { version: 1, desiredRetention: 0.9, nodes: {}, updatedAt: new Date().toISOString() };
    const parsed = JSON.parse(raw);
    if (parsed?.version === 1 && parsed.nodes && typeof parsed.nodes === 'object' && !Array.isArray(parsed.nodes)) {
      const nodes: Record<string, FsrsChapterNode> = {};
      for (const [id, node] of Object.entries(parsed.nodes as Record<string, FsrsChapterNode>)) {
        if (!node || node.chapterId !== id || Object.prototype.hasOwnProperty.call(Object.prototype, id) ||
            typeof node.title !== 'string' || typeof node.subject !== 'string' ||
            ![node.reps, node.lapses, node.independentAttempts, node.independentCorrect, node.assistedAttempts]
              .every(n => Number.isSafeInteger(n) && n >= 0) ||
            node.independentCorrect > node.independentAttempts ||
            !Number.isFinite(node.stabilityDays) || node.stabilityDays < 0 ||
            !Number.isFinite(node.difficulty) ||
            [node.lastReviewIso, node.nextReviewIso].some(d => d !== null && !Number.isFinite(Date.parse(d)))) continue;
        nodes[id] = node;
      }
      return { ...parsed, nodes, desiredRetention: Number.isFinite(parsed.desiredRetention) ? parsed.desiredRetention : 0.9 };
    }
  } catch {}
  return { version: 1, desiredRetention: 0.9, nodes: {}, updatedAt: new Date().toISOString() };
}

export function recordFsrsChapterAttempt(
  meta: { chapterId: string; subject: string; title: string; curriculumId: string },
  grade: FsrsGrade,
  options: { independent: boolean; errorTag?: string }
): AdaptiveMasteryGraphState {
  const current = loadFsrsMasteryGraph();
  const updatedNode = scheduleFsrsReview(current.nodes[meta.chapterId], meta, grade, options);
  const next: AdaptiveMasteryGraphState = {
    ...current,
    nodes: { ...current.nodes, [meta.chapterId]: updatedNode },
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(FSRS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}
