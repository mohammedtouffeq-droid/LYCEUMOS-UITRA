// Lyceum OS — 8-Pass Comprehensive Verification Audit
// Executes 8 distinct passes across all 36 core routes and dynamic engines.

const BASE_URL = 'http://localhost:3000';

const ROUTES_36 = [
  { name: 'Dashboard', path: '/' },
  { name: 'AI Tutor', path: '/tutor' },
  { name: 'Lyceum Codex', path: '/codex' },
  { name: '3Blue1Brown Concept Engine', path: '/visual-engine' },
  { name: 'App Info', path: '/app-info' },
  { name: 'Video Lectures', path: '/video-lectures' },
  { name: '100/100 Exam Generator', path: '/exam-generator' },
  { name: 'AI Voice Help Agent', path: '/voice-agent' },
  { name: 'Tiny Wins Garden (SM-2)', path: '/tiny-wins-garden' },
  { name: 'Study Timer & Oral Test', path: '/study-timer' },
  { name: 'Global Learning OS', path: '/learning-os' },
  { name: 'Curriculum', path: '/curriculum' },
  { name: 'Practice', path: '/practice' },
  { name: 'Study Rooms', path: '/study-rooms' },
  { name: 'People & Messages', path: '/social' },
  { name: 'Classroom Suite Hub', path: '/classroom-suite' },
  { name: 'Safe Class Chat & Q&A', path: '/class-chat' },
  { name: 'AI Lesson Plan Generator', path: '/lesson-planner' },
  { name: 'AI Slide Deck Presenter', path: '/ai-slides' },
  { name: 'Live Classroom Quiz Arena', path: '/live-quiz' },
  { name: 'Snap & Mark AI Grader', path: '/snap-mark' },
  { name: 'Family Digest & Parent Portal', path: '/family-digest' },
  { name: 'Learning Walls', path: '/learning-walls' },
  { name: 'Learning Arcade', path: '/arcade' },
  { name: 'Quiet Signal & Reset', path: '/quiet-signal' },
  { name: 'Project Packs', path: '/project-packs' },
  { name: 'Learning Graph', path: '/learning-graph' },
  { name: 'Memory Engine', path: '/learning-core' },
  { name: 'Universal Search', path: '/search' },
  { name: 'Study Tools', path: '/study-tools' },
  { name: 'Resources', path: '/resources' },
  { name: 'Control Center', path: '/settings' },
  { name: 'Account & access', path: '/account' },
  { name: 'Support', path: '/support' },
  { name: 'Patrons of Knowledge', path: '/patron' },
  { name: 'Sign In / Switch Account', path: '/login' }
];

const PASS_TOPICS = [
  "Euclid's division lemma",
  "Quadratic Equations and Roots",
  "Arithmetic Progressions (AP)",
  "Trigonometric Ratios and Identities",
  "Coordinate Geometry Distance Formula",
  "Ohm's Law and Circuit Resistance",
  "Kinetic Energy and Mechanics",
  "Probability and Chance"
];

const PASS_PYTHON_TESTS = [
  { desc: 'Sum 1..10', code: 'print("RES:", sum(range(1, 11)))', expected: 'RES: 55' },
  { desc: 'Power 2^10', code: 'print("RES:", 2**10)', expected: 'RES: 1024' },
  { desc: 'Factorial 6', code: 'import math; print("RES:", math.factorial(6))', expected: 'RES: 720' },
  { desc: 'List Comprehension', code: 'print("RES:", [x*x for x in range(5)])', expected: 'RES: [0, 1, 4, 9, 16]' },
  { desc: 'Fibonacci 7th', code: 'def fib(n): return n if n <= 1 else fib(n-1) + fib(n-2)\nprint("RES:", fib(7))', expected: 'RES: 13' },
  { desc: 'String Reverse', code: 'print("RES:", "Lyceum"[::-1])', expected: 'RES: muecyL' },
  { desc: 'Prime Check', code: 'def is_p(n): return n > 1 and all(n%i!=0 for i in range(2, int(n**0.5)+1))\nprint("RES:", is_p(97))', expected: 'RES: True' },
  { desc: 'Stats Mean', code: 'nums = [10, 20, 30, 40, 50]; print("RES:", sum(nums)/len(nums))', expected: 'RES: 30.0' }
];

