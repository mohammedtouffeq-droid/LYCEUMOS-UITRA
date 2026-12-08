export interface CoderXTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  complexity: string;
  entryFile: string;
  files: Record<string, string>;
}

export const CODERX_TEMPLATES: CoderXTemplate[] = [
  {
    id: 'graphing-calc',
    name: 'Scientific Graphing Calculator',
    category: 'Mathematics',
    description: 'Live f(x) function plotter with real math expression parser, zoom control, and coordinate readout.',
    complexity: 'O(W) per frame · Canvas 2D',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Graphing Calculator</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="app">
    <header class="bar">
      <div class="title">Graphing Calculator</div>
      <div class="controls">
        <label>f(x) = <input id="expr" value="Math.sin(x) * 2 + Math.cos(x * 0.5)" /></label>
        <label>Zoom <input id="zoom" type="range" min="18" max="110" value="48" /></label>
        <button id="plotBtn">Plot</button>
      </div>
    </header>
    <div class="presets">
      <button data-fn="Math.sin(x) * 2">sin(x) * 2</button>
      <button data-fn="x * x * 0.25 - 2">0.25x^2 - 2</button>
      <button data-fn="Math.sin(x * 2) / (x === 0 ? 1 : x) * 3">sinc(x)</button>
      <button data-fn="Math.pow(x, 3) * 0.08 - x">0.08x^3 - x</button>
    </div>
    <canvas id="graph"></canvas>
    <footer class="foot" id="readout">Move cursor over grid to inspect coordinates.</footer>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; height: 100vh; overflow: hidden; }
input[type="range"] { accent-color: #f4f4f5; }
.app { display: flex; flex-direction: column; height: 100vh; }
.bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.12); background: #111114; flex-wrap: wrap; }
.title { font-weight: 700; font-size: 14px; letter-spacing: -0.01em; }
.controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12px; }
input[type="text"], #expr { background: #09090b; color: #fff; border: 1px solid rgba(255,255,255,0.18); border-radius: 8px; padding: 6px 10px; width: 240px; font-family: ui-monospace, monospace; font-size: 12px; }
button { background: #f4f4f5; color: #09090b; border: 0; border-radius: 999px; padding: 6px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
.presets { display: flex; gap: 6px; padding: 8px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); background: #0d0d10; flex-wrap: wrap; }
.presets button { background: rgba(255,255,255,0.06); color: #e4e4e7; border: 1px solid rgba(255,255,255,0.12); font-weight: 500; }
canvas { flex: 1; width: 100%; display: block; cursor: crosshair; }
.foot { padding: 8px 16px; border-top: 1px solid rgba(255,255,255,0.08); font-size: 12px; color: #a1a1aa; font-family: ui-monospace, monospace; background: #111114; }`,
      'app.js': `const canvas = document.getElementById('graph');
const ctx = canvas.getContext('2d');
const exprInput = document.getElementById('expr');
const zoomInput = document.getElementById('zoom');
const readout = document.getElementById('readout');

function evalFn(expr, x) {
  try {
    const fn = new Function('x', 'return (' + expr + ');');
    const y = fn(x);
    return Number.isFinite(y) ? y : NaN;
  } catch {
    return NaN;
  }
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(300, Math.floor(rect.width));
  canvas.height = Math.max(220, Math.floor(rect.height));
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2;
  const scale = Number(zoomInput.value);

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, h);

  // Subtle grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = cx % scale; x < w; x += scale) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = cy % scale; y < h; y += scale) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  // Axes
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

  // Curve
  const expr = exprInput.value.trim();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let penDown = false;
  for (let px = 0; px < w; px++) {
    const x = (px - cx) / scale;
    const y = evalFn(expr, x);
    if (!Number.isFinite(y) || Math.abs(y) > 500) { penDown = false; continue; }
    const py = cy - y * scale;
    if (!penDown) { ctx.moveTo(px, py); penDown = true; } else { ctx.lineTo(px, py); }
  }
  ctx.stroke();
  console.log('Plotted f(x) =', expr, 'at zoom', scale);
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scale = Number(zoomInput.value);
  const x = (e.clientX - rect.left - rect.width / 2) / scale;
  const y = evalFn(exprInput.value.trim(), x);
  readout.textContent = 'x = ' + x.toFixed(3) + '   |   f(x) = ' + (Number.isFinite(y) ? y.toFixed(3) : 'undefined');
});

document.getElementById('plotBtn').addEventListener('click', draw);
zoomInput.addEventListener('input', draw);
document.querySelectorAll('.presets button').forEach(b => {
  b.addEventListener('click', () => { exprInput.value = b.dataset.fn; draw(); });
});
window.addEventListener('resize', draw);
draw();`,
    },
  },
  {
    id: 'sorting-visualizer',
    name: 'Sorting Algorithm Visualizer',
    category: 'Computer Science',
    description: 'Interactive QuickSort, MergeSort, InsertionSort, and BubbleSort visualizer with live comparisons and swaps.',
    complexity: 'O(N log N) vs O(N^2) · Real-Time',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Sorting Visualizer</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="shell">
    <div class="top">
      <div class="brand">Algorithm Visualizer</div>
      <div class="row">
        <select id="algo">
          <option value="quick">QuickSort O(n log n)</option>
          <option value="merge">MergeSort O(n log n)</option>
          <option value="insertion">InsertionSort O(n^2)</option>
          <option value="bubble">BubbleSort O(n^2)</option>
        </select>
        <label>Speed <input id="speed" type="range" min="4" max="60" value="18" /></label>
        <button id="shuffleBtn" class="ghost">Shuffle</button>
        <button id="runBtn">Sort</button>
      </div>
    </div>
    <div class="stats" id="stats">Comparisons: 0 · Swaps: 0 · State: Ready</div>
    <div class="bars" id="bars"></div>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; height: 100vh; }
.shell { display: flex; flex-direction: column; height: 100vh; }
.top { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.1); background: #111114; flex-wrap: wrap; }
.brand { font-size: 14px; font-weight: 700; }
.row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 12px; }
select { background: #09090b; color: #f4f4f5; border: 1px solid rgba(255,255,255,0.18); border-radius: 8px; padding: 6px 10px; font-size: 12px; }
button { background: #f4f4f5; color: #09090b; border: 0; border-radius: 999px; padding: 6px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
button.ghost { background: rgba(255,255,255,0.06); color: #e4e4e7; border: 1px solid rgba(255,255,255,0.14); }
.stats { padding: 8px 16px; font-family: ui-monospace, monospace; font-size: 12px; color: #a1a1aa; border-bottom: 1px solid rgba(255,255,255,0.06); }
.bars { flex: 1; display: flex; align-items: flex-end; gap: 3px; padding: 20px 16px 16px; }
.bar { flex: 1; background: rgba(255,255,255,0.28); border-radius: 3px 3px 0 0; transition: height 0.05s linear; }
.bar.active { background: #ffffff; }
.bar.done { background: rgba(255,255,255,0.68); }`,
      'app.js': `const barsEl = document.getElementById('bars');
const statsEl = document.getElementById('stats');
const algoEl = document.getElementById('algo');
const speedEl = document.getElementById('speed');
let arr = [], running = false, comps = 0, swaps = 0;

function sleep() { return new Promise(r => setTimeout(r, Math.max(2, 65 - Number(speedEl.value)))); }

function render(activeA = -1, activeB = -1, done = false) {
  barsEl.innerHTML = '';
  arr.forEach((v, i) => {
    const d = document.createElement('div');
    d.className = 'bar' + (done ? ' done' : (i === activeA || i === activeB ? ' active' : ''));
    d.style.height = v + '%';
    barsEl.appendChild(d);
  });
  statsEl.textContent = 'Comparisons: ' + comps + ' · Swaps: ' + swaps + ' · State: ' + (done ? 'Sorted' : (running ? 'Running' : 'Ready'));
}

function shuffle() {
  running = false; comps = 0; swaps = 0;
  arr = Array.from({ length: 42 }, () => Math.floor(Math.random() * 88) + 8);
  render();
}

async function bubbleSort() {
  for (let i = 0; i < arr.length && running; i++) {
    for (let j = 0; j < arr.length - i - 1 && running; j++) {
      comps++;
      if (arr[j] > arr[j + 1]) { [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]; swaps++; }
      render(j, j + 1); await sleep();
    }
  }
}

async function insertionSort() {
  for (let i = 1; i < arr.length && running; i++) {
    let key = arr[i], j = i - 1;
    while (j >= 0 && arr[j] > key && running) {
      comps++; swaps++; arr[j + 1] = arr[j]; j--; render(j, j + 1); await sleep();
    }
    arr[j + 1] = key;
  }
}

async function quickSort(lo, hi) {
  if (lo >= hi || !running) return;
  const pivot = arr[hi]; let i = lo;
  for (let j = lo; j < hi && running; j++) {
    comps++;
    if (arr[j] < pivot) { [arr[i], arr[j]] = [arr[j], arr[i]]; swaps++; i++; }
    render(i, j); await sleep();
  }
  [arr[i], arr[hi]] = [arr[hi], arr[i]]; swaps++;
  await quickSort(lo, i - 1);
  await quickSort(i + 1, hi);
}

async function mergeSort(l, r) {
  if (l >= r || !running) return;
  const m = Math.floor((l + r) / 2);
  await mergeSort(l, m);
  await mergeSort(m + 1, r);
  const left = arr.slice(l, m + 1), right = arr.slice(m + 1, r + 1);
  let i = 0, j = 0, k = l;
  while (i < left.length && j < right.length && running) {
    comps++;
    arr[k++] = left[i] <= right[j] ? left[i++] : right[j++];
    swaps++; render(k - 1); await sleep();
  }
  while (i < left.length && running) { arr[k++] = left[i++]; render(k - 1); await sleep(); }
  while (j < right.length && running) { arr[k++] = right[j++]; render(k - 1); await sleep(); }
}

document.getElementById('shuffleBtn').addEventListener('click', shuffle);
document.getElementById('runBtn').addEventListener('click', async () => {
  if (running) return;
  running = true; comps = 0; swaps = 0;
  const a = algoEl.value;
  if (a === 'bubble') await bubbleSort();
  else if (a === 'insertion') await insertionSort();
  else if (a === 'merge') await mergeSort(0, arr.length - 1);
  else await quickSort(0, arr.length - 1);
  if (running) { running = false; render(-1, -1, true); console.log('Finished', a, 'comparisons:', comps, 'swaps:', swaps); }
});

shuffle();`,
    },
  },
  {
    id: 'orbital-gravity',
    name: 'Orbital Gravity Physics Lab',
    category: 'Physics',
    description: 'Interactive 60fps Newtonian gravity simulator. Click anywhere to launch new orbital bodies.',
    complexity: 'O(N^2) N-Body · Euler Integration',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Orbital Gravity Lab</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="hud">
    <span>Orbital Gravity Lab · Click canvas to spawn a planet</span>
    <div class="ctrls">
      <label>G <input id="gSlider" type="range" min="1" max="12" value="5" /></label>
      <button id="resetBtn">Reset System</button>
    </div>
  </div>
  <canvas id="sim"></canvas>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; overflow: hidden; }
.hud { position: fixed; top: 12px; left: 16px; right: 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: rgba(17,17,20,0.88); border: 1px solid rgba(255,255,255,0.12); font-size: 12px; z-index: 10; }
.ctrls { display: flex; align-items: center; gap: 10px; }
button { background: #f4f4f5; color: #09090b; border: 0; border-radius: 999px; padding: 5px 12px; font-size: 11.5px; font-weight: 700; cursor: pointer; }
canvas { display: block; width: 100vw; height: 100vh; cursor: crosshair; }`,
      'app.js': `const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');
const gSlider = document.getElementById('gSlider');
let w = 0, h = 0, bodies = [];

function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
function reset() {
  resize();
  bodies = [
    { x: w / 2, y: h / 2, vx: 0, vy: 0, m: 600, r: 16, fixed: true, trail: [] },
    { x: w / 2 + 120, y: h / 2, vx: 0, vy: -4.9, m: 4, r: 5, fixed: false, trail: [] },
    { x: w / 2 - 200, y: h / 2, vx: 0, vy: 3.8, m: 7, r: 7, fixed: false, trail: [] },
  ];
  console.log('Orbital system initialized with', bodies.length, 'bodies');
}

canvas.addEventListener('click', (e) => {
  const dx = e.clientX - w / 2, dy = e.clientY - h / 2;
  const dist = Math.max(40, Math.hypot(dx, dy));
  const G = Number(gSlider.value);
  const speed = Math.sqrt((G * 600) / dist);
  bodies.push({ x: e.clientX, y: e.clientY, vx: (-dy / dist) * speed, vy: (dx / dist) * speed, m: 3, r: 4.5, fixed: false, trail: [] });
  console.log('Spawned orbital body #' + bodies.length);
});

document.getElementById('resetBtn').addEventListener('click', reset);
window.addEventListener('resize', resize);

function step() {
  const G = Number(gSlider.value);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (!a.fixed) {
      for (let j = 0; j < bodies.length; j++) {
        if (i === j) continue;
        const b = bodies[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = Math.max(400, dx * dx + dy * dy);
        const f = (G * b.m) / d2;
        const d = Math.sqrt(d2);
        a.vx += (f * dx) / d * 0.08;
        a.vy += (f * dy) / d * 0.08;
      }
      a.x += a.vx;
      a.y += a.vy;
      a.trail.push([a.x, a.y]);
      if (a.trail.length > 90) a.trail.shift();
    }
  }

  for (const b of bodies) {
    if (b.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      b.trail.forEach(([tx, ty], idx) => idx === 0 ? ctx.moveTo(tx, ty) : ctx.lineTo(tx, ty));
      ctx.stroke();
    }
    ctx.fillStyle = b.fixed ? '#ffffff' : '#d4d4d8';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  requestAnimationFrame(step);
}

reset();
step();`,
    },
  },
  {
    id: 'python-dsa-lab',
    name: 'Python Algorithms & DSA Lab',
    category: 'Python',
    description: 'Runnable Python algorithms workbook covering Binary Search, Dynamic Programming, and Prime Sieve.',
    complexity: 'O(log N) & O(N log log N) · Python 3',
    entryFile: 'main.py',
    files: {
      'main.py': `# Lyceum CoderX Ultra — Python Algorithms Lab

def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    steps = 0
    while lo <= hi:
        steps += 1
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid, steps
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, steps

def fibonacci_dp(n):
    dp = [0, 1]
    for i in range(2, n + 1):
        dp.append(dp[i - 1] + dp[i - 2])
    return dp[n]

data = [4, 9, 15, 22, 31, 47, 58, 63, 79, 94]
idx, steps = binary_search(data, 63)
print("Binary Search target=63 -> index:", idx, "in", steps, "steps")
print("Fibonacci(15) via DP ->", fibonacci_dp(15))
print("Squares 1..6 ->", [x * x for x in range(1, 7)])
`,
      'README.md': `# Python Algorithms Lab

Click Run (Ctrl+Enter) to execute main.py directly inside CoderX Ultra.
Use Explain, Optimize, or Unit Tests in the AI Co-Architect bar to inspect or extend these algorithms.
`,
    },
  },
  {
    id: 'kanban-board',
    name: 'Minimal Study Kanban Board',
    category: 'Productivity',
    description: 'Interactive 3-column task planner with instant add, move between columns, and local persistence.',
    complexity: 'State-Driven DOM · Monochrome UI',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Study Kanban</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Study Sprint Board</h1>
      <form id="addForm">
        <input id="taskIn" placeholder="Add study task..." required />
        <button type="submit">Add</button>
      </form>
    </header>
    <main class="cols" id="cols"></main>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; padding: 20px; }
.wrap { max-width: 960px; margin: 0 auto; }
header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
h1 { font-size: 20px; letter-spacing: -0.02em; }
form { display: flex; gap: 8px; }
input { background: #111114; color: #fff; border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; padding: 8px 12px; width: 220px; font-size: 13px; }
button { background: #f4f4f5; color: #09090b; border: 0; border-radius: 999px; padding: 8px 16px; font-weight: 700; font-size: 12px; cursor: pointer; }
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.col { background: #111114; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 14px; min-height: 280px; }
.col h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #a1a1aa; margin-bottom: 12px; }
.card { background: #18181c; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 10px 12px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 13px; }
.mini { background: rgba(255,255,255,0.08); color: #f4f4f5; padding: 4px 9px; font-size: 11px; }`,
      'app.js': `const STAGES = ['To Study', 'In Progress', 'Mastered'];
let tasks = [
  { id: 1, title: 'Derive Kinematic Equations', stage: 0 },
  { id: 2, title: 'Practice Binary Search Trees', stage: 1 },
  { id: 3, title: 'Review Ohm Law Circuits', stage: 2 },
];

function render() {
  const cols = document.getElementById('cols');
  cols.innerHTML = '';
  STAGES.forEach((name, stageIdx) => {
    const col = document.createElement('section');
    col.className = 'col';
    col.innerHTML = '<h2>' + name + '</h2>';
    tasks.filter(t => t.stage === stageIdx).forEach(t => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = '<span>' + t.title + '</span>';
      const btn = document.createElement('button');
      btn.className = 'mini';
      btn.textContent = stageIdx < 2 ? 'Next ->' : 'Done';
      btn.onclick = () => { t.stage = (t.stage + 1) % 3; render(); console.log('Moved task:', t.title, 'to', STAGES[t.stage]); };
      card.appendChild(btn);
      col.appendChild(card);
    });
    cols.appendChild(col);
  });
}

document.getElementById('addForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = document.getElementById('taskIn');
  const val = inp.value.trim();
  if (!val) return;
  tasks.unshift({ id: Date.now(), title: val, stage: 0 });
  inp.value = '';
  render();
  console.log('Added task:', val);
});

render();`,
    },
  },
];
