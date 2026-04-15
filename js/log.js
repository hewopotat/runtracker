'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// LOG SHEET
// ─────────────────────────────────────────────────────────────────────────────

let logOpenIdx   = null;
let selectedFeel = null;

function openLog(idx) {
  logOpenIdx   = idx;
  const entry    = getPlanDays()[idx];
  const existing = loadLogs()[idx] || {};
  const isRun    = entry.type === 'Run';

  document.getElementById('log-sheet-title').textContent = `Week ${entry.w}, ${entry.day} — ${entry.type}`;
  selectedFeel = existing.feel ?? null;

  let body = '';

  if (isRun) {
    body += `
      <div class="field-row">
        <div class="field">
          <label>Distance (km)</label>
          <input type="number" id="log-dist" step="0.1" min="0" placeholder="e.g. 3.5" value="${existing.dist || ''}" />
        </div>
        <div class="field">
          <label>Time (mm:ss)</label>
          <input type="text" id="log-time" placeholder="e.g. 22:30" value="${existing.timeStr || ''}" />
        </div>
      </div>
      <div class="field">
        <label>Pace (min/km)</label>
        <input type="text" id="log-pace" placeholder="auto-calculated or enter manually" value="${existing.paceStr || ''}" />
      </div>`;
  }

  body += `<div class="field"><label>How did it feel?</label><div class="feel-grid">`;
  FEELS.forEach((f, i) => {
    body += `<div>
      <div class="feel-btn ${selectedFeel === i ? 'selected' : ''}" onclick="selectFeel(${i})" id="feel-${i}">${f.emoji}</div>
      <div class="feel-label">${f.label}</div>
    </div>`;
  });
  body += `</div></div>
  <div class="field">
    <label>Notes / Reflection</label>
    <textarea id="log-note" placeholder="How did it go? What felt good?">${existing.note || ''}</textarea>
  </div>
  <button class="save-btn" id="btn-save-log">Save log</button>`;

  if (Object.keys(existing).length > 0) {
    body += `<button class="del-btn" id="btn-delete-log">Delete this log entry</button>`;
  }

  // AI debrief (run days only, after marking done)
  const state = loadState();
  if (isRun && state['d' + idx]) {
    const cached = Storage.getDebrief(getActiveGoal().id, idx);
    body += `
      <hr style="border:none;border-top:0.5px solid var(--border);margin:1rem 0" />
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <div class="label" style="margin-bottom:0">AI Run Coach</div>
      </div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:8px">Get a personalised debrief based on your stats.</div>
      <button class="ai-btn" id="debrief-btn" onclick="generateDebrief(${idx})">${cached ? '🤖 View debrief' : '🤖 Get AI debrief'}</button>
      <div id="debrief-container"></div>`;
  }

  document.getElementById('log-sheet-body').innerHTML = body;
  Sheets.open('log');

  if (isRun) {
    const autoPace = () => {
      const dist = parseFloat(document.getElementById('log-dist').value);
      const secs = parseTime(document.getElementById('log-time').value);
      if (dist > 0 && secs > 0) {
        document.getElementById('log-pace').value = formatPace(Math.round(secs / dist));
      }
    };
    document.getElementById('log-dist').addEventListener('input', autoPace);
    document.getElementById('log-time').addEventListener('input', autoPace);
  }

  document.getElementById('btn-save-log').addEventListener('click', () => {
    const logs = loadLogs();
    const log  = {};

    if (isRun) {
      const dist    = parseFloat(document.getElementById('log-dist').value);
      const timeStr = document.getElementById('log-time').value.trim();
      const paceStr = document.getElementById('log-pace').value.trim();
      if (dist > 0) log.dist = dist;
      if (timeStr)  { log.timeStr  = timeStr;  log.timeSecs  = parseTime(timeStr); }
      if (paceStr)  { log.paceStr  = paceStr;  log.paceSecs  = parsePace(paceStr); }
    }

    if (selectedFeel !== null) log.feel = selectedFeel;
    const note = document.getElementById('log-note').value.trim();
    if (note) log.note = note;

    if (Object.keys(log).length > 0) { logs[logOpenIdx] = log; saveLogs(logs); }
    Sheets.close('log');
    render();
    if (currentTab === 'log')      renderLog();
    if (currentTab === 'stats')    renderStats();
    if (currentTab === 'overview') renderOverview();
  });

  document.getElementById('btn-delete-log')?.addEventListener('click', () => {
    if (!confirm('Delete this log entry?')) return;
    const logs = loadLogs();
    delete logs[logOpenIdx];
    saveLogs(logs);
    Sheets.close('log');
    render();
    if (currentTab === 'log')      renderLog();
    if (currentTab === 'overview') renderOverview();
  });
}

