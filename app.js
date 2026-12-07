/* Math Stars: flashcards, tests and rewards for 3rd-grade math.
   Everything is stored on the device (localStorage). No accounts, no network needed after install.
   When you change this file, bump APP_VERSION here AND in sw.js so phones pick up the update. */
"use strict";

const APP_VERSION = "1.0.0";
const STORE_KEY = "mathstars.v1";
// Days until a card comes back, by Leitner box (box 1 = tomorrow ... box 5 = two weeks).
const INTERVALS = [0, 1, 2, 4, 7, 14];
const MASTERED_BOX = 4;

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
    streak: { count: 0, best: 0, last: null },
    cards: {},      // card id -> { box, due, right, wrong, last }
    days: {},       // "YYYY-MM-DD" -> { reviewed, newIntroduced, reviewDone, tests, goalDone }
    tests: [],      // { date, topic, score, total, secs }
    badges: {},     // badge id -> date earned
    stickers: [],   // emoji owned
    prizes: [
      { id: "p1", name: "Pick a family movie", cost: 150 },
      { id: "p2", name: "Extra 20 minutes of play time", cost: 100 },
    ],
    redemptions: [], // { date, name, cost }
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
  for (const k of Object.keys(d)) if (!(k in s)) s[k] = d[k];
  s.settings = Object.assign({}, d.settings, s.settings);
  s.settings.decks = Object.assign({}, d.settings.decks, s.settings.decks);
  s.streak = Object.assign({}, d.streak, s.streak);
  return s;
}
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
  if (!S.days[ds]) S.days[ds] = { reviewed: 0, newIntroduced: 0, reviewDone: false, tests: 0, goalDone: false };
  return S.days[ds];
}
function addStars(n) {
  if (n <= 0) return;
  S.stars += n;
  S.lifetimeStars += n;
}
function currentStreak() {
  const t = today();
  if (S.streak.last === t || S.streak.last === addDays(t, -1)) return S.streak.count;
  return 0;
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

/* ------------------------------------------------------------------ test question generators */
const NAMES = ["Maya", "Leo", "Ava", "Sam", "Zoe", "Eli", "Nia", "Omar", "Lily", "Ben", "Rosa", "Kai", "Jade", "Max"];

function fracHTML(s) {
  const [n, d] = String(s).split("/");
  return `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
}
function vertical(a, op, b) {
  return `<div class="vert"><div>${a}</div><div><span class="op">${op}</span>${b}</div></div>`;
}
function mcChoices(correct, distractors, n = 4) {
  const set = [...new Set(distractors.map(String))].filter((x) => x !== String(correct));
  return shuffle([String(correct), ...shuffle(set).slice(0, n - 1)]);
}

function genMul() {
  const a = rand(0, 10) < 1 ? rand(0, 1) : rand(2, 10), b = rand(2, 10);
  if (Math.random() < 0.2 && a > 0) return { key: `m?${a}${b}`, kind: "num", prompt: `<div class="eq">${a} × <span class="blank">?</span> = ${a * b}</div>`, answer: b, show: `${a} × ${b} = ${a * b}` };
  return { key: `m${a}x${b}`, kind: "num", prompt: `<div class="eq">${a} × ${b} = <span class="blank">?</span></div>`, answer: a * b, show: `${a} × ${b} = ${a * b}` };
}
function genDiv() {
  const b = rand(2, 10), q = rand(1, 10), n = b * q;
  if (Math.random() < 0.2) return { key: `d?${n}${q}`, kind: "num", prompt: `<div class="eq">${n} ÷ <span class="blank">?</span> = ${q}</div>`, answer: b, show: `${n} ÷ ${b} = ${q}` };
  return { key: `d${n}/${b}`, kind: "num", prompt: `<div class="eq">${n} ÷ ${b} = <span class="blank">?</span></div>`, answer: q, show: `${n} ÷ ${b} = ${q}` };
}
function genAddSub() {
  if (Math.random() < 0.5) {
    const a = rand(100, 850), b = rand(15, Math.min(899, 999 - a));
    return { key: `a${a}+${b}`, kind: "num", prompt: vertical(a, "+", b), answer: a + b, show: `${a} + ${b} = ${a + b}` };
  }
  const a = rand(200, 999), b = rand(15, a - 20);
  return { key: `s${a}-${b}`, kind: "num", prompt: vertical(a, "−", b), answer: a - b, show: `${a} − ${b} = ${a - b}` };
}
function genRound() {
  const n = rand(101, 989), to = pick([10, 100]);
  const ans = Math.round(n / to) * to;
  return { key: `r${n}${to}`, kind: "num", prompt: `<div class="ask">Round <b>${n}</b> to the nearest <b>${to === 10 ? "ten" : "hundred"}</b>.</div>`, answer: ans, show: `${n} rounds to ${ans}` };
}
function fracBar(n, d) {
  const w = 300, h = 60, pw = w / d;
  let rects = "";
  for (let i = 0; i < d; i++) rects += `<rect x="${i * pw + 2}" y="2" width="${pw - 4}" height="${h - 4}" rx="6" fill="${i < n ? "#FFC83D" : "#fff"}" stroke="#3b2a8f" stroke-width="3"/>`;
  return `<svg class="fracbar" viewBox="0 0 ${w} ${h}" role="img" aria-label="bar with ${d} parts, ${n} shaded">${rects}</svg>`;
}
function genFrac() {
  const type = rand(1, 3);
  if (type === 1) {
    const d = pick([2, 3, 4, 6, 8]), n = rand(1, d - 1);
    const correct = `${n}/${d}`;
    // Believable wrong answers: unshaded part, wrong number of parts, shaded vs. unshaded count.
    const pool = [`${d - n}/${d}`, `${n}/${d + 1}`, `${n}/${d - n}`, `${n + 1}/${d}`, `${n}/${d * 2}`, `${d - n}/${d + 1}`]
      .filter((f) => { const [a, b] = f.split("/").map(Number); return b > 1 && a > 0 && a <= b; });
    const choices = mcChoices(correct, pool);
    return { key: `fs${n}/${d}`, kind: "mc", frac: true, prompt: `<div class="ask">What fraction is shaded?</div>${fracBar(n, d)}`, choices, answer: correct, show: `${n} out of ${d} parts = ${n}/${d}` };
  }
  if (type === 2) {
    const [a, b] = shuffle([2, 3, 4, 6, 8]).slice(0, 2);
    const correct = `1/${Math.min(a, b)}`;
    return { key: `fu${a}${b}`, kind: "mc", frac: true, prompt: `<div class="ask">Which fraction is <b>greater</b>?</div>`, choices: shuffle([`1/${a}`, `1/${b}`]), answer: correct, show: `1/${Math.min(a, b)} is greater. Fewer pieces means bigger pieces!` };
  }
  const d = pick([4, 6, 8]);
  const [x, y] = shuffle(Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, 2);
  const smaller = Math.random() < 0.4;
  const correct = `${smaller ? Math.min(x, y) : Math.max(x, y)}/${d}`;
  return { key: `fc${x}${y}${d}${smaller}`, kind: "mc", frac: true, prompt: `<div class="ask">Which fraction is <b>${smaller ? "smaller" : "greater"}</b>?</div>`, choices: shuffle([`${x}/${d}`, `${y}/${d}`]), answer: correct, show: `${correct} is ${smaller ? "smaller" : "greater"}. Same size pieces, so compare the top numbers.` };
}
function clockSVG(h, m) {
  const hourAng = ((h % 12) + m / 60) * 30, minAng = m * 6;
  let ticks = "", nums = "";
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, r1 = big ? 80 : 85;
    const a = (i * 6 * Math.PI) / 180;
    ticks += `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + 90 * Math.sin(a)}" y2="${100 - 90 * Math.cos(a)}" stroke="#3b2a8f" stroke-width="${big ? 3 : 1}"/>`;
  }
  for (let i = 1; i <= 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    nums += `<text x="${100 + 66 * Math.sin(a)}" y="${100 - 66 * Math.cos(a) + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#3b2a8f">${i}</text>`;
  }
  return `<svg class="clock" viewBox="0 0 200 200" role="img" aria-label="analog clock">
    <circle cx="100" cy="100" r="95" fill="#fff" stroke="#3b2a8f" stroke-width="6"/>${ticks}${nums}
    <line x1="100" y1="100" x2="100" y2="52" stroke="#3b2a8f" stroke-width="8" stroke-linecap="round" transform="rotate(${hourAng} 100 100)"/>
    <line x1="100" y1="100" x2="100" y2="22" stroke="#EF4444" stroke-width="5" stroke-linecap="round" transform="rotate(${minAng} 100 100)"/>
    <circle cx="100" cy="100" r="7" fill="#3b2a8f"/></svg>`;
}
function genTime() {
  const h = rand(1, 12), m = Math.random() < 0.7 ? rand(0, 11) * 5 : rand(0, 59);
  const t = (hh, mm) => `${hh}:${String(mm).padStart(2, "0")}`;
  const correct = t(h, m);
  const choices = mcChoices(correct, [t((h % 12) + 1, m), t(h, (m + 5) % 60), t(h, (m + 55) % 60), t(m === 0 ? 12 : Math.max(1, Math.round(m / 5)), (h * 5) % 60), t(h === 1 ? 12 : h - 1, m)]);
  return { key: `t${h}${m}`, kind: "mc", prompt: `<div class="ask">What time does the clock show?</div>${clockSVG(h, m)}`, choices, answer: correct, show: `The clock shows ${correct}` };
}
function genWord() {
  const name = pick(NAMES);
  const kind = rand(1, 5);
  if (kind === 1) {
    const a = rand(3, 9), b = rand(3, 10);
    return { key: `w1${a}${b}`, kind: "num", prompt: `<div class="ask word">${name} has <b>${a}</b> boxes of crayons. Each box has <b>${b}</b> crayons. How many crayons are there in all?</div>`, answer: a * b, show: `${a} × ${b} = ${a * b} crayons` };
  }
  if (kind === 2) {
    const b = rand(2, 9), q = rand(2, 10);
    return { key: `w2${b}${q}`, kind: "num", prompt: `<div class="ask word"><b>${b * q}</b> stickers are shared equally by <b>${b}</b> friends. How many stickers does each friend get?</div>`, answer: q, show: `${b * q} ÷ ${b} = ${q} stickers each` };
  }
  if (kind === 3) {
    const a = rand(120, 600), b = rand(40, 350);
    return { key: `w3${a}${b}`, kind: "num", prompt: `<div class="ask word">The school library has <b>${a}</b> books. It gets <b>${b}</b> new books. How many books does it have now?</div>`, answer: a + b, show: `${a} + ${b} = ${a + b} books` };
  }
  if (kind === 4) {
    const a = rand(300, 900), b = rand(50, a - 50);
    return { key: `w4${a}${b}`, kind: "num", prompt: `<div class="ask word">${name} scored <b>${a}</b> points in a game, then lost <b>${b}</b> points. How many points does ${name} have left?</div>`, answer: a - b, show: `${a} − ${b} = ${a - b} points` };
  }
  const a = rand(2, 6), b = rand(4, 10), c = rand(1, a * b - 1);
  return { key: `w5${a}${b}${c}`, kind: "num", prompt: `<div class="ask word">${name} buys <b>${a}</b> packs of pencils with <b>${b}</b> pencils in each pack, then gives away <b>${c}</b>. How many pencils are left?</div>`, answer: a * b - c, show: `${a} × ${b} = ${a * b}, then ${a * b} − ${c} = ${a * b - c} pencils` };
}

