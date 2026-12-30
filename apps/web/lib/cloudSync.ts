/**
 * Lyceum — Authenticated Cloud Personal Learning Sync Client
 *
 * Syncs device-local learning state (Matrices progress, student profile, lecture bookmarks,
 * watch history, saved concepts, and flashcards) to the authenticated school account via
 * /api/school/sync with optimistic version concurrency. Never mixes guest storage across accounts.
 */

export interface CloudSyncSnapshot {
  version: number;
  updated_at: string | null;
  storage_scope: 'authenticated-cloud';
  payload: {
    matrices_progress?: Record<string, unknown>;
    student_profile?: Record<string, unknown>;
    bookmarks?: Record<string, unknown> | unknown[];
    watch_history?: unknown[];
    saved_concepts?: unknown[];
    flashcards?: unknown[];
    fsrs_mastery_graph?: Record<string, unknown>;
  };
}

function readJsonKey(key: string): any {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function collectLocalLearningSnapshot(): CloudSyncSnapshot['payload'] {
  return {
    matrices_progress: readJsonKey('lyceum_matrices_journey_v1'),
    student_profile: readJsonKey('lyceum_student_profile_v1'),
    bookmarks: readJsonKey('lyceum_lecture_bookmarks_v1'),
    watch_history: readJsonKey('lyceum_watch_history_v1'),
    saved_concepts: readJsonKey('lyceum_saved_concepts_v1'),
    flashcards: readJsonKey('lyceum_flashcards_v26'),
    fsrs_mastery_graph: readJsonKey('lyceum_fsrs_mastery_graph_v1'),
  };
}

export function applyCloudSnapshotToDevice(payload: CloudSyncSnapshot['payload']): void {
  if (typeof window === 'undefined' || !payload) return;
  try {
    if (payload.matrices_progress) {
      localStorage.setItem(
        'lyceum_matrices_journey_v1',
        JSON.stringify({ ...payload.matrices_progress, storageScope: 'authenticated' })
      );
    }
    if (payload.student_profile) {
      localStorage.setItem(
        'lyceum_student_profile_v1',
        JSON.stringify({ ...payload.student_profile, storageScope: 'authenticated' })
      );
    }
    if (payload.bookmarks) {
      localStorage.setItem('lyceum_lecture_bookmarks_v1', JSON.stringify(payload.bookmarks));
    }
    if (payload.watch_history) {
      localStorage.setItem('lyceum_watch_history_v1', JSON.stringify(payload.watch_history));
    }
    if (payload.saved_concepts) {
      localStorage.setItem('lyceum_saved_concepts_v1', JSON.stringify(payload.saved_concepts));
    }
    if (payload.flashcards) {
      localStorage.setItem('lyceum_flashcards_v26', JSON.stringify(payload.flashcards));
    }
    if (payload.fsrs_mastery_graph) {
      localStorage.setItem('lyceum_fsrs_mastery_graph_v1', JSON.stringify(payload.fsrs_mastery_graph));
    }
  } catch {}
}

export async function fetchCloudLearningSync(actor?: string): Promise<CloudSyncSnapshot> {
  const headers = new Headers({ 'X-Lyceum-School': '1' });
  if (actor) headers.set('X-School-Actor', actor);
  const res = await fetch('/api/school/sync', {
    cache: 'no-store',
    credentials: 'same-origin',
    headers,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.detail || 'Could not load cloud progress.');
  return data as CloudSyncSnapshot;
}

export async function pushCloudLearningSync(
  version: number,
  actor?: string
): Promise<{ version: number; updated_at: string }> {
  const payload = collectLocalLearningSnapshot();
  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-Lyceum-School': '1',
  });
  if (actor) headers.set('X-School-Actor', actor);
  const res = await fetch('/api/school/sync', {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: JSON.stringify({ version, ...payload }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.detail || 'Cloud sync failed.');
  return { version: data.version, updated_at: data.updated_at };
}
