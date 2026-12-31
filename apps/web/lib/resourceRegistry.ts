/**
 * Lyceum L05-A — Verified Educational Resource Registry & Content Management
 *
 * Every video entry below was live-verified HTTP 200 via YouTube oEmbed on 2026-12-28.
 * Explicitly separates:
 * - verificationStatus (metadata_verified | text_only | unavailable)
 * - embedAvailability (permitted_iframe | external_link_only | unavailable)
 * - playbackConfirmed (false until confirmed in interactive client playback)
 */

export type VerificationStatus = 'metadata_verified' | 'text_only' | 'unavailable';
export type EmbedAvailability = 'permitted_iframe' | 'external_link_only' | 'unavailable';
export type PlaybackMethod = 'youtube_embed' | 'official_link' | 'text_guide';
export type ResourceDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ResourceRecord {
  id: string;
  title: string;
  officialUrl: string;
  youtubeId: string | null;
  provider: 'YouTube' | 'Lyceum Reviewed Notes';
  educator: string;
  educatorProfileUrl: string;
  language: string;
  subject: string;
  chapter: string;
  topic: string;
  curriculumMappings: string[];
  gradeOrYear: string;
  educationLevel: string;
  difficulty: ResourceDifficulty;
  examTypes: string[];
  verificationStatus: VerificationStatus;
  embedAvailability: EmbedAvailability;
  playbackConfirmed: boolean;
  lastVerifiedDate: string;
  playbackMethod: PlaybackMethod;
  transcriptAvailable: boolean;
  description: string;
  lowBandwidthOutline: string[];
  nextResourceId?: string;
  relatedJourneyHref?: string;
}

const VERIFIED_DATE = '2026-12-28';

function yt(
  id: string,
  youtubeId: string,
  title: string,
  educator: string,
  educatorProfileUrl: string,
  subject: string,
  chapter: string,
  topic: string,
  curriculumMappings: string[],
  gradeOrYear: string,
  difficulty: ResourceDifficulty,
  examTypes: string[],
  description: string,
  lowBandwidthOutline: string[],
  extra?: { nextResourceId?: string; relatedJourneyHref?: string; educationLevel?: string; language?: string }
): ResourceRecord {
  return {
    id,
    title,
    officialUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
    youtubeId,
    provider: 'YouTube',
    educator,
    educatorProfileUrl,
    language: extra?.language || 'English',
    subject,
    chapter,
    topic,
    curriculumMappings,
    gradeOrYear,
    educationLevel: extra?.educationLevel || 'Higher Secondary / Intermediate (Class 11–12)',
    difficulty,
    examTypes,
    verificationStatus: 'metadata_verified',
    embedAvailability: 'permitted_iframe',
    playbackConfirmed: false,
    lastVerifiedDate: VERIFIED_DATE,
    playbackMethod: 'youtube_embed',
    transcriptAvailable: false,
    description,
    lowBandwidthOutline,
    nextResourceId: extra?.nextResourceId,
    relatedJourneyHref: extra?.relatedJourneyHref,
  };
}

const KA_URL = 'https://www.youtube.com/@khanacademy';
const B3_URL = 'https://www.youtube.com/@3blue1brown';
const MIT_URL = 'https://www.youtube.com/@mitocw';
const CC_URL = 'https://www.youtube.com/@crashcourse';
const OCT_URL = 'https://www.youtube.com/@TheOrganicChemistryTutor';
const KA_HI_URL = 'https://www.youtube.com/@khanacademyindia';
const KA_TE_URL = 'https://www.youtube.com/@KhanAcademyTelugu';
const MA_URL = 'https://www.youtube.com/@mathantics';

