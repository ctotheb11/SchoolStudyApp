/* Math Stars test questions, aligned to the Texas Grade 3 math TEKS (19 TAC §111.5)
   and the four STAAR Grade 3 reporting categories.
   Loaded before app.js; uses its helpers (rand, pick, shuffle, esc, fmtNum) at call time.

   Question shape: { key, kind: "num" | "mc" | "multi", prompt (HTML), answer, choices?, frac?, show, teks }
   - num:   typed on the keypad, answer is a whole number
   - mc:    tap one choice, answer is the choice string
   - multi: "select all that apply" (a STAAR item type), answer is an array of choice strings */
"use strict";

const NAMES = ["Maya", "Leo", "Ava", "Sam", "Zoe", "Eli", "Nia", "Omar", "Lily", "Ben", "Rosa", "Kai", "Jade", "Max"];
const FRAC_DENOMS = [2, 3, 4, 6, 8]; // the TEKS limit grade 3 fractions to these denominators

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
const fracVal = (f) => { const [a, b] = String(f).split("/").map(Number); return a / b; };
// Drops wrong choices that are equal in value to the answer (e.g. 1/2 when the answer is 2/4).
const notEquivalent = (correct) => (f) => Math.abs(fracVal(f) - fracVal(correct)) > 1e-9;
const money = (cents) => "$" + (cents / 100).toFixed(2);
const clockStr = (h, m) => `${h}:${String(m).padStart(2, "0")}`;
function addMinutes(h, m, add) {
  let total = (h % 12) * 60 + m + add;
  total = ((total % 720) + 720) % 720;
  const hh = Math.floor(total / 60);
  return [hh === 0 ? 12 : hh, total % 60];
}

/* ================================================================ Category 1: Numbers & fractions */

// 3.2A/B place value to 100,000, 3.2D compare and order, 3.4I even/odd
function genPlace() {
  const type = rand(1, 5);
  if (type === 1) {
    let n, digits, pos;
    do {
      n = rand(1000, 99999);
      digits = String(n).split("");
      pos = rand(0, digits.length - 1);
    } while (digits[pos] === "0");
    const value = Number(digits[pos]) * 10 ** (digits.length - 1 - pos);
    const shown = digits.map((d, i) => (i === pos ? `<u>${d}</u>` : d));
    // put back the thousands comma
    if (digits.length > 3) shown.splice(digits.length - 3, 0, ",");
    return { key: `pv${n}${pos}`, kind: "num", teks: "3.2B", prompt: `<div class="ask">What is the <b>value</b> of the underlined digit?</div><div class="eq">${shown.join("")}</div>`, answer: value, show: `The ${digits[pos]} is worth ${fmtNum(value)}` };
  }
  if (type === 2) {
    const n = rand(1001, 99999);
    const parts = String(n).split("").map((d, i, a) => Number(d) * 10 ** (a.length - 1 - i)).filter((v) => v > 0);
    return { key: `ex${n}`, kind: "num", teks: "3.2A", prompt: `<div class="ask">Write this number in standard form:</div><div class="ask big">${parts.map(fmtNum).join(" + ")}</div>`, answer: n, show: `${parts.map(fmtNum).join(" + ")} = ${fmtNum(n)}` };
  }
  if (type === 3) {
    const a = rand(10000, 99999);
    const place = pick([10, 100, 1000]);
    const b = Math.max(1000, a + pick([-1, 1]) * rand(1, 9) * place);
    const sym = a > b ? ">" : a < b ? "<" : "=";
    return { key: `cmp${a}${b}`, kind: "mc", teks: "3.2D", prompt: `<div class="ask">Which symbol makes this true?</div><div class="eq">${fmtNum(a)} <span class="blank">?</span> ${fmtNum(b)}</div>`, choices: [">", "<", "="], answer: sym, show: `${fmtNum(a)} ${sym} ${fmtNum(b)}` };
  }
  if (type === 4) {
    const base = rand(1, 9) * 1000;
    const nums = [];
    while (nums.length < 4) { const x = base + rand(0, 999); if (!nums.includes(x)) nums.push(x); }
    const sorted = [...nums].sort((x, y) => x - y);
    const fmt = (arr) => arr.map(fmtNum).join(",  ");
    const correct = fmt(sorted);
    const choices = mcChoices(correct, [fmt([...sorted].reverse()), fmt([sorted[0], sorted[2], sorted[1], sorted[3]]), fmt([sorted[1], sorted[0], sorted[2], sorted[3]])]);
    return { key: `ord${nums.join()}`, kind: "mc", wide: true, teks: "3.2D", prompt: `<div class="ask">Which list is in order from <b>least to greatest</b>?</div>`, choices, answer: correct, show: `Least to greatest: ${correct}` };
  }
  const nums = [];
  while (nums.length < 6) { const x = rand(10, 999); if (!nums.includes(x)) nums.push(x); }
  // Make sure there is at least one even and one odd number.
  if (!nums.some((x) => x % 2 === 0)) nums[0]++;
  if (!nums.some((x) => x % 2 === 1)) nums[1]++;
  const even = Math.random() < 0.5;
  const answer = nums.filter((x) => (x % 2 === 0) === even).map(String);
  return { key: `eo${nums.join()}${even}`, kind: "multi", teks: "3.4I", prompt: `<div class="ask">Select <b>all</b> the <b>${even ? "even" : "odd"}</b> numbers.</div>`, choices: nums.map(String), answer, show: `${even ? "Even" : "Odd"} numbers: ${answer.join(", ")} (look at the ones digit)` };
}

