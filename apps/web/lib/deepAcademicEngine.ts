/**
 * Lyceum OS — Deep Built-In STEM & Academic Knowledge Engine
 *
 * Provides textbook-grade, first-principles academic explanations with formulas,
 * derivations, worked numerical problems, code examples, and exam pitfalls even
 * when no external LLM API key is configured. Zero emojis.
 */

interface AcademicEntry {
  keywords: string[];
  subject: string;
  title: string;
  answer: string;
  followUps: string[];
}

const DEEP_KNOWLEDGE_BASE: AcademicEntry[] = [
  {
    keywords: ['newton', 'second law', 'f=ma', 'f = ma', 'force', 'momentum', 'laws of motion', 'inertia'],
    subject: 'Physics',
    title: "Newton's Laws of Motion & Momentum",
    answer: `## Newton's Laws of Motion — First-Principles Breakdown

### 1. Core Statements & Equations
- **First Law (Inertia):** A body remains at rest or in uniform straight-line motion unless acted upon by a non-zero net external force:
  $$\\sum \\vec{F} = 0 \\iff \\frac{d\\vec{v}}{dt} = 0$$
- **Second Law (Dynamics):** Net external force equals the time rate of change of linear momentum $\\vec{p} = m\\vec{v}$:
  $$\\vec{F}_{\\text{net}} = \\frac{d\\vec{p}}{dt} = m\\vec{a} \\quad (\\text{for constant mass } m)$$
- **Third Law (Interaction):** For every force $\\vec{F}_{AB}$ exerted by body A on body B, body B exerts an equal and opposite force on A:
  $$\\vec{F}_{AB} = -\\vec{F}_{BA}$$

### 2. Worked Numerical Example
**Problem:** A 4 kg block is pulled across a rough horizontal floor ($\\mu_k = 0.25$) by a 22 N horizontal force. Take $g = 10\\text{ m/s}^2$. Find acceleration $a$.

1. Normal force: $N = mg = 4 \\times 10 = 40\\text{ N}$
2. Kinetic friction: $f_k = \\mu_k N = 0.25 \\times 40 = 10\\text{ N}$
3. Net horizontal force: $F_{\\text{net}} = 22 - 10 = 12\\text{ N}$
4. Acceleration: $a = \\frac{F_{\\text{net}}}{m} = \\frac{12}{4} = 3\\text{ m/s}^2$

### 3. Common Exam Pitfall
- Action and reaction forces act on **two different bodies**, so they never cancel each other on a single Free Body Diagram (FBD).`,
    followUps: [
      'Derive conservation of linear momentum from Newton Third Law',
      'Solve an inclined plane pulley problem with friction',
      'Quiz me on Newton Laws of Motion',
    ],
  },
  {
    keywords: ['derivative', 'differentiation', 'calculus', 'chain rule', 'tangent', 'limit', 'slope'],
    subject: 'Mathematics',
    title: 'Derivatives & Rules of Differentiation',
    answer: `## Derivatives — Limit Definition & Mastery Rules

### 1. First-Principles Definition
The derivative $f'(x)$ measures the exact instantaneous rate of change (slope of the tangent line) at $x$:
$$f'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}$$

### 2. Essential Differentiation Rules
| Rule | Formula |
|---|---|
| Power Rule | $\\frac{d}{dx}(x^n) = n x^{n-1}$ |
| Product Rule | $(uv)' = u'v + uv'$ |
| Quotient Rule | $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$ |
| Chain Rule | $\\frac{d}{dx}[f(g(x))] = f'(g(x)) \\cdot g'(x)$ |
| Exponential / Log | $\\frac{d}{dx}(e^x) = e^x, \\quad \\frac{d}{dx}(\\ln x) = \\frac{1}{x}$ |
| Trig Core | $(\\sin x)' = \\cos x, \\quad (\\cos x)' = -\\sin x$ |

### 3. Worked Chain Rule Example
Differentiate $y = \\sin(3x^2 + 1)$:
1. Outer function: $f(u) = \\sin(u) \\implies f'(u) = \\cos(u)$
2. Inner function: $u = 3x^2 + 1 \\implies u' = 6x$
3. Combine: $\\frac{dy}{dx} = \\cos(3x^2 + 1) \\cdot 6x = 6x\\cos(3x^2 + 1)$

### 4. Interactive Intuition
Open **STEM Visual Labs (/labs)** and launch the **Calculus Derivative & Integral Lab** to drag $h \\to 0$ and watch the secant line converge onto the exact tangent.`,
    followUps: [
      'Explain Integration and the Fundamental Theorem of Calculus',
      'Solve 3 Chain Rule practice problems step by step',
      'How do derivatives find local maxima and minima?',
    ],
  },
  {
    keywords: ['integral', 'integration', 'riemann', 'area under curve', 'antiderivative', 'fundamental theorem'],
    subject: 'Mathematics',
    title: 'Integration & The Fundamental Theorem of Calculus',
    answer: `## Integration — Accumulation & Fundamental Theorem

### 1. Geometric Meaning (Riemann Sum)
The definite integral of $f(x)$ over $[a, b]$ is the signed area under the curve as partition width $\\Delta x \\to 0$:
$$\\int_a^b f(x)\\,dx = \\lim_{n \\to \\infty} \\sum_{i=1}^{n} f(x_i^*) \\Delta x$$

### 2. Fundamental Theorem of Calculus (FTC)
If $F'(x) = f(x)$, then:
$$\\int_a^b f(x)\\,dx = F(b) - F(a)$$

### 3. Core Integration Toolkit
- **Power Rule ($n \\neq -1$):** $\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$
- **Log Case:** $\\int \\frac{1}{x}\\,dx = \\ln|x| + C$
- **Substitution ($u$-sub):** Set $u = g(x), du = g'(x)\\,dx$
- **Integration by Parts:** $\\int u\\,dv = uv - \\int v\\,du$ (choose $u$ via **LIATE**: Log, Inverse trig, Algebraic, Trig, Exponential)

### 4. Worked Example
Evaluate $\\int_1^3 (3x^2 - 2x + 1)\\,dx$:
1. Antiderivative: $F(x) = x^3 - x^2 + x$
2. Upper bound: $F(3) = 27 - 9 + 3 = 21$
3. Lower bound: $F(1) = 1 - 1 + 1 = 1$
4. Result: $21 - 1 = 20$`,
    followUps: [
      'Show a worked Integration by Parts problem',
      'Explain u-substitution with trigonometric integrals',
      'Generate a 5-question Calculus quiz',
    ],
  },
  {
    keywords: ['binary search', 'big o', 'time complexity', 'sorting', 'merge sort', 'quicksort', 'algorithm', 'dsa', 'data structure'],
    subject: 'Computer Science',
    title: 'Algorithms, Big-O Complexity & Binary Search',
    answer: `## Algorithms & Asymptotic Complexity (Big-O)

### 1. Big-O Growth Hierarchy (Fastest to Slowest)
| Complexity | Name | Typical Example |
|---|---|---|
| $O(1)$ | Constant | Hash table lookup, array index |
| $O(\\log N)$ | Logarithmic | Binary search, balanced BST lookup |
| $O(N)$ | Linear | Single array scan, BFS/DFS |
| $O(N \\log N)$ | Linearithmic | Merge Sort, Heap Sort, Timsort |
| $O(N^2)$ | Quadratic | Bubble/Insertion sort, nested pairs |
| $O(2^N)$ | Exponential | Brute-force subset recursion |

### 2. Binary Search Implementation (Python)
\`\`\`python
def binary_search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2  # avoids overflow in fixed-width ints
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
\`\`\`

### 3. Why Binary Search is $O(\\log_2 N)$
Each comparison eliminates **half** the remaining search space: $N \\to N/2 \\to N/4 \\to \\dots \\to 1$. Solving $N / 2^k = 1$ gives $k = \\log_2 N$. For $N = 1{,}000{,}000$, worst-case search takes at most **20 comparisons**.

### 4. Key Precondition
The array MUST be **monotonic (sorted)**. On unsorted data, binary search fails silently.`,
    followUps: [
      'Compare Merge Sort vs Quick Sort worst-case complexity',
      'Explain Dynamic Programming vs Recursion with memoization',
      'How does Dijkstra shortest path algorithm work?',
    ],
  },
  {
    keywords: ['dynamic programming', 'dp', 'memoization', 'knapsack', 'fibonacci', 'recursion'],
    subject: 'Computer Science',
    title: 'Dynamic Programming — Optimal Substructure & Memoization',
    answer: `## Dynamic Programming (DP) — Systematic Framework

### 1. When Does DP Apply?
A problem can be solved with DP if it has:
1. **Optimal Substructure:** Optimal solution to the big problem is built from optimal solutions to smaller subproblems.
2. **Overlapping Subproblems:** Naive recursion recomputes the exact same states repeatedly.

### 2. Two Equivalent Approaches
- **Top-Down (Memoization):** Recursion + cache dictionary (\`@lru_cache\`).
- **Bottom-Up (Tabulation):** Iterative array filled from base cases up (no recursion stack overflow).

### 3. Example — Climbing Stairs / Fibonacci ($O(N)$ Time, $O(1)$ Space)
\`\`\`python
def climb_stairs(n: int) -> int:
    if n <= 2:
        return n
    prev2, prev1 = 1, 2
    for _ in range(3, n + 1):
        prev2, prev1 = prev1, prev1 + prev2
    return prev1
\`\`\`

### 4. 4-Step Interview Checklist
1. Define state clearly (e.g., \`dp[i]\` = best answer for prefix of length \`i\`).
2. Write the recurrence transition relation.
3. Identify base cases (\`dp[0]\`, \`dp[1]\`).
4. Determine iteration order and optimize space if only previous row/values are needed.`,
    followUps: [
      'Walk through the 0/1 Knapsack DP table step by step',
      'Explain Longest Common Subsequence (LCS) recurrence',
      'Give me a hard DP problem to solve',
    ],
  },
  {
    keywords: ['thermodynamics', 'entropy', 'enthalpy', 'carnot', 'heat engine', 'first law', 'second law', 'gibbs', 'ideal gas'],
    subject: 'Physics & Chemistry',
    title: 'Laws of Thermodynamics & Entropy',
    answer: `## Laws of Thermodynamics — Energy, Work & Entropy

### 1. The Four Laws
- **Zeroth Law:** Thermal equilibrium is transitive — defines temperature $T$.
- **First Law (Energy Conservation):**
  $$\\Delta U = Q - W \\quad (\\text{Physics sign convention: } W = \\text{work done BY gas})$$
- **Second Law (Direction of Time):** For any spontaneous process in an isolated system, total entropy never decreases:
  $$\\Delta S_{\\text{universe}} = \\Delta S_{\\text{system}} + \\Delta S_{\\text{surroundings}} \\ge 0$$
- **Third Law:** As $T \\to 0\\text{ K}$, entropy of a perfect crystal approaches zero.

### 2. Ideal Gas Processes ($PV = nRT$)
| Process | Constant | Work $W$ | First Law Result |
|---|---|---|---|
| Isochoric | $V$ | $0$ | $\\Delta U = Q$ |
| Isobaric | $P$ | $P\\Delta V$ | $Q = n C_p \\Delta T$ |
| Isothermal | $T$ | $nRT \\ln(V_2/V_1)$ | $\\Delta U = 0 \\implies Q = W$ |
| Adiabatic | $Q = 0$ | $-\\Delta U$ | $PV^\\gamma = \\text{const}$ |

### 3. Maximum Carnot Engine Efficiency
$$\\eta_{\\max} = 1 - \\frac{T_{\\text{cold}}}{T_{\\text{hot}}} \\quad (\\text{temperatures MUST be in Kelvin!})$$`,
    followUps: [
      'Solve a Carnot engine efficiency numerical problem',
      'Explain Gibbs Free Energy spontaneity criterion (Delta G)',
      'Quiz me on Thermodynamics',
    ],
  },
  {
    keywords: ['trigonometry', 'sin', 'cos', 'tan', 'pythagorean', 'identity', 'identities', 'radian', 'unit circle'],
    subject: 'Mathematics',
    title: 'Trigonometry & Core Identities',
    answer: `## Trigonometry — Unit Circle & Master Identities

### 1. Right Triangle & Unit Circle Definitions
On the unit circle ($x^2 + y^2 = 1$), a ray at angle $\\theta$ intersects at $(\\cos\\theta, \\sin\\theta)$:
- $\\sin\\theta = \\frac{\\text{Opposite}}{\\text{Hypotenuse}}, \\quad \\cos\\theta = \\frac{\\text{Adjacent}}{\\text{Hypotenuse}}, \\quad \\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$

### 2. Fundamental Pythagorean Identities
1. $\\sin^2\\theta + \\cos^2\\theta = 1$
2. $1 + \\tan^2\\theta = \\sec^2\\theta$
3. $1 + \\cot^2\\theta = \\csc^2\\theta$

### 3. Compound & Double Angle Formulas
- $\\sin(A \\pm B) = \\sin A \\cos B \\pm \\cos A \\sin B$
- $\\cos(A \\pm B) = \\cos A \\cos B \\mp \\sin A \\sin B$
- $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$
- $\\cos(2\\theta) = \\cos^2\\theta - \\sin^2\\theta = 1 - 2\\sin^2\\theta = 2\\cos^2\\theta - 1$

### 4. Exact Standard Values
| $\\theta$ | $0^\\circ$ | $30^\\circ$ ($\\pi/6$) | $45^\\circ$ ($\\pi/4$) | $60^\\circ$ ($\\pi/3$) | $90^\\circ$ ($\\pi/2$) |
|---|---|---|---|---|---|
| $\\sin\\theta$ | $0$ | $1/2$ | $\\sqrt{2}/2$ | $\\sqrt{3}/2$ | $1$ |
| $\\cos\\theta$ | $1$ | $\\sqrt{3}/2$ | $\\sqrt{2}/2$ | $1/2$ | $0$ |
| $\\tan\\theta$ | $0$ | $1/\\sqrt{3}$ | $1$ | $\\sqrt{3}$ | undefined |`,
    followUps: [
      'Prove sin^2(x) + cos^2(x) = 1 geometrically',
      'Solve a height and distance board exam problem',
      'Explain Law of Sines and Law of Cosines',
    ],
  },
  {
    keywords: ['fourier', 'epicycle', 'harmonic', 'frequency', 'spectrum', 'signal', 'wave'],
    subject: 'Physics & Applied Math',
    title: 'Fourier Series & Wave Superposition',
    answer: `## Fourier Series & Signal Decomposition

### 1. Core Idea
Joseph Fourier proved that any reasonable periodic function $f(t)$ with period $T = 2\\pi/\\omega_0$ can be expressed as an infinite sum of pure sine and cosine harmonics:
$$f(t) = a_0 + \\sum_{n=1}^{\\infty} \\left[ a_n \\cos(n\\omega_0 t) + b_n \\sin(n\\omega_0 t) \\right]$$

### 2. Square Wave Synthesis (Odd Harmonics Only)
$$f_{\\text{square}}(t) = \\frac{4}{\\pi} \\left( \\sin(\\omega t) + \\frac{1}{3}\\sin(3\\omega t) + \\frac{1}{5}\\sin(5\\omega t) + \\dots \\right)$$
- **Why only odd harmonics?** A square wave has odd symmetry ($f(-t) = -f(t)$) and half-wave symmetry.
- **Gibbs Phenomenon:** Near sharp discontinuities, finite Fourier sums always exhibit a ~9% overshoot ripple that narrows as $N \\to \\infty$.

### 3. Try It Live
Open **STEM Visual Labs (/labs)** and select **Fourier Epicycles Lab** to watch rotating circles draw square and sawtooth waveforms live as you adjust the harmonic count $N$.`,
    followUps: [
      'Explain the Discrete Fourier Transform (DFT) vs FFT',
      'How is Fourier analysis used in MP3 and JPEG compression?',
      'Explain constructive vs destructive wave interference',
    ],
  },
  {
    keywords: ['ohm', 'kirchhoff', 'circuit', 'resistor', 'capacitor', 'voltage', 'current', 'electricity', 'electric field', 'coulomb'],
    subject: 'Physics',
    title: 'Electromagnetism, Ohm Law & Kirchhoff Circuit Laws',
    answer: `## Circuits & Electrostatics — Core Laws

### 1. Electrostatics
- **Coulomb's Law:** $F = k \\frac{|q_1 q_2|}{r^2}$, where $k = \\frac{1}{4\\pi\\varepsilon_0} \\approx 8.99 \\times 10^9\\text{ N}\\cdot\\text{m}^2/\\text{C}^2$
- **Electric Field:** $\\vec{E} = \\vec{F}/q_0$

### 2. DC Circuit Laws
- **Ohm's Law:** $V = IR$
- **Electric Power:** $P = VI = I^2 R = \\frac{V^2}{R}$
- **Series Resistors:** $R_{\\text{eq}} = R_1 + R_2 + \\dots$ (same current $I$)
- **Parallel Resistors:** $\\frac{1}{R_{\\text{eq}}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\dots$ (same voltage $V$)
- **Kirchhoff's Current Law (KCL):** $\\sum I_{\\text{in}} = \\sum I_{\\text{out}}$ (charge conservation at a node)
- **Kirchhoff's Voltage Law (KVL):** $\\sum \\Delta V = 0$ around any closed loop (energy conservation)

### 3. Worked Circuit Problem
Two resistors $6\\,\\Omega$ and $3\\,\\Omega$ are in parallel across a $12\\text{ V}$ battery:
1. $R_{\\text{eq}} = \\frac{6 \\times 3}{6 + 3} = \\frac{18}{9} = 2\\,\\Omega$
2. Total current: $I = \\frac{V}{R_{\\text{eq}}} = \\frac{12}{2} = 6\\text{ A}$
3. Total power dissipated: $P = VI = 12 \\times 6 = 72\\text{ W}$`,
    followUps: [
      'Explain RC circuit charging and time constant tau = RC',
      'Explain Faraday Law of Electromagnetic Induction',
      'Solve a 2-loop Kirchhoff circuit problem',
    ],
  },
  {
    keywords: ['organic', 'chemical bond', 'covalent', 'ionic', 'periodic', 'molarity', 'stoichiometry', 'ph', 'acid', 'base', 'redox', 'chemistry'],
    subject: 'Chemistry',
    title: 'Chemical Bonding, Stoichiometry & Acid-Base Equilibria',
    answer: `## Core Chemistry Reference — Bonding, Moles & pH

### 1. Chemical Bonding Comparison
| Bond Type | Mechanism | Typical Properties |
|---|---|---|
| Ionic | Electrostatic attraction after electron transfer (metal + non-metal) | High melting point, conducts when molten/aqueous |
| Covalent | Shared valence electron pairs (non-metals) | Lower melting point, directional molecular geometry |
| Metallic | Delocalized sea of electrons around positive cations | Malleable, high electrical & thermal conductivity |

### 2. Stoichiometry & Solutions
- Moles: $n = \\frac{\\text{mass (g)}}{\\text{Molar Mass (g/mol)}} = \\frac{N}{N_A}$ ($N_A = 6.022 \\times 10^{23}$)
- Molarity: $M = \\frac{\\text{moles of solute}}{\\text{volume of solution (L)}}$
- Dilution Law: $M_1 V_1 = M_2 V_2$

### 3. Acids, Bases & pH (at $25^\\circ\\text{C}$)
- $\\text{pH} = -\\log_{10}[\\text{H}^+], \\quad \\text{pOH} = -\\log_{10}[\\text{OH}^-], \\quad \\text{pH} + \\text{pOH} = 14$
- **Redox Mnemonic (OIL RIG):** **O**xidation **I**s **L**oss of electrons; **R**eduction **I**s **G**ain of electrons.`,
    followUps: [
      'Explain Le Chatelier Principle in chemical equilibrium',
      'Walk through balancing a redox reaction in acidic medium',
      'Explain VSEPR molecular geometry shapes',
    ],
  },
  {
    keywords: ['dna', 'rna', 'mitosis', 'meiosis', 'photosynthesis', 'cellular respiration', 'atp', 'cell', 'genetics', 'biology', 'enzyme'],
    subject: 'Biology',
    title: 'Molecular & Cellular Biology Foundations',
    answer: `## Molecular Biology — Central Dogma & Cellular Bioenergetics

### 1. The Central Dogma
$$\\text{DNA} \\xrightarrow{\\text{Transcription}} \\text{mRNA} \\xrightarrow{\\text{Translation (Ribosome)}} \\text{Polypeptide (Protein)}$$
- **Base Pairing:** In DNA, Adenine pairs with Thymine (**A-T**, 2 H-bonds) and Guanine pairs with Cytosine (**G-C**, 3 H-bonds). In RNA, Uracil (**U**) replaces Thymine.

### 2. Bioenergetics Equations
- **Photosynthesis (Chloroplast):**
  $$6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{light} \\longrightarrow \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2$$
- **Aerobic Respiration (Cytoplasm + Mitochondria):**
  $$\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 \\longrightarrow 6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\sim 30\\text{–}32\\text{ ATP}$$

### 3. Mitosis vs Meiosis
| Feature | Mitosis | Meiosis |
|---|---|---|
| Divisions | 1 | 2 (Meiosis I & II) |
| Daughter Cells | 2 genetically identical diploid ($2n$) | 4 genetically unique haploid ($n$) gametes |
| Purpose | Growth & tissue repair | Sexual reproduction & genetic variation |`,
    followUps: [
      'Explain glycolysis, Krebs cycle, and electron transport chain',
      'Walk through a Mendelian dihybrid Punnett square',
      'How do enzymes lower activation energy?',
    ],
  },
  {
    keywords: ['matrix', 'eigenvalue', 'eigenvector', 'determinant', 'linear algebra', 'vector', 'dot product', 'cross product'],
    subject: 'Mathematics',
    title: 'Linear Algebra — Matrices, Vectors & Eigenvalues',
    answer: `## Linear Algebra — Geometric Intuition & Matrix Mechanics

### 1. Vectors
- **Dot Product:** $\\vec{a} \\cdot \\vec{b} = |\\vec{a}||\\vec{b}|\\cos\\theta = \\sum a_i b_i$ (zero $\\iff$ orthogonal)
- **Cross Product (3D):** $|\\vec{a} \\times \\vec{b}| = |\\vec{a}||\\vec{b}|\\sin\\theta$ (area of parallelogram; direction by right-hand rule)

### 2. Determinants & Invertibility
For a $2 \\times 2$ matrix $A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$:
- $\\det(A) = ad - bc$ (the signed area scaling factor of the linear transformation!)
- $A$ is invertible $\\iff \\det(A) \\neq 0$, with $A^{-1} = \\frac{1}{ad - bc} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$

### 3. Eigenvalues & Eigenvectors
An eigenvector $\\vec{v} \\neq \\vec{0}$ only gets **stretched or flipped** (never knocked off its span) by transformation $A$:
$$A\\vec{v} = \\lambda\\vec{v} \\iff \\det(A - \\lambda I) = 0$$
Eigenvalues power Google PageRank, PCA dimensionality reduction, quantum mechanics observables, and vibrational physics.`,
    followUps: [
      'Compute eigenvalues of a 2x2 matrix step by step',
      'Explain Singular Value Decomposition (SVD) intuitively',
      'How do matrices rotate and scale 3D graphics?',
    ],
  },
  {
    keywords: ['python', 'javascript', 'react', 'nextjs', 'api', 'http', 'sql', 'database', 'git', 'oop', 'class', 'async'],
    subject: 'Computer Science',
    title: 'Software Engineering & Modern Systems Architecture',
    answer: `## Software Engineering — Clean Architecture & Systems Fundamentals

### 1. Core Design Pillars
1. **Modularity & Single Responsibility:** Each module or function owns one clear job with explicit inputs and outputs.
2. **Algorithmic Clarity:** Pick the right data structure first (Hash Map for $O(1)$ lookup, Heap for priority scheduling, Tree/Graph for relationships).
3. **Resilience & Error Handling:** Validate untrusted inputs at boundaries, enforce timeouts on network I/O, and fail gracefully.

### 2. Clean Async Pattern (JavaScript / TypeScript)
\`\`\`javascript
async function fetchWithTimeout(url, ms = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
\`\`\`

### 3. Practice Directly in CoderX Ultra
Launch **CoderX Ultra (/codex)** to write, run, static-audit, and generate unit tests for Python and JavaScript modules live.`,
    followUps: [
      'Explain REST vs GraphQL vs WebSockets',
      'Explain SQL indexing and B-Tree query speed',
      'Show Python object-oriented programming best practices',
    ],
  },
  {
    keywords: ['projectile', 'kinematics', 'gravity', 'orbit', 'kepler', 'escape velocity', 'centripetal', 'energy', 'work'],
    subject: 'Physics',
    title: 'Kinematics, Projectile Motion & Orbital Mechanics',
    answer: `## Kinematics, Projectiles & Orbital Mechanics

### 1. Constant-Acceleration Kinematics
1. $v = u + at$
2. $s = ut + \\frac{1}{2}at^2$
3. $v^2 = u^2 + 2as$

### 2. Projectile Motion (Launch speed $v_0$, angle $\\theta$)
- Time of Flight: $T = \\frac{2v_0 \\sin\\theta}{g}$
- Maximum Height: $H = \\frac{v_0^2 \\sin^2\\theta}{2g}$
- Horizontal Range: $R = \\frac{v_0^2 \\sin(2\\theta)}{g}$ (maximized at $\\theta = 45^\\circ$)

### 3. Gravitation & Orbits
- **Universal Gravitation:** $F = \\frac{GMm}{r^2}$
- **Circular Orbital Velocity:** $v_{\\text{orb}} = \\sqrt{\\frac{GM}{r}}$
- **Escape Velocity:** $v_{\\text{esc}} = \\sqrt{\\frac{2GM}{R}} = \\sqrt{2}\\,v_{\\text{orb}}$
- **Kepler's Third Law:** $T^2 = \\frac{4\\pi^2}{GM} a^3$

### 4. Interactive Visual Lab
Open **STEM Visual Labs (/labs)** to run both the **Projectile Kinematics Lab** and **Orbital Gravity & Kepler Lab** live.`,
    followUps: [
      'Derive escape velocity from conservation of mechanical energy',
      'Solve a projectile launched from a 45m cliff',
      'Explain why geostationary satellites orbit at 35,786 km',
    ],
  },
  {
    keywords: ['quadratic', 'polynomial', 'factor', 'discriminant', 'roots', 'parabola', 'algebra', 'logarithm', 'exponent'],
    subject: 'Mathematics',
    title: 'Quadratic Equations, Polynomials & Logarithms',
    answer: `## Algebra Foundations — Quadratics & Logarithms

### 1. Quadratic Equation $ax^2 + bx + c = 0$ ($a \\neq 0$)
- **Quadratic Formula:**
  $$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$
- **Discriminant $\\Delta = b^2 - 4ac$:**
  - $\\Delta > 0$: Two distinct real roots
  - $\\Delta = 0$: One repeated real root (vertex touches x-axis)
  - $\\Delta < 0$: Complex conjugate roots
- **Vieta's Formulas:** Sum of roots $r_1 + r_2 = -\\frac{b}{a}$; Product $r_1 r_2 = \\frac{c}{a}$

### 2. Logarithm Laws ($b > 0, b \\neq 1$)
- $\\log_b(xy) = \\log_b x + \\log_b y$
- $\\log_b(x/y) = \\log_b x - \\log_b y$
- $\\log_b(x^k) = k \\log_b x$
- Change of Base: $\\log_b x = \\frac{\\ln x}{\\ln b}$`,
    followUps: [
      'Derive the Quadratic Formula by completing the square',
      'Solve an exponential growth problem using logarithms',
      'Quiz me on Algebra and Quadratics',
    ],
  },
];

