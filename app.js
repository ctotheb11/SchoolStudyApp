/* Math Stars: flashcards, tests and rewards for 3rd-grade math.
   Everything is stored on the device (localStorage). No accounts, no network needed after install.
   When you change this file, bump APP_VERSION here AND in sw.js so phones pick up the update. */
"use strict";

const APP_VERSION = "1.7.0";
const STORE_KEY = "mathstars.v1";
// Days until a card comes back, by Leitner box (box 1 = tomorrow ... box 5 = two weeks).
const INTERVALS = [0, 1, 2, 4, 7, 14];
const MASTERED_BOX = 4;
// Points: the review quiz gives ½ star per right answer (5 for 10/10); the daily test 1 star per right answer.
const QUIZ_STAR_EACH = 0.5;
const TEST_STAR_EACH = 1;
const FREE_DAYS_PER_WEEK = 2; // days a week that can be skipped without breaking the streak

/* ------------------------------------------------------------------ utilities */
const $ = (sel, el = document) => el.querySelector(sel);
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function dateStr(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
const today = () => dateStr();
function addDays(ds, n) {
  const [y, m, d] = ds.split("-").map(Number);
  return dateStr(new Date(y, m - 1, d + n));
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const fmtNum = (n) => Number(n).toLocaleString("en-US");
function niceDate(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/* ------------------------------------------------------------------ saved data */
function defaultState() {
  return {
    schema: 1,
    name: "",
    stars: 0,
    lifetimeStars: 0,
    streak: { count: 0, best: 0, last: null, free: {} },
    cards: {},      // card id -> { box, due, right, wrong, last }
    days: {},       // "YYYY-MM-DD" -> { reviewed, newIntroduced, reviewDone, tests, goalDone }
    tests: [],      // { date, topic, score, total, secs }
    inProgress: {}, // unfinished review quiz / daily test by topic: { quiz: { date, T }, daily: { date, T } } (resumes, never restarts)
    skills: {},     // TEKS code -> { right, wrong, miss: [dates], learned: date the lesson was passed }
    mistakes: [],   // recent missed questions: { d, teks, prompt, given, show }
    log: [],        // star history: { d: date, r: reason, n: stars (negative = cashed out) }
    prizes: DEFAULT_PRIZES.map((p) => ({ ...p })), // in-person rewards to cash out: { id, icon, name, cost }
    prizesV17: true,
    redemptions: [], // prize requests: { id, date, icon, name, cost, status: pending|approved|declined|canceled, decided }
    settings: {
      decks: { mul: true, div: true, add: false, sub: false },
      dailyCards: 20,
      newPerDay: 6,
      testLength: 10,
      sound: true,
      pin: "",
    },
  };
}
// Fills in anything missing so older saved data keeps working after updates.
function migrate(s) {
  const d = defaultState();
  if (!s || typeof s !== "object") return d;
  const needPrizes = !s.prizesV17;
  for (const k of Object.keys(d)) if (!(k in s)) s[k] = d[k];
  s.settings = Object.assign({}, d.settings, s.settings);
  s.settings.decks = Object.assign({}, d.settings.decks, s.settings.decks);
  s.streak = Object.assign({}, d.streak, s.streak);
  if (!s.streak.free) s.streak.free = {}; // week (Monday's date) -> free days used
  // v1.6: one saved slot per scored topic (was a single slot)
  if (!s.inProgress || typeof s.inProgress !== "object") s.inProgress = {};
  else if (s.inProgress.T) s.inProgress = { [s.inProgress.T.topic]: s.inProgress };
  // v1.2: the two sample prizes from v1.0 are gone; real ones come from the family.
  s.prizes = (s.prizes || []).filter((p) => !["p1", "p2"].includes(p.id));
  // v1.7: the family's prize list, and prize requests that wait for a grown-up
  if (needPrizes) {
    const have = new Set(s.prizes.map((p) => p.name.toLowerCase()));
    s.prizes = [...DEFAULT_PRIZES.filter((p) => !have.has(p.name.toLowerCase())).map((p) => ({ ...p })), ...s.prizes];
    s.prizes.sort((a, b) => a.cost - b.cost);
    s.prizesV17 = true;
  }
  s.redemptions = (s.redemptions || []).map((r, i) => r.status ? r : { ...r, id: r.id || "r" + i, status: "approved", decided: r.date });
  return s;
}
const DEFAULT_PRIZES = [
  { id: "app", icon: "📱", name: "New phone app", cost: 100 },
  { id: "print3d", icon: "🖨️", name: "New 3D print", cost: 150 },
  { id: "park1", icon: "🛝", name: "1-Hour Park Pass", cost: 200 },
  { id: "park2", icon: "🌳", name: "2-Hour Park Pass", cost: 250 },
  { id: "candy", icon: "🍬", name: "Bag-o-Candy", cost: 350 },
  { id: "fidget", icon: "🧸", name: "Fidget/Squishy", cost: 500 },
  { id: "boba", icon: "🧋", name: "Boba", cost: 500 },
  { id: "bahama", icon: "🍧", name: "Bahama Bucks", cost: 750 },
  { id: "froyo", icon: "🍦", name: "Fro-yo", cost: 1000 },
  { id: "xzone", icon: "🎯", name: "X-Zone", cost: 5000 },
];
const pendingRequests = () => S.redemptions.filter((r) => r.status === "pending");
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) { console.warn("Could not read saved data", e); }
  return defaultState();
}
let S = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { toast("Couldn't save. Storage may be full."); }
}
function dayRec(ds = today()) {
  if (!S.days[ds]) {
    S.days[ds] = { reviewed: 0, newIntroduced: 0, reviewDone: false, tests: 0, goalDone: false };
    for (const [k, d] of Object.entries(S.days)) if (k !== ds) delete d.used; // used-question lists only matter today
  }
  const d = S.days[ds];
  if (!d.best) d.best = { quiz: legacyBest(d, "quiz", ds), daily: legacyBest(d, "daily", ds) };
  if (!d.used) d.used = { quiz: [], daily: [] };
  return d;
}
// Best stars for days saved before v1.6, which only kept the first attempt.
function legacyBest(d, topic, ds) {
  if (topic === "daily") return d.testScore ? Number(String(d.testScore).split("/")[0]) * TEST_STAR_EACH : 0;
  return (S.log || []).filter((e) => e.d === ds && String(e.r).startsWith("🧠 Review quiz")).reduce((a, e) => a + e.n, 0);
}
function getIP(topic) {
  const ip = S.inProgress[topic];
  return ip && ip.date === today() ? ip.T : null;
}
function setIP(topic, t) {
  if (t) S.inProgress[topic] = { date: today(), T: t };
  else delete S.inProgress[topic];
}
function addStars(n, reason) {
  if (n <= 0) return;
  S.stars += n;
  S.lifetimeStars += n;
  S.log.push({ d: today(), r: reason, n });
  if (S.log.length > 400) S.log = S.log.slice(-400);
}
/* ---- skills + mistakes (feed the Lessons screen) ---- */
function skillRec(teks) {
  if (!S.skills[teks]) S.skills[teks] = { right: 0, wrong: 0, miss: [], learned: null };
  return S.skills[teks];
}
function recordAnswer(q, ok, given) {
  if (!q.teks) return;
  const sk = skillRec(q.teks);
  if (ok) { sk.right++; return; }
  sk.wrong++;
  sk.miss.push(today());
  if (sk.miss.length > 40) sk.miss = sk.miss.slice(-40);
  S.mistakes.push({ d: today(), teks: q.teks, prompt: q.prompt, given: String(given), show: q.show });
  if (S.mistakes.length > 25) S.mistakes = S.mistakes.slice(-25);
}
// Misses in the last 30 days that happened after the skill's lesson was last passed.
function recentMisses(teks) {
  const sk = S.skills[teks];
  if (!sk) return 0;
  const since = [addDays(today(), -30), sk.learned ? addDays(sk.learned, 1) : ""].sort().pop();
  return sk.miss.filter((d) => d >= since).length;
}
function lessonsNeeded() {
  return LESSONS.map((l) => ({ l, n: l.teks.reduce((a, t) => a + recentMisses(t), 0) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
}
const lessonLearned = (l) => l.teks.some((t) => S.skills[t] && S.skills[t].learned);
const starsSince = (ds) => S.log.filter((e) => e.n > 0 && !e.back && e.d >= ds).reduce((a, e) => a + e.n, 0);
/* ---- streak with free days: up to FREE_DAYS_PER_WEEK missed days per Monday–Sunday week don't break it ---- */
function weekKey(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return addDays(ds, -((dt.getDay() + 6) % 7));
}
// Days between the last review day and `upTo` (exclusive) that were missed, grouped by week.
function missedByWeek(upTo) {
  const out = {};
  if (!S.streak.last) return out;
  for (let ds = addDays(S.streak.last, 1); ds < upTo; ds = addDays(ds, 1)) out[weekKey(ds)] = (out[weekKey(ds)] || 0) + 1;
  return out;
}
function streakAlive(upTo = today()) {
  if (!S.streak.last) return false;
  return Object.entries(missedByWeek(upTo)).every(([wk, n]) => (S.streak.free[wk] || 0) + n <= FREE_DAYS_PER_WEEK);
}
function currentStreak() {
  if (S.streak.last === today()) return S.streak.count;
  return streakAlive() ? S.streak.count : 0;
}
function freeDaysLeft() {
  const wk = weekKey(today());
  const used = (S.streak.free[wk] || 0) + (streakAlive() ? missedByWeek(today())[wk] || 0 : 0);
  return Math.max(0, FREE_DAYS_PER_WEEK - used);
}

/* ------------------------------------------------------------------ flashcard decks */
const DECKS = {
  mul: { name: "Multiplication", sym: "×", color: "#6C4CF1", emoji: "✖️" },
  div: { name: "Division", sym: "÷", color: "#0EA5E9", emoji: "➗" },
  add: { name: "Addition", sym: "+", color: "#16A34A", emoji: "➕" },
  sub: { name: "Subtraction", sym: "−", color: "#F97316", emoji: "➖" },
};
// Easier families first: 0, 1, 2, 10, 5, then 3, 4, 9, 6, 7, 8.
const RANK = { 0: 0, 1: 0, 2: 1, 10: 1, 5: 2, 3: 3, 4: 3, 9: 4, 6: 5, 7: 6, 8: 6 };
const _deckCache = {};
const CARD_BY_ID = {};
function deckCards(deck) {
  if (_deckCache[deck]) return _deckCache[deck];
  const out = [];
  for (let a = 0; a <= 10; a++) {
    for (let b = 0; b <= 10; b++) {
      const multDiff = Math.max(RANK[a], RANK[b]) * 20 + RANK[a] + RANK[b];
      let c;
      if (deck === "mul") c = { id: `mul:${a}x${b}`, q: `${a} × ${b}`, a: a * b, row: a, col: b, diff: multDiff };
      else if (deck === "div") { if (a === 0) continue; c = { id: `div:${a * b}/${a}`, q: `${a * b} ÷ ${a}`, a: b, row: a, col: b, diff: multDiff }; }
      else if (deck === "add") c = { id: `add:${a}+${b}`, q: `${a} + ${b}`, a: a + b, row: a, col: b, diff: a + b };
      else if (deck === "sub") c = { id: `sub:${a + b}-${b}`, q: `${a + b} − ${b}`, a: a, row: b, col: a, diff: a + b };
      c.deck = deck;
      out.push(c);
      CARD_BY_ID[c.id] = c;
    }
  }
  return (_deckCache[deck] = out);
}
Object.keys(DECKS).forEach(deckCards);
const enabledDecks = () => Object.keys(DECKS).filter((d) => S.settings.decks[d]);

function buildReviewQueue() {
  const t = today();
  const decks = enabledDecks();
  const due = [], fresh = [], later = [];
  for (const d of decks) {
    for (const c of deckCards(d)) {
      const st = S.cards[c.id];
      if (!st) fresh.push(c);
      else if (st.due <= t) due.push(c);
      else later.push(c);
    }
  }
  due.sort((x, y) => (S.cards[x.id].due < S.cards[y.id].due ? -1 : 1) || S.cards[x.id].box - S.cards[y.id].box);
  fresh.sort((x, y) => x.diff - y.diff || (Math.random() - 0.5));
  const size = S.settings.dailyCards;
  const queue = due.slice(0, size);
  const newLeft = Math.max(0, S.settings.newPerDay - dayRec().newIntroduced);
  queue.push(...fresh.slice(0, Math.min(newLeft, size - queue.length)));
  // Nothing much due? Top up with the cards coming back soonest so there's always a review.
  const minSize = Math.min(size, 10);
  if (queue.length < minSize) {
    later.sort((x, y) => (S.cards[x.id].due < S.cards[y.id].due ? -1 : 1) || S.cards[x.id].box - S.cards[y.id].box);
    queue.push(...later.slice(0, minSize - queue.length));
  }
  if (queue.length < minSize) queue.push(...fresh.slice(newLeft, newLeft + minSize - queue.length));
  return shuffle(queue);
}

function gradeCard(card, correct) {
  const t = today();
  let st = S.cards[card.id];
  const isNew = !st;
  if (!st) st = S.cards[card.id] = { box: 0, due: t, right: 0, wrong: 0 };
  if (correct) { st.box = Math.min(5, st.box + 1); st.right++; }
  else { st.box = 1; st.wrong++; }
  st.due = addDays(t, INTERVALS[st.box]);
  st.last = t;
  const d = dayRec(t);
  d.reviewed++;
  if (isNew) d.newIntroduced++;
}
const cardBox = (id) => (S.cards[id] ? S.cards[id].box : 0);
const masteredCount = (deck) => deckCards(deck).filter((c) => cardBox(c.id) >= MASTERED_BOX).length;

/* ------------------------------------------------------------------ rewards */
const STREAK_BONUS = { 3: 15, 7: 30, 14: 50, 30: 100 };
function bumpStreak() {
  const t = today();
  if (S.streak.last === t) return 0;
  if (streakAlive(t)) {
    for (const [wk, n] of Object.entries(missedByWeek(t))) S.streak.free[wk] = (S.streak.free[wk] || 0) + n;
    S.streak.count++;
  } else S.streak.count = 1;
  S.streak.last = t;
  // keep only recent weeks
  for (const wk of Object.keys(S.streak.free)) if (wk < addDays(t, -56)) delete S.streak.free[wk];
  S.streak.best = Math.max(S.streak.best, S.streak.count);
  const bonus = STREAK_BONUS[S.streak.count] || 0;
  addStars(bonus, `🔥 ${S.streak.count}-day streak bonus`);
  return bonus;
}
// Today's goal = daily review (flashcards + quiz) and the daily test. No stars of its own.
function checkDailyGoal() {
  const d = dayRec();
  if (!d.goalDone && d.reviewDone && d.testDone) { d.goalDone = true; return true; }
  return false;
}

/* ------------------------------------------------------------------ sound + effects */
let audioCtx = null;
function beep(freqs, dur = 0.12) {
  if (!S.settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    let t = audioCtx.currentTime;
    for (const f of freqs) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(t); o.stop(t + dur);
      t += dur * 0.8;
    }
  } catch (e) { /* sound is optional */ }
}
const sndRight = () => beep([660, 880]);
const sndWrong = () => beep([300, 220], 0.16);
const sndWin = () => beep([523, 659, 784, 1047], 0.14);

function confetti(ms = 2200) {
  const cv = $("#confetti"), ctx = cv.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  cv.style.display = "block";
  const colors = ["#6C4CF1", "#FFC83D", "#22C55E", "#EF4444", "#0EA5E9", "#F472B6"];
  const parts = Array.from({ length: 140 }, () => ({
    x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5,
    vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, r: 4 + Math.random() * 5,
    c: pick(colors), a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3,
  }));
  const end = performance.now() + ms;
  (function frame(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.a += p.va;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    }
    if (now < end) requestAnimationFrame(frame);
    else { ctx.clearRect(0, 0, innerWidth, innerHeight); cv.style.display = "none"; }
  })(performance.now());
}
function toast(html, ms = 3200) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = html;
  $("#toasts").appendChild(el);
  setTimeout(() => el.classList.add("out"), ms);
  setTimeout(() => el.remove(), ms + 400);
}

