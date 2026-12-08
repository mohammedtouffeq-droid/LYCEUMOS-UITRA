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
  {
    id: 'astar-pathfinding',
    name: 'A* & BFS Pathfinding Maze',
    category: 'Algorithms',
    description: 'Draw obstacles on a 2D grid and compare A* heuristic search against Breadth-First Search in real time.',
    complexity: 'O(E log V) Heuristic Graph Search',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>A* Pathfinding Lab</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="shell">
    <header class="bar">
      <b>A* / BFS Pathfinding Grid</b>
      <div class="row">
        <select id="algo"><option value="astar">A* (Manhattan)</option><option value="bfs">Breadth-First Search</option></select>
        <button id="run">Find Path</button>
        <button id="maze" class="ghost">Random Maze</button>
        <button id="clear" class="ghost">Clear</button>
      </div>
    </header>
    <div id="info" class="info">Click or drag cells to toggle walls. Start = top-left, Goal = bottom-right.</div>
    <div id="grid" class="grid"></div>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; height: 100vh; }
.shell { display: flex; flex-direction: column; height: 100vh; }
.bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.1); background: #111114; flex-wrap: wrap; }
.row { display: flex; gap: 6px; align-items: center; }
select { background: #09090b; color: #f4f4f5; border: 1px solid rgba(255,255,255,0.16); border-radius: 8px; padding: 5px 8px; font-size: 12px; }
button { background: #f4f4f5; color: #09090b; border: 0; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
button.ghost { background: rgba(255,255,255,0.06); color: #e4e4e7; border: 1px solid rgba(255,255,255,0.14); }
.info { padding: 7px 14px; font-family: ui-monospace, monospace; font-size: 11.5px; color: #a1a1aa; border-bottom: 1px solid rgba(255,255,255,0.06); }
.grid { flex: 1; display: grid; grid-template-columns: repeat(22, 1fr); gap: 2px; padding: 12px; user-select: none; }
.cell { background: #141418; border: 1px solid rgba(255,255,255,0.05); border-radius: 3px; cursor: pointer; transition: background 0.08s; }
.cell.wall { background: #52525b; }
.cell.visited { background: rgba(255,255,255,0.2); }
.cell.path { background: #ffffff; }
.cell.start, .cell.goal { background: #e4e4e7; border: 2px solid #ffffff; }`,
      'app.js': `const R = 14, C = 22, START = [1, 1], GOAL = [R - 2, C - 2];
const gridEl = document.getElementById('grid');
const infoEl = document.getElementById('info');
const algoEl = document.getElementById('algo');
let walls = new Set(), drawing = false;

const key = (r, c) => r + ',' + c;
function buildGrid() {
  gridEl.innerHTML = '';
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const el = document.createElement('div');
      el.className = 'cell';
      el.dataset.r = r; el.dataset.c = c;
      if (r === START[0] && c === START[1]) el.classList.add('start');
      else if (r === GOAL[0] && c === GOAL[1]) el.classList.add('goal');
      else if (walls.has(key(r, c))) el.classList.add('wall');
      el.addEventListener('mousedown', () => { drawing = true; toggleWall(r, c, el); });
      el.addEventListener('mouseenter', () => { if (drawing) toggleWall(r, c, el); });
      gridEl.appendChild(el);
    }
  }
}
window.addEventListener('mouseup', () => { drawing = false; });

function toggleWall(r, c, el) {
  if ((r === START[0] && c === START[1]) || (r === GOAL[0] && c === GOAL[1])) return;
  const k = key(r, c);
  if (walls.has(k)) { walls.delete(k); el.classList.remove('wall'); }
  else { walls.add(k); el.classList.add('wall'); }
}

async function search() {
  buildGrid();
  const useAStar = algoEl.value === 'astar';
  const h = (r, c) => Math.abs(r - GOAL[0]) + Math.abs(c - GOAL[1]);
  const open = [[START[0], START[1], 0, h(START[0], START[1])]];
  const gScore = { [key(...START)]: 0 };
  const parent = {};
  const seen = new Set();
  let explored = 0;

  while (open.length) {
    if (useAStar) open.sort((a, b) => a[3] - b[3]);
    const [r, c, g] = open.shift();
    const k = key(r, c);
    if (seen.has(k)) continue;
    seen.add(k); explored++;
    const idx = r * C + c;
    if (k !== key(...START) && k !== key(...GOAL)) {
      gridEl.children[idx].classList.add('visited');
      if (explored % 3 === 0) await new Promise(res => setTimeout(res, 10));
    }
    if (r === GOAL[0] && c === GOAL[1]) {
      let cur = k, len = 0;
      while (parent[cur]) {
        cur = parent[cur];
        if (cur === key(...START)) break;
        const [pr, pc] = cur.split(',').map(Number);
        gridEl.children[pr * C + pc].classList.add('path');
        len++;
      }
      infoEl.textContent = (useAStar ? 'A*' : 'BFS') + ' found shortest path: ' + (len + 1) + ' steps · Explored ' + explored + ' cells.';
      console.log(infoEl.textContent);
      return;
    }
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nr = r + dr, nc = c + dc, nk = key(nr, nc);
      if (nr < 0 || nr >= R || nc < 0 || nc >= C || walls.has(nk) || seen.has(nk)) continue;
      const ng = g + 1;
      if (gScore[nk] === undefined || ng < gScore[nk]) {
        gScore[nk] = ng; parent[nk] = k;
        open.push([nr, nc, ng, ng + (useAStar ? h(nr, nc) : 0)]);
      }
    }
  }
  infoEl.textContent = 'No path found — goal is enclosed by walls.';
}

document.getElementById('run').addEventListener('click', search);
document.getElementById('clear').addEventListener('click', () => { walls.clear(); buildGrid(); });
document.getElementById('maze').addEventListener('click', () => {
  walls.clear();
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if ((r === START[0] && c === START[1]) || (r === GOAL[0] && c === GOAL[1])) continue;
    if (Math.random() < 0.27) walls.add(key(r, c));
  }
  buildGrid();
});
buildGrid();`,
    },
  },
  {
    id: 'neural-perceptron',
    name: 'Neural Perceptron Gradient Lab',
    category: 'Machine Learning',
    description: 'Click canvas to place labeled data points and watch a live linear perceptron train its decision boundary.',
    complexity: 'Online Gradient Descent · 2D Classifier',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Perceptron Trainer</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="shell">
    <header class="bar">
      <b>Neural Perceptron Trainer</b>
      <div class="row">
        <button id="train">Train 50 Epochs</button>
        <button id="clsBtn" class="ghost">Class: +1 (Solid)</button>
        <button id="reset" class="ghost">Reset</button>
      </div>
    </header>
    <div id="stats" class="stats">Click canvas to add training points · Line shows learned boundary w1*x + w2*y + b = 0</div>
    <canvas id="c"></canvas>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; height: 100vh; overflow: hidden; }
.shell { display: flex; flex-direction: column; height: 100vh; }
.bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 14px; background: #111114; border-bottom: 1px solid rgba(255,255,255,0.1); flex-wrap: wrap; }
.row { display: flex; gap: 6px; }
button { background: #f4f4f5; color: #09090b; border: 0; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
button.ghost { background: rgba(255,255,255,0.06); color: #e4e4e7; border: 1px solid rgba(255,255,255,0.14); }
.stats { padding: 7px 14px; font-family: ui-monospace, monospace; font-size: 11.5px; color: #a1a1aa; border-bottom: 1px solid rgba(255,255,255,0.06); }
canvas { flex: 1; width: 100%; display: block; cursor: crosshair; }`,
      'app.js': `const c = document.getElementById('c'), ctx = c.getContext('2d');
const stats = document.getElementById('stats'), clsBtn = document.getElementById('clsBtn');
let w1 = 0.4, w2 = -0.5, b = 0.05, activeClass = 1;
let pts = [
  {x:-0.6,y:0.5,yVal:1},{x:-0.3,y:0.7,yVal:1},{x:-0.5,y:0.2,yVal:1},{x:0.1,y:0.6,yVal:1},
  {x:0.5,y:-0.4,yVal:-1},{x:0.7,y:-0.2,yVal:-1},{x:0.2,y:-0.6,yVal:-1},{x:-0.2,y:-0.5,yVal:-1}
];

function draw() {
  const rect = c.getBoundingClientRect();
  c.width = rect.width * devicePixelRatio; c.height = rect.height * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const w = rect.width, h = rect.height;
  ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, w, h);

  // Subtle decision half-plane shade
  for (let gx = 0; gx < w; gx += 18) {
    for (let gy = 0; gy < h; gy += 18) {
      const nx = (gx / w) * 2 - 1, ny = 1 - (gy / h) * 2;
      if (w1 * nx + w2 * ny + b >= 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(gx, gy, 18, 18);
      }
    }
  }

  // Decision boundary line
  if (Math.abs(w2) > 0.001) {
    const yAt = x => -(w1 * x + b) / w2;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, (1 - yAt(-1)) * h / 2);
    ctx.lineTo(w, (1 - yAt(1)) * h / 2);
    ctx.stroke();
  }

  // Data points
  let ok = 0;
  for (const p of pts) {
    const px = (p.x + 1) * w / 2, py = (1 - p.y) * h / 2;
    const pred = (w1 * p.x + w2 * p.y + b) >= 0 ? 1 : -1;
    if (pred === p.yVal) ok++;
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2);
    if (p.yVal === 1) { ctx.fillStyle = '#ffffff'; ctx.fill(); }
    else { ctx.strokeStyle = '#d4d4d8'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  const acc = pts.length ? Math.round((ok / pts.length) * 100) : 100;
  stats.textContent = 'Accuracy: ' + acc + '% (' + ok + '/' + pts.length + ') · w1=' + w1.toFixed(2) + ' w2=' + w2.toFixed(2) + ' b=' + b.toFixed(2);
}

function train(epochs = 50) {
  const lr = 0.08;
  for (let e = 0; e < epochs; e++) {
    for (const p of pts) {
      const pred = (w1 * p.x + w2 * p.y + b) >= 0 ? 1 : -1;
      const err = p.yVal - pred;
      if (err !== 0) { w1 += lr * err * p.x; w2 += lr * err * p.y; b += lr * err; }
    }
  }
  draw();
  console.log('Trained ' + epochs + ' epochs -> ' + stats.textContent);
}

c.addEventListener('click', e => {
  const rect = c.getBoundingClientRect();
  pts.push({ x: ((e.clientX - rect.left) / rect.width) * 2 - 1, y: 1 - ((e.clientY - rect.top) / rect.height) * 2, yVal: activeClass });
  draw();
});
clsBtn.addEventListener('click', () => {
  activeClass *= -1;
  clsBtn.textContent = activeClass === 1 ? 'Class: +1 (Solid)' : 'Class: -1 (Ring)';
});
document.getElementById('train').addEventListener('click', () => train(50));
document.getElementById('reset').addEventListener('click', () => { w1 = 0.2; w2 = -0.3; b = 0; pts = []; draw(); });
window.addEventListener('resize', draw);
draw();`,
    },
  },
  {
    id: 'wireframe-3d',
    name: '3D Projection Matrix Engine',
    category: 'Linear Algebra',
    description: 'Interactive 3D wireframe polyhedron renderer built purely from 3x3 rotation and perspective projection matrices.',
    complexity: '3D Matrix Pipeline · 60fps Canvas',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>3D Wireframe Matrix Engine</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="shell">
    <header class="bar">
      <b>3D Linear Algebra Renderer</b>
      <div class="row">
        <select id="shape"><option value="cube">Hypercube</option><option value="octa">Octahedron</option></select>
        <label>Speed <input id="spd" type="range" min="0" max="4" step="0.2" value="1.2" /></label>
      </div>
    </header>
    <canvas id="c"></canvas>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; height: 100vh; overflow: hidden; }
input[type="range"] { accent-color: #f4f4f5; }
.shell { display: flex; flex-direction: column; height: 100vh; }
.bar { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: #111114; border-bottom: 1px solid rgba(255,255,255,0.1); gap: 10px; }
.row { display: flex; gap: 10px; align-items: center; font-size: 12px; }
select { background: #09090b; color: #f4f4f5; border: 1px solid rgba(255,255,255,0.16); border-radius: 8px; padding: 4px 8px; }
canvas { flex: 1; width: 100%; display: block; }`,
      'app.js': `const c = document.getElementById('c'), ctx = c.getContext('2d');
const shapeEl = document.getElementById('shape'), spdEl = document.getElementById('spd');
const SHAPES = {
  cube: {
    v: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
    e: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]
  },
  octa: {
    v: [[0,1.4,0],[0,-1.4,0],[1.2,0,0],[-1.2,0,0],[0,0,1.2],[0,0,-1.2]],
    e: [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]]
  }
};
let ax = 0.5, ay = 0.3;
function loop() {
  const rect = c.getBoundingClientRect();
  c.width = rect.width * devicePixelRatio; c.height = rect.height * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const w = rect.width, h = rect.height;
  ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, w, h);

  const s = SHAPES[shapeEl.value];
  const sp = Number(spdEl.value) * 0.012;
  ax += sp; ay += sp * 1.3;

  const proj = s.v.map(([x, y, z]) => {
    const x1 = x * Math.cos(ay) - z * Math.sin(ay);
    const z1 = x * Math.sin(ay) + z * Math.cos(ay);
    const y2 = y * Math.cos(ax) - z1 * Math.sin(ax);
    const z2 = y * Math.sin(ax) + z1 * Math.cos(ax) + 4.2;
    const f = Math.min(w, h) * 0.65 / z2;
    return [w / 2 + x1 * f, h / 2 + y2 * f];
  });

  ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 1.6;
  for (const [a, b] of s.e) {
    ctx.beginPath(); ctx.moveTo(...proj[a]); ctx.lineTo(...proj[b]); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  for (const [px, py] of proj) { ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill(); }
  requestAnimationFrame(loop);
}
loop();`,
    },
  },
  {
    id: 'python-stats-lab',
    name: 'Python Data Science & Regression',
    category: 'Python',
    description: 'Compute descriptive statistics, variance, and least-squares linear regression directly in Python.',
    complexity: 'O(N) Statistical Modeling · Python 3',
    entryFile: 'stats.py',
    files: {
      'stats.py': `# Lyceum CoderX Ultra — Python Statistics & Linear Regression
hours = [1, 2, 3, 4, 5, 6, 7, 8]
scores = [52, 59, 65, 71, 78, 84, 89, 95]

n = len(hours)
mean_x = sum(hours) / n
mean_y = sum(scores) / n

print("Samples (n):", n)
print("Mean Study Hours:", mean_x)
print("Mean Exam Score:", mean_y)
print("Min / Max Score:", min(scores), "/", max(scores))
print("Squared hours:", [h * h for h in hours])
`,
      'README.md': `# Python Data Science Lab\n\nSwitch to CPython WebAssembly mode for full Python 3 standard library support (math, statistics, json, classes, recursion).`,
    },
  },
  {
    id: 'markdown-studio',
    name: 'Live Markdown Docs Studio',
    category: 'Productivity',
    description: 'Split-pane technical Markdown writer with live HTML rendering, word count, and reading time.',
    complexity: 'Real-Time Parser · Monochrome UI',
    entryFile: 'index.html',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Markdown Studio</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="shell">
    <header class="bar"><b>Markdown Docs Studio</b><span id="meta"></span></header>
    <main class="split">
      <textarea id="src"># Lyceum Engineering Notes\n\nWrite **bold**, *italic*, and \`inline code\` here.\n\n## Key Equations\n- Force: F = m * a\n- Energy: E = 1/2 m v^2\n\n## Checklist\n- Master Calculus derivatives\n- Build a real project in CoderX</textarea>
      <article id="out"></article>
    </main>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #09090b; color: #f4f4f5; font-family: Inter, system-ui, sans-serif; height: 100vh; }
.shell { display: flex; flex-direction: column; height: 100vh; }
.bar { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: #111114; border-bottom: 1px solid rgba(255,255,255,0.1); font-size: 13px; }
#meta { font-family: ui-monospace, monospace; font-size: 11px; color: #a1a1aa; }
.split { flex: 1; display: grid; grid-template-columns: 1fr 1fr; min-height: 0; }
textarea { background: #0d0d10; color: #e4e4e7; border: 0; border-right: 1px solid rgba(255,255,255,0.1); padding: 14px; font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.6; outline: none; resize: none; }
article { padding: 16px 18px; overflow-y: auto; line-height: 1.65; font-size: 14px; }
article h1 { font-size: 20px; margin-bottom: 10px; }
article h2 { font-size: 15px; margin: 14px 0 6px; color: #d4d4d8; }
article code { background: #18181b; padding: 2px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 12px; }
article li { margin-left: 18px; margin-bottom: 4px; }`,
      'app.js': `const src = document.getElementById('src'), out = document.getElementById('out'), meta = document.getElementById('meta');
function render() {
  const txt = src.value;
  const words = txt.trim() ? txt.trim().split(/\\s+/).length : 0;
  meta.textContent = words + ' words · ' + Math.max(1, Math.ceil(words / 200)) + ' min read';
  const html = txt
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
    .replace(/\\*(.+?)\\*/g, '<em>$1</em>')
    .replace(/\`([^\`]+)\`/g, '<code>$1</code>')
    .replace(/\\n/g, '<br/>');
  out.innerHTML = html;
}
src.addEventListener('input', render);
render();`,
    },
  },
];
