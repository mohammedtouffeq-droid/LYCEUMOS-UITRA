/**
 * Lyceum L04-A — Intelligent Video Learning & Educational Content Engine
 *
 * Uses permitted official educational embeds / legitimate external links only.
 * Never fabricates view counts, ratings, educator names, or unverified transcripts.
 */

import type { StudentProfile } from './studentProfile';
import type { MasteryState } from './masteryStore';
import { RESOURCE_REGISTRY, type ResourceDifficulty } from './resourceRegistry';

export type DifficultyLevel = 'Foundation' | 'Standard' | 'Exam';
export type DurationBucket = 'Short (<10m)' | 'Medium (10–25m)' | 'Deep (>25m)';

function mapDifficulty(d: ResourceDifficulty): DifficultyLevel {
  if (d === 'Beginner') return 'Foundation';
  if (d === 'Advanced') return 'Exam';
  return 'Standard';
}

export interface CuratedLecture {
  id: string;
  title: string;
  educator: string;
  sourceOrg: string;
  youtubeId: string | null; // null = unavailable video; show honest empty state & alternative
  officialUrl: string;
  country: string;
  educationLevel: string;
  curriculumIds: string[];
  gradeOrYear: string;
  subject: string;
  chapter: string;
  topic: string;
  language: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  durationBucket: DurationBucket;
  examTypes: string[];
  description: string;
  transcriptAvailable: boolean;
  lowBandwidthOutline: string[];
  nextLectureId?: string;
  relatedJourneyHref?: string;
}

export interface WatchHistoryEntry {
  lectureId: string;
  lastOpenedAt: string;
  elapsedSeconds: number;
}

export interface TimestampNote {
  id: string;
  timestamp: string;
  text: string;
  createdAt: string;
}

export interface TimestampBookmark {
  id: string;
  lectureId: string;
  timestamp: string;
  label: string;
  createdAt: string;
}

export interface SavedConcept {
  id: string;
  lectureId: string;
  subject: string;
  chapter: string;
  concept: string;
  explanation: string;
  createdAt: string;
}

export interface PersonalizedRecommendation {
  lecture: CuratedLecture;
  reason: string;
}

export const SAVED_LECTURES_KEY = 'lyceum_saved_lectures_v1';
export const WATCH_HISTORY_KEY = 'lyceum_watch_history_v1';
export const TIMESTAMP_NOTES_KEY = 'lyceum_lecture_ts_notes_v1';
export const TIMESTAMP_BOOKMARKS_KEY = 'lyceum_lecture_bookmarks_v1';
export const SAVED_CONCEPTS_KEY = 'lyceum_saved_concepts_v1';

export const CURATED_LECTURES: CuratedLecture[] = RESOURCE_REGISTRY.map(r => ({
  id: r.id,
  title: r.title,
  educator: r.educator,
  sourceOrg: r.provider === 'YouTube' ? `${r.educator} (Official YouTube · Verified ${r.lastVerifiedDate})` : r.educator,
  youtubeId: r.youtubeId,
  officialUrl: r.officialUrl,
  country: 'India',
  educationLevel: r.educationLevel,
  curriculumIds: r.curriculumMappings,
  gradeOrYear: r.gradeOrYear,
  subject: r.subject,
  chapter: r.chapter,
  topic: r.topic,
  language: r.language,
  difficulty: mapDifficulty(r.difficulty),
  durationMinutes: r.difficulty === 'Advanced' ? 20 : r.difficulty === 'Intermediate' ? 12 : 8,
  durationBucket: r.difficulty === 'Advanced' ? 'Medium (10–25m)' : r.difficulty === 'Intermediate' ? 'Medium (10–25m)' : 'Short (<10m)',
  examTypes: r.examTypes,
  description: r.description,
  transcriptAvailable: r.transcriptAvailable,
  lowBandwidthOutline: r.lowBandwidthOutline,
  nextLectureId: r.nextResourceId,
  relatedJourneyHref: r.relatedJourneyHref,
}));

