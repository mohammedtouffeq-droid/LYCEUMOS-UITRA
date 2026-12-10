export interface TestCase {
  label: string;
  args: any[];
  expected: any;
}

export interface CodingChallenge {
  id: string;
  title: string;
  difficulty: 'Foundation' | 'Standard' | 'Olympiad';
  topic: string;
  xp: number;
  fnName: string;
  description: string;
  hint: string;
  starterCode: string;
  tests: TestCase[];
}

export const CODERX_CHALLENGES: CodingChallenge[] = [
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Foundation',
    topic: 'Algorithms · O(log N)',
    xp: 50,
    fnName: 'binarySearch',
    description: 'Given a sorted ascending array `nums` and integer `target`, return the index of `target`, or `-1` if not found.',
    hint: 'Maintain two pointers `lo = 0` and `hi = nums.length - 1`. Compute `mid = Math.floor((lo + hi) / 2)` and cut the search space in half each iteration.',
    starterCode: `// Return the index of target in sorted array nums, or -1 if absent.
function binarySearch(nums, target) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
`,
    tests: [
      { label: 'Target in middle', args: [[2, 5, 9, 14, 21, 30], 14], expected: 3 },
      { label: 'First element', args: [[1, 3, 5, 7], 1], expected: 0 },
      { label: 'Missing element', args: [[4, 8, 12, 16], 10], expected: -1 },
      { label: 'Single element hit', args: [[42], 42], expected: 0 },
    ],
  },
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Foundation',
    topic: 'Hash Maps · O(N)',
    xp: 50,
    fnName: 'twoSum',
    description: 'Return indices `[i, j]` of two distinct numbers in `nums` that add up to `target`.',
    hint: 'Store each visited number -> index in a Map. For each `x`, check if `target - x` is already in the Map.',
    starterCode: `// Return [i, j] such that nums[i] + nums[j] === target.
function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}
`,
    tests: [
      { label: 'Standard pair', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: 'Middle pair', args: [[3, 2, 4], 6], expected: [1, 2] },
      { label: 'Duplicate values', args: [[3, 3], 6], expected: [0, 1] },
      { label: 'Negative numbers', args: [[-4, 1, 8, 10], 4], expected: [0, 2] },
    ],
  },
  {
    id: 'valid-palindrome',
    title: 'Valid Palindrome',
    difficulty: 'Foundation',
    topic: 'Two Pointers · Strings',
    xp: 50,
    fnName: 'isPalindrome',
    description: 'Return `true` if string `s` reads the same forward and backward after lowercasing and ignoring non-alphanumeric characters.',
    hint: 'Normalize with `s.toLowerCase().replace(/[^a-z0-9]/g, "")`, then compare characters from left and right inward.',
    starterCode: `// Return true if s is an alphanumeric palindrome (case-insensitive).
function isPalindrome(s) {
  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  let l = 0, r = clean.length - 1;
  while (l < r) {
    if (clean[l] !== clean[r]) return false;
    l++; r--;
  }
  return true;
}
`,
    tests: [
      { label: 'Classic phrase', args: ['A man, a plan, a canal: Panama'], expected: true },
      { label: 'Non-palindrome', args: ['lyceum workspace'], expected: false },
      { label: 'Empty string', args: [' '], expected: true },
      { label: 'Digits included', args: ['12321'], expected: true },
    ],
  },
  {
    id: 'fibonacci-dp',
    title: 'Fibonacci via Dynamic Programming',
    difficulty: 'Standard',
    topic: 'Dynamic Programming · O(N)',
    xp: 75,
    fnName: 'fib',
    description: 'Return the n-th Fibonacci number where `fib(0) = 0`, `fib(1) = 1`, and `fib(n) = fib(n-1) + fib(n-2)` in O(N) time.',
    hint: 'Use two rolling variables `a = 0, b = 1` in a single loop from `2` to `n` for O(1) space.',
    starterCode: `// Compute the n-th Fibonacci number in O(N) time and O(1) space.
function fib(n) {
  if (n <= 1) return n;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) {
    const next = a + b;
    a = b;
    b = next;
  }
  return b;
}
`,
    tests: [
      { label: 'Base case n=0', args: [0], expected: 0 },
      { label: 'fib(7)', args: [7], expected: 13 },
      { label: 'fib(15)', args: [15], expected: 610 },
      { label: 'fib(30)', args: [30], expected: 832040 },
    ],
  },
  {
    id: 'count-primes',
    title: 'Sieve of Eratosthenes',
    difficulty: 'Standard',
    topic: 'Number Theory · Math',
    xp: 75,
    fnName: 'countPrimes',
    description: 'Return the count of prime numbers strictly less than integer `n`.',
    hint: 'Create a boolean array of size `n` initialized to `true`, mark multiples of each prime `p` starting at `p * p` as `false`.',
    starterCode: `// Return how many prime numbers are strictly less than n.
function countPrimes(n) {
  if (n <= 2) return 0;
  const isPrime = new Array(n).fill(true);
  isPrime[0] = isPrime[1] = false;
  for (let p = 2; p * p < n; p++) {
    if (isPrime[p]) {
      for (let m = p * p; m < n; m += p) isPrime[m] = false;
    }
  }
  return isPrime.filter(Boolean).length;
}
`,
    tests: [
      { label: 'n = 10 -> 4 primes', args: [10], expected: 4 },
      { label: 'n = 2 -> 0 primes', args: [2], expected: 0 },
      { label: 'n = 30 -> 10 primes', args: [30], expected: 10 },
      { label: 'n = 100 -> 25 primes', args: [100], expected: 25 },
    ],
  },
  {
    id: 'balanced-brackets',
    title: 'Valid Balanced Brackets',
    difficulty: 'Standard',
    topic: 'Stacks · Parsers',
    xp: 75,
    fnName: 'isValidBrackets',
    description: 'Return `true` if brackets `()`, `[]`, and `{}` are properly closed in the exact nested order.',
    hint: 'Push opening brackets onto a stack. When seeing a closing bracket, pop and verify it matches the expected opener.',
    starterCode: `// Return true if all (), [], {} brackets are balanced.
function isValidBrackets(s) {
  const stack = [];
  const match = { ')': '(', ']': '[', '}': '{' };
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (match[ch]) {
      if (stack.pop() !== match[ch]) return false;
    }
  }
  return stack.length === 0;
}
`,
    tests: [
      { label: 'Nested valid', args: ['({[]})'], expected: true },
      { label: 'Crossed invalid', args: ['([)]'], expected: false },
      { label: 'Sequential valid', args: ['()[]{}'], expected: true },
      { label: 'Unclosed opener', args: ['((['], expected: false },
    ],
  },
  {
    id: 'projectile-range',
    title: 'Physics: Projectile Range Solver',
    difficulty: 'Foundation',
    topic: 'Physics · Scientific Computing',
    xp: 60,
    fnName: 'projectileRange',
    description: 'Compute horizontal projectile range `R = (v0^2 * sin(2 * theta)) / g` rounded to 2 decimal places (`angleDeg` in degrees, `g = 9.81`).',
    hint: 'Convert degrees to radians via `rad = angleDeg * Math.PI / 180`, then use `Math.round(R * 100) / 100`.',
    starterCode: `// Return horizontal range rounded to 2 decimal places (g = 9.81 m/s^2).
function projectileRange(v0, angleDeg) {
  const g = 9.81;
  const rad = (angleDeg * Math.PI) / 180;
  const r = (v0 * v0 * Math.sin(2 * rad)) / g;
  return Math.round(r * 100) / 100;
}
`,
    tests: [
      { label: 'v0=20 m/s at 45 deg', args: [20, 45], expected: 40.77 },
      { label: 'v0=30 m/s at 30 deg', args: [30, 30], expected: 79.45 },
      { label: 'v0=0 m/s at 45 deg', args: [0, 45], expected: 0 },
      { label: 'v0=10 m/s at 90 deg', args: [10, 90], expected: 0 },
    ],
  },
  {
    id: 'merge-sorted',
    title: 'Merge Two Sorted Arrays',
    difficulty: 'Olympiad',
    topic: 'Merge Sort Core · O(N+M)',
    xp: 80,
    fnName: 'mergeSorted',
    description: 'Merge two ascending sorted arrays `a` and `b` into one sorted ascending array in linear O(N + M) time.',
    hint: 'Advance two indices `i` and `j`, always pushing the smaller element, then append remaining elements.',
    starterCode: `// Merge two sorted ascending arrays in O(N + M) linear time.
function mergeSorted(a, b) {
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] <= b[j]) out.push(a[i++]);
    else out.push(b[j++]);
  }
  while (i < a.length) out.push(a[i++]);
  while (j < b.length) out.push(b[j++]);
  return out;
}
`,
    tests: [
      { label: 'Interleaved arrays', args: [[1, 4, 7], [2, 3, 8]], expected: [1, 2, 3, 4, 7, 8] },
      { label: 'One empty array', args: [[], [5, 9]], expected: [5, 9] },
      { label: 'Duplicates preserved', args: [[2, 2], [1, 2, 3]], expected: [1, 2, 2, 2, 3] },
      { label: 'Negatives included', args: [[-5, 0], [-3, 4]], expected: [-5, -3, 0, 4] },
    ],
  },
];

