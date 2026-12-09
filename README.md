# Math Stars ⭐

A math practice app for 3rd graders: flashcards, tests and rewards.
It is built like our other phone apps: a plain HTML/CSS/JavaScript web app (PWA) that installs on an iPhone or iPad from Safari, works offline and updates itself.

## What's in it

- **Daily Review:** flashcards, then a **10-question quiz** mixing every topic. About 20 cards a day from the times tables, division facts and (optionally) addition and subtraction facts, typed on a big keypad. Missed cards come back later in the same review and again tomorrow; known cards come back after 2, 4, 7, then 14 days (spaced repetition). New facts are introduced a few a day, easiest families first. After the daily review is done, the button becomes "Extra Flashcards" (practice only).
- **Daily Test:** **50 questions in 30 minutes**, from every topic, weighted like the STAAR reporting categories. **Retakes allowed** with all-new questions; only the best score of the day counts (see below). A countdown shows on screen (it turns red with 5 minutes left, with warnings at 5 and 1 minute). The timer runs on the real clock, so leaving or closing the app doesn't pause it. When time runs out the test ends, and unanswered questions count as wrong. No answers are shown until the end (like STAAR), then a score per category and the missed questions.
- **Lessons** (📚 on the home screen, with a red badge when lessons are waiting):
  - Every wrong answer (Review Quiz, Daily Test, practice tests, and missed times-table or division flashcards) is logged under its TEKS skill. Questions left blank when the timer runs out don't count.
  - **Lessons for you:** skills ranked by misses in the last 30 days.
  - **Mistakes to review:** the last 10 missed questions with the correct answer, the question itself, and a "Learn this" button.
  - **All lessons:** 26 short lessons covering every skill in the app, grouped by STAAR category. Each has 2–3 screens with pictures and a worked example, then 5 practice questions on that exact skill.
  - Getting **4 of 5** right checks the lesson off, and it drops off "Lessons for you" until it's missed again. Lessons don't earn stars.
- **Practice Cards:** free flip-through of any times table or fact family, no scoring.
- **Tests, aligned to the Texas Grade 3 math TEKS and the STAAR reporting categories.** Most tests have 10 questions; the child sees the correct answer right after each miss, and the results screen lists the missed questions.
  | STAAR category | Test topics (TEKS) |
  |---|---|
  | Numbers & Fractions | Place Value to 100,000 (3.2A, B, D; even/odd 3.4I) · Fractions with denominators 2, 3, 4, 6, 8: shaded parts, number lines, equivalent, comparing (3.3A, C, F, H) |
  | Computation & Algebra | Multiplication facts + 2-digit × 1-digit (3.4F, G) · Division (3.4J) · Add & Subtract to 1,000 (3.4A) · Rounding & Estimating (3.4B) · Problem Solving: one- and two-step word problems, missing numbers, input-output tables (3.4K, 3.5A, D, E) |
  | Geometry & Measurement | Shapes, Area & Perimeter: solids and quadrilaterals, area by counting, by multiplying and of L-shapes, perimeter and missing sides, liquid volume vs. weight (3.6A–D, 3.7B, E) · Time Intervals: elapsed time in minutes (3.7C) |
  | Data & Money Sense | Graphs & Data: bar graphs with scales of 2 and 5, pictographs, frequency tables, dot plots (3.8A, B) · Money: coins and bills (3.4C), plus saving, income, borrowing, giving, planned vs. unplanned spending (3.9) |
  - Topic tests are practice: no stars, with the answer shown after each question. The "select all that apply" questions mimic a STAAR online item type.
  - Telling time on a clock was replaced by time intervals: reading a clock to the minute is a Grade 2 TEKS, while Grade 3 covers elapsed time.
  - Note: Texas law (HB 8, 2025) replaces STAAR with three shorter beginning-, middle- and end-of-year tests starting in 2027–28. They still test the same TEKS, so this practice stays useful.
