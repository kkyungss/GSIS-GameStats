import { Link, useParams } from 'react-router-dom';
import { useDb } from '../lib/useDb.js';
import { StatTable, TypeBadge, Loading, PlayerLink } from '../lib/ui.jsx';
import { lineValues, played, roster, teamTotals, gameResult, formatDate } from '../lib/stats.js';

export default function GamePage() {
  const { id } = useParams();
  const { db, error } = useDb();
  if (!db) return <Loading error={error} />;
  const g = db.games.find((x) => x.id === id);
  if (!g) return <div className="empty">Game not found.</div>;

  const sport = db.sports.find((s) => s.id === g.sportId);
  const season = db.seasons.find((s) => s.id === g.seasonId);
  const query = `?season=${g.seasonId}&sport=${g.sportId}`;
  const reg = roster(db, g.seasonId, g.sportId);
  const rows = [];
  const dnp = [];
  for (const r of reg) {
    const line = g.lines?.[r.playerId];
    if (played(line)) rows.push({ key: r.playerId, number: r.number, label: <PlayerLink player={r.player} query={query} />, gp: 1, values: lineValues(sport.defs, line) });
    else dnp.push(r.player.name);
  }
  const total = teamTotals(sport.defs, [g]);
  const res = gameResult(g);

  return (
    <>
      <p className="small"><Link to={`/${query}`}>← {season?.name} {sport?.name}</Link></p>
      <h1>{g.homeAway === 'away' ? '@ ' : 'vs '}{g.opponent || 'TBD'}</h1>
      <div className="row">
        <span className="muted">{formatDate(g.date)}</span>
        <TypeBadge type={g.type} />
        {res && <span className={`res ${res}`}>{res} {g.ourScore} – {g.oppScore}</span>}
      </div>
      {g.notes && <p>{g.notes}</p>}
      <h2>Box score</h2>
      {rows.length ? <StatTable defs={sport.defs} rows={rows} total={{ ...total, gp: '', label: 'Team Total' }} showGp={false} /> : <div className="empty">No stats entered for this game yet.</div>}
      {dnp.length > 0 && <p className="muted small">Did not play: {dnp.join(', ')}</p>}
    </>
  );
}