export function getPersonalizedLectureRecommendations(
  profile: StudentProfile | null,
  mastery: MasteryState | null,
  history: WatchHistoryEntry[]
): PersonalizedRecommendation[] {
  const watchedIds = new Set(history.map(h => h.lectureId));
  const scored: Array<{ lecture: CuratedLecture; score: number; reason: string }> = [];

  for (const lec of CURATED_LECTURES) {
    if (!lec.youtubeId) continue; // Only recommend verified playable videos in top recommendations
    let score = 0;
    const reasons: string[] = [];

    if (profile) {
      if (lec.curriculumIds.includes(profile.curriculumId)) {
        score += 3;
        reasons.push(`matches your curriculum (${profile.board})`);
      }
      if (profile.difficultSubjects.includes(lec.subject)) {
        score += 4;
        reasons.push(`prioritizes your difficult subject (${lec.subject})`);
      } else if (profile.subjects.includes(lec.subject)) {
        score += 2;
        reasons.push(`part of your selected subjects (${lec.subject})`);
      }
      if (lec.language === profile.language) {
        score += 1;
      }
    }

    const subjStat = mastery?.subjects?.[lec.subject];
    if (subjStat && subjStat.attempted > 0 && subjStat.correct / subjStat.attempted < 0.7) {
      score += 3;
      reasons.push(`supports improving recorded ${lec.subject} accuracy`);
    }

    if (!watchedIds.has(lec.id)) {
      score += 1;
      if (reasons.length === 0) reasons.push('unwatched foundational lesson');
    }

    scored.push({
      lecture: lec,
      score,
      reason:
        reasons.length > 0
          ? `Recommended because it ${reasons.slice(0, 2).join(' and ')}.`
          : 'Recommended foundational lesson for your study path.',
    });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ lecture, reason }) => ({ lecture, reason }));
}

export function loadSavedLectureIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_LECTURES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function toggleSavedLectureId(lectureId: string): string[] {
  const current = loadSavedLectureIds();
  const next = current.includes(lectureId)
    ? current.filter(id => id !== lectureId)
    : [lectureId, ...current];
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SAVED_LECTURES_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function loadWatchHistory(): WatchHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(WATCH_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordWatchHistory(lectureId: string, elapsedSeconds = 0): WatchHistoryEntry[] {
  const current = loadWatchHistory().filter(e => e.lectureId !== lectureId);
  const next: WatchHistoryEntry[] = [
    { lectureId, lastOpenedAt: new Date().toISOString(), elapsedSeconds },
    ...current,
  ].slice(0, 25);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function loadLectureTimestampNotes(lectureId: string): TimestampNote[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TIMESTAMP_NOTES_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const list = all?.[lectureId];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function addLectureTimestampNote(lectureId: string, timestamp: string, text: string): TimestampNote[] {
  const clean = text.trim();
  if (!clean) return loadLectureTimestampNotes(lectureId);
  const note: TimestampNote = {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: timestamp.trim() || '00:00',
    text: clean,
    createdAt: new Date().toISOString(),
  };
  let all: Record<string, TimestampNote[]> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(TIMESTAMP_NOTES_KEY);
      all = raw ? JSON.parse(raw) : {};
    } catch {}
  }
  const next = [...(all[lectureId] || []), note];
  all[lectureId] = next;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(TIMESTAMP_NOTES_KEY, JSON.stringify(all));
    } catch {}
  }
  return next;
}

export function deleteLectureTimestampNote(lectureId: string, noteId: string): TimestampNote[] {
  let all: Record<string, TimestampNote[]> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(TIMESTAMP_NOTES_KEY);
      all = raw ? JSON.parse(raw) : {};
    } catch {}
  }
  const next = (all[lectureId] || []).filter(n => n.id !== noteId);
  all[lectureId] = next;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(TIMESTAMP_NOTES_KEY, JSON.stringify(all));
    } catch {}
  }
  return next;
}

export function loadTimestampBookmarks(lectureId: string): TimestampBookmark[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TIMESTAMP_BOOKMARKS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    return Array.isArray(all?.[lectureId]) ? all[lectureId] : [];
  } catch {
    return [];
  }
}

export function addTimestampBookmark(lectureId: string, timestamp: string, label: string): TimestampBookmark[] {
  let all: Record<string, TimestampBookmark[]> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(TIMESTAMP_BOOKMARKS_KEY);
      all = raw ? JSON.parse(raw) : {};
    } catch {}
  }
  const entry: TimestampBookmark = {
    id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    lectureId,
    timestamp: timestamp.trim() || '00:00',
    label: label.trim() || 'Key moment',
    createdAt: new Date().toISOString(),
  };
  const next = [...(all[lectureId] || []), entry];
  all[lectureId] = next;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(TIMESTAMP_BOOKMARKS_KEY, JSON.stringify(all));
    } catch {}
  }
  return next;
}

export function loadSavedConcepts(): SavedConcept[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_CONCEPTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveConceptItem(item: Omit<SavedConcept, 'id' | 'createdAt'>): SavedConcept[] {
  const current = loadSavedConcepts();
  const next: SavedConcept[] = [
    {
      ...item,
      id: `concept_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 50);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SAVED_CONCEPTS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}