/* ------------------------------------------------------------------ views */
let view = "home";
let R = null;   // review session
let T = null;   // test session
let P = null;   // practice session
let input = "";  // keypad entry
let locked = false; // ignore taps while feedback shows
let gateOk = false; // grown-up PIN passed this visit
let progressDeck = "mul";
let L = null;   // open lesson: { lesson, screens, step }
const LESSON_PASS = 4; // practice questions right (of 5) to check off a lesson
function openLesson(id) {
  const lesson = LESSON_BY_ID[id];
  if (!lesson) return;
  L = { lesson, screens: lesson.screens(), step: 0 };
  go("lesson");
}

function go(v) {
  // The grown-ups area needs the PIN every time: leaving it locks it again.
  if (v !== "grownups") gateOk = false;
  if (v === "grownups" && S.settings.pin && !gateOk) v = "gate";
  view = v;
  input = "";
  locked = false;
  render();
  window.scrollTo(0, 0);
  if (pendingReload && (v === "home")) location.reload();
}

function header(title, back = "home") {
  return `<header class="bar"><button class="backbtn" data-go="${back}" aria-label="Back">‹</button><h1>${title}</h1><span class="pill">⭐ ${fmtNum(S.stars)}</span></header>`;
}
function keypad() {
  const k = (v, label = v, cls = "") => `<button class="key ${cls}" data-key="${v}">${label}</button>`;
  return `<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => k(n)).join("")}${k("del", "⌫", "alt")}${k(0)}${k("ok", "✓", "go")}</div>`;
}

