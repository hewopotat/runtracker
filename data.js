'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS & DISPLAY MAPS
// ─────────────────────────────────────────────────────────────────────────────

const FEELS = [
  { emoji: '😩', label: 'Rough' },
  { emoji: '😕', label: 'Meh' },
  { emoji: '😊', label: 'Good' },
  { emoji: '💪', label: 'Strong' },
  { emoji: '🔥', label: 'Amazing' },
];

const PL_COLORS = { Easy: '#1D9E75', Steady: '#378ADD', Tempo: '#D85A30' };
const PL_BG     = { Easy: '#E1F5EE', Steady: '#E6F1FB', Tempo: '#FAEEDA' };
const PL_TEXT   = { Easy: '#085041', Steady: '#0C447C', Tempo: '#633806' };

const TYPE_COLORS = {
  Run:      { bg: 'var(--blue-bg)',   color: 'var(--blue-dark)' },
  Rest:     { bg: 'var(--green-bg)',  color: 'var(--rest-text)' },
  Strength: { bg: 'var(--amber-bg)',  color: 'var(--amber-dark)' },
  Recovery: { bg: 'var(--purple-bg)', color: 'var(--purple-dark)' },
};

const BUILDER_TYPES = [
  'Run', 'Strength', 'Yoga', 'Cycling', 'Swim', 'HIIT', 'Walk', 'Rest', 'Recovery', 'Other',
];

// Which non-strength routine keys apply to each workout type
const TYPE_ROUTINE_MAP = {
  Run:      ['preRun', 'postRun'],
  Recovery: ['recovery'],
};

// ─────────────────────────────────────────────────────────────────────────────
// DEFAULT ROUTINE DATA
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_STRENGTH = {
  label: '🏋️‍♀️ Strength Workout',
  tip: 'Runner-friendly: legs, core, stability. ~1 hour.',
  blocks: [
    {
      title: '🔥 Warm-Up (10 min)',
      items: [
        'Jumping jacks — 1 min',
        'Bodyweight squats — 15 reps',
        'Lunges — 10 each leg',
        'Light jog or march in place — 2–3 min',
      ],
    },
    {
      title: '💪 Block 1 – Legs (3 rounds)',
      items: [
        'Squats — 12–15 reps',
        'Reverse lunges — 10 each leg',
        'Glute bridges — 15 reps',
        'Rest 60 sec',
      ],
    },
    {
      title: '⚡ Block 2 – Stability + Power (3 rounds)',
      items: [
        'Step-ups (chair/bench) — 10 each leg',
        'Romanian deadlift (bodyweight or dumbbells) — 12 reps',
        'Calf raises — 15–20 reps',
        'Rest 60 sec',
      ],
    },
    {
      title: '🧠 Block 3 – Core (3 rounds)',
      items: [
        'Plank — 30–45 sec',
        'Dead bugs — 10 each side',
        'Russian twists — 20 reps',
        'Rest 45 sec',
      ],
    },
    {
      title: '🧊 Cooldown (10 min)',
      items: ['Do your post-run stretches to finish 👆'],
    },
  ],
};

