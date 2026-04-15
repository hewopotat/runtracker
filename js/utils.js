'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// GOALS & PLAN ACCESS
// ─────────────────────────────────────────────────────────────────────────────

function getOrInitGoalsMeta() {
  let meta = Storage.getGoalsMeta();
  if (!meta) {
    const legacyState = localStorage.getItem('rp12');
    const legacyLogs  = localStorage.getItem('rp12_logs');
    const goalId = (legacyState || legacyLogs) ? 'goal_legacy' : 'goal_' + Date.now();
    if (legacyState) localStorage.setItem('rp_state_' + goalId, legacyState);
    if (legacyLogs)  localStorage.setItem('rp_logs_' + goalId,  legacyLogs);
    const parsed = legacyState ? JSON.parse(legacyState) : {};
    meta = {
      goals: [{
        id: goalId,
        name: 'My 10K Plan',
        planId: 'couch_to_10k',
        startDate: parsed.startDate || null,
        createdAt: Date.now(),
      }],
      activeGoalId: goalId,
    };
    Storage.setGoalsMeta(meta);
  }
  return meta;
}

function getActiveGoal() {
  const meta = getOrInitGoalsMeta();
  return meta.goals.find(g => g.id === meta.activeGoalId) || meta.goals[0];
}

function getActivePlan() {
  const goal = getActiveGoal();
  if (goal.planId === 'custom') {
    const custom = Storage.getCustomPlan(goal.id);
    if (custom) return custom;
    return {
      id: 'custom', name: goal.name || 'Custom Plan', icon: '🛠️',
      weeks: 1, description: 'Custom plan',
      days: [{ w: 1, day: 'Mon', type: 'Rest', detail: 'Rest day.', playlist: 'Easy' }],
      milestones: [],
    };
  }
  return PLAN_TEMPLATES[goal.planId] || PLAN_TEMPLATES['couch_to_10k'];
}

const getPlanDays   = () => getActivePlan().days;
const getPlanLength = () => getPlanDays().length;

const loadState = ()    => Storage.getState(getActiveGoal().id);
const saveState = (s)   => Storage.setState(getActiveGoal().id, s);
const loadLogs  = ()    => Storage.getLogs(getActiveGoal().id);
const saveLogs  = (l)   => Storage.setLogs(getActiveGoal().id, l);
const getPlaylistUrl = (type) => Storage.getPlaylists()?.[type] || null;

// ─────────────────────────────────────────────────────────────────────────────
// CALCULATION HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function todayIdx() {
  const goal = getActiveGoal();
  if (!goal.startDate) return -1;
  const start = new Date(goal.startDate); start.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.floor((today - start) / 86400000);
  return days < 0 ? -1 : Math.min(days, getPlanLength() - 1);
}

function calcStreak(state, tIdx) {
  const plan = getPlanDays();
  if (tIdx < 0) return 0;
  let streak = 0;
  for (let i = tIdx; i >= 0; i--) {
    if (plan[i].type === 'Rest' || state['d' + i]) streak++;
    else break;
  }
  return streak;
}

function calcLongest(state) {
  const plan = getPlanDays();
  let best = 0, current = 0;
  for (let i = 0; i < plan.length; i++) {
    if (plan[i].type === 'Rest' || state['d' + i]) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }
  return best;
}

function calcTotalDone(state) {
  let total = 0;
  for (let i = 0; i < getPlanLength(); i++) if (state['d' + i]) total++;
  return total;
}

function milestoneReached(state, idx) {
  const plan = getPlanDays();
  for (let i = 0; i <= idx; i++) {
    if (plan[i].type !== 'Rest' && !state['d' + i]) return false;
  }
  return true;
}

function isPlanComplete(state) {
  return getPlanDays().every((e, i) => e.type === 'Rest' || !!state['d' + i]);
}

// ── Pace / time helpers ────────────────────────────────────────────────────

function parsePace(str) {
  if (!str) return 0;
  const [m, s] = str.split(':').map(Number);
  return (isNaN(m) || isNaN(s)) ? 0 : m * 60 + s;
}

function formatPace(secs) {
  if (!secs || secs <= 0) return '—';
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

function parseTime(str) {
  if (!str) return 0;
  const parts = str.split(':').map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatTime(secs) {
  if (!secs || secs <= 0) return '—';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ── Date helpers ───────────────────────────────────────────────────────────

const getStartDate = () => {
  const g = getActiveGoal();
  return g?.startDate ? new Date(g.startDate) : null;
};

function getWorkoutDate(startDate, index) {
  if (!startDate) return null;
  const d = new Date(startDate);
  d.setDate(d.getDate() + index);
  return d;
}

const formatWorkoutDate = (date) =>
  date ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

const getWeekday = (date) =>
  date ? date.toLocaleDateString(undefined, { weekday: 'short' }) : '';

const isSameDay = (d1, d2) =>
  d1 && d2 && d1.toDateString() === d2.toDateString();

// ── Core actions ──────────────────────────────────────────────────────────

function toggle(idx) {
  const s = loadState();
  const wasOff = !s['d' + idx];
  s['d' + idx] = !s['d' + idx];
  saveState(s);
  render();
  if (wasOff && getPlanDays()[idx].type !== 'Rest') openLog(idx);
}

function setStart() {
  const v = document.getElementById('sd').value;
  if (!v) return;
  const meta = getOrInitGoalsMeta();
  const goal = meta.goals.find(g => g.id === meta.activeGoalId);
  if (goal) { goal.startDate = v; Storage.setGoalsMeta(meta); }
  render();
}
