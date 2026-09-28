'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import type { NextAction, LoopProgress, LoopCurriculum, LoopGoal } from '../learning/useLearningLoop';

export interface HomeNotification {
  id: number;
  title: string;
  message: string;
  kind?: string;
  read_at?: string | null;
  created_at?: string;
}

export interface HomeLearningEvent {
  id?: number;
  student_id?: string;
  event_type?: string;
  topic?: string;
  entity_type?: string;
  entity_id?: string;
  details?: string;
  score?: number | null;
  created_at?: string;
}

export interface HomeContinueItem {
  type?: string;
  title: string;
  reason?: string;
  note_id?: number | null;
}

export interface HomeWeakSubject {
  note_id?: number;
  topic: string;
  subject?: string;
  mastery: number;
  attempts?: number;
  priority?: string;
}

export interface HomeGoal {
  id: string | number;
  title: string;
  target_date?: string | null;
  status?: string;
}

export interface HomeExam {
  id: number;
  title: string;
  duration_minutes: number;
  status?: string;
}

export interface HomeStudyRoom {
  id: string;
  title: string;
  topic: string;
  member_count: number;
}

export interface HomeRecentNote {
  id: number;
  title: string;
  course_id: number;
  course_title: string;
  subject: string;
}

export interface HomeTodayTask {
  id: string;
  type: 'lesson' | 'revision' | 'practice' | 'goal' | 'explore' | string;
  title: string;
  reason?: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED' | 'RESCHEDULED' | 'OVERDUE' | 'BLOCKED';
  priority: number;
  target_route: string;
  pack_id?: string | null;
  topic_slug?: string | null;
  estimated_minutes?: number;
  completed_at?: string | null;
  blocked_reason?: string | null;
}

export interface HomeTodayPlanSummary {
  total: number;
  completed: number;
  in_progress: number;
  skipped: number;
  remaining: number;
  percent: number;
}

export interface HomeTodayPlan {
  date: string;
  tasks: HomeTodayTask[];
  summary: HomeTodayPlanSummary;
}

export interface HomeActiveLessonSession {
  student_id: string;
  pack_id: string;
  topic_slug: string;
  topic_title: string;
  current_step: number;
  total_steps: number;
  progress_percent: number;
  status: 'in_progress' | 'completed';
  last_accessed_at: string;
}

export interface HomeSummaryResponse {
  user?: { username: string; name?: string };
  profile?: { display_name?: string; avatar_url?: string; bio?: string; grade?: string };
  stats: {
    streak: number;
    xp: number;
    mastery: number;
    revision_due: number;
  };
  next_action?: NextAction | null;
  active_lesson_session?: HomeActiveLessonSession | null;
  today_plan?: HomeTodayPlan | null;
  continue_learning: HomeContinueItem[];
  weak_subjects: HomeWeakSubject[];
  goals: HomeGoal[];
  upcoming_exams: HomeExam[];
  study_groups: HomeStudyRoom[];
  recent_notes: HomeRecentNote[];
  projects: any[];
  recommendations: any[];
  notifications: HomeNotification[];
  recent_events: HomeLearningEvent[];
}

export interface LoopStateResponse {
  goal: LoopGoal;
  curriculum: LoopCurriculum;
  available_packs: Array<{ id: string; name: string; country: string; level: string }>;
  path_steps: any[];
  next_action: NextAction;
  active_lesson_session?: HomeActiveLessonSession | null;
  progress: LoopProgress;
  recent_events: any[];
}

export interface HomeDashboardState {
  summary: HomeSummaryResponse | null;
  loopState: LoopStateResponse | null;
  nextAction: NextAction | null;
  todayPlan: HomeTodayPlan | null;
  activeLessonSession: HomeActiveLessonSession | null;
  loading: boolean;
  guest: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  markNotificationRead: (id: number) => Promise<boolean>;
  completeGoal: (id: string | number) => Promise<boolean>;
  updateTaskStatus: (taskId: string, status: string, failureReason?: string) => Promise<boolean>;
}

export function useHomeDashboard(): HomeDashboardState {
  const [summary, setSummary] = useState<HomeSummaryResponse | null>(null);
  const [loopState, setLoopState] = useState<LoopStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [guest, setGuest] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const [summaryRes, loopRes] = await Promise.allSettled([
        api<HomeSummaryResponse>('/api/home/summary'),
        api<LoopStateResponse>('/api/os/loop/state'),
      ]);

      if (summaryRes.status === 'fulfilled' && summaryRes.value?.user) {
        setSummary(summaryRes.value);
        setGuest(false);
        setError(null);
      } else {
        // If summary request failed or returned no user, user is in guest mode
        setGuest(true);
        setSummary(null);
      }

      if (loopRes.status === 'fulfilled' && loopRes.value) {
        setLoopState(loopRes.value);
      } else {
        setLoopState(null);
      }
    } catch (err: any) {
      setGuest(true);
      setError(err?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const markNotificationRead = useCallback(async (id: number): Promise<boolean> => {
    try {
      await api(`/api/v7/notifications/${id}/read`, { method: 'POST' });
      setSummary((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.id === id ? { ...n, read_at: new Date().toISOString() } : n
          ),
        };
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const completeGoal = useCallback(async (id: string | number): Promise<boolean> => {
    try {
      await api(`/api/me/goals/${id}/complete`, { method: 'POST' });
      // Optimistically update goals list
      setSummary((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          goals: prev.goals.map((g) =>
            String(g.id) === String(id) ? { ...g, status: 'completed' } : g
          ),
        };
      });
      // Refresh to synchronize full state
      await fetchDashboard();
      return true;
    } catch {
      return false;
    }
  }, [fetchDashboard]);

  const updateTaskStatus = useCallback(
    async (taskId: string, status: string, failureReason?: string): Promise<boolean> => {
      try {
        const updatedPlan = await api<HomeTodayPlan>(
          `/api/home/today-plan/tasks/${encodeURIComponent(taskId)}/status`,
          {
            method: 'POST',
            body: JSON.stringify({ status, failure_reason: failureReason }),
          }
        );
        setSummary((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            today_plan: updatedPlan,
          };
        });
        return true;
      } catch (err) {
        console.error('Failed to update task status:', err);
        return false;
      }
    },
    []
  );

  // Next action priority: loopState next action is the single authoritative source of truth
  const nextAction: NextAction | null =
    loopState?.next_action || summary?.next_action || null;

  const todayPlan: HomeTodayPlan | null = summary?.today_plan || null;
  const activeLessonSession: HomeActiveLessonSession | null =
    summary?.active_lesson_session || loopState?.active_lesson_session || null;

  return {
    summary,
    loopState,
    nextAction,
    todayPlan,
    activeLessonSession,
    loading,
    guest,
    error,
    refresh: fetchDashboard,
    markNotificationRead,
    completeGoal,
    updateTaskStatus,
  };
}
