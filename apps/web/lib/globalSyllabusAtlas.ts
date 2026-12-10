export type WorldRegion =
  | 'All World'
  | 'South Asia'
  | 'Europe'
  | 'Americas'
  | 'Asia-Pacific'
  | 'Middle East & Africa'
  | 'Global Boards';

export interface ChapterBreakdown {
  id: string;
  chapterNo: string;
  title: string;
  weightagePct: number;
  estHours: number;
  difficulty: 'Foundation' | 'Core' | 'Advanced';
  pastPaperFreq: 'Very High' | 'High' | 'Core';
  summary: string;
  keyConcepts: string[];
  keyFormulas: string[];
  workedExample: {
    problem: string;
    solutionSteps: string[];
    finalAnswer: string;
  };
  examTraps: string[];
}

export interface TextbookSyllabus {
  id: string;
  subject: string;
  bookTitle: string;
  publisher: string;
  gradeRange: string;
  chapters: ChapterBreakdown[];
}

export interface CountryBoardCurriculum {
  id: string;
  country: string;
  countryCode: string;
  region: Exclude<WorldRegion, 'All World'>;
  boardName: string;
  officialExam: string;
  grades: string;
  languages: string[];
  overview: string;
  nextExamWindow: string;
  textbooks: TextbookSyllabus[];
}

function buildCorePhysicsChapters(prefix: string, bookLabel: string): ChapterBreakdown[] {
  return [
    {
      id: `${prefix}-phy-1`,
      chapterNo: 'Ch. 01',
      title: 'Kinematics, Motion in a Plane & Projectile Dynamics',
      weightagePct: 12,
      estHours: 6,
      difficulty: 'Core',
      pastPaperFreq: 'Very High',
      summary: `Covers displacement-velocity-acceleration calculus relationships, vector decomposition, relative velocity, and parabolic projectile trajectories as structured in ${bookLabel}.`,
      keyConcepts: [
        'Instantaneous velocity v = dx/dt and acceleration a = dv/dt from position-time graphs',
        'Equations of uniformly accelerated motion in 1D and independent orthogonal 2D components',
        'Projectile time of flight, maximum height, horizontal range, and complementary launch angles',
        'Relative motion across moving reference frames (river-boat and wind-aircraft vectors)',
      ],
      keyFormulas: [
        'v = u + at,  s = ut + 1/2 a t^2,  v^2 = u^2 + 2as',
        'T = (2 u sin theta) / g',
        'H_max = (u^2 sin^2 theta) / (2g)',
        'R = (u^2 sin 2theta) / g',
      ],
      workedExample: {
        problem: 'A projectile is launched at 40 m/s at 30 degrees above horizontal (take g = 10 m/s^2). Find Time of Flight, Maximum Height, and Horizontal Range.',
        solutionSteps: [
          'Resolve initial velocity: u_x = 40 cos(30) = 34.64 m/s, u_y = 40 sin(30) = 20 m/s.',
          'Time of flight T = 2 u_y / g = (2 * 20) / 10 = 4.0 s.',
          'Max height H = u_y^2 / (2g) = 400 / 20 = 20 m.',
          'Range R = u_x * T = 34.64 * 4.0 = 138.56 m.',
        ],
        finalAnswer: 'T = 4.0 s, H_max = 20 m, R = 138.6 m',
      },
      examTraps: [
        'Forgetting that horizontal acceleration a_x = 0 while vertical acceleration a_y = -g throughout flight.',
        'Confusing velocity at peak height (v_y = 0, but v_x = u cos theta != 0).',
      ],
    },
    {
      id: `${prefix}-phy-2`,
      chapterNo: 'Ch. 02',
      title: 'Newton Laws of Motion, Friction & Circular Mechanics',
      weightagePct: 14,
      estHours: 7,
      difficulty: 'Core',
      pastPaperFreq: 'Very High',
      summary: `Systematic free-body diagrams, equilibrium of concurrent forces, static vs kinetic friction, pulleys, and banked circular roads from ${bookLabel}.`,
      keyConcepts: [
        'Newton First Law (inertia), Second Law (F_net = dp/dt = ma), and Third Law action-reaction pairs',
        'Free Body Diagram (FBD) isolation for connected blocks, strings, and wedge systems',
        'Self-adjusting static friction f_s <= mu_s N versus constant kinetic friction f_k = mu_k N',
        'Centripetal force F_c = mv^2/r and banking angle tan(theta) = v^2 / (rg)',
      ],
      keyFormulas: [
        'F_net = dP/dt = m * a',
        'f_s,max = mu_s * N,  f_k = mu_k * N',
        'a_c = v^2 / r = omega^2 * r',
        'v_safe = sqrt(r * g * tan(theta))',
      ],
      workedExample: {
        problem: 'A 5 kg block rests on a rough horizontal table (mu_k = 0.2) pulled by a horizontal 25 N force (g = 10 m/s^2). Compute its acceleration.',
        solutionSteps: [
          'Normal force on flat surface: N = mg = 5 * 10 = 50 N.',
          'Kinetic friction resisting motion: f_k = mu_k * N = 0.2 * 50 = 10 N.',
          'Net horizontal force: F_net = 25 - 10 = 15 N.',
          'Acceleration: a = F_net / m = 15 / 5 = 3.0 m/s^2.',
        ],
        finalAnswer: 'a = 3.0 m/s^2 in the direction of the applied force',
      },
      examTraps: [
        'Assuming Normal force always equals mg on an inclined plane (it equals mg cos theta!).',
        'Applying f_s,max when the applied force is actually smaller than maximum static friction.',
      ],
    },
    {
      id: `${prefix}-phy-3`,
      chapterNo: 'Ch. 03',
      title: 'Thermodynamics, Kinetic Theory & Entropy',
      weightagePct: 13,
      estHours: 6,
      difficulty: 'Advanced',
      pastPaperFreq: 'High',
      summary: `Thermal equilibrium, First and Second Laws of Thermodynamics, PV indicator diagrams, adiabatic/isothermal processes, and Carnot engine efficiency in ${bookLabel}.`,
      keyConcepts: [
        'Zeroth Law (temperature) and First Law energy conservation: dQ = dU + dW',
        'Work done in Isothermal (nRT ln(V2/V1)), Isobaric (P dV), Isochoric (0), and Adiabatic processes',
        'Mayer relation C_p - C_v = R and adiabatic index gamma = C_p / C_v',
        'Second Law, entropy increase dS >= 0, and reversible Carnot efficiency limit',
      ],
      keyFormulas: [
        'Delta Q = Delta U + W',
        'PV = nRT,  P V^gamma = const (adiabatic)',
        'eta_Carnot = 1 - (T_cold / T_hot)',
        'C_p - C_v = R',
      ],
      workedExample: {
        problem: 'A Carnot heat engine operates between a hot reservoir at 600 K and a cold sink at 300 K, absorbing 1200 J per cycle. Find efficiency and work output.',
        solutionSteps: [
          'Verify temperatures are already in Kelvin: T_hot = 600 K, T_cold = 300 K.',
          'Carnot efficiency: eta = 1 - (300 / 600) = 0.50 (50%).',
          'Useful work output per cycle: W = eta * Q_in = 0.50 * 1200 J = 600 J.',
        ],
        finalAnswer: 'Efficiency = 50%, Work Output = 600 J per cycle',
      },
      examTraps: [
        'Plugging Celsius instead of Kelvin into eta = 1 - T_c / T_h (guaranteed lost marks!).',
        'Sign convention mix-up: check whether textbook defines W as work done BY gas (+P dV) or ON gas.',
      ],
    },
    {
      id: `${prefix}-phy-4`,
      chapterNo: 'Ch. 04',
      title: 'Electromagnetism, Gauss Law & Electromagnetic Induction',
      weightagePct: 16,
      estHours: 8,
      difficulty: 'Advanced',
      pastPaperFreq: 'Very High',
      summary: `Electrostatic fields, Gauss theorem, Kirchhoff circuit laws, Biot-Savart magnetic fields, Faraday induction, Lenz law, and AC RLC resonance from ${bookLabel}.`,
      keyConcepts: [
        'Coulomb law, electric field lines, dipole torque, and Gauss flux law Phi = Q_enc / epsilon_0',
        'Kirchhoff Current (KCL) and Voltage (KVL) loop rules for multi-loop DC circuits',
        'Lorentz force F = q(E + v x B) and force on current-carrying conductors',
        'Faraday law of induced EMF, Lenz direction rule, self-inductance, and transformers',
      ],
      keyFormulas: [
        'E = k Q / r^2,  Phi_E = Q_enclosed / epsilon_0',
        'V = I R,  P = I^2 R = V^2 / R',
        'emf = - dPhi_B / dt',
        'f_resonance = 1 / (2 pi sqrt(L C))',
      ],
      workedExample: {
        problem: 'Magnetic flux through a 20-turn coil drops uniformly from 0.5 Wb to 0.1 Wb in 0.08 s. Calculate the magnitude of induced EMF.',
        solutionSteps: [
          'Change in flux: Delta Phi = 0.1 - 0.5 = -0.4 Wb.',
          'Rate of change: Delta Phi / Delta t = -0.4 / 0.08 = -5.0 Wb/s.',
          'Apply Faraday law for N = 20 turns: emf = -N (Delta Phi / Delta t) = -20 * (-5.0) = 100 V.',
        ],
        finalAnswer: 'Induced EMF = 100 V',
      },
      examTraps: [
        'Forgetting to multiply by the number of coil turns N in Faraday law.',
        'Using angle with the plane of the coil instead of angle with the area normal vector in Phi = B A cos(theta).',
      ],
    },
  ];
}