function fracBar(n, d) {
  const w = 300, h = 60, pw = w / d;
  let rects = "";
  for (let i = 0; i < d; i++) rects += `<rect x="${i * pw + 2}" y="2" width="${pw - 4}" height="${h - 4}" rx="6" fill="${i < n ? "#FFC83D" : "#fff"}" stroke="#3b2a8f" stroke-width="3"/>`;
  return `<svg class="fracbar" viewBox="0 0 ${w} ${h}" role="img" aria-label="bar with ${d} parts, ${n} shaded">${rects}</svg>`;
}
function numberLine(d, n) {
  const x0 = 20, x1 = 300, w = x1 - x0;
  let ticks = "";
  for (let i = 0; i <= d; i++) {
    const x = x0 + (w * i) / d;
    ticks += `<line x1="${x}" y1="30" x2="${x}" y2="${i === 0 || i === d ? 54 : 48}" stroke="#3b2a8f" stroke-width="3"/>`;
  }
  const px = x0 + (w * n) / d;
  return `<svg class="fracbar" viewBox="0 0 320 90" role="img" aria-label="number line from 0 to 1 in ${d} equal parts">
    <line x1="${x0}" y1="40" x2="${x1}" y2="40" stroke="#3b2a8f" stroke-width="3"/>${ticks}
    <text x="${x0}" y="78" text-anchor="middle" font-size="18" font-weight="700" fill="#3b2a8f">0</text>
    <text x="${x1}" y="78" text-anchor="middle" font-size="18" font-weight="700" fill="#3b2a8f">1</text>
    <circle cx="${px}" cy="40" r="9" fill="#EF4444"/><text x="${px}" y="22" text-anchor="middle" font-size="18" font-weight="800" fill="#EF4444">P</text></svg>`;
}
// 3.3A number line, 3.3C/D parts of a whole, 3.3F equivalent, 3.3H compare
function genFrac() {
  const type = rand(1, 5);
  if (type === 1) {
    const d = pick(FRAC_DENOMS), n = rand(1, d - 1);
    const correct = `${n}/${d}`;
    const pool = [`${d - n}/${d}`, `${n}/${d + 1}`, `${n}/${d - n}`, `${n + 1}/${d}`, `${n}/${d * 2}`, `${d - n}/${d + 1}`]
      .filter((f) => { const [a, b] = f.split("/").map(Number); return b > 1 && a > 0 && a <= b; }).filter(notEquivalent(correct));
    return { key: `fs${n}/${d}`, kind: "mc", frac: true, teks: "3.3C", prompt: `<div class="ask">What fraction is shaded?</div>${fracBar(n, d)}`, choices: mcChoices(correct, pool), answer: correct, show: `${n} out of ${d} equal parts = ${n}/${d}` };
  }
  if (type === 2) {
    const d = pick([3, 4, 6, 8]), n = rand(1, d - 1);
    const correct = `${n}/${d}`;
    const pool = [`${n + 1}/${d}`, `${n - 1 || d - 1}/${d}`, `${n}/${d + 1}`, `1/${n === 1 ? d + 1 : n}`, `${d - n}/${d}`]
      .filter((f) => { const [a, b] = f.split("/").map(Number); return b > 1 && a > 0 && a <= b; }).filter(notEquivalent(correct));
    return { key: `nl${n}/${d}`, kind: "mc", frac: true, teks: "3.3A", prompt: `<div class="ask">What fraction is at point <b>P</b>?</div>${numberLine(d, n)}`, choices: mcChoices(correct, pool), answer: correct, show: `0 to 1 is cut into ${d} equal parts. P is ${n} parts from 0, so P = ${n}/${d}` };
  }
  if (type === 3) {
    const pairs = [["1/2", ["2/4", "3/6", "4/8"]], ["1/3", ["2/6"]], ["2/3", ["4/6"]], ["1/4", ["2/8"]], ["3/4", ["6/8"]]];
    let [base, eqs] = pick(pairs);
    let target = pick(eqs);
    if (Math.random() < 0.5) [base, target] = [target, base];
    const val = (f) => { const [a, b] = f.split("/").map(Number); return a / b; };
    const all = [];
    for (const dd of FRAC_DENOMS) for (let nn = 1; nn < dd; nn++) all.push(`${nn}/${dd}`);
    const wrong = all.filter((f) => Math.abs(val(f) - val(base)) > 1e-9);
    const [bn, bd] = base.split("/").map(Number);
    return { key: `eq${base}${target}`, kind: "mc", frac: true, teks: "3.3F", prompt: `<div class="ask">Which fraction is <b>equivalent</b> to ${fracHTML(base)}?</div>${fracBar(bn, bd)}`, choices: mcChoices(target, wrong), answer: target, show: `${base} and ${target} cover the same amount of the whole` };
  }
  if (type === 4) {
    const [a, b] = shuffle([...FRAC_DENOMS]).slice(0, 2);
    const top = rand(1, Math.min(a, b) - 1) || 1;
    const greater = Math.random() < 0.6;
    const correct = `${top}/${greater ? Math.min(a, b) : Math.max(a, b)}`;
    return { key: `fu${top}${a}${b}${greater}`, kind: "mc", frac: true, teks: "3.3H", prompt: `<div class="ask">Which fraction is <b>${greater ? "greater" : "less"}</b>?</div>`, choices: shuffle([`${top}/${a}`, `${top}/${b}`]), answer: correct, show: `${correct} is ${greater ? "greater" : "less"}. Same top number: fewer pieces means bigger pieces!` };
  }
  const d = pick([4, 6, 8]);
  const [x, y] = shuffle(Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, 2);
  const smaller = Math.random() < 0.4;
  const correct = `${smaller ? Math.min(x, y) : Math.max(x, y)}/${d}`;
  return { key: `fc${x}${y}${d}${smaller}`, kind: "mc", frac: true, teks: "3.3H", prompt: `<div class="ask">Which fraction is <b>${smaller ? "less" : "greater"}</b>?</div>`, choices: shuffle([`${x}/${d}`, `${y}/${d}`]), answer: correct, show: `${correct} is ${smaller ? "less" : "greater"}. Same size pieces, so compare the top numbers.` };
}