export interface ChallengeRunResult {
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  cases: Array<{
    label: string;
    passed: boolean;
    expected: string;
    actual: string;
    error?: string;
  }>;
}

export function gradeChallengeCode(challenge: CodingChallenge, code: string): ChallengeRunResult {
  const cases: ChallengeRunResult['cases'] = [];
  let fn: ((...args: any[]) => any) | null = null;
  let compileError = '';

  try {
    const factory = new Function(`"use strict";\n${code}\nreturn typeof ${challenge.fnName} === "function" ? ${challenge.fnName} : null;`);
    fn = factory();
    if (!fn) {
      compileError = `Function "${challenge.fnName}" was not found. Keep its exact name.`;
    }
  } catch (e: any) {
    compileError = String(e?.message || e);
  }

  for (const tc of challenge.tests) {
    if (!fn || compileError) {
      cases.push({
        label: tc.label,
        passed: false,
        expected: JSON.stringify(tc.expected),
        actual: 'Compile Error',
        error: compileError,
      });
      continue;
    }
    try {
      const clonedArgs = JSON.parse(JSON.stringify(tc.args));
      const actual = fn(...clonedArgs);
      const passed = JSON.stringify(actual) === JSON.stringify(tc.expected);
      cases.push({
        label: tc.label,
        passed,
        expected: JSON.stringify(tc.expected),
        actual: JSON.stringify(actual),
      });
    } catch (e: any) {
      cases.push({
        label: tc.label,
        passed: false,
        expected: JSON.stringify(tc.expected),
        actual: 'Runtime Error',
        error: String(e?.message || e),
      });
    }
  }

  const passedCount = cases.filter(c => c.passed).length;
  return {
    passedCount,
    totalCount: cases.length,
    allPassed: passedCount === cases.length && cases.length > 0,
    cases,
  };
}