const PASS_CODEX_PROMPTS = [
  'Linear Kanban Todo App',
  'Developer Portfolio Showcase',
  'Live Weather Forecast Dashboard',
  'Web Audio Synthesizer Piano',
  'Cyber Store Ecommerce Cart',
  'MonkeyType Typing Speed Test',
  'N-Body Gravitational Orbit Simulator',
  'Live Markdown Note Editor'
];

async function httpGet(url) {
  const start = Date.now();
  const res = await fetch(url, { headers: { 'User-Agent': 'Lyceum-8Pass-Audit/1.0' } });
  const text = await res.text();
  const duration = Date.now() - start;
  return { status: res.status, size: text.length, duration, ok: res.ok };
}

async function httpPost(url, body) {
  const start = Date.now();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  const duration = Date.now() - start;
  return { status: res.status, data, duration, ok: res.ok };
}

async function runPass(passNumber) {
  const passIdx = passNumber - 1;
  const topic = PASS_TOPICS[passIdx];
  const pyTest = PASS_PYTHON_TESTS[passIdx];
  const codexPrompt = PASS_CODEX_PROMPTS[passIdx];

  console.log(`\n================================================================================`);
  console.log(`▶ EXECUTING AUDIT PASS ${passNumber} / 8`);
  console.log(`  Topic: "${topic}" | Python: "${pyTest.desc}" | Codex Prompt: "${codexPrompt}"`);
  console.log(`================================================================================`);

  // 1. Audit all 36 Routes
  let routeSuccessCount = 0;
  for (const r of ROUTES_36) {
    try {
      const res = await httpGet(`${BASE_URL}${r.path}`);
      if (res.status === 200) {
        routeSuccessCount++;
      } else {
        console.error(`  [WARN] Route ${r.path} (${r.name}) returned status ${res.status}`);
      }
    } catch (e) {
      console.error(`  [FAIL] Route ${r.path} error: ${e.message}`);
    }
  }
  console.log(`  ✓ Routes Check: ${routeSuccessCount} / 36 routes returned 200 OK.`);

  // 2. Practice Dynamic Generation & Verification Check
  let practicePassed = false;
  let practiceDetail = '';
  try {
    const sess = await httpPost(`${BASE_URL}/api/product/practice/session`, {
      topic,
      mode: 'practice',
      difficulty: 'adaptive',
      count: 3
    });

    if (sess.ok && sess.data?.questions?.length >= 3) {
      const q0 = sess.data.questions[0];
      // Check answer verification
      const checkRes = await httpPost(`${BASE_URL}/api/product/practice/answer`, {
        session_id: sess.data.id,
        question_id: q0.id,
        answer: 0
      });

      const correctIdx = checkRes.data.correct_index;
      // Now submit the known correct answer
      const rightRes = await httpPost(`${BASE_URL}/api/product/practice/answer`, {
        session_id: sess.data.id,
        question_id: q0.id,
        answer: correctIdx
      });

      if (rightRes.data.correct === true) {
        practicePassed = true;
        practiceDetail = `Generated 3 procedural questions for "${topic}". Sample: "${q0.prompt.slice(0, 45)}...". Answer verified: TRUE.`;
      } else {
        practiceDetail = `Answer verification failed: expected true, got ${rightRes.data.correct}`;
      }
    } else {
      practiceDetail = `Session questions empty or error`;
    }
  } catch (e) {
    practiceDetail = `Practice error: ${e.message}`;
  }
  console.log(`  ${practicePassed ? '✓' : '✗'} Dynamic Practice: ${practiceDetail}`);

  // 3. Real Python Execution Check
  let pyPassed = false;
  let pyDetail = '';
  try {
    const pyRes = await httpPost(`${BASE_URL}/api/codex/execute`, { code: pyTest.code });
    if (pyRes.ok && pyRes.data?.status === 'success' && pyRes.data?.stdout?.trim() === pyTest.expected) {
      pyPassed = true;
      pyDetail = `Executed "${pyTest.desc}" in ${pyRes.data.execution_time_ms}ms -> Output: "${pyRes.data.stdout.trim()}"`;
    } else {
      pyDetail = `Unexpected py output: ${JSON.stringify(pyRes.data)}`;
    }
  } catch (e) {
    pyDetail = `Python execution error: ${e.message}`;
  }
  console.log(`  ${pyPassed ? '✓' : '✗'} Python 3.12 Engine: ${pyDetail}`);

  // 4. Codex App Generator Check
  let codexPassed = false;
  let codexDetail = '';
  try {
    const codexRes = await httpPost(`${BASE_URL}/api/codex/generate`, { prompt: codexPrompt });
    if (codexRes.ok && codexRes.data?.files?.['index.html']) {
      const filesCount = Object.keys(codexRes.data.files).length;
      codexPassed = true;
      codexDetail = `Synthesized "${codexPrompt}" via [${codexRes.data.engine}] with ${filesCount} files.`;
    } else {
      codexDetail = `Codex generation failed: ${JSON.stringify(codexRes.data)}`;
    }
  } catch (e) {
    codexDetail = `Codex error: ${e.message}`;
  }
  console.log(`  ${codexPassed ? '✓' : '✗'} Lyceum Codex Studio: ${codexDetail}`);

  // 5. Video Lectures Catalog Check
  let videoPassed = false;
  try {
    const vidRes = await httpGet(`${BASE_URL}/api/video-lectures/chapters`);
    videoPassed = (vidRes.status === 200 && vidRes.size > 50);
  } catch (e) {}
  console.log(`  ${videoPassed ? '✓' : '✗'} Video Lectures Catalog: ${videoPassed ? 'Active & Accessible' : 'Error'}`);

  return {
    pass: passNumber,
    routesOk: routeSuccessCount === 36,
    routesCount: routeSuccessCount,
    practicePassed,
    pyPassed,
    codexPassed,
    videoPassed,
    topic,
    pyDetail,
    practiceDetail
  };
}