/* ================================================================ Category 2: Computation & algebra */

// 3.4F facts to 10×10, 3.4G two-digit × one-digit, 3.5D missing factor
function genMul() {
  const r = Math.random();
  if (r < 0.25) {
    const a = rand(11, 49), b = rand(2, 9);
    return { key: `m2${a}x${b}`, kind: "num", teks: "3.4G", prompt: vertical(a, "×", b), answer: a * b, show: `${a} × ${b} = ${a * b}` };
  }
  const a = rand(0, 10) < 1 ? rand(0, 1) : rand(2, 10), b = rand(2, 10);
  if (r < 0.4 && a > 0) return { key: `m?${a}${b}`, kind: "num", teks: "3.5D", prompt: `<div class="eq">${a} × <span class="blank">?</span> = ${a * b}</div>`, answer: b, show: `${a} × ${b} = ${a * b}` };
  return { key: `m${a}x${b}`, kind: "num", teks: "3.4F", prompt: `<div class="eq">${a} × ${b} = <span class="blank">?</span></div>`, answer: a * b, show: `${a} × ${b} = ${a * b}` };
}
// 3.4F/J division facts, 3.5D missing number
function genDiv() {
  const b = rand(2, 10), q = rand(1, 10), n = b * q;
  if (Math.random() < 0.2) return { key: `d?${n}${q}`, kind: "num", teks: "3.5D", prompt: `<div class="eq">${n} ÷ <span class="blank">?</span> = ${q}</div>`, answer: b, show: `${n} ÷ ${b} = ${q}` };
  return { key: `d${n}/${b}`, kind: "num", teks: "3.4J", prompt: `<div class="eq">${n} ÷ ${b} = <span class="blank">?</span></div>`, answer: q, show: `${n} ÷ ${b} = ${q}` };
}
// 3.4A add and subtract within 1,000
function genAddSub() {
  if (Math.random() < 0.5) {
    const a = rand(100, 850), b = rand(15, Math.min(899, 999 - a));
    return { key: `a${a}+${b}`, kind: "num", teks: "3.4A", prompt: vertical(a, "+", b), answer: a + b, show: `${a} + ${b} = ${a + b}` };
  }
  const a = rand(200, 999), b = rand(15, a - 20);
  return { key: `s${a}-${b}`, kind: "num", teks: "3.4A", prompt: vertical(a, "−", b), answer: a - b, show: `${a} − ${b} = ${a - b}` };
}
// 3.4B round to the nearest 10 or 100 and estimate
function genRound() {
  if (Math.random() < 0.6) {
    const n = rand(101, 989), to = pick([10, 100]);
    const ans = Math.round(n / to) * to;
    return { key: `r${n}${to}`, kind: "num", teks: "3.4B", prompt: `<div class="ask">Round <b>${n}</b> to the nearest <b>${to === 10 ? "ten" : "hundred"}</b>.</div>`, answer: ans, show: `${n} rounds to ${ans}` };
  }
  const add = Math.random() < 0.5, to = pick([10, 100]);
  let a = rand(120, 680), b = rand(110, 300);
  if (!add && b > a) [a, b] = [b, a];
  const ra = Math.round(a / to) * to, rb = Math.round(b / to) * to;
  const ans = add ? ra + rb : ra - rb;
  return { key: `e${a}${b}${to}${add}`, kind: "num", teks: "3.4B", prompt: `<div class="ask">Round each number to the nearest <b>${to === 10 ? "ten" : "hundred"}</b> to <b>estimate</b>:</div><div class="eq">${a} ${add ? "+" : "−"} ${b}</div>`, answer: ans, show: `${a} → ${ra}, ${b} → ${rb}, so about ${ra} ${add ? "+" : "−"} ${rb} = ${ans}` };
}

