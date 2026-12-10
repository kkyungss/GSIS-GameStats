import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDb } from '../lib/useDb.js';
import { useFilters, FilterBar, StatTable, Seg, TypeBadge, Loading, PlayerLink } from '../lib/ui.jsx';
import { filterGames, playerTotals, teamTotals, roster, record, gameResult, formatDate, perGameValue, formatPerGame, TYPE_LABEL } from '../lib/stats.js';

export default function Home() {
  const { db, error } = useDb();
  const f = useFilters(db);
  const [view, setView] = useState('total');
  if (!db) return <Loading error={error} />;

  const sport = db.sports.find((s) => s.id === f.sportId);
  const season = db.seasons.find((s) => s.id === f.seasonId);
  if (!sport || !season) return <div className="empty">No seasons yet. Add one on the Admin page.</div>;

  const defs = sport.defs;
  const games = filterGames(db, f);
  const players = roster(db, f.seasonId, f.sportId);
  const rows = players.map((r) => ({
    key: r.playerId,
    number: r.number,
    label: <PlayerLink player={r.player} query={f.query} />,
    player: r.player,
    ...playerTotals(defs, games, r.playerId),
  }));
  const total = teamTotals(defs, games);
  const ptsDef = defs.find((d) => d.key === 'pts');
  const leaderDefs = defs.filter((d) => d.leader && d.visible !== false)
    .sort((a, b) => (b.key === 'pts') - (a.key === 'pts'));

  return (
    <>
      <h1>{season.name} {sport.name}</h1>
      <p className="muted">{TYPE_LABEL[f.type]} · {games.length} game{games.length === 1 ? '' : 's'}</p>
      <FilterBar f={f} />

      <div className="tiles">
        <div className="tile"><div className="k">Record</div><div className="v">{record(games)}</div><div className="s">{games.length} played</div></div>
        {ptsDef && (
          <div className="tile"><div className="k">Team {ptsDef.abbr} / game</div><div className="v">{formatPerGame(ptsDef, total.values.pts, games.length)}</div><div className="s">{total.values.pts} total</div></div>
        )}
        {leaderDefs.map((d) => {
          const best = rows.filter((r) => r.gp > 0 && r.values[d.key] > 0)
            .sort((a, b) => perGameValue(d, b.values[d.key], b.gp) - perGameValue(d, a.values[d.key], a.gp))[0];
          return (
            <div className="tile" key={d.key}>
              <div className="k">{d.abbr} leader</div>
              {best ? (
                <>
                  <div className="v">{formatPerGame(d, best.values[d.key], best.gp)}</div>
                  <div className="s"><PlayerLink player={best.player} query={f.query} /> · per game</div>
                </>
              ) : <div className="v muted">–</div>}
            </div>
          );
        })}
      </div>

      <div className="row">
        <h2>Player stats</h2>
        <span className="spacer" />
        <Seg value={view} options={[['total', 'Totals'], ['avg', 'Per game']]} onChange={setView} />
      </div>
      {rows.length ? (
        <StatTable defs={defs} rows={rows} total={{ ...total, label: 'Team Total' }} perGame={view === 'avg'} />
      ) : <div className="empty">No players registered for this season and sport yet.</div>}
      <p className="muted small">Percentages are worked out from totals. Shaded columns are calculated. Tap a player for their full record.</p>

      <h2>Games</h2>
      {games.length ? (
        <div className="table-wrap">
          <table className="stats">
            <thead><tr><th className="l">Date</th><th className="l">Type</th><th className="l name">Opponent</th><th>Result</th><th>Score</th><th /></tr></thead>
            <tbody>
              {games.map((g) => {
                const res = gameResult(g);
                return (
                  <tr key={g.id}>
                    <td className="l">{formatDate(g.date)}</td>
                    <td className="l"><TypeBadge type={g.type} /></td>
                    <td className="l name"><Link to={`/game/${g.id}`}>{g.homeAway === 'away' ? '@ ' : 'vs '}{g.opponent || 'TBD'}</Link></td>
                    <td><span className={`res ${res || ''}`}>{res || '–'}</span></td>
                    <td>{res ? `${g.ourScore} – ${g.oppScore}` : ''}</td>
                    <td><Link to={`/game/${g.id}`}>Box score</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <div className="empty">No {f.type === 'all' ? '' : `${TYPE_LABEL[f.type].toLowerCase()} `}games yet.</div>}
    </>
  );
}