export const RESOURCE_REGISTRY: ResourceRecord[] = [
  // --- MATRICES & LINEAR ALGEBRA (Multiple explanations per topic!) ---
  yt('lec-matrices-intro', 'xyAuNHPsq-g', 'Introduction to Matrices', 'Khan Academy', KA_URL, 'Mathematics', 'Matrices', 'Order & Notation', ['ts-inter-mpc', 'in-cbse', 'global-ib', 'custom-other'], 'First Year', 'Beginner', ['TSBIE Inter', 'CBSE Board', 'Foundational Math'],
    'Introduces matrix dimensions (m × n) and element indexing.', ['Order m × n means m rows and n columns.', 'Entry aᵢⱼ is row i, column j.'], { nextResourceId: 'lec-matrices-mult', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-matrices-mult', 'OMA2Mwo0aZg', 'Multiplying a matrix by a matrix', 'Khan Academy', KA_URL, 'Mathematics', 'Matrices', 'Matrix Multiplication', ['ts-inter-mpc', 'in-cbse', 'global-ib', 'custom-other'], 'First Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'Row-by-column dot products, dimension compatibility, and AB ≠ BA.', ['Columns of A must equal rows of B.', 'AB is generally not equal to BA.'], { nextResourceId: 'lec-matrices-inverse', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-3b1b-lin-trans', 'kYB8IZa5AuE', 'Linear transformations and matrices (Ch. 3)', '3Blue1Brown', B3_URL, 'Mathematics', 'Matrices', 'Geometric Meaning of Matrices', ['ts-inter-mpc', 'in-cbse', 'global-ib'], 'First Year', 'Intermediate', ['TSBIE Inter', 'JEE/EAPCET'],
    'Alternative geometric explanation of matrices as space transformations.', ['Columns of a matrix show where basis vectors î and ĵ land.'], { nextResourceId: 'lec-3b1b-mat-comp', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-3b1b-mat-comp', 'XkY2DOUCWMU', 'Matrix multiplication as composition (Ch. 4)', '3Blue1Brown', B3_URL, 'Mathematics', 'Matrices', 'Matrix Multiplication', ['ts-inter-mpc', 'in-cbse', 'global-ib'], 'First Year', 'Intermediate', ['TSBIE Inter', 'JEE/EAPCET'],
    'Visual explanation of why matrix multiplication is non-commutative.', ['Multiplying AB means apply transformation B, then A.'], { nextResourceId: 'lec-3b1b-det', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-3b1b-det', 'Ip3X9LOh2dk', 'The determinant (Ch. 6)', '3Blue1Brown', B3_URL, 'Mathematics', 'Matrices', 'Determinants', ['ts-inter-mpc', 'in-cbse', 'global-ib'], 'First Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'Determinant as area/volume scaling factor and singular collapse.', ['|A| = ad − bc for 2×2.', '|A| = 0 means space collapses (singular).'], { nextResourceId: 'lec-matrices-inverse', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-matrices-inverse', 'uQhTuRlWMxw', 'Inverse matrices, column space and null space (Ch. 7)', '3Blue1Brown', B3_URL, 'Mathematics', 'Matrices', 'Inverse Matrices', ['ts-inter-mpc', 'in-cbse', 'global-ib', 'custom-other'], 'First Year', 'Advanced', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'When A⁻¹ exists and how inverse transformations undo linear maps.', ['A⁻¹ exists iff |A| ≠ 0.', 'A · A⁻¹ = I.'], { nextResourceId: 'lec-linear-systems', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-linear-systems', 'J7DzL2_Na80', 'The Geometry of Linear Equations (MIT 18.06)', 'MIT OpenCourseWare', MIT_URL, 'Mathematics', 'Matrices', 'Systems of Linear Equations', ['ts-inter-mpc', 'in-cbse', 'global-ib', 'custom-other'], 'First Year', 'Advanced', ['TSBIE Inter', 'JEE/EAPCET'],
    'Row and column pictures of AX = B linear systems.', ['Write equations as AX = B.', 'Solve via elimination or A⁻¹B when |A| ≠ 0.'], { nextResourceId: 'lec-mit-elim', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-mit-elim', 'QVKj3LADCnA', 'Elimination with Matrices (MIT 18.06)', 'MIT OpenCourseWare', MIT_URL, 'Mathematics', 'Matrices', 'Gaussian Elimination', ['ts-inter-mpc', 'in-cbse'], 'First Year', 'Advanced', ['TSBIE Inter', 'JEE/EAPCET'],
    'Systematic row operations and elimination matrices.', ['Row operations reduce A to upper triangular U.']),
  yt('lec-mit-la-1', 'ZK3O402wf1c', 'MIT 18.06 Linear Algebra Lecture 1', 'MIT OpenCourseWare', MIT_URL, 'Mathematics', 'Matrices', 'Linear Combinations & Systems', ['ts-inter-mpc', 'in-cbse'], 'First Year', 'Advanced', ['JEE/EAPCET'],
    'Foundational lecture on linear combinations and matrix equations.', ['Ax is a linear combination of the columns of A.']),
  yt('lec-3b1b-eigen', 'PFDu9oVAE-g', 'Eigenvectors and eigenvalues (Ch. 14)', '3Blue1Brown', B3_URL, 'Mathematics', 'Matrices', 'Eigenvalues (Extension)', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Advanced', ['JEE/EAPCET'],
    'Vectors whose direction remains unchanged under a linear transformation.', ['Av = λv; det(A − λI) = 0.']),

  // --- VECTORS ---
  yt('lec-3b1b-vectors', 'fNk_zzaMoSs', 'Vectors (Ch. 1, Essence of Linear Algebra)', '3Blue1Brown', B3_URL, 'Mathematics', 'Vectors', 'Vector Representation', ['ts-inter-mpc', 'in-cbse', 'global-ib'], 'First Year', 'Beginner', ['TSBIE Inter', 'CBSE Board', 'Foundational Math'],
    'Connects physics arrows, coordinate lists, and vector addition/scaling.', ['Vectors add component-wise.', 'Scalar multiplication scales magnitude.'], { nextResourceId: 'lec-3b1b-span' }),
  yt('lec-3b1b-span', 'k7RM-ot2NWY', 'Linear combinations, span, and basis vectors (Ch. 2)', '3Blue1Brown', B3_URL, 'Mathematics', 'Vectors', 'Span & Basis Vectors', ['ts-inter-mpc', 'in-cbse'], 'First Year', 'Intermediate', ['TSBIE Inter', 'JEE/EAPCET'],
    'Understanding î, ĵ, k̂ basis vectors and linear independence.', ['Any 3D vector is a₁î + a₂ĵ + a₃k̂.'], { nextResourceId: 'lec-3b1b-dot' }),
  yt('lec-3b1b-dot', 'LyGKycYT2v0', 'Dot products and duality (Ch. 9)', '3Blue1Brown', B3_URL, 'Mathematics', 'Vectors', 'Dot Product & Projections', ['ts-inter-mpc', 'in-cbse'], 'First Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'Geometric projection view and algebraic formula for a·b.', ['a·b = a₁b₁ + a₂b₂ + a₃b₃ = |a||b|cosθ.', 'a ⊥ b iff a·b = 0.']),

  // --- CALCULUS: DIFFERENTIATION & INTEGRATION ---
  yt('lec-3b1b-calc-1', 'WUvTyaaNkzM', 'The essence of calculus (Ch. 1)', '3Blue1Brown', B3_URL, 'Mathematics', 'Differentiation', 'Limits & Calculus Foundations', ['ts-inter-2-mpc', 'ts-inter-mpc', 'in-cbse'], 'Second Year', 'Beginner', ['TSBIE Inter', 'CBSE Board', 'Foundational Math'],
    'Intuitive visual foundation of calculus linking area and rate of change.', ['Calculus relates accumulation (integrals) and rate of change (derivatives).'], { nextResourceId: 'lec-3b1b-calc-2' }),
  yt('lec-3b1b-calc-2', '9vKqVkMQHKk', 'The paradox of the derivative (Ch. 2)', '3Blue1Brown', B3_URL, 'Mathematics', 'Differentiation', 'Instantaneous Rate of Change', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Beginner', ['TSBIE Inter', 'CBSE Board'],
    'How limits resolve instantaneous velocity and tangent slope.', ['f′(x) = lim(h→0) [f(x+h) − f(x)] / h.'], { nextResourceId: 'lec-3b1b-calc-3' }),
  yt('lec-3b1b-calc-3', 'S0_qX4VJhMQ', 'Derivative formulas through geometry (Ch. 3)', '3Blue1Brown', B3_URL, 'Mathematics', 'Differentiation', 'Power Rule & Trig Derivatives', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board'],
    'Geometric derivations of d/dx(xⁿ) and d/dx(sin x).', ['d/dx(xⁿ) = n·xⁿ⁻¹.', 'd/dx(sin x) = cos x.'], { nextResourceId: 'lec-3b1b-calc-4' }),
  yt('lec-3b1b-calc-4', 'YG15m2VwSjA', 'Visualizing the chain rule and product rule (Ch. 4)', '3Blue1Brown', B3_URL, 'Mathematics', 'Differentiation', 'Product Rule & Chain Rule', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'Clear visual proofs of (uv)′ = u′v + uv′ and chain rule f′(g(x))g′(x).', ['Product rule: (uv)′ = u′v + uv′.', 'Chain rule: dy/dx = (dy/du)(du/dx).'], { nextResourceId: 'lec-3b1b-calc-5' }),
  yt('lec-3b1b-calc-5', 'm2MIpDrF7Es', "What's so special about Euler's number e? (Ch. 5)", '3Blue1Brown', B3_URL, 'Mathematics', 'Differentiation', 'Exponential Derivatives', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board'],
    'Why d/dx(eˣ) = eˣ and natural logarithms.', ['d/dx(eˣ) = eˣ.', 'd/dx(ln x) = 1/x.'], { nextResourceId: 'lec-3b1b-calc-8' }),
  yt('lec-3b1b-calc-8', 'rfG8ce4nNh0', 'Integration and the fundamental theorem of calculus (Ch. 8)', '3Blue1Brown', B3_URL, 'Mathematics', 'Integration', 'Definite Integrals & FTC', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'Connecting antiderivatives to area under curves.', ['∫ₐᵇ f(x) dx = F(b) − F(a) where F′ = f.']),

  // --- ALGEBRA, QUADRATICS & TRIGONOMETRY (Telangana SSC + CBSE 9-12) ---
  yt('lec-ma-algebra', 'NybHckSEQBI', 'Algebra Basics: What Is Algebra?', 'mathantics', MA_URL, 'Mathematics', 'Algebra & Linear Equations', 'Variables & Expressions', ['ts-ssc', 'in-cbse'], 'Class 10', 'Beginner', ['Telangana SSC', 'Foundational Math'],
    'Foundational introduction to variables and algebraic equations.', ['Variables stand for unknown numbers.'], { nextResourceId: 'lec-ma-equations', educationLevel: 'Secondary (Class 9–10 / SSC)' }),
  yt('lec-ma-equations', 'l3XzepN03KQ', 'Algebra Basics: Solving Basic Equations Part 1', 'mathantics', MA_URL, 'Mathematics', 'Algebra & Linear Equations', 'Solving Linear Equations', ['ts-ssc', 'in-cbse'], 'Class 10', 'Beginner', ['Telangana SSC', 'Foundational Math'],
    'Balancing linear equations using inverse operations.', ['Apply the same operation to both sides to isolate x.'], { educationLevel: 'Secondary (Class 9–10 / SSC)' }),
  yt('lec-ssc-quadratics', 'i7idZfS8t8w', 'How to use the quadratic formula', 'Khan Academy', KA_URL, 'Mathematics', 'Quadratic Equations', 'Quadratic Formula & Discriminant', ['ts-ssc', 'in-cbse'], 'Class 10', 'Beginner', ['Telangana SSC', 'CBSE Board', 'Foundational Math'],
    'Solving ax² + bx + c = 0 with the quadratic formula and interpreting Δ = b² − 4ac.', ['x = (−b ± √(b² − 4ac)) / (2a).', 'Δ > 0 two real roots; Δ = 0 equal roots.'], { educationLevel: 'Secondary (Class 9–10 / SSC)' }),
  yt('lec-ka-trig-basic', 'F21S9Wpi0y8', 'Basic Trigonometry', 'Khan Academy', KA_URL, 'Mathematics', 'Trigonometry', 'SOH-CAH-TOA & Right Triangles', ['ts-ssc', 'ts-inter-mpc', 'in-cbse'], 'Class 10', 'Beginner', ['Telangana SSC', 'CBSE Board', 'Foundational Math'],
    'Defines sine, cosine, and tangent ratios on right-angled triangles.', ['sin = Opp/Hyp, cos = Adj/Hyp, tan = Opp/Adj.'], { nextResourceId: 'lec-oct-trig', educationLevel: 'Secondary (Class 9–10 / SSC)' }),
  yt('lec-oct-trig', 'PUB0TaZ7bhA', 'Trigonometry For Beginners!', 'The Organic Chemistry Tutor', OCT_URL, 'Mathematics', 'Trigonometry', 'Trig Ratios & Identities', ['ts-ssc', 'ts-inter-mpc', 'in-cbse'], 'First Year', 'Intermediate', ['Telangana SSC', 'TSBIE Inter', 'CBSE Board'],
    'Worked examples covering trig ratios, special angles, and basic identities.', ['sin²θ + cos²θ = 1.', 'Verify quadrant signs using ASTC.']),

  // --- PHYSICS ---
  yt('lec-physics-kinematics', 'ZM8ECpBuQYE', 'Motion in a Straight Line: Crash Course Physics #1', 'CrashCourse', CC_URL, 'Physics', 'Kinematics', '1D Motion & Equations', ['ts-inter-mpc', 'in-cbse', 'ts-ssc', 'global-ib'], 'First Year', 'Beginner', ['TSBIE Inter', 'Telangana SSC', 'CBSE Board'],
    'Displacement, velocity, acceleration, and kinematic equations.', ['v = u + at, s = ut + ½at², v² = u² + 2as.'], { nextResourceId: 'lec-phys-newton' }),
  yt('lec-phys-newton', 'kKKM8Y-u7ds', "Newton's Laws: Crash Course Physics #5", 'CrashCourse', CC_URL, 'Physics', 'Laws of Motion', "Newton's Three Laws & Free-Body Diagrams", ['ts-inter-mpc', 'in-cbse', 'ts-ssc'], 'First Year', 'Beginner', ['TSBIE Inter', 'Telangana SSC', 'CBSE Board'],
    'Inertia, F = ma, action-reaction pairs, and free-body diagrams.', ['F_net = m·a (SI: Newtons).', 'Action and reaction act on different bodies.'], { nextResourceId: 'lec-phys-wep' }),
  yt('lec-phys-wep', 'w4QFJb9a8vo', 'Work, Energy, and Power: Crash Course Physics #9', 'CrashCourse', CC_URL, 'Physics', 'Work, Energy and Power', 'Work-Energy Theorem & Power', ['ts-inter-mpc', 'in-cbse', 'ts-ssc'], 'First Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board'],
    'Mechanical work W = Fd cosθ, kinetic & potential energy, and power P = W/t.', ['KE = ½mv², PE = mgh.', 'Power measured in Watts (J/s).']),

  // --- CHEMISTRY ---
  yt('lec-chem-nucleus', 'FSyAehMdpyI', 'The Nucleus: Crash Course Chemistry #1', 'CrashCourse', CC_URL, 'Chemistry', 'Atomic Structure', 'Protons, Neutrons & Isotopes', ['ts-inter-mpc', 'in-cbse', 'ts-ssc'], 'First Year', 'Beginner', ['TSBIE Inter', 'Telangana SSC', 'CBSE Board'],
    'Atomic number, mass number, isotopes, and subatomic structure.', ['Atomic number Z = protons; mass number A = protons + neutrons.'], { nextResourceId: 'lec-chem-periodic' }),
  yt('lec-chem-periodic', '0RRVV4Diomg', 'The Periodic Table: Crash Course Chemistry #4', 'CrashCourse', CC_URL, 'Chemistry', 'Periodic Classification', 'Periodic Law & Groups', ['ts-inter-mpc', 'in-cbse', 'ts-ssc'], 'First Year', 'Beginner', ['TSBIE Inter', 'Telangana SSC', 'CBSE Board'],
    'How Mendeleev and modern atomic number organize periodic trends.', ['Elements in the same group share valence electron counts.'], { nextResourceId: 'lec-chem-bonding' }),
  yt('lec-chem-bonding', 'QXT4OVM4vXI', 'Atomic Hook-Ups - Types of Chemical Bonds: Crash Course Chemistry #22', 'CrashCourse', CC_URL, 'Chemistry', 'Chemical Bonding', 'Ionic & Covalent Bonds', ['ts-inter-mpc', 'in-cbse', 'ts-ssc', 'global-ib'], 'First Year', 'Beginner', ['TSBIE Inter', 'CBSE Board'],
    'Electronegativity differences explaining ionic vs covalent bonding.', ['Large ΔEN → ionic transfer; small ΔEN → covalent sharing.'], { nextResourceId: 'lec-chem-acidbase' }),
  yt('lec-chem-acidbase', 'ANi709MYnWg', 'Acid-Base Reactions in Solution: Crash Course Chemistry #8', 'CrashCourse', CC_URL, 'Chemistry', 'Acids, Bases and Salts', 'Neutralization & pH', ['ts-ssc', 'ts-inter-mpc', 'in-cbse'], 'Class 10', 'Intermediate', ['Telangana SSC', 'TSBIE Inter', 'CBSE Board'],
    'Proton transfer (Brønsted-Lowry), neutralization, and pH scale.', ['Acid + Base → Salt + Water.', 'pH = −log₁₀[H⁺].']),
  yt('lec-oct-chem-intro', 'bka20Q9TN6M', 'Intro to Chemistry, Basic Concepts - Periodic Table, Elements, Metric Units', 'The Organic Chemistry Tutor', OCT_URL, 'Chemistry', 'Atomic Structure', 'Metric Units & Core Concepts', ['ts-inter-mpc', 'in-cbse'], 'First Year', 'Beginner', ['TSBIE Inter', 'CBSE Board'],
    'Broad review of elements, metric conversions, and foundational chemistry.', ['Master SI units and mole conversions early.']),
  yt('lec-chem-org-intro', 'bSMx0NS0XfY', 'Crash Course Organic Chemistry Preview', 'CrashCourse', CC_URL, 'Chemistry', 'Organic Chemistry Fundamentals', 'Carbon Bonding & Scope', ['ts-inter-2-mpc', 'in-cbse'], 'Second Year', 'Beginner', ['TSBIE Inter', 'CBSE Board'],
    'Introduction to carbon-based molecules and organic reaction families.', ['Carbon forms 4 covalent bonds (tetravalency).']),

  // --- COMPUTER SCIENCE ---
  yt('lec-cs-algo', 'rL8X2mlNHPM', 'Intro to Algorithms: Crash Course Computer Science #13', 'CrashCourse', CC_URL, 'Computer Science', 'Algorithms', 'Sorting & Search Complexity', ['in-cbse', 'global-ib'], 'Class 11–12', 'Beginner', ['CBSE Board'],
    'Foundational sorting and graph search algorithms with Big-O intuition.', ['Compare O(n²) vs O(n log n) sorting algorithms.']),

  // --- HINDI OFFICIAL LECTURES (Live-verified HTTP 200 via YouTube oEmbed on 2026-12-28) ---
  yt('lec-hi-matrices-intro', '7i0rxZYRS2o', 'Introduction to Matrices [Hindi] | Grade 12 Maths', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Mathematics', 'Matrices', 'Order & Notation (Hindi)', ['ts-inter-mpc', 'in-cbse', 'in-jee'], 'First Year / Class 12', 'Beginner', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET'],
    'Official Khan Academy India Hindi introduction to matrices, rows, columns, and element indexing.', ['आव्यूह (Matrix) का क्रम m × n होता है।'], { language: 'Hindi', relatedJourneyHref: '/learn/matrices', nextResourceId: 'lec-hi-matrices-types' }),
  yt('lec-hi-matrices-types', '1o_XKrAMWCs', 'Types of Matrices [Hindi] | Class 12 Mathematics', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Mathematics', 'Matrices', 'Types of Matrices (Hindi)', ['ts-inter-mpc', 'in-cbse', 'in-jee'], 'First Year / Class 12', 'Beginner', ['TSBIE Inter', 'CBSE Board'],
    'Explains row, column, square, diagonal, scalar, and identity matrices in Hindi.', ['वर्ग आव्यूह में पंक्तियाँ और स्तंभ बराबर होते हैं।'], { language: 'Hindi', relatedJourneyHref: '/learn/matrices', nextResourceId: 'lec-hi-matrices-eq' }),
  yt('lec-hi-matrices-eq', '_-AopFfkHRY', 'Equality of Matrices [Hindi] | Class 12 Mathematics', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Mathematics', 'Matrices', 'Equality of Matrices (Hindi)', ['ts-inter-mpc', 'in-cbse'], 'First Year / Class 12', 'Intermediate', ['TSBIE Inter', 'CBSE Board'],
    'Solving for unknown entries using equality of corresponding matrix elements in Hindi.', ['दो आव्यूह बराबर हैं यदि उनका क्रम और संगत अवयव समान हों।'], { language: 'Hindi', relatedJourneyHref: '/learn/matrices' }),
  yt('lec-hi-quad-factor', '0ZODKVDAdoE', 'Solve Quadratic (a≠1) by Factoring [Hindi]', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Mathematics', 'Quadratic Equations', 'Factoring Quadratics (Hindi)', ['ts-ssc', 'ts-inter-mpc', 'in-cbse'], 'Class 10 / Inter 1st Year', 'Beginner', ['Telangana SSC', 'CBSE Board'],
    'Middle-term splitting and factoring quadratics when leading coefficient a ≠ 1 in Hindi.', ['ax² + bx + c में मध्य पद को गुणनखंड द्वारा तोड़ें।'], { language: 'Hindi', relatedJourneyHref: '/learn/quadratics', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-hi-quad-structure', 'vSjXtDy71co', 'Solving Quadratics Using Structure [Hindi]', 'Khan Academy India', KA_HI_URL, 'Mathematics', 'Quadratic Equations', 'Quadratic Structure (Hindi)', ['ts-ssc', 'ts-inter-mpc', 'in-cbse', 'in-jee'], 'Class 10 / Inter 1st Year', 'Intermediate', ['Telangana SSC', 'CBSE Board', 'JEE/EAPCET'],
    'Recognizing algebraic structure and substitution patterns in quadratic equations (Hindi).', ['समान व्यंजक को एक चर मानकर द्विघात समीकरण सरल करें।'], { language: 'Hindi', relatedJourneyHref: '/learn/quadratics' }),
  yt('lec-hi-kinematics', 'YzloIH1JQ3M', 'Choosing Kinematic Equations [Hindi]', 'Khan Academy India', KA_HI_URL, 'Physics', 'Kinematics', 'Selecting SUVAT Equations (Hindi)', ['ts-inter-mpc', 'in-cbse', 'in-jee', 'in-neet'], 'Class 11 / Inter 1st Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'JEE/EAPCET', 'NEET UG'],
    'How to select the right constant-acceleration kinematic equation from given quantities in Hindi.', ['दिए गए और अज्ञात चर के आधार पर v = u + at या s = ut + ½at² चुनें।'], { language: 'Hindi', relatedJourneyHref: '/learn/kinematics' }),
  yt('lec-hi-chem-mole-fraction', '0D0fRNESUJg', 'Mole Fraction & Concentration Terms [Hindi]', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Chemistry', 'Stoichiometry & Moles', 'Mole Fraction & Concentration (Hindi)', ['ts-inter-mpc', 'in-cbse', 'in-jee', 'in-neet'], 'Class 11 / Inter 1st Year', 'Intermediate', ['TSBIE Inter', 'CBSE Board', 'NEET UG'],
    'Explains mole fraction and its relationship with molarity and molality in Hindi.', ['मोल अंश = घटक के मोल / कुल मोल।'], { language: 'Hindi', relatedJourneyHref: '/learn/stoichiometry' }),
  yt('lec-hi-chem-molarity', 'owYlgn6qAw8', 'Strength & Molarity [Hindi] | Basic Concepts of Chemistry', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Chemistry', 'Stoichiometry & Moles', 'Molarity & Solution Strength (Hindi)', ['ts-inter-mpc', 'in-cbse', 'in-jee', 'in-neet'], 'Class 11 / Inter 1st Year', 'Beginner', ['TSBIE Inter', 'CBSE Board', 'NEET UG'],
    'Step-by-step Hindi explanation of molarity (mol/L) and solution strength calculations.', ['मोलरता (M) = विलेय के मोल / विलयन का आयतन (लीटर में)।'], { language: 'Hindi', relatedJourneyHref: '/learn/stoichiometry' }),
  yt('lec-hi-chem-neutralization', 'aTzjyfWPFrE', 'Acid-Base Neutralization Reaction [Hindi]', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Chemistry', 'Acids, Bases and Salts', 'Neutralization Reactions (Hindi)', ['ts-ssc', 'in-cbse'], 'Class 10', 'Beginner', ['Telangana SSC', 'CBSE Board'],
    'How acids and bases react to form salt and water explained clearly in Hindi.', ['अम्ल + क्षार → लवण + जल।'], { language: 'Hindi', relatedJourneyHref: '/learn/stoichiometry', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-hi-chem-strong-weak', '7CkIlgbUzSw', 'Strong and Weak Acids & Bases [Hindi]', 'Khan Academy India - Hindi medium', KA_HI_URL, 'Chemistry', 'Acids, Bases and Salts', 'Strong vs Weak Acids & Bases (Hindi)', ['ts-ssc', 'ts-inter-mpc', 'in-cbse', 'in-neet'], 'Class 10 / 11', 'Intermediate', ['Telangana SSC', 'CBSE Board', 'NEET UG'],
    'Distinguishes complete vs partial ionization of strong and weak acids/bases in Hindi.', ['प्रबल अम्ल जल में पूर्णतः आयनित होते हैं।'], { language: 'Hindi', relatedJourneyHref: '/learn/stoichiometry', educationLevel: 'Secondary (Class 9–10)' }),

  // --- TELUGU OFFICIAL LECTURES (Live-verified HTTP 200 via YouTube oEmbed on 2026-12-28) ---
  yt('lec-te-bio-cell-membrane', 'IfYWT0RmmWE', 'Structure of Cell Membrane [Telugu] | Cell Structure & Function', 'Khan Academy India Telugu', KA_TE_URL, 'Biology', 'Cell Biology', 'Plasma Membrane Structure (Telugu)', ['ts-ssc', 'ts-inter-bipc', 'in-cbse', 'in-neet'], 'Class 9–11 / BiPC', 'Beginner', ['Telangana SSC', 'TSBIE BiPC', 'NEET UG'],
    'Official Khan Academy Telugu lesson on plasma membrane structure and selective permeability.', ['ప్లాస్మా పొర ఎంపిక చేసిన పదార్థాలను మాత్రమే లోపలికి అనుమతిస్తుంది.'], { language: 'Telugu', relatedJourneyHref: '/learn/cell-biology', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-te-bio-mitochondria', 'WK7he2fxoEk', 'Mitochondria and Plastids [Telugu] | Cell Structure & Function', 'Khan Academy India Telugu', KA_TE_URL, 'Biology', 'Cell Biology', 'Mitochondria & Plastids (Telugu)', ['ts-ssc', 'ts-inter-bipc', 'in-cbse', 'in-neet'], 'Class 9–11 / BiPC', 'Intermediate', ['Telangana SSC', 'TSBIE BiPC', 'NEET UG'],
    'Explains semi-autonomous organelles (mitochondria and chloroplasts/plastids) in Telugu.', ['మైటోకాండ్రియా ATP శక్తిని ఉత్పత్తి చేస్తుంది.'], { language: 'Telugu', relatedJourneyHref: '/learn/cell-biology', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-te-bio-cell-cycle', 'coR1C-jACwM', 'Cell Cycle [Telugu] | Reproduction & Cell Division', 'Khan Academy India Telugu', KA_TE_URL, 'Biology', 'Cell Biology', 'Cell Cycle & Mitosis (Telugu)', ['ts-ssc', 'ts-inter-bipc', 'in-cbse', 'in-neet'], 'Class 10–11 / BiPC', 'Intermediate', ['Telangana SSC', 'TSBIE BiPC', 'NEET UG'],
    'Walks through interphase (G1, S, G2) and M-phase of the eukaryotic cell cycle in Telugu.', ['కణ చక్రం దశలు: G1 → S → G2 → M.'], { language: 'Telugu', relatedJourneyHref: '/learn/cell-biology', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-te-trig-intro', 'PN_8dEKn0LE', 'Intro to Trigonometric Ratios [Telugu] | Class 10 Maths', 'Khan Academy India Telugu', KA_TE_URL, 'Mathematics', 'Trigonometry', 'Trigonometric Ratios (Telugu)', ['ts-ssc', 'ts-inter-mpc', 'in-cbse'], 'Class 10 / Inter 1st Year', 'Beginner', ['Telangana SSC', 'TSBIE Inter'],
    'Introduces sin, cos, and tan in right-angled triangles clearly in Telugu.', ['sin θ = ఎదుటి భుజం / కర్ణం, cos θ = ఆసన్న భుజం / కర్ణం.'], { language: 'Telugu', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-te-trig-triangles', 'uLLivC8wYWA', 'Trigonometric Ratios in Right Triangles [Telugu]', 'Khan Academy India Telugu', KA_TE_URL, 'Mathematics', 'Trigonometry', 'Right Triangle Ratios (Telugu)', ['ts-ssc', 'ts-inter-mpc', 'in-cbse'], 'Class 10 / Inter 1st Year', 'Intermediate', ['Telangana SSC', 'TSBIE Inter'],
    'Worked examples computing trig ratios in right triangles in Telugu.', ['లంబకోణ త్రిభుజంలో పైథాగరస్ సిద్ధాంతం ద్వారా భుజాలను కనుగొనండి.'], { language: 'Telugu', educationLevel: 'Secondary (Class 9–10)' }),
  yt('lec-te-trig-heights', '0RkrK6FISuM', 'Intro to Heights and Distances [Telugu]', 'Khan Academy India Telugu', KA_TE_URL, 'Mathematics', 'Trigonometry', 'Heights & Distances (Telugu)', ['ts-ssc', 'in-cbse'], 'Class 10', 'Intermediate', ['Telangana SSC', 'CBSE Board'],
    'Applications of trigonometry: angle of elevation and angle of depression in Telugu.', ['ఊర్ధ్వ కోణం మరియు నిమ్న కోణం సమస్యలను tan θ తో సాధించండి.'], { language: 'Telugu', educationLevel: 'Secondary (Class 9–10)' }),

  // --- ENGLISH BIOLOGY OFFICIAL LECTURES (CrashCourse Biology, live-verified HTTP 200 on 2026-12-28) ---
  yt('lec-bio-photosynthesis', '-ZRsLhaukn8', 'Photosynthesis: The Original Solar Power (Crash Course Biology #28)', 'CrashCourse', CC_URL, 'Biology', 'Cell Biology', 'Photosynthesis & Chloroplasts', ['ts-inter-bipc', 'in-cbse', 'in-neet', 'global-ib'], 'Class 11 / BiPC', 'Intermediate', ['TSBIE BiPC', 'CBSE Board', 'NEET UG'],
    'Light-dependent reactions and Calvin cycle inside chloroplasts.', ['6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂.'], { relatedJourneyHref: '/learn/cell-biology' }),
  yt('lec-bio-mitosis-cycle', 'skPOXcVvS5c', 'Mitosis & the Cell Cycle (Crash Course Biology #29)', 'CrashCourse', CC_URL, 'Biology', 'Cell Biology', 'Mitosis & Cell Cycle', ['ts-inter-bipc', 'in-cbse', 'in-neet', 'global-ib'], 'Class 11 / BiPC', 'Intermediate', ['TSBIE BiPC', 'CBSE Board', 'NEET UG'],
    'Covers checkpoints, S-phase DNA replication, and mitotic chromosome separation.', ['Mitosis preserves chromosome count (2n → 2n).'], { relatedJourneyHref: '/learn/cell-biology' }),
  yt('lec-bio-mitosis-classic', 'L0k-enzoeOM', 'Mitosis: Splitting Up is Complicated (Crash Course Biology #12)', 'CrashCourse', CC_URL, 'Biology', 'Cell Biology', 'Phases of Mitosis (PMAT)', ['ts-ssc', 'ts-inter-bipc', 'in-cbse', 'in-neet'], 'Class 10–11 / BiPC', 'Beginner', ['Telangana SSC', 'NEET UG'],
    'Step-by-step walkthrough of Prophase, Metaphase, Anaphase, and Telophase.', ['PMAT: Prophase → Metaphase → Anaphase → Telophase.'], { relatedJourneyHref: '/learn/cell-biology' }),
  yt('lec-bio-dna-replication', '4YNDB_zSzfE', 'DNA Structure & Replication (Crash Course Biology #33)', 'CrashCourse', CC_URL, 'Biology', 'Genetics & DNA', 'DNA Structure & Replication', ['ts-inter-bipc', 'in-cbse', 'in-neet', 'global-ib'], 'Class 12 / BiPC', 'Advanced', ['TSBIE BiPC', 'CBSE Board', 'NEET UG'],
    'Antiparallel double helix, base pairing (A-T, G-C), and semi-conservative replication.', ['DNA polymerase synthesizes 5′ → 3′ continuously on the leading strand.'], { relatedJourneyHref: '/learn/cell-biology' }),

  // --- HONEST TEXT-ONLY / UNAVAILABLE VIDEO RESOURCES ---
  {
    id: 'lec-tsbie-trig-pending',
    title: 'Trigonometric Ratios & Transformations (Text Study Guide)',
    officialUrl: 'https://ncert.nic.in/textbook.php',
    youtubeId: null,
    provider: 'Lyceum Reviewed Notes',
    educator: 'Lyceum Reviewed Notes',
    educatorProfileUrl: '',
    language: 'English',
    subject: 'Mathematics',
    chapter: 'Trigonometric Ratios',
    topic: 'Compound Angles & Identities',
    curriculumMappings: ['ts-inter-mpc'],
    gradeOrYear: 'First Year',
    educationLevel: 'Higher Secondary / Intermediate (Class 11–12)',
    difficulty: 'Intermediate',
    examTypes: ['TSBIE Inter'],
    verificationStatus: 'text_only',
    embedAvailability: 'unavailable',
    playbackConfirmed: false,
    lastVerifiedDate: VERIFIED_DATE,
    playbackMethod: 'text_guide',
    transcriptAvailable: false,
    description:
      'No verified video lecture is currently attached for this chapter; use the reviewed formula outline and official textbook reference.',
    lowBandwidthOutline: [
      'sin(A ± B) = sin A cos B ± cos A sin B',
      'cos(A ± B) = cos A cos B ∓ sin A sin B',
      'tan(A + B) = (tan A + tan B) / (1 − tan A tan B)',
    ],
  },
  {
    id: 'lec-tsbie-gravitation-text',
    title: 'Gravitation & Orbital Velocity (Text Study Guide)',
    officialUrl: 'https://ncert.nic.in/textbook.php',
    youtubeId: null,
    provider: 'Lyceum Reviewed Notes',
    educator: 'Lyceum Reviewed Notes',
    educatorProfileUrl: '',
    language: 'English',
    subject: 'Physics',
    chapter: 'Gravitation',
    topic: 'Universal Law of Gravitation & Escape Velocity',
    curriculumMappings: ['ts-inter-mpc', 'in-cbse'],
    gradeOrYear: 'First Year',
    educationLevel: 'Higher Secondary / Intermediate (Class 11–12)',
    difficulty: 'Intermediate',
    examTypes: ['TSBIE Inter', 'CBSE Board'],
    verificationStatus: 'text_only',
    embedAvailability: 'unavailable',
    playbackConfirmed: false,
    lastVerifiedDate: VERIFIED_DATE,
    playbackMethod: 'text_guide',
    transcriptAvailable: false,
    description:
      'Reviewed text guide while verified Telugu/English video coverage for Gravitation is being curated.',
    lowBandwidthOutline: [
      'F = G·m₁m₂ / r², where G = 6.674 × 10⁻¹¹ N·m²/kg².',
      'Escape velocity: v_e = √(2GM / R) = √(2gR).',
    ],
  },
];

export function detectDuplicateResources(records: ResourceRecord[] = RESOURCE_REGISTRY): {
  duplicateIds: string[];
  duplicateUrls: string[];
} {
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();
  const duplicateIds: string[] = [];
  const duplicateUrls: string[] = [];

  for (const r of records) {
    if (seenIds.has(r.id)) duplicateIds.push(r.id);
    seenIds.add(r.id);
    if (r.youtubeId) {
      if (seenUrls.has(r.officialUrl)) duplicateUrls.push(r.officialUrl);
      seenUrls.add(r.officialUrl);
    }
  }
  return { duplicateIds, duplicateUrls };
}

export function validateResourceRegistry(records: ResourceRecord[] = RESOURCE_REGISTRY): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const dups = detectDuplicateResources(records);
  if (dups.duplicateIds.length) errors.push(`Duplicate IDs: ${dups.duplicateIds.join(', ')}`);
  if (dups.duplicateUrls.length) errors.push(`Duplicate video URLs: ${dups.duplicateUrls.join(', ')}`);
  for (const r of records) {
    if (!r.id || !r.title || !r.officialUrl || !r.educator || !r.subject || !r.chapter) {
      errors.push(`Missing required fields in ${r.id || 'unknown'}`);
    }
    if (r.playbackMethod === 'youtube_embed' && !r.youtubeId) {
      errors.push(`Resource ${r.id} declares youtube_embed without youtubeId`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function getVerifiedEducatorProfiles(records: ResourceRecord[] = RESOURCE_REGISTRY) {
  const map = new Map<string, { educator: string; profileUrl: string; subjects: Set<string>; resourceCount: number }>();
  for (const r of records) {
    const existing = map.get(r.educator) || {
      educator: r.educator,
      profileUrl: r.educatorProfileUrl,
      subjects: new Set<string>(),
      resourceCount: 0,
    };
    existing.subjects.add(r.subject);
    existing.resourceCount += 1;
    map.set(r.educator, existing);
  }
  return Array.from(map.values()).map(v => ({
    educator: v.educator,
    profileUrl: v.profileUrl,
    subjects: Array.from(v.subjects),
    resourceCount: v.resourceCount,
  }));
}