function coinSVG(kind) {
  const C = {
    q: { r: 30, fill: "#D1D5DB", label: "25¢" }, d: { r: 22, fill: "#E5E7EB", label: "10¢" },
    n: { r: 26, fill: "#CBD5E1", label: "5¢" }, p: { r: 23, fill: "#D97706", label: "1¢" },
  }[kind];
  const s = C.r * 2 + 4;
  return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${C.r}" fill="${C.fill}" stroke="#6B7280" stroke-width="2"/><text x="${s / 2}" y="${s / 2 + 6}" text-anchor="middle" font-size="${C.r > 24 ? 16 : 14}" font-weight="800" fill="#1F2937">${C.label}</text></svg>`;
}
const billSVG = (v) => `<svg width="96" height="46" viewBox="0 0 96 46"><rect x="2" y="2" width="92" height="42" rx="5" fill="#BBF7D0" stroke="#15803D" stroke-width="2"/><circle cx="48" cy="23" r="13" fill="none" stroke="#15803D" stroke-width="2"/><text x="48" y="29" text-anchor="middle" font-size="17" font-weight="800" fill="#14532D">$${v}</text></svg>`;
const PFL = [
  ["Which one is an example of <b>saving</b>?", "Putting part of your allowance in a piggy bank", ["Buying a toy right away", "Borrowing a book from a friend", "Spending all your money at the fair"], "3.9E"],
  ["Mia earns money by walking dogs. What is this money called?", "Income", ["Credit", "A loan", "A gift"], "3.9A"],
  ["What does it mean to <b>borrow</b> money?", "Using someone else's money and paying it back later", ["Giving money to a charity", "Keeping money in a bank to save it", "Earning money from a job"], "3.9D"],
  ["Which one is <b>charitable giving</b>?", "Giving money to help a food bank", ["Buying lunch at school", "Saving for a new bike", "Getting paid for chores"], "3.9F"],
  ["Sam planned to buy a notebook. At the store he also bought candy he didn't plan to get. What was the candy?", "Unplanned spending", ["Planned spending", "Saving", "Income"], "3.9C"],
  ["Lena has $5. She can buy a book OR a puzzle, not both. She picks the book. What did she give up?", "The puzzle", ["The book", "Her $5 and the book", "Nothing"], "3.9B"],
  ["Why might someone <b>save</b> money?", "To buy something bigger later", ["To spend it all today", "So they never have money", "To make things cost more"], "3.9E"],
  ["Jon learns to fix bikes and now gets paid to fix them. What helped him earn money?", "Learning a new skill", ["Borrowing money", "Spending his allowance", "Buying a new bike"], "3.9A"],
];
// 3.4C value of coins and bills, 3.9 personal financial literacy
function genMoney() {
  if (Math.random() < 0.3) {
    const i = rand(0, PFL.length - 1), [q, right, wrongs, teks] = PFL[i];
    return { key: `pfl${i}`, kind: "mc", wide: true, teks, prompt: `<div class="ask word">${q}</div>`, choices: shuffle([right, ...wrongs]), answer: right, show: right };
  }
  const items = [];
  let cents = 0;
  const add = (k, v, cnt) => { for (let i = 0; i < cnt; i++) items.push(k); cents += v * cnt; };
  if (Math.random() < 0.5) add("b5", 500, rand(0, 1));
  add("b1", 100, rand(0, 3));
  add("q", 25, rand(0, 3));
  add("d", 10, rand(0, 3));
  add("n", 5, rand(0, 2));
  add("p", 1, rand(0, 4));
  if (cents === 0) add("q", 25, 2);
  const html = items.map((k) => (k === "b5" ? billSVG(5) : k === "b1" ? billSVG(1) : coinSVG(k))).join("");
  const correct = money(cents);
  const choices = mcChoices(correct, [money(cents + 10), money(cents - 5 > 0 ? cents - 5 : cents + 25), money(cents + 100), money(cents + 15), money(Math.max(1, cents - 10))]);
  return { key: `mo${items.join("")}`, kind: "mc", teks: "3.4C", prompt: `<div class="ask">How much money is this?</div><div class="money">${html}</div>`, choices, answer: correct, show: `The total is ${correct}` };
}

// 3.4K and 3.5A one- and two-step problems, 3.5E input-output tables
function genWord() {
  const name = pick(NAMES);
  const kind = rand(1, 7);
  if (kind === 1) {
    const a = rand(3, 9), b = rand(3, 10);
    return { key: `w1${a}${b}`, kind: "num", teks: "3.4K", prompt: `<div class="ask word">${name} has <b>${a}</b> boxes of crayons. Each box has <b>${b}</b> crayons. How many crayons are there in all?</div>`, answer: a * b, show: `${a} × ${b} = ${a * b} crayons` };
  }
  if (kind === 2) {
    const b = rand(2, 9), q = rand(2, 10);
    return { key: `w2${b}${q}`, kind: "num", teks: "3.4K", prompt: `<div class="ask word"><b>${b * q}</b> stickers are shared equally by <b>${b}</b> friends. How many stickers does each friend get?</div>`, answer: q, show: `${b * q} ÷ ${b} = ${q} stickers each` };
  }
  if (kind === 3) {
    const a = rand(120, 600), b = rand(40, 350);
    return { key: `w3${a}${b}`, kind: "num", teks: "3.5A", prompt: `<div class="ask word">The school library has <b>${a}</b> books. It gets <b>${b}</b> new books. How many books does it have now?</div>`, answer: a + b, show: `${a} + ${b} = ${a + b} books` };
  }
  if (kind === 4) {
    const a = rand(300, 900), b = rand(50, a - 50);
    return { key: `w4${a}${b}`, kind: "num", teks: "3.5A", prompt: `<div class="ask word">${name} scored <b>${a}</b> points in a game, then lost <b>${b}</b> points. How many points does ${name} have left?</div>`, answer: a - b, show: `${a} − ${b} = ${a - b} points` };
  }
  if (kind === 5) {
    const a = rand(2, 6), b = rand(4, 10), c = rand(1, a * b - 1);
    return { key: `w5${a}${b}${c}`, kind: "num", teks: "3.5A", prompt: `<div class="ask word">${name} buys <b>${a}</b> packs of pencils with <b>${b}</b> pencils in each pack, then gives away <b>${c}</b>. How many pencils are left?</div>`, answer: a * b - c, show: `${a} × ${b} = ${a * b}, then ${a * b} − ${c} = ${a * b - c} pencils` };
  }
  if (kind === 6) {
    const groups = rand(3, 8), per = rand(3, 9), extra = rand(2, 12);
    return { key: `w6${groups}${per}${extra}`, kind: "num", teks: "3.5A", prompt: `<div class="ask word">A class sets up <b>${groups}</b> rows of chairs with <b>${per}</b> chairs in each row. Then they add <b>${extra}</b> more chairs. How many chairs are there now?</div>`, answer: groups * per + extra, show: `${groups} × ${per} = ${groups * per}, then ${groups * per} + ${extra} = ${groups * per + extra} chairs` };
  }
  // input-output table
  const mult = Math.random() < 0.5;
  const k = mult ? rand(2, 9) : rand(3, 25);
  const ins = shuffle(Array.from({ length: 9 }, (_, i) => i + 1)).slice(0, 4).sort((x, y) => x - y);
  const outs = ins.map((x) => (mult ? x * k : x + k));
  const miss = rand(1, 3);
  const rows = ins.map((x, i) => `<tr><td>${x}</td><td>${i === miss ? `<span class="blank">?</span>` : outs[i]}</td></tr>`).join("");
  return { key: `io${mult}${k}${ins.join()}`, kind: "num", teks: "3.5E", prompt: `<div class="ask">The table follows a rule. What number is missing?</div><table class="iotable"><tr><th>In</th><th>Out</th></tr>${rows}</table>`, answer: outs[miss], show: `The rule is ${mult ? "× " + k : "+ " + k}, so ${ins[miss]} ${mult ? "×" : "+"} ${k} = ${outs[miss]}` };
}

