/**
 * Lyceum Mobile: Multimodal Learning Content Types
 * Phase 1 / Task 1.8
 */

export type ContentBlockType =
  | 'learning_objective'
  | 'concept_explanation'
  | 'definition'
  | 'key_idea'
  | 'worked_example'
  | 'step_by_step'
  | 'callout_hint'
  | 'common_mistake'
  | 'analogy'
  | 'summary'
  | 'diagram_svg'
  | 'math_formula'
  | 'code_snippet'
  | 'concept_map'
  | 'video_stream'
  | 'audio_explanation'
  | 'interactive_transcript'
  | 'check_in_question'
  | 'interactive_activity'
  | 'sandbox_embed';

export type PrerequisiteSource =
  | 'CURRICULUM_AUTHORED'
  | 'EXPERT_AUTHORED'
  | 'SYSTEM_DERIVED'
  | 'AI_SUGGESTED'
  | 'USER_DISCOVERED';

export interface LearningBlock {
  id: string;
  block_type: ContentBlockType;
  sequence: number;
  title?: string | null;
  payload: Record<string, any>;
  teaches_concepts: string[];
  case_competency_uris: string[];
  provenance: PrerequisiteSource;
  author_attribution: string;
  content_hash: string;
  accessible_description?: string | null;
  math_aria_label?: string | null;
  transcript_url?: string | null;
}

export interface CompositeLesson {
  pack_id: string;
  topic_slug: string;
  title: string;
  subject: string;
  unit: string;
  version: string;
  content_hash: string;
  estimated_minutes: number;
  blocks: LearningBlock[];
  downloads: Record<string, string>;
  resources: Record<string, string>;
}

export interface CheckInEvaluationRequest {
  pack_id: string;
  topic_slug: string;
  block_id: string;
  answer: any;
  confidence: number;
}

export interface CheckInEvaluationResult {
  block_id: string;
  is_correct: boolean;
  feedback: string;
  mastery_impact: number;
  next_recommended_block_id?: string | null;
}