const VIEWS = {
  onboard() {
    return `<div class="center-screen">
      <div class="logo">⭐</div>
      <h1 class="title">Math Stars</h1>
      <p class="lead">Practice math, earn stars, cash them in for prizes!</p>
      <label class="field"><span>What's your name?</span>
        <input id="nameInput" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Type your name"></label>
      <button class="btn big primary" data-act="saveName">Let's go! 🚀</button>
    </div>`;
  },

  home() {
    const d = dayRec();
    const streak = currentStreak();
    const goalDone = d.reviewDone && d.testDone;
    const resumeQuiz = !!getIP("quiz");
    const free = freeDaysLeft();
    return `<div class="home">
      <div class="hello">
        <div><div class="hi">Hi, ${esc(S.name || "friend")}! 👋</div><div class="sub">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div></div>
        <div class="stats"><span class="pill big">⭐ ${fmtNum(S.stars)}</span><span class="pill big fire ${streak ? "" : "dim"}">🔥 ${streak}</span></div>
      </div>
      <section class="card goal ${goalDone ? "done" : ""}">
        <h2>${goalDone ? "🎉 Today's goal: done!" : "🎯 Today's goal"}</h2>
        <div class="goal-row ${d.reviewDone ? "ok" : ""}"><span class="check">${d.reviewDone ? "✓" : ""}</span><span class="gl">Daily Review: flashcards + 10-question quiz</span> <span class="reward">${d.reviewDone ? `best ${fmtNum(d.best.quiz)}/5 ⭐` : "up to 5 ⭐"}</span></div>
        <div class="goal-row ${d.testDone ? "ok" : ""}"><span class="check">${d.testDone ? "✓" : ""}</span><span class="gl">Daily Test: 50 questions in 30 minutes</span> <span class="reward">${d.testDone ? `best ${fmtNum(d.best.daily)}/50 ⭐` : "up to 50 ⭐"}</span></div>
        <div class="goal-row bonus"><span class="check">🔥</span><span>${d.reviewDone ? "Streak safe today!" : `Review today to keep your streak. Free days left this week: <b>${free}</b>`}</span></div>
      </section>
      <div class="menu">
        ${d.reviewDone && !resumeQuiz
          ? `<button class="tile purple" data-act="retakeQuiz"><span class="ti">🧠</span><span>Retake Quiz</span><small class="tile-sub">best ${fmtNum(d.best.quiz)}/5 ⭐</small></button>`
          : `<button class="tile purple" data-act="startReview"><span class="ti">🃏</span><span>${resumeQuiz ? "Finish Review Quiz" : "Daily Review"}</span></button>`}
        <button class="tile blue" data-go="testPick"><span class="ti">📝</span><span>Take a Test</span></button>
        <button class="tile green" data-go="practicePick"><span class="ti">🔁</span><span>Practice Cards</span></button>
        <button class="tile yellow" data-go="rewards"><span class="ti">⭐</span><span>My Stars</span>${pendingRequests().length ? `<small class="tile-sub">⏳ prize waiting</small>` : ""}</button>
        <button class="tile orange" data-go="lessons"><span class="ti">📚</span><span>Lessons</span>${lessonsNeeded().length ? `<span class="tile-badge">${lessonsNeeded().length}</span>` : ""}</button>
        <button class="tile pink" data-go="progress"><span class="ti">📊</span><span>My Progress</span></button>
      </div>
      <button class="link" data-act="grownups">⚙️ Grown-ups${pendingRequests().length ? ` · <b class="waiting">${pendingRequests().length} prize request${pendingRequests().length > 1 ? "s" : ""}</b>` : ""}</button>
    </div>`;
  },

  /* ---- daily review ---- */
  review() {
    if (!R) return VIEWS.home();
    if (R.idx >= R.queue.length) return VIEWS.reviewDone();
    const c = R.queue[R.idx];
    const pct = Math.round((R.finished / R.total) * 100);
    const info = DECKS[c.deck];
    return `${header(R.extra ? "Extra Review" : "Daily Review")}
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="count">${R.finished} of ${R.total} cards</div>
      <div class="flash-wrap"><div class="flash" id="flash" style="--deck:${info.color}">
        <div class="face front"><div class="deck-tag">${info.emoji} ${info.name}</div><div class="fq">${c.q} = <span class="entry ${input ? "" : "empty"}">${input || "?"}</span></div></div>
        <div class="face back"><div class="deck-tag">${info.emoji} ${info.name}</div><div class="fq" id="backText"></div><div id="backMsg" class="back-msg"></div></div>
      </div></div>
      ${keypad()}`;
  },
  reviewDone() {
    return `<div class="center-screen">
      <div class="logo">🎉</div>
      <h1 class="title">Review complete!</h1>
      <p class="lead">${R.firstTry} of ${R.total} right on the first try.</p>
      <p class="muted">Extra flashcards help your brain grow, even without stars!</p>
      <button class="btn big primary" data-go="home">Back home</button>
    </div>`;
  },

  /* ---- tests ---- */
  testPick() {
    const btn = ([k, t]) => {
      const last = [...S.tests].reverse().find((x) => x.topic === k);
      return `<button class="topic ${t.exam ? "exam" : ""}" data-test="${k}"><span class="ti">${t.icon}</span><span class="tn">${t.name}${t.sub ? `<small>${t.sub}</small>` : ""}</span>${last ? `<span class="best">${last.score}/${last.total}</span>` : ""}</button>`;
    };
    const entries = Object.entries(TOPICS);
    const d = dayRec();
    const ip = getIP("daily");
    const daily = ip
      ? `<button class="topic exam" data-test="daily"><span class="ti">🏫</span><span class="tn">Finish your Daily Test<small>Question ${ip.idx + 1} of ${ip.qs.length} · ⏱ ${fmtClock(ip.deadline - Date.now())} left (the clock keeps running)</small></span></button>`
      : d.testDone
        ? `<button class="topic exam" data-test="daily"><span class="ti">🔁</span><span class="tn">Retake the Daily Test<small>Best today: ${fmtNum(d.best.daily)} ⭐ · all new questions · only a higher score adds stars</small></span></button>`
        : `<button class="topic exam" data-test="daily"><span class="ti">🏫</span><span class="tn">Daily Test<small>${TOPICS.daily.sub}</small></span></button>`;
    return `${header("Take a Test")}
      <div class="topic-list">${daily}</div>
      <h3 class="cat-h">Practice tests · no stars, answers shown as you go</h3>
      ${CATEGORIES.map((c) => `<h3 class="cat-h">${c.name}</h3><div class="topic-list">${entries.filter(([, t]) => t.cat === c.id).map(btn).join("")}</div>`).join("")}`;
  },
  test() {
    if (!T) return VIEWS.home();
    if (T.idx >= T.qs.length) return VIEWS.testDone();
    const q = T.qs[T.idx];
    const pct = Math.round((T.idx / T.qs.length) * 100);
    let answerArea;
    const label = (c) => (q.frac ? fracHTML(c) : esc(c));
    const cols = q.wide ? "wide" : q.choices && q.choices.length === 2 ? "two" : q.choices && q.choices.length === 3 ? "three" : "";
    if (q.kind === "mc") {
      answerArea = `<div class="choices ${cols}">${q.choices.map((c) => `<button class="choice" data-choice="${esc(c)}">${label(c)}</button>`).join("")}</div>`;
    } else if (q.kind === "multi") {
      answerArea = `<div class="choices three">${q.choices.map((c) => `<button class="choice multi ${T.picked.includes(c) ? "on" : ""}" data-pick="${esc(c)}">${label(c)}</button>`).join("")}</div>
        <div class="row"><button class="btn big primary" data-act="submitMulti">Check ✓</button></div>`;
    } else {
      answerArea = `<div class="answer-box"><span class="entry ${input ? "" : "empty"}">${input || "type your answer"}</span></div>${keypad()}`;
    }
    const info = T.lesson ? { icon: LESSON_BY_ID[T.lesson].icon, name: "Try it!" } : topicInfo(T.topic);
    return `${header(`${info.icon} ${info.name}`, T.lesson ? "lessons" : T.topic === "quiz" ? "home" : "testPick")}
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="count">Question ${T.idx + 1} of ${T.qs.length}${T.exam ? " · answers shown at the end" : ""}${T.topic === "quiz" ? " · ½ ⭐ each" : ""}</div>
      ${T.deadline ? `<div class="timer-wrap"><span id="timer" class="timer ${T.deadline - Date.now() <= 300000 ? "low" : ""}">⏱ ${fmtClock(T.deadline - Date.now())}</span></div>` : ""}
      <div class="question" id="question">${q.prompt}</div>
      <div id="feedback" class="feedback"></div>
      ${answerArea}`;
  },
  testDone() {
    if (T.lesson) return VIEWS.lessonDone();
    const pct = Math.round((T.correct / T.qs.length) * 100);
    const msg = pct === 100 ? "Perfect score! You're a math star! 🌟" : pct >= 80 ? "Awesome work! 💪" : pct >= 60 ? "Good job! Keep practicing! 👍" : "Nice try! Practice makes progress. 🌱";
    const missed = T.results.filter((r) => !r.ok && !r.unanswered);
    const used = T.deadline ? Math.min(T.finishedAt || Date.now(), T.deadline) - (T.deadline - TOPICS[T.topic].minutes * 60000) : 0;
    return `<div class="center-screen">
      <div class="score-ring" style="--p:${pct}"><span>${T.correct}/${T.qs.length}</span></div>
      <h1 class="title">${msg}</h1>
      ${T.earned ? `<div class="earned">+${fmtNum(T.earned)} ⭐</div>` : ""}
      ${T.notes.map((n) => `<p class="note">${n}</p>`).join("")}
      ${T.exam || T.topic === "quiz" ? `<div class="card missed"><h2>By STAAR category</h2>${CATEGORIES.map((c) => {
        const rs = T.results.filter((r) => r.cat === c.id);
        if (!rs.length) return "";
        const ok = rs.filter((r) => r.ok).length;
        return `<div class="trow"><span>${c.name}</span><b>${ok}/${rs.length}</b></div>`;
      }).join("")}</div>` : ""}
      ${T.deadline ? `<p class="note">⏱ Time used: ${fmtClock(used)} of ${TOPICS[T.topic].minutes}:00</p>` : ""}
      ${missed.length ? `<div class="card missed"><h2>Let's look at these again</h2>${missed.map((r) => `<div class="miss"><span class="you">You said ${esc(r.given)}</span><span>${esc(r.show)}</span></div>`).join("")}</div>` : ""}
      ${missed.length ? `<button class="btn big lessons-cta" data-go="lessons">📚 Lessons for what I missed</button>` : ""}
      <div class="row">${T.points ? `<button class="btn" data-act="${T.topic === "quiz" ? "retakeQuiz" : "retakeDaily"}">🔁 Retake (new questions)</button>` : `<button class="btn" data-test="${T.topic}">Try again</button>`}<button class="btn primary" data-go="home">Home</button></div>
    </div>`;
  },

  /* ---- lessons ---- */
  lessons() {
    const need = lessonsNeeded();
    const recent = S.mistakes.slice(-10).reverse();
    const row = (l, extra = "") => `<button class="topic" data-lesson="${l.id}"><span class="ti">${l.icon}</span><span class="tn">${l.title}${extra ? `<small>${extra}</small>` : ""}</span>${lessonLearned(l) ? `<span class="best">✓</span>` : ""}</button>`;
    return `${header("Lessons")}
      <section class="card">
        <h2>📌 Lessons for you</h2>
        ${need.length
          ? `<p class="muted">Based on questions you missed lately. Finish the lesson and get 4 of 5 practice questions right to check it off.</p><div class="topic-list">${need.slice(0, 6).map(({ l, n }) => row(l, `Missed ${n} time${n === 1 ? "" : "s"} lately`)).join("")}</div>`
          : `<p class="empty-msg small">Nothing to fix right now! 🎉 When you miss a question, a lesson for it shows up here.</p>`}
      </section>
      ${recent.length ? `<section class="card">
        <h2>🔁 Mistakes to review</h2>
        ${recent.map((m) => { const l = lessonForTeks(m.teks); return `<details class="mistake"><summary><span>${esc(m.show)}</span><span class="muted">You said ${esc(m.given)} · ${niceDate(m.d)}</span></summary><div class="question small-q">${m.prompt}</div>${l ? `<button class="btn" data-lesson="${l.id}">${l.icon} Learn this</button>` : ""}</details>`; }).join("")}
      </section>` : ""}
      <section class="card">
        <h2>📚 All lessons</h2>
        ${CATEGORIES.map((c) => `<h3 class="cat-h">${c.name}</h3><div class="topic-list">${LESSONS.filter((l) => l.cat === c.id).map((l) => row(l)).join("")}</div>`).join("")}
      </section>`;
  },
  lesson() {
    const screens = L.screens;
    const last = L.step === screens.length - 1;
    return `${header(`${L.lesson.icon} Lesson`, "lessons")}
      <h2 class="lesson-title">${L.lesson.title}</h2>
      <div class="dots">${screens.map((_, i) => `<span class="${i === L.step ? "on" : ""}"></span>`).join("")}</div>
      <section class="card lesson-card">${screens[L.step]}</section>
      <div class="row"><button class="btn" data-act="lessonPrev" ${L.step === 0 ? "disabled" : ""}>‹ Back</button>
      ${last ? `<button class="btn big primary" data-act="lessonPractice">Try it! ✏️</button>` : `<button class="btn big primary" data-act="lessonNext">Next ›</button>`}</div>`;
  },
  lessonDone() {
    const l = LESSON_BY_ID[T.lesson], pass = T.correct >= LESSON_PASS;
    const missed = T.results.filter((r) => !r.ok);
    return `<div class="center-screen">
      <div class="score-ring" style="--p:${Math.round((T.correct / T.qs.length) * 100)}"><span>${T.correct}/${T.qs.length}</span></div>
      <h1 class="title">${pass ? `You learned it! ${l.icon}` : "Almost! Let's look again. 🌱"}</h1>
      <p class="lead">${pass ? `<b>${l.title}</b> is checked off.` : `Get ${LESSON_PASS} of ${T.qs.length} right to check off this lesson.`}</p>
      ${missed.length ? `<div class="card missed"><h2>Remember</h2>${missed.map((r) => `<div class="miss"><span class="you">You said ${esc(r.given)}</span><span>${esc(r.show)}</span></div>`).join("")}</div>` : ""}
      <div class="row">${pass ? `<button class="btn" data-go="lessons">More lessons</button><button class="btn primary" data-go="home">Home</button>`
        : `<button class="btn" data-lesson="${l.id}">Read the lesson again</button><button class="btn primary" data-act="lessonPractice">Try again</button>`}</div>
    </div>`;
  },

  /* ---- practice (free flip-through, no grading) ---- */
  practicePick() {
    const fam = (deck, label) => `<div class="fam-group"><h3>${DECKS[deck].emoji} ${label}</h3><div class="fams">${Array.from({ length: 11 }, (_, i) => i).filter((i) => !(deck === "div" && i === 0)).map((i) => `<button class="fam" data-practice="${deck}:${i}">${DECKS[deck].sym}${i}</button>`).join("")}<button class="fam all" data-practice="${deck}:all">All</button></div></div>`;
    return `${header("Practice Cards")}
      <p class="lead pad">Tap a card to flip it. Practice any table you like!</p>
      ${dayRec().reviewDone ? `<div class="row"><button class="btn" data-act="extraReview">🃏 Extra flashcard review (no stars)</button></div>` : ""}
      ${fam("mul", "Times tables")}${fam("div", "Division")}${fam("add", "Addition")}${fam("sub", "Subtraction")}`;
  },
  practice() {
    const c = P.cards[P.idx];
    return `${header("Practice", "practicePick")}
      <div class="count">${P.idx + 1} of ${P.cards.length}</div>
      <div class="flash-wrap"><div class="flash tap ${P.flipped ? "flipped" : ""}" data-act="flip" style="--deck:${DECKS[c.deck].color}">
        <div class="face front"><div class="fq">${c.q}</div><div class="hint">tap to flip</div></div>
        <div class="face back"><div class="fq">${c.q} = <b>${c.a}</b></div></div>
      </div></div>
      <div class="row"><button class="btn" data-act="prevCard" ${P.idx === 0 ? "disabled" : ""}>‹ Back</button><button class="btn" data-act="shuffleCards">🔀 Shuffle</button><button class="btn primary" data-act="nextCard">${P.idx === P.cards.length - 1 ? "Done" : "Next ›"}</button></div>`;
  },

  /* ---- rewards ---- */
  rewards() {
    const t = today();
    const weekStart = addDays(t, -6);
    const prizes = S.prizes.length
      ? `<div class="prizes">${S.prizes.map((p) => `<div class="prize"><span class="picon">${p.icon || "🎁"}</span><div><b>${esc(p.name)}</b><div class="bar-mini"><div style="width:${Math.min(100, (S.stars / p.cost) * 100)}%"></div></div><small>⭐ ${fmtNum(Math.min(S.stars, p.cost))} / ${fmtNum(p.cost)}</small></div><button class="btn ${S.stars >= p.cost ? "primary" : ""}" data-redeem="${p.id}" ${S.stars >= p.cost ? "" : "disabled"}>Cash out</button></div>`).join("")}</div>`
      : `<p class="empty-msg small">🎁 Real prizes are coming soon! Keep earning stars so you're ready to cash them out.</p>`;
    const pend = pendingRequests();
    const decided = S.redemptions.filter((r) => r.status === "approved" || r.status === "declined").slice(-5).reverse();
    const requests = pend.length || decided.length ? `<section class="card">
        <h2>🎁 My prize requests</h2>
        ${pend.map((r) => `<div class="request pending"><span class="picon">${r.icon || "🎁"}</span><div><b>${esc(r.name)}</b><small>⏳ Pending parent approval · ⭐ ${fmtNum(r.cost)} on hold</small></div><button class="btn small" data-cancelreq="${r.id}">Cancel</button></div>`).join("")}
        ${decided.map((r) => `<div class="request ${r.status}"><span class="picon">${r.icon || "🎁"}</span><div><b>${esc(r.name)}</b><small>${r.status === "approved" ? "✅ Approved! Enjoy it!" : `❌ Not this time. ⭐ ${fmtNum(r.cost)} given back`} · ${niceDate(r.decided || r.date)}</small></div></div>`).join("")}
      </section>` : "";
    const recent = S.log.slice(-15).reverse();
    return `${header("My Stars")}
      <section class="card star-total">
        <div class="big-stars">⭐ ${fmtNum(S.stars)}</div>
        <div class="muted">stars to spend</div>
        <div class="statrow three">
          <div class="stat"><b>${fmtNum(starsSince(t))}</b><small>earned today</small></div>
          <div class="stat"><b>${fmtNum(starsSince(weekStart))}</b><small>last 7 days</small></div>
          <div class="stat"><b>${fmtNum(S.lifetimeStars)}</b><small>earned all-time</small></div>
        </div>
      </section>
      ${requests}
      <section class="card">
        <h2>🎁 Cash-out prizes</h2>
        <p class="muted">Pick a prize and a grown-up will say yes or no. Your stars are held while you wait, and you get them back if the answer is no.</p>
        ${prizes}
      </section>
      <section class="card">
        <h2>How I earned stars</h2>
        ${recent.length ? `<div class="tlist">${recent.map((e) => `<div class="trow"><span>${esc(e.r || "Stars")}</span><span class="muted">${niceDate(e.d)}</span><b class="${e.n < 0 ? "neg" : ""}">${e.n ? `${e.n > 0 ? "+" : ""}${fmtNum(e.n)} ⭐` : "🎉"}</b></div>`).join("")}</div>` : `<p class="muted">Finish a daily review or a test to start earning stars!</p>`}
      </section>
      <section class="card">
        <h2>Ways to earn</h2>
        <div class="earn-list">
          <div>🧠 Daily Review quiz (10 questions): <b>+½</b> per right answer, up to <b>5</b> a day</div>
          <div>🏫 Daily Test (50 questions, 30 minutes): <b>+1</b> per right answer, up to <b>50</b> a day</div>
          <div>🔥 Streak bonus: <b>+15</b> at 3 days, <b>+30</b> at 7, <b>+50</b> at 14, <b>+100</b> at 30. You get ${FREE_DAYS_PER_WEEK} free days a week that don't break your streak.</div>
          <div>🔁 Retakes: take the quiz or the Daily Test again with <b>all new questions</b>. Only your <b>best score of the day</b> counts. Beat it and you get just the difference; a lower score doesn't take any stars away.</div>
          <div>📝 School tests: a grown-up can give you bonus stars for a good test at school!</div>
          <div>🃏 Flashcards and practice tests don't earn stars, but they make you better at the Daily Test!</div>
        </div>
      </section>`;
  },

  /* ---- progress ---- */
  progress() {
    const deck = progressDeck;
    const cards = deckCards(deck);
    const rows = deck === "div" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const byPos = {};
    for (const c of cards) byPos[`${c.row},${c.col}`] = c;
    const rowLabel = { mul: "×", div: "÷", add: "+", sub: "−" }[deck];
    let grid = `<table class="mgrid"><tr><th>${rowLabel}</th>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>`;
    for (const r of rows) {
      grid += `<tr><th>${r}</th>${cols.map((c) => { const card = byPos[`${r},${c}`]; return `<td class="b${card ? cardBox(card.id) : 0}" title="${card ? card.q : ""}"></td>`; }).join("")}</tr>`;
    }
    grid += "</table>";
    const axis = { mul: "Rows × columns", div: "Rows: divide by · Columns: answer", add: "Rows + columns", sub: "Rows: take away · Columns: answer" }[deck];
    const recent = S.tests.slice(-8).reverse();
    const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
    const totalMastered = Object.values(S.cards).filter((c) => c.box >= MASTERED_BOX).length;
    const avg = S.tests.length ? Math.round(S.tests.reduce((a, t) => a + t.score / t.total, 0) / S.tests.length * 100) : 0;
    return `${header("My Progress")}
      <div class="statrow">
        <div class="stat"><b>${totalMastered}</b><small>cards mastered</small></div>
        <div class="stat"><b>${S.tests.length}</b><small>tests taken</small></div>
        <div class="stat"><b>${S.tests.length ? avg + "%" : "–"}</b><small>average score</small></div>
        <div class="stat"><b>${S.streak.best}</b><small>best streak</small></div>
      </div>
      <section class="card">
        <h2>Last 14 days</h2>
        <div class="days">${days.map((ds) => { const d = S.days[ds] || {}; const cls = d.goalDone ? "goal" : d.reviewDone || d.tests ? "some" : ""; return `<div class="day ${cls}" title="${niceDate(ds)}"><span>${Number(ds.slice(8))}</span></div>`; }).join("")}</div>
        <div class="legend"><span><i class="day goal"></i> goal done</span><span><i class="day some"></i> practiced</span></div>
      </section>
      <section class="card">
        <h2>Flashcard mastery</h2>
        <div class="tabs small">${Object.keys(DECKS).map((k) => `<button class="tab ${deck === k ? "on" : ""}" data-pdeck="${k}">${DECKS[k].emoji} ${DECKS[k].name}</button>`).join("")}</div>
        <p class="muted">${masteredCount(deck)} of ${cards.length} mastered · ${axis}</p>
        <div class="grid-wrap">${grid}</div>
        <div class="legend"><span><i class="b0"></i>new</span><span><i class="b1"></i>learning</span><span><i class="b3"></i>getting it</span><span><i class="b5"></i>mastered</span></div>
      </section>
      <section class="card">
        <h2>Recent tests</h2>
        ${recent.length ? `<div class="tlist">${recent.map((t) => `<div class="trow"><span>${topicInfo(t.topic).icon} ${topicInfo(t.topic).name}</span><span class="muted">${niceDate(t.date)}</span><b>${t.score}/${t.total}</b></div>`).join("")}</div>` : `<p class="muted">No tests yet.</p>`}
      </section>`;
  },

  /* ---- grown-ups ---- */
  gate() {
    return `${header("Grown-ups")}
      <div class="center-screen tight">
        <p class="lead">Enter the grown-up PIN</p>
        <div class="answer-box"><span class="entry ${input ? "" : "empty"}">${input ? "•".repeat(input.length) : "PIN"}</span></div>
        ${keypad()}
      </div>`;
  },
  grownups() {
    const st = S.settings;
    const deckToggles = Object.entries(DECKS).map(([k, d]) => `<label class="toggle"><input type="checkbox" data-deck="${k}" ${st.decks[k] ? "checked" : ""}><span>${d.emoji} ${d.name} facts</span></label>`).join("");
    const sel = (id, vals, cur, suffix = "") => `<select id="${id}">${vals.map((v) => `<option value="${v}" ${v === cur ? "selected" : ""}>${v}${suffix}</option>`).join("")}</select>`;
    const pend = pendingRequests();
    return `${header("Grown-ups")}
      ${st.pin ? "" : `<section class="card warn"><b>🔒 Set a PIN</b> (at the bottom of this page). Without one, your child can open this area and approve their own prizes.</section>`}
      <section class="card form">
        <h2>Prize requests ${pend.length ? `<span class="count">${pend.length}</span>` : ""}</h2>
        ${pend.length ? pend.map((r) => `<div class="request pending"><span class="picon">${r.icon || "🎁"}</span><div><b>${esc(r.name)}</b><small>⭐ ${fmtNum(r.cost)} · asked ${niceDate(r.date)}</small></div><div class="req-btns"><button class="btn small primary" data-approve="${r.id}">Approve</button><button class="btn small" data-decline="${r.id}">Decline</button></div></div>`).join("") : `<p class="muted">No prizes waiting for approval.</p>`}
        <p class="muted small">Approving keeps the stars spent. Declining gives the stars back.</p>
      </section>
      <section class="card form">
        <h2>Stars for a school test</h2>
        <p class="muted">Give bonus stars for a test or a good grade at school. They show up in "How I earned stars".</p>
        <label class="field"><span>What for</span><input id="schoolWhat" maxlength="40" placeholder="e.g. Math unit test, 95%"></label>
        <div class="prize-add"><input id="schoolStars" type="number" inputmode="numeric" min="1" max="1000" placeholder="Stars"><button class="btn primary" data-act="awardSchool">Give stars</button></div>
      </section>
      <section class="card form">
        <h2>Learner</h2>
        <label class="field"><span>Name</span><input id="setName" maxlength="20" value="${esc(S.name)}"></label>
      </section>
      <section class="card form">
        <h2>Daily review</h2>
        <p class="muted">Cards in the daily review come from these decks. Missed cards come back tomorrow; known cards come back after 2, 4, 7, then 14 days.</p>
        ${deckToggles}
        <label class="field inline"><span>Cards per day</span>${sel("setDaily", [10, 15, 20, 25, 30, 40], st.dailyCards)}</label>
        <label class="field inline"><span>New cards per day</span>${sel("setNew", [3, 4, 6, 8, 10, 15], st.newPerDay)}</label>
        <label class="field inline"><span>Questions per test</span>${sel("setTestLen", [5, 10, 15, 20], st.testLength)}</label>
        <label class="toggle"><input type="checkbox" id="setSound" ${st.sound ? "checked" : ""}><span>🔊 Sounds</span></label>
        <button class="btn primary" data-act="saveSettings">Save settings</button>
      </section>
      <section class="card form">
        <h2>Cash-out prizes</h2>
        <p class="muted">In-person rewards your child can cash stars out for. As a guide, a perfect day earns up to 55 stars (5 from the quiz + 50 from the Daily Test), plus streak bonuses and any school-test stars you give.</p>
        ${S.prizes.map((p) => `<div class="prize-edit"><span>${p.icon || "🎁"} ${esc(p.name)} · ⭐ ${fmtNum(p.cost)}</span><button class="btn small" data-delprize="${p.id}">Remove</button></div>`).join("") || `<p class="muted">No prizes yet.</p>`}
        <div class="prize-add"><input id="prizeName" maxlength="40" placeholder="Prize, e.g. Ice cream trip"><input id="prizeCost" type="number" inputmode="numeric" min="1" max="9999" placeholder="Stars"><button class="btn" data-act="addPrize">Add</button></div>
        ${S.redemptions.some((r) => r.status !== "pending") ? `<h3>Request history</h3>${S.redemptions.filter((r) => r.status !== "pending").slice().reverse().slice(0, 15).map((r) => `<div class="trow"><span>${r.icon || "🎁"} ${esc(r.name)}</span><span class="muted">${{ approved: "✅", declined: "❌", canceled: "↩️" }[r.status] || ""} ${niceDate(r.decided || r.date)}</span><b>⭐ ${fmtNum(r.cost)}</b></div>`).join("")}` : ""}
      </section>
      <section class="card form">
        <h2>PIN</h2>
        <p class="muted">${st.pin ? "A PIN is set. It's asked for every time this area is opened." : "Add a 4-digit PIN so only grown-ups can approve prizes, give stars and change settings."}</p>
        <div class="prize-add"><input id="pinNew" type="password" inputmode="numeric" maxlength="4" placeholder="New 4-digit PIN"><button class="btn" data-act="setPin">${st.pin ? "Change" : "Set"} PIN</button>${st.pin ? `<button class="btn" data-act="clearPin">Remove</button>` : ""}</div>
      </section>
      <section class="card form">
        <h2>Backup</h2>
        <p class="muted">Progress is saved on this device only. Save a backup file now and then (for a new phone, or in case Safari clears website data).</p>
        <div class="row"><button class="btn" data-act="exportData">⬇️ Save backup</button><label class="btn">⬆️ Restore backup<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
      </section>
      <section class="card form">
        <h2>About</h2>
        <p class="muted">Math Stars version <b>${APP_VERSION}</b>. Updates install by themselves when the app is opened online.</p>
        <div class="row"><button class="btn" data-act="checkUpdate">Check for update</button><button class="btn danger" data-act="resetAll">Erase all progress</button></div>
      </section>`;
  },
};

