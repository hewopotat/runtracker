'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// ROUTINE HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function loadRoutines() {
  return Storage.getRoutines() || JSON.parse(JSON.stringify(DEFAULT_ROUTINES));
}

function loadStrengthForWeek(w) {
  for (let ww = w; ww >= 1; ww--) {
    const r = Storage.getStrengthWeek(ww);
    if (r) return r;
  }
  return JSON.parse(JSON.stringify(DEFAULT_STRENGTH));
}

function strengthSourceWeek(w) {
  for (let ww = w; ww >= 1; ww--) {
    if (Storage.hasStrengthWeek(ww)) return ww;
  }
  return null;
}

function toggleRoutineSection(key) {
  const body = document.getElementById('rt-body-' + key);
  const btn  = document.getElementById('rt-btn-' + key);
  if (!body || !btn) return;
  const isOpen = body.classList.contains('open');
  document.querySelectorAll('.routine-body').forEach(b => b.classList.remove('open'));
  document.querySelectorAll('.routine-toggle').forEach(b => b.classList.remove('open'));
  if (!isOpen) { body.classList.add('open'); btn.classList.add('open'); }
}

function renderRoutineBlock(r, editCallback) {
  if (!r) return '';
  return `
    ${r.tip ? `<div style="font-size:12px;color:var(--green);margin-bottom:8px;line-height:1.4">👉 ${r.tip}</div>` : ''}
    ${r.blocks.map(b => `
      <div class="routine-block">
        <div class="routine-block-title">${b.title}</div>
        ${b.items.map(item => `<div class="routine-item"><div class="routine-item-dot"></div><span>${item}</span></div>`).join('')}
      </div>`).join('')}
    <button class="routine-edit-btn" onclick="${editCallback}">✏️ Edit this routine</button>`;
}

