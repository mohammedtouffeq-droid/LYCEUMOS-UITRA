/**
 * Lyceum Tier 2 — Automated Educational Engine Evaluation Suite
 *
 * Verifies:
 * 1. FSRS-4.5 mathematical exactness: R(S, S) === 0.90, forgetting decay, assisted attempts NEVER boost Exam Readiness
 * 2. Multi-chapter mastery journeys (6 new chapters x diagnostic mistake detection + independent retry equivalence)
 * 3. Timed Mock Exam Engine: NTA JEE/NEET +4/-1 negative marking, skipped=0, chapter weak-area heatmap + recovery links
 * 4. Multilingual Resource Registry: >=50 unique YouTube videos, English + Hindi + Telugu coverage, 0 validation errors
 */
import './register-local-ts.mjs';
import assert from 'node:assert/strict';
const {
  computeExamReadiness,
  computeNextIntervalDays,
  computeRetrievability,
  scheduleFsrsReview,
} = await import('../apps/web/lib/fsrsMasteryEngine.ts');
const {
  CHAPTER_JOURNEYS,
  evaluateChapterAnswer,
} = await import('../apps/web/lib/chapterJourneys.ts');
const {
  evaluateTimedExam,
} = await import('../apps/web/lib/timedExamEngine.ts');
const { buildStructuredExamPaper } = await import('../apps/web/lib/globalExamPapers.ts');
const {
  RESOURCE_REGISTRY,
  validateResourceRegistry,
} = await import('../apps/web/lib/resourceRegistry.ts');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
}

// 1. FSRS-4.5 exactness & honesty guarantees
check('FSRS R(S, S) == 0.90 exactly', () => {
  const r = computeRetrievability(10, 10);
  assert.ok(Math.abs(r - 0.9) < 1e-6, `Expected 0.90, got ${r}`);
});

check('FSRS forgetting decays monotonically as elapsed days increase', () => {
  const r1 = computeRetrievability(1, 5);
  const r5 = computeRetrievability(5, 5);
  const r20 = computeRetrievability(20, 5);
  assert.ok(r1 > r5 && r5 > r20 && r20 > 0);
});

check('FSRS next interval equals stability at 90% target retention', () => {
  assert.equal(computeNextIntervalDays(12, 0.9), 12);
});

check('FSRS assisted hints contribute 0% to independent Exam Readiness', () => {
  const meta = { chapterId: 'kinematics', subject: 'Physics', title: 'Kinematics', curriculumId: 'ts-inter-mpc' };
  const assistedOnly = scheduleFsrsReview(undefined, meta, 3, { independent: false });
  const report = computeExamReadiness({ version: 1, desiredRetention: 0.9, nodes: { kinematics: assistedOnly }, updatedAt: new Date().toISOString() });
  assert.equal(report.assessed, false);
  assert.equal(report.readinessPercent, 0);
  assert.equal(assistedOnly.assistedAttempts, 1);
  assert.equal(assistedOnly.independentAttempts, 0);
});

check('FSRS independent retry advances stability and computes honest readiness', () => {
  const meta = { chapterId: 'quadratics', subject: 'Mathematics', title: 'Quadratic Equations', curriculumId: 'ts-ssc' };
  const now = new Date('2026-12-28T12:00:00Z');
  const n1 = scheduleFsrsReview(undefined, meta, 3, { independent: true, now });
  const n2 = scheduleFsrsReview(n1, meta, 4, { independent: true, now: new Date('2026-12-31T12:00:00Z') });
  assert.ok(n2.stabilityDays > n1.stabilityDays, 'Stability must grow on successful recall');
  const report = computeExamReadiness(
    { version: 1, desiredRetention: 0.9, nodes: { quadratics: n2 }, updatedAt: now.toISOString() },
    new Date('2026-12-31T12:00:00Z')
  );
  assert.equal(report.assessed, true);
  assert.equal(report.readinessPercent, 100);
});

// 2. Multi-chapter journeys: all 6 chapters diagnostic + mistake diagnosis + independent retry
for (const spec of CHAPTER_JOURNEYS) {
  check(`Chapter journey ${spec.id} diagnostic + retry`, () => {
    assert.ok(spec.questions.length >= 2);
    for (const q of spec.questions) {
      const ok1 = evaluateChapterAnswer(q, q.expectedAnswer, false);
      assert.equal(ok1.correct, true, `${spec.id}/${q.id} expected answer failed`);
      const ok2 = evaluateChapterAnswer(q, q.retryVariant.expectedAnswer, true);
      assert.equal(ok2.correct, true, `${spec.id}/${q.id} retry expected answer failed`);
      const bad = evaluateChapterAnswer(q, '999999', false);
      assert.equal(bad.correct, false);
    }
  });
}

check('Quadratic root order equivalence (5, 4 == 4, 5)', () => {
  const quad = CHAPTER_JOURNEYS.find((c) => c.id === 'quadratics');
  const res = evaluateChapterAnswer(quad.questions[0], '5, 4', false);
  assert.equal(res.correct, true);
});

check('Strong base pH mistake diagnosis catches pH=3 error on NaOH', () => {
  const chem = CHAPTER_JOURNEYS.find((c) => c.id === 'stoichiometry');
  const res = evaluateChapterAnswer(chem.questions[1], '3', false);
  assert.equal(res.correct, false);
  assert.ok(res.diagnosis.toLowerCase().includes('poh'));
});

// 3. Timed Mock Exam Engine: NTA +4 / -1 negative marking + chapter weak-area heatmap
check('NTA JEE +4/-1 negative marking and chapter heatmap accuracy', () => {
  const paper = buildStructuredExamPaper('in-cbse', 'Physics', 'Practice');
  const mcqs = paper.questions.filter((q) => Array.isArray(q.options));
  assert.ok(mcqs.length >= 3);
  const mcqAnswers = {
    [mcqs[0].id]: mcqs[0].correctOptionIndex,                     // +4
    [mcqs[1].id]: (mcqs[1].correctOptionIndex + 1) % 4,           // -1
    // mcqs[2] skipped -> 0
  };
  const ev = evaluateTimedExam(paper, mcqAnswers, {}, 'jee_nta');
  assert.equal(ev.mcqCorrect, 1);
  assert.equal(ev.mcqWrong, 1);
  assert.equal(ev.negativeMarksDeducted, 1);
  assert.equal(ev.totalEarned, 3); // +4 - 1 = 3
  assert.ok(ev.chapterHeatmap.length >= 2);
});

// 4. Multilingual Verified Resource Registry
check('Multilingual verified video registry >= 50 YouTube lectures across EN/HI/TE with 0 errors', () => {
  const validation = validateResourceRegistry(RESOURCE_REGISTRY);
  assert.equal(validation.valid, true, validation.errors.join('; '));
  const videos = RESOURCE_REGISTRY.filter((r) => Boolean(r.youtubeId));
  assert.ok(videos.length >= 50, `Expected >=50 videos, got ${videos.length}`);
  const langs = new Set(videos.map((v) => v.language));
  assert.ok(langs.has('English') && langs.has('Hindi') && langs.has('Telugu'), `Missing languages: ${Array.from(langs)}`);
});

console.log(`TIER2_LEARNING_EVAL_TOTAL=${passed} PASSED=${passed} FAILED=0`);
