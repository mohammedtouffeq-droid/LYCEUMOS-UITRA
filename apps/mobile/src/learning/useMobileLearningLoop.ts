/**
 * Lyceum Mobile: useMobileLearningLoop Hook
 * 
 * Provides end-to-end orchestration for the canonical Learning OS loop:
 * Goal -> Curriculum Pack -> Path -> Next Action -> Lesson -> Practice -> Assessment -> Mastery -> Progress
 */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

export interface MobileLoopGoal {
  id: string;
  title: string;
  target_date?: string | null;
  target_role?: string;
  curriculum_pack: string;
  status: string;
}

export interface MobileLoopCurriculum {
  id: string;
  name: string;
  country: string;
  level: string;
  source: string;
  subjects_count: number;
  topics_count: number;
}

export interface MobilePathStep {
  id: string;
  slug: string;
  title: string;
  subject: string;
  unit: string;
  sequence: number;
  completed: boolean;
  status: 'ready' | 'in_progress' | 'gap' | 'mastered';
  mastery?: number | null;
  attempts: number;
  confidence: number;
}

export interface MobileNextAction {
  type: 'start_lesson' | 'repair_prerequisite' | 'review_due' | 'practice_weakness' | 'curriculum_mastered';
  topic: string;
  slug: string;
  pack_id: string;
  title: string;
  reason: string;
  why_this_action: string;
  priority: number;
  action_cta: string;
}

export interface MobileLoopProgress {
  completed_count: number;
  total_count: number;
  completion_percentage: number;
  average_mastery: number | null;
  mastered_topics_count: number;
  weak_topics_count: number;
  gaps_count: number;
  evaluated_topics_count: number;
}

export interface MobileLessonContent {
  pack_id: string;
  topic: string;
  slug: string;
  subject: string;
  unit: string;
  lesson: {
    title?: string;
    outline?: string[];
  };
  practice_prompts: string[];
  solved_example: string;
  resources: Record<string, string>;
  downloads: Record<string, string>;
  is_blocked: boolean;
  blocking_reason?: string;
  current_mastery?: number | null;
}

export interface MobilePracticeQuestion {
  id: string;
  format: 'mcq' | 'multi_select' | 'short_answer' | 'true_false' | 'ordering';
  prompt: string;
  choices?: string[];
  difficulty: string;
  explanation?: string;
}

export interface MobilePracticeSession {
  session_id: string;
  topic: string;
  mode: string;
  difficulty: string;
  questions: MobilePracticeQuestion[];
}

export interface MobilePracticeResult {
  topic: string;
  graded: number;
  correct: number;
  accuracy: number;
  mastery_score: number;
  state: string;
  mistakes: Array<{ question_id: string; prompt: string; explanation: string }>;
  next_step: string;
}