function render() {
  if (!S.name && view !== "onboard" && view !== "grownups" && view !== "gate") view = "onboard";
  $("#app").innerHTML = VIEWS[view]();
  $("#app").dataset.view = view;
}

/* ------------------------------------------------------------------ actions */
function startReview() {
  const q = getIP("quiz");
  if (q) { T = q; return resumeTest(); }
  const queue = buildReviewQueue();
  if (!queue.length) { toast("Turn on a flashcard deck in Grown-ups first."); return; }
  R = { queue, idx: 0, total: queue.length, finished: 0, missed: new Set(), firstTry: 0, extra: dayRec().reviewDone, earned: 0, notes: [] };
  go("review");
}
function submitReview() {
  if (!input || locked) return;
  const c = R.queue[R.idx];
  const ok = Number(input) === c.a;
  const firstAttempt = !R.missed.has(c.id);
  locked = true;
  const flash = $("#flash");
  $("#backText").innerHTML = `${c.q} = <b>${c.a}</b>`;
  if (ok) {
    sndRight();
    flash.classList.add("right");
    $("#backMsg").textContent = pick(["Great job!", "You got it!", "Correct!", "Nice!", "Super!", "Way to go!"]);
    if (firstAttempt) { gradeCard(c, true); R.firstTry++; }
    R.finished++;
    save();
    setTimeout(() => { flash.classList.add("flipped"); }, 10);
    setTimeout(() => { R.idx++; if (R.idx >= R.queue.length) finishReview(); else { input = ""; locked = false; render(); } }, 1100);
  } else {
    sndWrong();
    flash.classList.add("wrong", "flipped");
    $("#backMsg").innerHTML = `You said ${esc(input)}. Remember this one!<br><button class="btn primary" data-act="reviewNext">Got it ›</button>`;
    if (firstAttempt) {
      gradeCard(c, false);
      R.missed.add(c.id);
      const teks = { mul: "3.4F", div: "3.4J" }[c.deck];
      if (teks) recordAnswer({ teks, prompt: `<div class="eq">${c.q} = <span class="blank">?</span></div>`, show: `${c.q} = ${c.a}` }, false, input);
      save();
    }
    // Bring the card back a few cards later in this session.
    const pos = Math.min(R.queue.length, R.idx + 3);
    R.queue.splice(pos, 0, c);
  }
}
// Flashcards done: the first review of the day continues to the 10-question quiz. Extra flashcards just end.
function finishReview() {
  if (!R.extra) {
    toast("Flashcards done! Now a 10-question quiz. ½ ⭐ for each right answer!", 3500);
    T = newTest("quiz");
    setIP("quiz", T);
    save();
    return go("test");
  }
  view = "review";
  render();
}
function newTest(topic) {
  const points = topic === "quiz" || topic === "daily"; // only these two earn stars
  let qs;
  if (points) {
    // Never repeat a question from today's earlier attempts; remember these right away.
    const d = dayRec();
    qs = buildTest(topic, S.settings.testLength, new Set(d.used[topic]));
    d.used[topic].push(...qs.map((q) => q.key));
  } else qs = buildTest(topic, S.settings.testLength);
  return {
    topic, exam: !!(TOPICS[topic] && TOPICS[topic].exam), points,
    retake: topic === "quiz" ? dayRec().reviewDone : topic === "daily" ? dayRec().testDone : false,
    qs, idx: 0, correct: 0, results: [], picked: [], start: Date.now(), earned: 0, notes: [],
    // Timed tests use a real-clock deadline, so closing the app doesn't pause the timer.
    deadline: TOPICS[topic] && TOPICS[topic].minutes ? Date.now() + TOPICS[topic].minutes * 60000 : null,
  };
}
const fmtClock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
// Time ran out: every unanswered question counts as wrong, then the test is scored.
function timeUp() {
  if (!T || T.idx >= T.qs.length) return;
  const left = T.qs.length - T.idx;
  for (; T.idx < T.qs.length; T.idx++) {
    const q = T.qs[T.idx];
    T.results.push({ ok: false, unanswered: true, given: "no answer", show: q.show, cat: q.teks ? topicOfTeks(q.teks) : 0, teks: q.teks });
  }
  T.timedOut = left;
  T.notes.push(`⏰ Time's up! ${left} question${left === 1 ? " wasn't" : "s weren't"} answered.`);
  locked = false;
  view = "test";
  finishTest();
  sndWrong();
}
// Ticks the on-screen countdown and ends the test at the deadline.
setInterval(() => {
  if (view !== "test" || !T || !T.deadline || T.idx >= T.qs.length) return;
  const left = T.deadline - Date.now();
  if (left <= 0) return timeUp();
  const el = $("#timer");
  if (el) { el.textContent = `⏱ ${fmtClock(left)}`; el.classList.toggle("low", left <= 5 * 60000); }
  const mins = Math.ceil(left / 60000);
  if ((mins === 5 || mins === 1) && T.warned !== mins && left > (mins - 1) * 60000 + 55000) { T.warned = mins; toast(`⏱ ${mins} minute${mins === 1 ? "" : "s"} left!`); }
}, 1000);
// Continue a saved quiz/test; if every question was already answered, score it now.
function resumeTest() {
  view = "test";
  if (T.idx >= T.qs.length) return finishTest();
  if (T.deadline && Date.now() >= T.deadline) return timeUp();
  toast(`Welcome back! Picking up at question ${T.idx + 1}.`);
  go("test");
}
function startTest(topic) {
  if (topic === "daily") {
    T = getIP("daily");
    if (T) return resumeTest();
    T = newTest("daily");
    setIP("daily", T);
    save();
    if (T.retake) toast(`All new questions! Your best today is ${fmtNum(dayRec().best.daily)} ⭐. Only a higher score adds stars.`, 4500);
    return go("test");
  }
  T = newTest(topic);
  go("test");
}
function answerTest(given) {
  if (locked) return;
  const q = T.qs[T.idx];
  let ok;
  if (q.kind === "num") ok = Number(given) === q.answer;
  else if (q.kind === "multi") ok = given.length === q.answer.length && q.answer.every((a) => given.includes(a));
  else ok = String(given) === String(q.answer);
  locked = true;
  const cat = q.teks ? topicOfTeks(q.teks) : 0;
  const givenText = Array.isArray(given) ? (given.join(", ") || "nothing") : String(given);
  T.results.push({ ok, given: givenText, show: q.show, cat, teks: q.teks });
  if (!T.lesson) recordAnswer(q, ok, givenText);
  if (ok) T.correct++;
  // Move on and save in one step (T is S.inProgress.T for scored tests), so closing the app can't replay a question.
  T.idx++;
  T.picked = [];
  if (T.points) save();
  if (T.exam) {
    // STAAR-style: no feedback until the end.
    input = ""; locked = false;
    if (T.idx >= T.qs.length) finishTest(); else render();
    return;
  }
  const fb = $("#feedback");
  if (ok) {
    sndRight();
    fb.className = "feedback good";
    fb.innerHTML = pick(["✓ Correct!", "✓ Yes!", "✓ Nailed it!", "✓ Great!"]);
  } else {
    sndWrong();
    fb.className = "feedback bad";
    fb.innerHTML = `Not quite. ${esc(q.show)}`;
  }
  document.querySelectorAll(".choice").forEach((b) => {
    const v = b.dataset.choice ?? b.dataset.pick;
    const isAns = q.kind === "multi" ? q.answer.includes(v) : v === String(q.answer);
    const isGiven = q.kind === "multi" ? given.includes(v) : v === String(given);
    if (isAns) b.classList.add("right");
    else if (isGiven) b.classList.add("wrong");
    b.disabled = true;
  });
  setTimeout(() => {
    input = "";
    locked = false;
    if (T.idx >= T.qs.length) finishTest();
    else render();
  }, ok ? 900 : 2200);
}
// TEKS strand → STAAR reporting category (3.2/3.3 → 1, 3.4/3.5 → 2, 3.6/3.7 → 3, 3.8/3.9 → 4; 3.4C money counts as 2).
function topicOfTeks(teks) {
  const strand = Number(String(teks).split(".")[1].replace(/[A-Z]/g, ""));
  return { 2: 1, 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 4, 9: 4 }[strand] || 0;
}
function finishTest() {
  if (T.lesson) {
    if (T.correct >= LESSON_PASS) {
      for (const t of LESSON_BY_ID[T.lesson].teks) skillRec(t).learned = today();
      confetti(); sndWin();
    }
    save();
    return render();
  }
  const n = T.qs.length, pct = T.correct / n, d = dayRec();
  let earned = 0;
  if (T.points) {
    // Best score of the day counts: a better retake adds only the difference, a lower one adds nothing.
    const isQuiz = T.topic === "quiz";
    const score = T.correct * (isQuiz ? QUIZ_STAR_EACH : TEST_STAR_EACH);
    const prev = d.best[T.topic], first = isQuiz ? !d.reviewDone : !d.testDone;
    const label = isQuiz ? "🧠 Review quiz" : "🏫 Daily Test";
    if (first) {
      earned = score;
      addStars(score, `${label}: ${T.correct}/${n}`);
    } else if (score > prev) {
      earned = score - prev;
      addStars(earned, `${label} retake: ${T.correct}/${n}, new best (was ${fmtNum(prev)})`);
      T.notes.push(`🏆 New best today! You had ${fmtNum(prev)} ⭐, now ${fmtNum(score)} ⭐, so +${fmtNum(earned)} ⭐.`);
    } else T.notes.push(`Your best today is still ${fmtNum(prev)} ⭐, so no new stars. Retake with new questions to beat it!`);
    d.best[T.topic] = Math.max(prev, score);
    if (isQuiz && first) {
      d.reviewDone = true;
      const bonus = bumpStreak();
      if (bonus) { earned += bonus; T.notes.push(`🔥 ${S.streak.count}-day streak bonus: +${bonus} ⭐`); }
      else T.notes.push(`🔥 Streak: ${S.streak.count} day${S.streak.count === 1 ? "" : "s"}. See you tomorrow!`);
    }
    if (!isQuiz) { d.testDone = true; d.testScore = `${d.best.daily / TEST_STAR_EACH}/${n}`; }
    setIP(T.topic, null);
  } else T.notes.push("Practice test, so no stars. The Daily Test and Review Quiz earn stars!");
  T.finishedAt = T.finishedAt || Date.now();
  S.tests.push({ date: today(), topic: T.topic, score: T.correct, total: n, secs: Math.round((Date.now() - T.start) / 1000) });
  if (S.tests.length > 500) S.tests = S.tests.slice(-500);
  d.tests++;
  if (checkDailyGoal()) T.notes.push("🎉 Daily Review and Daily Test both done today. Awesome!");
  T.earned = earned;
  save();
  if (pct >= 0.8 || d.goalDone) { confetti(); sndWin(); }
  render();
}
function startPractice(spec) {
  const [deck, fam] = spec.split(":");
  let cards = deckCards(deck);
  if (fam !== "all") {
    const f = Number(fam);
    cards = cards.filter((c) => (deck === "sub" ? c.row === f : c.row === f));
    if (deck === "mul") cards = cards.filter((c) => c.col > 0 || f === 0);
  } else cards = shuffle([...cards]);
  P = { cards, idx: 0, flipped: false };
  go("practice");
}