- **Stars (points), no farming:**
  | How | Stars |
  |---|---|
  | Daily Review quiz (10 questions) | ½ per right answer, **max 5 a day** |
  | Daily Test (50 questions, 30 minutes) | 1 per right answer, **max 50 a day** |
  | Streak bonus (reaching 3 / 7 / 14 / 30 days) | +15 / +30 / +50 / +100 |
  | Flashcards, Practice Cards, topic practice tests | 0 |
  - **Retakes, best score counts:** after finishing, the Review Quiz and the Daily Test can each be retaken as often as wanted that day. Every retake uses **brand-new questions** (none repeat from that day's earlier attempts). Only the **best score of the day** counts: a better retake adds just the difference (e.g. 10/50, then 32/50 adds 22 more stars, for 32 total), and a lower one adds nothing and takes nothing away. So the daily maximums stay 5 and 50.
  - An unfinished quiz or test is saved and resumes where it left off (the Daily Test timer keeps running), so it can't be restarted to dodge a bad start.
  - The streak counts days with a finished Daily Review. **2 free days per week** (Monday–Sunday, any days) can be missed without breaking it.
  - **My Stars** screen: balance, stars earned today / last 7 days / all-time, and how each star was earned.
  - **Cash-out prizes (parent approval):** the child taps **Cash out** on a prize. The stars are held right away (so they can't be spent twice) and the request shows **"Pending parent approval"**. A grown-up opens the Grown-ups area and taps **Approve** (stars stay spent) or **Decline** (stars go back). The child can cancel a pending request to get the stars back. Approved/declined results show on the My Stars screen.
    | Prize | Stars |
    |---|---|
    | 📱 New phone app | 100 |
    | 🖨️ New 3D print | 150 |
    | 🛝 1-Hour Park Pass | 200 |
    | 🌳 2-Hour Park Pass | 250 |
    | 🍬 Bag-o-Candy | 350 |
    | 🧸 Fidget/Squishy | 500 |
    | 🧋 Boba | 500 |
    | 🍧 Bahama Bucks | 750 |
    | 🍦 Fro-yo | 1,000 |
    | 🎯 X-Zone | 5,000 |
  - **School-test stars:** in the Grown-ups area, a parent can give 1–1,000 bonus stars for a test or grade at school, with a note ("Math unit test, 95%").
- **My Progress:** a times-table mastery grid, a 14-day calendar and recent test scores.
- **Grown-ups area** (4-digit PIN, asked **every time** the area is opened; leaving the area or switching away from the app locks it again): prize requests to approve or decline, school-test stars, name, decks, cards per day, test length, sound, the prize list and request history, backup and restore, version and update check. Until a PIN is set, a warning at the top asks for one.

All data stays on the device (browser storage). There are no accounts and nothing is sent anywhere.

## Install on iPhone / iPad

1. Open the app's web address in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Open **Math Stars** from the Home Screen.

## Publishing updates

1. Change the files.
2. Bump the version in **both** `app.js` (`APP_VERSION`) and `sw.js` (`VERSION`).
3. Push to the branch GitHub Pages serves. Phones pick up the new version the next time the app is opened online. Saved progress is never wiped: `migrate()` in `app.js` fills in any new settings for older saved data.

## Run locally

```
python3 -m http.server 8000
# open http://localhost:8000
```

## Files

| File | What it does |
|---|---|
| `index.html` | Page shell, iPhone home-screen tags |
| `lessons.js` | The 26 skill lessons and their practice-question picker |
| `questions.js` | Test question generators, tagged with their TEKS codes, and the mixed quiz / Daily Test builder |
| `app.js` | App logic: flashcard decks, spaced repetition, rewards, screens |
| `styles.css` | Kid-friendly look (big buttons, rounded font) |
| `sw.js` | Offline support + automatic updates (network first, cached copy offline) |
| `manifest.webmanifest`, `icons/` | App name and icons for the Home Screen |