function buildCoreMathChapters(prefix: string, bookLabel: string): ChapterBreakdown[] {
  return [
    {
      id: `${prefix}-math-1`,
      chapterNo: 'Ch. 01',
      title: 'Functions, Quadratics, Sequences & Complex Numbers',
      weightagePct: 14,
      estHours: 6,
      difficulty: 'Foundation',
      pastPaperFreq: 'Very High',
      summary: `Domain-range analysis, inverse functions, quadratic discriminants, arithmetic/geometric progressions, and Argand complex algebra in ${bookLabel}.`,
      keyConcepts: [
        'Injective (one-to-one), surjective (onto), bijective functions and inverse composition',
        'Quadratic roots nature via discriminant D = b^2 - 4ac and Vieta sum/product relations',
        'Arithmetic & geometric series sums including infinite converging geometric series (|r| < 1)',
        'Complex conjugates, modulus-argument polar form, and De Moivre theorem',
      ],
      keyFormulas: [
        'x = (-b +/- sqrt(b^2 - 4ac)) / (2a)',
        'alpha + beta = -b/a,  alpha * beta = c/a',
        'S_inf = a / (1 - r)  for |r| < 1',
        'z = r (cos theta + i sin theta) = r e^(i theta)',
      ],
      workedExample: {
        problem: 'For 2x^2 - 7x + 3 = 0, determine the nature of roots, solve for x, and verify sum & product of roots.',
        solutionSteps: [
          'Compute discriminant: D = (-7)^2 - 4(2)(3) = 49 - 24 = 25 > 0 (two distinct real rational roots).',
          'Apply quadratic formula: x = (7 +/- 5) / 4 -> x = 3 or x = 1/2.',
          'Verify Vieta relations: sum = 3 + 0.5 = 3.5 = 7/2 = -b/a; product = 3 * 0.5 = 1.5 = 3/2 = c/a.',
        ],
        finalAnswer: 'x = 3 and x = 1/2 (distinct real roots)',
      },
      examTraps: [
        'Dividing both sides of an equation by x and silently losing the root x = 0.',
        'Forgetting domain restrictions when taking logarithms or square roots of composite functions.',
      ],
    },
    {
      id: `${prefix}-math-2`,
      chapterNo: 'Ch. 02',
      title: 'Differential Calculus: Limits, Continuity & Optimization',
      weightagePct: 18,
      estHours: 8,
      difficulty: 'Core',
      pastPaperFreq: 'Very High',
      summary: `Rigorous evaluation of limits, differentiability, chain/product/quotient rules, tangents, curve sketching, and maxima-minima optimization from ${bookLabel}.`,
      keyConcepts: [
        'Indeterminate forms (0/0, inf/inf), standard trigonometric limits, and L Hopital rule',
        'First-principles derivative f\'(x) = lim(h->0) [f(x+h) - f(x)] / h',
        'Chain rule for nested functions, implicit differentiation, and logarithmic differentiation',
        'First & second derivative tests for local extrema, inflection points, and real optimization',
      ],
      keyFormulas: [
        'd/dx (x^n) = n x^(n-1),  d/dx (e^x) = e^x,  d/dx (ln x) = 1/x',
        'd/dx [f(g(x))] = f\'(g(x)) * g\'(x)',
        'd/dx (u/v) = (v u\' - u v\') / v^2',
        'Critical point: f\'(c) = 0; Local Min if f\'\'(c) > 0, Local Max if f\'\'(c) < 0',
      ],
      workedExample: {
        problem: 'Find the local maximum and minimum values of f(x) = x^3 - 3x^2 - 9x + 5.',
        solutionSteps: [
          'Differentiate: f\'(x) = 3x^2 - 6x - 9 = 3(x - 3)(x + 1).',
          'Set f\'(x) = 0 -> critical points at x = -1 and x = 3.',
          'Second derivative: f\'\'(x) = 6x - 6. At x = -1, f\'\'(-1) = -12 < 0 (local max). At x = 3, f\'\'(3) = 12 > 0 (local min).',
          'Evaluate: f(-1) = 10 (max), f(3) = -22 (min).',
        ],
        finalAnswer: 'Local Max = 10 at x = -1; Local Min = -22 at x = 3',
      },
      examTraps: [
        'Forgetting the inner derivative g\'(x) when applying the Chain Rule.',
        'Omitting endpoint checks when finding absolute extrema on a closed interval [a, b].',
      ],
    },
    {
      id: `${prefix}-math-3`,
      chapterNo: 'Ch. 03',
      title: 'Integral Calculus, Area Under Curves & Differential Equations',
      weightagePct: 17,
      estHours: 8,
      difficulty: 'Advanced',
      pastPaperFreq: 'Very High',
      summary: `Antiderivatives, substitution, integration by parts, partial fractions, Fundamental Theorem of Calculus, and first-order ODEs in ${bookLabel}.`,
      keyConcepts: [
        'Indefinite integration techniques: u-substitution, integration by parts (ILATE), partial fractions',
        'Definite integrals as Riemann sum limits and symmetry shortcuts on [-a, a]',
        'Area bounded between curves using top-minus-bottom vertical strips',
        'Separable and linear first-order differential equations with integrating factors',
      ],
      keyFormulas: [
        'Integral u dv = u v - Integral v du',
        'Integral_a^b f(x) dx = F(b) - F(a)',
        'dy/dx + P(x)y = Q(x) -> IF = exp(Integral P(x) dx)',
      ],
      workedExample: {
        problem: 'Evaluate the definite integral of x * e^x from x = 0 to x = 1.',
        solutionSteps: [
          'Choose u = x (du = dx) and dv = e^x dx (v = e^x).',
          'Integration by parts: Integral x e^x dx = x e^x - Integral e^x dx = (x - 1)e^x.',
          'Apply limits [0, 1]: [(1 - 1)e^1] - [(0 - 1)e^0] = 0 - (-1) = 1.',
        ],
        finalAnswer: 'Exact definite integral = 1',
      },
      examTraps: [
        'Forgetting to change definite integral bounds when making a u-substitution.',
        'Dropping the constant of integration + C in indefinite integrals and general ODE solutions.',
      ],
    },
    {
      id: `${prefix}-math-4`,
      chapterNo: 'Ch. 04',
      title: 'Linear Algebra, Vectors, 3D Geometry & Probability',
      weightagePct: 15,
      estHours: 7,
      difficulty: 'Core',
      pastPaperFreq: 'High',
      summary: `Matrix operations, determinants, solving linear systems, 3D dot/cross products, conditional probability, and Bayes theorem from ${bookLabel}.`,
      keyConcepts: [
        'Matrix multiplication, inverse A^-1 = adj(A)/det(A), and consistency of linear equations',
        'Dot product (angles & projections) vs Cross product (area & orthogonal normals)',
        'Vector and Cartesian equations of lines and planes in 3D space',
        'Conditional probability P(A|B), Bayes theorem, Binomial & Normal distributions',
      ],
      keyFormulas: [
        'a . b = |a||b| cos theta,  |a x b| = |a||b| sin theta',
        'P(A|B) = P(A and B) / P(B)',
        'P(A_i | E) = [P(A_i) P(E|A_i)] / Sum_j [P(A_j) P(E|A_j)]',
      ],
      workedExample: {
        problem: 'Given vectors a = (2, -1, 2) and b = (1, 2, -2), compute a . b and the angle between them.',
        solutionSteps: [
          'Dot product: a . b = (2)(1) + (-1)(2) + (2)(-2) = 2 - 2 - 4 = -4.',
          'Magnitudes: |a| = sqrt(4 + 1 + 4) = 3; |b| = sqrt(1 + 4 + 4) = 3.',
          'cos(theta) = -4 / (3 * 3) = -4/9 -> theta = arccos(-4/9) ~ 116.4 degrees.',
        ],
        finalAnswer: 'a . b = -4, theta = 116.4 degrees',
      },
      examTraps: [
        'Assuming matrix multiplication commutes (AB != BA in general).',
        'Confusing independent events P(A and B) = P(A)P(B) with mutually exclusive events P(A and B) = 0.',
      ],
    },
  ];
}