function handleKey(k) {
  if (locked) return;
  if (k === "del") input = input.slice(0, -1);
  else if (k === "ok") {
    if (view === "review") return submitReview();
    if (view === "test") { if (input !== "") answerTest(input); return; }
    if (view === "gate") {
      if (input === S.settings.pin) { gateOk = true; go("grownups"); }
      else { input = ""; toast("That PIN isn't right."); render(); }
      return;
    }
  } else if (input.length < (view === "gate" ? 4 : 6)) input += k;
  // Update only the entry text so the flashcard doesn't re-animate.
  const entry = $(".entry");
  if (entry) {
    if (view === "gate") entry.textContent = input ? "•".repeat(input.length) : "PIN";
    else entry.textContent = input || (view === "test" ? "type your answer" : "?");
    entry.classList.toggle("empty", !input);
  }
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, [data-act]");
  if (!t || t.disabled) return;
  const ds = t.dataset;
  if (ds.go) return go(ds.go);
  if (ds.key !== undefined) return handleKey(ds.key);
  if (ds.test) return startTest(ds.test);
  if (ds.choice !== undefined) return answerTest(ds.choice);
  if (ds.pick !== undefined) {
    if (locked) return;
    T.picked = T.picked.includes(ds.pick) ? T.picked.filter((x) => x !== ds.pick) : [...T.picked, ds.pick];
    t.classList.toggle("on", T.picked.includes(ds.pick));
    return;
  }
  if (ds.practice) return startPractice(ds.practice);
  if (ds.lesson) return openLesson(ds.lesson);
  if (ds.pdeck) { progressDeck = ds.pdeck; return render(); }
  if (ds.redeem) return redeemPrize(ds.redeem);
  if (ds.cancelreq) return cancelRequest(ds.cancelreq);
  if (ds.delprize || ds.approve || ds.decline) {
    if (view !== "grownups" || (S.settings.pin && !gateOk)) return go("grownups"); // PIN check
    if (ds.delprize) { S.prizes = S.prizes.filter((p) => p.id !== ds.delprize); save(); return render(); }
    return decideRequest(ds.approve || ds.decline, !!ds.approve);
  }
  const act = ds.act;
  if (act && ACTIONS[act]) ACTIONS[act](t);
});
document.addEventListener("change", (e) => {
  if (e.target.id === "importFile" && e.target.files[0]) importData(e.target.files[0]);
});
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, select, textarea")) {
    if (e.key === "Enter" && e.target.id === "nameInput") ACTIONS.saveName();
    return;
  }
  if (!["review", "test", "gate"].includes(view)) return;
  if (e.key === "Enter" && locked && $("[data-act=reviewNext]")) { ACTIONS.reviewNext(); return; }
  if (/^[0-9]$/.test(e.key)) handleKey(e.key);
  else if (e.key === "Backspace") handleKey("del");
  else if (e.key === "Enter") handleKey("ok");
});