async function main() {
  console.log(`\n================================================================================`);
  console.log(`           LYCEUM OS 8-PASS DEEP AUDIT HARNESS STARTING`);
  console.log(`           Target: ${BASE_URL} | 36 Routes × 8 Passes = 288 Route Invocations`);
  console.log(`================================================================================`);

  const results = [];
  for (let p = 1; p <= 8; p++) {
    const res = await runPass(p);
    results.push(res);
  }

  console.log(`\n\n================================================================================`);
  console.log(`                       FINAL 8-PASS AUDIT SUMMARY MATRIX`);
  console.log(`================================================================================`);
  console.log(`Pass # | 36 Routes | Dynamic Practice (Parametric) | Real Python 3.12 | Lyceum Codex | Video Lectures`);
  console.log(`--------------------------------------------------------------------------------`);
  for (const r of results) {
    const rIcon = r.routesOk ? '36/36 OK' : `${r.routesCount}/36`;
    const pIcon = r.practicePassed ? 'PASS (Dynamic)' : 'FAIL';
    const pyIcon = r.pyPassed ? 'PASS (Real 3.12)' : 'FAIL';
    const cIcon = r.codexPassed ? 'PASS (Multi-file)' : 'FAIL';
    const vIcon = r.videoPassed ? 'PASS' : 'FAIL';
    console.log(`Pass ${r.pass} |  ${rIcon.padEnd(8)} | ${pIcon.padEnd(29)} | ${pyIcon.padEnd(16)} | ${cIcon.padEnd(14)} | ${vIcon}`);
  }
  console.log(`================================================================================`);

  const allPassed = results.every(r => r.routesOk && r.practicePassed && r.pyPassed && r.codexPassed && r.videoPassed);
  console.log(`OVERALL VERDICT: ${allPassed ? '100% PERFECT PASS ACROSS ALL 8 ROUNDS' : 'SOME CHECKS FAILED'}\n`);
}

main().catch(err => {
  console.error('Audit failed with fatal error:', err);
  process.exit(1);
});