export function matchDeepAcademicAnswer(prompt: string, persona = 'Professor', level = 'Standard'): {
  answer: string;
  subject: string;
  followUps: string[];
  matched: boolean;
} {
  const lower = (prompt || '').toLowerCase();

  let best: AcademicEntry | null = null;
  let bestScore = 0;

  for (const entry of DEEP_KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if ((' ' + lower.replace(/[^a-z0-9]+/g, ' ') + ' ').includes(
        ' ' + kw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '
      ) && /[a-z0-9]/i.test(kw)) {
        score += kw.length > 5 ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best && bestScore >= 2) {
    const modeNote =
      persona === 'Socratic'
        ? '\n\n---\n**Socratic Check:** Before moving on, try explaining the core equation above in your own words — what happens if you double the primary input variable?'
        : persona === 'Exam Coach'
        ? '\n\n---\n**Exam Scoring Checklist:** Always state the formula first (0.5 marks), show unit conversions clearly, substitute values before simplifying, and box the final answer with SI units.'
        : '';

    return {
      answer: `${best.answer}${modeNote}`,
      subject: best.subject,
      followUps: best.followUps,
      matched: true,
    };
  }

  // Clean structured first-principles academic decomposition when topic is novel & no API key connected
  const cleanTopic = prompt.replace(/\s+/g, ' ').trim().slice(0, 120) || 'your study concept';
  return {
    answer: `## First-Principles Study Guide: ${cleanTopic}

### 1. Conceptual Frame (${level} · ${persona} Mode)
To master **${cleanTopic}**, break it into three connected layers:
1. **Core Definition:** Identify the governing principle, invariant, or exact mathematical definition behind the concept.
2. **Mechanism & Relationships:** Trace how changing one variable affects the system (cause -> mechanism -> measurable effect).
3. **Edge Cases & Boundary Conditions:** Test what happens at extremes ($0$, $\\infty$, frictionless limit, or worst-case input).

### 2. Active Study Protocol
- **Feynman Test:** Write a 3-sentence explanation without jargon. Any step where you hesitate pinpoints the exact sub-concept to drill.
- **Worked Application:** Write down knowns, unknowns, governing equation, substitution, and verify dimensional units.
- **Spaced Recall:** Click **Save to Flashcards** below to lock key definitions into your SM-2 review queue.

### 3. Unlock Full Generative Reasoning (Free \$0)
Add a free personal **Gemini** or **Groq** API key in **Themes & Settings (/settings)** for live bespoke proofs, step-by-step image/homework vision analysis, and custom multi-file app generation on any niche question.`,
    subject: 'Academic Inquiry',
    followUps: [
      `Break down the core formula for ${cleanTopic}`,
      `Give me a worked example on ${cleanTopic}`,
      `Create a 5-question quiz on ${cleanTopic}`,
    ],
    matched: false,
  };
}
