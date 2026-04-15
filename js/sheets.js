'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// SHEET / MODAL MANAGER
// ─────────────────────────────────────────────────────────────────────────────

const Sheets = {
  open(id)   { document.getElementById(id + '-overlay')?.classList.add('open'); },
  close(id)  { document.getElementById(id + '-overlay')?.classList.remove('open'); },
  isOpen(id) { return document.getElementById(id + '-overlay')?.classList.contains('open') || false; },
};

document.addEventListener('click', (e) => {
  const closeBtn = e.target.closest('[data-close]');
  if (closeBtn) { Sheets.close(closeBtn.dataset.close); return; }
  const overlay = e.target.closest('.sheet-overlay');
  if (overlay && e.target === overlay) {
    Sheets.close(overlay.id.replace('-overlay', ''));
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// TAB SWITCHING
// ─────────────────────────────────────────────────────────────────────────────

let currentTab = 'today';

function switchTab(name) {
  currentTab = name;
  document.querySelectorAll('.tab-content').forEach(el =>
    el.classList.toggle('active', el.id === 'tab-' + name));
  document.querySelectorAll('.tab-btn').forEach(btn =>
    btn.classList.toggle('active', btn.dataset.tab === name));

  const goal = getActiveGoal();
  const plan = getActivePlan();

  const titles = {
    today:    goal.name || 'Workout Tracker',
    overview: 'Plan Overview',
    log:      'Workout Log',
    stats:    'My Progress',
    goals:    'My Goals',
  };
  const subtitles = {
    today:    `${plan.name} — ${plan.description}`,
    overview: 'Full schedule & your logs',
    log:      'Your workouts & reflections',
    stats:    'Workout stats & analytics',
    goals:    'Track your fitness goals',
  };

  document.getElementById('tab-title').textContent    = titles[name];
  document.getElementById('tab-subtitle').textContent = subtitles[name];

  if (name === 'overview') renderOverview();
  if (name === 'log')      renderLog();
  if (name === 'stats')    renderStats();
  if (name === 'goals')    renderGoals();
}

document.querySelector('.tab-bar').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (btn) switchTab(btn.dataset.tab);
});

// ─────────────────────────────────────────────────────────────────────────────
// THEME SYSTEM
// ─────────────────────────────────────────────────────────────────────────────

const THEMES = [
  {
    id: 'default',
    name: 'Default',
    desc: 'Light with pink accent',
    swatch: '#D4607A',
  },
  {
    id: 'rose-serenity',
    name: 'Rose & Serenity',
    desc: 'Rose Quartz × Serenity',
    swatch: '#D4788A',
  },
  {
    id: 'rose-dark',
    name: 'Rose Dark',
    desc: 'Dark with rose accent',
    swatch: '#E87898',
  },
  {
    id: 'light',
    name: 'Light',
    desc: 'Force light mode',
    swatch: '#D4607A',
  },
  {
    id: 'dark',
    name: 'Dark',
    desc: 'Force dark mode',
    swatch: '#E87898',
  },
];

function applyTheme(id) {
  document.documentElement.setAttribute('data-theme', id || 'default');
  localStorage.setItem('rp_theme', id || 'default');
}

function renderThemeGrid(container) {
  const current = localStorage.getItem('rp_theme') || 'default';
  container.innerHTML = THEMES.map(t => `
    <div class="theme-opt ${t.id === current ? 'selected' : ''}" onclick="applyTheme('${t.id}');renderThemeGrid(this.parentNode)">
      <div class="theme-swatch" style="background:${t.swatch}"></div>
      <div class="theme-opt-name">${t.name}</div>
      <div class="theme-opt-desc">${t.desc}</div>
    </div>`).join('');
}
