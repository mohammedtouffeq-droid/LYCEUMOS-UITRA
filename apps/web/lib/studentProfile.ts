/**
 * Lyceum — Student Onboarding Profile & Shared Cross-Module Learning Context
 *
 * Minimal student data only (no unnecessary personal details, no public profiles).
 * Explicitly tracks whether persistence is device-local (guest) or server-synced.
 */

export type CoverageStatus = 'reviewed' | 'partial';

export interface CurriculumOption {
  id: string;
  country: string;
  educationLevel: string;
  board: string;
  label: string;
  grades: string[];
  defaultSubjects: string[];
  coverageStatus: CoverageStatus;
  coverageNote: string;
}

export interface StudentProfile {
  country: string;
  educationLevel: string;
  curriculumId: string;
  board: string;
  gradeOrYear: string;
  subjects: string[];
  language: string;
  examDate: string; // Optional ISO YYYY-MM-DD or ''
  dailyMinutes: number;
  difficultSubjects: string[];
  goals: string[];
  completedAt: string;
  updatedAt: string;
  storageScope: 'device-local' | 'authenticated';
}

export interface LearningContext {
  curriculumId: string;
  curriculumLabel: string;
  gradeOrYear: string;
  subject: string;
  chapter: string;
  language: string;
  lessonSlug: string;
  lessonTitle: string;
  updatedAt: string;
}

export const STUDENT_PROFILE_KEY = 'lyceum_student_profile_v1';
export const LEARNING_CONTEXT_KEY = 'lyceum_learning_context_v1';
export const LEARNING_CONTEXT_EVENT = 'lyceum:learning-context-changed';
export const STUDENT_PROFILE_EVENT = 'lyceum:student-profile-changed';

export const COUNTRIES = [
  'India',
  'United States',
  'United Kingdom',
  'United Arab Emirates',
  'Singapore',
  'Other',
] as const;

export const EDUCATION_LEVELS = [
  'Secondary (Class 9–10 / SSC)',
  'Higher Secondary / Intermediate (Class 11–12)',
  'Undergraduate / College',
  'Self-Paced / Competitive Exam',
] as const;

export const LANGUAGES = [
  'English',
  'Telugu',
  'Hindi',
  'Urdu',
  'Arabic',
  'Spanish',
] as const;

export const GOAL_OPTIONS = [
  'Master core board concepts step by step',
  'Score 90%+ in upcoming board exams',
  'Fix weak chapters and difficult topics',
  'Build consistent daily study habits',
  'Prepare for engineering / competitive exams',
] as const;

export const CURRICULUM_CATALOG: CurriculumOption[] = [
  {
    id: 'ts-inter-mpc',
    country: 'India',
    educationLevel: 'Higher Secondary / Intermediate (Class 11–12)',
    board: 'Telangana Intermediate (TSBIE) — MPC',
    label: 'Telangana Intermediate MPC (TSBIE)',
    grades: ['First Year', 'Second Year'],
    defaultSubjects: ['Mathematics', 'Physics', 'Chemistry', 'English'],
    coverageStatus: 'reviewed',
    coverageNote:
      'Reviewed foundation available: First Year Mathematics (Matrices) complete guided journey, plus core MPC study tools.',
  },
  {
    id: 'ts-ssc',
    country: 'India',
    educationLevel: 'Secondary (Class 9–10 / SSC)',
    board: 'Telangana SSC (BSE Telangana)',
    label: 'Telangana SSC (Class 10)',
    grades: ['Class 10', 'Class 9'],
    defaultSubjects: ['Mathematics', 'Physical Science', 'Biological Science', 'Social Studies', 'English', 'Telugu'],
    coverageStatus: 'reviewed',
    coverageNote:
      'Reviewed core structure for Telangana SSC; chapter-level guided lessons are expanding progressively.',
  },
  {
    id: 'in-cbse',
    country: 'India',
    educationLevel: 'Higher Secondary / Intermediate (Class 11–12)',
    board: 'CBSE (NCERT)',
    label: 'CBSE / NCERT',
    grades: ['Class 10', 'Class 11', 'Class 12'],
    defaultSubjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English'],
    coverageStatus: 'partial',
    coverageNote:
      'Partial coverage: curriculum browser, practice bank, and tutor tools are available; full board-verified textbook coverage is not yet complete.',
  },
  {
    id: 'global-ib',
    country: 'Other',
    educationLevel: 'Higher Secondary / Intermediate (Class 11–12)',
    board: 'IB Diploma / Cambridge A-Level',
    label: 'International (IB / Cambridge)',
    grades: ['Year 1 / AS', 'Year 2 / A2'],
    defaultSubjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'Economics'],
    coverageStatus: 'partial',
    coverageNote:
      'Partial coverage: study tools and general STEM modules are available without claiming complete syllabus coverage.',
  },
  {
    id: 'custom-other',
    country: 'Other',
    educationLevel: 'Self-Paced / Competitive Exam',
    board: 'Other Board / University Curriculum',
    label: 'Other Curriculum (Custom)',
    grades: ['Year 1 / Semester 1', 'Year 2 / Semester 2', 'Class 10', 'Class 11', 'Class 12'],
    defaultSubjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'Biology'],
    coverageStatus: 'partial',
    coverageNote:
      'Partial coverage: general study workspace and custom syllabus tools are available; board-specific reviewed lessons are not yet complete.',
  },
];

