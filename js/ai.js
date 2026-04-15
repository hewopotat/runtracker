'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// HUGGING FACE API HELPERS
// ─────────────────────────────────────────────────────────────────────────────

async function hfCall(messages, maxTokens) {
  const token = localStorage.getItem('rp_hf_key') || '';
  if (!token) throw new Error('NO_TOKEN');
  const res = await fetch('https://router.huggingface.co/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({
      model: 'meta-llama/Llama-3.1-8B-Instruct',
      max_tokens: maxTokens || 1000,
      messages,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error('HF ' + res.status + ': ' + errText.slice(0, 200));
  }
  const data = await res.json();
  if (data.error) throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
  return data.choices?.[0]?.message?.content || '';
}

function extractJSON(raw) {
  raw = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  try { return JSON.parse(raw); } catch {}
  const start = raw.indexOf('{');
  const end   = raw.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try { return JSON.parse(raw.slice(start, end + 1)); } catch {}
  }
  throw new Error('Could not parse AI response. Try again.');
}

function aiErrorHTML(title, msg) {
  return '<div style="background:var(--bg2);border:1.5px solid var(--purple);border-radius:12px;padding:1rem 1.25rem;margin-top:12px">'
       + '<div style="font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--purple-dark);margin-bottom:8px">' + title + '</div>'
       + '<div style="font-size:13px;color:var(--text);line-height:1.6">' + msg + '</div>'
       + '</div>';
}

// ─────────────────────────────────────────────────────────────────────────────
// AI FEATURE: DAILY MOTIVATIONAL MESSAGE
// ─────────────────────────────────────────────────────────────────────────────