export function useMobileLearningLoop() {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [goal, setGoal] = useState<MobileLoopGoal | null>(null);
  const [curriculum, setCurriculum] = useState<MobileLoopCurriculum | null>(null);
  const [availablePacks, setAvailablePacks] = useState<Array<{ id: string; name: string; country: string; level: string }>>([]);
  const [pathSteps, setPathSteps] = useState<MobilePathStep[]>([]);
  const [nextAction, setNextAction] = useState<MobileNextAction | null>(null);
  const [progress, setProgress] = useState<MobileLoopProgress | null>(null);

  // Active sub-flows
  const [activeLesson, setActiveLesson] = useState<MobileLessonContent | null>(null);
  const [lessonLoading, setLessonLoading] = useState<boolean>(false);
  const [activePractice, setActivePractice] = useState<MobilePracticeSession | null>(null);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, any>>({});
  const [practiceConfidence, setPracticeConfidence] = useState<Record<string, number>>({});
  const [practiceResult, setPracticeResult] = useState<MobilePracticeResult | null>(null);
  const [practiceSubmitting, setPracticeSubmitting] = useState<boolean>(false);

  const fetchLoopState = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api('/api/os/loop/state');
      setGoal(data.goal);
      setCurriculum(data.curriculum);
      setAvailablePacks(data.available_packs || []);
      setPathSteps(data.path_steps || []);
      setNextAction(data.next_action);
      setProgress(data.progress);
    } catch (err: any) {
      setError(err?.message || 'Could not load mobile learning loop.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLoopState();
  }, [fetchLoopState]);

  const selectCurriculumPack = async (packId: string) => {
    try {
      setLoading(true);
      const data = await api('/api/os/loop/select-pack', {
        method: 'POST',
        body: JSON.stringify({ pack_id: packId }),
      });
      setGoal(data.goal);
      setCurriculum(data.curriculum);
      setPathSteps(data.path_steps || []);
      setNextAction(data.next_action);
      setProgress(data.progress);
    } catch (err: any) {
      setError(err?.message || 'Failed to switch curriculum pack.');
    } finally {
      setLoading(false);
    }
  };

  const updateGoal = async (title: string, packId: string) => {
    try {
      setLoading(true);
      await api('/api/os/goal', {
        method: 'POST',
        body: JSON.stringify({
          goal: title,
          target_role: 'Learner',
          current_skills: [],
          weekly_minutes: 300,
          language: 'en',
        }),
      });
      await selectCurriculumPack(packId);
    } catch (err: any) {
      setError(err?.message || 'Failed to update goal.');
      setLoading(false);
    }
  };

  const openLesson = async (packId: string, topicSlug: string) => {
    try {
      setLessonLoading(true);
      setError(null);
      const lesson = await api(`/api/os/loop/lesson/${packId}/${topicSlug}`);
      setActiveLesson(lesson);
      setActivePractice(null);
      setPracticeResult(null);
    } catch (err: any) {
      setError(err?.message || `Could not load lesson: ${topicSlug}`);
    } finally {
      setLessonLoading(false);
    }
  };

  const completeLesson = async (packId: string, topicSlug: string) => {
    try {
      const data = await api('/api/os/loop/complete-lesson', {
        method: 'POST',
        body: JSON.stringify({ pack_id: packId, topic_slug: topicSlug }),
      });
      setGoal(data.goal);
      setCurriculum(data.curriculum);
      setPathSteps(data.path_steps || []);
      setNextAction(data.next_action);
      setProgress(data.progress);
      setActiveLesson(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to record lesson completion.');
    }
  };

  const startPractice = async (topic: string) => {
    try {
      setPracticeSubmitting(true);
      setError(null);
      const session = await api('/api/nextgen/practice/session', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          mode: 'adaptive',
          difficulty: 'auto',
          question_count: 5,
        }),
      });
      setActivePractice(session);
      setPracticeAnswers({});
      setPracticeConfidence({});
      setPracticeResult(null);
      setActiveLesson(null);
    } catch (err: any) {
      setError(err?.message || `Could not generate practice for topic: ${topic}`);
    } finally {
      setPracticeSubmitting(false);
    }
  };

  const submitPractice = async () => {
    if (!activePractice) return;
    try {
      setPracticeSubmitting(true);
      setError(null);
      const payloadAnswers = activePractice.questions.map((q) => ({
        question_id: q.id,
        answer: practiceAnswers[q.id] ?? '',
        confidence: practiceConfidence[q.id] ?? 3,
      }));

      const result = await api('/api/nextgen/practice/submit', {
        method: 'POST',
        body: JSON.stringify({
          topic: activePractice.topic,
          mode: activePractice.mode,
          answers: payloadAnswers,
        }),
      });

      setPracticeResult(result);
      // Refresh loop to reflect updated mastery
      await fetchLoopState();
    } catch (err: any) {
      setError(err?.message || 'Practice submission failed.');
    } finally {
      setPracticeSubmitting(false);
    }
  };

  const resetSubFlows = () => {
    setActiveLesson(null);
    setActivePractice(null);
    setPracticeResult(null);
  };

  return {
    loading,
    error,
    goal,
    curriculum,
    availablePacks,
    pathSteps,
    nextAction,
    progress,
    activeLesson,
    lessonLoading,
    activePractice,
    practiceAnswers,
    setPracticeAnswers,
    practiceConfidence,
    setPracticeConfidence,
    practiceResult,
    practiceSubmitting,
    fetchLoopState,
    selectCurriculumPack,
    updateGoal,
    openLesson,
    completeLesson,
    startPractice,
    submitPractice,
    resetSubFlows,
  };
}