const DEFAULT_ROUTINES = {
  preRun: {
    label: '🏃‍♀️ Pre-Run Warm-Up',
    tip: 'Keep it moving — no static stretches yet. Goal: feel loose and slightly warm.',
    blocks: [{
      title: 'Dynamic Warm-Up (5–8 min)',
      items: [
        'Leg swings front/back + side — 10 each leg',
        'High knees — 20–30 sec',
        'Butt kicks — 20–30 sec',
        'Walking lunges — 10 each leg',
        'Arm circles — 10 forward + 10 backward',
        'Hip circles — 10 each direction',
        'Ankle rolls — 10 each',
      ],
    }],
  },
  postRun: {
    label: '🧘‍♀️ Post-Run Stretches',
    tip: 'Hold each stretch 20–30 sec. Breathe slow — this is your cooldown vibe.',
    blocks: [{
      title: 'Static Stretches (8–12 min)',
      items: [
        'Hamstring stretch — 20–30 sec each leg',
        'Quad stretch (standing, grab foot) — 20–30 sec',
        'Calf stretch (against wall) — 20–30 sec',
        'Hip flexor stretch (lunge position) — 20–30 sec',
        'Glute stretch (figure 4 or lying) — 20–30 sec',
        "Lower back stretch (child's pose) — 30 sec",
      ],
    }],
  },
  recovery: {
    label: '💜 Recovery Day',
    tip: 'Light movement only. Keep it easy — your body is rebuilding.',
    blocks: [{
      title: 'Recovery Routine',
      items: [
        'Easy walk 10–20 min',
        'Hamstring stretch — 30 sec each leg',
        'Hip flexor stretch — 30 sec each side',
        "Child's pose — 45 sec",
        'Figure-4 glute stretch — 30 sec each',
        'Chest open stretch (doorway or floor) — 30 sec',
        'Slow neck rolls — 5 each direction',
      ],
    }],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// PLAN TEMPLATES
// ─────────────────────────────────────────────────────────────────────────────

/** Build a flat day array from a compact [week, dayArray] schedule format. */
function buildPlan(schedules) {
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = [];
  schedules.forEach(([w, wDays]) => {
    wDays.forEach(([type, detail, playlist], di) => {
      days.push({ w, day: DAYS[di], type, detail, playlist });
    });
  });
  return days;
}

const PLAN_TEMPLATES = {
  couch_to_10k: {
    id: 'couch_to_10k',
    name: 'Couch to 10K',
    icon: '🏁',
    weeks: 13,
    description: '12 weeks · Beginner-friendly',
    days: [
      { w:1,  day:'Mon', type:'Recovery', detail:'Easy 10-min walk to wake up the legs.',                      playlist:'Easy'   },
      { w:1,  day:'Tue', type:'Run',      detail:'Run 1 min, walk 2 min — repeat 6×. Total ~18 min.',          playlist:'Easy'   },
      { w:1,  day:'Wed', type:'Strength', detail:'Bodyweight: squats ×15, lunges ×10 each, plank 20s × 2.',    playlist:'Easy'   },
      { w:1,  day:'Thu', type:'Run',      detail:'Run 1 min, walk 2 min — repeat 6×.',                         playlist:'Easy'   },
      { w:1,  day:'Fri', type:'Rest',     detail:'Rest day. Stretch if you like.',                             playlist:'Easy'   },
      { w:1,  day:'Sat', type:'Run',      detail:'Run 1.5 min, walk 2 min — repeat 5×.',                       playlist:'Steady' },
      { w:1,  day:'Sun', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:2,  day:'Mon', type:'Recovery', detail:'Easy 15-min walk.',                                          playlist:'Easy'   },
      { w:2,  day:'Tue', type:'Run',      detail:'Run 2 min, walk 2 min — repeat 5×.',                         playlist:'Easy'   },
      { w:2,  day:'Wed', type:'Strength', detail:'Squats ×15, glute bridges ×15, plank 25s × 2.',              playlist:'Easy'   },
      { w:2,  day:'Thu', type:'Run',      detail:'Run 2 min, walk 2 min — repeat 5×.',                         playlist:'Easy'   },
      { w:2,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:2,  day:'Sat', type:'Run',      detail:'Run 2.5 min, walk 2 min — repeat 4×.',                       playlist:'Steady' },
      { w:2,  day:'Sun', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:3,  day:'Mon', type:'Recovery', detail:'Easy 15-min walk.',                                          playlist:'Easy'   },
      { w:3,  day:'Tue', type:'Run',      detail:'Run 3 min, walk 2 min — repeat 4×.',                         playlist:'Easy'   },
      { w:3,  day:'Wed', type:'Strength', detail:'Squats ×18, lunges ×12 each, plank 30s × 2.',                playlist:'Easy'   },
      { w:3,  day:'Thu', type:'Run',      detail:'Run 3 min, walk 2 min — repeat 4×.',                         playlist:'Easy'   },
      { w:3,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:3,  day:'Sat', type:'Run',      detail:'Run 5 min, walk 2 min — repeat 3×.',                         playlist:'Steady' },
      { w:3,  day:'Sun', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:4,  day:'Mon', type:'Recovery', detail:'Easy 15-min walk.',                                          playlist:'Easy'   },
      { w:4,  day:'Tue', type:'Run',      detail:'Run 5 min, walk 1 min — repeat 3×.',                         playlist:'Easy'   },
      { w:4,  day:'Wed', type:'Strength', detail:'Squats ×20, glute bridges ×15, side lunges ×10 each, plank 35s × 2.', playlist:'Easy' },
      { w:4,  day:'Thu', type:'Run',      detail:'Run 5 min, walk 1 min — repeat 3×.',                         playlist:'Easy'   },
      { w:4,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:4,  day:'Sat', type:'Run',      detail:'Run 8 min, walk 1 min — repeat 2×.',                         playlist:'Steady' },
      { w:4,  day:'Sun', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:5,  day:'Mon', type:'Recovery', detail:'Easy 15-min walk.',                                          playlist:'Easy'   },
      { w:5,  day:'Tue', type:'Run',      detail:'Run 8 min, walk 1 min, run 8 min.',                          playlist:'Easy'   },
      { w:5,  day:'Wed', type:'Strength', detail:'Squats ×20, lunges ×12 each, calf raises ×20, plank 40s × 2.', playlist:'Easy' },
      { w:5,  day:'Thu', type:'Run',      detail:'Run 10 min, walk 1 min, run 5 min.',                         playlist:'Easy'   },
      { w:5,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:5,  day:'Sat', type:'Run',      detail:'Run 12 min continuous.',                                     playlist:'Steady' },
      { w:5,  day:'Sun', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:6,  day:'Mon', type:'Recovery', detail:'Easy 15-min walk.',                                          playlist:'Easy'   },
      { w:6,  day:'Tue', type:'Run',      detail:'Run 15 min continuous at easy pace.',                        playlist:'Easy'   },
      { w:6,  day:'Wed', type:'Strength', detail:'Squats ×22, glute bridges ×18, plank 45s × 2.',              playlist:'Easy'   },
      { w:6,  day:'Thu', type:'Run',      detail:'Run 15 min continuous at easy pace.',                        playlist:'Easy'   },
      { w:6,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:6,  day:'Sat', type:'Run',      detail:'Run 20 min continuous — first 20-min run!',                  playlist:'Steady' },
      { w:6,  day:'Sun', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:7,  day:'Mon', type:'Recovery', detail:'15-min easy walk.',                                          playlist:'Easy'   },
      { w:7,  day:'Tue', type:'Run',      detail:'Run 2.5K easy pace.',                                        playlist:'Easy'   },
      { w:7,  day:'Wed', type:'Strength', detail:'Squats ×22, lunges ×14 each, plank 50s × 2, calf raises ×20.', playlist:'Easy' },
      { w:7,  day:'Thu', type:'Run',      detail:'Run 2.5K easy pace.',                                        playlist:'Easy'   },
      { w:7,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:7,  day:'Sat', type:'Run',      detail:'Tempo: 5-min warmup walk + 10-min tempo + 5-min cooldown walk.', playlist:'Tempo' },
      { w:7,  day:'Sun', type:'Run',      detail:'Long run: 4.5K at easy conversational pace.',                playlist:'Easy'   },
      { w:8,  day:'Mon', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:8,  day:'Tue', type:'Run',      detail:'Run 3.5K easy pace.',                                        playlist:'Easy'   },
      { w:8,  day:'Wed', type:'Strength', detail:'Squats ×25, glute bridges ×20, side lunges ×12 each, plank 70s × 2.', playlist:'Easy' },
      { w:8,  day:'Thu', type:'Run',      detail:'Run 3.5K easy pace.',                                        playlist:'Easy'   },
      { w:8,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:8,  day:'Sat', type:'Run',      detail:'Tempo: 5-min warmup + 15-min tempo + 5-min cooldown.',       playlist:'Tempo'  },
      { w:8,  day:'Sun', type:'Run',      detail:'Long run: 5.5K at easy pace.',                               playlist:'Easy'   },
      { w:9,  day:'Mon', type:'Recovery', detail:'20-min easy walk.',                                          playlist:'Easy'   },
      { w:9,  day:'Tue', type:'Run',      detail:'Run 4K easy pace.',                                          playlist:'Easy'   },
      { w:9,  day:'Wed', type:'Strength', detail:'Squats ×25, lunges ×15 each, plank 75s × 2, calf raises ×25.', playlist:'Easy' },
      { w:9,  day:'Thu', type:'Run',      detail:'Run 4K easy pace.',                                          playlist:'Easy'   },
      { w:9,  day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:9,  day:'Sat', type:'Run',      detail:'Tempo: 5-min warmup + 18-min tempo + 5-min cooldown.',       playlist:'Tempo'  },
      { w:9,  day:'Sun', type:'Run',      detail:'Long run: 6.5K at easy pace.',                               playlist:'Easy'   },
      { w:10, day:'Mon', type:'Recovery', detail:'25-min easy walk.',                                          playlist:'Easy'   },
      { w:10, day:'Tue', type:'Run',      detail:'Run 4.5K easy pace.',                                        playlist:'Easy'   },
      { w:10, day:'Wed', type:'Strength', detail:'Squats ×30, glute bridges ×25, plank 80s × 2.',              playlist:'Easy'   },
      { w:10, day:'Thu', type:'Run',      detail:'Run 4.5K easy pace.',                                        playlist:'Easy'   },
      { w:10, day:'Fri', type:'Rest',     detail:'Rest day.',                                                  playlist:'Easy'   },
      { w:10, day:'Sat', type:'Run',      detail:'Tempo: 5-min warmup + 20-min tempo + 5-min cooldown.',       playlist:'Tempo'  },
      { w:10, day:'Sun', type:'Run',      detail:'Long run: 8K at easy conversational pace.',                  playlist:'Easy'   },
      { w:11, day:'Mon', type:'Recovery', detail:'20-min easy walk — taper begins.',                           playlist:'Easy'   },
      { w:11, day:'Tue', type:'Run',      detail:'Run 4K easy pace.',                                          playlist:'Easy'   },
      { w:11, day:'Wed', type:'Strength', detail:'Light: squats ×15, plank 60s × 2.',                          playlist:'Easy'   },
      { w:11, day:'Thu', type:'Run',      detail:'Run 3K easy — shake out the legs.',                          playlist:'Easy'   },
      { w:11, day:'Fri', type:'Rest',     detail:'Rest — save energy for the long run.',                       playlist:'Easy'   },
      { w:11, day:'Sat', type:'Run',      detail:'Tempo: 5-min warmup + 18-min tempo + 5-min cooldown.',       playlist:'Tempo'  },
      { w:11, day:'Sun', type:'Run',      detail:'Long run: 9K at easy pace.',                                 playlist:'Easy'   },
      { w:12, day:'Mon', type:'Recovery', detail:'15-min easy walk — final taper.',                              playlist:'Easy'   },
      { w:12, day:'Tue', type:'Run',      detail:'Run 3K easy and relaxed.',                                     playlist:'Easy'   },
      { w:12, day:'Wed', type:'Rest',     detail:'Rest — light stretching only.',                                playlist:'Easy'   },
      { w:12, day:'Thu', type:'Run',      detail:'Run 2K very easy — just loosen up.',                           playlist:'Easy'   },
      { w:12, day:'Fri', type:'Rest',     detail:'Full rest. Eat well and sleep tonight.',                       playlist:'Easy'   },
      { w:12, day:'Sat', type:'Run',      detail:'Optional shakeout: 1–2K super easy + 3–4 short strides.',      playlist:'Easy'   },
      { w:12, day:'Sun', type:'Run',      detail:'YOUR 10K RACE DAY! Warm up 5–10 min easy then run your full 10K!', playlist:'Steady' },
      { w:13, day:'Mon',type:'Recovery', detail:'Optional celebration walk 20 min. You are a 10K runner! 🎉',   playlist:'Easy'   },
    ],
    milestones: [
      { idx: 6,  label: 'Completed Week 1' },
      { idx: 13, label: 'Completed Week 2' },
      { idx: 27, label: 'Completed Week 4 — one month in!' },
      { idx: 41, label: 'First 5K — Week 6 done!' },
      { idx: 55, label: 'Ran 6.5K — Week 9 done!' },
      { idx: 76, label: 'Ran 9K — almost there!' },
      { idx: 83, label: 'Completed 10K — DONE! 🏅' },
    ],
  },

  half_marathon: {
    id: 'half_marathon',
    name: 'Half Marathon',
    icon: '🏆',
    weeks: 14,
    description: '14 weeks · Intermediate',
    days: buildPlan([
      [1,  [['Recovery','Easy 20-min walk.','Easy'],['Run','Easy 4K run — conversational pace.','Easy'],['Strength','Core + legs: plank 45s×3, squats×20, lunges×12 each.','Easy'],['Run','Easy 4K run.','Easy'],['Rest','Rest day.','Easy'],['Run','Easy long run: 6K.','Easy'],['Recovery','20-min walk + stretch.','Easy']]],
      [2,  [['Recovery','Easy 20-min walk.','Easy'],['Run','Easy 5K run.','Easy'],['Strength','Core: plank 50s×3, glute bridges×20, calf raises×20.','Easy'],['Run','Easy 5K run.','Easy'],['Rest','Rest day.','Easy'],['Run','Long run: 8K easy.','Easy'],['Recovery','20-min walk.','Easy']]],
      [3,  [['Recovery','Easy walk 20 min.','Easy'],['Run','5K with 4×100m strides at end.','Easy'],['Strength','Squats×22, lunges×14, plank 55s×3.','Easy'],['Run','Easy 5K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 9K easy.','Steady'],['Recovery','20-min walk.','Easy']]],
      [4,  [['Recovery','Easy walk 20 min.','Easy'],['Run','6K easy.','Easy'],['Strength','Squats×25, glute bridges×20, plank 60s×3.','Easy'],['Run','6K easy.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 11K easy.','Steady'],['Recovery','Walk + stretch 20 min.','Easy']]],
      [5,  [['Recovery','Easy walk 25 min.','Easy'],['Run','Tempo: 2K easy + 3K tempo + 1K easy.','Tempo'],['Strength','Squats×25, lunges×15, plank 65s×3.','Easy'],['Run','Easy 6K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 12K easy.','Steady'],['Recovery','Walk 25 min.','Easy']]],
      [6,  [['Recovery','Easy walk 25 min.','Easy'],['Run','Tempo: 2K easy + 4K tempo + 1K easy.','Tempo'],['Strength','Squats×28, glute bridges×22, plank 70s×3.','Easy'],['Run','Easy 7K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 13K easy.','Steady'],['Recovery','Walk 25 min.','Easy']]],
      [7,  [['Recovery','Easy walk 20 min — cutback week.','Easy'],['Run','Easy 5K.','Easy'],['Strength','Light: squats×15, plank 50s×2.','Easy'],['Run','Easy 5K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 10K easy — cutback.','Easy'],['Recovery','Walk 20 min.','Easy']]],
      [8,  [['Recovery','Easy walk 25 min.','Easy'],['Run','Tempo: 2K easy + 5K tempo + 1K easy.','Tempo'],['Strength','Squats×28, lunges×16, calf raises×25.','Easy'],['Run','Easy 7K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 14K easy.','Steady'],['Recovery','Walk 25 min.','Easy']]],
      [9,  [['Recovery','Easy walk 25 min.','Easy'],['Run','Intervals: 6×800m at 5K pace, 90s rest.','Tempo'],['Strength','Squats×30, glute bridges×25, plank 75s×3.','Easy'],['Run','Easy 8K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 16K easy.','Steady'],['Recovery','Walk 30 min.','Easy']]],
      [10, [['Recovery','Easy walk 25 min.','Easy'],['Run','Tempo: 2K easy + 6K tempo + 1K easy.','Tempo'],['Strength','Squats×30, lunges×18, plank 80s×3.','Easy'],['Run','Easy 8K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 17K easy.','Steady'],['Recovery','Walk 30 min.','Easy']]],
      [11, [['Recovery','Easy walk 20 min — cutback week.','Easy'],['Run','Easy 6K.','Easy'],['Strength','Light: squats×15, plank 60s×2.','Easy'],['Run','Easy 6K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 13K easy — cutback.','Easy'],['Recovery','Walk 25 min.','Easy']]],
      [12, [['Recovery','Easy walk 25 min.','Easy'],['Run','Tempo: 3K easy + 6K tempo + 1K easy.','Tempo'],['Strength','Squats×30, glute bridges×25, plank 80s×3.','Easy'],['Run','Easy 9K.','Easy'],['Rest','Rest.','Easy'],['Run','Long run: 19K — longest run!','Steady'],['Recovery','Walk 30 min.','Easy']]],
      [13, [['Recovery','Easy walk 20 min — taper.','Easy'],['Run','Easy 7K.','Easy'],['Strength','Light: squats×15, plank 60s×2.','Easy'],['Run','Easy 5K.','Easy'],['Rest','Rest.','Easy'],['Run','Easy 12K — taper long run.','Easy'],['Recovery','Walk 20 min.','Easy']]],
      [14, [['Recovery','Easy walk 15 min.','Easy'],['Run','Easy 5K with 4 strides.','Easy'],['Rest','Rest — light stretching.','Easy'],['Run','Easy 3K — just loosen up.','Easy'],['Rest','Full rest. Sleep well!','Easy'],['Run','HALF MARATHON RACE DAY! You\'ve got this! 🏆','Steady'],['Recovery','Gentle walk. You ran 21.1K! 🎉','Easy']]],
    ]),
    milestones: [
      { idx: 6,  label: 'Completed Week 1' },
      { idx: 27, label: 'First 10K run — Week 4 done!' },
      { idx: 41, label: 'Ran 13K — halfway there!' },
      { idx: 55, label: 'Survived cutback week 7 💪' },
      { idx: 69, label: 'Ran 16K — building strong!' },
      { idx: 83, label: 'Ran 19K — taper time!' },
      { idx: 97, label: 'Completed Half Marathon! 🏆' },
    ],
  },

  speed_5k: {
    id: 'speed_5k',
    name: '5K Speed Builder',
    icon: '⚡',
    weeks: 8,
    description: '8 weeks · Intermediate',
    days: buildPlan([
      [1, [['Recovery','Easy walk 15 min.','Easy'],['Run','Easy 4K run.','Easy'],['Strength','Core + legs: plank 45s×3, squats×20.','Easy'],['Run','Intervals: 6×400m at 5K effort, 90s jog rest.','Tempo'],['Rest','Rest.','Easy'],['Run','Easy 5K.','Steady'],['Recovery','Easy walk 20 min.','Easy']]],
      [2, [['Recovery','Easy walk 15 min.','Easy'],['Run','Easy 4K run.','Easy'],['Strength','Squats×22, lunges×12, plank 50s×3.','Easy'],['Run','Intervals: 7×400m at 5K effort.','Tempo'],['Rest','Rest.','Easy'],['Run','Tempo run: 1K easy + 3K tempo + 1K easy.','Tempo'],['Recovery','Easy walk 20 min.','Easy']]],
      [3, [['Recovery','Easy walk 15 min.','Easy'],['Run','Easy 5K.','Easy'],['Strength','Squats×25, glute bridges×20, plank 55s×3.','Easy'],['Run','Intervals: 5×800m at 5K effort, 2 min rest.','Tempo'],['Rest','Rest.','Easy'],['Run','Easy 6K long run.','Steady'],['Recovery','Easy walk 20 min.','Easy']]],
      [4, [['Recovery','Easy walk 15 min — cutback.','Easy'],['Run','Easy 4K.','Easy'],['Strength','Light: squats×15, plank 45s×2.','Easy'],['Run','Easy 4K with 4×100m strides.','Easy'],['Rest','Rest.','Easy'],['Run','Easy 5K.','Easy'],['Recovery','Easy walk 20 min.','Easy']]],
      [5, [['Recovery','Easy walk 20 min.','Easy'],['Run','Easy 5K.','Easy'],['Strength','Squats×25, lunges×14, plank 60s×3.','Easy'],['Run','Intervals: 6×800m at 5K effort, 90s rest.','Tempo'],['Rest','Rest.','Easy'],['Run','Tempo run: 1K easy + 4K tempo + 1K easy.','Tempo'],['Recovery','Easy walk 20 min.','Easy']]],
      [6, [['Recovery','Easy walk 20 min.','Easy'],['Run','Easy 5K.','Easy'],['Strength','Squats×28, glute bridges×22, plank 65s×3.','Easy'],['Run','Intervals: 3×1600m at 5K pace, 3 min rest.','Tempo'],['Rest','Rest.','Easy'],['Run','Tempo run: 1K easy + 5K tempo + 1K easy.','Tempo'],['Recovery','Easy walk 20 min.','Easy']]],
      [7, [['Recovery','Easy walk 15 min — taper.','Easy'],['Run','Easy 4K.','Easy'],['Strength','Light: squats×15, plank 50s×2.','Easy'],['Run','Easy 3K + 4×100m strides.','Easy'],['Rest','Rest.','Easy'],['Run','Easy 4K.','Easy'],['Recovery','Easy walk 15 min.','Easy']]],
      [8, [['Recovery','Easy walk 15 min.','Easy'],['Run','Easy 3K with 4 strides.','Easy'],['Rest','Rest — light stretch.','Easy'],['Run','Easy 2K — just loosen up.','Easy'],['Rest','Full rest. Race tomorrow!','Easy'],['Run','5K RACE DAY — run your best! ⚡','Steady'],['Recovery','Walk 20 min. You crushed it! 🎉','Easy']]],
    ]),
    milestones: [
      { idx: 6,  label: 'Week 1 done — intervals started!' },
      { idx: 20, label: 'Week 3 done — 800m intervals!' },
      { idx: 27, label: 'Cutback week complete 💪' },
      { idx: 41, label: 'Week 6 done — hardest intervals done!' },
      { idx: 55, label: '5K Race Day complete! ⚡' },
    ],
  },

  maintenance: {
    id: 'maintenance',
    name: 'Maintenance Running',
    icon: '🔄',
    weeks: 4,
    description: '4 weeks · Repeating · All levels',
    days: buildPlan([
      [1, [['Recovery','Easy walk 20 min.','Easy'],['Run','Easy run 4–5K at comfortable pace.','Easy'],['Strength','Core + legs: squats×20, plank 45s×3.','Easy'],['Run','Easy run 4–5K.','Easy'],['Rest','Rest.','Easy'],['Run','Long easy run: 8–10K.','Steady'],['Recovery','Walk 20 min.','Easy']]],
      [2, [['Recovery','Easy walk 20 min.','Easy'],['Run','Run 5K easy.','Easy'],['Strength','Squats×22, glute bridges×20, plank 50s×3.','Easy'],['Run','Tempo: 1K easy + 3K at comfortably hard + 1K easy.','Tempo'],['Rest','Rest.','Easy'],['Run','Long easy run: 10–12K.','Steady'],['Recovery','Walk 25 min.','Easy']]],
      [3, [['Recovery','Easy walk 20 min.','Easy'],['Run','Run 5–6K easy.','Easy'],['Strength','Squats×25, lunges×15, plank 55s×3.','Easy'],['Run','Intervals: 6×400m at 5K effort, 90s rest.','Tempo'],['Rest','Rest.','Easy'],['Run','Long easy run: 10–12K.','Steady'],['Recovery','Walk 25 min.','Easy']]],
      [4, [['Recovery','Easy walk 20 min.','Easy'],['Run','Easy 5K.','Easy'],['Rest','Rest.','Easy'],['Run','Easy 5K with 4×100m strides.','Easy'],['Rest','Rest.','Easy'],['Run','Easy 8K.','Easy'],['Recovery','Walk + stretch 25 min.','Easy']]],
    ]),
    milestones: [
      { idx: 6,  label: 'Week 1 done — keep it up!' },
      { idx: 13, label: 'Week 2 done — consistency!' },
      { idx: 20, label: 'Week 3 done — strong!' },
      { idx: 27, label: 'Month complete — repeat! 🔄' },
    ],
  },
};

const CUSTOM_PLAN_SENTINEL = {
  id: 'custom',
  name: 'Build My Own Plan',
  icon: '🛠️',
  weeks: 0,
  description: 'Design your own schedule',
  days: [],
  milestones: [],
};
