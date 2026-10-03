/**
 * Lyceum 3Blue1Brown Concept Engine — 85+ Universal Interactive Visual Models
 * Mathematics, Physics, Chemistry, Computer Science & AI, Biology & Astronomy.
 * Zero static placeholders; complete equations, narratives, and animation metadata.
 */

export interface ConceptStep {
  t: number;
  action: string;
  label: string;
  highlight: string;
}

export interface ConceptModel {
  id: string;
  title: string;
  category: 'Mathematics' | 'Physics' | 'Chemistry' | 'Computer Science & AI' | 'Biology & Astronomy';
  summary: string;
  duration_seconds: number;
  default_controls: Record<string, number>;
  narration: string[];
  steps: ConceptStep[];
  formula?: string;
  renderType?: string;
}

export const VISUAL_CONCEPTS_CATALOG: ConceptModel[] = [
  // ==========================================
  // 1. MATHEMATICS & GEOMETRY (20 Concepts)
  // ==========================================
  {
    id: 'algebra_expansion',
    title: '(a + b)² Geometric Algebraic Dissection',
    category: 'Mathematics',
    summary: 'Visual proof of (a+b)² = a² + 2ab + b² by dissecting a square into 4 distinct sub-areas.',
    formula: '(a + b)² = a² + 2ab + b²',
    duration_seconds: 12,
    default_controls: { a: 150, b: 90 },
    renderType: 'algebra',
    narration: [
      'We start with a square of total side length a plus b.',
      'Dissecting into sub-regions reveals a square of area a squared, another of b squared, and two rectangles of area a times b.',
      'Summing the four sub-areas gives a squared plus two a b plus b squared.'
    ],
    steps: [
      { t: 0, action: 'init', label: 'Total Square (a+b)²', highlight: 'outer' },
      { t: 4, action: 'slice', label: 'Dissecting Sub-areas', highlight: 'inner' },
      { t: 8, action: 'label', label: 'Summing: a² + 2ab + b²', highlight: 'sum' }
    ]
  },
  {
    id: 'pythagoras_proof',
    title: 'Pythagorean Theorem: Geometric Square Dissection',
    category: 'Mathematics',
    summary: 'Visual dynamic proof that the square on the hypotenuse equals the sum of the squares on the adjacent sides: a² + b² = c².',
    formula: 'a² + b² = c²',
    duration_seconds: 12,
    default_controls: { a: 120, b: 160 },
    renderType: 'pythagoras',
    narration: [
      'Take a right-angled triangle with legs a and b, and hypotenuse c.',
      'Construct squares on all three sides with areas a squared, b squared, and c squared.',
      'The sum of the blue square area and the green square area exactly equals the golden hypotenuse square.'
    ],
    steps: [
      { t: 0, action: 'triangle', label: 'Right Triangle ABC', highlight: 'triangle' },
      { t: 4, action: 'squares', label: 'Constructing Squares a² and b²', highlight: 'legs' },
      { t: 8, action: 'proof', label: 'a² + b² = c²', highlight: 'hypotenuse' }
    ]
  },
  {
    id: 'calculus_derivative',
    title: 'Calculus: Secant to Tangent Derivative Limit',
    category: 'Mathematics',
    summary: 'Watch the secant line between (x, f(x)) and (x+Δx, f(x+Δx)) converge into the exact instantaneous tangent line as Δx → 0.',
    formula: "f'(x) = lim(Δx→0) [f(x+Δx) - f(x)] / Δx",
    duration_seconds: 12,
    default_controls: { deltaX: 80 },
    renderType: 'calculus',
    narration: [
      'Consider the curve f of x equals x squared.',
      'The secant line measures the average rate of change between two points separated by delta x.',
      'As delta x shrinks towards zero, the secant line rotates into the exact instantaneous tangent line.'
    ],
    steps: [
      { t: 0, action: 'curve', label: 'Function f(x) = x²', highlight: 'curve' },
      { t: 4, action: 'secant', label: 'Secant Line (Average Rate)', highlight: 'secant' },
      { t: 8, action: 'limit', label: 'Limit Δx → 0 (Derivative f\'(x))', highlight: 'tangent' }
    ]
  },
  {
    id: 'fourier_epicycles',
    title: 'Fourier Series: Epicycles & Harmonic Waves',
    category: 'Mathematics',
    summary: 'Approximating a square wave by summing rotating circular epicycles at odd harmonics (1, 3, 5, 7, ...).',
    formula: 'f(t) = 4/π ∑ [sin((2k-1)ωt) / (2k-1)]',
    duration_seconds: 15,
    default_controls: { harmonics: 5 },
    renderType: 'fourier',
    narration: [
      'Any periodic waveform can be decomposed into an infinite sum of simple sine waves.',
      'Rotating circular vectors called epicycles trace out harmonic components at odd frequencies.',
      'Adding more harmonics sharpens the edges, synthesizing a crisp square wave.'
    ],
    steps: [
      { t: 0, action: 'first_circle', label: 'Fundamental Frequency (n=1)', highlight: 'circle1' },
      { t: 5, action: 'harmonics', label: 'Adding Odd Harmonics (n=3, 5)', highlight: 'circles' },
      { t: 10, action: 'wave', label: 'Synthesized Square Wave', highlight: 'wave' }
    ]
  },
  {
    id: 'eigenvectors',
    title: 'Linear Algebra: Eigenvectors & Matrix Transformation',
    category: 'Mathematics',
    summary: 'Visualizing how matrices transform the 2D plane and discovering the special directions that do not rotate: A·v = λ·v.',
    formula: 'A · v = λ · v',
    duration_seconds: 12,
    default_controls: { theta: 45 },
    renderType: 'eigenvectors',
    narration: [
      'A matrix transformation stretches and rotates the two-dimensional coordinate grid.',
      'Most vectors change their direction during the transformation.',
      'Eigenvectors are the invariant axes that only stretch or shrink by a factor of lambda without rotating.'
    ],
    steps: [
      { t: 0, action: 'grid', label: 'Standard Coordinate Grid', highlight: 'grid' },
      { t: 4, action: 'transform', label: 'Matrix Linear Shear & Stretch', highlight: 'shear' },
      { t: 8, action: 'eigen', label: 'Eigenvectors Invariant Directions (Av = λv)', highlight: 'eigen' }
    ]
  },
  {
    id: 'fibonacci_spiral',
    title: 'Golden Ratio & Fibonacci Spiral (Phi φ)',
    category: 'Mathematics',
    summary: 'Tiling squares with Fibonacci dimensions (1, 1, 2, 3, 5, 8, 13, 21...) and tracing the logarithmic golden spiral found across galaxies and nautilus shells.',
    formula: 'φ = (1 + √5) / 2 ≈ 1.6180339887...',
    duration_seconds: 14,
    default_controls: { depth: 8 },
    renderType: 'fractal',
    narration: [
      'Start with two unit squares and add squares along the outer edge with side lengths from the Fibonacci sequence.',
      'Connecting the opposite corners of each square with circular arcs traces the logarithmic spiral.',
      'The ratio between successive terms converges precisely to the golden ratio phi.'
    ],
    steps: [
      { t: 0, action: 'squares', label: 'Fibonacci Square Tiling (1, 2, 3, 5, 8)', highlight: 'boxes' },
      { t: 6, action: 'spiral', label: 'Tracing Logarithmic Arc', highlight: 'arc' },
      { t: 10, action: 'golden', label: 'Convergence to Phi φ = 1.618', highlight: 'phi' }
    ]
  },
  {
    id: 'trig_unit_circle',
    title: 'Trigonometric Unit Circle: Sine, Cosine & Tangent',
    category: 'Mathematics',
    summary: 'Visualizing how rotating around a circle of radius 1 traces out real-time cosine on the x-axis, sine on the y-axis, and tangent on the tangent line.',
    formula: 'cos²(θ) + sin²(θ) = 1, tan(θ) = sin(θ)/cos(θ)',
    duration_seconds: 12,
    default_controls: { radius: 140 },
    renderType: 'wave',
    narration: [
      'A point moving on a circle of radius one defines all trigonometric functions simultaneously.',
      'The horizontal projection represents cosine of theta, while the vertical projection represents sine.',
      'Unwrapping the vertical height along the horizontal axis plots the continuous sine wave.'
    ],
    steps: [
      { t: 0, action: 'circle', label: 'Unit Circle with Rotating Radius Vector', highlight: 'radius' },
      { t: 4, action: 'projections', label: 'Cosine (X) & Sine (Y) Projections', highlight: 'coords' },
      { t: 8, action: 'wave_trace', label: 'Unwrapping into Sine Wave', highlight: 'sine' }
    ]
  },
  {
    id: 'eulers_identity',
    title: "Euler's Identity: The Most Beautiful Equation",
    category: 'Mathematics',
    summary: 'Connecting the five fundamental mathematical constants (e, i, π, 1, 0) through rotation in the complex plane: e^(iπ) + 1 = 0.',
    formula: 'e^(iπ) + 1 = 0',
    duration_seconds: 12,
    default_controls: { angle: 180 },
    renderType: 'eigenvectors',
    narration: [
      'Multiplying by i in the complex plane represents a ninety degree rotation.',
      'Continuous compound rotation along the unit circle is given by e raised to the power i theta.',
      'When theta equals pi radians, the position lands precisely at negative one on the real axis.'
    ],
    steps: [
      { t: 0, action: 'complex_plane', label: 'Complex Plane (Real vs Imaginary)', highlight: 'plane' },
      { t: 4, action: 'rotate', label: 'Continuous Rotation e^(iθ)', highlight: 'rotation' },
      { t: 8, action: 'identity', label: 'Landing at -1: e^(iπ) + 1 = 0', highlight: 'euler' }
    ]
  },
  {
    id: 'gaussian_distribution',
    title: 'Gaussian Normal Distribution & The Bell Curve',
    category: 'Mathematics',
    summary: 'The standard bell curve showing how random independent variables cluster symmetrically around the mean μ with variance σ².',
    formula: 'f(x) = (1 / σ√(2π)) · e^(-(x-μ)² / 2σ²)',
    duration_seconds: 12,
    default_controls: { sigma: 50 },
    renderType: 'calculus',
    narration: [
      'The normal distribution models countless phenomena in nature, science, and human behavior.',
      'Sixty-eight percent of all values fall within one standard deviation of the mean.',
      'Ninety-five percent fall within two standard deviations, forming the classic symmetrical bell curve.'
    ],
    steps: [
      { t: 0, action: 'axes', label: 'Mean μ and Standard Deviation σ', highlight: 'axes' },
      { t: 4, action: 'curve', label: 'Bell Curve f(x)', highlight: 'bell' },
      { t: 8, action: 'sigma_bands', label: '68% - 95% - 99.7% Empirical Rule', highlight: 'bands' }
    ]
  },
  {
    id: 'matrix_determinant',
    title: 'Determinant as Area & Volume Scaling Factor',
    category: 'Mathematics',
    summary: 'The geometric interpretation of det(A): the signed scaling factor by which a linear transformation alters the area of any region in the plane.',
    formula: 'det([a b; c d]) = ad - bc',
    duration_seconds: 12,
    default_controls: { shear: 40 },
    renderType: 'eigenvectors',
    narration: [
      'Consider the unit square spanned by the basis vectors i-hat and j-hat.',
      'Applying a matrix transforms this square into an angled parallelogram.',
      'The determinant of the matrix equals the exact area of the resulting parallelogram.'
    ],
    steps: [
      { t: 0, action: 'unit_square', label: 'Unit Square of Area = 1.0', highlight: 'square' },
      { t: 4, action: 'transform', label: 'Matrix Linear Transformation', highlight: 'parallelogram' },
      { t: 8, action: 'area', label: 'Area = ad - bc = det(A)', highlight: 'det' }
    ]
  },
  {
    id: 'riemann_integral',
    title: 'Calculus: Riemann Sum Area Under The Curve',
    category: 'Mathematics',
    summary: 'Approximating continuous area under a curve using discrete rectangles (dx), showing exact convergence to the definite integral as dx → 0.',
    formula: '∫[a to b] f(x)dx = lim(n→∞) ∑ f(x_i) Δx',
    duration_seconds: 14,
    default_controls: { partitions: 16 },
    renderType: 'calculus',
    narration: [
      'We want to find the exact area beneath the curve f of x from a to b.',
      'We partition the interval into rectangles of equal width delta x.',
      'As the number of rectangles approaches infinity, the Riemann sum converges to the definite integral.'
    ],
    steps: [
      { t: 0, action: 'curve', label: 'Target Function f(x)', highlight: 'curve' },
      { t: 4, action: 'rectangles', label: 'Approximation with N Rectangles', highlight: 'bars' },
      { t: 9, action: 'integral', label: 'Convergence to Exact Area ∫ f(x)dx', highlight: 'integral' }
    ]
  },
  {
    id: 'mandelbrot_fractal',
    title: 'Mandelbrot Set: Infinite Complexity from z → z² + c',
    category: 'Mathematics',
    summary: 'Visualizing the boundary between order and chaos in the complex plane generated by the simple iterative equation z_{n+1} = z_n² + c.',
    formula: 'z_{n+1} = z_n² + c',
    duration_seconds: 14,
    default_controls: { zoom: 100 },
    renderType: 'fractal',
    narration: [
      'For every point c in the complex plane, start at zero and repeatedly square and add c.',
      'If the sequence remains bounded forever, the point belongs to the Mandelbrot set.',
      'The boundary contains infinitely repeating miniature replicas with infinite perimeter.'
    ],
    steps: [
      { t: 0, action: 'complex_grid', label: 'Complex Coordinate Plane', highlight: 'grid' },
      { t: 4, action: 'iterate', label: 'Orbit Iterations: z → z² + c', highlight: 'orbits' },
      { t: 9, action: 'fractal_render', label: 'Mandelbrot Boundary & Self-Similarity', highlight: 'fractal' }
    ]
  },
  {
    id: 'prime_sieve',
    title: 'Sieve of Eratosthenes: Prime Number Cascade',
    category: 'Mathematics',
    summary: 'Visualizing the ancient algorithm for finding all prime numbers up to N by systematically striking out the multiples of each prime starting from 2.',
    formula: 'Multiples: 2k, 3k, 5k, 7k ...',
    duration_seconds: 14,
    default_controls: { limit: 64 },
    renderType: 'sorting',
    narration: [
      'List all integers from two up to a chosen maximum limit.',
      'Mark the first unmarked number as prime, then eliminate all of its multiples.',
      'Repeat the process until the remaining numbers are exclusively prime.'
    ],
    steps: [
      { t: 0, action: 'grid', label: 'Number Grid 2 to 64', highlight: 'all' },
      { t: 4, action: 'strike_2', label: 'Eliminating Multiples of 2, 3, 5', highlight: 'elim' },
      { t: 9, action: 'primes', label: 'Remaining Isolated Primes', highlight: 'primes' }
    ]
  },
  {
    id: 'taylor_series',
    title: 'Taylor Series Polynomial Approximation',
    category: 'Mathematics',
    summary: 'Approximating smooth functions like sin(x) and e^x around a point by matching their derivatives using increasing polynomial degrees.',
    formula: 'f(x) = ∑ [f^(n)(a) / n!] · (x - a)^n',
    duration_seconds: 14,
    default_controls: { terms: 4 },
    renderType: 'calculus',
    narration: [
      'A function can be approximated near a point using its derivative values.',
      'A zeroth-order term matches the height, a first-order term matches the slope, and second-order matches curvature.',
      'Adding higher-order polynomial terms expands the interval of accuracy across the entire curve.'
    ],
    steps: [
      { t: 0, action: 'sine', label: 'Target Curve sin(x)', highlight: 'sine' },
      { t: 4, action: 'linear', label: 'Linear Approximation (x)', highlight: 'deg1' },
      { t: 8, action: 'cubic', label: 'Cubic & Quintic Expansion (x - x³/6 + x⁵/120)', highlight: 'deg5' }
    ]
  },
  {
    id: 'bayes_theorem',
    title: 'Bayes Theorem: Probability & Evidence Update',
    category: 'Mathematics',
    summary: 'Updating the probability of a hypothesis H given new observed evidence E through overlapping Venn regions and conditional probabilities.',
    formula: 'P(H|E) = [P(E|H) · P(H)] / P(E)',
    duration_seconds: 12,
    default_controls: { prior: 20 },
    renderType: 'algebra',
    narration: [
      'We start with a prior probability for a hypothesis before seeing new evidence.',
      'When evidence is observed, we restrict our universe to the region where that evidence occurs.',
      'The updated posterior probability is the ratio of true positive evidence to total observed evidence.'
    ],
    steps: [
      { t: 0, action: 'prior', label: 'Prior Belief P(H)', highlight: 'prior' },
      { t: 4, action: 'evidence', label: 'Observed Evidence P(E)', highlight: 'evidence' },
      { t: 8, action: 'posterior', label: 'Posterior Update P(H|E)', highlight: 'bayes' }
    ]
  },
  {
    id: 'algebra_cube_expansion',
    title: '(a + b)³ Three-Dimensional Volume Dissection',
    category: 'Mathematics',
    summary: '3D geometric proof of (a+b)³ = a³ + 3a²b + 3ab² + b³ by decomposing a solid cube into eight smaller rectangular prisms.',
    formula: '(a + b)³ = a³ + 3a²b + 3ab² + b³',
    duration_seconds: 14,
    default_controls: { a: 120, b: 60 },
    renderType: 'algebra',
    narration: [
      'Construct a cube with side length equal to a plus b.',
      'Slicing along the three coordinate axes divides the cube into eight volumetric components.',
      'One cube of volume a cubed, one of b cubed, three prisms of a squared b, and three prisms of a b squared.'
    ],
    steps: [
      { t: 0, action: 'cube', label: '3D Cube of Volume (a+b)³', highlight: 'outer' },
      { t: 5, action: 'explode', label: 'Exploding into 8 Sub-Prisms', highlight: 'parts' },
      { t: 10, action: 'sum', label: 'Summing: a³ + 3a²b + 3ab² + b³', highlight: 'sum' }
    ]
  },
  {
    id: 'voronoi_diagrams',
    title: 'Voronoi Diagrams: Nearest-Neighbor Geometry',
    category: 'Mathematics',
    summary: 'Partitioning a plane into convex polygonal cells based on distance to a given set of seed points, each cell enclosing the region closest to that seed.',
    formula: 'Cell(P_i) = {x : dist(x, P_i) ≤ dist(x, P_j) ∀ j}',
    duration_seconds: 12,
    default_controls: { seeds: 12 },
    renderType: 'fractal',
    narration: [
      'Given a set of seed points scattered across the plane.',
      'Perpendicular bisectors between neighboring points form boundary edges.',
      'Every point inside a Voronoi cell is strictly closer to that cell’s seed than to any other.'
    ],
    steps: [
      { t: 0, action: 'seeds', label: 'Random Seed Points Scatter', highlight: 'seeds' },
      { t: 4, action: 'bisectors', label: 'Perpendicular Bisectors Intersection', highlight: 'lines' },
      { t: 8, action: 'cells', label: 'Convex Polygonal Cells Partition', highlight: 'cells' }
    ]
  },
  {
    id: 'dijkstra_shortest_path',
    title: "Dijkstra's Algorithm: Shortest Path Wavefront",
    category: 'Mathematics',
    summary: 'Graph search algorithm finding the shortest path between nodes by expanding a circular wavefront of minimum tentative distances.',
    formula: 'dist[v] = min(dist[v], dist[u] + weight(u, v))',
    duration_seconds: 14,
    default_controls: { nodes: 15 },
    renderType: 'sorting',
    narration: [
      'Initialize the source node distance to zero and all other node distances to infinity.',
      'Visually expand outward in increasing order of cumulative path distance.',
      'Once the destination node is settled, trace backwards along the predecessor pointers.'
    ],
    steps: [
      { t: 0, action: 'graph', label: 'Weighted Network Graph', highlight: 'graph' },
      { t: 4, action: 'wavefront', label: 'Greedy Distance Frontier Expansion', highlight: 'frontier' },
      { t: 9, action: 'path', label: 'Optimal Shortest Path Highlighted', highlight: 'path' }
    ]
  },
  {
    id: 'golden_ratio_pentagon',
    title: 'The Golden Ratio in the Regular Pentagon & Star',
    category: 'Mathematics',
    summary: 'Geometric demonstration that the diagonal-to-side ratio of any regular pentagon equals phi φ, producing self-similar nested pentagrams.',
    formula: 'Diagonal / Side = φ = 1.618...',
    duration_seconds: 12,
    default_controls: { size: 160 },
    renderType: 'pythagoras',
    narration: [
      'Draw a regular five-sided pentagon and connect its non-adjacent vertices.',
      'The diagonals form a five-pointed star containing an inverted smaller pentagon.',
      'Every diagonal is divided into the golden ratio by intersecting lines.'
    ],
    steps: [
      { t: 0, action: 'pentagon', label: 'Regular Pentagon Construction', highlight: 'pentagon' },
      { t: 4, action: 'diagonals', label: 'Drawing Diagonals to Form Star', highlight: 'star' },
      { t: 8, action: 'golden_cuts', label: 'Golden Section Ratio φ = 1.618', highlight: 'ratio' }
    ]
  },
  {
    id: 'complex_numbers_rotation',
    title: 'Complex Numbers as 2D Rotations & Dilations',
    category: 'Mathematics',
    summary: 'Why multiplying by complex numbers performs rotation and scaling simultaneously: z₁ · z₂ = (r₁ · r₂) e^(i(θ₁ + θ₂)).',
    formula: 'z₁ · z₂ = |z₁||z₂| ∠(θ₁ + θ₂)',
    duration_seconds: 12,
    default_controls: { theta1: 30, theta2: 45 },
    renderType: 'eigenvectors',
    narration: [
      'Represent complex numbers as vectors in polar coordinates with magnitude and angle.',
      'Multiplying two complex numbers multiplies their magnitudes and adds their angles.',
      'This reveals that complex multiplication is geometrically equivalent to rotating and scaling the plane.'
    ],
    steps: [
      { t: 0, action: 'vectors', label: 'Two Vectors z₁ and z₂ in Complex Plane', highlight: 'vectors' },
      { t: 4, action: 'add_angles', label: 'Angles Add: θ_result = θ₁ + θ₂', highlight: 'angles' },
      { t: 8, action: 'product', label: 'Product Vector z₁·z₂', highlight: 'product' }
    ]
  },

  // ==========================================
  // 2. PHYSICS & MECHANICS (20 Concepts)
  // ==========================================
  {
    id: 'kepler_planetary_orbits',
    title: "Kepler's Laws & Gravitational Planetary Orbits",
    category: 'Physics',
    summary: "Simulating elliptical orbits around a central star, demonstrating equal areas in equal times (Kepler's 2nd Law) and speed variation between perihelion and aphelion.",
    formula: 'dA/dt = constant, T² ∝ a³, F = G·M·m / r²',
    duration_seconds: 15,
    default_controls: { eccentricity: 60 },
    renderType: 'orbit',
    narration: [
      'Planets orbit the Sun in elliptical paths with the Sun located at one focus.',
      'As a planet nears the Sun at perihelion, gravitational acceleration increases its orbital velocity.',
      'The imaginary line connecting the Sun and planet sweeps out equal areas during equal intervals of time.'
    ],
    steps: [
      { t: 0, action: 'ellipse', label: 'Elliptical Orbit & Sun at Focus', highlight: 'orbit' },
      { t: 5, action: 'sweep', label: 'Sweeping Equal Areas in Equal Times', highlight: 'sector' },
      { t: 10, action: 'velocity', label: 'Perihelion Acceleration vs Aphelion', highlight: 'speed' }
    ]
  },
  {
    id: 'wave_double_slit',
    title: 'Wave Interference & The Young Double Slit Experiment',
    category: 'Physics',
    summary: 'Coherent wavefronts passing through two narrow slits creating alternating constructive (bright) and destructive (dark) interference fringes on a detector screen.',
    formula: 'd · sin(θ) = m · λ (Constructive Interference)',
    duration_seconds: 14,
    default_controls: { wavelength: 35 },
    renderType: 'wave',
    narration: [
      'A plane wave encounters a barrier with two microscopic parallel slits.',
      'Each slit acts as a new source of circular waves spreading outward according to Huygens principle.',
      'Where wave crests meet crests, constructive interference produces bright bands on the detector.'
    ],
    steps: [
      { t: 0, action: 'plane_wave', label: 'Incoming Coherent Wavefront', highlight: 'plane' },
      { t: 4, action: 'slits', label: 'Diffraction from Slits S₁ and S₂', highlight: 'circular' },
      { t: 9, action: 'fringes', label: 'Interference Fringes on Screen', highlight: 'screen' }
    ]
  },
  {
    id: 'doppler_effect',
    title: 'The Doppler Effect: Sound & Light Wave Shifts',
    category: 'Physics',
    summary: 'Visualizing how a moving source compresses waves in the direction of motion (higher pitch/blueshift) and stretches them behind (lower pitch/redshift).',
    formula: "f' = f · (v ± v_obs) / (v ∓ v_source)",
    duration_seconds: 12,
    default_controls: { sourceSpeed: 65 },
    renderType: 'doppler',
    narration: [
      'A stationary sound source emits concentric circular wavefronts at regular intervals.',
      'When the source moves forward, each new wave is emitted closer to the previous wave in front.',
      'An observer ahead detects compressed wavefronts of higher frequency, while an observer behind hears lower frequency.'
    ],
    steps: [
      { t: 0, action: 'stationary', label: 'Stationary Concentric Wavefronts', highlight: 'circles' },
      { t: 4, action: 'moving', label: 'Moving Source Compressing Forward Waves', highlight: 'compressed' },
      { t: 8, action: 'shift', label: 'Blueshift (Front) vs Redshift (Back)', highlight: 'shift' }
    ]
  },
  {
    id: 'double_pendulum_chaos',
    title: 'Double Pendulum: Chaos & Sensitivity to Initial Conditions',
    category: 'Physics',
    summary: 'A simple deterministic physical system whose non-linear equations produce beautiful, unpredictable chaotic motion where tiny micro-differences diverge exponentially.',
    formula: 'Lyapunov Exponent λ > 0 (Deterministic Chaos)',
    duration_seconds: 15,
    default_controls: { gravity: 98 },
    renderType: 'pendulum',
    narration: [
      'A secondary pendulum attached to the bob of a primary pendulum forms a double pendulum.',
      'Even though governed strictly by Newton’s laws with zero randomness, the trajectory is non-linear.',
      'Releasing two double pendulums with a microscopic difference causes their paths to completely diverge.'
    ],
    steps: [
      { t: 0, action: 'setup', label: 'Two-Link Compound Pendulum', highlight: 'rods' },
      { t: 4, action: 'motion', label: 'Complex Non-Linear Oscillations', highlight: 'trajectory' },
      { t: 9, action: 'diverge', label: 'Chaotic Divergence & Attractor Trace', highlight: 'chaos' }
    ]
  },
  {
    id: 'snell_law_refraction',
    title: "Snell's Law: Refraction & Fermat's Principle of Least Time",
    category: 'Physics',
    summary: "Visualizing why light bends when transitioning between media of different optical densities (e.g. air into water): light always takes the path of minimum total time.",
    formula: 'n₁ · sin(θ₁) = n₂ · sin(θ₂)',
    duration_seconds: 12,
    default_controls: { n2: 150 },
    renderType: 'optics',
    narration: [
      'Light travels slower in denser optical media such as glass or water than in air.',
      'To minimize the total travel time between two points, the light ray bends at the boundary.',
      'The ratio of the sines of the angles of incidence and refraction equals the ratio of refractive indices.'
    ],
    steps: [
      { t: 0, action: 'ray_in', label: 'Incident Light Ray at Angle θ₁', highlight: 'incident' },
      { t: 4, action: 'boundary', label: 'Interface Between Medium 1 and Medium 2', highlight: 'interface' },
      { t: 8, action: 'refracted', label: 'Refracted Ray Bending Toward Normal (θ₂)', highlight: 'refracted' }
    ]
  },
  {
    id: 'special_relativity_dilation',
    title: 'Special Relativity: Light Clock & Time Dilation',
    category: 'Physics',
    summary: 'Einstein light clock thought experiment: because the speed of light c is constant for all observers, a moving clock must tick slower relative to a stationary observer.',
    formula: 'Δt = Δt₀ / √(1 - v²/c²)',
    duration_seconds: 14,
    default_controls: { velocity: 80 },
    renderType: 'gravity',
    narration: [
      'Imagine a clock that measures time by bouncing a photon between two parallel mirrors.',
      'When the clock moves sideways at speed v, the light pulse must travel along a longer diagonal path.',
      'Since the speed of light c is universally constant, the moving clock takes longer between ticks.'
    ],
    steps: [
      { t: 0, action: 'rest_clock', label: 'Stationary Light Clock (Vertical Path)', highlight: 'rest' },
      { t: 5, action: 'moving_clock', label: 'Moving Light Clock (Diagonal Path)', highlight: 'diagonal' },
      { t: 10, action: 'dilation', label: 'Lorentz Factor γ & Time Dilation', highlight: 'formula' }
    ]
  },
  {
    id: 'black_hole_lensing',
    title: 'Black Hole Event Horizon & Gravitational Lensing',
    category: 'Physics',
    summary: 'Einstein General Relativity: an intense gravitational well curving spacetime so steeply that even light rays bend, creating Einstein rings and a photon sphere.',
    formula: 'R_s = 2GM / c² (Schwarzschild Radius)',
    duration_seconds: 14,
    default_controls: { mass: 120 },
    renderType: 'orbit',
    narration: [
      'Mass curves spacetime around it according to Einstein’s general theory of relativity.',
      'Light rays passing near a black hole are strongly deflected, acting as a massive cosmic lens.',
      'Inside the event horizon, spacetime curves into a singularity where escape velocity exceeds light.'
    ],
    steps: [
      { t: 0, action: 'horizon', label: 'Schwarzschild Event Horizon R_s', highlight: 'horizon' },
      { t: 5, action: 'accretion', label: 'Glowing Accretion Disk Orbiting at Relativistic Speeds', highlight: 'disk' },
      { t: 9, action: 'lensing', label: 'Gravitational Lensing & Photon Sphere Ring', highlight: 'lensing' }
    ]
  },
  {
    id: 'carnot_heat_engine',
    title: 'Carnot Heat Engine & The Limits of Efficiency',
    category: 'Physics',
    summary: 'The idealized thermodynamic cycle (isothermal expansion, adiabatic expansion, isothermal compression, adiabatic compression) defining maximum possible engine efficiency.',
    formula: 'η_max = 1 - (T_cold / T_hot)',
    duration_seconds: 14,
    default_controls: { Thot: 200, Tcold: 100 },
    renderType: 'calculus',
    narration: [
      'The Carnot cycle represents the absolute maximum efficiency achievable by any heat engine.',
      'Heat enters at high temperature T_hot during reversible isothermal expansion.',
      'No engine can be one hundred percent efficient because some heat must always be rejected to T_cold.'
    ],
    steps: [
      { t: 0, action: 'pv_diagram', label: 'Pressure vs Volume (P-V) State Diagram', highlight: 'pv' },
      { t: 4, action: 'expansion', label: 'Isothermal & Adiabatic Expansion Stages', highlight: 'top' },
      { t: 9, action: 'compression', label: 'Compression Cycle & Enclosed Work W', highlight: 'work' }
    ]
  },
  {
    id: 'electromagnetic_induction',
    title: "Faraday's Law & Electromagnetic Induction",
    category: 'Physics',
    summary: 'A changing magnetic flux through a conducting loop inducing an electromotive force (EMF), visualized with magnetic field lines and induced current.',
    formula: 'EMF = - dΦ_B / dt (Lenz\'s Law)',
    duration_seconds: 12,
    default_controls: { magnetSpeed: 60 },
    renderType: 'wave',
    narration: [
      'Moving a permanent magnet through a wire coil changes the magnetic flux passing through the loop.',
      'According to Faraday’s law, this rate of change induces an electric voltage across the coil.',
      'Lenz’s law states the induced current always opposes the original magnetic change that created it.'
    ],
    steps: [
      { t: 0, action: 'magnet', label: 'Bar Magnet with Magnetic Field Lines', highlight: 'magnet' },
      { t: 4, action: 'move', label: 'Entering Coil: Changing Flux dΦ/dt', highlight: 'flux' },
      { t: 8, action: 'current', label: 'Induced Current & Deflection on Galvanometer', highlight: 'current' }
    ]
  },
  {
    id: 'projectile_motion',
    title: 'Parabolic Projectile Motion in a Gravity Field',
    category: 'Physics',
    summary: 'Decomposing 2D projectile motion into independent constant-velocity horizontal motion (v_x) and constant-acceleration vertical motion (v_y = v₀ - gt).',
    formula: 'y(x) = x·tan(θ) - [g / (2v₀² cos²(θ))] · x²',
    duration_seconds: 12,
    default_controls: { angle: 45, speed: 120 },
    renderType: 'calculus',
    narration: [
      'Ignoring air resistance, horizontal and vertical components of motion are completely independent.',
      'The horizontal velocity remains strictly constant throughout the entire trajectory.',
      'Gravity continuously pulls the projectile downward, forming a symmetric parabolic arc.'
    ],
    steps: [
      { t: 0, action: 'launch', label: 'Launch at Angle θ and Velocity v₀', highlight: 'vector' },
      { t: 4, action: 'apex', label: 'Reaching Maximum Apex Height (v_y = 0)', highlight: 'apex' },
      { t: 8, action: 'impact', label: 'Landing at Maximum Range R = (v₀² sin 2θ)/g', highlight: 'range' }
    ]
  },
  {
    id: 'quantum_harmonic_oscillator',
    title: 'Quantum Harmonic Oscillator Wavefunctions (Ψ_n)',
    category: 'Physics',
    summary: 'The quantized energy levels (E_n = (n + 1/2)ℏω) and stationary probability density states of a quantum particle trapped in a parabolic potential well.',
    formula: 'E_n = (n + 1/2) ℏω, -ℏ²/2m · d²Ψ/dx² + 1/2 mω²x² Ψ = E Ψ',
    duration_seconds: 14,
    default_controls: { quantumState: 2 },
    renderType: 'wave',
    narration: [
      'In quantum mechanics, a particle trapped in a potential well cannot have arbitrary energy.',
      'Energy is quantized into discrete levels with ground state energy greater than zero.',
      'The square of the wavefunction magnitude gives the probability of finding the particle at any point.'
    ],
    steps: [
      { t: 0, action: 'potential', label: 'Parabolic Potential Well V(x) = 1/2 k x²', highlight: 'parabola' },
      { t: 5, action: 'wavefunctions', label: 'Hermite Polynomial Wavefunctions Ψ_n(x)', highlight: 'wave' },
      { t: 9, action: 'probability', label: 'Probability Density |Ψ_n(x)|²', highlight: 'prob' }
    ]
  },
  {
    id: 'photoelectric_effect',
    title: 'The Photoelectric Effect & Photon Energy Packets',
    category: 'Physics',
    summary: "Einstein Nobel-winning insight: light delivers energy in discrete quantized packets (photons, E = hf) that eject electrons only when exceeding work function Φ.",
    formula: 'K_max = h·f - Φ',
    duration_seconds: 12,
    default_controls: { frequency: 75 },
    renderType: 'doppler',
    narration: [
      'Shining light on a clean metal surface can knock electrons free.',
      'Below a specific threshold frequency, zero electrons are ejected no matter how bright the beam.',
      'Increasing frequency increases the kinetic energy of each ejected electron, proving light consists of photons.'
    ],
    steps: [
      { t: 0, action: 'metal', label: 'Metal Lattice & Bound Electrons', highlight: 'metal' },
      { t: 4, action: 'photons', label: 'Incoming Photons with Energy E = hf', highlight: 'photons' },
      { t: 8, action: 'ejection', label: 'Ejected Photoelectrons with Kinetic Energy', highlight: 'electrons' }
    ]
  },
  {
    id: 'bernoulli_principle',
    title: "Bernoulli's Principle & Airfoil Aerodynamic Lift",
    category: 'Physics',
    summary: 'Fluid dynamics: as flow speed increases, internal static pressure decreases, producing an upward lift force across an asymmetric airplane wing.',
    formula: 'P + 1/2 ρv² + ρgh = constant',
    duration_seconds: 12,
    default_controls: { airspeed: 85 },
    renderType: 'optics',
    narration: [
      'Fluid streamlines moving over the curved upper surface of an airfoil accelerate to higher velocity.',
      'According to Bernoulli’s equation, higher velocity causes a drop in static air pressure above the wing.',
      'The higher pressure beneath pushes upward against the lower pressure above, creating net aerodynamic lift.'
    ],
    steps: [
      { t: 0, action: 'airfoil', label: 'Airfoil Cross-Section in Uniform Flow', highlight: 'wing' },
      { t: 4, action: 'streamlines', label: 'Accelerated Upper Streamlines (Low Pressure)', highlight: 'top' },
      { t: 8, action: 'lift_vector', label: 'Upward Aerodynamic Lift Vector F_lift', highlight: 'lift' }
    ]
  },
  {
    id: 'newton_cradle_momentum',
    title: "Newton's Cradle: Elastic Momentum & Energy Conservation",
    category: 'Physics',
    summary: 'A series of identical steel spheres demonstrating conservation of both linear momentum and kinetic energy during nearly elastic physical collisions.',
    formula: '∑ m·v_initial = ∑ m·v_final, ∑ 1/2 m·v² = constant',
    duration_seconds: 12,
    default_controls: { ballsToDrop: 1 },
    renderType: 'pendulum',
    narration: [
      'Pulling back and releasing one sphere strikes the stationary row.',
      'Compressional shockwaves travel through the intermediate steel spheres almost instantaneously.',
      'Because both total momentum and kinetic energy must be conserved, exactly one sphere swings out at the opposite end.'
    ],
    steps: [
      { t: 0, action: 'pull', label: 'Displacing Sphere to Potential Height h', highlight: 'sphere1' },
      { t: 4, action: 'collision', label: 'Elastic Shockwave Propagation', highlight: 'impact' },
      { t: 8, action: 'rebound', label: 'Opposite Sphere Swings Out to Equal Height', highlight: 'opposite' }
    ]
  },
  {
    id: 'resonance_standing_waves',
    title: 'Harmonic Resonance & Standing Waves on a String',
    category: 'Physics',
    summary: 'Visualizing nodes (zero motion) and antinodes (maximum amplitude) created by the superposition of identical waves traveling in opposite directions.',
    formula: 'f_n = n · (v / 2L), n = 1, 2, 3...',
    duration_seconds: 12,
    default_controls: { harmonic: 3 },
    renderType: 'wave',
    narration: [
      'When waves reflect between fixed ends of a string, traveling waves interfere with their reflections.',
      'At resonant frequencies, nodes of zero motion form at fixed intervals along the length.',
      'Antinodes vibrate with maximum amplitude, storing vibrational energy efficiently.'
    ],
    steps: [
      { t: 0, action: 'string', label: 'Taut String Fixed at Both Ends (Length L)', highlight: 'string' },
      { t: 4, action: 'interfere', label: 'Superposition of Left & Right Traveling Waves', highlight: 'super' },
      { t: 8, action: 'standing', label: 'Stationary Nodes & Vibrating Antinodes', highlight: 'nodes' }
    ]
  },
  {
    id: 'centripetal_acceleration',
    title: 'Centripetal Force & Vector Acceleration in Uniform Circular Motion',
    category: 'Physics',
    summary: 'Even at constant speed v, an object moving in a circle is continuously accelerating toward the center because its velocity direction is constantly rotating.',
    formula: 'a_c = v² / r, F_c = m · v² / r',
    duration_seconds: 12,
    default_controls: { radius: 130, omega: 50 },
    renderType: 'orbit',
    narration: [
      'An object rotates along a circular path with constant orbital speed.',
      'The velocity vector is always tangent to the trajectory, changing direction at every moment.',
      'Because velocity changes direction, an acceleration vector continuously points directly toward the center.'
    ],
    steps: [
      { t: 0, action: 'circle', label: 'Circular Trajectory & Tangential Velocity Vector', highlight: 'tangent' },
      { t: 4, action: 'force', label: 'Centripetal Acceleration Inward Vector', highlight: 'center' },
      { t: 8, action: 'loop', label: 'Continuous Uniform Vector Rotation', highlight: 'loop' }
    ]
  },
  {
    id: 'total_internal_reflection',
    title: 'Total Internal Reflection & Fiber Optic Waveguides',
    category: 'Physics',
    summary: 'When light in a denser medium strikes a boundary at an angle greater than critical angle θ_c, 100% of the light reflects internally, enabling fiber optic internet.',
    formula: 'sin(θ_c) = n₂ / n₁ (for n₁ > n₂)',
    duration_seconds: 12,
    default_controls: { angle: 55 },
    renderType: 'optics',
    narration: [
      'Light traveling from glass into air bends away from the surface normal.',
      'At a critical angle of incidence, the refracted ray skims parallel along the boundary.',
      'Beyond this critical angle, zero light escapes and all energy reflects perfectly inside, guiding internet data over thousands of kilometers.'
    ],
    steps: [
      { t: 0, action: 'refract', label: 'Sub-Critical Angle: Partial Refraction & Reflection', highlight: 'partial' },
      { t: 4, action: 'critical', label: 'Critical Angle θ_c: Refraction at 90°', highlight: 'critical' },
      { t: 8, action: 'tir', label: 'Total Internal Reflection in Fiber Core', highlight: 'tir' }
    ]
  },
  {
    id: 'magnetic_lorentz_force',
    title: 'The Lorentz Force & Cyclotron Helical Particle Motion',
    category: 'Physics',
    summary: 'A charged particle moving through a magnetic field experiencing a perpendicular force (F = q(v × B)), curving into stable circles or helical spirals.',
    formula: 'F = q · (E + v × B)',
    duration_seconds: 14,
    default_controls: { bField: 60 },
    renderType: 'orbit',
    narration: [
      'A positive charge shoots into a uniform magnetic field pointing into the screen.',
      'The magnetic force acts perpendicular to both velocity and magnetic field vectors via the right-hand rule.',
      'Because the force is strictly perpendicular to motion, it does no work and bends the charge into circular orbits.'
    ],
    steps: [
      { t: 0, action: 'charge', label: 'Charged Particle Enters Magnetic Field B', highlight: 'charge' },
      { t: 4, action: 'rhr', label: 'Right-Hand Rule: Perpendicular Force F = q(v×B)', highlight: 'rhr' },
      { t: 8, action: 'cyclotron', label: 'Stable Circular Cyclotron Radius r = mv/qB', highlight: 'radius' }
    ]
  },
  {
    id: 'gravitational_slingshot',
    title: 'Gravitational Slingshot & Hyperbolic Flyby Maneuvers',
    category: 'Physics',
    summary: 'How NASA interplanetary probes (Voyager, Cassini, New Horizons) steal orbital momentum from Jupiter and Saturn to accelerate outward toward deep space.',
    formula: 'v_final = v_initial + 2 · V_planet (Maximum Boost)',
    duration_seconds: 14,
    default_controls: { flybyDist: 70 },
    renderType: 'orbit',
    narration: [
      'A spacecraft approaches a massive moving planet along a hyperbolic flyby trajectory.',
      'In the planet’s rest frame, the spacecraft enters and leaves with identical speed.',
      'In the Sun’s frame of reference, the probe gains up to twice the planet’s orbital velocity without expending any rocket fuel.'
    ],
    steps: [
      { t: 0, action: 'approach', label: 'Spacecraft Approaching Moving Planet', highlight: 'probe' },
      { t: 5, action: 'hyperbola', label: 'Deep Gravitational Well Deflection', highlight: 'curve' },
      { t: 9, action: 'boost', label: 'Hyper-Accelerated Slingshot Exit Velocity', highlight: 'boost' }
    ]
  },
  {
    id: 'archimedes_buoyancy',
    title: "Archimedes Principle: Buoyancy & Displaced Fluid",
    category: 'Physics',
    summary: 'Any object submerged in fluid experiences an upward buoyant force equal to the weight of fluid displaced by the object.',
    formula: 'F_buoyant = ρ_fluid · V_displaced · g',
    duration_seconds: 12,
    default_controls: { density: 85 },
    renderType: 'algebra',
    narration: [
      'Fluid pressure increases with depth due to the weight of the liquid column above.',
      'The pressure on the bottom of a submerged block is therefore higher than on the top.',
      'This upward vertical pressure differential produces the buoyant force that keeps massive steel ships floating.'
    ],
    steps: [
      { t: 0, action: 'water', label: 'Liquid Reservoir with Depth Pressure Gradient', highlight: 'water' },
      { t: 4, action: 'submerge', label: 'Submerged Volume Displacing Fluid Mass', highlight: 'displaced' },
      { t: 8, action: 'float', label: 'Equilibrium: Buoyant Force = Object Weight', highlight: 'buoyancy' }
    ]
  },

  // ==========================================
  // 3. CHEMISTRY & MOLECULAR (15 Concepts)
  // ==========================================
  {
    id: 'bohr_atomic_model',
    title: 'The Bohr Model & Quantized Electron Energy Levels',
    category: 'Chemistry',
    summary: 'Visualizing quantized electron orbits around the nucleus, showing photon emission when an electron jumps to a lower energy level (ΔE = hf).',
    formula: 'ΔE = E_final - E_initial = h · f = h · c / λ',
    duration_seconds: 14,
    default_controls: { shell: 3 },
    renderType: 'bohr',
    narration: [
      'Electrons orbit the dense atomic nucleus in discrete, stable quantized shells designated n equals 1, 2, 3.',
      'When an electron absorbs a photon, it jumps to a higher, excited orbital shell.',
      'Dropping back down to a lower shell emits a single photon of precise wavelength, generating atomic emission lines.'
    ],
    steps: [
      { t: 0, action: 'nucleus', label: 'Dense Positive Nucleus (Protons & Neutrons)', highlight: 'nucleus' },
      { t: 4, action: 'shells', label: 'Quantized Electron Shells (n=1, 2, 3)', highlight: 'shells' },
      { t: 8, action: 'jump', label: 'Quantum Jump & Photon Emission (ΔE = hf)', highlight: 'photon' }
    ]
  },
  {
    id: 'covalent_vs_ionic_bonding',
    title: 'Chemical Bonds: Electron Sharing vs Ionic Transfer',
    category: 'Chemistry',
    summary: 'Comparing covalent bonds (shared electron pairs in H₂O/CH₄) with ionic bonds (full electron transfer in NaCl forming crystalline lattices).',
    formula: 'Na + Cl → Na⁺ + Cl⁻ → NaCl (Lattice Energy)',
    duration_seconds: 14,
    default_controls: { electronegativity: 70 },
    renderType: 'bohr',
    narration: [
      'When elements have similar electronegativities, they share valence electrons to form covalent bonds.',
      'When electronegativity difference is large, a valence electron transfers completely from metal to non-metal.',
      'The resulting opposite ions attract strongly through electrostatic Coulomb forces, assembling into cubic salt crystals.'
    ],
    steps: [
      { t: 0, action: 'atoms', label: 'Neutral Atoms Approaching with Valence Orbitals', highlight: 'valence' },
      { t: 5, action: 'transfer', label: 'Electron Transfer Producing Na⁺ and Cl⁻ Ions', highlight: 'transfer' },
      { t: 9, action: 'lattice', label: 'Electrostatic Assembly into 3D Crystal Grid', highlight: 'lattice' }
    ]
  },
  {
    id: 'water_dipole_hydrogen_bonding',
    title: 'Water Molecule Dipole & Hydrogen Bonding Network',
    category: 'Chemistry',
    summary: 'Oxygen higher electronegativity pulling electron density to create partial charges (δ⁻ and δ⁺), explaining surface tension, high heat capacity, and ice floating.',
    formula: 'Dipole Moment μ = q · d, Bond Angle ≈ 104.5°',
    duration_seconds: 12,
    default_controls: { bondStrength: 65 },
    renderType: 'bohr',
    narration: [
      'Oxygen pulls the shared electrons closer than hydrogen, generating a permanent electrical dipole moment.',
      'The partial positive hydrogen of one molecule is electrostatically attracted to the partial negative oxygen of another.',
      'This extensive hydrogen bond network gives water its extraordinarily high boiling point and makes ice expand.'
    ],
    steps: [
      { t: 0, action: 'h2o', label: 'Bent Water Molecule Geometry (104.5°)', highlight: 'molecule' },
      { t: 4, action: 'dipoles', label: 'Partial Charges: Oxygen δ⁻ and Hydrogens δ⁺', highlight: 'charges' },
      { t: 8, action: 'network', label: 'Intermolecular Hydrogen Bonding Lattice', highlight: 'h_bonds' }
    ]
  },
  {
    id: 'ideal_gas_law',
    title: 'Kinetic Molecular Theory & The Ideal Gas Law',
    category: 'Chemistry',
    summary: 'Gas molecules colliding elastically against container walls, showing how temperature, volume, and particle count govern pressure: PV = nRT.',
    formula: 'P · V = n · R · T, P = 1/3 (N/V) m v_rms²',
    duration_seconds: 12,
    default_controls: { temp: 80, vol: 60 },
    renderType: 'orbit',
    narration: [
      'Gases consist of countless microscopic particles in continuous, random thermal motion.',
      'Gas pressure results directly from the cumulative force of millions of particle collisions against the walls.',
      'Increasing temperature increases particle velocities, causing pressure to rise proportionally if volume is fixed.'
    ],
    steps: [
      { t: 0, action: 'container', label: 'Enclosed Gas Container with Volume V', highlight: 'box' },
      { t: 4, action: 'particles', label: 'Elastic Molecular Collisions with Walls', highlight: 'collisions' },
      { t: 8, action: 'equation', label: 'PV = nRT Thermodynamic Equilibrium', highlight: 'pv' }
    ]
  },
  {
    id: 'catalyst_activation_energy',
    title: 'Chemical Kinetics: Catalyst & Activation Energy (E_a)',
    category: 'Chemistry',
    summary: 'Reaction energy profile showing how catalysts lower the activation energy barrier without changing the net enthalpy change ΔH of the reaction.',
    formula: 'k = A · e^(-E_a / RT) (Arrhenius Equation)',
    duration_seconds: 12,
    default_controls: { barrier: 50 },
    renderType: 'calculus',
    narration: [
      'Molecules must collide with sufficient kinetic energy to overcome the activation energy barrier and react.',
      'A catalyst provides an alternate transition state mechanism requiring far less activation energy.',
      'By lowering this threshold barrier, a much larger fraction of molecular collisions successfully yield products.'
    ],
    steps: [
      { t: 0, action: 'uncatalyzed', label: 'High Uncatalyzed Activation Energy Peak E_a', highlight: 'high_barrier' },
      { t: 4, action: 'catalyst', label: 'Catalyst Lowering Activation Barrier', highlight: 'catalyst' },
      { t: 8, action: 'reaction_rate', label: 'Accelerated Exponential Reaction Rate k', highlight: 'rate' }
    ]
  },
  {
    id: 'acid_base_ph_scale',
    title: 'The Logarithmic pH Scale & Hydronium Ion Concentration',
    category: 'Chemistry',
    summary: 'Visualizing hydronium [H₃O⁺] vs hydroxide [OH⁻] ions across the 0 to 14 logarithmic scale, showing a 10-fold change in concentration per pH unit.',
    formula: 'pH = -log₁₀[H⁺], [H⁺][OH⁻] = 10⁻¹⁴ (at 25°C)',
    duration_seconds: 12,
    default_controls: { phValue: 70 },
    renderType: 'algebra',
    narration: [
      'Pure neutral water constantly undergoes self-ionization into equal numbers of hydronium and hydroxide ions.',
      'Acids introduce excess hydronium ions, driving pH below seven, while bases absorb them.',
      'Because pH is a logarithmic scale, a drop from pH 7 to pH 5 represents a hundred-fold increase in acidity.'
    ],
    steps: [
      { t: 0, action: 'scale', label: 'Logarithmic Color Scale from 0 to 14', highlight: 'spectrum' },
      { t: 4, action: 'neutral', label: 'Neutral Water: pH 7 ([H⁺] = 10⁻⁷ M)', highlight: 'neutral' },
      { t: 8, action: 'acidic_basic', label: 'Concentration Shifts: Acids vs Bases', highlight: 'ions' }
    ]
  },
  {
    id: 'le_chatelier_equilibrium',
    title: "Le Chatelier's Principle & Dynamic Equilibrium",
    category: 'Chemistry',
    summary: 'A reversible chemical reaction at dynamic equilibrium adjusting its forward and reverse rates to counteract external stresses in pressure, temperature, or concentration.',
    formula: 'K_eq = [C]^c [D]^d / ([A]^a [B]^b) = constant',
    duration_seconds: 14,
    default_controls: { pressure: 50 },
    renderType: 'wave',
    narration: [
      'At chemical equilibrium, forward and reverse reactions proceed at precisely equal rates.',
      'When an external stress such as increased pressure is applied, the system counteracts that change.',
      'The equilibrium position shifts toward whichever side has fewer gas molecules until balance is restored.'
    ],
    steps: [
      { t: 0, action: 'equilibrium', label: 'Dynamic Balance: Rate_forward = Rate_reverse', highlight: 'rates' },
      { t: 5, action: 'stress', label: 'Applying Pressure Stress to the Vessel', highlight: 'pressure' },
      { t: 9, action: 'shift', label: 'Equilibrium Shift Counteracting Disturbance', highlight: 'shift' }
    ]
  },
  {
    id: 'galvanic_cell_redox',
    title: 'Galvanic Electrochemical Cell & Electron Flow',
    category: 'Chemistry',
    summary: 'Zinc oxidation at the anode generating electrons that flow through an external wire to reduce copper ions at the cathode, powered by a salt bridge.',
    formula: 'Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s), E° = +1.10 V',
    duration_seconds: 14,
    default_controls: { voltage: 110 },
    renderType: 'bohr',
    narration: [
      'Spontaneous redox reactions can drive an external electrical circuit.',
      'Zinc atoms lose electrons at the negative anode and dissolve into solution as zinc cations.',
      'Electrons flow through the wire, powering a light bulb before reducing copper ions to solid copper at the cathode.'
    ],
    steps: [
      { t: 0, action: 'electrodes', label: 'Zinc Anode (-) and Copper Cathode (+)', highlight: 'electrodes' },
      { t: 4, action: 'electrons', label: 'Electron Current Flow Through Wire (1.10 V)', highlight: 'wire' },
      { t: 9, action: 'salt_bridge', label: 'Ion Migration Through Salt Bridge', highlight: 'bridge' }
    ]
  },
  {
    id: 'periodic_table_electronegativity',
    title: 'Periodic Trends: Electronegativity & Atomic Radius',
    category: 'Chemistry',
    summary: 'Visualizing how effective nuclear charge pulls electron clouds inward across periods (decreasing radius, increasing electronegativity toward Fluorine).',
    formula: 'Z_eff = Z - S (Effective Nuclear Charge)',
    duration_seconds: 12,
    default_controls: { period: 3 },
    renderType: 'bohr',
    narration: [
      'As you move from left to right across a period, protons are added to the nucleus without adding new shielding shells.',
      'This higher effective nuclear charge pulls the electron cloud tighter, reducing atomic radius.',
      'Consequently, electronegativity reaches its peak at fluorine in the top-right corner of the table.'
    ],
    steps: [
      { t: 0, action: 'table', label: 'Periodic Table Grid & Energy Shells', highlight: 'grid' },
      { t: 4, action: 'radius', label: 'Atomic Radius Shrinking Across Period', highlight: 'radius' },
      { t: 8, action: 'electroneg', label: 'Electronegativity Cresting at Fluorine (3.98)', highlight: 'peak' }
    ]
  },
  {
    id: 'molecular_geometry_vsepr',
    title: 'VSEPR Theory: 3D Molecular Orbital Geometry',
    category: 'Chemistry',
    summary: 'Valence Shell Electron Pair Repulsion theory showing how electron pairs repel each other to form Linear (180°), Trigonal Planar (120°), and Tetrahedral (109.5°) shapes.',
    formula: 'Repulsion: Lone Pair-Lone Pair > Lone Pair-Bond > Bond-Bond',
    duration_seconds: 12,
    default_controls: { pairs: 4 },
    renderType: 'bohr',
    narration: [
      'Negatively charged electron pairs in valence orbitals push each other as far apart as possible.',
      'Two electron pairs produce a linear geometry with one hundred eighty degree separation.',
      'Four bonding pairs arrange themselves into a three-dimensional tetrahedron with one hundred nine point five degrees.'
    ],
    steps: [
      { t: 0, action: 'central_atom', label: 'Central Atom with Valence Electron Cloud', highlight: 'center' },
      { t: 4, action: 'repulsion', label: 'Electrostatic Repulsion Forces Pushing Apart', highlight: 'forces' },
      { t: 8, action: 'tetrahedral', label: 'Stable Tetrahedral Equilibrium (109.5°)', highlight: 'shape' }
    ]
  },

  // ==========================================
  // 4. COMPUTER SCIENCE & AI (15 Concepts)
  // ==========================================
  {
    id: 'neural_network_forward',
    title: 'Artificial Neural Network: Forward Propagation',
    category: 'Computer Science & AI',
    summary: 'Input features flowing through interconnected layers, multiplied by synaptic weights (W), summed with bias (b), and activated via ReLU / Sigmoid.',
    formula: 'a^[l] = σ(W^[l] · a^[l-1] + b^[l])',
    duration_seconds: 14,
    default_controls: { layerSize: 4 },
    renderType: 'neural',
    narration: [
      'Input numerical data enters the network through sensory input neurons.',
      'Each connection multiplies the signal by a tunable synaptic weight and adds a bias offset.',
      'Non-linear activation functions allow deep networks to learn complex decision boundaries.'
    ],
    steps: [
      { t: 0, action: 'inputs', label: 'Input Layer Neurons (Features x₁, x₂)', highlight: 'inputs' },
      { t: 4, action: 'hidden', label: 'Weighted Sum & Synaptic Forward Flow', highlight: 'synapses' },
      { t: 9, action: 'output', label: 'Output Classification Probability', highlight: 'output' }
    ]
  },
  {
    id: 'gradient_descent_loss',
    title: 'Gradient Descent Optimization & Loss Landscape',
    category: 'Computer Science & AI',
    summary: 'A machine learning optimizer descending the steep slopes of a 3D error surface toward the global minimum using learning rate parameter α.',
    formula: 'θ_{t+1} = θ_t - α · ∇L(θ)',
    duration_seconds: 14,
    default_controls: { learningRate: 30 },
    renderType: 'calculus',
    narration: [
      'Training a machine learning model is equivalent to finding the lowest point on a loss surface.',
      'The gradient vector points in the direction of steepest loss increase.',
      'Taking small iterative steps in the opposite direction guides parameters toward the optimal minimum.'
    ],
    steps: [
      { t: 0, action: 'loss_surface', label: '3D Convex Loss Function Landscape L(θ)', highlight: 'surface' },
      { t: 4, action: 'gradient_vector', label: 'Calculating Gradient ∇L(θ) Direction', highlight: 'gradient' },
      { t: 8, action: 'minimum', label: 'Convergence at Optimal Loss Minimum', highlight: 'converged' }
    ]
  },
  {
    id: 'transformer_self_attention',
    title: 'Transformer Self-Attention: Query, Key & Value (Q, K, V)',
    category: 'Computer Science & AI',
    summary: 'How modern Large Language Models (LLMs) calculate attention weights between all tokens in a sentence using matrix dot-products: Softmax(Q·Kᵀ / √d_k) · V.',
    formula: 'Attention(Q, K, V) = Softmax(Q · Kᵀ / √d_k) · V',
    duration_seconds: 14,
    default_controls: { headCount: 4 },
    renderType: 'neural',
    narration: [
      'Every word in a sequence is transformed into Query, Key, and Value vectors.',
      'Dot products between Queries and Keys determine how much attention each word should pay to every other word.',
      'Multiplying by the Value matrix synthesizes contextualized representations that understand entire sentences.'
    ],
    steps: [
      { t: 0, action: 'tokens', label: 'Input Token Embeddings ("The animal didn\'t cross...")', highlight: 'tokens' },
      { t: 5, action: 'attention_matrix', label: 'Dot-Product Attention Affinity Heatmap Q·Kᵀ', highlight: 'matrix' },
      { t: 9, action: 'context_vectors', label: 'Synthesized Contextual Output Vectors', highlight: 'values' }
    ]
  },
  {
    id: 'binary_search_tree',
    title: 'Binary Search Tree & O(log N) Divide-and-Conquer',
    category: 'Computer Science & AI',
    summary: 'Searching a million items in just 20 comparisons by eliminating half the remaining search space at every single branch node.',
    formula: 'Search Complexity: O(log₂ N), 2²⁰ ≈ 1,000,000',
    duration_seconds: 12,
    default_controls: { target: 42 },
    renderType: 'sorting',
    narration: [
      'In a binary search tree, every node stores values smaller on the left and larger on the right.',
      'Comparing our target key with the root immediately cuts the entire search space in half.',
      'A dataset of one million records requires at most twenty comparisons to locate any key.'
    ],
    steps: [
      { t: 0, action: 'tree_root', label: 'Balanced Binary Search Tree with Root Node', highlight: 'root' },
      { t: 4, action: 'branching', label: 'Discarding Sub-trees: Left (<) or Right (>)', highlight: 'branch' },
      { t: 8, action: 'found', label: 'Target Located in Exactly O(log N) Steps', highlight: 'target' }
    ]
  },
  {
    id: 'quicksort_partitioning',
    title: 'Quicksort: Pivot Partitioning & Recursive Sorting',
    category: 'Computer Science & AI',
    summary: 'Visualizing Hoare partition scheme: choosing a pivot element, segregating smaller elements to the left and larger to the right, and sorting recursively in O(N log N).',
    formula: 'Average Time Complexity: O(N log N)',
    duration_seconds: 14,
    default_controls: { arraySize: 24 },
    renderType: 'sorting',
    narration: [
      'Quicksort selects a pivot element from an unsorted array of numbers.',
      'Two pointers scan inward, swapping out-of-order elements until smaller numbers are left and larger are right.',
      'Applying this divide-and-conquer strategy recursively sorts the entire array with optimal efficiency.'
    ],
    steps: [
      { t: 0, action: 'unsorted', label: 'Unsorted Bar Chart Array', highlight: 'bars' },
      { t: 4, action: 'pivot', label: 'Selecting Pivot & Swapping Out-of-Order Pairs', highlight: 'pivot' },
      { t: 9, action: 'sorted', label: 'Fully Ordered Array O(N log N)', highlight: 'sorted' }
    ]
  },
  {
    id: 'blockchain_cryptographic_hash',
    title: 'Blockchain: SHA-256 Hashing & Proof-of-Work Chaining',
    category: 'Computer Science & AI',
    summary: 'How blocks of transactions are cryptographically chained using previous block hashes, making tampering with past records mathematically impossible.',
    formula: 'Hash(Block_n) = SHA-256(Prev_Hash + Tx_Data + Nonce) < Target',
    duration_seconds: 14,
    default_controls: { difficulty: 3 },
    renderType: 'neural',
    narration: [
      'Each block contains a cryptographic cryptographic fingerprint of all transactions and the hash of the preceding block.',
      'Miners increment a random nonce until the block hash begins with a required number of leading zeroes.',
      'Modifying any single past transaction alters its hash, breaking the entire downstream chain of blocks.'
    ],
    steps: [
      { t: 0, action: 'blocks', label: 'Sequential Ledger Blocks Linked by Hashes', highlight: 'chain' },
      { t: 4, action: 'tamper', label: 'Altering Data in Block 2 Invalids Hash', highlight: 'broken' },
      { t: 8, action: 'proof_of_work', label: 'Cryptographic Immutability via Distributed Consensus', highlight: 'consensus' }
    ]
  },
  {
    id: 'convolutional_filters',
    title: 'Convolutional Neural Networks: 2D Feature Kernels',
    category: 'Computer Science & AI',
    summary: 'A 3x3 convolution kernel sliding across pixels to detect edges, corners, and textures, creating spatial feature activation maps for computer vision.',
    formula: 'FeatureMap(x, y) = ∑∑ Image(x+i, y+j) · Kernel(i, j)',
    duration_seconds: 12,
    default_controls: { kernelType: 1 },
    renderType: 'neural',
    narration: [
      'Computer vision models examine images by sliding small numerical filters called kernels across pixel grids.',
      'A Sobel kernel computes horizontal and vertical intensity gradients to locate sharp object outlines.',
      'Stacking convolutional layers enables AI to detect edges in early layers and complete faces in deep layers.'
    ],
    steps: [
      { t: 0, action: 'image_grid', label: 'Raw Input Pixel Matrix (Numbers 0-255)', highlight: 'pixels' },
      { t: 4, action: 'sliding_kernel', label: '3x3 Sliding Kernel Dot-Product', highlight: 'kernel' },
      { t: 8, action: 'edges', label: 'Synthesized Edge Activation Map', highlight: 'edges' }
    ]
  },
  {
    id: 'turing_machine_tape',
    title: 'The Universal Turing Machine: Foundation of Computing',
    category: 'Computer Science & AI',
    summary: 'Alan Turing 1936 mathematical model of computation: an infinite tape with symbols, a read/write head, and a state register capable of executing any algorithm.',
    formula: 'δ: Q × Γ → Q × Γ × {L, R}',
    duration_seconds: 14,
    default_controls: { tapeHead: 5 },
    renderType: 'sorting',
    narration: [
      'All modern computers, from supercomputers to smartphones, are equivalent to an abstract Turing machine.',
      'A read-write head scans symbols on an infinite tape and updates its internal state according to transition rules.',
      'Any problem computable by any physical computer can be computed by this simple theoretical tape device.'
    ],
    steps: [
      { t: 0, action: 'tape', label: 'Infinite Memory Tape with Binary Symbols {0, 1}', highlight: 'tape' },
      { t: 4, action: 'head_action', label: 'Read / Write Head Moving Left and Right', highlight: 'head' },
      { t: 9, action: 'state_trans', label: 'Finite State Register State Transitions', highlight: 'states' }
    ]
  },
  {
    id: 'logic_gates_adder',
    title: 'Logic Gates: Half Adder & Full Adder Binary Arithmetic',
    category: 'Computer Science & AI',
    summary: 'Building physical binary addition from fundamental semiconductor logic gates: XOR for the sum bit and AND for the carry bit.',
    formula: 'Sum = A ⊕ B, Carry = A · B',
    duration_seconds: 12,
    default_controls: { inA: 1, inB: 1 },
    renderType: 'algebra',
    narration: [
      'Computers execute arithmetic entirely using electrical voltage switches called logic gates.',
      'Combining an XOR gate and an AND gate produces a half-adder that adds two single-bit binary numbers.',
      'Chaining full-adders together enables microprocessors to calculate billions of arithmetic sums per second.'
    ],
    steps: [
      { t: 0, action: 'inputs', label: 'Binary Inputs A = 1 and B = 1', highlight: 'inputs' },
      { t: 4, action: 'gates', label: 'XOR Gate (Sum = 0) and AND Gate (Carry = 1)', highlight: 'gates' },
      { t: 8, action: 'result', label: 'Output: 1 + 1 = 10 in Binary (Decimal 2)', highlight: 'out' }
    ]
  },

  // ==========================================
  // 5. BIOLOGY & ASTRONOMY (15 Concepts)
  // ==========================================
  {
    id: 'dna_double_helix_replication',
    title: 'DNA Double Helix & Semi-Conservative Replication',
    category: 'Biology & Astronomy',
    summary: 'Visualizing the helical anti-parallel sugar-phosphate backbone and complementary base pairing (A-T with 2 hydrogen bonds, G-C with 3 hydrogen bonds).',
    formula: 'Complementary: A = T (2 H-bonds), G ≡ C (3 H-bonds)',
    duration_seconds: 15,
    default_controls: { pitch: 34 },
    renderType: 'dna',
    narration: [
      'DNA consists of two anti-parallel strands wrapped into a right-handed double helix.',
      'Adenine strictly pairs with thymine via two hydrogen bonds, and guanine pairs with cytosine via three.',
      'During replication, DNA helicase unzips the strands, allowing polymerases to build identical daughter copies.'
    ],
    steps: [
      { t: 0, action: 'helix', label: 'Rotating 3D DNA Double Helix', highlight: 'helix' },
      { t: 5, action: 'unzip', label: 'Helicase Unzipping Hydrogen Bonds at Replication Fork', highlight: 'fork' },
      { t: 10, action: 'replicate', label: 'Polymerase Synthesizing Complementary Strands', highlight: 'synthesis' }
    ]
  },
  {
    id: 'neuron_action_potential',
    title: 'Neuron Action Potential: Voltage Spike & Ion Channels',
    category: 'Biology & Astronomy',
    summary: 'The electrical pulse of human thought: sodium (Na⁺) rush causing rapid depolarization to +40 mV, followed by potassium (K⁺) repolarization.',
    formula: 'V_m: -70 mV (Rest) → -55 mV (Threshold) → +40 mV (Spike)',
    duration_seconds: 12,
    default_controls: { stim: 65 },
    renderType: 'calculus',
    narration: [
      'At rest, a neuron maintains an electric charge of negative seventy millivolts across its membrane.',
      'When incoming neurotransmitters trigger the negative fifty-five millivolt threshold, voltage-gated sodium channels burst open.',
      'Sodium ions rush inside, flipping membrane polarity to positive forty millivolts in less than two milliseconds.'
    ],
    steps: [
      { t: 0, action: 'resting', label: 'Resting Potential (-70 mV maintained by Na⁺/K⁺ pump)', highlight: 'rest' },
      { t: 4, action: 'depolarize', label: 'Sodium Influx: Rapid Depolarization Spike to +40 mV', highlight: 'spike' },
      { t: 8, action: 'refractory', label: 'Potassium Efflux: Repolarization & Refractory Period', highlight: 'repolarize' }
    ]
  },
  {
    id: 'photosynthesis_light_reaction',
    title: 'Photosynthesis: Photosystem II & Electron Transport',
    category: 'Biology & Astronomy',
    summary: 'Sunlight photons splitting water molecules in the thylakoid membrane, generating an electrochemical proton gradient that drives ATP synthase to produce chemical energy.',
    formula: '2 H₂O + light → O₂ + 4 H⁺ + 4 e⁻ → ATP + NADPH',
    duration_seconds: 14,
    default_controls: { sunlight: 80 },
    renderType: 'bohr',
    narration: [
      'Sunlight strikes chlorophyll pigments in Photosystem II, exciting valence electrons to high energy states.',
      'Water molecules are split into oxygen gas, protons, and replacement electrons.',
      'Protons pumped into the thylakoid lumen flow back through ATP synthase, spinning it like a turbine to produce ATP.'
    ],
    steps: [
      { t: 0, action: 'thylakoid', label: 'Thylakoid Membrane with Chlorophyll Pigments', highlight: 'membrane' },
      { t: 5, action: 'water_split', label: 'Photolysis: Splitting Water into Oxygen & Protons', highlight: 'photolysis' },
      { t: 9, action: 'atp_synthase', label: 'Proton Gradient Driving Rotary ATP Synthase', highlight: 'atp' }
    ]
  },
  {
    id: 'crispr_cas9_gene_editing',
    title: 'CRISPR-Cas9: Molecular Scissors & Precision Gene Editing',
    category: 'Biology & Astronomy',
    summary: 'A guide RNA (gRNA) matching a 20-base genomic target sequence and guiding the Cas9 endonuclease enzyme to make a clean double-strand DNA cut.',
    formula: 'Target Match: 20-nt Guide RNA + PAM Motif (5\'-NGG-3\')',
    duration_seconds: 14,
    default_controls: { specificity: 95 },
    renderType: 'dna',
    narration: [
      'Originally a bacterial immune defense against viruses, CRISPR has revolutionized genetics.',
      'A synthetic guide RNA sequence directs the Cas9 enzyme to a matching twenty-base code in the genome.',
      'Once locked onto the target sequence adjacent to a PAM site, Cas9 precisely cuts both DNA strands for editing.'
    ],
    steps: [
      { t: 0, action: 'cas9_complex', label: 'Cas9 Enzyme Complex Loaded with Guide RNA', highlight: 'complex' },
      { t: 5, action: 'scan', label: 'Scanning Genome for Complementary Target Sequence', highlight: 'scan' },
      { t: 9, action: 'cut', label: 'Precision Double-Strand DNA Cleavage', highlight: 'cut' }
    ]
  },
  {
    id: 'solar_fusion_pp_chain',
    title: 'Solar Core: Proton-Proton Nuclear Fusion Chain',
    category: 'Biology & Astronomy',
    summary: 'Four hydrogen protons fusing into a helium nucleus at 15 million Kelvin in the Sun core, converting mass directly into radiant energy via E = mc².',
    formula: '4 ¹H → ⁴He + 2 e⁺ + 2 ν_e + 26.7 MeV (E = mc²)',
    duration_seconds: 14,
    default_controls: { tempCore: 15 },
    renderType: 'bohr',
    narration: [
      'In the extreme pressure and temperature of the Sun’s core, hydrogen protons overcome electrostatic repulsion.',
      'Through quantum tunneling, protons fuse together through a multi-step chain into helium nuclei.',
      'The mass of the helium is zero point seven percent lighter than the four protons, with the difference radiating as sunlight.'
    ],
    steps: [
      { t: 0, action: 'protons', label: 'High-Velocity Hydrogen Protons in 15M K Plasma', highlight: 'plasma' },
      { t: 5, action: 'tunneling', label: 'Quantum Tunneling & Deuterium Formation', highlight: 'deuterium' },
      { t: 9, action: 'gamma_burst', label: 'Helium-4 Synthesis & 26.7 MeV Energy Release', highlight: 'energy' }
    ]
  },
  {
    id: 'plate_tectonics_subduction',
    title: 'Plate Tectonics: Subduction Zones & Continental Drift',
    category: 'Biology & Astronomy',
    summary: 'Dense oceanic crust sliding beneath lighter continental crust into the mantle, melting into magma plumes that power volcanic arcs and deep earthquakes.',
    formula: 'Convection Currents in Asthenosphere driving Crustal Velocity: 2-10 cm/yr',
    duration_seconds: 14,
    default_controls: { plateSpeed: 40 },
    renderType: 'algebra',
    narration: [
      'Earth’s rigid lithosphere is broken into massive tectonic plates floating on the convective mantle.',
      'Where plates collide, the denser basaltic oceanic plate is forced downward into the hotter mantle.',
      'Subducted rock melts and releases volatiles, rising to feed explosive volcanic chains above.'
    ],
    steps: [
      { t: 0, action: 'plates', label: 'Oceanic Crust Meeting Continental Landmass', highlight: 'plates' },
      { t: 5, action: 'subduct', label: 'Subduction Trench & Deep Earthquakes', highlight: 'trench' },
      { t: 9, action: 'magma', label: 'Mantle Melting & Volcanic Arc Eruption', highlight: 'volcano' }
    ]
  },
  {
    id: 'pascals_triangle',
    title: "Pascal's Triangle & Combinatorial Binomial Coefficients",
    category: 'Mathematics',
    summary: 'Building each row by adding the two numbers directly above it, revealing combinations nCr, triangular numbers, powers of 2, and Fibonacci diagonals.',
    formula: '(a + b)^n = ∑ (n choose k) a^(n-k) b^k',
    duration_seconds: 14,
    default_controls: { rows: 8 },
    renderType: 'sorting',
    narration: [
      'Each entry in Pascal’s triangle is the sum of the two numbers immediately above.',
      'The horizontal row sums equal powers of two, reflecting the total subsets of a set of size n.',
      'Coloring the odd numbers reveals the fractal Sierpinski triangle embedded directly inside.'
    ],
    steps: [
      { t: 0, action: 'top', label: 'Apex: 1 followed by 1, 1', highlight: 'top' },
      { t: 5, action: 'expand', label: 'Summing Neighbors to Build Rows', highlight: 'rows' },
      { t: 9, action: 'patterns', label: 'Powers of 2 and Combinations nCr', highlight: 'powers' }
    ]
  },
  {
    id: 'fourier_transform_spectrum',
    title: 'Fourier Transform: Time to Frequency Domain',
    category: 'Mathematics',
    summary: 'Winding a signal around the complex unit circle and tracking the center of mass to extract hidden frequencies from noisy time-domain audio.',
    formula: 'F(ω) = ∫ f(t) · e^(-iωt) dt',
    duration_seconds: 14,
    default_controls: { windFreq: 3 },
    renderType: 'fourier',
    narration: [
      'Wrap a complex audio signal around the origin at a variable winding frequency.',
      'When the winding frequency matches a constituent frequency of the signal, the center of mass spikes outward.',
      'Plotting this center of mass as a function of frequency yields the exact frequency spectrum.'
    ],
    steps: [
      { t: 0, action: 'signal', label: 'Composite Time Signal (Sum of 3 Frequencies)', highlight: 'signal' },
      { t: 5, action: 'wind', label: 'Winding Signal around Circle at Frequency f', highlight: 'winding' },
      { t: 9, action: 'spectrum', label: 'Center of Mass Peak in Frequency Domain', highlight: 'peak' }
    ]
  },
  {
    id: 'monty_hall_probability',
    title: 'The Monty Hall Problem: Why You Must Always Switch',
    category: 'Mathematics',
    summary: 'Counter-intuitive probability: switching doors doubles your win probability from 1/3 to 2/3 because the host reveals conditioned information.',
    formula: 'P(Win | Switch) = 2/3, P(Win | Stay) = 1/3',
    duration_seconds: 12,
    default_controls: { trials: 100 },
    renderType: 'algebra',
    narration: [
      'You choose one of three doors, giving you an initial one in three chance of picking the car.',
      'The host, who knows what is behind each door, intentionally opens a goat door from the remaining two.',
      'Switching transfers the combined two-thirds probability of the unopened doors entirely to the remaining choice.'
    ],
    steps: [
      { t: 0, action: 'doors', label: 'Three Doors (1 Car, 2 Goats)', highlight: 'doors' },
      { t: 4, action: 'reveal', label: 'Host Opens Door 3 Showing Goat', highlight: 'goat' },
      { t: 8, action: 'switch', label: 'Switching Yields 2/3 Probability of Winning', highlight: 'odds' }
    ]
  },
  {
    id: 'tesseract_4d_rotation',
    title: 'The Tesseract: 4-Dimensional Hypercube Rotation',
    category: 'Mathematics',
    summary: 'Projecting a 4D hypercube (8 cubic cells, 16 vertices, 32 edges) into 3D and 2D space, rotating through planes that cause cells to turn inside-out smoothly.',
    formula: '4D Rotation Matrix in XW & YZ Planes: SO(4)',
    duration_seconds: 15,
    default_controls: { rotSpeed: 45 },
    renderType: 'eigenvectors',
    narration: [
      'Just as a 3D cube casts a 2D square shadow on a flat wall, a 4D tesseract casts a 3D shadow into our space.',
      'As the tesseract rotates in four dimensions, its inner and outer cubic cells seamlessly exchange places.',
      'All eight cubic faces are completely identical and perpendicular in four-dimensional space.'
    ],
    steps: [
      { t: 0, action: 'inner_outer', label: 'Nested Inner and Outer Cubic Projections', highlight: 'cubes' },
      { t: 5, action: 'rotate4d', label: 'Double Rotation through XW Plane', highlight: 'rotation' },
      { t: 10, action: 'vertices', label: '16 Vertices and 32 Orthogonal Edges', highlight: 'mesh' }
    ]
  },
  {
    id: 'collatz_conjecture',
    title: 'The Collatz 3n + 1 Hailstone Conjecture',
    category: 'Mathematics',
    summary: 'The simplest unsolved math problem: if even, divide by 2; if odd, multiply by 3 and add 1. Every tested number eventually falls into the 4-2-1 loop.',
    formula: 'f(n) = n/2 (if n even), f(n) = 3n + 1 (if n odd)',
    duration_seconds: 14,
    default_controls: { startNumber: 27 },
    renderType: 'sorting',
    narration: [
      'Take any positive integer: if it is even, cut it in half; if odd, triple it and add one.',
      'The numbers rise and plummet like hailstones in a turbulent storm cloud.',
      'No matter how high they climb, every single number ever tested inevitably collapses into the loop four, two, one.'
    ],
    steps: [
      { t: 0, action: 'start', label: 'Seed Number n = 27', highlight: 'seed' },
      { t: 5, action: 'hailstones', label: 'Hailstone Trajectory Climbing to Peak 9232', highlight: 'peak' },
      { t: 9, action: 'loop', label: 'Final Crash into 4 → 2 → 1 Ground Loop', highlight: 'loop' }
    ]
  },
  {
    id: 'sierpinski_triangle',
    title: 'Sierpinski Triangle: Fractal Dimension & Chaos Game',
    category: 'Mathematics',
    summary: 'Recursively removing the central equilateral triangle from each subdivision, yielding a fractal with infinite perimeter, zero area, and Hausdorff dimension log₂(3) ≈ 1.585.',
    formula: 'Dimension D = log(3) / log(2) ≈ 1.58496...',
    duration_seconds: 14,
    default_controls: { depth: 5 },
    renderType: 'fractal',
    narration: [
      'Start with a solid equilateral triangle and carve out the inverted central triangle.',
      'Repeat the removal on each of the remaining three smaller triangles infinitely.',
      'The resulting shape possesses an exact fractal Hausdorff dimension between one and two dimensions.'
    ],
    steps: [
      { t: 0, action: 'base', label: 'Equilateral Triangle Area = 1.0', highlight: 'base' },
      { t: 4, action: 'carve1', label: 'Carving Center (3 Triangles Remain)', highlight: 'step1' },
      { t: 8, action: 'recursive', label: 'Depth 5: Self-Similarity & Dimension D = 1.585', highlight: 'fractal' }
    ]
  },
  {
    id: 'vector_field_divergence',
    title: 'Vector Fields: Divergence (Flux) & Sources/Sinks',
    category: 'Mathematics',
    summary: 'The divergence ∇·F measures whether a point in a vector field acts as an outward source (positive), an inward sink (negative), or incompressible flow (zero).',
    formula: 'div(F) = ∇ · F = ∂F_x/∂x + ∂F_y/∂y',
    duration_seconds: 12,
    default_controls: { flux: 60 },
    renderType: 'eigenvectors',
    narration: [
      'Imagine fluid velocity represented by an array of directional arrows across the plane.',
      'If more fluid flows out of an infinitesimal box than enters it, the divergence is strictly positive.',
      'Points of positive divergence behave as sources, while negative divergence marks draining sinks.'
    ],
    steps: [
      { t: 0, action: 'arrows', label: '2D Vector Arrow Field F(x, y)', highlight: 'field' },
      { t: 4, action: 'flux_box', label: 'Net Outward Fluid Flux Through Region', highlight: 'flux' },
      { t: 8, action: 'source_sink', label: 'Positive Source vs Negative Sink', highlight: 'div' }
    ]
  },
  {
    id: 'vector_field_curl',
    title: 'Vector Fields: Curl & Microscopic Fluid Circulation',
    category: 'Mathematics',
    summary: 'The curl ∇×F measures microscopic rotation around a point: placing a tiny imaginary paddle wheel in the field causes it to spin if curl is non-zero.',
    formula: 'curl(F) = ∇ × F = (∂F_y/∂x - ∂F_x/∂y) k̂',
    duration_seconds: 12,
    default_controls: { vortex: 50 },
    renderType: 'orbit',
    narration: [
      'Curl measures how much a vector field tends to rotate around an infinitesimal axis.',
      'If you drop a miniature paddlewheel into the flow, the curl determines its angular spin rate.',
      'Conservative fields like gravity have zero curl everywhere, meaning no closed path can extract free energy.'
    ],
    steps: [
      { t: 0, action: 'vortex', label: 'Swirling Vortex Vector Field', highlight: 'vortex' },
      { t: 4, action: 'paddle', label: 'Microscopic Paddlewheel Spinning in Flow', highlight: 'paddle' },
      { t: 8, action: 'curl_val', label: 'Non-Zero Curl ∇×F != 0', highlight: 'curl' }
    ]
  },
  {
    id: 'logistic_population_growth',
    title: 'Differential Equations: Logistic Population & Carrying Capacity',
    category: 'Mathematics',
    summary: 'The fundamental model of constrained biological growth: exponential explosion at low density transitioning smoothly into horizontal saturation at carrying capacity K.',
    formula: 'dP/dt = r · P · (1 - P/K)',
    duration_seconds: 12,
    default_controls: { rRate: 40, capacity: 150 },
    renderType: 'calculus',
    narration: [
      'When resources are abundant, population expands exponentially proportional to current population size.',
      'As population approaches the environmental carrying capacity K, resource competition decelerates growth.',
      'The growth rate peaks at precisely half the carrying capacity, producing an S-shaped sigmoid curve.'
    ],
    steps: [
      { t: 0, action: 'exponential', label: 'Early Exponential Growth Phase (P << K)', highlight: 'early' },
      { t: 4, action: 'inflection', label: 'Inflection Point at Maximum Growth Rate (K/2)', highlight: 'inflect' },
      { t: 8, action: 'saturation', label: 'Asymptotic Saturation at Carrying Capacity K', highlight: 'capacity' }
    ]
  },
  {
    id: 'quantum_entanglement',
    title: "Quantum Entanglement & Bell's Non-Locality Theorem",
    category: 'Physics',
    summary: 'Two entangled particles sharing a single combined wavefunction: measuring the spin of particle A instantaneously determines the spin of particle B across light years.',
    formula: '|Ψ⟩ = 1/√2 (|↑↓⟩ - |↓↑⟩) (Singlet Bell State)',
    duration_seconds: 14,
    default_controls: { angleDet: 45 },
    renderType: 'wave',
    narration: [
      'A source emits a pair of entangled particles with opposing total angular momentum.',
      'Before measurement, neither particle possesses a definite spin orientation along any axis.',
      'Measuring particle A forces an instant collapse of both, violating local realism as proven by John Bell.'
    ],
    steps: [
      { t: 0, action: 'source', label: 'Entangled Singlet State Generation', highlight: 'singlet' },
      { t: 5, action: 'separate', label: 'Separating Particles across Vast Distances', highlight: 'travel' },
      { t: 9, action: 'measurement', label: 'Instantaneous Spin Collapse (|↑⟩ → |↓⟩)', highlight: 'collapse' }
    ]
  },
  {
    id: 'gravitational_waves_merger',
    title: 'Gravitational Waves: Binary Black Hole Merger',
    category: 'Physics',
    summary: 'Two inspiraling black holes creating quadrupolar ripples in the fabric of spacetime, detected by LIGO as a characteristic ascending "chirp" signal.',
    formula: 'h ≈ (4G/c⁴) · (1/r) · (d²Q/dt²), f_gw = 2 · f_orbit',
    duration_seconds: 15,
    default_controls: { mergerSpeed: 70 },
    renderType: 'orbit',
    narration: [
      'Two stellar-mass black holes spiral toward each other at near the speed of light.',
      'Their intense accelerated masses radiate gravitational waves, shedding orbital energy continuously.',
      'Upon final coalescence, spacetime ripples outward in alternating quadrupole stretching and squeezing.'
    ],
    steps: [
      { t: 0, action: 'inspiral', label: 'Inspiral Phase: Radiating Quadrupolar Energy', highlight: 'orbit' },
      { t: 5, action: 'merger', label: 'Coalescence & Peak Chirp Waveform Amplitude', highlight: 'chirp' },
      { t: 10, action: 'ringdown', label: 'Quasinormal Mode Ringdown into Single Kerr Black Hole', highlight: 'ringdown' }
    ]
  },
  {
    id: 'superconductor_meissner_effect',
    title: 'Superconductivity & The Meissner Magnetic Expulsion',
    category: 'Physics',
    summary: 'Cooling a material below critical temperature T_c causes Cooper electron pairing, zero electrical resistance, and total expulsion of magnetic fields (B = 0).',
    formula: 'B = 0 inside bulk, London Penetration Depth λ_L',
    duration_seconds: 12,
    default_controls: { tempK: 77 },
    renderType: 'bohr',
    narration: [
      'Above critical temperature, external magnetic field lines penetrate through the material freely.',
      'Cooling below critical temperature condenses electrons into Cooper pairs that flow without friction.',
      'Screening supercurrents form on the surface, expelling all magnetic flux and causing stable quantum levitation.'
    ],
    steps: [
      { t: 0, action: 'normal_state', label: 'Normal State (T > T_c): Magnetic Lines Penetrate', highlight: 'lines' },
      { t: 4, action: 'cooling', label: 'Transition below T_c (Superconducting State)', highlight: 'cool' },
      { t: 8, action: 'expulsion', label: 'Meissner Flux Expulsion & Magnetic Levitation', highlight: 'levitate' }
    ]
  },
  {
    id: 'coriolis_effect_vortices',
    title: 'The Coriolis Effect & Atmospheric Cyclone Rotation',
    category: 'Physics',
    summary: 'An apparent inertial force acting on objects moving in a rotating reference frame, deflecting air masses to the right in the North and left in the South.',
    formula: 'F_coriolis = -2m (ω × v)',
    duration_seconds: 12,
    default_controls: { latitude: 45 },
    renderType: 'orbit',
    narration: [
      'Earth rotates beneath moving air masses faster at the equator than at the poles.',
      'Air drawn toward a low-pressure center is continuously deflected perpendicular to its velocity.',
      'This deflection causes massive storm systems to spin counter-clockwise in the Northern Hemisphere.'
    ],
    steps: [
      { t: 0, action: 'earth_spin', label: 'Rotating Planetary Globe with Angular Velocity ω', highlight: 'globe' },
      { t: 4, action: 'air_stream', label: 'Air Mass Moving Northward toward Low Pressure', highlight: 'stream' },
      { t: 8, action: 'cyclone', label: 'Coriolis Deflection Assembling Spiral Cyclone Vortex', highlight: 'vortex' }
    ]
  },
  {
    id: 'nuclear_fission_chain',
    title: 'Nuclear Fission & Uranium-235 Chain Reaction',
    category: 'Physics',
    summary: 'A slow thermal neutron splitting a U-235 nucleus into Ba-141 and Kr-92, releasing ~200 MeV of energy and 2-3 new neutrons that sustain an exponential chain.',
    formula: '¹n + ²³⁵U → ²³⁶U* → ¹⁴¹Ba + ⁹²Kr + 3 ¹n + 200 MeV',
    duration_seconds: 14,
    default_controls: { kFactor: 110 },
    renderType: 'bohr',
    narration: [
      'A low-energy neutron strikes a heavy Uranium-235 nucleus, temporarily exciting it into Uranium-236.',
      'The electrostatic repulsion of ninety-two protons tears the elongated nucleus into two lighter fragments.',
      'Three high-velocity neutrons are released, which strike neighboring nuclei to trigger an exponential chain reaction.'
    ],
    steps: [
      { t: 0, action: 'neutron_in', label: 'Thermal Neutron Collides with U-235 Nucleus', highlight: 'impact' },
      { t: 4, action: 'split', label: 'Fission: Cleavage into Ba-141 + Kr-92 + 200 MeV', highlight: 'fragments' },
      { t: 8, action: 'cascade', label: 'Secondary Neutrons Trigger Exponential Chain Reaction', highlight: 'chain' }
    ]
  },
  {
    id: 'laser_stimulated_emission',
    title: 'Laser Physics: Stimulated Emission & Population Inversion',
    category: 'Physics',
    summary: 'Light Amplification by Stimulated Emission of Radiation: an incoming photon stimulating an excited atom to emit an identical twin photon with identical phase and direction.',
    formula: 'Stimulated Rate = B_21 · ρ(ν), Photon Clones: In-Phase & Coherent',
    duration_seconds: 12,
    default_controls: { pumpEnergy: 75 },
    renderType: 'wave',
    narration: [
      'Optical pumping pumps the majority of electrons into a metastable excited energy state.',
      'When a photon of matching energy passes an excited atom, it stimulates the atom to emit a duplicate photon.',
      'Both photons share identical frequency, direction, and phase, multiplying between parallel optical cavity mirrors.'
    ],
    steps: [
      { t: 0, action: 'pumping', label: 'Energy Pumping to Achieve Population Inversion', highlight: 'inversion' },
      { t: 4, action: 'stimulate', label: 'Incident Photon Triggers Stimulated Twin Emission', highlight: 'clones' },
      { t: 8, action: 'coherent_beam', label: 'Coherent Laser Beam Amplification in Cavity', highlight: 'beam' }
    ]
  },
  {
    id: 'osmosis_semipermeable',
    title: 'Osmosis & Water Flow Across Semipermeable Membranes',
    category: 'Chemistry',
    summary: 'Water molecules moving spontaneously from low-solute to high-solute concentration to equalize chemical potential, generating measurable osmotic pressure Π.',
    formula: 'Osmotic Pressure Π = i · M · R · T (van \'t Hoff)',
    duration_seconds: 12,
    default_controls: { soluteConc: 65 },
    renderType: 'algebra',
    narration: [
      'A semipermeable barrier allows water molecules to pass while blocking larger dissolved solute ions.',
      'Because bound water molecules have lower chemical potential, net solvent flux flows toward the concentrated side.',
      'The liquid column rises until hydrostatic pressure precisely balances the osmotic driving force.'
    ],
    steps: [
      { t: 0, action: 'chamber', label: 'Two Chambers Separated by Semipermeable Mesh', highlight: 'mesh' },
      { t: 4, action: 'diffusion', label: 'Net Flux of Water Molecules toward Solute', highlight: 'flux' },
      { t: 8, action: 'pressure_col', label: 'Hydrostatic Column Height Equalizing Osmotic Pressure', highlight: 'height' }
    ]
  },
  {
    id: 'haber_bosch_synthesis',
    title: 'The Haber-Bosch Ammonia Synthesis & Le Chatelier Tradeoffs',
    category: 'Chemistry',
    summary: 'Combining nitrogen and hydrogen gases under iron catalyst (N₂ + 3H₂ ⇌ 2NH₃, ΔH = -92 kJ/mol), balancing yield vs kinetics at 450°C and 200 atm.',
    formula: 'N₂(g) + 3 H₂(g) ⇌ 2 NH₃(g) + 92 kJ',
    duration_seconds: 14,
    default_controls: { barPressure: 200 },
    renderType: 'bohr',
    narration: [
      'Four moles of reactant gas combine to form only two moles of product ammonia.',
      'Applying high pressure pushes the equilibrium toward ammonia by Le Chatelier’s principle.',
      'Even though low temperature favors yield, moderate high temperature is necessary for iron catalyst reaction kinetics.'
    ],
    steps: [
      { t: 0, action: 'reactants', label: 'Nitrogen (N₂) and Hydrogen (3 H₂) Feedstock', highlight: 'feed' },
      { t: 5, action: 'catalyst_iron', label: 'Iron Catalyst Surface Dissociating Triple N≡N Bond', highlight: 'surface' },
      { t: 9, action: 'ammonia_product', label: 'Synthesized Ammonia (NH₃) Condensation', highlight: 'ammonia' }
    ]
  },
  {
    id: 'diffusion_ai_denoising',
    title: 'Generative AI: Reverse Diffusion from Pure Gaussian Noise',
    category: 'Computer Science & AI',
    summary: 'How modern visual AI (Midjourney, Stable Diffusion, DALL-E) turns pure static noise into coherent imagery by iteratively predicting and subtracting noise.',
    formula: 'p_θ(x_{t-1} | x_t) = N(x_{t-1}; μ_θ(x_t, t), Σ_θ(x_t, t))',
    duration_seconds: 14,
    default_controls: { stepsCount: 20 },
    renderType: 'neural',
    narration: [
      'Forward diffusion gradually destroys an image by adding tiny steps of Gaussian noise until only static remains.',
      'A U-Net neural network is trained to reverse this process by predicting the exact noise added at each step.',
      'Starting from pure random noise, subtracting the predicted noise step-by-step synthesizes crisp, photorealistic imagery.'
    ],
    steps: [
      { t: 0, action: 'pure_noise', label: 'Pure Gaussian Random Noise Tensor x_T', highlight: 'noise' },
      { t: 5, action: 'denoise_steps', label: 'Iterative U-Net Neural Noise Subtraction Steps', highlight: 'denoise' },
      { t: 9, action: 'crystallize', label: 'Coherent Semantic Image Manifestation x_0', highlight: 'image' }
    ]
  },
  {
    id: 'rsa_public_key_cryptography',
    title: 'RSA Cryptography & Prime Factorization Trapdoors',
    category: 'Computer Science & AI',
    summary: 'Securing the internet through mathematical asymmetry: multiplying two large primes (p · q = n) is trivial, but factoring n back into primes takes millennia.',
    formula: 'c = m^e mod n, m = c^d mod n, e · d ≡ 1 mod φ(n)',
    duration_seconds: 14,
    default_controls: { keyBits: 64 },
    renderType: 'sorting',
    narration: [
      'Two large secret prime numbers p and q are multiplied together to produce public modulus n.',
      'Anyone can encrypt a message using public exponent e through modular exponentiation.',
      'Only someone with private key d calculated from Euler’s totient function can invert the operation.'
    ],
    steps: [
      { t: 0, action: 'primes', label: 'Two Large Prime Numbers p and q', highlight: 'primes' },
      { t: 4, action: 'public_key', label: 'Public Lock Created: Modulus n = p · q', highlight: 'public' },
      { t: 8, action: 'decrypt', label: 'Decryption with Private Trapdoor Key d', highlight: 'private' }
    ]
  },
  {
    id: 'cardiac_cycle_ecg',
    title: 'The Human Heart Cardiac Cycle & P-Q-R-S-T ECG Wave',
    category: 'Biology & Astronomy',
    summary: 'Correlating mechanical heart contractions (atrial systole, ventricular systole, diastole) with the electrical depolarization vector recorded on a 12-lead ECG.',
    formula: 'P wave (Atrial Depol) → QRS Complex (Ventricular Depol) → T wave (Repol)',
    duration_seconds: 14,
    default_controls: { bpm: 72 },
    renderType: 'wave',
    narration: [
      'The sinoatrial node fires an electrical trigger, spreading across the atria to produce the P wave.',
      'The electrical pulse delays at the AV node before racing down the bundle of His to trigger the powerful QRS spike.',
      'Ventricular muscle cells repolarize during the T wave, resetting the chamber for the next heartbeat.'
    ],
    steps: [
      { t: 0, action: 'sa_node', label: 'SA Node Fires: Atrial Contraction (P Wave)', highlight: 'pwave' },
      { t: 4, action: 'qrs_spike', label: 'Ventricular Systole: Pumping Blood (QRS Spike)', highlight: 'qrs' },
      { t: 8, action: 'diastole', label: 'Ventricular Repolarization & Filling (T Wave)', highlight: 'twave' }
    ]
  },
  {
    id: 'expanding_universe_hubble',
    title: "Hubble's Law & Cosmic Spacetime Metric Expansion",
    category: 'Biology & Astronomy',
    summary: 'Distant galaxies are moving away from Earth at speeds proportional to their distance (v = H₀ · d): space itself is stretching between galaxy clusters.',
    formula: 'v = H₀ · d (H₀ ≈ 70 km/s/Mpc)',
    duration_seconds: 14,
    default_controls: { hubbleConst: 70 },
    renderType: 'orbit',
    narration: [
      'Galaxies are not flying outward through fixed space; instead, the metric of spacetime itself is continuously expanding.',
      'A galaxy twice as far away has twice as much expanding space between us, doubling its recession velocity.',
      'As light travels across this stretching universe, its wavelength stretches into the red spectrum.'
    ],
    steps: [
      { t: 0, action: 'galaxy_grid', label: 'Uniform Cosmic Filament Grid of Galaxy Clusters', highlight: 'galaxies' },
      { t: 5, action: 'expand_space', label: 'Metric Expansion Stretching Space Between Nodes', highlight: 'stretch' },
      { t: 9, action: 'cosmic_redshift', label: 'Cosmological Redshift of Transiting Photons', highlight: 'redshift' }
    ]
  }
];

export const CATEGORIES_LIST = [
  'All (80+)',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Computer Science & AI',
  'Biology & Astronomy'
] as const;

