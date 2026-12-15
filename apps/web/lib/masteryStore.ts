/**
 * Lyceum OS — Unified Mastery Graph, Activity Heatmap & Cross-Studio Bridge
 *
 * Connects Command Home, CoderX Ultra, AI Tutor, Practice & Exams, Flashcards,
 * STEM Visual Labs, Video Lectures, and Focus Studio into one cohesive Learning OS.
 */

export interface SubjectMastery {
  subject: string;
  attempted: number;
  correct: number;
  streak: number;
  lastStudied: string;
  weakTopics: string[];
}

export interface ActivityEvent {
  id: string;
  studio:
    | 'CoderX'
    | 'AI Tutor'
    | 'Practice'
    | 'Flashcards'
    | 'Lectures'
    | 'STEM Labs'
    | 'Focus'
    | 'Whiteboard'
    | 'Global Syllabus'
    | 'Textbook Breakdown'
    | 'Exam Paper'
    | 'Exam Predictor'
    | 'Live Classroom'
    | 'Study Group'
    | 'Peer Chart'
    | 'School Admin'
    | 'Source Notebook'
    | 'Exam Scanner'
    | 'Graphing Lab'
    | 'Parent Hub'
    | 'Open Faculty'
    | 'Blurting Lab'
    | 'Oral Examiner'
    | 'Study Rooms'
    | 'Video Doubts'
    | 'Doubt Clinic'
    | 'Live Study Room';
  summary: string;
  timestamp: string;
}

export interface MasteryState {
  heatmap: Record<string, number>; // YYYY-MM-DD -> activity units
  subjects: Record<string, SubjectMastery>;
  events: ActivityEvent[];
  focusMinutes: number;
  coderRuns: number;
  lecturesWatched: number;
  simulationsRun: number;
}

const MASTERY_KEY = 'lyceum_mastery_graph_v27';
const FLASHCARDS_KEY = 'lyceum_flashcards_v26';

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function emptyState(): MasteryState {
  return {
    heatmap: {},
    subjects: {},
    events: [],
    focusMinutes: 0,
    coderRuns: 0,
    lecturesWatched: 0,
    simulationsRun: 0,
  };
}

export function loadMasteryState(): MasteryState {
  if (typeof window === 'undefined') return emptyState();
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    return {
      heatmap: parsed?.heatmap && typeof parsed.heatmap === 'object' ? parsed.heatmap : {},
      subjects: parsed?.subjects && typeof parsed.subjects === 'object' ? parsed.subjects : {},
      events: Array.isArray(parsed?.events) ? parsed.events : [],
      focusMinutes: Number(parsed?.focusMinutes || 0),
      coderRuns: Number(parsed?.coderRuns || 0),
      lecturesWatched: Number(parsed?.lecturesWatched || 0),
      simulationsRun: Number(parsed?.simulationsRun || 0),
    };
  } catch {
    return emptyState();
  }
}

function saveMasteryState(state: MasteryState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MASTERY_KEY, JSON.stringify(state));
  } catch {}
}

export function logStudyActivity(
  studio: ActivityEvent['studio'],
  summary: string,
  units = 1
): MasteryState {
  const state = loadMasteryState();
  const key = todayKey();
  state.heatmap[key] = (state.heatmap[key] || 0) + Math.max(1, units);

  if (studio === 'CoderX') state.coderRuns += 1;
  if (studio === 'Lectures') state.lecturesWatched += 1;
  if (studio === 'STEM Labs') state.simulationsRun += 1;

  state.events = [
    {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      studio,
      summary,
      timestamp: new Date().toISOString(),
    },
    ...state.events,
  ].slice(0, 40);

  saveMasteryState(state);
  return state;
}

export function recordFocusMinutes(minutes: number, label = 'Deep Focus Session'): MasteryState {
  const state = loadMasteryState();
  const key = todayKey();
  state.focusMinutes += Math.max(1, Math.round(minutes));
  state.heatmap[key] = (state.heatmap[key] || 0) + Math.max(1, Math.round(minutes / 10));
  state.events = [
    {
      id: `ev_${Date.now()}`,
      studio: 'Focus' as const,
      summary: `Completed ${Math.round(minutes)}m ${label}`,
      timestamp: new Date().toISOString(),
    },
    ...state.events,
  ].slice(0, 40);
  saveMasteryState(state);
  return state;
}

export function recordPracticeResult(
  subject: string,
  correct: boolean,
  topicTag?: string
): MasteryState {
  const state = loadMasteryState();
  const key = todayKey();
  state.heatmap[key] = (state.heatmap[key] || 0) + 1;

  const subj = subject || 'General STEM';
  const cur: SubjectMastery = state.subjects[subj] || {
    subject: subj,
    attempted: 0,
    correct: 0,
    streak: 0,
    lastStudied: new Date().toISOString(),
    weakTopics: [],
  };

  cur.attempted += 1;
  if (correct) {
    cur.correct += 1;
    cur.streak += 1;
    if (topicTag) {
      cur.weakTopics = cur.weakTopics.filter(t => t !== topicTag);
    }
  } else {
    cur.streak = 0;
    if (topicTag && !cur.weakTopics.includes(topicTag)) {
      cur.weakTopics = [topicTag, ...cur.weakTopics].slice(0, 8);
    }
  }
  cur.lastStudied = new Date().toISOString();
  state.subjects[subj] = cur;
  saveMasteryState(state);
  return state;
}

