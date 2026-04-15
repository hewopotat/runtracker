'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// SETTINGS LISTENERS
// ─────────────────────────────────────────────────────────────────────────────

document.getElementById('btn-settings').addEventListener('click', () => {
  const goal = getActiveGoal();
  const pl   = Storage.getPlaylists() || {};
  document.getElementById('pl-easy').value   = pl.Easy   || '';
  document.getElementById('pl-steady').value = pl.Steady || '';
  document.getElementById('pl-tempo').value  = pl.Tempo  || '';
  if (goal.startDate) document.getElementById('sd-settings').value = goal.startDate;
  const keyEl = document.getElementById('hf-token');
  if (keyEl) keyEl.value = localStorage.getItem('rp_hf_key') || '';
  // Render theme grid
  const themeContainer = document.getElementById('theme-grid');
  if (themeContainer) renderThemeGrid(themeContainer);
  Sheets.open('settings');
});

document.getElementById('btn-save-playlists').addEventListener('click', () => {
  Storage.setPlaylists({
    Easy:   document.getElementById('pl-easy').value.trim(),
    Steady: document.getElementById('pl-steady').value.trim(),
    Tempo:  document.getElementById('pl-tempo').value.trim(),
  });
  Sheets.close('settings');
  render();
});

document.getElementById('btn-save-hftoken').addEventListener('click', () => {
  const t = (document.getElementById('hf-token').value || '').trim();
  if (t) localStorage.setItem('rp_hf_key', t);
  else localStorage.removeItem('rp_hf_key');
  const saved = document.getElementById('hftoken-saved');
  if (saved) { saved.style.display = 'inline'; setTimeout(() => { saved.style.display = 'none'; }, 2000); }
});

document.getElementById('btn-save-startdate').addEventListener('click', () => {
  const v = document.getElementById('sd-settings').value;
  if (!v) return;
  const meta = getOrInitGoalsMeta();
  const goal = meta.goals.find(g => g.id === meta.activeGoalId);
  if (goal) { goal.startDate = v; Storage.setGoalsMeta(meta); }
  Sheets.close('settings');
  render();
});

document.getElementById('btn-open-routines').addEventListener('click', () => {
  Sheets.close('settings');
  openRoutines();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  if (!confirm('Reset all progress for this goal? This cannot be undone.')) return;
  Storage.removeGoalData(getActiveGoal().id);
  Sheets.close('settings');
  render();
});

// ── Backup / restore ──────────────────────────────────────────────────────

document.getElementById('btn-export').addEventListener('click', () => {
  const json = JSON.stringify(Storage.exportAll(), null, 2);
  const a = Object.assign(document.createElement('a'), {
    href:     URL.createObjectURL(new Blob([json], { type: 'application/json' })),
    download: `running-tracker-backup-${new Date().toISOString().split('T')[0]}.json`,
  });
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById('btn-import-trigger').addEventListener('click', () =>
  document.getElementById('import-file').click());

document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const backup = JSON.parse(ev.target.result);
      const keys   = Object.keys(backup).filter(k => k.startsWith('rp_'));
      if (!keys.length) { alert('Not a valid backup file.'); return; }
      if (!confirm(`Import backup? This will overwrite your current data (${keys.length} keys).`)) return;
      Storage.importAll(backup);
      Sheets.close('settings');
      render();
      alert('✅ Backup restored successfully!');
    } catch {
      alert('Could not read backup file.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

document.getElementById('btn-help').addEventListener('click', () => {
  renderHelp();
  Sheets.open('help');
});

// ─────────────────────────────────────────────────────────────────────────────
// BOOT
// ─────────────────────────────────────────────────────────────────────────────

render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

function updateOnline() {
  document.getElementById('offline-badge').classList.toggle('show', !navigator.onLine);
}
window.addEventListener('online',  updateOnline);
window.addEventListener('offline', updateOnline);
updateOnline();

// PWA install banner
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (!localStorage.getItem('installDismissed')) {
    document.getElementById('install-banner').classList.add('show');
  }
});

document.getElementById('install-btn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('install-banner').classList.remove('show');
});

document.getElementById('dismiss-banner').addEventListener('click', () => {
  document.getElementById('install-banner').classList.remove('show');
  localStorage.setItem('installDismissed', '1');
});

window.addEventListener('appinstalled', () =>
  document.getElementById('install-banner').classList.remove('show'));
