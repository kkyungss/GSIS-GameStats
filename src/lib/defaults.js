// Starting stat items for each sport. All of these can be changed on the admin page.
// type "input": typed in per game. type "formula": worked out from other items.
// format: int, pct (0%), pct1 (0.0%), dec1, dec2.

const i = (key, abbr, label) => ({ key, abbr, label, type: 'input', format: 'int', visible: true });
const f = (key, abbr, label, formula, format = 'int') => ({ key, abbr, label, type: 'formula', formula, format, visible: true });

export const BASKETBALL_DEFS = [
  i('fg2m', '2PT M', '2-point field goals made'),
  i('fg2a', '2PT A', '2-point field goals attempted'),
  f('fg2pct', '2PT%', '2-point percentage', 'fg2m / fg2a', 'pct'),
  i('fg3m', '3PT M', '3-point field goals made'),
  i('fg3a', '3PT A', '3-point field goals attempted'),
  f('fg3pct', '3PT%', '3-point percentage', 'fg3m / fg3a', 'pct'),
  f('fgm', 'FG M', 'Field goals made (2PT + 3PT)', 'fg2m + fg3m'),
  f('fga', 'FG A', 'Field goals attempted (2PT + 3PT)', 'fg2a + fg3a'),
  f('fgpct', 'FG%', 'Field goal percentage', 'fgm / fga', 'pct'),
  i('ftm', 'FT M', 'Free throws made'),
  i('fta', 'FT A', 'Free throws attempted'),
  f('ftpct', 'FT%', 'Free throw percentage', 'ftm / fta', 'pct'),
  i('oreb', 'OFF R', 'Offensive rebounds'),
  i('dreb', 'DEF R', 'Defensive rebounds'),
  f('reb', 'Total R', 'Total rebounds', 'oreb + dreb'),
  i('pf', 'Fouls', 'Personal fouls'),
  i('stl', 'Steals', 'Steals'),
  i('blk', 'Blocks', 'Blocks'),
  i('tov', 'TO', 'Turnovers'),
  i('ast', 'Assists', 'Assists'),
  f('pts', 'PTS', 'Total points', '2 * fg2m + 3 * fg3m + ftm'),
];

export const VOLLEYBALL_DEFS = [
  i('k', 'K', 'Kills'),
  i('e', 'E', 'Attack errors'),
  i('ta', 'TA', 'Total attacks'),
  f('hitpct', 'Hit%', 'Hitting percentage', '(k - e) / ta', 'pct1'),
  i('ast', 'A', 'Assists'),
  i('sa', 'SA', 'Service aces'),
  i('se', 'SE', 'Service errors'),
  i('dig', 'Digs', 'Digs'),
  i('bs', 'BS', 'Block solos'),
  i('ba', 'BA', 'Block assists'),
  f('blk', 'Blocks', 'Total blocks (solo + half of assists)', 'bs + ba / 2', 'dec1'),
  f('pts', 'PTS', 'Points (kills + aces + blocks)', 'k + sa + bs + ba / 2', 'dec1'),
];

export const SOCCER_DEFS = [
  i('g', 'G', 'Goals'),
  i('a', 'A', 'Assists'),
  f('pts', 'PTS', 'Points (2 per goal, 1 per assist)', '2 * g + a'),
  i('sh', 'SH', 'Shots'),
  i('sog', 'SOG', 'Shots on goal'),
  f('sogpct', 'SOG%', 'Shots on goal percentage', 'sog / sh', 'pct'),
  i('yc', 'YC', 'Yellow cards'),
  i('rc', 'RC', 'Red cards'),
  i('sv', 'SV', 'Saves (goalkeeper)'),
  i('ga', 'GA', 'Goals against (goalkeeper)'),
];

// leader: shown in the "Leaders" tiles on the team page (per game).
const leaders = (defs, keys) => defs.map((d) => (keys.includes(d.key) ? { ...d, leader: true } : d));

export const DEFAULT_SPORTS = [
  { id: 'basketball', name: 'Basketball', active: true, defs: leaders(BASKETBALL_DEFS, ['pts', 'reb', 'ast', 'stl', 'blk']) },
  { id: 'volleyball', name: 'Volleyball', active: false, defs: leaders(VOLLEYBALL_DEFS, ['k', 'dig', 'sa', 'ast']) },
  { id: 'soccer', name: 'Soccer', active: false, defs: leaders(SOCCER_DEFS, ['g', 'a', 'sv']) },
];

export function emptyDb() {
  return { version: 1, team: { name: 'GSIS' }, sports: DEFAULT_SPORTS, seasons: [], players: [], rosters: [], games: [] };
}

export const newId = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