export function addFlashcardToDeck(deck: string, front: string, back: string): boolean {
  if (typeof window === 'undefined') return false;
  const cleanFront = front.trim();
  const cleanBack = back.trim();
  if (!cleanFront || !cleanBack) return false;
  try {
    const raw = localStorage.getItem(FLASHCARDS_KEY);
    const list: any[] = raw ? JSON.parse(raw) : [];
    const exists = list.some(
      c => String(c?.front || '').toLowerCase() === cleanFront.toLowerCase()
    );
    if (exists) return true;
    const card = {
      id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      deck: deck || 'Study Notes',
      front: cleanFront,
      back: cleanBack,
      mastery: 0,
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: Date.now(),
    };
    localStorage.setItem(FLASHCARDS_KEY, JSON.stringify([card, ...list]));
    logStudyActivity('Flashcards', `Saved card to ${card.deck}`, 1);
    return true;
  } catch {
    return false;
  }
}

export function getDueFlashcardCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(FLASHCARDS_KEY);
    if (!raw) return 0;
    const list: any[] = JSON.parse(raw);
    const now = Date.now();
    return list.filter(c => !c.dueAt || Number(c.dueAt) <= now).length;
  } catch {
    return 0;
  }
}

export function computeCurrentStreak(heatmap: Record<string, number>): number {
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 365; i++) {
    const k = todayKey(d);
    if ((heatmap[k] || 0) > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else if (i === 0) {
      // Allow today not logged yet if yesterday was active
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getHeatmapDays(heatmap: Record<string, number>, totalDays = 84): Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }> {
  const days: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
  const d = new Date();
  d.setDate(d.getDate() - (totalDays - 1));
  for (let i = 0; i < totalDays; i++) {
    const k = todayKey(d);
    const count = heatmap[k] || 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
    days.push({ date: k, count, level });
    d.setDate(d.getDate() + 1);
  }
  return days;
}

export interface NextActionRecommendation {
  eyebrow: string;
  title: string;
  reason: string;
  href: string;
  cta: string;
}

export function getSmartNextAction(state: MasteryState): NextActionRecommendation {
  const dueCards = getDueFlashcardCount();
  if (dueCards >= 3) {
    return {
      eyebrow: 'SPACED REPETITION DUE',
      title: `Review ${dueCards} due memory cards`,
      reason: 'SM-2 active recall right at the forgetting curve maximizes long-term retention in under 4 minutes.',
      href: '/flashcards',
      cta: 'Start SM-2 Review',
    };
  }

  const subjects = Object.values(state.subjects).filter(s => s.attempted >= 2);
  if (subjects.length > 0) {
    const weakest = [...subjects].sort(
      (a, b) => a.correct / Math.max(1, a.attempted) - b.correct / Math.max(1, b.attempted)
    )[0];
    const acc = Math.round((weakest.correct / Math.max(1, weakest.attempted)) * 100);
    if (acc < 80) {
      return {
        eyebrow: 'ADAPTIVE WEAK-TOPIC REPAIR',
        title: `Strengthen ${weakest.subject} (${acc}% accuracy)`,
        reason: weakest.weakTopics.length
          ? `Recent misses detected in: ${weakest.weakTopics.slice(0, 2).join(', ')}. Drill adaptive questions to reach 85%+ mastery.`
          : 'Targeted adaptive practice will close conceptual gaps and raise your mastery score.',
        href: `/practice?subject=${encodeURIComponent(weakest.subject)}`,
        cta: `Drill ${weakest.subject}`,
      };
    }
  }

  if (state.simulationsRun === 0) {
    return {
      eyebrow: 'FIRST-PRINCIPLES INTUITION',
      title: 'Explore Interactive STEM Visual Labs',
      reason: 'Manipulate live Calculus derivatives, Fourier epicycles, A* pathfinding, and orbital mechanics at 60fps.',
      href: '/labs',
      cta: 'Launch Visual Labs',
    };
  }

  if (state.coderRuns === 0) {
    return {
      eyebrow: 'BUILD BY DOING',
      title: 'Write & run code in CoderX Ultra 2.0',
      reason: 'Test real Python algorithms or synthesize interactive web apps with syntax highlighting and live console capture.',
      href: '/codex',
      cta: 'Open CoderX Ultra',
    };
  }

  return {
    eyebrow: 'DAILY MOMENTUM',
    title: 'Run a 25-minute Deep Focus Sprint',
    reason: 'Lock in distraction-free study time paired with structured Markdown notes and practice checkpoints.',
    href: '/study-timer',
    cta: 'Start Focus Sprint',
  };
}
