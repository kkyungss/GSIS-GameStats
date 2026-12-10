import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useDb } from '../lib/useDb.js';
import { StatTable, Seg, Loading, Avatar, TYPE_OPTIONS } from '../lib/ui.jsx';
import { filterGames, playerTotals, lineValues, played, formatDate, gameResult, TYPE_LABEL } from '../lib/stats.js';

function SportSection({ db, sport, player, type, view, preferredSeason }) {
  const regs = db.rosters.filter((r) => r.playerId === player.id && r.sportId === sport.id);
  const seasons = db.seasons.filter((s) => regs.some((r) => r.seasonId === s.id)).sort((a, b) => a.name.localeCompare(b.name));
  const [logSeason, setLogSeason] = useState(
    seasons.some((s) => s.id === preferredSeason) ? preferredSeason : seasons[seasons.length - 1]?.id,
  );
  const defs = sport.defs;

  const seasonRows = seasons.map((s) => {
    const reg = regs.find((r) => r.seasonId === s.id);
    return {
      key: s.id,
      number: reg?.number,
      label: <Link to={`/?season=${s.id}&sport=${sport.id}&type=${type}`}>{s.name}</Link>,
      ...playerTotals(defs, filterGames(db, { seasonId: s.id, sportId: sport.id, type }), player.id),
    };
  });
  const career = playerTotals(defs, filterGames(db, { sportId: sport.id, type }), player.id);

  const logGames = filterGames(db, { seasonId: logSeason, sportId: sport.id, type }).filter((g) => played(g.lines?.[player.id]));
  const logRows = logGames.map((g) => {
    const res = gameResult(g);
    return {
      key: g.id,
      label: <Link to={`/game/${g.id}`}>{formatDate(g.date)} {g.homeAway === 'away' ? '@' : 'vs'} {g.opponent}</Link>,
      extra: { res: res ? <span className={`res ${res}`}>{res} {g.ourScore}-{g.oppScore}</span> : '', type: TYPE_LABEL[g.type] },
      gp: 1,
      values: lineValues(defs, g.lines[player.id]),
    };
  });

  return (
    <section>
      <h2>{sport.name}</h2>
      <h3>By season <span className="muted small">({TYPE_LABEL[type]}{view === 'avg' ? ', per game' : ''})</span></h3>
      <StatTable defs={defs} rows={seasonRows} total={{ ...career, label: 'Career' }} perGame={view === 'avg'} firstHeader="Season" />

      <div className="row" style={{ marginTop: 18 }}>
        <h3 style={{ margin: 0 }}>Game log</h3>
        {seasons.length > 1 && (
          <select value={logSeason} onChange={(e) => setLogSeason(e.target.value)}>
            {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>
      <div style={{ marginTop: 8 }}>
        {logRows.length ? (
          <StatTable defs={defs} rows={logRows} showGp={false} showNumber={false} firstHeader="Game"
            extraCols={[{ key: 'type', label: 'Type' }, { key: 'res', label: 'Result' }]} />
        ) : <div className="empty">No games played{type !== 'all' ? ` (${TYPE_LABEL[type].toLowerCase()})` : ''} this season.</div>}
      </div>
    </section>
  );
}

export default function PlayerPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { db, error } = useDb();
  const [type, setType] = useState(params.get('type') || 'all');
  const [view, setView] = useState('total');
  if (!db) return <Loading error={error} />;
  const player = db.players.find((p) => p.id === id);
  if (!player) return <div className="empty">Player not found.</div>;

  const sports = db.sports.filter((s) => db.rosters.some((r) => r.playerId === id && r.sportId === s.id));
  const sportParam = params.get('sport');
  sports.sort((a, b) => (a.id === sportParam ? -1 : b.id === sportParam ? 1 : 0));
  const latestNumbers = sports.map((s) => {
    const regs = db.rosters.filter((r) => r.playerId === id && r.sportId === s.id)
      .map((r) => ({ ...r, season: db.seasons.find((x) => x.id === r.seasonId)?.name || '' }))
      .sort((a, b) => b.season.localeCompare(a.season));
    return { sport: s.name, number: regs[0]?.number };
  });

  return (
    <>
      <p className="small"><Link to="/players">← Players</Link></p>
      <div className="profile">
        <Avatar player={player} size={120} />
        <div>
          <h1>{player.name}</h1>
          <div className="meta">
            {latestNumbers.map((x) => <span key={x.sport} className="chip">{x.sport}{x.number !== '' && x.number != null ? ` #${x.number}` : ''}</span>)}
            {player.birthYear && <span className="chip gold">Born {player.birthYear}</span>}
          </div>
        </div>
      </div>
      <div className="controls">
        <label>Games<Seg value={type} options={TYPE_OPTIONS} onChange={setType} /></label>
        <label>Show<Seg value={view} options={[['total', 'Totals'], ['avg', 'Per game']]} onChange={setView} /></label>
      </div>
      {sports.length ? sports.map((s) => (
        <SportSection key={s.id} db={db} sport={s} player={player} type={type} view={view} preferredSeason={params.get('season')} />
      )) : <div className="empty">This player has not been registered for a sport yet.</div>}
    </>
  );
}
