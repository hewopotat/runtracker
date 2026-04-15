'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// RENDER: TODAY TAB
// ─────────────────────────────────────────────────────────────────────────────

function render() {
  const state    = loadState();
  const plan     = getActivePlan();
  const planDays = plan.days;
  const tIdx     = todayIdx();
  const n        = planDays.length;
  const entry    = tIdx >= 0 ? planDays[tIdx] : null;
  const done     = entry ? !!state['d' + tIdx] : false;
  const logs     = loadLogs();
  const goal     = getActiveGoal();
  const startDate = getStartDate();

  const streak  = calcStreak(state, tIdx);
  const longest = calcLongest(state);
  const total   = calcTotalDone(state);
  const pct     = Math.round((total / n) * 100);

  document.getElementById('tab-title').textContent    = goal.name || 'Running Tracker';
  document.getElementById('tab-subtitle').textContent = `${plan.name} — ${plan.description}`;

  let html = '';

  // ── Plan complete banner ─────────────────────────────────────────────────
  if (goal.startDate && isPlanComplete(state)) {
    html += `<div class="completion-banner">
      <div class="cb-icon">🏅</div>
      <div class="cb-title">Goal Complete!</div>
      <div class="cb-sub">You finished ${goal.name}. What's your next challenge?</div>
      <button class="next-btn" onclick="openNewGoal()">🎯 Start a new goal</button>
    </div>`;
  }

  // ── Today card ───────────────────────────────────────────────────────────
  if (!goal.startDate) {
    html += `<div class="today-card">
      <div class="label">What to do today</div>
      <div class="workout-title" style="font-size:15px;margin:6px 0 12px">Set your start date to unlock your daily workout.</div>
      <label style="font-size:13px;color:var(--text2);display:block;margin-bottom:6px">When did you start Week 1?</label>
      <input type="date" id="sd" value="${new Date().toISOString().split('T')[0]}" />
      <button class="done-btn" onclick="setStart()">Start my plan</button>
    </div>`;
  } else if (entry && !isPlanComplete(state)) {
    const pl    = entry.playlist;
    const plUrl = getPlaylistUrl(pl);
    html += `<div class="today-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px">
        <div class="label">Today — Week ${entry.w}, ${entry.day}</div>
        <span class="pl-tag" style="background:${PL_BG[pl]};color:${PL_TEXT[pl]}">${pl}</span>
      </div>
      <span class="type-pill pill-${entry.type}">${entry.type}</span>
      <div class="workout-title">${entry.type === 'Run' ? 'Run day' : entry.type === 'Rest' ? 'Rest day' : entry.type}</div>
      <div class="workout-detail">${entry.detail}</div>
      ${(TYPE_ROUTINE_MAP[entry.type] || entry.type === 'Strength') ? buildRoutineHTML(entry.type, entry.w) : ''}
      <button class="done-btn ${done ? 'completed' : ''}" onclick="toggle(${tIdx})" style="margin-top:14px">
        ${done ? '✓ Done — great work!' : entry.type === 'Rest' ? 'Mark rest day complete' : 'Mark as done'}
      </button>
      ${plUrl ? `<a class="spotify-btn" href="${plUrl}" target="_blank" rel="noopener" style="margin-top:10px;display:inline-flex">▶ Open ${pl} playlist on Spotify</a>` : ''}
      ${done && entry.type !== 'Rest' ? `<button class="txt-btn" style="display:block;margin-top:4px;padding-left:0" onclick="openLog(${tIdx})">${logs[tIdx] ? '✏️ Edit log' : '📝 Add note & stats'}</button>` : ''}
    </div>`;
  } else if (goal.startDate && !isPlanComplete(state)) {
    const daysAway = Math.floor(
      (new Date().setHours(0,0,0,0) - new Date(goal.startDate).setHours(0,0,0,0)) / 86400000
    );
    if (daysAway < 0) {
      const abs = Math.abs(daysAway);
      html += `<div class="today-card">
        <div class="label">Not started yet</div>
        <div class="workout-title" style="font-size:15px;margin:6px 0 6px">Your plan starts in ${abs} day${abs === 1 ? '' : 's'}. 🗓️</div>
        <div class="workout-detail">Week 1 begins on ${new Date(goal.startDate).toLocaleDateString(undefined, { weekday:'long', month:'long', day:'numeric' })}.</div>
      </div>`;
    }
  }

  // ── Motivational message ─────────────────────────────────────────────────
  html += `<div class="motiv-card">
    <span class="motiv-sparkle">💎</span>
    <span id="motiv-msg" class="motiv-text">Just a sec…</span>
  </div>`;

  // ── Metrics ──────────────────────────────────────────────────────────────
  html += `<div class="metrics">
    <div class="metric"><div class="label">Streak</div><div class="val">${streak}<span> days</span></div></div>
    <div class="metric"><div class="label">Best</div><div class="val">${longest}<span> days</span></div></div>
    <div class="metric"><div class="label">Done</div><div class="val">${total}<span>/${n}</span></div></div>
  </div>`;

  // ── Progress ─────────────────────────────────────────────────────────────
  html += `<div class="card">
    <div class="prog-row"><span style="font-weight:500">Overall progress</span><span>${pct}%</span></div>
    <div class="progress-wrap"><div class="progress-bar" style="width:${pct}%"></div></div>
  </div>`;

  // ── Week chain ─────────────────────────────────────────────────────────
  html += `<div class="card"><div class="label" style="margin-bottom:12px">${plan.weeks}-week chain — tap to toggle</div>`;
  for (let w = 1; w <= plan.weeks; w++) {
    html += `<div class="chain-week"><div class="chain-wlabel">Wk ${w}</div><div class="chain-dots">`;
    for (let d = 0; d < 7; d++) {
      const idx    = (w - 1) * 7 + d; if (idx >= n) break;
      const e      = planDays[idx];
      const isDone = !!state['d' + idx];
      const isToday = idx === tIdx;
      const isRest  = e.type === 'Rest';
      const hasLog  = !!logs[idx];
      // Fix #3: use actual calendar weekday letter when start date is set
      let dayLabel;
      if (startDate) {
        const workoutDate = getWorkoutDate(startDate, idx);
        dayLabel = getWeekday(workoutDate).slice(0, 1);
      } else {
        dayLabel = String(d + 1);
      }
      let cls = 'link';
      if (isDone)                         cls += ' done';
      if (isToday)                        cls += ' today';
      if (isRest && !isDone && !isToday)  cls += ' rest-day';
      if (hasLog && isDone)               cls += ' has-log';
      html += `<div class="${cls}" title="W${w} ${e.day}: ${e.type}" onclick="toggle(${idx})">${isDone ? '✓' : isRest ? '·' : dayLabel}</div>`;
    }
    html += `</div></div>`;
  }
  html += `<div style="font-size:11px;color:var(--text3);margin-top:10px">Green = done &nbsp;·&nbsp; Blue ring = today &nbsp;·&nbsp; Blue outline = logged</div></div>`;

  // ── Milestones ────────────────────────────────────────────────────────────
  html += `<div class="card"><div class="label" style="margin-bottom:8px">Milestones</div>`;
  plan.milestones.forEach(m => {
    const reached = m.idx < n ? milestoneReached(state, m.idx) : false;
    html += `<div class="milestone-row"><span class="ms-icon">${reached ? '🏅' : '○'}</span><span class="${reached ? 'ms-done' : ''}">${m.label}</span></div>`;
  });
  html += `</div>`;

  // ── Playlists ─────────────────────────────────────────────────────────────
  html += `<div class="card"><div class="label" style="margin-bottom:8px">Playlist guide</div>`;
  [
    ['Easy',   'Long runs + recovery — conversational pace'],
    ['Steady', 'Regular run days — comfortable effort'],
    ['Tempo',  'Tempo days — push yourself!'],
  ].forEach(([name, desc]) => {
    const url = getPlaylistUrl(name);
    html += `<div class="playlist-row">
      <div class="pl-dot" style="background:${PL_COLORS[name]}"></div>
      <div style="flex:1">
        <div class="pl-name">${name}</div>
        <div class="pl-desc">${desc}</div>
        ${url
          ? `<a class="spotify-btn" href="${url}" target="_blank" rel="noopener">▶ Open in Spotify</a>`
          : `<button class="txt-btn" style="padding:0;margin-top:4px" onclick="document.getElementById('btn-settings').click()">+ Add playlist link</button>`}
      </div>
    </div>`;
  });
  html += `</div>`;

  // ── AI Strength promo ─────────────────────────────────────────────────────
  html += `<div class="card" style="border:1px dashed var(--purple)">
    <div class="label" style="margin-bottom:4px;color:var(--purple-dark)">AI Features</div>
    <div style="font-size:13px;color:var(--text2);margin-bottom:10px">Generate a personalised weekly strength program using AI.</div>
    <button class="strength-gen-btn" onclick="openAIStrengthGenerator()">✨ AI Strength Generator</button>
  </div>`;

  document.getElementById('root').innerHTML = html;
  loadMotivationalMessage(entry, done, streak, pct);
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDER: GOALS TAB
// ─────────────────────────────────────────────────────────────────────────────

function renderGoals() {
  const meta = getOrInitGoalsMeta();
  let html = '';

  meta.goals.forEach(goal => {
    const plan    = goal.planId === 'custom'
      ? (Storage.getCustomPlan(goal.id) || CUSTOM_PLAN_SENTINEL)
      : (PLAN_TEMPLATES[goal.planId]    || PLAN_TEMPLATES['couch_to_10k']);
    const state   = Storage.getState(goal.id);
    const n       = plan.days.length;
    const tot     = Object.keys(state).filter(k => k.startsWith('d') && state[k]).length;
    const pct     = n > 0 ? Math.round((tot / n) * 100) : 0;
    const isActive = goal.id === meta.activeGoalId;
    const complete = n > 0 && plan.days.every((e, i) => e.type === 'Rest' || !!state['d' + i]);

    const badge = complete
      ? `<span class="goal-badge completed">✓ Done</span>`
      : !goal.startDate
        ? `<span class="goal-badge not-started">Not started</span>`
        : `<span class="goal-badge">${pct}%</span>`;

    html += `<div class="goal-card ${isActive ? 'active-goal' : ''}" onclick="switchGoal('${goal.id}')">
      <div class="goal-icon">${plan.icon}</div>
      <div style="flex:1">
        <div class="goal-title">${goal.name}</div>
        <div class="goal-meta">${plan.name} · ${plan.description}${goal.startDate ? ' · Started ' + new Date(goal.startDate).toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' }) : ''}</div>
        ${goal.startDate && !complete ? `<div style="margin-top:6px"><div class="progress-wrap" style="height:4px"><div class="progress-bar" style="width:${pct}%"></div></div></div>` : ''}
      </div>${badge}
    </div>`;
  });

  // Edit plan button — show per goal if single goal, in manage section if multiple
  if (meta.goals.length === 1) {
    const g = meta.goals[0];
    html += `<button class="save-btn" style="background:var(--blue);margin-bottom:10px" onclick="openEditGoalPlan('${g.id}')">✏️ Edit plan</button>`;
  }

  html += `<button class="new-goal-btn" onclick="openNewGoal()">＋ Add a new goal</button>`;
  html += `<button class="new-goal-btn ai-goal-btn" onclick="openAIGoalGenerator()">✨ AI Goal Generator</button>`;

  if (meta.goals.length > 1) {
    html += `<div class="card" style="margin-top:1rem"><div class="label" style="margin-bottom:8px">Manage goals</div>`;
    meta.goals.forEach(goal => {
      const plan = goal.planId === 'custom'
        ? (Storage.getCustomPlan(goal.id) || CUSTOM_PLAN_SENTINEL)
        : (PLAN_TEMPLATES[goal.planId]    || PLAN_TEMPLATES['couch_to_10k']);
      html += `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:0.5px solid var(--border)">
        <div style="font-size:14px">${plan.icon} ${goal.name}</div>
        <div style="display:flex;gap:8px;align-items:center">
          <button onclick="openEditGoalPlan('${goal.id}')" style="background:transparent;border:none;color:var(--blue);font-size:12px;cursor:pointer;text-decoration:underline;font-family:inherit;padding:4px 8px">✏️ Edit</button>
          <button onclick="deleteGoal('${goal.id}')" style="background:transparent;border:none;color:var(--amber);font-size:12px;cursor:pointer;text-decoration:underline;font-family:inherit;padding:4px 8px">Delete</button>
        </div>
      </div>`;
    });
    html += `</div>`;
  }

  document.getElementById('goals-root').innerHTML = html;
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDER: LOG TAB
// ─────────────────────────────────────────────────────────────────────────────

function renderLog() {
  const logs    = loadLogs();
  const plan    = getPlanDays();
  const entries = [];
  for (let i = plan.length - 1; i >= 0; i--) {
    if (logs[i]) entries.push({ idx: i, plan: plan[i], log: logs[i] });
  }

  if (!entries.length) {
    document.getElementById('log-root').innerHTML = `<div class="log-empty">
      <div style="font-size:40px;margin-bottom:12px">📓</div>
      <div style="font-weight:500;margin-bottom:6px">No entries yet</div>
      <div>Mark a workout as done and add notes to start your log.</div>
    </div>`;
    return;
  }

  document.getElementById('log-root').innerHTML = entries.map(({ idx, plan: entry, log }) => {
    const feel = log.feel != null ? FEELS[log.feel] : null;
    return `<div class="log-entry" onclick="openLog(${idx})">
      <div class="log-entry-header">
        <div>
          <div class="log-entry-title">Week ${entry.w}, ${entry.day} — ${entry.type} ${feel ? feel.emoji : ''}</div>
          <div style="font-size:12px;color:var(--text3);margin-top:2px">${entry.detail.substring(0, 55)}${entry.detail.length > 55 ? '…' : ''}</div>
        </div>
        <span style="font-size:14px;color:var(--text3)">›</span>
      </div>
      ${entry.type === 'Run' && (log.dist || log.timeStr || log.paceStr) ? `<div class="log-stats">
        ${log.dist    ? `<div class="log-stat"><strong>${log.dist} km</strong></div>` : ''}
        ${log.timeStr ? `<div class="log-stat"><strong>${log.timeStr}</strong> time</div>` : ''}
        ${log.paceStr ? `<div class="log-stat"><strong>${log.paceStr}</strong> /km</div>` : ''}
      </div>` : ''}
      ${log.note ? `<div class="log-note">"${log.note}"</div>` : ''}
    </div>`;
  }).join('');
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDER: STATS TAB
// ─────────────────────────────────────────────────────────────────────────────

function renderStats() {
  const logs    = loadLogs();
  const plan    = getPlanDays();
  const runLogs = plan.map((p, i) => ({ p, i, l: logs[i] }))
    .filter(({ p, l }) => l && p.type === 'Run' && l.dist)
    .map(({ p, i, l }) => ({ ...l, idx: i, week: p.w }));

  if (!runLogs.length) {
    document.getElementById('stats-root').innerHTML = `<div class="log-empty">
      <div style="font-size:40px;margin-bottom:12px">📊</div>
      <div style="font-weight:500;margin-bottom:6px">No run data yet</div>
      <div>Log distance and time on your run days to see stats here.</div>
    </div>`;
    return;
  }

  const dists     = runLogs.map(r => r.dist);
  const paces     = runLogs.filter(r => r.paceSecs > 0).map(r => r.paceSecs);
  const times     = runLogs.filter(r => r.timeSecs > 0).map(r => r.timeSecs);
  const totalDist = dists.reduce((a, b) => a + b, 0);
  const avgPace   = paces.length ? Math.round(paces.reduce((a, b) => a + b, 0) / paces.length) : 0;
  const bestPace  = paces.length ? Math.min(...paces) : 0;
  const totalTime = times.reduce((a, b) => a + b, 0);

  const feelCounts = [0, 0, 0, 0, 0];
  Object.values(logs).forEach(l => { if (l.feel != null) feelCounts[l.feel]++; });

  const weekMap = {};
  runLogs.forEach(r => {
    if (!weekMap[r.week]) weekMap[r.week] = [];
    weekMap[r.week].push(r.dist);
  });
  const weekAvgs = [];
  for (let w = 1; w <= getActivePlan().weeks; w++) {
    if (weekMap[w]) weekAvgs.push({ w, avg: weekMap[w].reduce((a, b) => a + b, 0) / weekMap[w].length });
  }
  const maxAvg = Math.max(...weekAvgs.map(x => x.avg), 0.1);

  let html = `<div class="stats-grid">
    <div class="stat-card"><div class="stat-label">Total distance</div><div class="stat-val">${totalDist.toFixed(1)}</div><div class="stat-unit">km</div></div>
    <div class="stat-card"><div class="stat-label">Runs logged</div><div class="stat-val">${runLogs.length}</div><div class="stat-unit">runs</div></div>
    <div class="stat-card"><div class="stat-label">Avg distance</div><div class="stat-val">${(totalDist / dists.length).toFixed(1)}</div><div class="stat-unit">km / run</div></div>
    <div class="stat-card"><div class="stat-label">Longest run</div><div class="stat-val">${Math.max(...dists).toFixed(1)}</div><div class="stat-unit">km</div></div>
    ${avgPace  ? `<div class="stat-card"><div class="stat-label">Avg pace</div><div class="stat-val">${formatPace(avgPace)}</div><div class="stat-unit">min / km</div></div>` : ''}
    ${bestPace ? `<div class="stat-card"><div class="stat-label">Best pace</div><div class="stat-val">${formatPace(bestPace)}</div><div class="stat-unit">min / km</div></div>` : ''}
    ${totalTime ? `<div class="stat-card"><div class="stat-label">Total time</div><div class="stat-val">${formatTime(totalTime)}</div><div class="stat-unit">h:mm:ss</div></div>` : ''}
  </div>`;

  if (weekAvgs.length > 1) {
    html += `<div class="card"><div class="label" style="margin-bottom:4px">Avg distance by week</div><div class="pace-chart">`;
    weekAvgs.forEach(({ w, avg }) => {
      const h = Math.max(4, Math.round((avg / maxAvg) * 60));
      html += `<div class="pace-bar-wrap"><div class="pace-bar" style="height:${h}px" title="Wk ${w}: ${avg.toFixed(1)}km"></div><div class="pace-bar-label">W${w}</div></div>`;
    });
    html += `</div></div>`;
  }

  const totalFeels = feelCounts.reduce((a, b) => a + b, 0);
  if (totalFeels > 0) {
    html += `<div class="card"><div class="label" style="margin-bottom:10px">How workouts felt</div>`;
    FEELS.forEach((f, i) => {
      const pct = Math.round((feelCounts[i] / totalFeels) * 100);
      html += `<div class="zone-row">
        <div class="zone-label">${f.emoji} ${f.label}</div>
        <div class="zone-track"><div class="zone-fill" style="width:${pct}%;background:var(--green)"></div></div>
        <div class="zone-count">${feelCounts[i]}</div>
      </div>`;
    });
    html += `</div>`;
  }

  document.getElementById('stats-root').innerHTML = html;
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDER: OVERVIEW TAB
// ─────────────────────────────────────────────────────────────────────────────

let ovFilter = 'all';

function setOvFilter(f) { ovFilter = f; renderOverview(); }

function renderOverview() {
  const state     = loadState();
  const logs      = loadLogs();
  const plan      = getActivePlan();
  const planDays  = plan.days;
  const tIdx      = todayIdx();
  const startDate = getStartDate();
  const today     = new Date();

  let html = `<div class="ov-filter-row">
    ${['all', 'run', 'done', 'logged', 'upcoming'].map(f =>
      `<button class="ov-filter ${ovFilter === f ? 'active' : ''}" onclick="setOvFilter('${f}')">${f.charAt(0).toUpperCase() + f.slice(1)}</button>`
    ).join('')}
  </div>`;

  let anyVisible = false;

  for (let w = 1; w <= plan.weeks; w++) {
    const wDays = planDays.map((e, i) => ({ e, i })).filter(({ e }) => e.w === w);
    const filtered = wDays.filter(({ e, i }) => {
      if (ovFilter === 'run')      return e.type === 'Run';
      if (ovFilter === 'done')     return !!state['d' + i];
      if (ovFilter === 'logged')   return !!logs[i];
      if (ovFilter === 'upcoming') return !state['d' + i] && e.type !== 'Rest' && (tIdx < 0 || i > tIdx);
      return true;
    });
    if (!filtered.length) continue;
    anyVisible = true;

    const wTotal = wDays.filter(({ e }) => e.type !== 'Rest').length;
    const wDone  = wDays.filter(({ e, i }) => e.type !== 'Rest' && !!state['d' + i]).length;
    const wPct   = wTotal > 0 ? Math.round((wDone / wTotal) * 100) : 0;

    html += `<div class="overview-week card" style="padding:1rem 1.25rem">
      <div class="overview-week-header"><span class="ow-label">Week ${w}</span><span class="ow-pct">${wDone}/${wTotal} done${wPct === 100 ? ' ✓' : ''}</span></div>`;

    filtered.forEach(({ e, i }) => {
      const workoutDate = getWorkoutDate(startDate, i);
      const isDone  = !!state['d' + i];
      const isToday = isSameDay(workoutDate, today);
      const isRest  = e.type === 'Rest';
      const log     = logs[i];
      const tc      = TYPE_COLORS[e.type] || TYPE_COLORS.Run;

      let statusCls     = 'od-status';
      let statusContent = '';
      if (isDone)        { statusCls += ' done';  statusContent = '✓'; }
      else if (isToday)  { statusCls += ' today'; statusContent = '★'; }
      else if (isRest)   { statusCls += ' rest';  statusContent = '—'; }
      else {
        // Fix #3: use real calendar weekday initial, fall back to plan day name
        statusContent = startDate
          ? getWeekday(workoutDate).slice(0, 1)
          : e.day.slice(0, 1);
      }

      html += `<div class="overview-day" onclick="openDayDetail(${i})">
        <div class="${statusCls}">${statusContent}</div>
        <div class="od-main">
          <div class="od-title">
            <span>${startDate ? getWeekday(workoutDate) : e.day}</span>
            ${formatWorkoutDate(workoutDate) ? `<span style="font-size:11px;color:var(--text3)">${formatWorkoutDate(workoutDate)}</span>` : ''}
            <span style="font-size:11px;padding:2px 7px;border-radius:10px;background:${tc.bg};color:${tc.color};font-weight:500">${e.type}</span>
            ${isToday ? '<span style="font-size:11px;padding:2px 7px;border-radius:10px;background:var(--blue);color:#fff;font-weight:600">TODAY</span>' : ''}
          </div>
          <div class="od-detail">${e.detail}</div>
          ${log ? `<div class="od-log">
            ${log.dist    ? `<span class="od-log-stat">📍 ${log.dist} km</span>` : ''}
            ${log.timeStr ? `<span class="od-log-stat">⏱ ${log.timeStr}</span>` : ''}
            ${log.paceStr ? `<span class="od-log-stat">⚡ ${log.paceStr}/km</span>` : ''}
            ${log.feel != null ? `<span class="od-log-feel">${FEELS[log.feel].emoji}</span>` : ''}
          </div>${log.note ? `<div class="od-log-note">"${log.note.length > 60 ? log.note.slice(0, 60) + '…' : log.note}"</div>` : ''}` : ''}
        </div>
      </div>`;
    });
    html += `</div>`;
  }

  if (!anyVisible) {
    html += `<div class="log-empty"><div style="font-size:36px;margin-bottom:10px">🔍</div><div>No workouts match this filter.</div></div>`;
  }

  document.getElementById('overview-root').innerHTML = html;
}

// ─────────────────────────────────────────────────────────────────────────────
// RENDER: HELP SHEET
// ─────────────────────────────────────────────────────────────────────────────

function renderHelp() {
  const plan = getActivePlan();
  const faqs = [
    { q: 'How do I get started?',                       a: 'Go to the <b>Goals</b> tab and select a training plan (or create a new one). Then open <b>Settings ⚙️</b> and set your plan start date. Once set, your <b>Today</b> tab will show exactly what to do each day.' },
    { q: 'How do I mark a workout as done?',            a: 'On the <b>Today</b> tab, tap <b>"Mark as done"</b> after completing your workout. You can also tap any day in the <b>Plan</b> tab, or tap a dot in the week chain to toggle it directly.' },
    { q: 'How do I see the warm-up / stretches?',       a: 'Two ways: on the <b>Today</b> tab, tap any section header to expand it. Or go to <b>Plan</b>, tap any day, and the detail sheet shows the full routine for that day type.' },
    { q: 'How do I edit routines?',                     a: 'Go to <b>Settings ⚙️ → 🧘 Edit Routines</b>. Four tabs: Pre-Run, Post-Run, Recovery, Strength. Edit exercises, add/remove items and blocks, then tap Save.' },
    { q: 'Can I have a different strength workout each week?', a: 'Yes! In <b>Settings → Edit Routines → 🏋️ Strength</b>, pick the week at the top. Weeks with a custom routine show a green ✓. You can also use the <b>✨ AI Strength Generator</b> to auto-generate a full progressive program.' },
    { q: 'What is the AI Strength Generator?',          a: `Tap <b>✨ AI Strength Generator</b> on the Today tab. Enter your level, equipment, focus, and anything to avoid. AI generates a progressive ${plan.weeks}-week strength program saved per-week. Edit any week via Edit Routines.` },
    { q: 'What is the AI Goal Generator?',              a: 'Tap <b>✨ AI Goal Generator</b> in the Goals tab. Enter your goal, desired outcome, fitness level, days per week, and plan length. AI creates a full week-by-week plan you can preview and activate.' },
    { q: 'How do I edit my plan?',                      a: 'In the <b>Goals</b> tab, tap <b>✏️ Edit plan</b>. You can change the type and description for each day, and reorder days within a week using the ↑/↓ buttons. Saving converts built-in plans to custom plans.' },
    { q: 'What is the AI Run Coach debrief?',           a: 'After logging a run, open the log entry and scroll to <b>🤖 Get AI debrief</b>. AI analyses your distance, pace, feel, and recent history to give a personalised 3-4 paragraph debrief. Debriefs are cached for instant re-open.' },
    { q: 'How do I log run stats?',                     a: 'After marking a Run day done, the log sheet opens automatically. Enter distance and time — pace is auto-calculated. Access it anytime from the Today card, Plan tab day detail, or the Log tab.' },
    { q: 'What is the week chain?',                     a: 'The chain on Today shows every plan day as a dot. <b>Green</b> = done, <b>blue ring</b> = today, <b>grey</b> = rest day, <b>blue outline</b> = workout logged. Tap any dot to toggle done/undone.' },
    { q: 'Can I build my own workout plan?',            a: 'Yes! Go to <b>Goals → ＋ Add a new goal → 🛠️ Build My Own Plan</b>. Set any workout type (Strength, Yoga, Cycling, HIIT, etc.) and a description for each day, week by week.' },
    { q: 'Can I have multiple goals?',                  a: 'Yes — add as many as you like. Only one is <i>active</i> at a time (shown on Today). Switch by tapping any goal card. Progress is tracked separately.' },
    { q: 'How do I add Spotify playlists?',             a: 'Open <b>Settings ⚙️</b> and paste your Spotify playlist links for Easy, Steady, and Tempo intensities. An "Open in Spotify" button then appears on your Today card.' },
    { q: 'How do I change my plan start date?',         a: 'Tap <b>⚙️ Settings</b>, update "Plan start date", and tap Save. This shifts all workout days — logged data stays intact.' },
    { q: 'Will I lose my data if I clear my browser?',  a: 'All data is stored locally. Back it up via <b>Settings ⚙️ → Export backup</b> — downloads a .json file. Restore anytime via <b>Import backup</b>.' },
    { q: 'How do I install this as an app?',            a: 'iOS: Safari → Share → "Add to Home Screen". Android: Chrome → three-dot menu → "Add to Home Screen" or "Install app". Works offline once installed.' },
    { q: 'How do I reset my progress?',                 a: 'Go to <b>Settings ⚙️</b> → bottom → <b>"Reset current plan progress…"</b>. Clears completed days and logs for the active goal only. Export a backup first — this cannot be undone.' },
    { q: 'How do I change the app theme?',              a: 'Open <b>Settings ⚙️</b> and scroll to the <b>🎨 Appearance</b> section at the top. Choose from Default, Rose & Serenity, Rose Dark, Light, or Dark.' },
  ];

  const legendItems = [
    { bg: 'var(--green)',  color: '#fff',            symbol: '✓', label: 'Completed workout' },
    { bg: 'transparent',  color: 'var(--blue-dark)', symbol: '★', label: 'Today', extra: 'border:2px solid var(--blue)' },
    { bg: 'var(--bg2)',   color: 'var(--text3)',     symbol: '·', label: 'Rest day' },
    { bg: 'transparent',  color: 'var(--text3)',     symbol: 'M', label: 'Upcoming day (weekday letter)', extra: 'border:1.5px solid var(--border2)' },
    { bg: 'var(--green)', color: '#fff',             symbol: '✓', label: 'Done + workout logged', extra: 'box-shadow:0 0 0 2.5px var(--blue)' },
  ];

  const html = `
    <div class="help-section">
      <div class="help-section-title">Quick Start</div>
      <div class="help-tip"><div class="help-tip-icon">1️⃣</div><div class="help-tip-text"><b>Pick a goal</b> — go to the Goals tab and select a training plan (or build your own).</div></div>
      <div class="help-tip"><div class="help-tip-icon">2️⃣</div><div class="help-tip-text"><b>Set your start date</b> — tap ⚙️ Settings and enter when your Week 1 begins.</div></div>
      <div class="help-tip"><div class="help-tip-icon">3️⃣</div><div class="help-tip-text"><b>Check Today daily</b> — see your workout, mark it done, and log your stats.</div></div>
      <div class="help-tip"><div class="help-tip-icon">4️⃣</div><div class="help-tip-text"><b>Track your chain</b> — keep your streak alive and watch your progress grow.</div></div>
    </div>
    <div class="help-section">
      <div class="help-section-title">Week Chain Legend</div>
      <div class="card" style="padding:0.75rem 1.25rem">
        ${legendItems.map(({ bg, color, symbol, label, extra }) => `
          <div class="legend-row">
            <div class="legend-dot" style="background:${bg};color:${color};${extra || ''}">${symbol}</div>
            <span>${label}</span>
          </div>`).join('')}
      </div>
    </div>
    <div class="help-section">
      <div class="help-section-title">FAQs</div>
      <div class="card" style="padding:0 1.25rem">
        ${faqs.map((faq, i) => `
          <div class="faq-item">
            <button class="faq-q" id="faq-btn-${i}" onclick="toggleFaq(${i})">
              <span>${faq.q}</span><span class="faq-arrow">›</span>
            </button>
            <div class="faq-a" id="faq-a-${i}">${faq.a}</div>
          </div>`).join('')}
      </div>
    </div>
    <div class="help-section">
      <div class="help-section-title">About</div>
      <div class="card">
        <div style="font-size:13px;color:var(--text2);line-height:1.6">
          This tracker runs entirely in your browser — no account, no server, no ads. All your data lives on your device via local storage. Use the Export backup feature regularly to keep a copy safe.<br><br>
          Built for runners and fitness enthusiasts who want a simple, focused tool to stay consistent.
        </div>
      </div>
    </div>`;

  document.getElementById('help-root').innerHTML = html;
}

function toggleFaq(i) {
  const btn = document.getElementById('faq-btn-' + i);
  const ans = document.getElementById('faq-a-' + i);
  const isOpen = btn.classList.contains('open');
  document.querySelectorAll('.faq-q').forEach(b => b.classList.remove('open'));
  document.querySelectorAll('.faq-a').forEach(a => a.classList.remove('open'));
  if (!isOpen) { btn.classList.add('open'); ans.classList.add('open'); }
}
