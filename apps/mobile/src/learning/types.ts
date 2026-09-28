/**
 * Lyceum Learning OS Core: Mobile Learning Domain & Graph Types
 *
 * Full semantic parity with Web domain types, adapted for React Native.
 */

export type RelationshipType =
  | 'PREREQUISITE_OF'
  | 'DEPENDS_ON'
  | 'RELATED_TO'
  | 'PART_OF'
  | 'TEACHES'
  | 'PRACTICES'
  | 'ASSESSES'
  | 'BUILDS'
  | 'REINFORCES'
  | 'LEADS_TO';

export type PrerequisiteSource =
  | 'CURRICULUM_AUTHORED'
  | 'EXPERT_AUTHORED'
  | 'SYSTEM_DERIVED'
  | 'AI_SUGGESTED'
  | 'USER_DISCOVERED';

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
  | 'unseen'
  | 'gap'
  | 'developing'
  | 'mastered';

export interface MobileLearningNode {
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

export interface MobileLearningEdge {
  fromNodeId: string;
  toNodeId: string;
  relation: RelationshipType;
  source: PrerequisiteSource;
  confidence: number;
  blocking: boolean;
  verified: boolean;
  metadata?: Record<string, unknown>;
}

export interface MobilePrerequisiteChainResult {
  targetNodeId: string;
  directPrerequisites: MobileLearningNode[];
  allPrerequisites: MobileLearningNode[];
  blockingNodes: MobileLearningNode[];
  depth: number;
  hasCycles: boolean;
}
