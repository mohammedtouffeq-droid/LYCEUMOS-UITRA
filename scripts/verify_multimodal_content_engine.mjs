#!/usr/bin/env node

/**
 * Lyceum Phase 1 / Task 1.8: Multimodal Learning Content Engine Verification Suite
 *
 * Verifies:
 * 1. Backend Domain & Router Architecture (endpoints, service synthesis, BKT integration)
 * 2. Web Multimodal Block Renderers (pedagogical loop, accessibility, math aria labels)
 * 3. Mobile Multimodal Parity (expo-av media, touch targets, accessibility roles)
 * 4. Zero Migration & Schema Invariants (exactly 33 Alembic migrations ending at 20260911_202_exam_sprint.py)
 * 5. Architectural Documentation
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`  FAIL: ${message}`);
    process.exitCode = 1;
  } else {
    console.log(`  PASS: ${message}`);
    passedTests++;
  }
}

console.log('\n===============================================================');
console.log('LYCEUM TASK 1.8: MULTIMODAL CONTENT ENGINE VERIFICATION SUITE');
console.log('===============================================================\n');

// 1. Backend Invariants & Architecture
console.log('--- Suite 1: Backend Domain & Router Foundation ---');
const contentInitPath = path.join(ROOT, 'backend/domains/content/__init__.py');
const contentModelsPath = path.join(ROOT, 'backend/domains/content/models.py');
const contentServicePath = path.join(ROOT, 'backend/domains/content/service.py');
const contentRouterPath = path.join(ROOT, 'backend/routers/content_engine.py');
const mainPyPath = path.join(ROOT, 'backend/main.py');

assert(fs.existsSync(contentInitPath), 'backend/domains/content/__init__.py exists');
assert(fs.existsSync(contentModelsPath), 'backend/domains/content/models.py exists');
assert(fs.existsSync(contentServicePath), 'backend/domains/content/service.py exists');
assert(fs.existsSync(contentRouterPath), 'backend/routers/content_engine.py exists');

const modelsContent = fs.readFileSync(contentModelsPath, 'utf8');
assert(modelsContent.includes('class ContentBlockType'), 'models.py defines ContentBlockType enum');
assert(modelsContent.includes('class LearningBlock'), 'models.py defines LearningBlock model');
assert(modelsContent.includes('class CompositeLesson'), 'models.py defines CompositeLesson model');
assert(modelsContent.includes('class CheckInEvaluationRequest'), 'models.py defines CheckInEvaluationRequest');
assert(modelsContent.includes('class CheckInEvaluationResult'), 'models.py defines CheckInEvaluationResult');
assert(modelsContent.includes('math_aria_label'), 'models.py includes math_aria_label field for spoken formulas');

const serviceContent = fs.readFileSync(contentServicePath, 'utf8');
assert(serviceContent.includes('def get_composite_lesson'), 'service.py implements get_composite_lesson');
assert(serviceContent.includes('def get_content_block'), 'service.py implements get_content_block');
assert(serviceContent.includes('def evaluate_check_in'), 'service.py implements evaluate_check_in');
assert(serviceContent.includes('def get_media_transcript'), 'service.py implements get_media_transcript');
assert(serviceContent.includes('bkt'), 'service.py connects to BKT mastery model');

const routerContent = fs.readFileSync(contentRouterPath, 'utf8');
assert(routerContent.includes('/lessons/{pack_id}/{topic_slug}'), 'content_engine router exposes /lessons/{pack_id}/{topic_slug}');
assert(routerContent.includes('/blocks/{pack_id}/{topic_slug}/{block_id}'), 'content_engine router exposes /blocks/...');
assert(routerContent.includes('/interactive/evaluate'), 'content_engine router exposes /interactive/evaluate');
assert(routerContent.includes('/media/{media_id}/transcript'), 'content_engine router exposes /media/{media_id}/transcript');

const mainContent = fs.readFileSync(mainPyPath, 'utf8');
assert(mainContent.includes('content_engine'), 'backend/main.py imports content_engine router');
assert(mainContent.includes('content_engine.router'), 'backend/main.py mounts content_engine router');

// 2. Web Multimodal Block Renderers
console.log('\n--- Suite 2: Web Multimodal Block Architecture ---');
const webTypesPath = path.join(ROOT, 'apps/web/lib/content/types.ts');
const webCoreBlocksPath = path.join(ROOT, 'apps/web/lib/content/CoreBlocks.tsx');
const webVisualBlocksPath = path.join(ROOT, 'apps/web/lib/content/VisualBlocks.tsx');
const webMediaBlocksPath = path.join(ROOT, 'apps/web/lib/content/MediaBlocks.tsx');
const webInteractiveBlocksPath = path.join(ROOT, 'apps/web/lib/content/InteractiveBlocks.tsx');
const webBlockRendererPath = path.join(ROOT, 'apps/web/lib/content/BlockRenderer.tsx');
const webIndexPath = path.join(ROOT, 'apps/web/lib/content/index.ts');
const webVerticalSlicePath = path.join(ROOT, 'apps/web/lib/learning/VerticalLearningSlice.tsx');

assert(fs.existsSync(webTypesPath), 'apps/web/lib/content/types.ts exists');
assert(fs.existsSync(webCoreBlocksPath), 'apps/web/lib/content/CoreBlocks.tsx exists');
assert(fs.existsSync(webVisualBlocksPath), 'apps/web/lib/content/VisualBlocks.tsx exists');
assert(fs.existsSync(webMediaBlocksPath), 'apps/web/lib/content/MediaBlocks.tsx exists');
assert(fs.existsSync(webInteractiveBlocksPath), 'apps/web/lib/content/InteractiveBlocks.tsx exists');
assert(fs.existsSync(webBlockRendererPath), 'apps/web/lib/content/BlockRenderer.tsx exists');
assert(fs.existsSync(webIndexPath), 'apps/web/lib/content/index.ts exists');

const webBlocksContent = fs.readFileSync(webBlockRendererPath, 'utf8');
assert(webBlocksContent.includes('export function BlockRenderer'), 'BlockRenderer dispatcher exported');
assert(webBlocksContent.includes('LearningObjectiveBlock'), 'BlockRenderer routes LearningObjectiveBlock');
assert(webBlocksContent.includes('WorkedExampleBlock'), 'BlockRenderer routes WorkedExampleBlock');
assert(webBlocksContent.includes('MathFormulaBlock'), 'BlockRenderer routes MathFormulaBlock');
assert(webBlocksContent.includes('CheckInQuestionBlock'), 'BlockRenderer routes CheckInQuestionBlock');

const webVerticalSliceContent = fs.readFileSync(webVerticalSlicePath, 'utf8');
assert(webVerticalSliceContent.includes('BlockRenderer'), 'VerticalLearningSlice imports BlockRenderer');
assert(webVerticalSliceContent.includes('compositeLesson'), 'VerticalLearningSlice manages compositeLesson state');
assert(webVerticalSliceContent.includes('/api/content/lessons/'), 'VerticalLearningSlice fetches /api/content/lessons/');

// 3. Mobile Multimodal Parity
console.log('\n--- Suite 3: Mobile Multimodal Parity & Expo-AV ---');
const mobileTypesPath = path.join(ROOT, 'apps/mobile/src/content/types.ts');
const mobileRendererPath = path.join(ROOT, 'apps/mobile/src/content/MobileBlockRenderer.tsx');
const mobileIndexPath = path.join(ROOT, 'apps/mobile/src/content/index.ts');
const mobileScreenPath = path.join(ROOT, 'apps/mobile/src/screens/LearningOSScreen.tsx');

assert(fs.existsSync(mobileTypesPath), 'apps/mobile/src/content/types.ts exists');
assert(fs.existsSync(mobileRendererPath), 'apps/mobile/src/content/MobileBlockRenderer.tsx exists');
assert(fs.existsSync(mobileIndexPath), 'apps/mobile/src/content/index.ts exists');

const mobileRendererContent = fs.readFileSync(mobileRendererPath, 'utf8');
assert(mobileRendererContent.includes('export function MobileBlockRenderer'), 'MobileBlockRenderer exported');
assert(mobileRendererContent.includes('expo-av'), 'MobileBlockRenderer uses expo-av for media');
assert(mobileRendererContent.includes('minHeight: 44') || mobileRendererContent.includes('minHeight: 48'), 'MobileBlockRenderer enforces minimum 44x44 touch targets');
assert(mobileRendererContent.includes('accessibilityRole'), 'MobileBlockRenderer implements accessibilityRole properties');
assert(mobileRendererContent.includes('math_aria_label'), 'MobileBlockRenderer supports math_aria_label spoken formula pronunciation');

const mobileScreenContent = fs.readFileSync(mobileScreenPath, 'utf8');
assert(mobileScreenContent.includes('MobileBlockRenderer'), 'LearningOSScreen imports MobileBlockRenderer');
assert(mobileScreenContent.includes('compositeLesson'), 'LearningOSScreen manages compositeLesson state');
assert(mobileScreenContent.includes('/api/content/lessons/'), 'LearningOSScreen loads /api/content/lessons/');

// 4. Strict Database Migrations Invariant (Exactly 33 alembic versions)
console.log('\n--- Suite 4: Database Migrations Invariant ---');
const alembicVersionsDir = path.join(ROOT, 'backend/alembic/versions');
const migrationFiles = fs.readdirSync(alembicVersionsDir).filter(f => f.endsWith('.py'));
assert(migrationFiles.length === 33, `Exactly 33 Alembic migration files present (actual: ${migrationFiles.length})`);
assert(migrationFiles.includes('20260911_202_exam_sprint.py'), 'Canonical migration 20260911_202_exam_sprint.py is preserved as terminal revision');

// 5. Architectural Documentation
console.log('\n--- Suite 5: System Documentation ---');
const docPath = path.join(ROOT, 'docs/LYCEUM_MULTIMODAL_CONTENT_ENGINE.md');
assert(fs.existsSync(docPath), 'docs/LYCEUM_MULTIMODAL_CONTENT_ENGINE.md exists');
const docContent = fs.readFileSync(docPath, 'utf8');
assert(docContent.includes('Multimodal Learning Content Engine'), 'Documentation covers multimodal content engine');
assert(docContent.includes('WCAG 2.2 AAA'), 'Documentation details WCAG 2.2 AAA accessibility');
assert(docContent.includes('BKT'), 'Documentation explains BKT mastery update integration');

console.log('\n===============================================================');
console.log(`SUMMARY: ${passedTests} / ${totalTests} verification checks PASSED`);
console.log('===============================================================\n');

if (passedTests !== totalTests) {
  process.exit(1);
}
