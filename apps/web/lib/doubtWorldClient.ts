/**
 * Lyceum L06 — Advanced Doubt World Types & Safe Client Helpers
 * Institution-private by default; zero contact detail exposure; no fabricated users.
 */

export type DoubtRole = 'student' | 'teacher';

export interface DoubtActor {
  actorId: string;
  displayName: string;
  role: DoubtRole;
  institutionId: string;
  institutionName: string;
}

export interface DoubtFollowUp {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: DoubtRole;
  text: string;
  createdAt: string;
}

export interface DoubtAnswer {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: DoubtRole;
  body: string;
  steps: string[];
  helpfulVoterIds: string[];
  teacherReviewed: boolean;
  teacherReviewerName?: string;
  followUps: DoubtFollowUp[];
  reportsCount: number;
  createdAt: string;
}

export interface DoubtQuestion {
  id: string;
  institutionId: string;
  visibility: 'institution_private';
  authorId: string;
  authorName: string;
  authorRole: DoubtRole;
  title: string;
  description: string;
  attemptedSolution: string;
  subject: string;
  chapter: string;
  curriculum: string;
  grade: string;
  lectureId: string;
  lectureTitle: string;
  lectureTimestamp: string;
  imageDataUrl: string | null;
  status: 'open' | 'resolved';
  acceptedAnswerId: string | null;
  answers: DoubtAnswer[];
  reportsCount: number;
  createdAt: string;
  updatedAt: string;
}

export const SAVED_DOUBTS_KEY = 'lyceum_saved_doubts_v1';
export const DOUBT_ACTOR_KEY = 'lyceum_doubt_actor_v1';

export const ALLOWED_IMAGE_MIME = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateDoubtImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME.includes(file.type as (typeof ALLOWED_IMAGE_MIME)[number])) {
    return 'Only PNG, JPEG, or WebP images are permitted.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be 2 MB or smaller.';
  }
  return null;
}

export function loadSavedDoubtIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_DOUBTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function toggleSavedDoubtId(doubtId: string): string[] {
  const cur = loadSavedDoubtIds();
  const next = cur.includes(doubtId) ? cur.filter(id => id !== doubtId) : [doubtId, ...cur];
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SAVED_DOUBTS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function loadLocalDoubtActor(): DoubtActor | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DOUBT_ACTOR_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p?.actorId || !p?.institutionId) return null;
    return {
      actorId: String(p.actorId),
      displayName: String(p.displayName || 'Student'),
      role: p.role === 'teacher' ? 'teacher' : 'student',
      institutionId: String(p.institutionId),
      institutionName: String(p.institutionName || 'Telangana Demo School'),
    };
  } catch {
    return null;
  }
}

export function saveLocalDoubtActor(actor: DoubtActor): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DOUBT_ACTOR_KEY, JSON.stringify(actor));
  } catch {}
}

export function findSimilarDoubts(title: string, existing: DoubtQuestion[]): DoubtQuestion[] {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3);
  if (words.length === 0) return [];
  return existing
    .map(d => {
      const hay = `${d.title} ${d.chapter} ${d.subject}`.toLowerCase();
      const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
      return { doubt: d, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(x => x.doubt);
}
