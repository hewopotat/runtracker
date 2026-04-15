'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// STORAGE MODULE
// Centralised typed access to localStorage. All keys prefixed with 'rp_'.
// ─────────────────────────────────────────────────────────────────────────────

const Storage = {
  _parse(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },

  _set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  },

  _remove(key) {
    localStorage.removeItem(key);
  },

  // ── Goals ──────────────────────────────────────────────────────────────────

  getGoalsMeta()    { return this._parse('rp_goals', null); },
  setGoalsMeta(v)   { this._set('rp_goals', v); },

  // ── Per-goal state & logs ─────────────────────────────────────────────────

  getState(goalId)      { return this._parse(`rp_state_${goalId}`, {}); },
  setState(goalId, v)   { this._set(`rp_state_${goalId}`, v); },
  getLogs(goalId)       { return this._parse(`rp_logs_${goalId}`, {}); },
  setLogs(goalId, v)    { this._set(`rp_logs_${goalId}`, v); },

  removeGoalData(goalId) {
    ['state', 'logs', 'custom_plan'].forEach(k => this._remove(`rp_${k}_${goalId}`));
  },

  // ── Custom plans ──────────────────────────────────────────────────────────

  getCustomPlan(goalId)    { return this._parse(`rp_custom_plan_${goalId}`, null); },
  setCustomPlan(goalId, v) { this._set(`rp_custom_plan_${goalId}`, v); },

  // ── Playlists ─────────────────────────────────────────────────────────────

  getPlaylists()  { return this._parse('rp_pl', null); },
  setPlaylists(v) { this._set('rp_pl', v); },

  // ── Routines (non-strength, global) ───────────────────────────────────────

  getRoutines()   { return this._parse('rp_routines', null); },
  setRoutines(v)  { this._set('rp_routines', v); },

  // ── Per-week strength routines ────────────────────────────────────────────

  getStrengthWeek(w)    { return this._parse(`rp_strength_w${w}`, null); },
  setStrengthWeek(w, v) { this._set(`rp_strength_w${w}`, v); },
  hasStrengthWeek(w)    { return localStorage.getItem(`rp_strength_w${w}`) !== null; },
  removeStrengthWeek(w) { this._remove(`rp_strength_w${w}`); },

  // ── AI debrief cache per workout index ────────────────────────────────────

  getDebrief(goalId, idx)     { return this._parse(`rp_debrief_${goalId}_${idx}`, null); },
  setDebrief(goalId, idx, v)  { this._set(`rp_debrief_${goalId}_${idx}`, v); },

  // ── Backup / restore ──────────────────────────────────────────────────────

  exportAll() {
    const backup = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith('rp_')) backup[k] = localStorage.getItem(k);
    }
    return backup;
  },

  importAll(data) {
    Object.entries(data)
      .filter(([k]) => k.startsWith('rp_'))
      .forEach(([k, v]) => localStorage.setItem(k, v));
  },
};
