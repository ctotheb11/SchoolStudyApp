# Math Stars ⭐

A math practice app for 3rd graders: flashcards, tests and rewards.
It is built like our other phone apps: a plain HTML/CSS/JavaScript web app (PWA) that installs on an iPhone or iPad from Safari, works offline and updates itself.

## What's in it

- **Daily Review (flashcards):** about 20 cards a day from the times tables, division facts and (optionally) addition and subtraction facts. The child types the answer on a big keypad. Cards they miss come back later in the same review and again tomorrow. Cards they know come back after 2, 4, 7, then 14 days (spaced repetition). New facts are introduced a few a day, easiest families first (0, 1, 2, 10, 5, then 3, 4, 9, 6, 7, 8).
- **Practice Cards:** free flip-through of any times table or fact family, no scoring.
- **Tests (10 questions):** Multiplication, Division, Add & Subtract up to 1,000, Rounding, Fractions (shaded bars and comparing), Telling Time (analog clock), Word Problems, and a Mix of Everything. The child sees the correct answer right after each miss, and the results screen lists the missed questions.
- **Rewards:**
  - Stars: 1 per first-try flashcard + 10 for finishing the daily review. 1 per correct test answer, +5 for 80% or more, +5 more for a perfect score. +10 bonus for doing both the review and a test in one day.
  - 🔥 Daily streak with bonuses at 3, 7, 14 and 30 days.
  - Sticker shop (24 stickers) and a sticker book.
  - 13 badges (Perfect Score, Week Warrior, Times Table Champ…).
  - **Prizes set by a grown-up** (e.g. "Pick a family movie, 150 ⭐"). The child redeems them with stars and shows a grown-up.
- **My Progress:** a times-table mastery grid, a 14-day calendar and recent test scores.
- **Grown-ups area** (optional 4-digit PIN): name, decks, cards per day, test length, sound, prizes, backup and restore, version and update check.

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
| `app.js` | The whole app: decks, spaced repetition, test generators, rewards, screens |
| `styles.css` | Kid-friendly look (big buttons, rounded font) |
| `sw.js` | Offline support + automatic updates (network first, cached copy offline) |
| `manifest.webmanifest`, `icons/` | App name and icons for the Home Screen |