const TOPICS = {
  mul: { name: "Multiplication", icon: "✖️", gen: genMul },
  div: { name: "Division", icon: "➗", gen: genDiv },
  addsub: { name: "Add & Subtract", sub: "up to 1,000", icon: "➕", gen: genAddSub },
  round: { name: "Rounding", icon: "🎯", gen: genRound },
  frac: { name: "Fractions", icon: "🍕", gen: genFrac },
  time: { name: "Telling Time", icon: "🕒", gen: genTime },
  word: { name: "Word Problems", icon: "📖", gen: genWord },
  mixed: { name: "Mix of Everything", icon: "🎲", gen: () => TOPICS[pick(["mul", "div", "addsub", "round", "frac", "time", "word"])].gen() },
};
function buildTest(topic, n) {
  const qs = [], keys = new Set();
  let tries = 0;
  while (qs.length < n && tries < n * 30) {
    tries++;
    const q = TOPICS[topic].gen();
    if (keys.has(q.key)) continue;
    keys.add(q.key);
    qs.push(q);
  }
  return qs;
}

/* ------------------------------------------------------------------ rewards */
const STICKERS = [
  ["🐶", "Puppy", 10], ["🐱", "Kitty", 10], ["🐸", "Frog", 10], ["🍕", "Pizza", 15], ["🍩", "Donut", 15],
  ["🐢", "Turtle", 15], ["🦊", "Fox", 20], ["🐼", "Panda", 20], ["⚽", "Soccer Ball", 20], ["🦁", "Lion", 25],
  ["🐙", "Octopus", 25], ["🦋", "Butterfly", 25], ["🌈", "Rainbow", 30], ["🐬", "Dolphin", 30], ["🎸", "Guitar", 35],
  ["🚀", "Rocket", 40], ["🦖", "T-Rex", 40], ["🦄", "Unicorn", 50], ["🐉", "Dragon", 60], ["🪐", "Planet", 75],
  ["🏆", "Trophy", 80], ["👑", "Crown", 100], ["💎", "Diamond", 120], ["🌟", "Superstar", 150],
];
const BADGES = [
  { id: "first_review", icon: "🃏", name: "First Review", desc: "Finish your first daily review", test: () => Object.values(S.days).some((d) => d.reviewDone) },
  { id: "first_test", icon: "📝", name: "Test Taker", desc: "Finish your first test", test: () => S.tests.length >= 1 },
  { id: "perfect", icon: "💯", name: "Perfect Score", desc: "Get every question right on a test", test: () => S.tests.some((t) => t.score === t.total) },
  { id: "streak3", icon: "🔥", name: "On Fire", desc: "Review 3 days in a row", test: () => S.streak.best >= 3 },
  { id: "streak7", icon: "📅", name: "Week Warrior", desc: "Review 7 days in a row", test: () => S.streak.best >= 7 },
  { id: "streak30", icon: "🗓️", name: "Math Machine", desc: "Review 30 days in a row", test: () => S.streak.best >= 30 },
  { id: "goal5", icon: "🎯", name: "Goal Getter", desc: "Complete your daily goal 5 times", test: () => Object.values(S.days).filter((d) => d.goalDone).length >= 5 },
  { id: "tests10", icon: "🧠", name: "Brain Builder", desc: "Finish 10 tests", test: () => S.tests.length >= 10 },
  { id: "cards25", icon: "⭐", name: "Fact Finder", desc: "Master 25 flashcards", test: () => Object.values(S.cards).filter((c) => c.box >= MASTERED_BOX).length >= 25 },
  { id: "cards100", icon: "🌠", name: "Fact Wizard", desc: "Master 100 flashcards", test: () => Object.values(S.cards).filter((c) => c.box >= MASTERED_BOX).length >= 100 },
  { id: "mul_all", icon: "✖️", name: "Times Table Champ", desc: "Master every multiplication card", test: () => masteredCount("mul") === deckCards("mul").length },
  { id: "div_all", icon: "➗", name: "Division Detective", desc: "Master every division card", test: () => masteredCount("div") === deckCards("div").length },
  { id: "stars500", icon: "🤩", name: "Star Collector", desc: "Earn 500 stars in all", test: () => S.lifetimeStars >= 500 },
];
function checkBadges() {
  for (const b of BADGES) {
    if (!S.badges[b.id] && b.test()) {
      S.badges[b.id] = today();
      toast(`${b.icon} New badge: <b>${esc(b.name)}</b>!`);
    }
  }
}
const STREAK_BONUS = { 3: 15, 7: 30, 14: 50, 30: 100 };
function bumpStreak() {
  const t = today();
  if (S.streak.last === t) return 0;
  S.streak.count = S.streak.last === addDays(t, -1) ? S.streak.count + 1 : 1;
  S.streak.last = t;
  S.streak.best = Math.max(S.streak.best, S.streak.count);
  const bonus = STREAK_BONUS[S.streak.count] || 0;
  addStars(bonus);
  return bonus;
}
// Returns bonus stars if today's goal (review + test) just got completed.
function checkDailyGoal() {
  const d = dayRec();
  if (!d.goalDone && d.reviewDone && d.tests >= 1) {
    d.goalDone = true;
    addStars(10);
    return 10;
  }
  return 0;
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
let rewardsTab = "shop";

function go(v) {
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
      <p class="lead">Practice math, earn stars, collect stickers!</p>
      <label class="field"><span>What's your name?</span>
        <input id="nameInput" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Type your name"></label>
      <button class="btn big primary" data-act="saveName">Let's go! 🚀</button>
    </div>`;
  },

  home() {
    const d = dayRec();
    const streak = currentStreak();
    const goalDone = d.reviewDone && d.tests >= 1;
    return `<div class="home">
      <div class="hello">
        <div><div class="hi">Hi, ${esc(S.name || "friend")}! 👋</div><div class="sub">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div></div>
        <div class="stats"><span class="pill big">⭐ ${fmtNum(S.stars)}</span><span class="pill big fire ${streak ? "" : "dim"}">🔥 ${streak}</span></div>
      </div>
      <section class="card goal ${goalDone ? "done" : ""}">
        <h2>${goalDone ? "🎉 Today's goal: done!" : "🎯 Today's goal"}</h2>
        <div class="goal-row ${d.reviewDone ? "ok" : ""}"><span class="check">${d.reviewDone ? "✓" : ""}</span>Do your daily flashcard review <span class="reward">+10 ⭐</span></div>
        <div class="goal-row ${d.tests >= 1 ? "ok" : ""}"><span class="check">${d.tests >= 1 ? "✓" : ""}</span>Finish a test <span class="reward">+⭐</span></div>
        <div class="goal-row bonus ${goalDone ? "ok" : ""}"><span class="check">${goalDone ? "✓" : ""}</span>Do both for a bonus <span class="reward">+10 ⭐</span></div>
      </section>
      <div class="menu">
        <button class="tile purple" data-act="startReview"><span class="ti">🃏</span><span>${d.reviewDone ? "Extra Review" : "Daily Review"}</span></button>
        <button class="tile blue" data-go="testPick"><span class="ti">📝</span><span>Take a Test</span></button>
        <button class="tile green" data-go="practicePick"><span class="ti">🔁</span><span>Practice Cards</span></button>
        <button class="tile yellow" data-go="rewards"><span class="ti">🏆</span><span>Rewards</span></button>
        <button class="tile pink wide" data-go="progress"><span class="ti">📊</span><span>My Progress</span></button>
      </div>
      <button class="link" data-act="grownups">⚙️ Grown-ups</button>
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
      ${R.earned ? `<div class="earned">+${R.earned} ⭐</div>` : `<p class="muted">Extra reviews help your brain, even without stars!</p>`}
      ${R.notes.map((n) => `<p class="note">${n}</p>`).join("")}
      <button class="btn big primary" data-go="home">Back home</button>
    </div>`;
  },

  /* ---- tests ---- */
  testPick() {
    return `${header("Take a Test")}
      <p class="lead pad">Pick a test. You get a ⭐ for every right answer, plus bonus stars for 80% or more!</p>
      <div class="topic-list">${Object.entries(TOPICS).map(([k, t]) => {
        const last = [...S.tests].reverse().find((x) => x.topic === k);
        return `<button class="topic" data-test="${k}"><span class="ti">${t.icon}</span><span class="tn">${t.name}${t.sub ? `<small>${t.sub}</small>` : ""}</span>${last ? `<span class="best">${last.score}/${last.total}</span>` : ""}</button>`;
      }).join("")}</div>`;
  },
  test() {
    if (!T) return VIEWS.home();
    if (T.idx >= T.qs.length) return VIEWS.testDone();
    const q = T.qs[T.idx];
    const pct = Math.round((T.idx / T.qs.length) * 100);
    let answerArea;
    if (q.kind === "mc") {
      answerArea = `<div class="choices ${q.choices.length === 2 ? "two" : ""}">${q.choices.map((c) => `<button class="choice" data-choice="${esc(c)}">${q.frac ? fracHTML(c) : esc(c)}</button>`).join("")}</div>`;
    } else {
      answerArea = `<div class="answer-box"><span class="entry ${input ? "" : "empty"}">${input || "type your answer"}</span></div>${keypad()}`;
    }
    return `${header(`${TOPICS[T.topic].icon} ${TOPICS[T.topic].name}`, "testPick")}
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="count">Question ${T.idx + 1} of ${T.qs.length}</div>
      <div class="question" id="question">${q.prompt}</div>
      <div id="feedback" class="feedback"></div>
      ${answerArea}`;
  },
  testDone() {
    const pct = Math.round((T.correct / T.qs.length) * 100);
    const msg = pct === 100 ? "Perfect score! You're a math star! 🌟" : pct >= 80 ? "Awesome work! 💪" : pct >= 60 ? "Good job! Keep practicing! 👍" : "Nice try! Practice makes progress. 🌱";
    const missed = T.results.filter((r) => !r.ok);
    return `<div class="center-screen">
      <div class="score-ring" style="--p:${pct}"><span>${T.correct}/${T.qs.length}</span></div>
      <h1 class="title">${msg}</h1>
      <div class="earned">+${T.earned} ⭐</div>
      ${T.notes.map((n) => `<p class="note">${n}</p>`).join("")}
      ${missed.length ? `<div class="card missed"><h2>Let's look at these again</h2>${missed.map((r) => `<div class="miss"><span class="you">You said ${esc(r.given)}</span><span>${esc(r.show)}</span></div>`).join("")}</div>` : ""}
      <div class="row"><button class="btn" data-test="${T.topic}">Try again</button><button class="btn primary" data-go="home">Home</button></div>
    </div>`;
  },

  /* ---- practice (free flip-through, no grading) ---- */
  practicePick() {
    const fam = (deck, label) => `<div class="fam-group"><h3>${DECKS[deck].emoji} ${label}</h3><div class="fams">${Array.from({ length: 11 }, (_, i) => i).filter((i) => !(deck === "div" && i === 0)).map((i) => `<button class="fam" data-practice="${deck}:${i}">${DECKS[deck].sym}${i}</button>`).join("")}<button class="fam all" data-practice="${deck}:all">All</button></div></div>`;
    return `${header("Practice Cards")}
      <p class="lead pad">Tap a card to flip it. Practice any table you like!</p>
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
    const tabs = [["shop", "🛍️ Sticker Shop"], ["book", "📒 My Stickers"], ["badges", "🏅 Badges"], ["prizes", "🎁 Prizes"]];
    let body = "";
    if (rewardsTab === "shop") {
      body = `<div class="grid stickers">${STICKERS.map(([e, n, cost]) => {
        const owned = S.stickers.includes(e);
        return `<button class="sticker ${owned ? "owned" : ""} ${!owned && S.stars < cost ? "poor" : ""}" data-buy="${e}"><span class="se">${e}</span><span class="sn">${n}</span><span class="sc">${owned ? "✓ Yours" : `⭐ ${cost}`}</span></button>`;
      }).join("")}</div>`;
    } else if (rewardsTab === "book") {
      body = S.stickers.length
        ? `<div class="book">${S.stickers.map((e) => `<span>${e}</span>`).join("")}</div><p class="muted center">${S.stickers.length} of ${STICKERS.length} stickers collected</p>`
        : `<p class="empty-msg">No stickers yet. Earn stars and visit the shop! 🛍️</p>`;
    } else if (rewardsTab === "badges") {
      body = `<div class="badges">${BADGES.map((b) => `<div class="badge ${S.badges[b.id] ? "got" : ""}"><span class="bi">${S.badges[b.id] ? b.icon : "🔒"}</span><div><b>${b.name}</b><small>${b.desc}</small></div></div>`).join("")}</div>`;
    } else {
      body = S.prizes.length
        ? `<p class="muted center">Save your stars for a real prize from a grown-up!</p><div class="prizes">${S.prizes.map((p) => `<div class="prize"><div><b>🎁 ${esc(p.name)}</b><div class="bar-mini"><div style="width:${Math.min(100, (S.stars / p.cost) * 100)}%"></div></div><small>⭐ ${fmtNum(S.stars)} / ${fmtNum(p.cost)}</small></div><button class="btn ${S.stars >= p.cost ? "primary" : ""}" data-redeem="${p.id}" ${S.stars >= p.cost ? "" : "disabled"}>Get it!</button></div>`).join("")}</div>`
        : `<p class="empty-msg">Ask a grown-up to add prizes in the Grown-ups area.</p>`;
    }
    return `${header("Rewards")}
      <div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${rewardsTab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>
      ${body}`;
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
        ${recent.length ? `<div class="tlist">${recent.map((t) => `<div class="trow"><span>${TOPICS[t.topic] ? TOPICS[t.topic].icon + " " + TOPICS[t.topic].name : t.topic}</span><span class="muted">${niceDate(t.date)}</span><b>${t.score}/${t.total}</b></div>`).join("")}</div>` : `<p class="muted">No tests yet.</p>`}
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
    return `${header("Grown-ups")}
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
        <h2>Prizes</h2>
        <p class="muted">Real-world rewards your child can save stars for. As a guide, a full day (review + test + bonus) earns about 35–50 stars.</p>
        ${S.prizes.map((p) => `<div class="prize-edit"><span>🎁 ${esc(p.name)} · ⭐ ${p.cost}</span><button class="btn small" data-delprize="${p.id}">Remove</button></div>`).join("") || `<p class="muted">No prizes yet.</p>`}
        <div class="prize-add"><input id="prizeName" maxlength="40" placeholder="Prize, e.g. Ice cream trip"><input id="prizeCost" type="number" inputmode="numeric" min="1" max="9999" placeholder="Stars"><button class="btn" data-act="addPrize">Add</button></div>
        ${S.redemptions.length ? `<h3>Prizes earned</h3>${S.redemptions.slice().reverse().slice(0, 10).map((r) => `<div class="trow"><span>🎁 ${esc(r.name)}</span><span class="muted">${niceDate(r.date)}</span><b>⭐ ${r.cost}</b></div>`).join("")}` : ""}
      </section>
      <section class="card form">
        <h2>PIN</h2>
        <p class="muted">${st.pin ? "A PIN is set for this area." : "Add a 4-digit PIN so only grown-ups can change settings and prizes."}</p>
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
    if (firstAttempt) { gradeCard(c, false); R.missed.add(c.id); save(); }
    // Bring the card back a few cards later in this session.
    const pos = Math.min(R.queue.length, R.idx + 3);
    R.queue.splice(pos, 0, c);
  }
}
function finishReview() {
  const d = dayRec();
  if (!d.reviewDone) {
    d.reviewDone = true;
    R.earned = R.firstTry + 10;
    addStars(R.earned);
    const streakBonus = bumpStreak();
    if (streakBonus) { R.earned += streakBonus; R.notes.push(`🔥 ${S.streak.count}-day streak bonus: +${streakBonus} ⭐`); }
    else R.notes.push(`🔥 Streak: ${S.streak.count} day${S.streak.count === 1 ? "" : "s"}. Come back tomorrow!`);
    const g = checkDailyGoal();
    if (g) { R.earned += g; R.notes.push("🎯 Daily goal complete: +10 bonus ⭐"); }
    confetti(); sndWin();
  }
  checkBadges();
  save();
  view = "review";
  render();
}
function startTest(topic) {
  T = { topic, qs: buildTest(topic, S.settings.testLength), idx: 0, correct: 0, results: [], start: Date.now(), earned: 0, notes: [] };
  go("test");
}
function answerTest(given) {
  if (locked) return;
  const q = T.qs[T.idx];
  const ok = q.kind === "num" ? Number(given) === q.answer : String(given) === String(q.answer);
  locked = true;
  T.results.push({ ok, given: q.frac && given.includes("/") ? given : String(given), show: q.show });
  if (ok) T.correct++;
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
    if (b.dataset.choice === String(q.answer)) b.classList.add("right");
    else if (b.dataset.choice === String(given)) b.classList.add("wrong");
    b.disabled = true;
  });
  setTimeout(() => {
    T.idx++;
    input = "";
    locked = false;
    if (T.idx >= T.qs.length) finishTest();
    else render();
  }, ok ? 900 : 2200);
}
function finishTest() {
  const n = T.qs.length, pct = T.correct / n;
  let earned = T.correct;
  if (pct >= 0.8) { earned += 5; T.notes.push("💪 80% or better: +5 bonus ⭐"); }
  if (pct === 1) { earned += 5; T.notes.push("💯 Perfect score: +5 more ⭐"); }
  addStars(earned);
  S.tests.push({ date: today(), topic: T.topic, score: T.correct, total: n, secs: Math.round((Date.now() - T.start) / 1000) });
  if (S.tests.length > 500) S.tests = S.tests.slice(-500);
  dayRec().tests++;
  const g = checkDailyGoal();
  if (g) { earned += g; T.notes.push("🎯 Daily goal complete: +10 bonus ⭐"); }
  T.earned = earned;
  checkBadges();
  save();
  if (pct >= 0.8 || g) { confetti(); sndWin(); }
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
  } else if (input.length < (view === "gate" ? 4 : 5)) input += k;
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
  if (ds.practice) return startPractice(ds.practice);
  if (ds.tab) { rewardsTab = ds.tab; return render(); }
  if (ds.pdeck) { progressDeck = ds.pdeck; return render(); }
  if (ds.buy) return buySticker(ds.buy);
  if (ds.redeem) return redeemPrize(ds.redeem);
  if (ds.delprize) { S.prizes = S.prizes.filter((p) => p.id !== ds.delprize); save(); return render(); }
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

function buySticker(e) {
  const s = STICKERS.find((x) => x[0] === e);
  if (!s || S.stickers.includes(e)) return;
  if (S.stars < s[2]) { toast(`You need ${s[2] - S.stars} more ⭐ for the ${s[1]}.`); return; }
  if (!confirm(`Buy the ${s[1]} sticker for ${s[2]} stars?`)) return;
  S.stars -= s[2];
  S.stickers.push(e);
  save(); sndWin(); confetti(1200);
  toast(`${e} The ${esc(s[1])} sticker is yours!`);
  render();
}
function redeemPrize(id) {
  const p = S.prizes.find((x) => x.id === id);
  if (!p || S.stars < p.cost) return;
  if (!confirm(`Use ${p.cost} stars for "${p.name}"? Show a grown-up after!`)) return;
  S.stars -= p.cost;
  S.redemptions.push({ date: today(), name: p.name, cost: p.cost });
  save(); sndWin(); confetti();
  toast(`🎁 <b>${esc(p.name)}</b>! Go show a grown-up!`, 6000);
  render();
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
  saveName() {
    const v = ($("#nameInput").value || "").trim();
    if (!v) { toast("Type your name first 🙂"); return; }
    S.name = v.slice(0, 20);
    save();
    go("home");
  },
  startReview,
  reviewNext() { R.idx++; input = ""; locked = false; render(); },
  flip() { P.flipped = !P.flipped; $(".flash").classList.toggle("flipped", P.flipped); },
  nextCard() { if (P.idx >= P.cards.length - 1) return go("practicePick"); P.idx++; P.flipped = false; render(); },
  prevCard() { if (P.idx > 0) { P.idx--; P.flipped = false; render(); } },
  shuffleCards() { shuffle(P.cards); P.idx = 0; P.flipped = false; render(); },
  grownups() { if (S.settings.pin && !gateOk) go("gate"); else go("grownups"); },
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
    S.prizes.push({ id: "p" + Date.now(), name: name.slice(0, 40), cost: Math.min(cost, 9999) });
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
    if (!confirm("Erase ALL progress, stars, stickers and settings on this device? This can't be undone.")) return;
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
  if (document.visibilityState === "visible" && today() !== lastDay) { lastDay = today(); if (view === "home") render(); }
});

render();