function buildCoreChemBioCsChapters(prefix: string, bookLabel: string): TextbookSyllabus[] {
  return [
    {
      id: `${prefix}-chem`,
      subject: 'Chemistry',
      bookTitle: `${bookLabel} — Chemistry Core & Organic`,
      publisher: 'National Board / Academic Press',
      gradeRange: 'Secondary & Pre-University',
      chapters: [
        {
          id: `${prefix}-chem-1`,
          chapterNo: 'Ch. 01',
          title: 'Atomic Structure, Chemical Bonding & Equilibrium',
          weightagePct: 16,
          estHours: 6,
          difficulty: 'Core',
          pastPaperFreq: 'Very High',
          summary: 'Quantum orbitals, VSEPR molecular geometry, hybridization, Le Chatelier principle, and acid-base pH buffers.',
          keyConcepts: [
            'Aufbau, Pauli exclusion, and Hund rules for electron configurations',
            'VSEPR shapes (linear, trigonal planar, tetrahedral, bent, pyramidal) and dipole moments',
            'Equilibrium constant K_c / K_p and Le Chatelier stress response',
            'Henderson-Hasselbalch buffer equation and strong/weak acid titration curves',
          ],
          keyFormulas: [
            'pH = -log10[H+],  pH = pK_a + log10([A-]/[HA])',
            'K_p = K_c (RT)^(Delta n)',
            'Delta G = Delta H - T Delta S = -RT ln K',
          ],
          workedExample: {
            problem: 'Calculate the pH of a buffer containing 0.20 M acetic acid (pK_a = 4.76) and 0.40 M sodium acetate.',
            solutionSteps: [
              'Identify ratio [A-]/[HA] = 0.40 / 0.20 = 2.0.',
              'Apply Henderson-Hasselbalch: pH = 4.76 + log10(2.0).',
              'Since log10(2) = 0.301 -> pH = 4.76 + 0.301 = 5.06.',
            ],
            finalAnswer: 'pH = 5.06',
          },
          examTraps: [
            'Including pure solids or pure liquids in the equilibrium expression K_c.',
            'Forgetting that changing pressure only shifts equilibrium if Delta n_gas != 0.',
          ],
        },
        {
          id: `${prefix}-chem-2`,
          chapterNo: 'Ch. 02',
          title: 'Organic Reaction Mechanisms, Hydrocarbons & Carbonyls',
          weightagePct: 18,
          estHours: 7,
          difficulty: 'Advanced',
          pastPaperFreq: 'Very High',
          summary: 'IUPAC nomenclature, isomerism, SN1/SN2/E1/E2 mechanisms, electrophilic aromatic substitution, and aldehyde/ketone synthesis.',
          keyConcepts: [
            'Carbocation stability order (3 deg > 2 deg > 1 deg) and Markovnikov addition',
            'SN2 concerted backside inversion vs SN1 racemic carbocation pathway',
            'Aldol condensation, Cannizzaro reaction, and nucleophilic addition to carbonyls',
            'Spectroscopic identification via IR functional group bands and NMR splitting',
          ],
          keyFormulas: [
            'Rate(SN2) = k [R-X][Nu-],  Rate(SN1) = k [R-X]',
            'Degree of Unsaturation = C + 1 - (H + X - N)/2',
          ],
          workedExample: {
            problem: 'Predict whether 1-bromobutane + NaCN in DMSO follows SN1 or SN2 and give the product.',
            solutionSteps: [
              'Substrate is primary alkyl halide (1-bromobutane) -> minimal steric hindrance.',
              'CN- is a strong nucleophile and DMSO is a polar aprotic solvent -> strongly favors SN2.',
              'Nucleophilic substitution replaces -Br with -CN cleanly.',
            ],
            finalAnswer: 'SN2 mechanism yielding pentanenitrile (CH3CH2CH2CH2CN)',
          },
          examTraps: [
            'Missing carbon count increase when cyanide (-CN) is added to an alkyl chain.',
            'Confusing polar protic solvents (favor SN1) with polar aprotic solvents (favor SN2).',
          ],
        },
      ],
    },
    {
      id: `${prefix}-bio`,
      subject: 'Biology',
      bookTitle: `${bookLabel} — Molecular Biology & Physiology`,
      publisher: 'National Board / Academic Press',
      gradeRange: 'Secondary & Pre-University',
      chapters: [
        {
          id: `${prefix}-bio-1`,
          chapterNo: 'Ch. 01',
          title: 'Molecular Genetics: DNA Replication, Transcription & Translation',
          weightagePct: 18,
          estHours: 6,
          difficulty: 'Core',
          pastPaperFreq: 'Very High',
          summary: 'Central dogma of molecular biology, semi-conservative DNA replication, mRNA splicing, genetic code codons, and gene regulation.',
          keyConcepts: [
            '5\' -> 3\' DNA polymerase synthesis across leading strand and Okazaki lagging fragments',
            'RNA polymerase transcription, promoter recognition, and eukaryotic intron splicing',
            'Ribosomal translation via tRNA anticodons, start codon AUG, and stop codons UAA/UAG/UGA',
            'Point mutations (missense, nonsense, frameshift) and Lac Operon regulation',
          ],
          keyFormulas: [
            'Chargaff Base Pairing: A = T (2 H-bonds), G = C (3 H-bonds)',
            'DNA (3\'->5\' template) -> mRNA (5\'->3\') -> Polypeptide (N->C)',
          ],
          workedExample: {
            problem: 'Transcribe the DNA template strand 3\'-TAC GGC ACT-5\' into mRNA and identify the amino acid sequence start.',
            solutionSteps: [
              'Pair complementary RNA bases (A->U, T->A, C->G, G->C) in antiparallel 5\'->3\' direction.',
              '3\'-TAC GGC ACT-5\' transcribes to 5\'-AUG CCG UGA-3\'.',
              'Codon translation: AUG (Start/Met) - CCG (Pro) - UGA (Stop codon).',
            ],
            finalAnswer: 'mRNA: 5\'-AUG CCG UGA-3\' -> Met - Pro - [STOP]',
          },
          examTraps: [
            'Writing Thymine (T) instead of Uracil (U) in mRNA transcripts.',
            'Confusing the coding strand with the template strand polarity.',
          ],
        },
        {
          id: `${prefix}-bio-2`,
          chapterNo: 'Ch. 02',
          title: 'Cellular Respiration, Photosynthesis & Human Physiology',
          weightagePct: 15,
          estHours: 6,
          difficulty: 'Core',
          pastPaperFreq: 'High',
          summary: 'Glycolysis, Krebs cycle, oxidative phosphorylation ATP yield, Calvin cycle carbon fixation, and neural/cardiac homeostasis.',
          keyConcepts: [
            'Glycolysis (cytoplasm) -> Link Reaction -> Krebs Cycle (matrix) -> ETC (inner mitochondrial membrane)',
            'Chemiosmosis via proton gradient and ATP synthase (~30-32 net ATP per glucose)',
            'Photosystem II/I light reactions vs RuBisCO Calvin cycle carbon fixation',
            'Action potential depolarization (Na+ influx) and repolarization (K+ efflux) along axons',
          ],
          keyFormulas: [
            'C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O + ~32 ATP',
            '6 CO2 + 6 H2O + light -> C6H12O6 + 6 O2',
          ],
          workedExample: {
            problem: 'Explain why oxygen acts as the final electron acceptor in aerobic respiration and what happens if oxygen is absent.',
            solutionSteps: [
              'At Complex IV of the Electron Transport Chain, O2 accepts low-energy electrons and combines with H+ to form H2O.',
              'Without O2, the ETC backs up, NADH cannot be re-oxidized to NAD+, and Krebs cycle halts.',
              'Cells switch to anaerobic fermentation to regenerate NAD+ for glycolysis (yielding only 2 ATP/glucose).',
            ],
            finalAnswer: 'O2 keeps ETC flowing by forming H2O; absence forces 2-ATP fermentation.',
          },
          examTraps: [
            'Stating that glycolysis occurs in mitochondria (it occurs in the cytosol!).',
            'Confusing oxygen release source in photosynthesis (O2 comes from photolysis of H2O, not CO2).',
          ],
        },
      ],
    },
    {
      id: `${prefix}-cs`,
      subject: 'Computer Science',
      bookTitle: `${bookLabel} — Algorithms, Python & Computer Systems`,
      publisher: 'National CS Curriculum',
      gradeRange: 'Secondary & University Prep',
      chapters: [
        {
          id: `${prefix}-cs-1`,
          chapterNo: 'Ch. 01',
          title: 'Data Structures, Recursion & Big-O Algorithm Analysis',
          weightagePct: 22,
          estHours: 7,
          difficulty: 'Core',
          pastPaperFreq: 'Very High',
          summary: 'Arrays, hash tables, stacks, queues, binary search trees, graph traversals (BFS/DFS), sorting, and asymptotic complexity.',
          keyConcepts: [
            'Time & space complexity analysis: O(1), O(log N), O(N), O(N log N), O(N^2)',
            'Divide-and-conquer Binary Search and Merge Sort recurrence T(n) = 2T(n/2) + O(n)',
            'Hash map collision handling for O(1) average lookup (Two Sum & frequency maps)',
            'Dynamic programming overlapping subproblems and memoization tables',
          ],
          keyFormulas: [
            'Binary Search Comparisons <= floor(log2 N) + 1',
            'Merge Sort: O(N log N) worst-case time, O(N) auxiliary space',
          ],
          workedExample: {
            problem: 'Trace Binary Search for target = 23 in sorted array [4, 9, 15, 23, 31, 42, 58].',
            solutionSteps: [
              'Initialize lo = 0, hi = 6 -> mid = 3 -> arr[3] = 23.',
              'Target matched immediately in 1 comparison (worst case would be at most 3 comparisons for N = 7).',
            ],
            finalAnswer: 'Found at index 3 in O(log N) time',
          },
          examTraps: [
            'Running Binary Search on an unsorted array without sorting first.',
            'Off-by-one loop errors using lo < hi instead of lo <= hi when hi = n - 1.',
          ],
        },
      ],
    },
  ];
}