/* ================================================================ Category 3: Geometry & measurement */

function gridRect(w, h, cells) {
  const u = Math.min(28, Math.floor(280 / Math.max(w, h)));
  let r = "";
  for (const [x, y] of cells) r += `<rect x="${x * u + 2}" y="${y * u + 2}" width="${u}" height="${u}" fill="#C7D2FE" stroke="#3b2a8f" stroke-width="1.5"/>`;
  return `<svg class="shape" viewBox="0 0 ${w * u + 4} ${h * u + 4}" style="max-width:${w * u + 4}px">${r}</svg>`;
}
function labeledRect(l, w) {
  const W = 240, H = Math.max(60, Math.round((W * w) / l)), Hc = Math.min(H, 150);
  return `<svg class="shape" viewBox="0 0 300 ${Hc + 60}"><rect x="30" y="20" width="${W}" height="${Hc}" fill="#C7D2FE" stroke="#3b2a8f" stroke-width="3"/>
    <text x="150" y="${Hc + 48}" text-anchor="middle" font-size="18" font-weight="700" fill="#3b2a8f">${l} units</text>
    <text x="284" y="${20 + Hc / 2 + 6}" text-anchor="start" font-size="18" font-weight="700" fill="#3b2a8f" transform="rotate(90 284 ${20 + Hc / 2})">${w} units</text></svg>`;
}
const SHAPE_FACTS = [
  ["How many <b>faces</b> does a cube have?", "6", ["4", "8", "12"]],
  ["How many <b>vertices</b> does a cube have?", "8", ["6", "4", "12"]],
  ["How many <b>edges</b> does a cube have?", "12", ["6", "8", "10"]],
  ["How many <b>faces</b> does a rectangular prism have?", "6", ["4", "5", "8"]],
  ["How many <b>faces</b> does a triangular prism have?", "5", ["3", "6", "4"]],
  ["How many <b>faces</b> does a square pyramid have?", "5", ["4", "6", "8"]],
  ["How many <b>vertices</b> does a square pyramid have?", "5", ["4", "6", "8"]],
  ["Which solid figure has <b>no</b> vertices and <b>no</b> flat faces?", "Sphere", ["Cylinder", "Cone", "Cube"]],
  ["Which solid figure has exactly <b>2</b> flat faces that are circles?", "Cylinder", ["Cone", "Sphere", "Cube"]],
  ["Which shape is a <b>quadrilateral</b>?", "Rhombus", ["Triangle", "Pentagon", "Hexagon"]],
  ["Which shape has 4 equal sides and 4 right angles?", "Square", ["Rhombus", "Trapezoid", "Triangle"]],
  ["Which quadrilateral has exactly <b>one</b> pair of parallel sides?", "Trapezoid", ["Square", "Rectangle", "Rhombus"]],
  ["How many sides does a hexagon have?", "6", ["5", "8", "4"]],
  ["How many sides does a pentagon have?", "5", ["6", "4", "8"]],
];
const UNIT_Q = [
  ["how much juice is in a pitcher", "liquid volume"], ["how much water a bathtub holds", "liquid volume"], ["how much milk is in a glass", "liquid volume"],
  ["how heavy a bag of apples is", "weight"], ["how heavy a puppy is", "weight"], ["how heavy a backpack full of books is", "weight"],
];
// 3.6A/B classify figures, 3.6C/D area, 3.7B perimeter, 3.7D/E liquid volume and weight
function genGeo() {
  const type = rand(1, 7);
  if (type === 1) {
    const w = rand(3, 8), h = rand(2, 6), cells = [];
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) cells.push([x, y]);
    return { key: `ag${w}${h}`, kind: "num", teks: "3.6C", prompt: `<div class="ask">Each small square is 1 square unit. What is the <b>area</b> of the rectangle?</div>${gridRect(w, h, cells)}`, answer: w * h, show: `${h} rows of ${w} = ${w} × ${h} = ${w * h} square units` };
  }
  if (type === 2) {
    const l = rand(3, 10), w = rand(2, 9);
    return { key: `al${l}${w}`, kind: "num", teks: "3.6C", prompt: `<div class="ask">What is the <b>area</b> of this rectangle in square units?</div>${labeledRect(l, w)}`, answer: l * w, show: `Area = length × width = ${l} × ${w} = ${l * w} square units` };
  }
  if (type === 3) {
    // L-shape made of two rectangles on a grid
    const w1 = rand(2, 4), h1 = rand(3, 6), w2 = rand(2, 4), h2 = rand(1, h1 - 1), cells = [];
    for (let x = 0; x < w1; x++) for (let y = 0; y < h1; y++) cells.push([x, y]);
    for (let x = w1; x < w1 + w2; x++) for (let y = h1 - h2; y < h1; y++) cells.push([x, y]);
    return { key: `aL${w1}${h1}${w2}${h2}`, kind: "num", teks: "3.6D", prompt: `<div class="ask">Each small square is 1 square unit. What is the <b>area</b> of the whole figure?</div>${gridRect(w1 + w2, h1, cells)}`, answer: cells.length, show: `Split it into two rectangles: ${w1} × ${h1} = ${w1 * h1} and ${w2} × ${h2} = ${w2 * h2}. ${w1 * h1} + ${w2 * h2} = ${cells.length} square units` };
  }
  if (type === 4) {
    if (Math.random() < 0.5) {
      const l = rand(3, 12), w = rand(2, 9);
      return { key: `pr${l}${w}`, kind: "num", teks: "3.7B", prompt: `<div class="ask">What is the <b>perimeter</b> of this rectangle?</div>${labeledRect(l, w)}`, answer: 2 * (l + w), show: `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} units` };
    }
    const sides = Array.from({ length: pick([3, 5, 6]) }, () => rand(2, 12));
    const nm = { 3: "triangle", 5: "pentagon", 6: "hexagon" }[sides.length];
    return { key: `pp${sides.join()}`, kind: "num", teks: "3.7B", prompt: `<div class="ask word">A ${nm} has sides that are <b>${sides.join(", ")}</b> inches long. What is its <b>perimeter</b> in inches?</div>`, answer: sides.reduce((a, b) => a + b, 0), show: `Add all the sides: ${sides.join(" + ")} = ${sides.reduce((a, b) => a + b, 0)} inches` };
  }
  if (type === 5) {
    const l = rand(4, 12), w = rand(2, 9), p = 2 * (l + w);
    return { key: `pm${l}${w}`, kind: "num", teks: "3.7B", prompt: `<div class="ask word">A rectangle has a perimeter of <b>${p}</b> feet. Its length is <b>${l}</b> feet. What is its <b>width</b> in feet?</div>`, answer: w, show: `${l} + ${l} = ${2 * l}. ${p} − ${2 * l} = ${2 * w}, and ${2 * w} ÷ 2 = ${w} feet` };
  }
  if (type === 6) {
    const i = rand(0, SHAPE_FACTS.length - 1), [q, right, wrongs] = SHAPE_FACTS[i];
    return { key: `sf${i}`, kind: "mc", teks: "3.6A", prompt: `<div class="ask">${q}</div>`, choices: shuffle([right, ...wrongs]), answer: right, show: `The answer is ${right}` };
  }
  const [thing, right] = pick(UNIT_Q);
  return { key: `u${thing}`, kind: "mc", teks: "3.7E", prompt: `<div class="ask">To find <b>${thing}</b>, should you measure <b>liquid volume</b> or <b>weight</b>?</div>`, choices: ["liquid volume", "weight"], answer: right, show: `Measure ${right}` };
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
  return `<svg class="clock" viewBox="0 0 200 200" role="img" aria-label="analog clock showing ${clockStr(h, m)}">
    <circle cx="100" cy="100" r="95" fill="#fff" stroke="#3b2a8f" stroke-width="6"/>${ticks}${nums}
    <line x1="100" y1="100" x2="100" y2="52" stroke="#3b2a8f" stroke-width="8" stroke-linecap="round" transform="rotate(${hourAng} 100 100)"/>
    <line x1="100" y1="100" x2="100" y2="22" stroke="#EF4444" stroke-width="5" stroke-linecap="round" transform="rotate(${minAng} 100 100)"/>
    <circle cx="100" cy="100" r="7" fill="#3b2a8f"/></svg>`;
}
const ACTIVITIES = ["Soccer practice", "A piano lesson", "Art class", "A movie", "Recess", "A swim lesson", "Reading time"];
// 3.7C add and subtract time intervals in minutes
function genTime() {
  const type = rand(1, 3);
  if (type === 1) {
    const h = rand(1, 11), m = rand(0, 9) * 5, dur = rand(3, 11) * 5;
    const [eh, em] = addMinutes(h, m, dur);
    const correct = clockStr(eh, em);
    const [w1h, w1m] = addMinutes(h, m, dur + 10), [w2h, w2m] = addMinutes(h, m, dur - 10), [w3h, w3m] = addMinutes(h, m, -dur);
    const act = pick(ACTIVITIES);
    return { key: `te${h}${m}${dur}`, kind: "mc", teks: "3.7C", prompt: `<div class="ask word">${act} starts at the time on the clock. It lasts <b>${dur} minutes</b>. What time does it end?</div>${clockSVG(h, m)}`, choices: mcChoices(correct, [clockStr(w1h, w1m), clockStr(w2h, w2m), clockStr(w3h, w3m), clockStr(eh % 12 + 1, em)]), answer: correct, show: `${clockStr(h, m)} + ${dur} minutes = ${correct}` };
  }
  if (type === 2) {
    const h = rand(1, 11), m = rand(0, 6) * 5, dur = rand(2, 11) * 5;
    const [eh, em] = addMinutes(h, m, dur);
    return { key: `tl${h}${m}${dur}`, kind: "num", teks: "3.7C", prompt: `<div class="ask word">${pick(ACTIVITIES)} starts at <b>${clockStr(h, m)}</b> and ends at <b>${clockStr(eh, em)}</b>. How many <b>minutes</b> long is it?</div>`, answer: dur, show: `From ${clockStr(h, m)} to ${clockStr(eh, em)} is ${dur} minutes` };
  }
  const name = pick(NAMES), a = rand(1, 9) * 5, b = rand(1, 9) * 5;
  return { key: `ts${a}${b}`, kind: "num", teks: "3.7C", prompt: `<div class="ask word">${name} reads for <b>${a} minutes</b> and then practices math for <b>${b} minutes</b>. How many minutes is that in all?</div>`, answer: a + b, show: `${a} + ${b} = ${a + b} minutes` };
}

