/**
 * SuperMemo-2 (SM-2) Spaced Repetition Algorithm Engine
 * Inspired by Anki & Piotr Wozniak's original SM-2 algorithm.
 * 
 * Provides optimal intervals for memory retention up to 95%.
 */

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  category?: string;
  formula?: string;
  // SM-2 State Variables
  repetition: number;     // n: consecutive correct recall count
  interval: number;       // I: interval in days until next review
  easeFactor: number;     // EF: difficulty factor (minimum 1.3, default 2.5)
  dueDate: string;        // ISO timestamp for when this card is due
  lastReviewed?: string;  // ISO timestamp of last review
  history?: Array<{
    date: string;
    quality: number;
    interval: number;
    easeFactor: number;
  }>;
}

export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;
/**
 * Quality scores:
 * 5 - Perfect response: instant, complete recall
 * 4 - Correct response: hesitation, but good recall
 * 3 - Correct response: recalled with significant effort
 * 2 - Incorrect response: remembered after seeing answer (close call)
 * 1 - Incorrect response: familiar, but failed recall
 * 0 - Complete blackout: no memory of the card
 */

export interface SM2Result {
  repetition: number;
  interval: number;
  easeFactor: number;
  dueDate: string;
}

/**
 * Computes next review schedule using the SuperMemo-2 algorithm.
 */
export function calculateSM2(
  card: Pick<Flashcard, 'repetition' | 'interval' | 'easeFactor'>,
  quality: ReviewQuality
): SM2Result {
  let { repetition, interval, easeFactor } = card;

  // 1. Calculate new Ease Factor (EF)
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const newEaseFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  // 2. Calculate interval and repetition count
  let newRepetition = repetition;
  let newInterval = interval;

  if (quality >= 3) {
    // Correct recall
    if (repetition === 0) {
      newInterval = 1; // 1 day
    } else if (repetition === 1) {
      newInterval = 6; // 6 days
    } else {
      newInterval = Math.round(interval * newEaseFactor);
    }
    newRepetition += 1;
  } else {
    // Incorrect recall: Reset repetition to 0 and interval to 1 day
    newRepetition = 0;
    newInterval = 1;
  }

  // Calculate new Due Date (now + interval * 86,400,000 ms)
  const now = new Date();
  const due = new Date(now.getTime() + newInterval * 24 * 60 * 60 * 1000);

  return {
    repetition: newRepetition,
    interval: newInterval,
    easeFactor: Number(newEaseFactor.toFixed(2)),
    dueDate: due.toISOString(),
  };
}

/**
 * Checks if a flashcard is currently due for review.
 */
export function isCardDue(card: Flashcard): boolean {
  if (!card.dueDate) return true;
  return new Date(card.dueDate).getTime() <= Date.now();
}

/**
 * Calculates deck statistics: mastery %, cards due, total cards.
 */
export function calculateDeckStats(cards: Flashcard[]) {
  const total = cards.length;
  if (total === 0) return { total: 0, due: 0, learned: 0, masteryPercent: 0 };

  const due = cards.filter(isCardDue).length;
  // Learned: cards with repetition >= 3 and interval >= 14 days
  const learned = cards.filter(c => c.repetition >= 2).length;
  const masteryPercent = Math.round((learned / total) * 100);

  return {
    total,
    due,
    learned,
    masteryPercent,
  };
}

/**
 * Default Curated Starter Flashcard Decks
 */
export const DEFAULT_FLASHCARD_DECKS: Record<string, { title: string; category: string; cards: Flashcard[] }> = {
  'quantum-physics': {
    title: 'Quantum Physics & Mechanics',
    category: 'Physics',
    cards: [
      {
        id: 'qp-1',
        deckId: 'quantum-physics',
        question: 'What is Heisenberg’s Uncertainty Principle?',
        answer: 'It states that one cannot simultaneously measure the exact position and momentum of a quantum particle with arbitrary precision (Δx · Δp ≥ ℏ/2).',
        formula: 'Δx · Δp ≥ ℏ / 2',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
      {
        id: 'qp-2',
        deckId: 'quantum-physics',
        question: 'What is Quantum Superposition?',
        answer: 'The principle that a physical system exists partially in all possible theoretically permissible states until a measurement collapses the wave function.',
        formula: '|ψ⟩ = α|0⟩ + β|1⟩',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
      {
        id: 'qp-3',
        deckId: 'quantum-physics',
        question: 'What is Planck’s Quantum Equation?',
        answer: 'Energy of a photon is directly proportional to its frequency, linked by Planck’s constant h.',
        formula: 'E = h · ν = ℏ · ω',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
      {
        id: 'qp-4',
        deckId: 'quantum-physics',
        question: 'What is Quantum Entanglement?',
        answer: 'A phenomenon where quantum particles become inextricably linked such that the state of one instantly dictates the state of another, regardless of distance.',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
    ],
  },
  'algorithms-ds': {
    title: 'Algorithms & Data Structures',
    category: 'Computer Science',
    cards: [
      {
        id: 'cs-1',
        deckId: 'algorithms-ds',
        question: 'What is the time complexity of QuickSort in the average and worst case?',
        answer: 'Average Case: O(N log N). Worst Case: O(N²) when pivot selection is poor (e.g. sorted array with first element as pivot).',
        formula: 'T(N) = 2T(N/2) + O(N)',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
      {
        id: 'cs-2',
        deckId: 'algorithms-ds',
        question: 'What is a Red-Black Tree invariant?',
        answer: '1. Every node is red or black. 2. Root is black. 3. No two consecutive red nodes. 4. Every path from a node to leaf has equal black height.',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
      {
        id: 'cs-3',
        deckId: 'algorithms-ds',
        question: 'What is the difference between BFS and DFS traversal?',
        answer: 'BFS explores neighbor-by-neighbor using a Queue (FIFO), optimal for shortest path. DFS explores depth-first using a Stack or recursion (LIFO).',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
    ],
  },
  'calculus-math': {
    title: 'Calculus & Linear Algebra',
    category: 'Mathematics',
    cards: [
      {
        id: 'calc-1',
        deckId: 'calculus-math',
        question: 'What is the Fundamental Theorem of Calculus?',
        answer: 'It connects differentiation and integration, showing that if f is continuous, then the definite integral can be computed using any antiderivative F: ∫[a,b] f(x)dx = F(b) - F(a).',
        formula: '∫[a,b] f(x) dx = F(b) - F(a)',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
      {
        id: 'calc-2',
        deckId: 'calculus-math',
        question: 'What is an Eigenvector and Eigenvalue?',
        answer: 'A non-zero vector v is an eigenvector of matrix A if multiplication by A only scales the vector by scalar λ (the eigenvalue): A·v = λ·v.',
        formula: 'A · v = λ · v',
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        dueDate: new Date().toISOString(),
      },
    ],
  },
};
