import { parseFormula, evalTree } from './formula.js';

const treeCache = new Map();
function treeFor(formula) {
  if (!treeCache.has(formula)) {
    try { treeCache.set(formula, parseFormula(formula)); } catch { treeCache.set(formula, null); }
  }
  return treeCache.get(formula);
}

export const inputDefs = (defs) => defs.filter((d) => d.type !== 'formula');
export const visibleDefs = (defs) => defs.filter((d) => d.visible !== false);
export const isRate = (def) => String(def.format || '').startsWith('pct') || def.format === 'rate';

// Given summed input values, works out every item (formulas included).
// Rates come out right for any group of games, because they are worked out from totals.
export function computeValues(defs, inputs) {
  const byKey = Object.fromEntries(defs.map((d) => [d.key, d]));
  const memo = {};
  const visiting = new Set();
  const get = (key) => {
    if (key in memo) return memo[key];
    const d = byKey[key];
    if (!d) return 0;
    if (d.type !== 'formula') return (memo[key] = Number(inputs[key]) || 0);
    if (visiting.has(key)) return 0;
    visiting.add(key);
    const tree = treeFor(d.formula);
    const v = tree ? evalTree(tree, get) : 0;
    visiting.delete(key);
    return (memo[key] = Number.isFinite(v) ? v : 0);
  };
  defs.forEach((d) => get(d.key));
  return memo;
}

export function filterGames(db, { seasonId, sportId, type = 'all' }) {
  return db.games
    .filter((g) => (!seasonId || g.seasonId === seasonId) && (!sportId || g.sportId === sportId))
    .filter((g) => type === 'all' || g.type === type)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
}

export const played = (line) => line && !line.dnp;

// Totals for one player over a list of games.
export function playerTotals(defs, games, playerId) {
  const sums = {};
  let gp = 0;
  for (const g of games) {
    const line = g.lines?.[playerId];
    if (!played(line)) continue;
    gp += 1;
    for (const d of inputDefs(defs)) sums[d.key] = (sums[d.key] || 0) + (Number(line.s?.[d.key]) || 0);
  }
  return { gp, values: computeValues(defs, sums) };
}

export function lineValues(defs, line) {
  return computeValues(defs, line?.s || {});
}

// Team totals over a list of games: every line of every game.
export function teamTotals(defs, games) {
  const sums = {};
  for (const g of games) {
    for (const line of Object.values(g.lines || {})) {
      if (!played(line)) continue;
      for (const d of inputDefs(defs)) sums[d.key] = (sums[d.key] || 0) + (Number(line.s?.[d.key]) || 0);
    }
  }
  return { gp: games.length, values: computeValues(defs, sums) };
}

export function formatValue(def, v) {
  const n = Number(v) || 0;
  switch (def.format) {
    case 'pct': return `${Math.round(n * 100)}%`;
    case 'pct1': return `${(n * 100).toFixed(1)}%`;
    case 'dec1': return n.toFixed(1);
    case 'dec2': case 'rate': return n.toFixed(2);
    default: return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
}

// Per-game value: counting stats are divided by games played, rates stay as they are.
export function perGameValue(def, totalValue, gp) {
  if (isRate(def)) return totalValue;
  return gp ? totalValue / gp : 0;
}

export function formatPerGame(def, totalValue, gp) {
  const v = perGameValue(def, totalValue, gp);
  return isRate(def) ? formatValue(def, v) : v.toFixed(1);
}

export function gameResult(g) {
  if (g.ourScore === '' || g.ourScore == null || g.oppScore === '' || g.oppScore == null) return null;
  const a = Number(g.ourScore), b = Number(g.oppScore);
  return a > b ? 'W' : a < b ? 'L' : 'T';
}

export function record(games) {
  const r = { W: 0, L: 0, T: 0 };
  games.forEach((g) => { const x = gameResult(g); if (x) r[x] += 1; });
  return r.T ? `${r.W}-${r.L}-${r.T}` : `${r.W}-${r.L}`;
}

export const TYPE_LABEL = { conference: 'Conference', tournament: 'Tournament', all: 'All games' };

export function roster(db, seasonId, sportId) {
  return db.rosters
    .filter((r) => r.seasonId === seasonId && r.sportId === sportId)
    .map((r) => ({ ...r, player: db.players.find((p) => p.id === r.playerId) }))
    .filter((r) => r.player)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.player.name.localeCompare(b.player.name));
}

export function formatDate(d) {
  if (!d) return '';
  const dt = new Date(`${d}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const VENUE_LABEL = { home: 'Home', away: 'Away', neutral: 'Neutral' };

// "@ CDS" for away games, "vs CDS" otherwise.
export const matchup = (g) => `${g.homeAway === 'away' ? '@' : 'vs'} ${g.opponent || 'TBD'}`;

// Reads "@ CDS" / "vs CDS" typed into the opponent box: returns the plain name and the venue it implies.
export function parseOpponent(text) {
  // "vs" only counts when a space or dot follows it, so a school called "Vsomething" is left alone.
  const m = String(text).match(/^\s*(@|vs\.|vs(?=\s))\s*(.*)$/i);
  if (!m) return { opponent: text, homeAway: null };
  return { opponent: m[2], homeAway: m[1] === '@' ? 'away' : 'home' };
}