function selectFeel(i) {
  selectedFeel = (selectedFeel === i) ? null : i;
  FEELS.forEach((_, j) => document.getElementById('feel-' + j)?.classList.toggle('selected', j === selectedFeel));
}

// ─────────────────────────────────────────────────────────────────────────────
// DAY DETAIL SHEET
// ─────────────────────────────────────────────────────────────────────────────

function openDayDetail(idx) {
  const plan  = getActivePlan();
  const e     = plan.days[idx]; if (!e) return;
  const state = loadState();
  const log   = loadLogs()[idx];
  const isDone = !!state['d' + idx];
  const isRest = e.type === 'Rest';
  const tc     = TYPE_COLORS[e.type] || TYPE_COLORS.Run;

  document.getElementById('dd-title').textContent = `Week ${e.w}, ${e.day} — ${e.type}`;

  let html = `
    <span style="display:inline-block;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:500;background:${tc.bg};color:${tc.color};margin-bottom:10px">${e.type}</span>
    <div style="font-size:15px;font-weight:500;margin-bottom:6px">${e.type === 'Run' ? 'Run day' : e.type === 'Rest' ? 'Rest day' : e.type}</div>
    <div style="font-size:14px;color:var(--text2);line-height:1.6;margin-bottom:14px">${e.detail}</div>`;

  if (!isRest) html += buildRoutineHTML(e.type, e.w);

  html += `<div style="margin-top:16px">
    <button class="done-btn ${isDone ? 'completed' : ''}" id="dd-toggle-btn">
      ${isDone
        ? (isRest ? '✓ Rest day marked' : '✓ Done — great work!')
        : (isRest ? 'Mark rest day complete' : 'Mark as done')}
    </button>`;

  if (isDone && !isRest) {
    html += `<button class="txt-btn" id="dd-log-btn" style="display:block;padding-left:0;margin-top:6px">
      ${log ? '✏️ Edit log entry' : '📝 Add notes & stats'}
    </button>`;
  }

  if (log) {
    html += `<div style="margin-top:12px;padding:10px 12px;background:var(--blue-bg);border-radius:8px;font-size:13px">`;
    if (log.dist || log.timeStr || log.paceStr) {
      html += `<div style="display:flex;gap:14px;margin-bottom:4px;flex-wrap:wrap">`;
      if (log.dist)    html += `<span>📍 <strong>${log.dist} km</strong></span>`;
      if (log.timeStr) html += `<span>⏱ <strong>${log.timeStr}</strong></span>`;
      if (log.paceStr) html += `<span>⚡ <strong>${log.paceStr}/km</strong></span>`;
      html += `</div>`;
    }
    if (log.feel != null) html += `<div style="margin-bottom:3px">${FEELS[log.feel].emoji} ${FEELS[log.feel].label}</div>`;
    if (log.note)         html += `<div style="color:var(--text2);font-style:italic">"${log.note}"</div>`;
    html += `</div>`;
  }
  html += `</div>`;

  document.getElementById('dd-body').innerHTML = html;
  Sheets.open('daydetail');

  document.getElementById('dd-toggle-btn').addEventListener('click', () => {
    toggle(idx);
    Sheets.close('daydetail');
    if (currentTab === 'overview') renderOverview();
  });
  document.getElementById('dd-log-btn')?.addEventListener('click', () => {
    Sheets.close('daydetail');
    openLog(idx);
  });
}
