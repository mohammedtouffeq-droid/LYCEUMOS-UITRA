/**
 * Lyceum Learning OS Core: Canonical Learning Domain & Graph Types (Web)
 *
 * Defines the shared TypeScript contracts across all 21 learning entities,
 * 10 typed graph relationships, 5 prerequisite provenance tiers,
 * and multi-dimensional mastery models.
 */

// ============================================================================
// 1. GRAPH RELATIONSHIP TAXONOMY
// ============================================================================

export type RelationshipType =
  | 'PREREQUISITE_OF'  // Node A must be understood before Node B
  | 'DEPENDS_ON'       // Inverse of PREREQUISITE_OF
  | 'RELATED_TO'       // Conceptual affinity without strict sequence
  | 'PART_OF'          // Hierarchical structural containment
  | 'TEACHES'          // Instructional content delivers concept/skill
  | 'PRACTICES'        // Activity exercises concept/skill
  | 'ASSESSES'         // Evaluation verifies concept/skill
  | 'BUILDS'           // Direct scaffolding/accelerator
  | 'REINFORCES'       // Spaced practice prevents memory decay
  | 'LEADS_TO';        // Recommended curricular progression

// ============================================================================
// 2. PREREQUISITE SOURCE & AI BOUNDARY PROVENANCE
// ============================================================================

export type PrerequisiteSource =
  | 'CURRICULUM_AUTHORED'  // Official educational board/institution syllabus
  | 'EXPERT_AUTHORED'      // Verified educator or subject matter expert
  | 'SYSTEM_DERIVED'        // Deterministic algorithmic or structural derivation
  | 'AI_SUGGESTED'          // Generative model prediction (requires verification; non-authoritative)
  | 'USER_DISCOVERED';      // Learner self-reported dependency or bookmark

// ============================================================================
// 3. CANONICAL DOMAIN ENTITIES
// ============================================================================

export type LearningDomainType =
  | 'school'
  | 'college'
  | 'skills'
  | 'career'
  | 'lifelong';

export type LearningNodeType =
  | 'goal'
  | 'domain'
  | 'subject'
  | 'skill'
  | 'concept'
  | 'curriculum'
  | 'unit'
  | 'course'
  | 'module'
  | 'lesson'
  | 'activity'
  | 'practice'
  | 'assessment'
  | 'project';

export type MasteryStatus =
  | 'unseen'      // No attempts recorded
  | 'gap'         // Critical misunderstanding (<55%)
  | 'developing'  // Progress demonstrated; consolidation needed (55-79%)
  | 'mastered';   // Consistent retention and transfer (>=80%)

export interface LearningGoal {
  id: string;
  studentId: string;
  title: string;
  targetDate?: string;
  targetRole?: string;
  status: 'active' | 'completed' | 'paused';
  domain: LearningDomainType;
  createdAt: string;
}

export interface LearningDomain {
  id: LearningDomainType;
  label: string;
  description: string;
  activeSubjectsCount: number;
}

export interface Subject {
  id: string;
  name: string;
  domain: LearningDomainType;
  description?: string;
  icon?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  domain: LearningDomainType;
  syllabusPath?: string;
}

export interface Concept {
  id: string;
  name: string;
  subjectId?: string;
  noteId?: number;
  keywords: string[];
  description?: string;
}

export interface LearningEdge {
  fromNodeId: string;
  toNodeId: string;
  relation: RelationshipType;
  source: PrerequisiteSource;
  confidence: number;
  blocking: boolean;
  verified: boolean;
  metadata?: Record<string, unknown>;
}

export interface LearningNode {
  id: string;
  title: string;
  kind: LearningNodeType;
  domain: LearningDomainType;
  description?: string;
  subject?: string;
  mastery?: number | null;
  status: MasteryStatus;
  metadata?: Record<string, unknown>;
}

export interface Prerequisite {
  prerequisiteNodeId: string;
  targetNodeId: string;
  source: PrerequisiteSource;
  confidence: number;
  isBlocking: boolean;
  recommendedReason?: string;
}

export interface Curriculum {
  id: string;
  name: string;
  countryCode: string;
  regionCode?: string;
  educationLevel: string;
  sourceAuthority?: string;
  version: string;
  curriculumType: 'structured' | 'self_paced' | 'adaptive' | 'competency_based' | 'project_based';
  subjects: Array<{
    id: string;
    name: string;
    units: Array<{
      name: string;
      topics: string[];
    }>;
  }>;
}

export interface CurriculumUnit {
  id: string;
  curriculumId: string;
  subjectId: string;
  name: string;
  sequenceOrder: number;
  topics: string[];
}

export interface Course {
  id: number;
  teacherId: string;
  title: string;
  subject: string;
  createdAt: string;
}

export interface Module {
  id: string;
  courseId: number;
  title: string;
  sequence: number;
}

export interface Lesson {
  id: string;
  moduleId?: string;
  courseId?: number;
  title: string;
  outline: string[];
  solvedExample?: string;
  resources?: Record<string, string>;
}

export interface LearningActivity {
  id: string;
  nodeId: string;
  activityType: 'lesson' | 'practice' | 'assessment' | 'lab' | 'review';
  title: string;
  estimatedMinutes: number;
}

export interface Practice {
  id: string;
  topic: string;
  difficulty: 'auto' | 'easy' | 'medium' | 'hard';
  formats: string[];
  questionsCount: number;
}

export interface Question {
  id: string;
  format: 'mcq' | 'multi_select' | 'short_answer' | 'true_false' | 'ordering';
  prompt: string;
  choices?: string[];
  correctAnswer?: unknown;
  explanation?: string;
  difficulty: string;
}

export interface Assessment {
  id: string;
  title: string;
  courseId?: number;
  durationMinutes?: number;
  questions: Question[];
}

export interface Project {
  id: number;
  courseId: number;
  title: string;
  description: string;
  dueDate?: string;
}

export interface MasteryRecord {
  nodeId: string;
  accuracy: number;
  pKnown: number;
  evidenceCount: number;
  confidence: number;
  masteryScore: number;
  status: MasteryStatus;
  lastEvaluatedAt: string;
  nextReviewDate?: string;
  intervalDays: number;
}

export interface LearningPathStep {
  position: number;
  nodeId: string;
  title: string;
  actionType: 'learn' | 'practice' | 'repair' | 'retest' | 'advance' | 'review';
  reason: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
}

export interface LearningPath {
  id: string;
  studentId: string;
  title: string;
  goalId?: string;
  steps: LearningPathStep[];
  status: 'active' | 'completed' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export interface LearnerState {
  studentId: string;
  activeGoal?: LearningGoal | null;
  currentPath?: LearningPath | null;
  completedNodesCount: number;
  inProgressNodesCount: number;
  masteredCount: number;
  gapsCount: number;
  prerequisiteGaps: Array<{
    nodeId: string;
    title: string;
    blockingCount: number;
  }>;
  recommendedNextAction?: {
    action: string;
    nodeId: string;
    title: string;
    reason: string;
    priority: number;
  } | null;
  lastActiveAt: string;
}