function buildRoutineHTML(type, week) {
  const routines = loadRoutines();
  let html = '<div class="routine-section">';

  if (type === 'Strength') {
    const r   = loadStrengthForWeek(week || 1);
    const src = strengthSourceWeek(week || 1);
    const isCustom = Storage.hasStrengthWeek(week || 1);
    const badge = isCustom
      ? `<span style="font-size:10px;background:var(--green-bg);color:var(--green);border-radius:8px;padding:1px 7px;margin-left:6px;font-weight:600">Week ${week}</span>`
      : src
        ? `<span style="font-size:10px;background:var(--bg3);color:var(--text3);border-radius:8px;padding:1px 7px;margin-left:6px">from Wk ${src}</span>`
        : `<span style="font-size:10px;background:var(--bg3);color:var(--text3);border-radius:8px;padding:1px 7px;margin-left:6px">default</span>`;

    html += `
      <div style="margin-bottom:10px">
        <button class="routine-toggle" id="rt-btn-strength" onclick="toggleRoutineSection('strength')">
          <span>${r.label}${badge}</span><span class="rt-arrow">›</span>
        </button>
        <div class="routine-body" id="rt-body-strength">
          ${renderRoutineBlock(r, `openRoutines('strength',${week || 1})`)}
        </div>
      </div>`;
  } else {
    (TYPE_ROUTINE_MAP[type] || []).forEach(key => {
      const r = routines[key]; if (!r) return;
      html += `
        <div style="margin-bottom:10px">
          <button class="routine-toggle" id="rt-btn-${key}" onclick="toggleRoutineSection('${key}')">
            <span>${r.label}</span><span class="rt-arrow">›</span>
          </button>
          <div class="routine-body" id="rt-body-${key}">
            ${renderRoutineBlock(r, `openRoutines('${key}')`)}
          </div>
        </div>`;
    });
  }

  html += '</div>';
  return html;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTINES EDITOR
// ─────────────────────────────────────────────────────────────────────────────

const RE_TABS = [
  { key: 'preRun',   label: '🏃‍♀️ Pre-Run' },
  { key: 'postRun',  label: '🧘 Post-Run' },
  { key: 'recovery', label: '💜 Recovery' },
  { key: 'strength', label: '🏋️ Strength' },
];

let reCurrentTab   = 'preRun';
let reStrengthWeek = 1;
let reData         = null;
let reStrengthData = {};

function openRoutines(tab, week) {
  reData = loadRoutines();
  reStrengthData = {};
  reCurrentTab = tab || 'preRun';
  if (week) reStrengthWeek = week;

  const totalWeeks = getActivePlan().weeks || 12;
  for (let w = 1; w <= totalWeeks; w++) {
    const r = Storage.getStrengthWeek(w);
    if (r) reStrengthData[w] = r;
  }
  if (reCurrentTab === 'strength' && !reStrengthData[reStrengthWeek]) {
    reStrengthData[reStrengthWeek] = JSON.parse(JSON.stringify(loadStrengthForWeek(reStrengthWeek)));
  }

  renderRoutineEditor();
  Sheets.open('routines');
}

function renderRoutineEditor() {
  const totalWeeks = getActivePlan().weeks || 12;

  document.getElementById('re-tab-row').innerHTML = RE_TABS.map(t =>
    `<button class="re-tab ${t.key === reCurrentTab ? 'active' : ''}" onclick="reSetTab('${t.key}')">${t.label}</button>`
  ).join('');

  let html = '';

  if (reCurrentTab === 'strength') {
    html += `
      <div style="margin-bottom:1rem">
        <div class="re-block-label" style="margin-bottom:8px">Which week are you editing?</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">`;

    for (let w = 1; w <= totalWeeks; w++) {
      const isCustom = !!(reStrengthData[w] || Storage.hasStrengthWeek(w));
      const isActive = w === reStrengthWeek;
      html += `<button onclick="reSetStrengthWeek(${w})"
        style="padding:5px 12px;border-radius:20px;border:1.5px solid ${isActive ? 'var(--green)' : 'var(--border2)'};
               background:${isActive ? 'var(--green)' : isCustom ? 'var(--green-bg)' : 'var(--bg2)'};
               color:${isActive ? '#fff' : isCustom ? 'var(--green)' : 'var(--text2)'};
               font-size:12px;font-weight:${isActive ? 700 : 500};cursor:pointer;font-family:inherit">
        Wk ${w}${isCustom && !isActive ? ' ✓' : ''}</button>`;
    }
    html += `</div>`;

    if (!reStrengthData[reStrengthWeek]) {
      const src = strengthSourceWeek(reStrengthWeek);
      html += `<div style="font-size:12px;color:var(--text3);margin-bottom:10px;background:var(--bg2);border-radius:6px;padding:8px 10px;line-height:1.5">
        ✨ No custom routine for Week ${reStrengthWeek} yet — editing a copy from <b>${src ? 'Week ' + src : 'the default template'}</b>. Save to make it permanent.
      </div>`;
      reStrengthData[reStrengthWeek] = JSON.parse(JSON.stringify(loadStrengthForWeek(reStrengthWeek)));
    }
    html += `</div>`;
    html += _reRenderRoutineFields(reStrengthData[reStrengthWeek]);

    if (Storage.hasStrengthWeek(reStrengthWeek)) {
      html += `<button class="del-btn" style="margin-top:10px" onclick="reDeleteStrengthWeek(${reStrengthWeek})">🗑 Reset Week ${reStrengthWeek} to inherited routine</button>`;
    }
  } else {
    const r = reData[reCurrentTab];
    if (r) html += _reRenderRoutineFields(r);
  }

  document.getElementById('re-editor-body').innerHTML = html;
}

function _reRenderRoutineFields(r) {
  let html = `
    <div class="re-block">
      <div class="re-block-label" style="margin-bottom:6px">Section title</div>
      <input class="re-item-input" type="text" id="re-label" value="${r.label.replace(/"/g, '&quot;')}" placeholder="Section title" style="margin-bottom:10px" />
      <div class="re-block-label" style="margin-bottom:6px">Tip / subtitle</div>
      <input class="re-item-input" type="text" id="re-tip" value="${(r.tip || '').replace(/"/g, '&quot;')}" placeholder="Optional tip" />
    </div>`;

  r.blocks.forEach((block, bIdx) => {
    html += `<div class="re-block">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <input class="re-item-input" type="text" id="re-btitle-${bIdx}" value="${block.title.replace(/"/g, '&quot;')}" placeholder="Block heading" style="font-weight:600" />
        ${r.blocks.length > 1 ? `<button class="re-rm-btn" onclick="reRemoveBlock(${bIdx})" title="Remove">✕</button>` : ''}
      </div>`;
    block.items.forEach((item, iIdx) => {
      html += `<div class="re-item-row">
        <input class="re-item-input" type="text" value="${item.replace(/"/g, '&quot;')}" id="re-inp-${bIdx}-${iIdx}" placeholder="Exercise or instruction" />
        <button class="re-rm-btn" onclick="reRemoveItem(${bIdx},${iIdx})" title="Remove">✕</button>
      </div>`;
    });
    html += `<button class="re-add-btn" onclick="reAddItem(${bIdx})">+ Add item</button></div>`;
  });

  html += `<button class="re-add-btn" style="width:100%;margin-top:6px;background:var(--bg2)" onclick="reAddBlock()">+ Add block</button>`;
  return html;
}

function reSetTab(key) { _reCollectCurrent(); reCurrentTab = key; renderRoutineEditor(); }

function reSetStrengthWeek(w) {
  _reCollectCurrent();
  reStrengthWeek = w;
  if (!reStrengthData[w]) reStrengthData[w] = JSON.parse(JSON.stringify(loadStrengthForWeek(w)));
  renderRoutineEditor();
}

function _reCollectCurrent() {
  const labelEl = document.getElementById('re-label');
  const tipEl   = document.getElementById('re-tip');
  const r = reCurrentTab === 'strength' ? reStrengthData[reStrengthWeek] : reData[reCurrentTab];
  if (!r) return;
  if (labelEl) r.label = labelEl.value.trim() || r.label;
  if (tipEl)   r.tip   = tipEl.value.trim();
  r.blocks.forEach((block, bIdx) => {
    const btEl = document.getElementById('re-btitle-' + bIdx);
    if (btEl) block.title = btEl.value.trim() || block.title;
    block.items = block.items.map((_, iIdx) => {
      const inp = document.getElementById(`re-inp-${bIdx}-${iIdx}`);
      return inp ? inp.value.trim() : '';
    }).filter(Boolean);
  });
}

function _reGetCurrentRoutine() {
  return reCurrentTab === 'strength' ? reStrengthData[reStrengthWeek] : reData[reCurrentTab];
}

function reAddItem(bIdx) {
  _reCollectCurrent();
  _reGetCurrentRoutine().blocks[bIdx].items.push('');
  renderRoutineEditor();
  setTimeout(() => {
    const items = _reGetCurrentRoutine().blocks[bIdx].items;
    document.getElementById(`re-inp-${bIdx}-${items.length - 1}`)?.focus();
  }, 50);
}

function reRemoveItem(bIdx, iIdx) {
  _reCollectCurrent();
  const items = _reGetCurrentRoutine().blocks[bIdx].items;
  if (items.length <= 1) { alert('Keep at least one item per block.'); return; }
  items.splice(iIdx, 1);
  renderRoutineEditor();
}

function reAddBlock() {
  _reCollectCurrent();
  _reGetCurrentRoutine().blocks.push({ title: 'New Block', items: [''] });
  renderRoutineEditor();
}

function reRemoveBlock(bIdx) {
  _reCollectCurrent();
  const blocks = _reGetCurrentRoutine().blocks;
  if (blocks.length <= 1) { alert('Keep at least one block.'); return; }
  blocks.splice(bIdx, 1);
  renderRoutineEditor();
}

function reDeleteStrengthWeek(w) {
  if (!confirm(`Reset Week ${w} to its inherited routine? Custom version will be deleted.`)) return;
  Storage.removeStrengthWeek(w);
  delete reStrengthData[w];
  renderRoutineEditor();
}

document.getElementById('btn-save-routines').addEventListener('click', () => {
  _reCollectCurrent();
  Storage.setRoutines(reData);
  Object.entries(reStrengthData).forEach(([w, data]) => Storage.setStrengthWeek(Number(w), data));
  Sheets.close('routines');
  render();
});