/* ================================================================ Category 4: Data */

const DATASETS = [
  ["Favorite Fruit", ["Apple", "Banana", "Grapes", "Orange"], "🍎"],
  ["Favorite Pet", ["Dog", "Cat", "Fish", "Bird"], "🐾"],
  ["Favorite Sport", ["Soccer", "Football", "Baseball", "Swimming"], "⚽"],
  ["Favorite Color", ["Red", "Blue", "Green", "Purple"], "🎨"],
];
const BAR_COLORS = ["#6C4CF1", "#0EA5E9", "#22C55E", "#F97316"];
function barGraph(title, cats, vals, scale) {
  const max = Math.ceil(Math.max(...vals) / scale) * scale + scale;
  const H = 200, top = 30, left = 40, bw = 50, gap = 18, W = left + cats.length * (bw + gap) + 10;
  let g = "";
  for (let v = 0; v <= max; v += scale) {
    const y = top + H - (v / max) * H;
    g += `<line x1="${left}" y1="${y}" x2="${W - 5}" y2="${y}" stroke="#E5E7EB"/><text x="${left - 6}" y="${y + 5}" text-anchor="end" font-size="13" fill="#3b2a8f">${v}</text>`;
  }
  cats.forEach((c, i) => {
    const x = left + gap / 2 + i * (bw + gap), h = (vals[i] / max) * H;
    g += `<rect x="${x}" y="${top + H - h}" width="${bw}" height="${h}" fill="${BAR_COLORS[i]}" rx="3"/><text x="${x + bw / 2}" y="${top + H + 18}" text-anchor="middle" font-size="13" font-weight="700" fill="#3b2a8f">${c}</text>`;
  });
  return `<svg class="graph" viewBox="0 0 ${W} ${top + H + 28}"><text x="${W / 2}" y="18" text-anchor="middle" font-size="15" font-weight="800" fill="#3b2a8f">${title}</text>${g}<line x1="${left}" y1="${top}" x2="${left}" y2="${top + H}" stroke="#3b2a8f" stroke-width="2"/><line x1="${left}" y1="${top + H}" x2="${W - 5}" y2="${top + H}" stroke="#3b2a8f" stroke-width="2"/></svg>`;
}
function pictograph(title, cats, vals, scale, icon) {
  const rows = cats.map((c, i) => `<tr><th>${c}</th><td>${icon.repeat(vals[i] / scale)}</td></tr>`).join("");
  return `<table class="picto"><caption>${title}</caption>${rows}<tr><td colspan="2" class="key">Key: ${icon} = ${scale} students</td></tr></table>`;
}
function freqTable(title, cats, vals) {
  return `<table class="picto freq"><caption>${title}</caption><tr><th>Choice</th><th>Number of students</th></tr>${cats.map((c, i) => `<tr><td>${c}</td><td>${vals[i]}</td></tr>`).join("")}</table>`;
}
function dotPlot(counts) {
  const W = 300, left = 30, step = (W - 2 * left) / (counts.length - 1);
  let g = `<line x1="${left - 10}" y1="150" x2="${W - left + 10}" y2="150" stroke="#3b2a8f" stroke-width="2"/>`;
  counts.forEach((c, i) => {
    const x = left + i * step;
    g += `<line x1="${x}" y1="145" x2="${x}" y2="155" stroke="#3b2a8f" stroke-width="2"/><text x="${x}" y="174" text-anchor="middle" font-size="15" font-weight="700" fill="#3b2a8f">${i}</text>`;
    for (let k = 0; k < c; k++) g += `<circle cx="${x}" cy="${136 - k * 16}" r="6" fill="#6C4CF1"/>`;
  });
  return `<svg class="graph" viewBox="0 0 ${W} 200"><text x="${W / 2}" y="16" text-anchor="middle" font-size="15" font-weight="800" fill="#3b2a8f">Number of Pets Students Have</text>${g}<text x="${W / 2}" y="196" text-anchor="middle" font-size="12" fill="#6B6390">number of pets</text></svg>`;
}
// 3.8A frequency tables, dot plots, pictographs, scaled bar graphs; 3.8B one- and two-step problems
function genData() {
  const type = rand(1, 4);
  if (type === 4) {
    const counts = Array.from({ length: 5 }, () => rand(0, 7));
    if (counts.every((c) => c === 0)) counts[2] = 3;
    const q = rand(1, 3);
    if (q === 1) {
      const v = rand(0, 4);
      return { key: `dp${counts.join()}${v}`, kind: "num", teks: "3.8A", prompt: `<div class="ask">Each dot is one student. How many students have <b>${v}</b> pet${v === 1 ? "" : "s"}?</div>${dotPlot(counts)}`, answer: counts[v], show: `There are ${counts[v]} dots above ${v}` };
    }
    if (q === 2) {
      const total = counts.reduce((a, b) => a + b, 0);
      return { key: `dpt${counts.join()}`, kind: "num", teks: "3.8B", prompt: `<div class="ask">Each dot is one student. How many students are shown in all?</div>${dotPlot(counts)}`, answer: total, show: `${counts.join(" + ")} = ${total} students` };
    }
    const more = counts[3] + counts[4];
    return { key: `dpm${counts.join()}`, kind: "num", teks: "3.8B", prompt: `<div class="ask">Each dot is one student. How many students have <b>more than 2</b> pets?</div>${dotPlot(counts)}`, answer: more, show: `3 pets: ${counts[3]}, 4 pets: ${counts[4]}. ${counts[3]} + ${counts[4]} = ${more}` };
  }
  const [title, cats, icon] = pick(DATASETS);
  const scale = type === 3 ? 1 : pick([2, 5]);
  const vals = [];
  while (vals.length < 4) { const v = rand(1, type === 3 ? 30 : 8) * scale; if (!vals.includes(v)) vals.push(v); }
  const visual = type === 1 ? barGraph(title, cats, vals, scale) : type === 2 ? pictograph(title, cats, vals, scale, icon) : freqTable(title, cats, vals);
  const [i, j] = shuffle([0, 1, 2, 3]).slice(0, 2);
  const q = rand(1, 3);
  if (q === 1) return { key: `g${type}${vals}${i}`, kind: "num", teks: "3.8A", prompt: `<div class="ask">How many students chose <b>${cats[i]}</b>?</div>${visual}`, answer: vals[i], show: `${vals[i]} students chose ${cats[i]}` };
  if (q === 2) {
    const [hi, lo] = vals[i] > vals[j] ? [i, j] : [j, i];
    return { key: `g${type}${vals}${hi}${lo}`, kind: "num", teks: "3.8B", prompt: `<div class="ask">How many <b>more</b> students chose <b>${cats[hi]}</b> than <b>${cats[lo]}</b>?</div>${visual}`, answer: vals[hi] - vals[lo], show: `${vals[hi]} − ${vals[lo]} = ${vals[hi] - vals[lo]}` };
  }
  return { key: `g${type}${vals}${i}${j}+`, kind: "num", teks: "3.8B", prompt: `<div class="ask">How many students chose <b>${cats[i]}</b> or <b>${cats[j]}</b> in all?</div>${visual}`, answer: vals[i] + vals[j], show: `${vals[i]} + ${vals[j]} = ${vals[i] + vals[j]}` };
}

