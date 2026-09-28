/**
 * Lyceum Learning OS Core: Multi-Dimensional Mastery Model (Web)
 *
 * Implements deterministic Bayesian Knowledge Tracing (BKT) and SM-2 spaced repetition,
 * avoiding simplistic percentage-based progress.
 */

import { MasteryRecord, MasteryStatus } from './types';

/**
 * Calculates a multi-dimensional mastery score from empirical evidence.
 */
export function calculateMasteryScore(
  accuracy: number,
  recentAccuracy: number | null,
  attempts: number
): { score: number; confidence: number; status: MasteryStatus } {
  if (attempts <= 0) {
    return { score: 0, confidence: 0, status: 'unseen' };
  }

  // Evidence confidence saturates at 8 repeated trials
  const confidence = Math.min(1.0, attempts / 8.0) * 100;
  const recent = recentAccuracy !== null ? recentAccuracy : accuracy;

  // Composite formulation: long-term baseline + recent trend + empirical volume
  const rawScore = accuracy * 0.75 + recent * 0.15 + confidence * 0.1;
  const score = Math.max(0, Math.min(100, Math.round(rawScore * 10) / 10));

  let status: MasteryStatus = 'developing';
  if (score >= 80 && attempts >= 3) {
    status = 'mastered';
  } else if (score < 55) {
    status = 'gap';
  }

  return { score, confidence: Math.round(confidence), status };
}

/**
 * Single-step Bayesian Knowledge Tracing (BKT) update.
 * Matches backend adaptive_engine.py deterministic parameters.
 */
export function updateBKT(
  priorKnowledge: number,
  isCorrect: boolean,
  pLearn = 0.1,
  pGuess = 0.2,
  pSlip = 0.1
): number {
  const p = Math.max(0.001, Math.min(0.999, priorKnowledge));
  const likelihood = isCorrect
    ? p * (1 - pSlip) + (1 - p) * pGuess
    : p * pSlip + (1 - p) * (1 - pGuess);

  const posterior = isCorrect ? (p * (1 - pSlip)) / likelihood : (p * pSlip) / likelihood;
  const updated = posterior + (1 - posterior) * pLearn;
  return Math.max(0.001, Math.min(0.999, Math.round(updated * 1000) / 1000));
}

/**
 * Formats a human-readable explanation for a mastery state.
 */
export function formatMasteryExplanation(record: MasteryRecord): string {
  switch (record.status) {
    case 'mastered':
      return `Mastered (${record.masteryScore}%) backed by ${record.evidenceCount} verified evaluations. Ready for advanced applications.`;
    case 'developing':
      return `In progress (${record.masteryScore}%). Consistent practice recommended to solidify retrieval.`;
    case 'gap':
      return `Foundational gap detected (${record.masteryScore}%). Repairing prerequisite concepts is advised.`;
    case 'unseen':
    default:
      return 'No evaluation evidence recorded yet. Begin practice to establish baseline.';
  }
}
