'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// CUSTOM PLAN BUILDER
// ─────────────────────────────────────────────────────────────────────────────

const TYPE_COLORS_BUILDER = {
  Run:      'var(--blue-bg)',
  Strength: 'var(--amber-bg)',
  Rest:     'var(--bg3)',
  Recovery: 'var(--purple-bg)',
  Yoga:     '#f0e6ff',
  Cycling:  '#e6f4ff',
  Swim:     '#e0f7fa',
  HIIT:     '#fff3e0',
  Walk:     'var(--green-bg)',
  Other:    'var(--bg2)',
};

let builderWeeks    = [];
let builderGoalName = '';
let builderGoalDate = '';

function openBuilder(name, date) {
  builderGoalName = name;
  builderGoalDate = date;
  document.getElementById('builder-name').value = name;
  document.getElementById('builder-date').value = date;
  builderWeeks = [_builderMakeWeek()];
  renderBuilderWeeks();
  Sheets.open('builder');
}

function _builderMakeWeek() {
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, di) => ({
    day,
    type:   di === 6 ? 'Rest' : di === 5 ? 'Run' : di % 3 === 2 ? 'Rest' : 'Strength',
    detail: di === 6 ? 'Rest day — recover.' : '',
  }));
}

document.getElementById('btn-add-week').addEventListener('click', () => {
  builderWeeks.push(_builderMakeWeek());
  renderBuilderWeeks();
  const sheet = document.querySelector('#builder-overlay .sheet');
  if (sheet) setTimeout(() => sheet.scrollTo({ top: sheet.scrollHeight, behavior: 'smooth' }), 50);
});

function builderRemoveWeek(wIdx) {
  if (builderWeeks.length <= 1) { alert('You need at least 1 week.'); return; }
  builderWeeks.splice(wIdx, 1);
  renderBuilderWeeks();
}

function renderBuilderWeeks() {
  document.getElementById('builder-weeks-root').innerHTML = builderWeeks.map((days, wIdx) => `
    <div class="builder-week">
      <div class="builder-week-header">
        <span class="builder-week-title">Week ${wIdx + 1}</span>
        <button class="rm-week-btn" onclick="builderRemoveWeek(${wIdx})">✕</button>
      </div>
      ${days.map((day, dIdx) => `
        <div class="builder-day-row">
          <span class="builder-day-label">${day.day}</span>
          <select class="builder-day-type" data-widx="${wIdx}" data-didx="${dIdx}">
            ${BUILDER_TYPES.map(t => `<option value="${t}" ${t === day.type ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
          <input class="builder-day-detail" type="text" placeholder="Brief description…"
            value="${day.detail.replace(/"/g, '&quot;')}"
            oninput="builderUpdateDetail(${wIdx},${dIdx},this.value)" />
        </div>`).join('')}
    </div>`).join('');

  // Attach change listeners without full re-render
  document.querySelectorAll('.builder-day-type').forEach(sel => {
    const wIdx = +sel.dataset.widx;
    const dIdx = +sel.dataset.didx;
    sel.addEventListener('change', () => {
      builderWeeks[wIdx][dIdx].type = sel.value;
    });
  });
}

function builderUpdateDetail(wIdx, dIdx, val) { builderWeeks[wIdx][dIdx].detail = val; }

document.getElementById('btn-builder-save').addEventListener('click', () => {
  // Collect latest input values before saving
  document.querySelectorAll('#builder-weeks-root .builder-week').forEach((weekEl, wIdx) => {
    weekEl.querySelectorAll('.builder-day-row').forEach((rowEl, dIdx) => {
      const sel = rowEl.querySelector('.builder-day-type');
      const inp = rowEl.querySelector('.builder-day-detail');
      if (sel && builderWeeks[wIdx]) builderWeeks[wIdx][dIdx].type   = sel.value;
      if (inp && builderWeeks[wIdx]) builderWeeks[wIdx][dIdx].detail = inp.value;
    });
  });

  const name = document.getElementById('builder-name').value.trim() || builderGoalName || 'My Custom Plan';
  const date = document.getElementById('builder-date').value || builderGoalDate;
  if (!date) { alert('Please set a start date.'); return; }

  const days = builderWeeks.flatMap((weekDays, wIdx) =>
    weekDays.map(({ day, type, detail }) => ({
      w:        wIdx + 1,
      day,
      type:     type || 'Rest',
      detail:   detail || (type === 'Rest' ? 'Rest day.' : `${type} workout.`),
      playlist: type === 'Run' ? 'Steady' : 'Easy',
    }))
  );

  const goalId = 'goal_' + Date.now();
  const meta   = getOrInitGoalsMeta();
  meta.goals.push({ id: goalId, name, planId: 'custom', startDate: date, createdAt: Date.now() });
  meta.activeGoalId = goalId;
  Storage.setGoalsMeta(meta);
  Storage.setCustomPlan(goalId, {
    id: 'custom', name, icon: '🛠️',
    weeks:       builderWeeks.length,
    description: `${builderWeeks.length} week${builderWeeks.length > 1 ? 's' : ''} · Custom`,
    days,
    milestones:  builderWeeks.map((_, i) => ({ idx: (i + 1) * 7 - 1, label: `Week ${i + 1} complete! 💪` })),
  });

  Sheets.close('builder');
  render();
  switchTab('today');
});