/* ================================================================ Topics + STAAR practice */

// STAAR Grade 3 math reporting categories. Weights are an approximation of the blueprint's spread.
const CATEGORIES = [
  { id: 1, name: "Numbers & Fractions", weight: 0.25 },
  { id: 2, name: "Computation & Algebra", weight: 0.42 },
  { id: 3, name: "Geometry & Measurement", weight: 0.21 },
  { id: 4, name: "Data & Money Sense", weight: 0.12 },
];
const TOPICS = {
  place: { cat: 1, name: "Place Value", sub: "numbers to 100,000", icon: "🔢", gen: genPlace },
  frac: { cat: 1, name: "Fractions", sub: "halves to eighths", icon: "🍕", gen: genFrac },
  mul: { cat: 2, name: "Multiplication", icon: "✖️", gen: genMul },
  div: { cat: 2, name: "Division", icon: "➗", gen: genDiv },
  addsub: { cat: 2, name: "Add & Subtract", sub: "up to 1,000", icon: "➕", gen: genAddSub },
  round: { cat: 2, name: "Rounding & Estimating", icon: "🎯", gen: genRound },
  word: { cat: 2, name: "Problem Solving", sub: "word problems & tables", icon: "📖", gen: genWord },
  money: { cat: 4, name: "Money", sub: "coins, bills & smart money", icon: "💵", gen: genMoney },
  geo: { cat: 3, name: "Shapes, Area & Perimeter", icon: "📐", gen: genGeo },
  time: { cat: 3, name: "Time Intervals", sub: "how long, when does it end", icon: "⏱️", gen: genTime },
  data: { cat: 4, name: "Graphs & Data", icon: "📊", gen: genData },
  daily: { cat: 0, name: "Daily Test", sub: "50 questions · 30 minutes · 1 ⭐ each · best score of the day counts", icon: "🏫", exam: true, length: 50, minutes: 30 },
};
// Not shown in the test list: the 10-question quiz at the end of the daily review.
const QUIZ = { name: "Review Quiz", icon: "🧠", length: 10 };
// Older saved test results may use these topic ids.
const LEGACY_TOPICS = { mixed: { name: "Mix of Everything", icon: "🎲" }, staar: { name: "STAAR Practice", icon: "🏫" }, quiz: QUIZ };
const topicInfo = (k) => TOPICS[k] || LEGACY_TOPICS[k] || { name: k, icon: "📝" };