export const ALL_SUBJECT_SUGGESTIONS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Physical Science',
  'Biological Science',
  'Computer Science',
  'English',
  'Telugu',
  'Hindi',
  'Social Studies',
  'Economics',
];

export function getCurriculumById(id: string): CurriculumOption {
  return CURRICULUM_CATALOG.find(c => c.id === id) || CURRICULUM_CATALOG[0];
}

export function validateStudentProfile(draft: Partial<StudentProfile>): string[] {
  const errors: string[] = [];
  if (!draft.country?.trim()) errors.push('Select your country.');
  if (!draft.educationLevel?.trim()) errors.push('Select your education level.');
  if (!draft.board?.trim()) errors.push('Select or enter your board or curriculum.');
  if (!draft.gradeOrYear?.trim()) errors.push('Select your grade, year, or semester.');
  if (!draft.subjects || draft.subjects.length === 0) {
    errors.push('Choose at least one subject.');
  }
  if (!draft.language?.trim()) errors.push('Select your preferred learning language.');
  const mins = Number(draft.dailyMinutes ?? 0);
  if (!Number.isFinite(mins) || mins < 15 || mins > 720) {
    errors.push('Daily study time must be between 15 and 720 minutes.');
  }
  if (draft.examDate && draft.examDate.trim()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.examDate.trim())) {
      errors.push('Exam date must be a valid YYYY-MM-DD date or left blank.');
    }
  }
  return errors;
}

export function loadStudentProfile(): StudentProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.board || !Array.isArray(parsed.subjects)) {
      return null;
    }
    return {
      country: String(parsed.country || 'India'),
      educationLevel: String(parsed.educationLevel || EDUCATION_LEVELS[1]),
      curriculumId: String(parsed.curriculumId || 'ts-inter-mpc'),
      board: String(parsed.board),
      gradeOrYear: String(parsed.gradeOrYear || 'First Year'),
      subjects: parsed.subjects.map(String),
      language: String(parsed.language || 'English'),
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : '',
      dailyMinutes: Number(parsed.dailyMinutes) || 60,
      difficultSubjects: Array.isArray(parsed.difficultSubjects) ? parsed.difficultSubjects.map(String) : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals.map(String) : [],
      completedAt: String(parsed.completedAt || parsed.updatedAt || new Date().toISOString()),
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      storageScope: parsed.storageScope === 'authenticated' ? 'authenticated' : 'device-local',
    };
  } catch {
    return null;
  }
}

export function saveStudentProfile(profile: StudentProfile): StudentProfile {
  const clean: StudentProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
    completedAt: profile.completedAt || new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(clean));
      window.dispatchEvent(new CustomEvent(STUDENT_PROFILE_EVENT, { detail: clean }));
    } catch {}
  }
  // Keep shared learning context synchronized with primary subject & curriculum
  const existingCtx = loadLearningContext();
  const primarySubject = clean.difficultSubjects[0] || clean.subjects[0] || 'Mathematics';
  const defaultChapter =
    clean.curriculumId === 'ts-inter-mpc' && primarySubject === 'Mathematics' ? 'Matrices' : '';
  saveLearningContext({
    curriculumId: clean.curriculumId,
    curriculumLabel: `${clean.board} · ${clean.gradeOrYear}`,
    gradeOrYear: clean.gradeOrYear,
    subject: existingCtx?.subject && clean.subjects.includes(existingCtx.subject) ? existingCtx.subject : primarySubject,
    chapter: existingCtx?.chapter || defaultChapter,
    language: clean.language,
    lessonSlug:
      existingCtx?.lessonSlug ||
      (clean.curriculumId === 'ts-inter-mpc' && primarySubject === 'Mathematics' ? 'ts-inter-1-mpc-matrices' : ''),
    lessonTitle:
      existingCtx?.lessonTitle ||
      (clean.curriculumId === 'ts-inter-mpc' && primarySubject === 'Mathematics'
        ? 'Matrices (Paper 1A · Chapter 3)'
        : ''),
    updatedAt: new Date().toISOString(),
  });
  return clean;
}

export function resetStudentProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STUDENT_PROFILE_KEY);
    localStorage.removeItem(LEARNING_CONTEXT_KEY);
    window.dispatchEvent(new CustomEvent(STUDENT_PROFILE_EVENT, { detail: null }));
    window.dispatchEvent(new CustomEvent(LEARNING_CONTEXT_EVENT, { detail: null }));
  } catch {}
}

