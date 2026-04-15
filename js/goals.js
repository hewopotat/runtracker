'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// GOAL MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

let selectedPlanId = 'couch_to_10k';

function openNewGoal() {
  selectedPlanId = 'couch_to_10k';
  document.getElementById('ng-name').value = '';
  document.getElementById('ng-date').value = new Date().toISOString().split('T')[0];
  renderPlanPicker();
  Sheets.open('newgoal');
}

function renderPlanPicker() {
  document.getElementById('plan-picker').innerHTML =
    [...Object.values(PLAN_TEMPLATES), CUSTOM_PLAN_SENTINEL].map(t => `
      <div class="plan-opt ${t.id === selectedPlanId ? 'selected' : ''}" onclick="selectPlan('${t.id}')">
        <div class="po-icon">${t.icon}</div>
        <div class="po-title">${t.name}</div>
        <div class="po-sub">${t.description}</div>
      </div>`).join('');
}

function selectPlan(id) {
  selectedPlanId = id;
  renderPlanPicker();
  const tmpl = PLAN_TEMPLATES[id];
  if (tmpl && !document.getElementById('ng-name').value) {
    document.getElementById('ng-name').value = 'My ' + tmpl.name;
  }
}

document.getElementById('btn-create-goal').addEventListener('click', () => {
  const name = document.getElementById('ng-name').value.trim();
  const date = document.getElementById('ng-date').value;
  if (!name) { alert('Please enter a goal name.'); return; }
  if (!date) { alert('Please set a start date.'); return; }
  if (selectedPlanId === 'custom') { Sheets.close('newgoal'); openBuilder(name, date); return; }

  const goalId = 'goal_' + Date.now();
  const meta   = getOrInitGoalsMeta();
  meta.goals.push({ id: goalId, name, planId: selectedPlanId, startDate: date, createdAt: Date.now() });
  meta.activeGoalId = goalId;
  Storage.setGoalsMeta(meta);
  Sheets.close('newgoal');
  render();
  switchTab('today');
});

function switchGoal(goalId) {
  const meta = getOrInitGoalsMeta();
  meta.activeGoalId = goalId;
  Storage.setGoalsMeta(meta);
  render();
  switchTab('today');
}

function deleteGoal(goalId) {
  const meta = getOrInitGoalsMeta();
  if (meta.goals.length <= 1) { alert('You need at least one goal.'); return; }
  if (!confirm('Delete this goal and all its data? This cannot be undone.')) return;
  meta.goals = meta.goals.filter(g => g.id !== goalId);
  if (meta.activeGoalId === goalId) meta.activeGoalId = meta.goals[0].id;
  Storage.removeGoalData(goalId);
  Storage.setGoalsMeta(meta);
  render();
  renderGoals();
}

// ─────────────────────────────────────────────────────────────────────────────
// EDIT GOAL PLAN (Feature #2)
// ─────────────────────────────────────────────────────────────────────────────

let _epGoalId  = null;
let _epDays    = [];

function openEditGoalPlan(goalId) {
  _epGoalId = goalId;
  const meta = getOrInitGoalsMeta();
  const goal = meta.goals.find(g => g.id === goalId);
  if (!goal) return;

  // Get the current plan days (custom or built-in) — deep copy so we don't mutate
  let plan;
  if (goal.planId === 'custom') {
    plan = Storage.getCustomPlan(goalId);
  } else {
    plan = PLAN_TEMPLATES[goal.planId] || PLAN_TEMPLATES['couch_to_10k'];
  }
  if (!plan) return;
  _epDays = JSON.parse(JSON.stringify(plan.days));

  _renderEPSheet();
  Sheets.open('editgoal');
}

function _renderEPSheet() {
  const grouped = {};
  _epDays.forEach((day, idx) => {
    if (!grouped[day.w]) grouped[day.w] = [];
    grouped[day.w].push({ day, idx });
  });

  const weeks = Object.keys(grouped).map(Number).sort((a, b) => a - b);

  let html = '';
  weeks.forEach(w => {
    html += `<div class="ep-week">
      <div class="ep-week-title">Week ${w}</div>`;
    grouped[w].forEach(({ day, idx }) => {
      html += `<div class="ep-day-row" data-idx="${idx}">
        <span class="ep-day-label">${day.day}</span>
        <select class="ep-day-type" data-idx="${idx}">
          ${BUILDER_TYPES.map(t => `<option value="${t}" ${t === day.type ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
        <input class="ep-day-detail" type="text" placeholder="Description…"
          value="${day.detail.replace(/"/g, '&quot;')}" data-idx="${idx}" />
        <div class="ep-move-btns">
          <button class="ep-move-btn" onclick="epMove(${idx},-1)" title="Move up">↑</button>
          <button class="ep-move-btn" onclick="epMove(${idx},1)"  title="Move down">↓</button>
        </div>
      </div>`;
    });
    html += `</div>`;
  });

  document.getElementById('editgoal-body').innerHTML = html;
}

function epMove(idx, dir) {
  _epCollect();
  const day = _epDays[idx];
  const targetIdx = idx + dir;
  if (targetIdx < 0 || targetIdx >= _epDays.length) return;
  const target = _epDays[targetIdx];
  // Only swap within same week
  if (day.w !== target.w) return;
  _epDays[idx] = { ...target, w: day.w, day: day.day };
  _epDays[targetIdx] = { ...day, w: target.w, day: target.day };
  _renderEPSheet();
}

function _epCollect() {
  document.querySelectorAll('.ep-day-row').forEach(row => {
    const idx = +row.dataset.idx;
    const sel = row.querySelector('.ep-day-type');
    const inp = row.querySelector('.ep-day-detail');
    if (sel) _epDays[idx].type   = sel.value;
    if (inp) _epDays[idx].detail = inp.value;
  });
}

document.getElementById('btn-save-editgoal').addEventListener('click', () => {
  _epCollect();
  if (!_epGoalId) return;

  const meta = getOrInitGoalsMeta();
  const goal = meta.goals.find(g => g.id === _epGoalId);
  if (!goal) return;

  // Derive weeks count from days
  const weeksCount = Math.max(..._epDays.map(d => d.w), 1);

  const customPlan = {
    id: 'custom',
    name: goal.name,
    icon: (goal.planId !== 'custom' && PLAN_TEMPLATES[goal.planId]?.icon) || '🛠️',
    weeks: weeksCount,
    description: `${weeksCount} week${weeksCount > 1 ? 's' : ''} · Custom`,
    days: _epDays,
    milestones: Array.from({ length: weeksCount }, (_, i) => ({
      idx: (i + 1) * 7 - 1,
      label: `Week ${i + 1} complete! 💪`,
    })),
  };

  // Convert to custom plan
  goal.planId = 'custom';
  Storage.setGoalsMeta(meta);
  Storage.setCustomPlan(_epGoalId, customPlan);

  Sheets.close('editgoal');
  render();
  if (currentTab === 'goals') renderGoals();
  if (currentTab === 'overview') renderOverview();
});