// A mix across all four STAAR reporting categories, in proportion to their weight.
function mixedGens(n) {
  const gens = [];
  for (const c of CATEGORIES) {
    const pool = shuffle(Object.values(TOPICS).filter((x) => x.cat === c.id));
    const count = Math.round(n * c.weight);
    for (let i = 0; i < count; i++) gens.push(pool[i % pool.length].gen);
  }
  while (gens.length < n) gens.push(TOPICS.mul.gen);
  return shuffle(gens.slice(0, n));
}
// exclude: question keys already used today, so a retake gets brand-new questions.
function buildTest(topic, n, exclude = new Set()) {
  let gens;
  if (topic === "quiz") gens = mixedGens(QUIZ.length);
  else if (TOPICS[topic].exam) gens = mixedGens(TOPICS[topic].length);
  else gens = Array(n).fill(TOPICS[topic].gen);
  const qs = [], keys = new Set(exclude);
  const allGens = Object.values(TOPICS).filter((t) => t.gen).map((t) => t.gen);
  const mixed = topic === "quiz" || (TOPICS[topic] && TOPICS[topic].exam);
  for (const g of gens) {
    // Try the planned skill first; if its fresh questions run out, a mixed test borrows from another topic.
    for (let tries = 0; tries < 300; tries++) {
      const q = tries < 40 || !mixed ? g() : pick(allGens)();
      if (keys.has(q.key)) continue;
      keys.add(q.key);
      qs.push(q);
      break;
    }
  }
  return qs;
}
