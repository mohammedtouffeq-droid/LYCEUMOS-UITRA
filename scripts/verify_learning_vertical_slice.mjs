/**
 * Static Verification Script for Phase 1 / Task 1.7
 * Lyceum First Real Learning OS Vertical Slice:
 * Goal -> Curriculum -> Learning Path -> Next Action -> Lesson -> Practice -> Assessment -> Mastery -> Progress
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
let errors = 0;

function pass(msg) {
  console.log(`[PASS] ${msg}`);
}

function fail(msg) {
  console.error(`[FAIL] ${msg}`);
  errors++;
}

function assertFileExists(relPath) {
  const fullPath = path.join(ROOT, relPath);
  if (fs.existsSync(fullPath)) {
    const stat = fs.statSync(fullPath);
    pass(`Exists (${stat.size} bytes): ${relPath}`);
    return true;
  }
  fail(`Missing file: ${relPath}`);
  return false;
}

function assertFileContains(relPath, pattern) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    fail(`Cannot check pattern, file missing: ${relPath}`);
    return;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (content.includes(pattern)) {
    pass(`Verified content in ${relPath}: "${pattern.slice(0, 45)}..."`);
  } else {
    fail(`Missing pattern in ${relPath}: "${pattern}"`);
  }
}

function assertFileNotContains(relPath, pattern) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) return;
  const content = fs.readFileSync(fullPath, 'utf8');
  if (content.includes(pattern)) {
    fail(`Forbidden content found in ${relPath}: "${pattern}"`);
  } else {
    pass(`Verified absent in ${relPath}: "${pattern}"`);
  }
}

console.log('================================================================');
console.log('Lyceum Phase 1 / Task 1.7 Learning OS Vertical Slice Verification');
console.log('================================================================\n');

// 1. Backend Vertical Slice Service & Routers
console.log('--- 1. Backend Domain & Router Endpoints ---');
assertFileExists('backend/domains/learning/vertical_slice.py');
assertFileContains('backend/domains/learning/vertical_slice.py', 'def get_learner_loop_state');
assertFileContains('backend/domains/learning/vertical_slice.py', 'def get_lesson_slice');
assertFileContains('backend/domains/learning/vertical_slice.py', 'def complete_lesson_step');
assertFileContains('backend/domains/learning/vertical_slice.py', 'why_this_action');
assertFileContains('backend/domains/learning/vertical_slice.py', 'blocking_gap');
assertFileContains('backend/domains/learning/vertical_slice.py', 'learning_events');

assertFileExists('backend/routers/global_learning_os.py');
assertFileContains('backend/routers/global_learning_os.py', '@router.get("/loop/state")');
assertFileContains('backend/routers/global_learning_os.py', '@router.get("/loop/lesson/{pack_id}/{topic_slug}")');
assertFileContains('backend/routers/global_learning_os.py', '@router.post("/loop/complete-lesson")');
assertFileContains('backend/routers/global_learning_os.py', '@router.post("/loop/select-pack")');

// 2. Web Vertical Slice Architecture
console.log('\n--- 2. Web Vertical Slice Architecture ---');
assertFileExists('apps/web/lib/learning/useLearningLoop.ts');
assertFileContains('apps/web/lib/learning/useLearningLoop.ts', 'export function useLearningLoop');
assertFileContains('apps/web/lib/learning/useLearningLoop.ts', 'selectCurriculumPack');
assertFileContains('apps/web/lib/learning/useLearningLoop.ts', 'openLesson');
assertFileContains('apps/web/lib/learning/useLearningLoop.ts', 'completeLesson');
assertFileContains('apps/web/lib/learning/useLearningLoop.ts', 'startPractice');
assertFileContains('apps/web/lib/learning/useLearningLoop.ts', 'submitPractice');

assertFileExists('apps/web/lib/learning/VerticalLearningSlice.tsx');
assertFileContains('apps/web/lib/learning/VerticalLearningSlice.tsx', 'export function VerticalLearningSlice');
assertFileContains('apps/web/lib/learning/VerticalLearningSlice.tsx', 'Next Best Learning Action');
assertFileContains('apps/web/lib/learning/VerticalLearningSlice.tsx', 'Curriculum Learning Path Sequence');

assertFileExists('apps/web/lib/learning/index.ts');
assertFileContains('apps/web/lib/learning/index.ts', "export * from './useLearningLoop'");
assertFileContains('apps/web/lib/learning/index.ts', "export * from './VerticalLearningSlice'");

assertFileExists('apps/web/app/learning-os/page.tsx');
assertFileContains('apps/web/app/learning-os/page.tsx', '<VerticalLearningSlice');

// 3. Mobile Vertical Slice Architecture
console.log('\n--- 3. Mobile Vertical Slice Architecture ---');
assertFileExists('apps/mobile/src/learning/useMobileLearningLoop.ts');
assertFileContains('apps/mobile/src/learning/useMobileLearningLoop.ts', 'export function useMobileLearningLoop');
assertFileContains('apps/mobile/src/learning/useMobileLearningLoop.ts', 'fetchLoopState');

assertFileExists('apps/mobile/src/learning/index.ts');
assertFileContains('apps/mobile/src/learning/index.ts', "export * from './useMobileLearningLoop'");

assertFileExists('apps/mobile/src/screens/ProgressScreen.tsx');
// Check elimination of fake statistics
assertFileNotContains('apps/mobile/src/screens/ProgressScreen.tsx', '7 days 🔥');
assertFileNotContains('apps/mobile/src/screens/ProgressScreen.tsx', '1,240');
assertFileNotContains('apps/mobile/src/screens/ProgressScreen.tsx', '68%');
assertFileNotContains('apps/mobile/src/screens/ProgressScreen.tsx', '4 due');
assertFileContains('apps/mobile/src/screens/ProgressScreen.tsx', '/api/os/loop/state');
assertFileContains('apps/mobile/src/screens/ProgressScreen.tsx', 'Zero-Fake Statistics Guarantee');

assertFileExists('apps/mobile/src/screens/LearningOSScreen.tsx');
assertFileContains('apps/mobile/src/screens/LearningOSScreen.tsx', 'useMobileLearningLoop');
assertFileContains('apps/mobile/src/screens/LearningOSScreen.tsx', 'Autonomous Learner Loop');
assertFileContains('apps/mobile/src/screens/LearningOSScreen.tsx', 'WHY THIS ACTION?');
assertFileContains('apps/mobile/src/screens/LearningOSScreen.tsx', 'minHeight: 44');

// 4. Database Schema & Alembic Migration Invariant
console.log('\n--- 4. Database Schema & Alembic Invariant ---');
const migrationsDir = path.join(ROOT, 'backend/alembic/versions');
if (fs.existsSync(migrationsDir)) {
  const migrations = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.py')).sort();
  if (migrations.length === 33) {
    pass(`Alembic migrations count is exactly 33.`);
  } else {
    fail(`Expected exactly 33 Alembic migrations, found ${migrations.length}.`);
  }
  const lastMigration = migrations[migrations.length - 1];
  if (lastMigration === '20260911_202_exam_sprint.py') {
    pass(`Latest migration is canonical: ${lastMigration}`);
  } else {
    fail(`Latest migration altered: expected 20260911_202_exam_sprint.py, found ${lastMigration}`);
  }
} else {
  fail(`Missing migrations directory: backend/alembic/versions`);
}

// 5. Documentation Architecture
console.log('\n--- 5. Documentation ---');
assertFileExists('docs/LYCEUM_LEARNING_VERTICAL_SLICE.md');
assertFileContains('docs/LYCEUM_LEARNING_VERTICAL_SLICE.md', 'Zero-Fake Statistics & Evidence-Based Guarantee');
assertFileContains('docs/LYCEUM_LEARNING_VERTICAL_SLICE.md', 'Deterministic Next Best Action Algorithm');
assertFileContains('docs/LYCEUM_LEARNING_VERTICAL_SLICE.md', 'Zero Migrations Invariant');
assertFileContains('docs/LYCEUM_LEARNING_VERTICAL_SLICE.md', 'EXPLICITLY NOT EXECUTED');

console.log('\n================================================================');
if (errors === 0) {
  console.log('RESULT: ALL TASK 1.7 STATIC VERIFICATIONS PASSED (0 ERRORS)');
  console.log('================================================================');
  process.exit(0);
} else {
  console.error(`RESULT: FAILED WITH ${errors} ERRORS`);
  console.log('================================================================');
  process.exit(1);
}
