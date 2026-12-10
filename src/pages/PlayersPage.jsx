import { Link } from 'react-router-dom';
import { useDb, photoUrl } from '../lib/useDb.js';
import { useFilters, Loading, Avatar } from '../lib/ui.jsx';
import { roster } from '../lib/stats.js';

export default function PlayersPage() {
  const { db, error } = useDb();
  const f = useFilters(db);
  if (!db) return <Loading error={error} />;

  const season = db.seasons.find((s) => s.id === f.seasonId);
  // Everyone registered in any sport this season, with their sports and numbers.
  const map = new Map();
  for (const sport of db.sports) {
    for (const r of roster(db, f.seasonId, sport.id)) {
      if (!map.has(r.playerId)) map.set(r.playerId, { player: r.player, sports: [] });
      map.get(r.playerId).sports.push({ name: sport.name, number: r.number });
    }
  }
  const list = [...map.values()].sort((a, b) => a.player.name.localeCompare(b.player.name));

  return (
    <>
      <h1>Players</h1>
      <div className="controls">
        <label>Season
          <select value={f.seasonId} onChange={(e) => f.set('season', e.target.value)}>
            {f.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      {list.length ? (
        <div className="player-grid">
          {list.map(({ player, sports }) => (
            <Link key={player.id} to={`/player/${player.id}?season=${f.seasonId}`} className="player-card">
              <div className="ph">{photoUrl(player) ? <img src={photoUrl(player)} alt="" /> : <Avatar player={player} size={84} />}</div>
              <div className="body">
                <div className="nm">{player.name}</div>
                <div className="muted small">{sports.map((s) => `${s.name}${s.number !== '' && s.number != null ? ` #${s.number}` : ''}`).join(' · ')}</div>
              </div>
            </Link>
          ))}
        </div>
      ) : <div className="empty">No players registered{season ? ` for ${season.name}` : ''} yet.</div>}
    </>
  );
}