function makeBoard(cfg: {
  id: string;
  country: string;
  countryCode: string;
  region: Exclude<WorldRegion, 'All World'>;
  boardName: string;
  officialExam: string;
  grades: string;
  languages: string[];
  overview: string;
  nextExamWindow: string;
  physicsBook: string;
  mathBook: string;
  publisher: string;
}): CountryBoardCurriculum {
  return {
    id: cfg.id,
    country: cfg.country,
    countryCode: cfg.countryCode,
    region: cfg.region,
    boardName: cfg.boardName,
    officialExam: cfg.officialExam,
    grades: cfg.grades,
    languages: cfg.languages,
    overview: cfg.overview,
    nextExamWindow: cfg.nextExamWindow,
    textbooks: [
      {
        id: `${cfg.id}-phy`,
        subject: 'Physics',
        bookTitle: cfg.physicsBook,
        publisher: cfg.publisher,
        gradeRange: cfg.grades,
        chapters: buildCorePhysicsChapters(cfg.id, cfg.physicsBook),
      },
      {
        id: `${cfg.id}-math`,
        subject: 'Mathematics',
        bookTitle: cfg.mathBook,
        publisher: cfg.publisher,
        gradeRange: cfg.grades,
        chapters: buildCoreMathChapters(cfg.id, cfg.mathBook),
      },
      ...buildCoreChemBioCsChapters(cfg.id, cfg.boardName),
    ],
  };
}

