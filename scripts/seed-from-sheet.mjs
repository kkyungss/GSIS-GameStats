// One-off import of the 2026-27 basketball conference games from the Google Sheet.
// Sheet columns: FG M / FG A in the sheet were 2-point shots only, so they map to fg2m / fg2a.
// A player with every cell empty in a game is recorded as not played.
// Run: node scripts/seed-from-sheet.mjs
import { writeFileSync } from 'node:fs';
import { emptyDb } from '../src/lib/defaults.js';

const COLS = ['fg2m', 'fg2a', 'fg3m', 'fg3a', 'ftm', 'fta', 'oreb', 'dreb', 'pf', 'stl', 'tov', 'ast'];

const PLAYERS = [
  ['Hannah Yoon', 7], ['Sonia Kline', 14], ['Gracielle Yu', 11], ['Yoobin Song', 1],
  ['Rachel Kang', 13], ['Vivi Courliss', 5], ['Minji Park', 2], ['Charlotte Kim', 8],
  ['Rosemary Cheong', 9], ['Sereno Kido', 6], ['Skylar Park', 10],
];

const _ = null;
// One row per player in the order above: 2PM 2PA 3PM 3PA FTM FTA OREB DREB PF STL TO AST
const GAMES = [
  {
    opponent: 'TCIS', homeAway: 'away', date: '2026-11-18', ourScore: 17, oppScore: 36, rows: [
      [1, 4, _, _, _, _, 3, 1, 1, _, 9, 1],
      [2, 6, 0, 2, _, _, _, 3, _, _, 2, 1],
      [2, 15, _, _, 2, 2, 5, 5, _, _, 7, _],
      [2, 4, _, _, _, _, _, 1, 1, 3, 3, _],
      [0, 2, _, _, 1, 3, 1, 2, _, _, 3, _],
      [_, _, _, _, _, _, _, _, _, _, 4, _],
      [0, 7, _, _, _, _, _, 4, _, 2, 2, _],
      [_, _, _, _, _, _, _, 1, _, _, 2, _],
      [0, 1, _, _, _, _, _, 4, 1, 1, 2, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
    ],
  },
  {
    opponent: 'KKFS', homeAway: 'away', date: '2026-11-20', ourScore: 14, oppScore: 24, rows: [
      [4, 14, _, _, 1, 8, 4, 1, _, 1, 6, 2],
      [_, 2, _, _, _, _, _, 2, _, 1, 6, _],
      [_, 8, _, _, 0, 2, 4, 7, 1, 3, 7, _],
      [_, 2, _, _, 1, 0, _, 2, 3, 3, 10, 1],
      [1, 4, _, _, 0, 2, 1, 2, _, 1, 5, 2],
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [1, 3, _, _, _, _, _, 2, _, _, 3, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [_, 2, _, _, _, _, _, 1, _, 2, 1, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
    ],
  },
  {
    opponent: 'DMHS', homeAway: 'home', date: '2026-11-21', ourScore: 21, oppScore: 25, rows: [
      [3, 19, _, _, 1, 6, 10, 7, 2, 3, 7, 2],
      [1, 2, _, _, 1, 2, 1, 2, 1, 1, 2, _],
      [3, 19, _, _, 1, 11, 3, 5, 2, 4, 4, 2],
      [0, 3, _, _, 0, 2, 1, 3, 3, 2, 5, _],
      [1, 5, _, _, 0, 4, 2, _, 1, _, 8, 1],
      [0, 1, _, _, _, _, 5, 8, 0, _, 4, 1],
      [1, 5, _, _, _, _, _, 2, 1, _, 6, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, 1, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
    ],
  },
  {
    opponent: 'CDS', homeAway: 'away', date: '2026-11-25', ourScore: 18, oppScore: 31, rows: [
      [_, _, _, _, _, _, _, _, _, _, _, _],
      [3, 10, _, _, _, _, 1, 5, _, _, _, _],
      [5, 14, _, _, 0, 2, 8, 4, _, _, _, _],
      [_, 10, _, _, _, _, 1, 2, 1, 2, _, _],
      [_, 3, _, _, 0, 4, 2, 1, 1, 5, _, _],
      [_, 4, _, _, _, _, 3, 7, _, 1, _, _],
      [_, 7, _, _, _, _, 1, 1, _, 1, _, _],
      [_, 1, _, _, _, _, _, _, _, _, _, _],
      [1, 6, _, _, _, _, 5, 2, 2, 3, _, _],
      [_, _, _, _, _, _, _, _, 1, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, _, _],
    ],
  },
];

const db = emptyDb();
const season = { id: 's_2026_27', name: '2026-27' };
db.seasons.push(season);
const slug = (n) => `p_${n.toLowerCase().replace(/[^a-z]+/g, '_')}`;
PLAYERS.forEach(([name, number], order) => {
  db.players.push({ id: slug(name), name, birthYear: null, photo: null });
  db.rosters.push({ seasonId: season.id, sportId: 'basketball', playerId: slug(name), number: String(number), order });
});
GAMES.forEach((g, gi) => {
  const lines = {};
  g.rows.forEach((row, pi) => {
    const s = {};
    row.forEach((v, ci) => { if (v !== null) s[COLS[ci]] = v; });
    const pid = slug(PLAYERS[pi][0]);
    lines[pid] = Object.keys(s).length ? { s } : { dnp: true, s: {} };
  });
  db.games.push({
    id: `g_bb_conf_${gi + 1}`, seasonId: season.id, sportId: 'basketball', type: 'conference',
    date: g.date, opponent: g.opponent, homeAway: g.homeAway, ourScore: g.ourScore, oppScore: g.oppScore, notes: '', lines,
  });
});

writeFileSync(new URL('../public/data/db.json', import.meta.url), `${JSON.stringify(db, null, 1)}\n`);
console.log(`Wrote ${db.players.length} players and ${db.games.length} games.`);
