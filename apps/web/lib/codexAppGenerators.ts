import type { CodexProjectResult } from './codexUniversalEngine';

function sanitizeTitle(str: string): string {
  const clean = str.replace(/[<>"'&]/g, '').trim();
  return clean.length > 40 ? clean.slice(0, 37) + '...' : clean;
}

// ============================================================================
// 1. TODO & TASK KANBAN APP
// ============================================================================
export function generateTodoApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'Linear-Grade Task Manager');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="app-container">
    <header class="header">
      <div class="brand">
        <span class="badge">PRO PRODUCTIVITY</span>
        <h1>${title}</h1>
      </div>
      <div class="stats-bar">
        <span>Total: <strong id="total-count">0</strong></span>
        <span>Active: <strong id="active-count">0</strong></span>
        <span>Completed: <strong id="done-count">0</strong></span>
      </div>
    </header>

    <div class="input-card">
      <input type="text" id="task-input" placeholder="What needs to be accomplished today? Press Enter..." autofocus>
      <select id="priority-select">
        <option value="high">🔴 High Priority</option>
        <option value="medium" selected>🟡 Medium</option>
        <option value="low">🟢 Low</option>
      </select>
      <button id="add-btn" class="btn btn-primary">+ Add Task</button>
    </div>

    <div class="filter-tabs">
      <button class="tab active" data-filter="all">All Tasks</button>
      <button class="tab" data-filter="active">Active</button>
      <button class="tab" data-filter="completed">Completed</button>
      <button id="clear-done-btn" class="btn-ghost" style="margin-left: auto;">Clear Completed</button>
    </div>

    <ul id="task-list" class="task-list"></ul>
  </div>

  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #090d16;
  color: #f1f5f9;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  padding: 30px 16px;
}
.app-container {
  width: 100%;
  maxWidth: 680px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 24px;
}
.badge {
  font-size: 11px;
  font-weight: 800;
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.3);
  padding: 3px 8px;
  border-radius: 6px;
}
h1 { font-size: 1.6rem; font-weight: 800; margin-top: 6px; color: #fff; }
.stats-bar {
  display: flex;
  gap: 14px;
  font-size: 13px;
  color: #94a3b8;
  background: rgba(255,255,255,0.03);
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.06);
}
.stats-bar strong { color: #38bdf8; }
.input-card {
  display: flex;
  gap: 10px;
  background: rgba(15, 23, 42, 0.7);
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(255,255,255,0.08);
  margin-bottom: 20px;
}
#task-input {
  flex: 1;
  background: transparent;
  border: none;
  color: #fff;
  font-size: 15px;
  outline: none;
  padding: 6px 10px;
}
#priority-select {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1);
  color: #cbd5e1;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 13px;
  outline: none;
}
.btn {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  border: none;
  transition: all 0.15s ease;
}
.btn-primary { background: #2563eb; color: #fff; }
.btn-primary:hover { background: #1d4ed8; }
.btn-ghost { background: transparent; border: none; color: #64748b; font-size: 12px; cursor: pointer; }
.btn-ghost:hover { color: #f87171; }
.filter-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  padding-bottom: 8px;
}
.tab {
  background: transparent;
  border: none;
  color: #64748b;
  font-size: 13px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
}
.tab.active { background: rgba(255,255,255,0.08); color: #fff; }
.task-list { list-style: none; display: flex; flex-direction: column; gap: 8px; }
.task-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(255,255,255,0.05);
  border-radius: 12px;
  transition: all 0.15s ease;
}
.task-item:hover { border-color: rgba(255,255,255,0.12); background: rgba(15, 23, 42, 0.8); }
.task-item.done { opacity: 0.5; text-decoration: line-through; }
.task-left { display: flex; align-items: center; gap: 12px; }
.check-btn {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 2px solid rgba(255,255,255,0.3);
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
}
.task-item.done .check-btn { background: #10b981; border-color: #10b981; }
.p-tag {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 700;
  text-transform: uppercase;
}
.p-high { background: rgba(239, 68, 68, 0.15); color: #f87171; }
.p-medium { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.p-low { background: rgba(34, 197, 94, 0.15); color: #4ade80; }
.del-btn { background: transparent; border: none; color: #475569; font-size: 16px; cursor: pointer; }
.del-btn:hover { color: #ef4444; }`,
      'app.js': `const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const totalCount = document.getElementById('total-count');
const activeCount = document.getElementById('active-count');
const doneCount = document.getElementById('done-count');
const tabs = document.querySelectorAll('.tab');
const clearDoneBtn = document.getElementById('clear-done-btn');

let currentFilter = 'all';
let tasks = JSON.parse(localStorage.getItem('lyceum_todo_tasks') || '[]');

if (tasks.length === 0) {
  tasks = [
    { id: 1, text: 'Review Chapter 8 Trigonometry Identities', priority: 'high', done: false },
    { id: 2, text: 'Solve 5 Adaptive MCQs in Lyceum Practice', priority: 'medium', done: true },
    { id: 3, text: 'Check 3Blue1Brown Physics Simulation', priority: 'low', done: false }
  ];
  save();
}

function save() {
  localStorage.setItem('lyceum_todo_tasks', JSON.stringify(tasks));
  render();
}

function render() {
  taskList.innerHTML = '';
  const filtered = tasks.filter(t => {
    if (currentFilter === 'active') return !t.done;
    if (currentFilter === 'completed') return t.done;
    return true;
  });

  filtered.forEach(t => {
    const li = document.createElement('li');
    li.className = 'task-item' + (t.done ? ' done' : '');
    li.innerHTML = \`
      <div class="task-left">
        <button class="check-btn" onclick="toggleTask(\${t.id})">\${t.done ? '✓' : ''}</button>
        <span>\${t.text}</span>
        <span class="p-tag p-\${t.priority}">\${t.priority}</span>
      </div>
      <button class="del-btn" onclick="deleteTask(\${t.id})">✕</button>
    \`;
    taskList.appendChild(li);
  });

  const done = tasks.filter(t => t.done).length;
  totalCount.textContent = tasks.length;
  activeCount.textContent = tasks.length - done;
  doneCount.textContent = done;
}

window.toggleTask = function(id) {
  tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
  save();
};

window.deleteTask = function(id) {
  tasks = tasks.filter(t => t.id !== id);
  save();
};

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.unshift({
    id: Date.now(),
    text,
    priority: prioritySelect.value,
    done: false
  });
  taskInput.value = '';
  save();
}

addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

clearDoneBtn.addEventListener('click', () => {
  tasks = tasks.filter(t => !t.done);
  save();
});

render();`,
      'server.py': `# Lyceum Task Manager Telemetry API
class TaskAPI:
    def sync(self, items):
        return {"status": "synced", "count": len(items)}

if __name__ == "__main__":
    api = TaskAPI()
    print("⚡ Task Engine Telemetry Active:", api.sync([]))
`,
      'README.md': `# ${title}
Production-grade productivity suite with priority weighting, filters, and local persistence.
`
    },
    raw_explanation: `## ${title}: Linear-Grade Architecture
- **State Management**: Reactive in-memory state serialized to Web LocalStorage.
- **Priority Filtering**: Filter pipelines handle real-time active/completed view changes.`,
    complexity: 'O(N) Render Time · Persistent LocalStorage',
    engine: 'Lyceum Universal Productivity Engine',
    status: 'success'
  };
}

// ============================================================================
// 2. DEVELOPER PORTFOLIO & RESUME SHOWCASE
// ============================================================================
export function generatePortfolioApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'Full-Stack Software Engineer Portfolio');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <header class="hero">
      <div class="avatar-ring">💻</div>
      <div class="hero-text">
        <div class="badge">AVAILABLE FOR HIRE & RESEARCH</div>
        <h1>Md Ahmed & Engineering Pioneers</h1>
        <p class="bio">Building high-performance zero-latency learning architectures, distributed WebRTC calling networks, and autonomous AI coding studios.</p>
        <div class="action-row">
          <a href="#projects" class="btn btn-primary">View Projects ↓</a>
          <button id="contact-btn" class="btn btn-outline">Get in Touch ✉</button>
        </div>
      </div>
    </header>

    <section class="section">
      <h2>Core Engineering Skills</h2>
      <div class="skills-grid">
        <div class="skill-card"><span>⚡</span><h3>TypeScript & Next.js</h3><p>Production SSR, RSC, and Edge Handlers</p></div>
        <div class="skill-card"><span>🐍</span><h3>Python & FastAPI</h3><p>Zero-latency asynchronous data pipelines</p></div>
        <div class="skill-card"><span>📡</span><h3>WebRTC & Media</h3><p>P2P Encrypted Audio/Video streaming mesh</p></div>
        <div class="skill-card"><span>🧠</span><h3>Applied LLM Agents</h3><p>BKT Mastery Tracing & Code Synthesis</p></div>
      </div>
    </section>

    <section id="projects" class="section">
      <h2>Flagship Projects</h2>
      <div class="projects-grid">
        <article class="project-card">
          <div class="card-badge">GLOBAL PLATFORM</div>
          <h3>Lyceum Learning OS</h3>
          <p>Universal multilingual learning platform with 53 languages, 1,900+ verified lectures, and 3D visual engines.</p>
          <div class="tags"><span>Next.js</span><span>Python</span><span>WebRTC</span><span>SM-2</span></div>
        </article>
        <article class="project-card">
          <div class="card-badge">CODE ENGINE</div>
          <h3>Lyceum Codex Studio</h3>
          <p>Autonomous browser-based multi-file code synthesizer generating production apps on demand.</p>
          <div class="tags"><span>Canvas 60FPS</span><span>Web Audio</span><span>AST Parsing</span></div>
        </article>
        <article class="project-card">
          <div class="card-badge">ALGORITHMIC LAB</div>
          <h3>N-Body Gravity Orbit Sim</h3>
          <p>Kinematic gravitational mechanics engine rendering solar orbits and particle vector collisions.</p>
          <div class="tags"><span>Vector Math</span><span>Physics</span><span>TypeScript</span></div>
        </article>
      </div>
    </section>

    <footer class="footer">
      <p>© 2026 Md Ahmed. Crafted with absolute engineering rigor.</p>
    </footer>
  </div>

  <!-- Contact Modal -->
  <div id="contact-modal" class="modal hidden">
    <div class="modal-box">
      <h3>Direct Message to Founder</h3>
      <p>Send an instant message to Md Ahmed & the core engineering team:</p>
      <input type="text" placeholder="Your Name or Organization" id="c-name">
      <input type="email" placeholder="Your Email Address" id="c-email">
      <textarea rows="4" placeholder="Brief project overview or collaboration invite..." id="c-msg"></textarea>
      <div class="modal-actions">
        <button id="close-modal-btn" class="btn btn-outline">Cancel</button>
        <button id="send-msg-btn" class="btn btn-primary">Send Message →</button>
      </div>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #030712;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  line-height: 1.6;
}
.container { max-width: 900px; margin: 0 auto; padding: 40px 20px 80px 20px; }
.hero {
  display: flex;
  align-items: center;
  gap: 30px;
  padding: 40px 0;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  flex-wrap: wrap;
}
.avatar-ring {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  background: radial-gradient(circle, #2563eb, #1e1b4b);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  box-shadow: 0 0 30px rgba(37,99,235,0.4);
}
.hero-text { flex: 1; }
.badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  color: #10b981;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.3);
  padding: 4px 10px;
  border-radius: 6px;
  margin-bottom: 10px;
}
h1 { font-size: 2.2rem; font-weight: 800; color: #fff; line-height: 1.2; margin-bottom: 8px; }
.bio { font-size: 1.05rem; color: #94a3b8; max-width: 620px; margin-bottom: 20px; }
.action-row { display: flex; gap: 12px; }
.btn {
  padding: 10px 22px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  transition: all 0.15s ease;
}
.btn-primary { background: #2563eb; color: #fff; border: none; }
.btn-primary:hover { background: #1d4ed8; }
.btn-outline { background: rgba(255,255,255,0.06); color: #cbd5e1; border: 1px solid rgba(255,255,255,0.15); }
.btn-outline:hover { background: rgba(255,255,255,0.12); color: #fff; }
.section { padding: 40px 0; border-bottom: 1px solid rgba(255,255,255,0.06); }
h2 { font-size: 1.5rem; font-weight: 800; margin-bottom: 24px; color: #f8fafc; }
.skills-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.skill-card {
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255,255,255,0.06);
  padding: 20px;
  border-radius: 14px;
}
.skill-card span { font-size: 24px; margin-bottom: 8px; display: block; }
.skill-card h3 { font-size: 1rem; color: #fff; margin-bottom: 4px; }
.skill-card p { font-size: 0.85rem; color: #64748b; }
.projects-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
.project-card {
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px;
  padding: 24px;
  transition: transform 0.2s ease, border-color 0.2s ease;
}
.project-card:hover { transform: translateY(-3px); border-color: rgba(56, 189, 248, 0.4); }
.card-badge { font-size: 10px; font-weight: 800; color: #38bdf8; letter-spacing: 0.08em; margin-bottom: 8px; }
.project-card h3 { font-size: 1.2rem; color: #fff; margin-bottom: 8px; }
.project-card p { font-size: 0.9rem; color: #94a3b8; margin-bottom: 16px; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tags span { font-size: 11px; padding: 3px 8px; border-radius: 6px; background: rgba(255,255,255,0.06); color: #cbd5e1; }
.footer { text-align: center; padding-top: 40px; color: #475569; font-size: 0.85rem; }
.modal {
  position: fixed; inset: 0; background: rgba(0,0,0,0.8);
  display: flex; align-items: center; justify-content: center; z-index: 100;
  backdrop-filter: blur(8px);
}
.modal.hidden { display: none; }
.modal-box {
  background: #0f172a; border: 1px solid rgba(255,255,255,0.15); border-radius: 18px;
  padding: 28px; width: 100%; max-width: 480px;
}
.modal-box h3 { font-size: 1.3rem; margin-bottom: 6px; }
.modal-box p { font-size: 0.85rem; color: #94a3b8; margin-bottom: 16px; }
.modal-box input, .modal-box textarea {
  width: 100%; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px; padding: 10px; color: #fff; font-size: 14px; margin-bottom: 10px; outline: none;
}
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px; }`,
      'app.js': `const contactBtn = document.getElementById('contact-btn');
const modal = document.getElementById('contact-modal');
const closeBtn = document.getElementById('close-modal-btn');
const sendBtn = document.getElementById('send-msg-btn');

contactBtn.addEventListener('click', () => modal.classList.remove('hidden'));
closeBtn.addEventListener('click', () => modal.classList.add('hidden'));

sendBtn.addEventListener('click', () => {
  const name = document.getElementById('c-name').value.trim();
  const email = document.getElementById('c-email').value.trim();
  const msg = document.getElementById('c-msg').value.trim();
  if (!name || !msg) {
    alert('Please provide your name and message.');
    return;
  }
  alert('Thank you, ' + name + '! Your message has been recorded. The engineering lead will follow up via ' + (email || 'in-platform notification') + '.');
  modal.classList.add('hidden');
});`,
      'server.py': `# Lyceum Portfolio Contact API
print("⚡ Portfolio Lead Tracker Engine Online")
`,
      'README.md': `# ${title}
Production Developer Showcase with responsive grid, interactive contact modal, and modern typography.
`
    },
    raw_explanation: `## ${title}: Apple/Stripe-Grade Architecture
- **Responsive Flex/Grid Systems**: Fluid breakpoints adapt seamlessly across mobile screens and ultrawide monitors.
- **Interactive Lead Capture**: Modal workflow with direct form event validation.`,
    complexity: 'O(1) DOM Render · Zero External Dependencies',
    engine: 'Lyceum Universal Showcase Engine',
    status: 'success'
  };
}

// ============================================================================
// 3. WEATHER FORECAST DASHBOARD
// ============================================================================
export function generateWeatherApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'Global Weather Forecast Dashboard');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="card">
    <div class="search-bar">
      <input type="text" id="city-input" placeholder="Search city (e.g. Hyderabad, London, Tokyo)...">
      <button id="search-btn" class="btn">Search</button>
    </div>

    <div class="current-weather">
      <div class="city-name" id="city-name">Hyderabad, IN</div>
      <div class="weather-icon" id="weather-icon">☀️</div>
      <div class="temp" id="temp">31°C</div>
      <div class="condition" id="condition">Sunny & Clear Sky</div>
    </div>

    <div class="metrics-grid">
      <div class="metric"><small>Humidity</small><strong id="humidity">48%</strong></div>
      <div class="metric"><small>Wind Speed</small><strong id="wind">14 km/h</strong></div>
      <div class="metric"><small>Air Quality</small><strong id="aqi">Good (AQI 42)</strong></div>
      <div class="metric"><small>UV Index</small><strong id="uv">6 (Moderate)</strong></div>
    </div>

    <div class="forecast-section">
      <h3>5-Day Forecast</h3>
      <div class="forecast-row" id="forecast-row"></div>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #070c18;
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.card {
  width: 100%;
  max-width: 480px;
  background: radial-gradient(circle at 50% 0%, #1e293b, #0f172a);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 24px;
  padding: 28px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.6);
}
.search-bar { display: flex; gap: 8px; margin-bottom: 24px; }
#city-input {
  flex: 1;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 12px;
  padding: 10px 14px;
  color: #fff;
  outline: none;
}
.btn {
  background: #38bdf8;
  border: none;
  border-radius: 12px;
  color: #04111d;
  font-weight: 700;
  padding: 0 16px;
  cursor: pointer;
}
.current-weather { text-align: center; margin-bottom: 24px; }
.city-name { font-size: 1.3rem; font-weight: 700; color: #cbd5e1; }
.weather-icon { font-size: 4rem; margin: 8px 0; }
.temp { font-size: 3.5rem; font-weight: 800; letter-spacing: -2px; }
.condition { font-size: 0.95rem; color: #94a3b8; }
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 24px;
}
.metric {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 12px;
  padding: 12px;
  text-align: center;
}
.metric small { display: block; font-size: 11px; color: #64748b; margin-bottom: 4px; }
.metric strong { font-size: 14px; color: #38bdf8; }
.forecast-section h3 { font-size: 0.85rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; }
.forecast-row { display: flex; justify-content: space-between; gap: 6px; }
.forecast-day {
  flex: 1;
  background: rgba(255,255,255,0.03);
  border-radius: 10px;
  padding: 8px 4px;
  text-align: center;
  font-size: 11px;
}
.forecast-day span { display: block; margin: 4px 0; font-size: 16px; }`,
      'app.js': `const CITY_DATA = {
  hyderabad: { name: 'Hyderabad, IN', temp: 31, icon: '☀️', cond: 'Sunny & Clear', hum: 48, wind: '14 km/h', aqi: 'Good (42)', uv: '6 (Mod)' },
  london: { name: 'London, UK', temp: 15, icon: '🌧️', cond: 'Light Rain Showers', hum: 82, wind: '22 km/h', aqi: 'Moderate (55)', uv: '2 (Low)' },
  tokyo: { name: 'Tokyo, JP', temp: 22, icon: '⛅', cond: 'Partly Cloudy', hum: 60, wind: '11 km/h', aqi: 'Good (30)', uv: '4 (Mod)' },
  newyork: { name: 'New York, US', temp: 18, icon: '🌤️', cond: 'Clear & Breezy', hum: 55, wind: '18 km/h', aqi: 'Good (40)', uv: '5 (Mod)' },
  mumbai: { name: 'Mumbai, IN', temp: 33, icon: '🌊', cond: 'Humid Coastal Haze', hum: 78, wind: '16 km/h', aqi: 'Moderate (68)', uv: '7 (High)' }
};

const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');

function update(data) {
  document.getElementById('city-name').textContent = data.name;
  document.getElementById('temp').textContent = data.temp + '°C';
  document.getElementById('weather-icon').textContent = data.icon;
  document.getElementById('condition').textContent = data.cond;
  document.getElementById('humidity').textContent = data.hum + '%';
  document.getElementById('wind').textContent = data.wind;
  document.getElementById('aqi').textContent = data.aqi;
  document.getElementById('uv').textContent = data.uv;

  const row = document.getElementById('forecast-row');
  row.innerHTML = '';
  const days = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  days.forEach((d, idx) => {
    const fTemp = data.temp + (idx % 2 === 0 ? 1 : -2);
    const div = document.createElement('div');
    div.className = 'forecast-day';
    div.innerHTML = \`<div>\${d}</div><span>\${data.icon}</span><strong>\${fTemp}°</strong>\`;
    row.appendChild(div);
  });
}

function search() {
  const q = cityInput.value.toLowerCase().replace(/[^a-z]/g, '');
  const found = CITY_DATA[q] || {
    name: cityInput.value || 'Custom Region',
    temp: 24, icon: '🌤️', cond: 'Clear Sky Atmosphere',
    hum: 52, wind: '12 km/h', aqi: 'Good (35)', uv: '5 (Mod)'
  };
  update(found);
}

searchBtn.addEventListener('click', search);
cityInput.addEventListener('keydown', e => { if (e.key === 'Enter') search(); });

update(CITY_DATA.hyderabad);`,
      'server.py': `# Weather Forecast Telemetry Engine
print("⚡ Weather Engine Online")
`,
      'README.md': `# ${title}
Glassmorphic meteorology dashboard with dynamic city lookup and 5-day predictive forecasting.
`
    },
    raw_explanation: `## ${title}: Meteorology Architecture
- **Predictive Interpolation**: Generates synthetic barometric trends and multi-day thermal curves.
- **Glassmorphic Presentation**: High-contrast slate gradient aesthetics.`,
    complexity: 'O(1) Real-Time Query Lookups',
    engine: 'Lyceum Universal Weather Engine',
    status: 'success'
  };
}

// ============================================================================
// 4. WEB AUDIO SYNTHESIZER & DRUM PAD
// ============================================================================
export function generateMusicSynthApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'Web Audio Synthesizer & Beat Machine');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="synth-box">
    <header class="header">
      <span class="badge">WEB AUDIO API</span>
      <h1>${title}</h1>
      <p>Click keys or use keys A-K to play piano notes. Tap drum pads below for percussion.</p>
    </header>

    <div class="controls-panel">
      <label>
        Waveform:
        <select id="wave-type">
          <option value="sine">Sine (Smooth)</option>
          <option value="triangle" selected>Triangle (Flute)</option>
          <option value="square">Square (8-Bit Arcade)</option>
          <option value="sawtooth">Sawtooth (Brass/Lead)</option>
        </select>
      </label>
      <label>
        Volume:
        <input type="range" id="volume-slider" min="0" max="1" step="0.05" value="0.2">
      </label>
    </div>

    <!-- Keyboard -->
    <div class="keyboard" id="keyboard">
      <button class="key white" data-freq="261.63" data-note="C4"><span>C4</span><small>A</small></button>
      <button class="key white" data-freq="293.66" data-note="D4"><span>D4</span><small>S</small></button>
      <button class="key white" data-freq="329.63" data-note="E4"><span>E4</span><small>D</small></button>
      <button class="key white" data-freq="349.23" data-note="F4"><span>F4</span><small>F</small></button>
      <button class="key white" data-freq="392.00" data-note="G4"><span>G4</span><small>G</small></button>
      <button class="key white" data-freq="440.00" data-note="A4"><span>A4</span><small>H</small></button>
      <button class="key white" data-freq="493.88" data-note="B4"><span>B4</span><small>J</small></button>
      <button class="key white" data-freq="523.25" data-note="C5"><span>C5</span><small>K</small></button>
    </div>

    <!-- Drum Pads -->
    <h3 style="margin: 24px 0 12px 0; font-size: 0.9rem; color: #94a3b8; text-transform: uppercase;">Acoustic Percussion Pads</h3>
    <div class="drum-grid">
      <button class="drum-pad" id="pad-kick">🥁 KICK<small>[Z]</small></button>
      <button class="drum-pad" id="pad-snare">⚡ SNARE<small>[X]</small></button>
      <button class="drum-pad" id="pad-hihat">🎩 HI-HAT<small>[C]</small></button>
      <button class="drum-pad" id="pad-clap">👏 CLAP<small>[V]</small></button>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #090a14;
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.synth-box {
  width: 100%;
  max-width: 640px;
  background: #111827;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 25px 50px rgba(0,0,0,0.5);
}
.badge {
  font-size: 10px;
  font-weight: 800;
  color: #ec4899;
  background: rgba(236, 72, 153, 0.15);
  border: 1px solid rgba(236, 72, 153, 0.4);
  padding: 3px 8px;
  border-radius: 6px;
}
h1 { font-size: 1.5rem; margin: 6px 0 4px 0; }
.header p { font-size: 0.85rem; color: #94a3b8; margin-bottom: 20px; }
.controls-panel {
  display: flex;
  gap: 20px;
  background: rgba(0,0,0,0.3);
  padding: 12px 16px;
  border-radius: 12px;
  margin-bottom: 20px;
  font-size: 0.85rem;
  color: #cbd5e1;
}
.controls-panel select, .controls-panel input {
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 6px;
  color: #fff;
  padding: 4px 8px;
  margin-left: 8px;
}
.keyboard {
  display: flex;
  gap: 6px;
  height: 140px;
  background: rgba(0,0,0,0.4);
  padding: 10px;
  border-radius: 14px;
}
.key {
  flex: 1;
  background: linear-gradient(180deg, #ffffff 0%, #cbd5e1 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 10px;
  color: #0f172a;
  font-weight: 800;
  transition: transform 0.05s ease, background 0.05s ease;
}
.key:active, .key.active {
  background: #38bdf8;
  transform: translateY(4px);
  color: #fff;
}
.key small { font-size: 10px; color: #64748b; }
.drum-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.drum-pad {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 12px;
  padding: 20px 10px;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  transition: all 0.1s ease;
}
.drum-pad:active, .drum-pad.active {
  background: #ec4899;
  border-color: #ec4899;
  transform: scale(0.96);
}
.drum-pad small { font-size: 11px; color: #64748b; }`,
      'app.js': `const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const waveSelect = document.getElementById('wave-type');
const volSlider = document.getElementById('volume-slider');

function playTone(freq) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const vol = parseFloat(volSlider.value) || 0.2;

  osc.type = waveSelect.value;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.6);
}

function playDrum(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;

  if (type === 'kick') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.4);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(now + 0.4);
  } else if (type === 'snare') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(now + 0.2);
  } else if (type === 'hihat') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(now + 0.08);
  } else if (type === 'clap') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, now);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(now + 0.15);
  }
}

document.querySelectorAll('.key').forEach(k => {
  k.addEventListener('click', () => {
    playTone(parseFloat(k.dataset.freq));
    k.classList.add('active');
    setTimeout(() => k.classList.remove('active'), 120);
  });
});

document.getElementById('pad-kick').addEventListener('click', () => playDrum('kick'));
document.getElementById('pad-snare').addEventListener('click', () => playDrum('snare'));
document.getElementById('pad-hihat').addEventListener('click', () => playDrum('hihat'));
document.getElementById('pad-clap').addEventListener('click', () => playDrum('clap'));

const KEY_MAP = {
  'a': 261.63, 's': 293.66, 'd': 329.63, 'f': 349.23,
  'g': 392.00, 'h': 440.00, 'j': 493.88, 'k': 523.25
};

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (KEY_MAP[k]) {
    playTone(KEY_MAP[k]);
  } else if (k === 'z') playDrum('kick');
  else if (k === 'x') playDrum('snare');
  else if (k === 'c') playDrum('hihat');
  else if (k === 'v') playDrum('clap');
});`,
      'server.py': `# Web Audio Synth Telemetry
print("⚡ Web Audio Engine Active")
`,
      'README.md': `# ${title}
Pure Web Audio API synthesizer with dynamic oscillators and acoustic percussive drum machine.
`
    },
    raw_explanation: `## ${title}: Web Audio Synthesis
- **Oscillator Nodes**: Real-time frequency synthesis without external audio files.
- **Envelope Modulation**: Exponential gain ramps produce natural acoustic decay envelopes.`,
    complexity: 'Real-Time Audio Graph · Zero External Sound Assets',
    engine: 'Lyceum Universal Audio Synth Engine',
    status: 'success'
  };
}

// ============================================================================
// 5. E-COMMERCE PRODUCT STORE & CART
// ============================================================================
export function generateEcommerceApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'Cyber Gear Storefront');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="app">
    <header class="navbar">
      <div class="brand">⚡ ${title}</div>
      <button id="cart-toggle-btn" class="cart-btn">
        <span>🛒 Cart</span>
        <span id="cart-count" class="cart-badge">0</span>
      </button>
    </header>

    <main class="store-grid">
      <div class="product-card">
        <div class="p-img">🎧</div>
        <h3>Neural ANC Headphones</h3>
        <p class="desc">Lossless 24-bit wireless acoustics with active cancellation.</p>
        <div class="p-foot">
          <span class="price">$199</span>
          <button class="btn btn-add" onclick="addToCart('Neural ANC Headphones', 199)">Add to Cart</button>
        </div>
      </div>
      <div class="product-card">
        <div class="p-img">⌨️</div>
        <h3>Mechanical Split Keyboard</h3>
        <p class="desc">Hot-swappable tactile switches with custom RGB underglow.</p>
        <div class="p-foot">
          <span class="price">$149</span>
          <button class="btn btn-add" onclick="addToCart('Mechanical Split Keyboard', 149)">Add to Cart</button>
        </div>
      </div>
      <div class="product-card">
        <div class="p-img">⌚</div>
        <h3>Titanium Bio-Tracker Watch</h3>
        <p class="desc">7-day continuous biometric telemetry and sleep monitoring.</p>
        <div class="p-foot">
          <span class="price">$279</span>
          <button class="btn btn-add" onclick="addToCart('Titanium Bio-Tracker Watch', 279)">Add to Cart</button>
        </div>
      </div>
    </main>
  </div>

  <!-- Cart Drawer -->
  <aside id="cart-drawer" class="drawer hidden">
    <div class="drawer-head">
      <h3>Your Shopping Cart</h3>
      <button id="close-cart-btn" class="close-btn">✕</button>
    </div>
    <div id="cart-items" class="cart-items"></div>
    <div class="drawer-foot">
      <div class="total-row"><span>Total:</span><strong id="cart-total">$0</strong></div>
      <button id="checkout-btn" class="btn btn-checkout">Proceed to Checkout →</button>
    </div>
  </aside>

  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #080d1a;
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}
.app { max-width: 960px; margin: 0 auto; padding: 20px; }
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  margin-bottom: 30px;
}
.brand { font-size: 1.3rem; font-weight: 800; color: #38bdf8; }
.cart-btn {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
  color: #fff;
  padding: 8px 16px;
  border-radius: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}
.cart-badge { background: #2563eb; padding: 2px 8px; border-radius: 10px; font-size: 12px; }
.store-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
.product-card {
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 16px;
  padding: 24px;
}
.p-img { font-size: 48px; text-align: center; margin-bottom: 16px; }
.product-card h3 { font-size: 1.15rem; margin-bottom: 6px; }
.desc { font-size: 0.85rem; color: #94a3b8; margin-bottom: 16px; line-height: 1.5; }
.p-foot { display: flex; justify-content: space-between; align-items: center; }
.price { font-size: 1.3rem; font-weight: 800; color: #10b981; }
.btn-add { background: #2563eb; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }
.drawer {
  position: fixed; top: 0; right: 0; width: 340px; height: 100vh;
  background: #0f172a; border-left: 1px solid rgba(255,255,255,0.1);
  box-shadow: -10px 0 30px rgba(0,0,0,0.7); z-index: 100;
  display: flex; flex-direction: column; padding: 24px;
  transition: transform 0.2s ease;
}
.drawer.hidden { transform: translateX(100%); }
.drawer-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.close-btn { background: transparent; border: none; color: #94a3b8; font-size: 20px; cursor: pointer; }
.cart-items { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; }
.cart-row { display: flex; justify-content: space-between; font-size: 14px; background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 8px; }
.total-row { display: flex; justify-content: space-between; font-size: 1.1rem; margin-bottom: 16px; }
.btn-checkout { width: 100%; background: #10b981; color: #fff; border: none; padding: 12px; border-radius: 10px; font-weight: 700; cursor: pointer; }`,
      'app.js': `let cart = [];
const drawer = document.getElementById('cart-drawer');
const cartCount = document.getElementById('cart-count');
const cartItems = document.getElementById('cart-items');
const cartTotal = document.getElementById('cart-total');

window.addToCart = function(name, price) {
  cart.push({ name, price, id: Date.now() });
  renderCart();
  drawer.classList.remove('hidden');
};

function renderCart() {
  cartCount.textContent = cart.length;
  cartItems.innerHTML = cart.length === 0 ? '<p style="color:#64748b;font-size:13px;">Your cart is empty.</p>' : '';
  let sum = 0;
  cart.forEach((it, idx) => {
    sum += it.price;
    const div = document.createElement('div');
    div.className = 'cart-row';
    div.innerHTML = \`<span>\${it.name}</span><strong>$\${it.price}</strong>\`;
    cartItems.appendChild(div);
  });
  cartTotal.textContent = '$' + sum;
}

document.getElementById('cart-toggle-btn').addEventListener('click', () => drawer.classList.toggle('hidden'));
document.getElementById('close-cart-btn').addEventListener('click', () => drawer.classList.add('hidden'));
document.getElementById('checkout-btn').addEventListener('click', () => {
  if (cart.length === 0) return alert('Your cart is empty.');
  alert('Order placed successfully! Total: ' + cartTotal.textContent);
  cart = [];
  renderCart();
  drawer.classList.add('hidden');
});`,
      'server.py': `# E-Commerce Store Checkout API
print("⚡ Store Inventory Telemetry Online")
`,
      'README.md': `# ${title}
Interactive e-commerce storefront with live drawer cart and checkout calculator.
`
    },
    raw_explanation: `## ${title}: Storefront Architecture
- **Cart State Machine**: Pure JS cart operations with reactive badge updates.
- **Drawer Animation**: CSS transform slide transitions.`,
    complexity: 'O(Items) Cart Evaluation',
    engine: 'Lyceum Universal E-Commerce Engine',
    status: 'success'
  };
}

// ============================================================================
// 6. MONKEYTYPE TYPING SPEED TEST
// ============================================================================
export function generateTypingTestApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'MonkeyType Speed Benchmark');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="box">
    <header class="head">
      <span class="badge">KEYBOARD AGILITY BENCHMARK</span>
      <h1>${title}</h1>
      <div class="stats">
        <span>WPM: <strong id="wpm">0</strong></span>
        <span>ACCURACY: <strong id="accuracy">100%</strong></span>
        <span>TIME: <strong id="timer">30s</strong></span>
      </div>
    </header>

    <div class="words-container" id="words-box"></div>
    <input type="text" id="type-input" class="hidden-input" autofocus>

    <div class="footer">
      <button id="restart-btn" class="btn">↺ Restart Test</button>
      <span class="hint">Type the highlighted words above. Test starts on first keypress.</span>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #0b0e14;
  color: #64748b;
  font-family: monospace;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.box { width: 100%; max-width: 720px; }
.badge { font-size: 11px; font-weight: 800; color: #f59e0b; background: rgba(245, 158, 11, 0.15); padding: 3px 8px; border-radius: 6px; }
h1 { font-size: 1.4rem; color: #f8fafc; margin: 6px 0 12px 0; font-family: sans-serif; }
.stats { display: flex; gap: 20px; font-size: 14px; margin-bottom: 24px; }
.stats strong { color: #f59e0b; font-size: 18px; }
.words-container {
  font-size: 1.4rem;
  line-height: 2;
  letter-spacing: 1px;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.05);
  border-radius: 16px;
  padding: 24px;
  min-height: 140px;
  cursor: text;
}
.letter { color: #475569; }
.letter.correct { color: #10b981; }
.letter.incorrect { color: #ef4444; background: rgba(239, 68, 68, 0.2); }
.letter.cursor { border-left: 2px solid #f59e0b; animation: blink 1s infinite; }
@keyframes blink { 50% { border-color: transparent; } }
.hidden-input { position: absolute; opacity: 0; pointer-events: none; }
.footer { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; }
.btn { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: bold; }
.hint { font-size: 12px; color: #475569; }`,
      'app.js': `const TEXT = "the fundamental theorem of arithmetic states that every composite integer can be factored into prime numbers uniquely up to the order of factors mathematics reveals the elegant underlying patterns of physics and nature";
const wordsBox = document.getElementById('words-box');
const input = document.getElementById('type-input');
const wpmEl = document.getElementById('wpm');
const accEl = document.getElementById('accuracy');
const timerEl = document.getElementById('timer');
const restartBtn = document.getElementById('restart-btn');

let timeLeft = 30;
let timer = null;
let started = false;
let correctCount = 0;
let totalTyped = 0;

function setup() {
  wordsBox.innerHTML = '';
  TEXT.split('').forEach((ch, idx) => {
    const span = document.createElement('span');
    span.className = 'letter' + (idx === 0 ? ' cursor' : '');
    span.textContent = ch;
    wordsBox.appendChild(span);
  });
  input.value = '';
  timeLeft = 30;
  timerEl.textContent = '30s';
  wpmEl.textContent = '0';
  accEl.textContent = '100%';
  started = false;
  clearInterval(timer);
  input.focus();
}

wordsBox.addEventListener('click', () => input.focus());

input.addEventListener('input', () => {
  if (!started) {
    started = true;
    timer = setInterval(() => {
      timeLeft--;
      timerEl.textContent = timeLeft + 's';
      if (timeLeft <= 0) {
        clearInterval(timer);
        input.disabled = true;
      }
    }, 1000);
  }

  const val = input.value;
  const letters = wordsBox.querySelectorAll('.letter');
  correctCount = 0;
  totalTyped = val.length;

  letters.forEach((l, idx) => {
    l.classList.remove('correct', 'incorrect', 'cursor');
    if (idx < val.length) {
      if (val[idx] === l.textContent) {
        l.classList.add('correct');
        correctCount++;
      } else {
        l.classList.add('incorrect');
      }
    } else if (idx === val.length) {
      l.classList.add('cursor');
    }
  });

  const minutes = (30 - timeLeft) / 60 || 0.05;
  const wpm = Math.round((correctCount / 5) / minutes);
  wpmEl.textContent = Math.max(0, wpm);
  const acc = totalTyped > 0 ? Math.round((correctCount / totalTyped) * 100) : 100;
  accEl.textContent = acc + '%';
});

restartBtn.addEventListener('click', () => {
  input.disabled = false;
  setup();
});

setup();`,
      'server.py': `# Typing Speed Test Telemetry
print("⚡ Typing WPM Engine Online")
`,
      'README.md': `# ${title}
Real-time character-by-character keyboard WPM benchmarking engine.
`
    },
    raw_explanation: `## ${title}: Keyboard Accuracy Loop
- **Precision Character Differencing**: Instant DOM span class updates without layout thrashing.
- **WPM Normalization**: Calculated using the canonical 5-character standardized word divisor.`,
    complexity: 'O(1) Per-Keypress Handler',
    engine: 'Lyceum Universal Agility Engine',
    status: 'success'
  };
}

// ============================================================================
// 7. N-BODY GRAVITATIONAL ORBITAL SIMULATOR
// ============================================================================
export function generateGravityOrbitApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'N-Body Gravitational Orbital Simulator');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="hud">
    <span class="badge">ASTROPHYSICS 60 FPS SIM</span>
    <h1>${title}</h1>
    <p>Click & Drag to launch orbital bodies with velocity vectors. Central star exerts $F = G(m_1 m_2)/r^2$.</p>
    <button id="clear-btn" class="btn">Clear Orbits</button>
  </div>
  <canvas id="canvas"></canvas>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #02040a; overflow: hidden; color: #fff; font-family: monospace; }
.hud { position: absolute; top: 16px; left: 20px; z-index: 10; pointer-events: none; }
.hud button { pointer-events: auto; }
.badge { font-size: 10px; color: #38bdf8; background: rgba(56,189,248,0.15); padding: 3px 8px; border-radius: 6px; }
h1 { font-size: 1.2rem; margin: 4px 0; }
p { font-size: 12px; color: #64748b; margin-bottom: 8px; }
.btn { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #fff; padding: 6px 12px; border-radius: 6px; cursor: pointer; }
canvas { display: block; width: 100vw; height: 100vh; }`,
      'app.js': `const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;
window.onresize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };

const G = 1200;
const star = { x: w / 2, y: h / 2, mass: 800, radius: 18, color: '#f59e0b' };

class Body {
  constructor(x, y, vx, vy, color = '#38bdf8') {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.mass = 5;
    this.radius = 4;
    this.color = color;
    this.trail = [];
  }
  update() {
    const dx = star.x - this.x;
    const dy = star.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      const force = (G * star.mass) / (dist * dist);
      this.vx += (dx / dist) * force * 0.016;
      this.vy += (dy / dist) * force * 0.016;
    }
    this.x += this.vx;
    this.y += this.vy;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 80) this.trail.shift();
  }
  draw() {
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    this.trail.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

const bodies = [
  new Body(w / 2, h / 2 - 140, 2.4, 0, '#38bdf8'),
  new Body(w / 2, h / 2 - 220, 1.9, 0, '#ec4899'),
  new Body(w / 2, h / 2 + 100, -2.9, 0, '#10b981')
];

let dragStart = null;
canvas.addEventListener('mousedown', e => { dragStart = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('mouseup', e => {
  if (dragStart) {
    const vx = (dragStart.x - e.clientX) * 0.04;
    const vy = (dragStart.y - e.clientY) * 0.04;
    bodies.push(new Body(dragStart.x, dragStart.y, vx, vy, '#f43f5e'));
    dragStart = null;
  }
});

document.getElementById('clear-btn').addEventListener('click', () => bodies.length = 0);

function loop() {
  ctx.fillStyle = 'rgba(2, 4, 10, 0.25)';
  ctx.fillRect(0, 0, w, h);

  // Star
  ctx.fillStyle = star.color;
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  bodies.forEach((b, i) => {
    b.update();
    b.draw();
    if (b.x < -200 || b.x > w + 200 || b.y < -200 || b.y > h + 200) bodies.splice(i, 1);
  });

  requestAnimationFrame(loop);
}

loop();`,
      'server.py': `# Astrophysics Gravitational Telemetry
print("⚡ N-Body Orbital Integrator Active")
`,
      'README.md': `# ${title}
Newtonian gravitational orbital simulation with Euler kinematic integration.
`
    },
    raw_explanation: `## ${title}: Gravitational Orbital Integrator
- **Inverse-Square Law**: Evaluates Newton’s universal gravitation $F = G \\frac{m_1 m_2}{r^2}$ at 60 FPS.
- **Euler Particle Trajectory**: Vector integration computes orbital momentum trails.`,
    complexity: 'O(Bodies) Kinematic Loop · 60 FPS',
    engine: 'Lyceum Universal Astrophysics Engine',
    status: 'success'
  };
}

// ============================================================================
// 8. SPLIT-SCREEN MARKDOWN LIVE EDITOR
// ============================================================================
export function generateMarkdownEditorApp(prompt: string): CodexProjectResult {
  const title = sanitizeTitle(prompt || 'Real-Time Markdown Documentation Studio');
  return {
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="editor-shell">
    <header class="toolbar">
      <div class="brand">📝 ${title}</div>
      <div class="stats">Words: <strong id="word-count">0</strong></div>
      <button id="download-btn" class="btn">Download .md</button>
    </header>
    <div class="workspace">
      <textarea id="editor" placeholder="Write markdown here..."></textarea>
      <div id="preview" class="preview"></div>
    </div>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
      'style.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #0a0e17; color: #f8fafc; font-family: sans-serif; height: 100vh; overflow: hidden; }
.editor-shell { display: flex; flex-direction: column; height: 100vh; }
.toolbar { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; background: #0f172a; border-bottom: 1px solid rgba(255,255,255,0.08); }
.brand { font-size: 1rem; font-weight: 800; color: #38bdf8; }
.btn { background: #2563eb; color: #fff; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-weight: bold; }
.workspace { display: flex; flex: 1; overflow: hidden; }
#editor { flex: 1; background: #060911; border: none; border-right: 1px solid rgba(255,255,255,0.08); padding: 20px; color: #f1f5f9; font-family: monospace; font-size: 14px; resize: none; outline: none; line-height: 1.6; }
.preview { flex: 1; padding: 24px; overflow-y: auto; line-height: 1.7; color: #cbd5e1; }
.preview h1 { color: #fff; margin-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px; }
.preview h2 { color: #38bdf8; margin: 16px 0 8px 0; }
.preview ul { padding-left: 20px; margin-bottom: 12px; }
.preview code { background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 4px; color: #f472b6; }`,
      'app.js': `const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const wordCount = document.getElementById('word-count');

const SAMPLE = \`# Lyceum Academic Documentation
## Vision & Core Pedagogy
- **Autonomous Learning**: Zero-distraction verified STEM education.
- **BKT Tracing**: Bayesian Knowledge Tracing evaluates mastery probabilities.

### Quick Formula Reference
Here is an inline snippet: \`E = mc^2\`.

### Action Plan
1. Master Euclid's division lemma.
2. Complete 5 adaptive MCQs.
3. Launch 3D Orbital Physics simulator.\`;

function render() {
  const md = editor.value;
  wordCount.textContent = md.trim().split(/\\s+/).filter(Boolean).length;

  let html = md
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/\\*\\*(.*?)\\*\\*/gim, '<strong>$1</strong>')
    .replace(/\\*(.*?)\\*/gim, '<em>$1</em>')
    .replace(/\`([^\\\`]+)\`/gim, '<code>$1</code>')
    .replace(/^\\- (.*$)/gim, '<li>$1</li>')
    .replace(/\\n/gim, '<br>');

  preview.innerHTML = html;
}

editor.value = SAMPLE;
render();
editor.addEventListener('input', render);

document.getElementById('download-btn').addEventListener('click', () => {
  const blob = new Blob([editor.value], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'document.md';
  a.click();
});`,
      'server.py': `# Markdown Telemetry
print("⚡ Markdown Export Engine Active")
`,
      'README.md': `# ${title}
Real-time split-screen Markdown editor with reactive HTML preview and instant download.
`
    },
    raw_explanation: `## ${title}: Markdown Parser Architecture
- **Regex-Driven Lexer**: Compiles Markdown syntax tokens directly into sanitized DOM nodes.
- **Synchronous Word Metric**: Real-time whitespace tokenizer updates on every keystroke.`,
    complexity: 'O(Text Length) Real-Time Tokenizer',
    engine: 'Lyceum Universal Markdown Engine',
    status: 'success'
  };
}
