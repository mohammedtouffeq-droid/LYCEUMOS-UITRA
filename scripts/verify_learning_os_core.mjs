/**
 * Static Verification Script for Phase 1 / Task 1.6
 * Lyceum Learning OS Core: Curriculum + Learning Graph Foundation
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

console.log('Running Phase 1 / Task 1.6 Learning OS Core Static Verification...');
console.log(`Root: ${ROOT}\n`);

// 1. Backend Core Domain Files
console.log('--- 1. Checking Backend Learning Core Contracts ---');
assertFileExists('backend/domains/learning_os_core.py');
assertFileContains('backend/domains/learning_os_core.py', 'class RelationshipType');
assertFileContains('backend/domains/learning_os_core.py', 'class PrerequisiteSource');
assertFileContains('backend/domains/learning_os_core.py', 'class LearningGoal');
assertFileContains('backend/domains/learning_os_core.py', 'class LearningDomain');
assertFileContains('backend/domains/learning_os_core.py', 'class LearningNode');
assertFileContains('backend/domains/learning_os_core.py', 'class LearningEdge');
assertFileContains('backend/domains/learning_os_core.py', 'class Prerequisite');
assertFileContains('backend/domains/learning_os_core.py', 'class Curriculum');
assertFileContains('backend/domains/learning_os_core.py', 'class MasteryRecord');
assertFileContains('backend/domains/learning_os_core.py', 'class LearningPath');
assertFileContains('backend/domains/learning_os_core.py', 'class LearnerState');

// 2. Web Core Learning Files
console.log('\n--- 2. Checking Web Learning OS Architecture ---');
assertFileExists('apps/web/lib/learning/types.ts');
assertFileExists('apps/web/lib/learning/graph.ts');
assertFileExists('apps/web/lib/learning/mastery.ts');
assertFileExists('apps/web/lib/learning/SemanticLearningGraph.tsx');
assertFileExists('apps/web/lib/learning/PrerequisiteChainView.tsx');
assertFileExists('apps/web/lib/learning/LearningNodeCard.tsx');
assertFileExists('apps/web/lib/learning/index.ts');

// 3. Mobile Core Learning Files
console.log('\n--- 3. Checking Mobile Learning OS Architecture ---');
assertFileExists('apps/mobile/src/learning/types.ts');
assertFileExists('apps/mobile/src/learning/graph.ts');
assertFileExists('apps/mobile/src/learning/MobileSemanticLearningGraph.tsx');
assertFileExists('apps/mobile/src/learning/MobilePrerequisiteChain.tsx');
assertFileExists('apps/mobile/src/learning/MobileLearningNodeCard.tsx');
assertFileExists('apps/mobile/src/learning/index.ts');

// 4. Architectural Documentation
console.log('\n--- 4. Checking Architecture Documentation ---');
assertFileExists('docs/LYCEUM_LEARNING_OS_CORE.md');
assertFileContains('docs/LYCEUM_LEARNING_OS_CORE.md', 'PREREQUISITE_OF');
assertFileContains('docs/LYCEUM_LEARNING_OS_CORE.md', 'CURRICULUM_AUTHORED');
assertFileContains('docs/LYCEUM_LEARNING_OS_CORE.md', 'AI_SUGGESTED');
assertFileContains('docs/LYCEUM_LEARNING_OS_CORE.md', 'EXPLICITLY NOT EXECUTED');

// 5. Relationship Type Coverage (10 types)
console.log('\n--- 5. Checking 10 Typed Graph Relationships ---');
const relations = [
  'PREREQUISITE_OF', 'DEPENDS_ON', 'RELATED_TO', 'PART_OF',
  'TEACHES', 'PRACTICES', 'ASSESSES', 'BUILDS', 'REINFORCES', 'LEADS_TO'
];
for (const rel of relations) {
  assertFileContains('apps/web/lib/learning/types.ts', rel);
  assertFileContains('apps/mobile/src/learning/types.ts', rel);
  assertFileContains('backend/domains/learning_os_core.py', rel);
}

// 6. Prerequisite Source Provenance & AI Boundary (5 sources)
console.log('\n--- 6. Checking 5-Tier Prerequisite Provenance & AI Boundary ---');
const sources = [
  'CURRICULUM_AUTHORED', 'EXPERT_AUTHORED', 'SYSTEM_DERIVED', 'AI_SUGGESTED', 'USER_DISCOVERED'
];
for (const src of sources) {
  assertFileContains('apps/web/lib/learning/types.ts', src);
  assertFileContains('apps/mobile/src/learning/types.ts', src);
  assertFileContains('backend/domains/learning_os_core.py', src);
}

// 7. Accessibility & Semantic Tree Outline
console.log('\n--- 7. Checking Graph Accessibility Features ---');
assertFileContains('apps/web/lib/learning/SemanticLearningGraph.tsx', 'role="tree"');
assertFileContains('apps/web/lib/learning/SemanticLearningGraph.tsx', 'role="treeitem"');
assertFileContains('apps/web/lib/learning/SemanticLearningGraph.tsx', 'aria-expanded');
assertFileContains('apps/web/lib/learning/SemanticLearningGraph.tsx', 'aria-label');

assertFileContains('apps/mobile/src/learning/MobileSemanticLearningGraph.tsx', 'accessibilityRole="button"');
assertFileContains('apps/mobile/src/learning/MobileSemanticLearningGraph.tsx', 'allowFontScaling={true}');
assertFileContains('apps/mobile/src/learning/MobileSemanticLearningGraph.tsx', 'maxFontSizeMultiplier={1.8}');
assertFileContains('apps/mobile/src/learning/MobileSemanticLearningGraph.tsx', 'minWidth: 44');
assertFileContains('apps/mobile/src/learning/MobileSemanticLearningGraph.tsx', 'minHeight: 44');

// 8. Database Safety & Migration Invariance
console.log('\n--- 8. Checking Non-Destructive Database Invariants ---');
const alembicVersionsDir = path.join(ROOT, 'backend/alembic/versions');
const migrationFiles = fs.readdirSync(alembicVersionsDir).filter(f => f.endsWith('.py'));
if (migrationFiles.length === 33) {
  pass(`Exact V23 migration count verified: 33 files`);
} else {
  fail(`Unexpected migration file count: expected 33, found ${migrationFiles.length}`);
}
const latestMigration = migrationFiles.sort().pop();
if (latestMigration === '20260911_202_exam_sprint.py') {
  pass(`No new migrations created in Task 1.6 (latest remains canonical V23 ${latestMigration})`);
} else {
  fail(`Unexpected migration found in backend/alembic/versions: ${latestMigration}`);
}

console.log('\n==============================================');
if (errors === 0) {
  console.log('ALL LEARNING OS CORE VERIFICATION CHECKS PASSED (0 ERRORS)');
  console.log('==============================================\n');
  process.exit(0);
} else {
  console.error(`VERIFICATION FAILED WITH ${errors} ERROR(S)`);
  console.log('==============================================\n');
  process.exit(1);
}
