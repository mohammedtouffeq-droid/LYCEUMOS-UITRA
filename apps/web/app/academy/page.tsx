'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { addFlashcardToDeck, logStudyActivity } from '../../lib/masteryStore';

interface AcademyLesson {
  id: string;
  title: string;
  duration: string;
  youtubeId: string;
  summary: string;
  keyFormulaOrConcept: string;
  quizQuestion: string;
  quizOptions: string[];
  correctIndex: number;
}

interface MasterCourse {
  id: string;
  title: string;
  subject: string;
  level: string;
  regionTag: string;
  educatorName: string;
  educatorTitle: string;
  educatorLink: string;
  license: string;
  description: string;
  enrolledCount: number;
  lessons: AcademyLesson[];
  isCommunityPublished?: boolean;
}

const ACADEMY_COURSES_KEY = 'lyceum_open_faculty_courses_v32';
const ACADEMY_PROGRESS_KEY = 'lyceum_open_faculty_progress_v32';

const FEATURED_MASTER_COURSES: MasterCourse[] = [
  {
    id: 'course-linear-algebra',
    title: 'Essence of Linear Algebra & Geometric Intuition',
    subject: 'Mathematics',
    level: 'Grade 11 – University Year 1',
    regionTag: 'Global · MIT / IB / JEE / A-Level',
    educatorName: 'Open Mathematics Faculty (3Blue1Brown / MIT OCW Track)',
    educatorTitle: 'Visual Mathematics & Linear Operators',
    educatorLink: 'https://www.youtube.com/@3blue1brown',
    license: 'Open Educational Access · 0% Platform Cut',
    description:
      'Master vectors, linear transformations, determinants, and eigenvectors visually instead of blindly memorizing matrix multiplication rules.',
    enrolledCount: 48200,
    lessons: [
      {
        id: 'la-1',
        title: 'Vectors, Span & Linear Combinations',
        duration: '10 min',
        youtubeId: 'fNk_zzaMoSs',
        summary:
          'Unifies physics arrows, CS number lists, and mathematician abstract vectors. Explains basis vectors i-hat and j-hat and how scaling them spans the 2D plane.',
        keyFormulaOrConcept: 'v = a * i_hat + b * j_hat ; Span(v, w) = {a*v + b*w | a, b in R}',
        quizQuestion: 'When are two 2D vectors v and w linearly dependent?',
        quizOptions: [
          'When they point along the exact same line (one is a scalar multiple of the other)',
          'When they are perpendicular (dot product equals zero)',
          'When both have unit length equal to 1',
          'Whenever their coordinates are positive integers',
        ],
        correctIndex: 0,
      },
      {
        id: 'la-2',
        title: 'Linear Transformations & Matrices as Space Warping',
        duration: '11 min',
        youtubeId: 'kYB8IZa5AuE',
        summary:
          'A matrix is not a static box of numbers — its columns simply tell you where the basis vectors i-hat and j-hat land after transforming space.',
        keyFormulaOrConcept: 'T(x*i + y*j) = x*T(i) + y*T(j) = [T(i)  T(j)] * [x; y]',
        quizQuestion: 'What do the two columns of a 2x2 transformation matrix represent geometrically?',
        quizOptions: [
          'The landing coordinates of the transformed basis vectors i-hat and j-hat',
          'The eigenvalues of the inverse matrix',
          'The lengths of the diagonals of the unit circle',
          'The derivatives along the z-axis',
        ],
        correctIndex: 0,
      },
      {
        id: 'la-3',
        title: 'Eigenvectors & Eigenvalues Visually',
        duration: '17 min',
        youtubeId: 'PFDu9oVAE-g',
        summary:
          'Eigenvectors are the special axes that stay on their own span during a linear transformation, stretched or squished only by their scalar eigenvalue lambda.',
        keyFormulaOrConcept: 'A * v = lambda * v  =>  det(A - lambda * I) = 0',
        quizQuestion: 'What makes a non-zero vector v an eigenvector of matrix A?',
        quizOptions: [
          'Applying A only scales v without knocking it off its original line (A*v = lambda*v)',
          'Applying A always rotates v by 90 degrees',
          'The magnitude of A*v is always strictly equal to 1',
          'The determinant of A must equal zero for all eigenvectors',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'course-classical-mechanics',
    title: 'Classical Mechanics: First Principles to Olympiad Mastery',
    subject: 'Physics',
    level: 'Grade 11–12 & Engineering Prep',
    regionTag: 'Global · CBSE / AP Physics C / MIT 8.01',
    educatorName: 'Open Physics Chair (MIT OCW / Walter Lewin Track)',
    educatorTitle: 'Experimental & Theoretical Mechanics',
    educatorLink: 'https://ocw.mit.edu',
    license: 'OpenCourseWare CC-BY-NC-SA · 0% Platform Cut',
    description:
      'Build rock-solid physical intuition from dimensional analysis and Newtonian free-body diagrams through energy conservation and harmonic oscillations.',
    enrolledCount: 39150,
    lessons: [
      {
        id: 'ph-1',
        title: 'Dimensional Analysis, Uncertainties & Units',
        duration: '14 min',
        youtubeId: 'GtOGurrUPmQ',
        summary:
          'How physicists deduce scaling laws (like pendulum period T proportional to sqrt(L/g)) purely from units before solving differential equations.',
        keyFormulaOrConcept: '[T] = [L]^a * [L * T^-2]^b  =>  T ~ sqrt(L / g)',
        quizQuestion: 'Why does a simple pendulum period depend on length L and gravity g, but NOT on the bob mass m?',
        quizOptions: [
          'Mass [M] does not appear in [L] or [g], so dimensional consistency forces the mass exponent to be zero',
          'Gravity pulls heavier masses slower in a vacuum',
          'Air resistance cancels mass exactly at all amplitudes',
          'String tension is independent of mass',
        ],
        correctIndex: 0,
      },
      {
        id: 'ph-2',
        title: 'Newton Laws, Free-Body Diagrams & Inclined Planes',
        duration: '16 min',
        youtubeId: 'kKKM8Y-u7ds',
        summary:
          'Avoid the #1 exam trap by resolving weight orthogonal to the contact surface (N = mg cos theta) and drawing isolated free-body diagrams.',
        keyFormulaOrConcept: 'F_net = d(p)/dt ; f_k = mu_k * N ; N = m*g*cos(theta)',
        quizQuestion: 'For a block sliding down a rough incline of angle theta, what is the normal reaction force N?',
        quizOptions: [
          'N = m * g * cos(theta)',
          'N = m * g * sin(theta)',
          'N = m * g (independent of angle)',
          'N = mu_k * m * g',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'course-algorithms-cs',
    title: 'Algorithms, Data Structures & Systems Thinking',
    subject: 'Computer Science',
    level: 'High School – University CS',
    regionTag: 'Global · CS50 / USACO / IOI / Interviews',
    educatorName: 'Open Computer Science Faculty (Harvard CS50 Track)',
    educatorTitle: 'Computational Thinking & Complexity',
    educatorLink: 'https://cs50.harvard.edu',
    license: 'Open Educational Access · 0% Platform Cut',
    description:
      'Understand Big-O complexity, binary search, recursion, hash tables, and graph traversal from memory layout upward — paired directly with CoderX Ultra.',
    enrolledCount: 64900,
    lessons: [
      {
        id: 'cs-1',
        title: 'Asymptotic Complexity & Binary Search',
        duration: '15 min',
        youtubeId: '8hly31xKli0',
        summary:
          'Why halving the search space reduces 1 billion operations to just 30 steps — and why loop invariants guarantee bug-free binary search bounds.',
        keyFormulaOrConcept: 'Linear Search: O(n)  |  Binary Search: O(log_2 n)  |  Merge Sort: O(n log n)',
        quizQuestion: 'At most how many comparisons does Binary Search need on a sorted array of 1,000,000 elements?',
        quizOptions: ['About 20 comparisons (log_2 of 10^6)', '500,000 comparisons', '1,000 comparisons', '1,000,000 comparisons'],
        correctIndex: 0,
      },
      {
        id: 'cs-2',
        title: 'Hash Tables, Collisions & O(1) Lookups',
        duration: '12 min',
        youtubeId: 'shs0KM3wKv8',
        summary:
          'How deterministic hash functions map keys to array buckets for average O(1) lookup, and how chaining or open addressing resolves collisions.',
        keyFormulaOrConcept: 'bucket = hash(key) mod M ; Load factor alpha = n / M',
        quizQuestion: 'What happens to Hash Table lookup performance if all keys hash to the exact same bucket?',
        quizOptions: [
          'Average O(1) degrades to worst-case O(n) linear scan of that bucket',
          'Lookup becomes O(1/n) faster',
          'The CPU automatically sorts the array in O(1)',
          'Memory usage drops to zero',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'course-organic-chem',
    title: 'Organic Chemistry Reaction Mechanisms Decoded',
    subject: 'Chemistry',
    level: 'Grade 11–12 & Pre-Med / NEET / MCAT',
    regionTag: 'Global · NEET / IB HL / A-Level / AP Chem',
    educatorName: 'Open Chemistry Faculty (Master Mechanisms Track)',
    educatorTitle: 'Electron-Pushing & Stereochemistry',
    educatorLink: 'https://www.khanacademy.org/science/organic-chemistry',
    license: 'Open Educational Access · 0% Platform Cut',
    description:
      'Stop memorizing 200 disconnected reactions. Learn nucleophiles, electrophiles, leaving groups, SN1/SN2/E1/E2 competition, and stereochemical outcomes.',
    enrolledCount: 28400,
    lessons: [
      {
        id: 'ch-1',
        title: 'SN2 vs SN1: Concerted Inversion vs Carbocations',
        duration: '13 min',
        youtubeId: 'h5yIJLyboZs',
        summary:
          'Predict substitution pathways instantly from substrate sterics (primary vs tertiary), nucleophile strength, and polar protic vs aprotic solvents.',
        keyFormulaOrConcept: 'SN2: Rate = k[RX][Nu] (Walden Inversion) | SN1: Rate = k[RX] (Racemic)',
        quizQuestion: 'Which solvent class strongly favors a fast SN2 reaction with an anionic nucleophile?',
        quizOptions: [
          'Polar aprotic solvents (DMSO, acetone, DMF) that leave the nucleophile unencumbered',
          'Non-polar alkanes like hexane',
          'Strongly acidic water at 0 C exclusively',
          'Solid crystalline salts',
        ],
        correctIndex: 0,
      },
    ],
  },
];

function extractYoutubeId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'fNk_zzaMoSs';
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const m =
    trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/embed\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : 'fNk_zzaMoSs';
}

export default function OpenFacultyAcademyPage() {
  const [courses, setCourses] = useState<MasterCourse[]>(FEATURED_MASTER_COURSES);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(FEATURED_MASTER_COURSES[0].id);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState<number>(0);
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string>('');

  // Zero-Cost Open Teacher Publishing Studio State
  const [showPublishModal, setShowPublishModal] = useState<boolean>(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubSubject, setPubSubject] = useState('Physics');
  const [pubLevel, setPubLevel] = useState('Grade 11–12 / University');
  const [pubRegion, setPubRegion] = useState('Global Open Access');
  const [pubEducator, setPubEducator] = useState('');
  const [pubLink, setPubLink] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [pubLessonTitle, setPubLessonTitle] = useState('');
  const [pubYoutubeUrl, setPubYoutubeUrl] = useState('https://www.youtube.com/watch?v=fNk_zzaMoSs');
  const [pubSummary, setPubSummary] = useState('');
  const [pubFormula, setPubFormula] = useState('');

  useEffect(() => {
    try {
      const savedCustom = localStorage.getItem(ACADEMY_COURSES_KEY);
      if (savedCustom) {
        const parsed: MasterCourse[] = JSON.parse(savedCustom);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCourses([...parsed, ...FEATURED_MASTER_COURSES]);
        }
      }
      const savedProg = localStorage.getItem(ACADEMY_PROGRESS_KEY);
      if (savedProg) {
        const parsed = JSON.parse(savedProg);
        if (Array.isArray(parsed)) setCompletedLessons(parsed);
      }
    } catch {}
  }, []);

  const subjects = useMemo(() => {
    const s = new Set<string>(['All']);
    courses.forEach(c => s.add(c.subject));
    return Array.from(s);
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      if (subjectFilter !== 'All' && c.subject !== subjectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.educatorName.toLowerCase().includes(q) ||
          c.subject.toLowerCase().includes(q) ||
          c.regionTag.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [courses, subjectFilter, searchQuery]);

  const activeCourse = courses.find(c => c.id === selectedCourseId) || courses[0];
  const activeLesson = activeCourse.lessons[selectedLessonIdx] || activeCourse.lessons[0];

  const courseDoneCount = activeCourse.lessons.filter(l => completedLessons.includes(l.id)).length;
  const coursePct = Math.round((courseDoneCount / Math.max(1, activeCourse.lessons.length)) * 100);

  function markLessonComplete(lessonId: string) {
    if (completedLessons.includes(lessonId)) return;
    const next = [...completedLessons, lessonId];
    setCompletedLessons(next);
    try {
      localStorage.setItem(ACADEMY_PROGRESS_KEY, JSON.stringify(next));
    } catch {}
    logStudyActivity('Open Faculty', `Completed lesson: ${activeLesson.title.slice(0, 32)}`, 3);
  }

  function saveLessonToFlashcards() {
    const ok = addFlashcardToDeck(
      `Open Faculty — ${activeCourse.subject}`,
      `[${activeCourse.title}] ${activeLesson.title}: State core principle & equation`,
      `${activeLesson.keyFormulaOrConcept}\n\n${activeLesson.summary}`
    );
    if (ok) {
      setStatusBanner(`Saved "${activeLesson.title}" directly to SM-2 Flashcards.`);
    }
  }

  function exportCoursePack(course: MasterCourse) {
    const payload = JSON.stringify(
      {
        format: 'lyceum-open-course-pack-v1',
        exportedAt: new Date().toISOString(),
        platformFee: '0%',
        course,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${course.id}.lyceum.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner(`Exported portable course pack "${course.id}.lyceum.json" — share anywhere at $0 hosting cost.`);
  }

  function handleImportCoursePack(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const imported: MasterCourse | undefined = parsed?.course || (parsed?.lessons ? parsed : undefined);
        if (!imported || !imported.title || !Array.isArray(imported.lessons) || imported.lessons.length === 0) {
          setStatusBanner('Invalid .lyceum.json pack — missing course title or lessons.');
          return;
        }
        const normalized: MasterCourse = {
          ...imported,
          id: `imp_${Date.now()}`,
          isCommunityPublished: true,
        };
        const customOnly = courses.filter(c => c.isCommunityPublished);
        const nextCustom = [normalized, ...customOnly];
        setCourses([...nextCustom, ...FEATURED_MASTER_COURSES]);
        setSelectedCourseId(normalized.id);
        setSelectedLessonIdx(0);
        try {
          localStorage.setItem(ACADEMY_COURSES_KEY, JSON.stringify(nextCustom));
        } catch {}
        setStatusBanner(`Imported Open Course Pack "${normalized.title}" cleanly.`);
      } catch {
        setStatusBanner('Unable to parse JSON course pack.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handlePublishCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!pubTitle.trim() || !pubEducator.trim() || !pubLessonTitle.trim()) return;
    const newCourse: MasterCourse = {
      id: `faculty_${Date.now()}`,
      title: pubTitle.trim(),
      subject: pubSubject.trim() || 'STEM',
      level: pubLevel.trim() || 'Open Level',
      regionTag: pubRegion.trim() || 'Global Open Faculty',
      educatorName: pubEducator.trim(),
      educatorTitle: 'Independent Master Educator',
      educatorLink: pubLink.trim() || 'https://lyceumos-uitra-murex.vercel.app/academy',
      license: 'Creator-Owned Open Course · 0% Platform Fee',
      description: pubDesc.trim() || 'Published directly by an independent educator with 100% ownership and zero platform paywalls.',
      enrolledCount: 1,
      isCommunityPublished: true,
      lessons: [
        {
          id: `les_${Date.now()}`,
          title: pubLessonTitle.trim(),
          duration: '15 min',
          youtubeId: extractYoutubeId(pubYoutubeUrl),
          summary: pubSummary.trim() || 'Structured open lecture published via Lyceum Open Faculty Studio.',
          keyFormulaOrConcept: pubFormula.trim() || 'Core Principle & Synthesis Checkpoint',
          quizQuestion: `Which core takeaway defines "${pubLessonTitle.trim()}"?`,
          quizOptions: [
            pubFormula.trim() || 'Applying the first-principles relationship derived in the lecture',
            'Skipping boundary verification',
            'Memorizing disconnected numbers without units',
            'Ignoring prerequisite axioms',
          ],
          correctIndex: 0,
        },
      ],
    };

    const customOnly = courses.filter(c => c.isCommunityPublished);
    const nextCustom = [newCourse, ...customOnly];
    setCourses([...nextCustom, ...FEATURED_MASTER_COURSES]);
    setSelectedCourseId(newCourse.id);
    setSelectedLessonIdx(0);
    try {
      localStorage.setItem(ACADEMY_COURSES_KEY, JSON.stringify(nextCustom));
    } catch {}
    logStudyActivity('Open Faculty', `Published Master Course: ${newCourse.title.slice(0, 28)}`, 4);
    setShowPublishModal(false);
    setPubTitle('');
    setPubEducator('');
    setPubDesc('');
    setPubLessonTitle('');
    setPubSummary('');
    setPubFormula('');
    setStatusBanner(`Published "${newCourse.title}" live with 0% commission! Export its .lyceum.json pack to share worldwide.`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Hero */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 760 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              LYCEUM OPEN FACULTY &amp; MASTER ACADEMY — $0 PAYROLL · 0% PLATFORM FEE · 100% CREATOR OWNERSHIP
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              World-Class Independent Teachers Teach Here Free. No Middleman Cuts. No Paywalls.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Built so master professors, Olympiad coaches, and star YouTube educators can publish complete courses with embedded free lectures, interactive checkpoints, and portable <code>.lyceum.json</code> course packs — keeping 100% of their brand, audience, and direct links while operating at $0 platform cost.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label className="btn btn-ghost" style={{ padding: '9px 13px', fontSize: 12, cursor: 'pointer' }}>
              Import .lyceum.json Pack
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportCoursePack} />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '9px 15px', fontSize: 12 }}
              onClick={() => setShowPublishModal(v => !v)}
            >
              {showPublishModal ? 'Close Publisher' : '+ Publish Free Master Course (0% Fee)'}
            </button>
          </div>
        </div>

        {/* Zero-Cost Economic Promise Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
          <div style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)', fontWeight: 700 }}>TEACHER COMMISSION</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>0% Cut (100% Yours)</div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)', fontWeight: 700 }}>VIDEO HOSTING COST</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>$0 via Open / YouTube Embeds</div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)', fontWeight: 700 }}>DISTRIBUTION</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>Portable .lyceum.json Packs</div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--ly-color-border-subtle)' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)', fontWeight: 700 }}>ACTIVE COURSES</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{courses.length} Open Master Tracks</div>
          </div>
        </div>

        {statusBanner && (
          <div style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid var(--ly-color-text-primary)', fontSize: 12.5 }}>
            {statusBanner}
          </div>
        )}

        {/* Open Teacher Publishing Studio Form */}
        {showPublishModal && (
          <form
            onSubmit={handlePublishCourse}
            style={{
              padding: 16,
              borderRadius: 12,
              border: '1px solid var(--ly-color-border-default)',
              background: 'var(--ly-color-surface-inset)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              OPEN FACULTY COURSE PUBLISHER — ZERO PAYROLL · ZERO HOSTING COST
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
              <input className="input" value={pubTitle} onChange={e => setPubTitle(e.target.value)} placeholder="Course Title (e.g. Quantum Mechanics Mastery)" required />
              <input className="input" value={pubEducator} onChange={e => setPubEducator(e.target.value)} placeholder="Teacher / Professor / Channel Name" required />
              <input className="input" value={pubSubject} onChange={e => setPubSubject(e.target.value)} placeholder="Subject (Physics, Math, CS...)" />
              <input className="input" value={pubLevel} onChange={e => setPubLevel(e.target.value)} placeholder="Target Grade / Level" />
              <input className="input" value={pubRegion} onChange={e => setPubRegion(e.target.value)} placeholder="Board / Country (CBSE, IB, AP, Global)" />
              <input className="input" value={pubLink} onChange={e => setPubLink(e.target.value)} placeholder="Your Direct Channel / Patron / Website URL (100% yours)" />
            </div>
            <textarea className="input" rows={2} value={pubDesc} onChange={e => setPubDesc(e.target.value)} placeholder="Course overview & learning outcomes..." />
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr', gap: 8 }}>
              <input className="input" value={pubLessonTitle} onChange={e => setPubLessonTitle(e.target.value)} placeholder="Lesson 1 Title (e.g. Wave-Particle Duality)" required />
              <input className="input" value={pubYoutubeUrl} onChange={e => setPubYoutubeUrl(e.target.value)} placeholder="Free YouTube Video URL or 11-char Video ID" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input className="input" value={pubFormula} onChange={e => setPubFormula(e.target.value)} placeholder="Key Formula / Governing Concept" />
              <input className="input" value={pubSummary} onChange={e => setPubSummary(e.target.value)} placeholder="Concise Lesson Summary for Students" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => setShowPublishModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 12 }}>
                Publish Course Live (0% Platform Cut)
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Main 2-Column Academy Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(270px, 330px) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        {/* Left: Course Discovery Catalog */}
        <aside className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="input"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search courses, educators, boards..."
            style={{ padding: '8px 10px', fontSize: 12.5 }}
          />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {subjects.map(subj => (
              <button
                key={subj}
                type="button"
                className={subjectFilter === subj ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => setSubjectFilter(subj)}
              >
                {subj}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredCourses.map(c => {
              const active = c.id === activeCourse.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCourseId(c.id);
                    setSelectedLessonIdx(0);
                    setQuizChoice(null);
                    setQuizSubmitted(false);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '11px 12px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    background: active ? 'var(--ly-color-surface-active)' : 'transparent',
                    border: active ? '1.5px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-subtle)',
                    color: 'var(--ly-color-text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    <span>{c.subject.toUpperCase()}</span>
                    <span>{c.lessons.length} LESSONS</span>
                  </div>
                  <strong style={{ fontSize: 13.5, lineHeight: 1.3 }}>{c.title}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)' }}>{c.educatorName}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)' }}>{c.regionTag}</div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Course Cinema Player, Curriculum & Mastery Gate */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                  {activeCourse.subject.toUpperCase()} · {activeCourse.level} · {activeCourse.license}
                </div>
                <h2 className="ly-serif" style={{ margin: '4px 0 4px', fontSize: 24, fontWeight: 500 }}>
                  {activeCourse.title}
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                  Faculty: <strong>{activeCourse.educatorName}</strong> · {activeCourse.enrolledCount.toLocaleString()} learners enrolled
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '7px 12px', fontSize: 11.5 }}
                  onClick={() => exportCoursePack(activeCourse)}
                >
                  Export .lyceum.json
                </button>
                <Link href="/live-class" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: 11.5 }}>
                  Host Live Seminar
                </Link>
                {coursePct === 100 && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '7px 12px', fontSize: 11.5 }}
                    onClick={() => typeof window !== 'undefined' && window.print()}
                  >
                    Print Mastery Certificate
                  </button>
                )}
              </div>
            </div>

            {coursePct === 100 && (
              <div style={{ padding: '10px 14px', borderRadius: 10, border: '1.5px solid var(--ly-color-text-primary)', background: 'var(--ly-color-surface-active)', fontSize: 12.5 }}>
                <strong>OPEN FACULTY CERTIFICATE UNLOCKED:</strong> Verified 100% completion across all {activeCourse.lessons.length} mastery checkpoints in &ldquo;{activeCourse.title}&rdquo;.
              </div>
            )}

            {/* Course Mastery Bar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)' }}>
                <span>COURSE MASTERY PROGRESS</span>
                <span>{courseDoneCount}/{activeCourse.lessons.length} LESSONS ({coursePct}%)</span>
              </div>
              <div style={{ height: 6, borderRadius: 999, background: 'var(--ly-color-border-subtle)', overflow: 'hidden' }}>
                <div style={{ width: `${coursePct}%`, height: '100%', background: 'var(--ly-color-text-primary)', transition: 'width 0.3s ease' }} />
              </div>
            </div>

            {/* Lesson Switcher Tabs */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {activeCourse.lessons.map((les, idx) => {
                const done = completedLessons.includes(les.id);
                const active = idx === selectedLessonIdx;
                return (
                  <button
                    key={les.id}
                    type="button"
                    className={active ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ padding: '6px 11px', fontSize: 11.5 }}
                    onClick={() => {
                      setSelectedLessonIdx(idx);
                      setQuizChoice(null);
                      setQuizSubmitted(false);
                    }}
                  >
                    {idx + 1}. {les.title} {done ? '[DONE]' : ''}
                  </button>
                );
              })}
            </div>

            {/* Zero-Cost Embedded YouTube Master Lecture */}
            <div style={{ position: 'relative', width: '100%', paddingTop: '50%', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--ly-color-border-subtle)', background: '#000' }}>
              <iframe
                title={activeLesson.title}
                src={`https://www.youtube-nocookie.com/embed/${activeLesson.youtubeId}?rel=0`}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Lesson Structured Notes + Key Formula */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-inset)' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
                  LECTURE BRIEF ({activeLesson.duration})
                </div>
                <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
                  {activeLesson.summary}
                </p>
              </div>
              <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-subtle)', background: 'var(--ly-color-surface-inset)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
                    CORE EQUATION / PRINCIPLE
                  </div>
                  <div style={{ marginTop: 6, fontFamily: 'var(--ly-font-family-mono)', fontSize: 12.5, lineHeight: 1.5, fontWeight: 600 }}>
                    {activeLesson.keyFormulaOrConcept}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 11.5 }} onClick={saveLessonToFlashcards}>
                    Save to SM-2 Flashcards
                  </button>
                  <Link href="/blurting" className="btn btn-ghost" style={{ padding: '6px 11px', fontSize: 11.5 }}>
                    Blurt Test This Topic
                  </Link>
                </div>
              </div>
            </div>

            {/* Mastery Gate Checkpoint Quiz */}
            <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ly-color-border-default)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)' }}>
                LESSON MASTERY CHECKPOINT
              </div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{activeLesson.quizQuestion}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {activeLesson.quizOptions.map((opt, oIdx) => {
                  const picked = quizChoice === oIdx;
                  const isCorrect = oIdx === activeLesson.correctIndex;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => {
                        setQuizChoice(oIdx);
                        setQuizSubmitted(false);
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '9px 12px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: 12.5,
                        color: 'var(--ly-color-text-primary)',
                        background: picked ? 'var(--ly-color-surface-active)' : 'transparent',
                        border:
                          quizSubmitted && isCorrect
                            ? '1.5px solid var(--ly-color-text-primary)'
                            : picked
                              ? '1.5px solid var(--ly-color-text-primary)'
                              : '1px solid var(--ly-color-border-subtle)',
                      }}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt}
                      {quizSubmitted && isCorrect ? '  [VERIFIED ANSWER]' : ''}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={quizChoice === null}
                  style={{ padding: '8px 16px', fontSize: 12 }}
                  onClick={() => {
                    setQuizSubmitted(true);
                    if (quizChoice === activeLesson.correctIndex) {
                      markLessonComplete(activeLesson.id);
                    }
                  }}
                >
                  Verify Checkpoint &amp; Mark Complete
                </button>
                {quizSubmitted && (
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {quizChoice === activeLesson.correctIndex
                      ? 'Mastery verified — lesson recorded in your academic transcript.'
                      : 'Review the core principle above and retry to unlock mastery.'}
                  </span>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