export const GUEST_DATA_CLEARED_EVENT = 'lyceum:guest-data-cleared';

export const GUEST_DEVICE_STORAGE_KEYS = [
  STUDENT_PROFILE_KEY,
  LEARNING_CONTEXT_KEY,
  'lyceum_guest_name', 'lyceum_guest_handle',
  'lyceum_plan_v1', 'lyceum_plan_ping_v1', 'lyceum_quest_v1',
  'lyceum_story_checks_v1',
  'lyceum_local_learning_v1',
  'lyceum_matrices_journey_v1',
  'lyceum_saved_lectures_v1',
  'lyceum_watch_history_v1',
  'lyceum_lecture_ts_notes_v1',
  'lyceum_lecture_bookmarks_v1',
  'lyceum_saved_concepts_v1',
  'lyceum_mastery_graph_v27',
  'lyceum_fsrs_mastery_graph_v1',
  'lyceum_flashcards_v26',
  'lyceum_tutor_threads_v27',
  'lyceum_tutor_scratchpad_v4',
  'lyceum_practice_completed',
  'lyceum_saved_doubts_v1',
  'lyceum_doubt_actor_v1',
  'lyceum_classroom_demo_persona_v1',
] as const;

export const GUEST_DEVICE_STORAGE_PREFIXES = ['lyceum_lecture_notes_', 'lyceum_checks_v1:guest:'] as const;

export function clearAllGuestLearningData(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of GUEST_DEVICE_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && GUEST_DEVICE_STORAGE_PREFIXES.some(prefix => k.startsWith(prefix))) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      localStorage.removeItem(k);
    }
    window.dispatchEvent(new CustomEvent(STUDENT_PROFILE_EVENT, { detail: null }));
    window.dispatchEvent(new CustomEvent(LEARNING_CONTEXT_EVENT, { detail: null }));
    window.dispatchEvent(new CustomEvent(GUEST_DATA_CLEARED_EVENT));
  } catch {}
}

export function loadLearningContext(): LearningContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LEARNING_CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      curriculumId: String(parsed.curriculumId || ''),
      curriculumLabel: String(parsed.curriculumLabel || ''),
      gradeOrYear: String(parsed.gradeOrYear || ''),
      subject: String(parsed.subject || ''),
      chapter: String(parsed.chapter || ''),
      language: String(parsed.language || 'English'),
      lessonSlug: String(parsed.lessonSlug || ''),
      lessonTitle: String(parsed.lessonTitle || ''),
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function saveLearningContext(partial: Partial<LearningContext>): LearningContext {
  const prev = loadLearningContext();
  const next: LearningContext = {
    curriculumId: partial.curriculumId ?? prev?.curriculumId ?? '',
    curriculumLabel: partial.curriculumLabel ?? prev?.curriculumLabel ?? '',
    gradeOrYear: partial.gradeOrYear ?? prev?.gradeOrYear ?? '',
    subject: partial.subject ?? prev?.subject ?? '',
    chapter: partial.chapter ?? prev?.chapter ?? '',
    language: partial.language ?? prev?.language ?? 'English',
    lessonSlug: partial.lessonSlug ?? prev?.lessonSlug ?? '',
    lessonTitle: partial.lessonTitle ?? prev?.lessonTitle ?? '',
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LEARNING_CONTEXT_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(LEARNING_CONTEXT_EVENT, { detail: next }));
    } catch {}
  }
  return next;
}

export function buildContextHref(basePath: string, ctx?: Partial<LearningContext> | null): string {
  if (!ctx) return basePath;
  const params = new URLSearchParams();
  if (ctx.subject) params.set('subject', ctx.subject);
  if (ctx.chapter) params.set('chapter', ctx.chapter);
  if (ctx.curriculumLabel) params.set('curriculum', ctx.curriculumLabel);
  if (ctx.language) params.set('language', ctx.language);
  if (ctx.lessonTitle) params.set('lesson', ctx.lessonTitle);
  const qs = params.toString();
  if (!qs) return basePath;
  return `${basePath}${basePath.includes('?') ? '&' : '?'}${qs}`;
}

export function readContextFromUrl(): Partial<LearningContext> | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const subject = params.get('subject') || '';
  const chapter = params.get('chapter') || params.get('topic') || '';
  const curriculumLabel = params.get('curriculum') || '';
  const language = params.get('language') || '';
  const lessonTitle = params.get('lesson') || '';
  if (!subject && !chapter && !curriculumLabel && !language && !lessonTitle) return null;
  return {
    ...(subject ? { subject } : {}),
    ...(chapter ? { chapter } : {}),
    ...(curriculumLabel ? { curriculumLabel } : {}),
    ...(language ? { language } : {}),
    ...(lessonTitle ? { lessonTitle } : {}),
  };
}

export function daysUntilDate(isoDate: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}