// Child asks for a prize: the stars are held (taken off) right away so they can't be spent twice,
// and the request waits for a grown-up. Declined or canceled requests give the stars back.
function redeemPrize(id) {
  const p = S.prizes.find((x) => x.id === id);
  if (!p || S.stars < p.cost) return;
  if (!confirm(`Ask for "${p.name}" for ${fmtNum(p.cost)} stars?\n\nA grown-up will approve it. Your stars are held until then.`)) return;
  S.stars -= p.cost;
  S.redemptions.push({ id: "r" + Date.now(), date: today(), icon: p.icon || "🎁", name: p.name, cost: p.cost, status: "pending" });
  S.log.push({ d: today(), r: `⏳ Asked for: ${p.name}`, n: -p.cost });
  save(); sndWin(); confetti();
  toast(`⏳ <b>${esc(p.name)}</b>: pending parent approval. Go tell a grown-up!`, 6000);
  render();
}
function cancelRequest(id) {
  const r = S.redemptions.find((x) => x.id === id && x.status === "pending");
  if (!r || !confirm(`Cancel your request for "${r.name}"? You'll get your ${fmtNum(r.cost)} stars back.`)) return;
  r.status = "canceled"; r.decided = today();
  S.stars += r.cost;
  S.log.push({ d: today(), r: `↩️ Canceled: ${r.name} (stars back)`, n: r.cost, back: true });
  save(); render();
}
function decideRequest(id, approve) {
  const r = S.redemptions.find((x) => x.id === id && x.status === "pending");
  if (!r) return;
  r.status = approve ? "approved" : "declined"; r.decided = today();
  if (approve) { S.log.push({ d: today(), r: `✅ Prize approved: ${r.name}`, n: 0 }); toast(`✅ Approved: ${esc(r.name)}`); }
  else { S.stars += r.cost; S.log.push({ d: today(), r: `❌ Prize declined: ${r.name} (stars back)`, n: r.cost, back: true }); toast(`Declined. ${fmtNum(r.cost)} stars given back.`); }
  save(); render();
}
function exportData() {
  const blob = new Blob([JSON.stringify({ app: "MathStars", exported: new Date().toISOString(), data: S }, null, 1)], { type: "application/json" });
  const file = `math-stars-backup-${today()}.json`;
  if (navigator.canShare && navigator.share) {
    const f = new File([blob], file, { type: "application/json" });
    if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: "Math Stars backup" }).catch(() => {}); return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importData(fileObj) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const obj = JSON.parse(reader.result);
      const data = obj && obj.app === "MathStars" ? obj.data : null;
      if (!data || typeof data.cards !== "object") throw new Error("not a backup");
      if (!confirm("Replace all progress on this device with this backup?")) return;
      S = migrate(data);
      save();
      toast("Backup restored ✓");
      render();
    } catch (e) { toast("That file isn't a Math Stars backup."); }
  };
  reader.readAsText(fileObj);
}