export const WORLD_SYLLABUS_ATLAS: CountryBoardCurriculum[] = [
  // SOUTH ASIA
  makeBoard({
    id: 'in-cbse',
    country: 'India',
    countryCode: 'IN',
    region: 'South Asia',
    boardName: 'CBSE (NCERT National Curriculum)',
    officialExam: 'CBSE Class 10 & 12 Board Exams',
    grades: 'Classes 6 – 12',
    languages: ['English', 'Hindi', 'Urdu'],
    overview: 'Complete NCERT textbook line-by-line syllabus breakdown aligned with CBSE competency-based board pattern, case-study questions, and step-marking rubrics.',
    nextExamWindow: 'Feb – Apr 2027',
    physicsBook: 'NCERT Physics Part I & II (Class 11 & 12)',
    mathBook: 'NCERT Mathematics Standard & Exemplar',
    publisher: 'NCERT New Delhi',
  }),
  makeBoard({
    id: 'in-jee-neet',
    country: 'India',
    countryCode: 'IN',
    region: 'South Asia',
    boardName: 'NTA JEE Main / Advanced & NEET UG',
    officialExam: 'IIT-JEE & NEET National Entrance',
    grades: 'Classes 11 – 12 & Dropper',
    languages: ['English', 'Hindi', 'Telugu', 'Tamil', 'Bengali'],
    overview: 'High-rigor competitive engineering and medical entrance blueprint combining NCERT mastery with multi-concept Olympiad numericals and negative-marking discipline.',
    nextExamWindow: 'Jan / Apr / May 2027',
    physicsBook: 'Concepts of Physics (H.C. Verma) + NCERT Core',
    mathBook: 'Cengage / Objective Mathematics & Calculus',
    publisher: 'NTA / IIT Council',
  }),
  makeBoard({
    id: 'in-icse-state',
    country: 'India',
    countryCode: 'IN',
    region: 'South Asia',
    boardName: 'CISCE (ICSE / ISC) & State Boards (TS/AP/MH)',
    officialExam: 'ICSE Class 10 · ISC Class 12 · State Intermediate',
    grades: 'Classes 6 – 12',
    languages: ['English', 'Telugu', 'Marathi', 'Hindi'],
    overview: 'Deep conceptual coverage for Selina Concise, ISC Nootan, and Indian State Board Intermediate IPE textbooks with structured long-answer derivations.',
    nextExamWindow: 'Feb – Mar 2027',
    physicsBook: 'Selina Concise & Nootan ISC Physics / State IPE',
    mathBook: 'M.L. Aggarwal & State Intermediate Mathematics IA/IB/IIA/IIB',
    publisher: 'CISCE / SCERT State Boards',
  }),
  makeBoard({
    id: 'pk-fbise',
    country: 'Pakistan',
    countryCode: 'PK',
    region: 'South Asia',
    boardName: 'FBISE & Provincial Boards (Matric / FSc)',
    officialExam: 'SSC Matric & HSSC FSc Pre-Engineering / Pre-Medical',
    grades: 'Grades 9 – 12',
    languages: ['English', 'Urdu'],
    overview: 'SLO-based (Student Learning Outcomes) Federal Board and Punjab/Sindh Textbook Board breakdowns for Matric and FSc Part I & II.',
    nextExamWindow: 'Mar – May 2027',
    physicsBook: 'National Book Foundation / PTB FSc Physics Part I & II',
    mathBook: 'PTB / NBF FSc Mathematics Part I & II',
    publisher: 'FBISE / National Book Foundation',
  }),
  makeBoard({
    id: 'bd-nctb',
    country: 'Bangladesh',
    countryCode: 'BD',
    region: 'South Asia',
    boardName: 'NCTB National Curriculum (SSC / HSC)',
    officialExam: 'SSC & HSC Creative Question (CQ + MCQ) Boards',
    grades: 'Classes 6 – 12',
    languages: ['Bengali', 'English'],
    overview: 'Structured NCTB textbook breakdown tailored to Bangladesh Srijonshil (Creative Question) stems and BUET/DU admission readiness.',
    nextExamWindow: 'Feb – Jun 2027',
    physicsBook: 'NCTB Higher Secondary Physics 1st & 2nd Paper',
    mathBook: 'NCTB Higher Mathematics 1st & 2nd Paper',
    publisher: 'NCTB Dhaka',
  }),
  makeBoard({
    id: 'lk-gce',
    country: 'Sri Lanka',
    countryCode: 'LK',
    region: 'South Asia',
    boardName: 'NIE Sri Lanka (GCE O/L & A/L)',
    officialExam: 'GCE Ordinary Level & Advanced Level',
    grades: 'Grades 10 – 13',
    languages: ['English', 'Sinhala', 'Tamil'],
    overview: 'Complete Department of Examinations GCE O/L and Combined Mathematics / Physics A/L syllabus breakdown with structured essays.',
    nextExamWindow: 'May & Nov 2027',
    physicsBook: 'NIE GCE A/L Physics Resource Book',
    mathBook: 'NIE Combined Mathematics Pure & Applied',
    publisher: 'National Institute of Education',
  }),
  makeBoard({
    id: 'np-neb',
    country: 'Nepal',
    countryCode: 'NP',
    region: 'South Asia',
    boardName: 'NEB Nepal (SEE & Grade 11–12 +2)',
    officialExam: 'SEE Grade 10 & NEB Grade 12 Board',
    grades: 'Grades 9 – 12',
    languages: ['English', 'Nepali'],
    overview: 'Curriculum Development Centre (CDC) Nepal textbook syllabus aligned with SEE and NEB Grade 12 Science & Management boards.',
    nextExamWindow: 'Mar – May 2027',
    physicsBook: 'CDC / Heritage Principles of Physics Grade 11 & 12',
    mathBook: 'CDC Basic Mathematics Grade 11 & 12',
    publisher: 'CDC / NEB Nepal',
  }),

  // EUROPE
  makeBoard({
    id: 'uk-gcse-alevel',
    country: 'United Kingdom',
    countryCode: 'GB',
    region: 'Europe',
    boardName: 'UK GCSE & A-Levels (AQA · Edexcel · OCR)',
    officialExam: 'GCSE & GCE A-Level Summer Exams',
    grades: 'Years 7 – 13 (KS3–KS5)',
    languages: ['English'],
    overview: 'Aligned to AQA, Pearson Edexcel, and OCR specification points with required practicals, mark-scheme phrasing, and synoptic A* extension problems.',
    nextExamWindow: 'May – Jun 2027',
    physicsBook: 'AQA / Edexcel A-Level Physics (CGP & Oxford)',
    mathBook: 'Pearson Edexcel Pure & Mechanics Mathematics Year 1–2',
    publisher: 'Pearson Edexcel / AQA / Oxford',
  }),
  makeBoard({
    id: 'de-abitur',
    country: 'Germany',
    countryCode: 'DE',
    region: 'Europe',
    boardName: 'Gymnasium Oberstufe & Abitur (KMK)',
    officialExam: 'Zentralabitur (Grundkurs & Leistungskurs)',
    grades: 'Klassen 5 – 12/13',
    languages: ['German', 'English'],
    overview: 'Kultusministerkonferenz (KMK) educational standards covering Analysis, Analytische Geometrie, Stochastik, and Oberstufe Physik.',
    nextExamWindow: 'Apr – Jun 2027',
    physicsBook: 'Metzler Physik / Dorn-Bader Oberstufe',
    mathBook: 'Lambacher Schweizer Kursstufe Mathematik',
    publisher: 'Klett / Westermann / Cornelsen',
  }),
  makeBoard({
    id: 'fr-bac',
    country: 'France',
    countryCode: 'FR',
    region: 'Europe',
    boardName: 'Éducation Nationale — Baccalauréat Général',
    officialExam: 'Épreuves de Spécialité & Grand Oral',
    grades: 'Seconde · Première · Terminale',
    languages: ['French', 'English'],
    overview: 'Programme officiel de Terminale Spécialité Mathématiques, Physique-Chimie, SVT, and NSI aligned with French Baccalauréat standards.',
    nextExamWindow: 'Jun 2027',
    physicsBook: 'Hachette / Bordas Physique-Chimie Terminale',
    mathBook: 'Barbazo / Hyperbole Mathématiques Spécialité',
    publisher: 'Hachette / Nathan / Bordas',
  }),
  makeBoard({
    id: 'es-ebau',
    country: 'Spain',
    countryCode: 'ES',
    region: 'Europe',
    boardName: 'LOMLOE Bachillerato & EBAU / Selectividad',
    officialExam: 'PAU / EBAU University Entrance',
    grades: 'ESO & 1º–2º Bachillerato',
    languages: ['Spanish', 'English'],
    overview: 'Spanish Bachillerato Científico-Tecnológico syllabus covering Física, Matemáticas II, Química, and Biología for PAU/EBAU university admission.',
    nextExamWindow: 'Jun 2027',
    physicsBook: 'Anaya / Santillana Física 2º Bachillerato',
    mathBook: 'Anaya / SM Matemáticas II Bachillerato',
    publisher: 'Anaya / Santillana',
  }),
  makeBoard({
    id: 'it-maturita',
    country: 'Italy',
    countryCode: 'IT',
    region: 'Europe',
    boardName: 'MIUR Liceo Scientifico — Esame di Maturità',
    officialExam: 'Seconda Prova Matematica & Fisica',
    grades: 'Biennio & Triennio (Anni 1–5)',
    languages: ['Italian', 'English'],
    overview: 'Indicazioni Nazionali for Liceo Scientifico preparing students for the Seconda Prova scritta in Calculus, Differential Equations, and Electromagnetism.',
    nextExamWindow: 'Jun 2027',
    physicsBook: 'L\'Amaldi per i Licei Scientifici (Zanichelli)',
    mathBook: 'Matematica.blu 2.0 (Bergamini, Zanichelli)',
    publisher: 'Zanichelli Editore',
  }),
  makeBoard({
    id: 'fi-lukio',
    country: 'Finland',
    countryCode: 'FI',
    region: 'Europe',
    boardName: 'Finnish Lukio & Ylioppilastutkinto',
    officialExam: 'Finnish Matriculation Examination (Pitkä Matematiikka / Fysiikka)',
    grades: 'Lukio Years 1 – 3',
    languages: ['Finnish', 'Swedish', 'English'],
    overview: 'LOPS 2021 modular upper-secondary syllabus known globally for deep conceptual problem-solving and digital exam readiness.',
    nextExamWindow: 'Mar & Sep 2027',
    physicsBook: 'Sanoma Pro Fysiikka FY1–FY8',
    mathBook: 'Otava Juuri / Sanoma Pro Pitkä Matematiikka MAY–MAA',
    publisher: 'Sanoma Pro / Otava',
  }),
  makeBoard({
    id: 'tr-yks',
    country: 'Turkey',
    countryCode: 'TR',
    region: 'Europe',
    boardName: 'MEB Lise Curriculum & ÖSYM YKS (TYT + AYT)',
    officialExam: 'TYT & AYT National University Placement',
    grades: 'Grades 9 – 12',
    languages: ['Turkish', 'English'],
    overview: 'Turkish Ministry of National Education (MEB) high school curriculum structured for TYT speed-comprehension and AYT advanced STEM mastery.',
    nextExamWindow: 'Jun 2027',
    physicsBook: 'MEB Fizik 11 & 12 Ders Kitabı (AYT)',
    mathBook: 'MEB Matematik & Geometri TYT/AYT',
    publisher: 'MEB / ÖSYM',
  }),

  // AMERICAS
  makeBoard({
    id: 'us-ap-sat',
    country: 'United States',
    countryCode: 'US',
    region: 'Americas',
    boardName: 'US Common Core, AP (College Board) & Digital SAT',
    officialExam: 'AP Exams (1–5 Scale) & Digital SAT / ACT',
    grades: 'Grades 6 – 12',
    languages: ['English', 'Spanish'],
    overview: 'Complete College Board AP Physics 1/C, AP Calculus AB/BC, AP Chemistry, AP Biology, AP CS A, and Digital SAT Math blueprints with FRQ scoring guides.',
    nextExamWindow: 'May 2027 (AP) · Monthly SAT',
    physicsBook: 'OpenStax University & College Physics for AP',
    mathBook: 'Stewart Calculus / OpenStax Calculus Vol 1–2',
    publisher: 'College Board / OpenStax',
  }),
  makeBoard({
    id: 'ca-ossd',
    country: 'Canada',
    countryCode: 'CA',
    region: 'Americas',
    boardName: 'Canada Provincial (Ontario OSSD · BC · Alberta)',
    officialExam: 'OSSD Grade 12 University Prep (SPH4U / MCV4U)',
    grades: 'Grades 9 – 12',
    languages: ['English', 'French'],
    overview: 'Ontario Curriculum SPH4U Physics, MHF4U Advanced Functions, MCV4U Calculus & Vectors, and SCH4U Chemistry aligned with Waterloo/UofT prerequisites.',
    nextExamWindow: 'Jan & Jun 2027',
    physicsBook: 'Nelson Physics 11 & 12 University Preparation (SPH4U)',
    mathBook: 'Nelson Calculus and Vectors 12 (MCV4U)',
    publisher: 'Nelson Education / McGraw-Hill Ryerson',
  }),
  makeBoard({
    id: 'br-enem',
    country: 'Brazil',
    countryCode: 'BR',
    region: 'Americas',
    boardName: 'BNCC Ensino Médio & INEP ENEM / FUVEST',
    officialExam: 'ENEM National High School Exam',
    grades: 'Ensino Médio 1º – 3º Ano',
    languages: ['Portuguese', 'English'],
    overview: 'Contextualized Brazilian ENEM competencies across Ciências da Natureza (Physics, Chemistry, Biology) and Matemática e suas Tecnologias.',
    nextExamWindow: 'Nov 2027',
    physicsBook: 'Tópicos de Física / Física Clássica (BNCC)',
    mathBook: 'Fundamentos de Matemática Elementar (Iezzi)',
    publisher: 'INEP / Editora Atual / Saraiva',
  }),
  makeBoard({
    id: 'mx-sep',
    country: 'Mexico',
    countryCode: 'MX',
    region: 'Americas',
    boardName: 'SEP Bachillerato & UNAM / IPN Admission',
    officialExam: 'EXANI-II · UNAM & IPN Licenciatura',
    grades: 'Secundaria & Preparatoria',
    languages: ['Spanish', 'English'],
    overview: 'Preparatoria STEM foundations aligned with CENEVAL EXANI-II, UNAM, and IPN engineering & medical university entrance examinations.',
    nextExamWindow: 'May – Jun 2027',
    physicsBook: 'Física General — Héctor Pérez Montiel (Patria)',
    mathBook: 'Álgebra, Cálculo y Geometría Analítica — CONAMAT',
    publisher: 'SEP / CONAMAT / Pearson',
  }),

  // ASIA-PACIFIC
  makeBoard({
    id: 'sg-moe',
    country: 'Singapore',
    countryCode: 'SG',
    region: 'Asia-Pacific',
    boardName: 'Singapore MOE (GCE O-Level & H2 A-Level)',
    officialExam: 'SEAB Singapore-Cambridge O-Level & H2 A-Level',
    grades: 'Secondary 1–4 & JC 1–2',
    languages: ['English', 'Chinese', 'Malay', 'Tamil'],
    overview: 'World-renowned Singapore Mathematics mastery model and JC H2 Physics/Mathematics/Chemistry syllabus engineered for rigorous analytical proof.',
    nextExamWindow: 'Oct – Nov 2027',
    physicsBook: 'Marshall Cavendish Physics Matters / H2 Physics 9749',
    mathBook: 'Shing Lee New Syllabus Mathematics & H2 Math 9758',
    publisher: 'SEAB / Marshall Cavendish',
  }),
  makeBoard({
    id: 'jp-mext',
    country: 'Japan',
    countryCode: 'JP',
    region: 'Asia-Pacific',
    boardName: 'MEXT High School & Kyōtsū Test (Common Test)',
    officialExam: 'Daigaku Nyūgaku Kyōtsū Test & Todai/Kyodai Prep',
    grades: 'Chūgakkō & Kōtōgakkō (Grades 7–12)',
    languages: ['Japanese', 'English'],
    overview: 'MEXT Course of Study covering Mathematics I/A/II/B/III/C and Physics/Chemistry structured for Japan National Common Test.',
    nextExamWindow: 'Jan 2027',
    physicsBook: 'Keirinkan / Sūken Shuppan High School Physics',
    mathBook: 'Sūken Shuppan Chart-shiki Mathematics I–III',
    publisher: 'MEXT / Sūken Shuppan',
  }),
  makeBoard({
    id: 'kr-csat',
    country: 'South Korea',
    countryCode: 'KR',
    region: 'Asia-Pacific',
    boardName: 'KICE National Curriculum & CSAT (Suneung)',
    officialExam: 'College Scholastic Ability Test (수능 / CSAT)',
    grades: 'High School Grades 1 – 3',
    languages: ['Korean', 'English'],
    overview: 'High-precision KICE CSAT syllabus covering Math I/II, Calculus, Probability & Statistics, Physics I/II, and EBS linked problem mastery.',
    nextExamWindow: 'Nov 2027',
    physicsBook: 'EBS Suneung Teukgang Physics I & II',
    mathBook: 'EBS Suneung Wanseong Mathematics & Calculus',
    publisher: 'KICE / EBS Korea',
  }),
  makeBoard({
    id: 'cn-gaokao',
    country: 'China',
    countryCode: 'CN',
    region: 'Asia-Pacific',
    boardName: 'MOE China Senior Secondary & Gaokao (NCEE)',
    officialExam: 'National College Entrance Examination (高考)',
    grades: 'Senior High Grades 10 – 12',
    languages: ['Chinese (Mandarin)', 'English'],
    overview: 'People\'s Education Press (PEP / Renjiao) Senior High syllabus covering Gaokao Mathematics, Physics, Chemistry, and Biology intensive problem sets.',
    nextExamWindow: 'Jun 2027',
    physicsBook: 'PEP (Renjiao) Senior High School Physics Compulsory & Elective',
    mathBook: 'PEP (Renjiao) Senior High Mathematics Vol A & B',
    publisher: 'People\'s Education Press (PEP)',
  }),
  makeBoard({
    id: 'au-atar',
    country: 'Australia',
    countryCode: 'AU',
    region: 'Asia-Pacific',
    boardName: 'Australian Curriculum — ATAR (HSC · VCE · QCE)',
    officialExam: 'NSW HSC · Victoria VCE · Queensland QCE',
    grades: 'Years 7 – 12',
    languages: ['English'],
    overview: 'ACARA senior secondary framework spanning Mathematical Methods, Specialist Mathematics, Physics, Chemistry, and Biology for top ATAR scaling.',
    nextExamWindow: 'Oct – Nov 2027',
    physicsBook: 'Jacaranda / Pearson VCE & HSC Physics Units 1–4',
    mathBook: 'Cambridge Senior Specialist & Methods Mathematics',
    publisher: 'Cambridge / Jacaranda / Pearson AU',
  }),
  makeBoard({
    id: 'my-spm',
    country: 'Malaysia',
    countryCode: 'MY',
    region: 'Asia-Pacific',
    boardName: 'KSSM Malaysia (SPM & STPM Pre-U)',
    officialExam: 'Sijil Pelajaran Malaysia (SPM) & STPM',
    grades: 'Form 1 – Form 6',
    languages: ['Malay', 'English'],
    overview: 'Malaysian Ministry of Education KSSM syllabus covering Additional Mathematics, Physics, Chemistry, and Biology with KBAT (HOTS) exam items.',
    nextExamWindow: 'Nov – Dec 2027',
    physicsBook: 'KSSM Form 4 & Form 5 Physics Official Textbook',
    mathBook: 'KSSM Additional Mathematics Form 4 & 5',
    publisher: 'Kementerian Pendidikan Malaysia',
  }),
  makeBoard({
    id: 'id-merdeka',
    country: 'Indonesia',
    countryCode: 'ID',
    region: 'Asia-Pacific',
    boardName: 'Kurikulum Merdeka & SNBT / UTBK',
    officialExam: 'UTBK-SNBT National University Selection',
    grades: 'SMP & SMA Kelas 10 – 12',
    languages: ['Indonesian', 'English'],
    overview: 'Kemendikbudristek Kurikulum Merdeka Fase E & F aligned with quantitative reasoning, mathematical literacy, and science olympiad foundations.',
    nextExamWindow: 'Apr – May 2027',
    physicsBook: 'Kemendikbud Fisika SMA/MA Kelas XI & XII',
    mathBook: 'Kemendikbud Matematika Tingkat Lanjut SMA',
    publisher: 'Kemendikbudristek RI',
  }),

  // MIDDLE EAST & AFRICA
  makeBoard({
    id: 'ae-emsat',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    region: 'Middle East & Africa',
    boardName: 'UAE MOE National Curriculum & EmSAT',
    officialExam: 'EmSAT Achieve (Math · Physics · Chemistry · CS)',
    grades: 'Grades 6 – 12',
    languages: ['Arabic', 'English'],
    overview: 'UAE Ministry of Education Elite & Advanced Stream curriculum aligned with EmSAT Achieve university placement benchmarks.',
    nextExamWindow: 'Year-Round Test Windows',
    physicsBook: 'UAE MOE Inspiring Science / McGraw-Hill Physics Advanced',
    mathBook: 'UAE MOE Reveal / Advanced Stream Calculus & Algebra',
    publisher: 'UAE Ministry of Education',
  }),
  makeBoard({
    id: 'sa-tahsili',
    country: 'Saudi Arabia',
    countryCode: 'SA',
    region: 'Middle East & Africa',
    boardName: 'Saudi MOE Secondary & ETEC Qudrat / Tahsili',
    officialExam: 'Qudrat (GAT) & Tahsili Achievement Test',
    grades: 'Grades 10 – 12 (Secondary Tracks)',
    languages: ['Arabic', 'English'],
    overview: 'Structured Saudi secondary science track syllabus integrating ETEC Tahsili cumulative subject mastery across Physics, Math, Chemistry, and Biology.',
    nextExamWindow: 'May – Jun 2027',
    physicsBook: 'Saudi MOE Physics 1, 2 & 3 (Fiziya Secondary)',
    mathBook: 'Saudi MOE Mathematics 1–3 Secondary Tracks',
    publisher: 'Saudi MOE / ETEC',
  }),
  makeBoard({
    id: 'eg-thanaweya',
    country: 'Egypt',
    countryCode: 'EG',
    region: 'Middle East & Africa',
    boardName: 'Egypt MOE — Thanaweya Amma (Science & Math)',
    officialExam: 'Thanaweya Amma National Certificate',
    grades: 'Secondary 1 – 3',
    languages: ['Arabic', 'English', 'French'],
    overview: 'Egyptian Ministry of Education Thanaweya Amma Ilmi Riyada (Math) & Ilmi Ulum (Science) updated open-book conceptual exam framework.',
    nextExamWindow: 'Jun – Jul 2027',
    physicsBook: 'Egypt MOE El-Moasser / National Physics 3rd Secondary',
    mathBook: 'Egypt MOE Pure & Applied Mathematics (Calculus & Dynamics)',
    publisher: 'Egypt Ministry of Education',
  }),
  makeBoard({
    id: 'ng-waec',
    country: 'Nigeria & West Africa',
    countryCode: 'NG',
    region: 'Middle East & Africa',
    boardName: 'WAEC WASSCE & JAMB UTME (NG · GH · SL · GM)',
    officialExam: 'WASSCE Senior Secondary & JAMB UTME',
    grades: 'JSS 1 – SSS 3',
    languages: ['English'],
    overview: 'West African Examinations Council (WAEC) multi-nation syllabus plus JAMB UTME CBT rapid-precision drills for West African university entry.',
    nextExamWindow: 'Apr (JAMB) · May–Jun (WAEC)',
    physicsBook: 'New School Physics (M.W. Anyakoha) — WAEC Core',
    mathBook: 'New General Mathematics & Further Maths SSS 1–3',
    publisher: 'WAEC / Africana First / Longman',
  }),
  makeBoard({
    id: 'ke-kcse',
    country: 'Kenya',
    countryCode: 'KE',
    region: 'Middle East & Africa',
    boardName: 'KICD Kenya — KCSE & Senior School CBC',
    officialExam: 'KNEC KCSE National Examination',
    grades: 'Forms 1 – 4 / Senior School',
    languages: ['English', 'Swahili'],
    overview: 'Kenya Institute of Curriculum Development (KICD) STEM pathway structured around KLB official textbooks and KNEC Paper 1/2/3 practicals.',
    nextExamWindow: 'Oct – Nov 2027',
    physicsBook: 'KLB Secondary Physics Books 1 – 4',
    mathBook: 'KLB Secondary Mathematics Books 1 – 4',
    publisher: 'Kenya Literature Bureau (KLB)',
  }),
  makeBoard({
    id: 'za-caps',
    country: 'South Africa',
    countryCode: 'ZA',
    region: 'Middle East & Africa',
    boardName: 'DBE South Africa — CAPS Matric (NSC / IEB)',
    officialExam: 'National Senior Certificate (Matric NSC)',
    grades: 'Grades 8 – 12 (FET Phase)',
    languages: ['English', 'Afrikaans', 'Zulu'],
    overview: 'CAPS FET Phase Physical Sciences, Mathematics, and Life Sciences breakdown aligned with DBE National Senior Certificate Papers 1 & 2.',
    nextExamWindow: 'Oct – Nov 2027',
    physicsBook: 'Siyavula & Mind the Gap Physical Sciences Grade 12',
    mathBook: 'Siyavula & Platinum CAPS Mathematics Grade 12',
    publisher: 'DBE / Siyavula Open Textbooks',
  }),

  // GLOBAL BOARDS
  makeBoard({
    id: 'global-ib',
    country: 'International (159 Countries)',
    countryCode: 'IB',
    region: 'Global Boards',
    boardName: 'International Baccalaureate (IB Diploma HL / SL)',
    officialExam: 'IB DP May & November Examinations',
    grades: 'DP Years 1 – 2 (Ages 16–19)',
    languages: ['English', 'French', 'Spanish'],
    overview: 'IB Diploma Mathematics AA/AI HL, Physics HL/SL, Chemistry, Biology, and CS aligned with Paper 1, Paper 2, IA criteria, and 7/7 markbands.',
    nextExamWindow: 'May & Nov 2027',
    physicsBook: 'Physics for the IB Diploma (K.A. Tsokos, Cambridge)',
    mathBook: 'IB Mathematics: Analysis & Approaches HL (Haese / Oxford)',
    publisher: 'IBO / Cambridge / Oxford',
  }),
  makeBoard({
    id: 'global-igcse',
    country: 'International (160+ Countries)',
    countryCode: 'CAIE',
    region: 'Global Boards',
    boardName: 'Cambridge International (IGCSE & Int. A-Level)',
    officialExam: 'CAIE IGCSE (0625 / 0580) & IAL (9702 / 9709)',
    grades: 'Grades 9 – 12',
    languages: ['English'],
    overview: 'Cambridge Assessment International Education Core & Extended syllabus with Paper 2 MCQ, Paper 4 Structured Theory, and Paper 6 Alternative to Practical.',
    nextExamWindow: 'Feb/Mar · May/Jun · Oct/Nov',
    physicsBook: 'Cambridge IGCSE Physics 0625 & International A-Level 9702',
    mathBook: 'Cambridge IGCSE Extended 0580 & International A-Level 9709',
    publisher: 'Cambridge University Press',
  }),
];

export const WORLD_REGIONS: WorldRegion[] = [
  'All World',
  'South Asia',
  'Europe',
  'Americas',
  'Asia-Pacific',
  'Middle East & Africa',
  'Global Boards',
];
