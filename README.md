# GSIS Game Stats

Team and player stats for GSIS school sports (basketball first; volleyball and soccer are set up but hidden).
Hosted free on GitHub Pages. All data lives in `public/data/db.json`; player photos in `public/data/photos/`.

- **Public pages:** team stats by season and sport, Conference / Tournament / All filter, box scores, player pages with season, career and game-by-game stats.
- **Admin page** (`/#/admin`): games and box scores, players (birth year, photo), seasons and rosters (jersey numbers per sport), and the stat items for each sport.

## First-time setup

1. Create a **public** repository named `GSIS-GameStats` and push this folder to its `main` branch.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` builds and publishes the site to `https://<owner>.github.io/GSIS-GameStats/`.

## Admins

Each admin needs a GitHub account with write access to the repository and their own
fine-grained token (Contents: Read and write, this repository only). The admin page explains how to make one.
"Save" commits `db.json`; the public site updates about a minute later. "Practice without saving" lets anyone try the admin pages safely.

## Stat items

Typed-in items are entered per game. Calculated items use formulas of item keys with `+ - * /` and brackets,
e.g. `2 * fg2m + 3 * fg3m + ftm`. Rates are worked out from totals, so season and career percentages are correct.

## Local development

```
npm install
npm run dev
```

`scripts/seed-from-sheet.mjs` is the one-off import of the 2026-27 conference games from the Google Sheet. Running it again overwrites `db.json`.
