# Math Stars ⭐

A math practice app for 3rd graders: flashcards, tests and rewards.
It is built like our other phone apps: a plain HTML/CSS/JavaScript web app (PWA) that installs on an iPhone or iPad from Safari, works offline and updates itself.

## What's in it

- **Daily Review (flashcards):** about 20 cards a day from the times tables, division facts and (optionally) addition and subtraction facts. The child types the answer on a big keypad. Cards they miss come back later in the same review and again tomorrow. Cards they know come back after 2, 4, 7, then 14 days (spaced repetition). New facts are introduced a few a day, easiest families first (0, 1, 2, 10, 5, then 3, 4, 9, 6, 7, 8).
- **Practice Cards:** free flip-through of any times table or fact family, no scoring.
- **Tests, aligned to the Texas Grade 3 math TEKS and the STAAR reporting categories.** Most tests have 10 questions; the child sees the correct answer right after each miss, and the results screen lists the missed questions.
  | STAAR category | Test topics (TEKS) |
  |---|---|
  | Numbers & Fractions | Place Value to 100,000 (3.2A, B, D; even/odd 3.4I) · Fractions with denominators 2, 3, 4, 6, 8: shaded parts, number lines, equivalent, comparing (3.3A, C, F, H) |
  | Computation & Algebra | Multiplication facts + 2-digit × 1-digit (3.4F, G) · Division (3.4J) · Add & Subtract to 1,000 (3.4A) · Rounding & Estimating (3.4B) · Problem Solving: one- and two-step word problems, missing numbers, input-output tables (3.4K, 3.5A, D, E) |
  | Geometry & Measurement | Shapes, Area & Perimeter: solids and quadrilaterals, area by counting, by multiplying and of L-shapes, perimeter and missing sides, liquid volume vs. weight (3.6A–D, 3.7B, E) · Time Intervals: elapsed time in minutes (3.7C) |
  | Data & Money Sense | Graphs & Data: bar graphs with scales of 2 and 5, pictographs, frequency tables, dot plots (3.8A, B) · Money: coins and bills (3.4C), plus saving, income, borrowing, giving, planned vs. unplanned spending (3.9) |
  - **STAAR Practice:** 20 questions spread across all four categories, with no answers shown until the end (like the real test) and a score for each category. The "select all that apply" questions mimic a STAAR online item type.
  - Telling time on a clock was replaced by time intervals: reading a clock to the minute is a Grade 2 TEKS, while Grade 3 covers elapsed time.
  - Note: Texas law (HB 8, 2025) replaces STAAR with three shorter beginning-, middle- and end-of-year tests starting in 2027–28. They still test the same TEKS, so this practice stays useful.
- **Stars (rewards):** the app tracks stars only. There are no stickers or badges; stars are saved up for in-person prizes.
  - Daily review: +1 per first-try card, +10 for finishing. Tests: +1 per right answer, +5 for 80% or more, +5 more for 100%. Full STAAR Practice: +10. Review + a test on the same day: +10. Streak bonuses at 3, 7, 14 and 30 days.
  - **My Stars** screen: balance, stars earned today, in the last 7 days and all-time, and a history of how each star was earned.
  - **Cash-out prizes** (ice cream, a trip to the park…): in-person rewards with a star cost. The child taps **Cash out**, the stars are deducted, and they show a grown-up. Prizes can be added in the Grown-ups area; the family's list will be built in once it's decided.
- **My Progress:** a times-table mastery grid, a 14-day calendar and recent test scores.
- **Grown-ups area** (optional 4-digit PIN): name, decks, cards per day, test length, sound, cash-out prizes and the history of prizes cashed out, backup and restore, version and update check.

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
| `questions.js` | Test question generators, tagged with their TEKS codes, and the STAAR Practice builder |
| `app.js` | App logic: flashcard decks, spaced repetition, rewards, screens |
| `styles.css` | Kid-friendly look (big buttons, rounded font) |
| `sw.js` | Offline support + automatic updates (network first, cached copy offline) |
| `manifest.webmanifest`, `icons/` | App name and icons for the Home Screen |