const ACTIONS = {
  retakeQuiz() {
    T = getIP("quiz");
    if (T) return resumeTest();
    if (!dayRec().reviewDone) return startReview();
    T = newTest("quiz");
    setIP("quiz", T);
    save();
    toast(`All new questions! Your best today is ${fmtNum(dayRec().best.quiz)} ⭐. Only a higher score adds stars.`, 4500);
    go("test");
  },
  retakeDaily() { startTest("daily"); },
  extraReview() { startReview(); },
  lessonNext() { if (L.step < L.screens.length - 1) { L.step++; render(); window.scrollTo(0, 0); } },
  lessonPrev() { if (L.step > 0) { L.step--; render(); window.scrollTo(0, 0); } },
  lessonPractice() {
    const lesson = view === "lesson" ? L.lesson : LESSON_BY_ID[T.lesson]; // from the lesson, or "Try again" on its results
    T = { topic: "lesson", lesson: lesson.id, exam: false, points: false, qs: lessonQuestions(lesson), idx: 0, correct: 0, results: [], picked: [], start: Date.now(), earned: 0, notes: [], deadline: null };
    go("test");
  },
  saveName() {
    const v = ($("#nameInput").value || "").trim();
    if (!v) { toast("Type your name first 🙂"); return; }
    S.name = v.slice(0, 20);
    save();
    go("home");
  },
  startReview,
  submitMulti() {
    if (!T.picked.length) { toast("Tap every answer that fits, then press Check."); return; }
    answerTest([...T.picked]);
  },
  reviewNext() { R.idx++; input = ""; locked = false; render(); },
  flip() { P.flipped = !P.flipped; $(".flash").classList.toggle("flipped", P.flipped); },
  nextCard() { if (P.idx >= P.cards.length - 1) return go("practicePick"); P.idx++; P.flipped = false; render(); },
  prevCard() { if (P.idx > 0) { P.idx--; P.flipped = false; render(); } },
  shuffleCards() { shuffle(P.cards); P.idx = 0; P.flipped = false; render(); },
  grownups() { go("grownups"); },
  awardSchool() {
    if (view !== "grownups" || (S.settings.pin && !gateOk)) return go("grownups");
    const what = $("#schoolWhat").value.trim(), n = Math.round(Number($("#schoolStars").value));
    if (!(n > 0 && n <= 1000)) { toast("Enter 1 to 1,000 stars."); return; }
    addStars(n, `📝 School test${what ? ": " + what.slice(0, 40) : ""}`);
    save(); toast(`+${fmtNum(n)} ⭐ given for the school test!`); render();
  },
  saveSettings() {
    const st = S.settings;
    const name = $("#setName").value.trim();
    if (name) S.name = name.slice(0, 20);
    document.querySelectorAll("[data-deck]").forEach((cb) => { st.decks[cb.dataset.deck] = cb.checked; });
    if (!enabledDecks().length) { st.decks.mul = true; toast("At least one deck must stay on, so Multiplication is on."); }
    st.dailyCards = Number($("#setDaily").value);
    st.newPerDay = Number($("#setNew").value);
    st.testLength = Number($("#setTestLen").value);
    st.sound = $("#setSound").checked;
    save();
    toast("Settings saved ✓");
    render();
  },
  addPrize() {
    const name = $("#prizeName").value.trim(), cost = Math.round(Number($("#prizeCost").value));
    if (!name || !(cost > 0)) { toast("Enter a prize name and a star cost."); return; }
    S.prizes.push({ id: "p" + Date.now(), icon: "🎁", name: name.slice(0, 40), cost: Math.min(cost, 9999) });
    S.prizes.sort((a, b) => a.cost - b.cost);
    save(); render();
  },
  setPin() {
    const v = $("#pinNew").value.trim();
    if (!/^\d{4}$/.test(v)) { toast("The PIN must be 4 digits."); return; }
    S.settings.pin = v; gateOk = true; save(); toast("PIN set ✓"); render();
  },
  clearPin() { S.settings.pin = ""; save(); toast("PIN removed"); render(); },
  exportData,
  checkUpdate() {
    if (!swReg) { toast("Updates work once the app is installed from the website."); return; }
    swReg.update().then(() => toast(swReg.installing || swReg.waiting ? "Updating…" : `You have the latest version (${APP_VERSION}).`)).catch(() => toast("Couldn't check. Are you online?"));
  },
  resetAll() {
    if (!confirm("Erase ALL progress, stars and settings on this device? This can't be undone.")) return;
    if (!confirm("Are you really sure?")) return;
    S = defaultState(); save(); gateOk = false; go("onboard");
  },
};

/* ------------------------------------------------------------------ install + updates */
let swReg = null;
let pendingReload = false;
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").then((reg) => {
    swReg = reg;
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch(() => {});
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) { hadController = true; return; } // first install, nothing to refresh
    // Don't interrupt a review or test: wait until the child is back on the home screen.
    if (["review", "test", "practice"].includes(view)) pendingReload = true;
    else location.reload();
  });
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// New day while the app stayed open? Re-render the home screen when it comes back.
let lastDay = today();
document.addEventListener("visibilitychange", () => {
  // Switching away from the app locks the grown-ups area.
  if (document.visibilityState === "hidden" && (view === "grownups" || view === "gate")) go("home");
  if (document.visibilityState === "visible" && today() !== lastDay) { lastDay = today(); if (view === "home") render(); }
});

render();