async function loadMotivationalMessage(entry, done, streak, pct) {
  const el = document.getElementById('motiv-msg');
  if (!el) return;

  const today    = new Date().toDateString();
  const cacheKey = 'rp_motiv_' + today;
  const cached   = localStorage.getItem(cacheKey);
  if (cached) { el.textContent = cached; return; }

  const token = localStorage.getItem('rp_hf_key') || '';
  if (!token) {
    el.textContent = '💪 Every step counts. Lace up and go!';
    return;
  }

  const workoutType = entry ? entry.type : 'Rest';
  const dayOfWeek   = new Date().toLocaleDateString(undefined, { weekday: 'long' });
  const prompt = 'Write a single short motivational message (max 18 words) for a runner on a '
    + workoutType + ' day (' + dayOfWeek + '). '
    + (done ? 'They already completed today\'s workout — celebrate it! ' : '')
    + (streak > 2 ? 'They are on a ' + streak + '-day streak — mention it! ' : '')
    + (pct > 80 ? 'They are almost done with their plan — hype them up! ' : '')
    + 'Be warm, specific, and energetic. No hashtags. No quotes. Just the message.';

  try {
    const raw = await hfCall([{ role: 'user', content: prompt }], 60);
    const msg = raw.replace(/^["\']+|["\']+$/g, '').trim();
    if (msg && msg.length > 5) {
      localStorage.setItem(cacheKey, msg);
      if (el) el.textContent = msg;
    }
  } catch {
    el.textContent = '💪 Every step counts. Lace up and go!';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI FEATURE: POST-RUN DEBRIEF COACH
// ─────────────────────────────────────────────────────────────────────────────

async function generateDebrief(idx) {
  const goal     = getActiveGoal();
  const planDays = getPlanDays();
  const entry    = planDays[idx];
  const log      = loadLogs()[idx] || {};
  const btn      = document.getElementById('debrief-btn');
  const container = document.getElementById('debrief-container');
  if (!btn || !container) return;

  const cached = Storage.getDebrief(goal.id, idx);
  if (cached) { _renderDebriefCard(container, cached, true); return; }

  btn.disabled    = true;
  btn.textContent = '⏳ Generating…';
  container.innerHTML = `<div class="ai-response-card"><div class="ai-header">🤖 AI Coach</div><div class="ai-streaming">Analysing your run…</div></div>`;

  const feelLabel  = log.feel != null ? FEELS[log.feel].label : null;
  const recentLogs = [];
  for (let i = Math.max(0, idx - 5); i < idx; i++) {
    const l = loadLogs()[i];
    const p = planDays[i];
    if (l && p.type === 'Run') {
      recentLogs.push(`Week ${p.w} ${p.day}: ${l.dist ? l.dist + 'km' : ''} ${l.paceStr ? l.paceStr + '/km' : ''} feeling ${l.feel != null ? FEELS[l.feel].label : 'unrated'}`);
    }
  }

  const prompt = `You are a warm, encouraging running coach giving a personal post-run debrief to a runner. Be conversational and specific — use their actual stats. Keep it to 3-4 short paragraphs max.

Runner context:
- Plan: ${goal.name} (${getActivePlan().name})
- Today: Week ${entry.w}, ${entry.day} — ${entry.detail}
- Stats logged: ${log.dist ? log.dist + 'km' : 'no distance'}${log.timeStr ? ', ' + log.timeStr : ''}${log.paceStr ? ' at ' + log.paceStr + '/km pace' : ''}
- How they felt: ${feelLabel || 'not rated'}
- Notes: ${log.note || 'none'}
${recentLogs.length ? `- Recent runs: ${recentLogs.join(' | ')}` : ''}

Give them: (1) a specific observation about today's run based on their data, (2) one thing they did well or something encouraging, (3) one practical tip for their next session. Be real and direct, not generic. No bullet points — just natural coach-speak.`;

  if (!localStorage.getItem('rp_hf_key')) {
    container.innerHTML = aiErrorHTML('🤖 AI Coach', 'No Hugging Face token found. Add it in ⚙️ Settings.');
    if (btn) { btn.disabled = false; btn.textContent = '🤖 Get AI debrief'; }
    return;
  }
  try {
    const text = await hfCall([{ role: 'user', content: prompt }], 1000);
    Storage.setDebrief(goal.id, idx, text);
    _renderDebriefCard(container, text, false);
  } catch (err) {
    container.innerHTML = aiErrorHTML('🤖 AI Coach', err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🤖 Re-generate debrief'; }
  }
}

function _renderDebriefCard(container, text, isCached) {
  container.innerHTML = `
    <div class="ai-response-card">
      <div class="ai-header">🤖 AI Coach ${isCached ? '<span style="font-weight:400;opacity:.6">· cached</span>' : ''}</div>
      <div style="white-space:pre-wrap">${text}</div>
    </div>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// AI FEATURE: WEEKLY STRENGTH GENERATOR
// ─────────────────────────────────────────────────────────────────────────────

function openAIStrengthGenerator() {
  Sheets.close('settings');
  Sheets.open('aigen');
}

document.getElementById('btn-ai-generate').addEventListener('click', async () => {
  const level      = document.getElementById('ai-level').value;
  const equipment  = document.getElementById('ai-equipment').value;
  const focus      = document.getElementById('ai-focus').value.trim();
  const avoid      = document.getElementById('ai-avoid').value.trim();
  const totalWeeks = getActivePlan().weeks || 12;
  const btn        = document.getElementById('btn-ai-generate');
  const status     = document.getElementById('ai-gen-status');

  btn.disabled    = true;
  btn.textContent = '⏳ Generating…';
  status.style.display = 'block';
  status.innerHTML = `<div class="ai-strength-loading"><span class="ai-spinner">🤖</span>Building your ${totalWeeks}-week strength program…<br><small style="color:var(--text3);margin-top:6px;display:block">This takes about 15–20 seconds</small></div>`;

  const prompt = `You are a fitness coach creating a ${totalWeeks}-week progressive strength program for a runner.

Runner profile:
- Fitness level: ${level}
- Equipment: ${equipment}
- Focus: ${focus || 'general runner-friendly strength'}
- Avoid: ${avoid || 'nothing specified'}

Create a ${totalWeeks}-week program. Each week should build progressively on the last. Weeks near the end of a plan (last 1-2 weeks) should be lighter/taper weeks.

Return ONLY valid JSON (no markdown, no preamble) in this exact structure:
{
  "weeks": [
    {
      "week": 1,
      "label": "🏋️‍♀️ Week 1 Strength",
      "tip": "short motivational tip for this week",
      "blocks": [
        {
          "title": "🔥 Warm-Up (10 min)",
          "items": ["exercise — sets/reps", "..."]
        }
      ]
    }
  ]
}

Each week should have 3-5 blocks including warm-up and cooldown. Items should be specific (e.g. "Squats — 3×15 reps"). Make it genuinely progressive week-to-week.`;

  if (!localStorage.getItem('rp_hf_key')) {
    status.style.display = 'block';
    status.innerHTML = aiErrorHTML('⚠️ No Token', 'Add your Hugging Face token in ⚙️ Settings to use AI features.');
    btn.disabled = false; btn.textContent = '✨ Generate my strength program';
    return;
  }
  try {
    const raw = await hfCall([{ role: 'user', content: prompt }], 4000);
    const parsed = extractJSON(raw);

    let saved = 0;
    parsed.weeks.forEach(({ week, label, tip, blocks }) => {
      if (!week || !blocks) return;
      Storage.setStrengthWeek(week, {
        label: label || `🏋️‍♀️ Week ${week} Strength`,
        tip: tip || '',
        blocks,
      });
      saved++;
    });

    status.innerHTML = aiErrorHTML('✅ ' + saved + ' weeks generated!',
      'Your strength program has been saved. Review and edit any week via <b>Settings → Edit Routines → Strength</b>.<br><br>'
      + '<button class="save-btn" style="background:var(--green);margin-top:4px" onclick="Sheets.close(\'aigen\');render()">Done ✓</button>');
    btn.textContent = '✨ Regenerate program';
  } catch (err) {
    status.innerHTML = aiErrorHTML('⚠️ Error', err.message || 'Could not generate. Check your token in ⚙️ Settings.');
    btn.textContent = '✨ Generate my strength program';
  } finally {
    btn.disabled = false;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// AI FEATURE: AI GOAL GENERATOR (Feature #6)
// ─────────────────────────────────────────────────────────────────────────────

let _aigPreviewPlan = null;

function openAIGoalGenerator() {
  document.getElementById('aigoalgen-goal-name').value  = '';
  document.getElementById('aigoalgen-intention').value  = '';
  document.getElementById('aigoalgen-equipment').value  = '';
  document.getElementById('aigoalgen-start-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('aigoalgen-status').innerHTML = '';
  document.getElementById('aigoalgen-preview').innerHTML = '';
  document.getElementById('btn-aigoalgen-create').style.display = 'none';
  _aigPreviewPlan = null;
  Sheets.open('aigoalgen');
}

document.getElementById('btn-aigoalgen-generate').addEventListener('click', async () => {
  const goalName  = document.getElementById('aigoalgen-goal-name').value.trim();
  const intention = document.getElementById('aigoalgen-intention').value.trim();
  const level     = document.getElementById('aigoalgen-level').value;
  const daysPerWk = document.getElementById('aigoalgen-days').value;
  const weeks     = document.getElementById('aigoalgen-weeks').value;
  const startDate = document.getElementById('aigoalgen-start-date').value;
  const equipment = document.getElementById('aigoalgen-equipment').value.trim();

  if (!goalName)  { alert('Please enter a goal name.'); return; }
  if (!intention) { alert('Please describe what you want to achieve.'); return; }
  if (!startDate) { alert('Please set a start date.'); return; }

  if (!localStorage.getItem('rp_hf_key')) {
    document.getElementById('aigoalgen-status').innerHTML =
      aiErrorHTML('⚠️ No HF Token', 'Add your Hugging Face token in ⚙️ Settings → AI Features to use the AI Goal Generator.');
    return;
  }

  const btn    = document.getElementById('btn-aigoalgen-generate');
  const status = document.getElementById('aigoalgen-status');
  const preview = document.getElementById('aigoalgen-preview');
  btn.disabled    = true;
  btn.textContent = '⏳ Generating…';
  status.innerHTML = `<div class="ai-strength-loading"><span class="ai-spinner">✨</span>Building your ${weeks}-week plan…<br><small style="color:var(--text3);margin-top:6px;display:block">This takes about 20–30 seconds</small></div>`;
  preview.innerHTML = '';
  document.getElementById('btn-aigoalgen-create').style.display = 'none';

  const prompt = `You are a fitness coach creating a personalised training plan.

Goal: ${goalName}
Intention: ${intention}
Fitness level: ${level}
Days per week: ${daysPerWk}
Plan length: ${weeks} weeks
Equipment / restrictions: ${equipment || 'none specified'}

Create a complete ${weeks}-week training plan. Schedule exactly ${daysPerWk} active workout days per week, and fill remaining days with Rest. Start the week on Monday.

Return ONLY valid JSON (no markdown, no preamble) in this EXACT structure:
{
  "planName": "string",
  "icon": "single emoji",
  "weeks": [
    {
      "week": 1,
      "days": [
        { "day": "Mon", "type": "Run|Strength|Yoga|Cycling|Swim|HIIT|Walk|Rest|Recovery|Other", "detail": "brief description" },
        { "day": "Tue", "type": "...", "detail": "..." },
        { "day": "Wed", "type": "...", "detail": "..." },
        { "day": "Thu", "type": "...", "detail": "..." },
        { "day": "Fri", "type": "...", "detail": "..." },
        { "day": "Sat", "type": "...", "detail": "..." },
        { "day": "Sun", "type": "...", "detail": "..." }
      ]
    }
  ],
  "milestones": [
    { "weekEnd": 1, "label": "milestone label" }
  ]
}

Every week must have exactly 7 days (Mon–Sun). Make it progressive and realistic.`;

  try {
    const raw    = await hfCall([{ role: 'user', content: prompt }], 5000);
    const parsed = extractJSON(raw);

    // Normalize: ensure every week has exactly 7 days Mon-Sun
    const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const normalizedDays = [];
    (parsed.weeks || []).forEach(wk => {
      const wNum = wk.week;
      const dayMap = {};
      (wk.days || []).forEach(d => { dayMap[d.day] = d; });
      DAYS_OF_WEEK.forEach(dayName => {
        normalizedDays.push({
          w:      wNum,
          day:    dayName,
          type:   dayMap[dayName]?.type   || 'Rest',
          detail: dayMap[dayName]?.detail || 'Rest day.',
          playlist: dayMap[dayName]?.type === 'Run' ? 'Steady' : 'Easy',
        });
      });
    });

    const totalWeeks = parsed.weeks?.length || parseInt(weeks);
    _aigPreviewPlan = {
      id: 'custom',
      name: parsed.planName || goalName,
      icon: parsed.icon || '✨',
      weeks: totalWeeks,
      description: `${totalWeeks} week${totalWeeks !== 1 ? 's' : ''} · AI Generated`,
      days: normalizedDays,
      milestones: (parsed.milestones || []).map(m => ({
        idx: (m.weekEnd * 7) - 1,
        label: m.label,
      })),
      _startDate: startDate,
    };

    preview.innerHTML = _renderAIGPreview(_aigPreviewPlan);
    status.innerHTML  = '';
    document.getElementById('btn-aigoalgen-create').style.display = 'block';
  } catch (err) {
    status.innerHTML = aiErrorHTML('⚠️ Error', err.message || 'Could not generate plan. Check your token and try again.');
  } finally {
    btn.disabled    = false;
    btn.textContent = '✨ Generate plan';
  }
});

function _renderAIGPreview(plan) {
  const grouped = {};
  plan.days.forEach(d => {
    if (!grouped[d.w]) grouped[d.w] = [];
    grouped[d.w].push(d);
  });

  let html = `<div style="margin-top:1rem">
    <div class="label" style="margin-bottom:8px">${plan.icon} ${plan.name}</div>
    <div style="font-size:12px;color:var(--text3);margin-bottom:12px">${plan.description}</div>`;

  Object.keys(grouped).sort((a,b)=>a-b).forEach(w => {
    html += `<details style="margin-bottom:6px;border:0.5px solid var(--border);border-radius:8px;overflow:hidden">
      <summary style="padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer;background:var(--bg2)">Week ${w}</summary>
      <div style="padding:8px 12px">`;
    grouped[w].forEach(d => {
      const tc = TYPE_COLORS[d.type] || { bg: 'var(--bg3)', color: 'var(--text3)' };
      html += `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:0.5px solid var(--border)">
        <span style="font-size:10px;font-weight:600;width:26px;color:var(--text3)">${d.day}</span>
        <span style="font-size:11px;padding:1px 7px;border-radius:8px;background:${tc.bg};color:${tc.color};font-weight:500">${d.type}</span>
        <span style="font-size:12px;color:var(--text2);flex:1">${d.detail}</span>
      </div>`;
    });
    html += `</div></details>`;
  });
  html += `</div>`;
  return html;
}

document.getElementById('btn-aigoalgen-create').addEventListener('click', () => {
  if (!_aigPreviewPlan) return;
  const goalName  = document.getElementById('aigoalgen-goal-name').value.trim() || _aigPreviewPlan.name;
  const startDate = _aigPreviewPlan._startDate;

  const goalId = 'goal_' + Date.now();
  const meta   = getOrInitGoalsMeta();
  meta.goals.push({ id: goalId, name: goalName, planId: 'custom', startDate, createdAt: Date.now() });
  meta.activeGoalId = goalId;
  Storage.setGoalsMeta(meta);

  const { _startDate: _, ...planToSave } = _aigPreviewPlan;
  Storage.setCustomPlan(goalId, { ...planToSave, name: goalName });

  Sheets.close('aigoalgen');
  render();
  switchTab('today');
});
