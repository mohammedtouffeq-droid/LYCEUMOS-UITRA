/**
 * Lyceum L05-A — Scalable Curriculum Architecture
 * Hierarchy: Country -> Board -> Class -> Subject -> Chapter -> Topic
 *
 * Explicitly labels coverage as 'reviewed', 'partial', or 'unverified'.
 * Never manufactures complete coverage claims.
 */

export type CurriculumCoverage = 'reviewed' | 'partial' | 'unverified';

export interface CurriculumTopicNode {
  id: string;
  title: string;
  coverage: CurriculumCoverage;
}

export interface CurriculumChapterNode {
  id: string;
  title: string;
  coverage: CurriculumCoverage;
  topics: CurriculumTopicNode[];
}

export interface CurriculumSubjectNode {
  id: string;
  name: string;
  chapters: CurriculumChapterNode[];
}

export interface CurriculumBoardNode {
  id: string;
  country: string;
  board: string;
  classLabel: string;
  coverage: CurriculumCoverage;
  coverageNote: string;
  subjects: CurriculumSubjectNode[];
}

export const CURRICULUM_HIERARCHY: CurriculumBoardNode[] = [
  {
    id: 'ts-ssc',
    country: 'India',
    board: 'Telangana SSC (BSE Telangana)',
    classLabel: 'Class 10',
    coverage: 'partial',
    coverageNote: 'Partial verified coverage: Algebra, Quadratic Equations, Trigonometry, Kinematics, and Atomic/Bonding fundamentals.',
    subjects: [
      {
        id: 'ts-ssc-math',
        name: 'Mathematics',
        chapters: [
          {
            id: 'ts-ssc-alg',
            title: 'Algebra & Linear Equations',
            coverage: 'reviewed',
            topics: [
              { id: 'alg-basics', title: 'Algebraic Expressions & Linear Equations', coverage: 'reviewed' },
            ],
          },
          {
            id: 'ts-ssc-quad',
            title: 'Quadratic Equations',
            coverage: 'reviewed',
            topics: [
              { id: 'quad-formula', title: 'Quadratic Formula & Discriminant', coverage: 'reviewed' },
            ],
          },
          {
            id: 'ts-ssc-trig',
            title: 'Trigonometry',
            coverage: 'partial',
            topics: [
              { id: 'trig-ratios', title: 'Basic Trigonometric Ratios & Identities', coverage: 'partial' },
            ],
          },
        ],
      },
      {
        id: 'ts-ssc-phys',
        name: 'Physics',
        chapters: [
          {
            id: 'ts-ssc-motion',
            title: 'Kinematics',
            coverage: 'partial',
            topics: [{ id: 'motion-1d', title: 'Motion in a Straight Line', coverage: 'partial' }],
          },
        ],
      },
      {
        id: 'ts-ssc-chem',
        name: 'Chemistry',
        chapters: [
          {
            id: 'ts-ssc-acids',
            title: 'Acids, Bases and Salts',
            coverage: 'partial',
            topics: [{ id: 'acid-base-rxn', title: 'Acid-Base Reactions in Solution', coverage: 'partial' }],
          },
        ],
      },
    ],
  },
  {
    id: 'ts-inter-mpc',
    country: 'India',
    board: 'Telangana Intermediate (TSBIE) — MPC',
    classLabel: 'First Year',
    coverage: 'partial',
    coverageNote: 'Reviewed Matrices recovery journey + verified official lectures across Matrices, Vectors, Calculus intro, Kinematics, Newton’s Laws, Work-Energy, Atomic Structure & Bonding.',
    subjects: [
      {
        id: 'ts-i1-math',
        name: 'Mathematics',
        chapters: [
          {
            id: 'ts-i1-matrices',
            title: 'Matrices',
            coverage: 'reviewed',
            topics: [
              { id: 'mat-order', title: 'Order of a Matrix & Entry Notation', coverage: 'reviewed' },
              { id: 'mat-mult', title: 'Matrix Multiplication & Composition', coverage: 'reviewed' },
              { id: 'mat-det', title: 'Determinants & Geometric Meaning', coverage: 'reviewed' },
              { id: 'mat-inv', title: 'Inverse Matrices & Linear Systems', coverage: 'reviewed' },
            ],
          },
          {
            id: 'ts-i1-vectors',
            title: 'Vectors',
            coverage: 'reviewed',
            topics: [
              { id: 'vec-basics', title: 'Vectors, Span & Basis', coverage: 'reviewed' },
              { id: 'vec-dot', title: 'Dot Products & Duality', coverage: 'reviewed' },
            ],
          },
          {
            id: 'ts-i1-trig',
            title: 'Trigonometric Ratios',
            coverage: 'partial',
            topics: [
              { id: 'trig-compound', title: 'Compound Angles & Identities', coverage: 'partial' },
            ],
          },
        ],
      },
      {
        id: 'ts-i1-phys',
        name: 'Physics',
        chapters: [
          {
            id: 'ts-i1-kin',
            title: 'Kinematics',
            coverage: 'reviewed',
            topics: [{ id: 'kin-1d', title: 'Motion in a Straight Line', coverage: 'reviewed' }],
          },
          {
            id: 'ts-i1-newton',
            title: 'Laws of Motion',
            coverage: 'reviewed',
            topics: [{ id: 'newton-laws', title: 'Newton’s Laws of Motion', coverage: 'reviewed' }],
          },
          {
            id: 'ts-i1-wep',
            title: 'Work, Energy and Power',
            coverage: 'reviewed',
            topics: [{ id: 'wep-core', title: 'Work, Kinetic Energy & Conservation', coverage: 'reviewed' }],
          },
        ],
      },
      {
        id: 'ts-i1-chem',
        name: 'Chemistry',
        chapters: [
          {
            id: 'ts-i1-atom',
            title: 'Atomic Structure',
            coverage: 'reviewed',
            topics: [{ id: 'atom-nucleus', title: 'Atomic Nucleus & Structure', coverage: 'reviewed' }],
          },
          {
            id: 'ts-i1-periodic',
            title: 'Periodic Classification',
            coverage: 'reviewed',
            topics: [{ id: 'periodic-table', title: 'Periodic Table & Trends', coverage: 'reviewed' }],
          },
          {
            id: 'ts-i1-bonding',
            title: 'Chemical Bonding',
            coverage: 'reviewed',
            topics: [{ id: 'bond-types', title: 'Ionic & Covalent Bonding', coverage: 'reviewed' }],
          },
        ],
      },
    ],
  },
  {
    id: 'ts-inter-2-mpc',
    country: 'India',
    board: 'Telangana Intermediate (TSBIE) — MPC',
    classLabel: 'Second Year',
    coverage: 'partial',
    coverageNote: 'Partial verified coverage: Calculus (Derivatives, Chain/Product Rule, Integration), Eigenvalues, and Organic Chemistry introduction.',
    subjects: [
      {
        id: 'ts-i2-math',
        name: 'Mathematics',
        chapters: [
          {
            id: 'ts-i2-diff',
            title: 'Differentiation',
            coverage: 'reviewed',
            topics: [
              { id: 'diff-essence', title: 'Essence of Calculus & Derivatives', coverage: 'reviewed' },
              { id: 'diff-rules', title: 'Derivative Formulas, Product & Chain Rule', coverage: 'reviewed' },
            ],
          },
          {
            id: 'ts-i2-int',
            title: 'Integration',
            coverage: 'reviewed',
            topics: [
              { id: 'int-ftc', title: 'Integration & Fundamental Theorem of Calculus', coverage: 'reviewed' },
            ],
          },
        ],
      },
      {
        id: 'ts-i2-chem',
        name: 'Chemistry',
        chapters: [
          {
            id: 'ts-i2-org',
            title: 'Organic Chemistry Fundamentals',
            coverage: 'partial',
            topics: [{ id: 'org-intro', title: 'Introduction to Organic Chemistry', coverage: 'partial' }],
          },
        ],
      },
    ],
  },
  {
    id: 'in-cbse',
    country: 'India',
    board: 'CBSE (NCERT)',
    classLabel: 'Classes 9–12',
    coverage: 'partial',
    coverageNote: 'Partial verified coverage across NCERT Mathematics, Physics, Chemistry, and Computer Science foundations.',
    subjects: [
      {
        id: 'cbse-math',
        name: 'Mathematics',
        chapters: [
          { id: 'cbse-mat', title: 'Matrices', coverage: 'reviewed', topics: [{ id: 'cbse-mat-1', title: 'Matrices & Determinants', coverage: 'reviewed' }] },
          { id: 'cbse-calc', title: 'Differentiation', coverage: 'reviewed', topics: [{ id: 'cbse-calc-1', title: 'Derivatives & Integrals', coverage: 'reviewed' }] },
          { id: 'cbse-quad', title: 'Quadratic Equations', coverage: 'reviewed', topics: [{ id: 'cbse-quad-1', title: 'Quadratic Formula', coverage: 'reviewed' }] },
        ],
      },
      {
        id: 'cbse-cs',
        name: 'Computer Science',
        chapters: [
          { id: 'cbse-algo', title: 'Algorithms', coverage: 'partial', topics: [{ id: 'cbse-algo-1', title: 'Introduction to Algorithms', coverage: 'partial' }] },
        ],
      },
    ],
  },
];
