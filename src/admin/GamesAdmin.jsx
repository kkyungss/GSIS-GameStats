import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAdmin } from './Admin.jsx';
import { useFilters, FilterBar, TypeBadge, VenueBadge, Seg } from '../lib/ui.jsx';
import { filterGames, roster, lineValues, teamTotals, formatValue, inputDefs, visibleDefs, played, gameResult, formatDate, matchup, parseOpponent } from '../lib/stats.js';
import { newId } from '../lib/defaults.js';

function GameList() {
  const { db, update } = useAdmin();
  const f = useFilters(db);
  const nav = useNavigate();
  if (!f.seasons.length) return <div className="empty">Add a season first on the <Link to="/admin/rosters">Seasons &amp; rosters</Link> tab.</div>;
  const games = filterGames(db, f);

  const add = () => {
    const id = newId('g');
    const today = new Date().toISOString().slice(0, 10);
    update((d) => d.games.push({
      id, seasonId: f.seasonId, sportId: f.sportId, type: f.type === 'tournament' ? 'tournament' : 'conference',
      date: today, opponent: '', homeAway: 'home', ourScore: '', oppScore: '', notes: '', lines: {},
    }));
    nav(`/admin/games/${id}${f.query}`);
  };

  return (
    <>
      <FilterBar f={f} />
      <div className="row" style={{ margin: '10px 0' }}>
        <button className="btn primary" onClick={add}>+ New game</button>
        <span className="muted small">{roster(db, f.seasonId, f.sportId).length} players registered for this season</span>
      </div>
      {games.length ? (
        <div className="table-wrap">
          <table className="stats">
            <thead><tr><th className="l">Date</th><th className="l">Type</th><th className="l">Home / Away</th><th className="l name">Opponent</th><th>Score</th><th>Players</th><th /></tr></thead>
            <tbody>
              {games.map((g) => (
                <tr key={g.id}>
                  <td className="l">{formatDate(g.date)}</td>
                  <td className="l"><TypeBadge type={g.type} /></td>
                  <td className="l"><VenueBadge homeAway={g.homeAway} /></td>
                  <td className="l name">{g.opponent ? matchup(g) : <i className="muted">no opponent</i>}</td>
                  <td><span className={`res ${gameResult(g) || ''}`}>{gameResult(g) ? `${gameResult(g)} ${g.ourScore}-${g.oppScore}` : '–'}</span></td>
                  <td>{Object.values(g.lines || {}).filter(played).length}</td>
                  <td><Link className="btn small" to={`/admin/games/${g.id}${f.query}`}>Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="empty">No games for this selection yet.</div>}
    </>
  );
}

function GameEditor() {
  const { id } = useParams();
  const { db, update } = useAdmin();
  const nav = useNavigate();
  const g = db.games.find((x) => x.id === id);
  if (!g) return <div className="empty">Game not found. <Link to="/admin/games">Back to games</Link></div>;
  const sport = db.sports.find((s) => s.id === g.sportId);
  const defs = visibleDefs(sport.defs);
  const inputs = inputDefs(sport.defs).filter((d) => d.visible !== false);
  const players = roster(db, g.seasonId, g.sportId);
  const back = `/admin/games?season=${g.seasonId}&sport=${g.sportId}`;

  const edit = (mut) => update((d) => mut(d.games.find((x) => x.id === id)));
  const setField = (k) => (e) => edit((gg) => { gg[k] = e.target.value; });
  // Typing "@ CDS" sets Away and keeps just "CDS"; "vs CDS" sets Home.
  const setOpponent = (e) => {
    const { opponent, homeAway } = parseOpponent(e.target.value);
    edit((gg) => { gg.opponent = opponent; if (homeAway) gg.homeAway = homeAway; });
  };
  const setScore = (k) => (e) => edit((gg) => { gg[k] = e.target.value === '' ? '' : Number(e.target.value); });
  const setPlayed = (pid, on) => edit((gg) => {
    gg.lines = gg.lines || {};
    if (on) gg.lines[pid] = { ...(gg.lines[pid] || { s: {} }), dnp: false };
    else if (gg.lines[pid]) gg.lines[pid].dnp = true;
  });
  const setStat = (pid, key, raw) => edit((gg) => {
    gg.lines = gg.lines || {};
    const line = gg.lines[pid] || { s: {} };
    line.dnp = false;
    line.s = line.s || {};
    if (raw === '') delete line.s[key]; else line.s[key] = Number(raw);
    gg.lines[pid] = line;
  });
  const remove = () => {
    if (!window.confirm('Delete this game and all its stats?')) return;
    nav(back);
    update((d) => { d.games = d.games.filter((x) => x.id !== id); });
  };
  // Enter moves down a row, like a spreadsheet.
  const onKey = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const { row, col } = e.target.dataset;
    const next = document.querySelector(`[data-row="${Number(row) + (e.shiftKey ? -1 : 1)}"][data-col="${col}"]`);
    if (next) { next.focus(); next.select?.(); }
  };

  const total = teamTotals(sport.defs, [g]);
  const hasPts = sport.defs.some((d) => d.key === 'pts');

  return (
    <>
      <p className="small"><Link to={back}>← All games</Link></p>
      <div className="row" style={{ marginBottom: 10 }}>
        <h1 style={{ margin: 0 }}>{matchup(g)}</h1>
        <VenueBadge homeAway={g.homeAway} />
        <TypeBadge type={g.type} />
      </div>
      <div className="card">
        <div className="form-grid">
          <label>Date<input type="date" value={g.date || ''} onChange={setField('date')} /></label>
          <label>Type
            <select value={g.type} onChange={setField('type')}>
              <option value="conference">Conference</option>
              <option value="tournament">Tournament</option>
            </select>
          </label>
          <label>Opponent<input type="text" value={g.opponent} onChange={setOpponent} placeholder="e.g. TCIS or @ TCIS" /></label>
          <label>Home / away
            <Seg value={g.homeAway || 'home'} onChange={(v) => edit((gg) => { gg.homeAway = v; })}
              options={[['home', 'Home (vs)'], ['away', 'Away (@)'], ['neutral', 'Neutral']]} />
          </label>
          <label>Our score<input type="number" min="0" value={g.ourScore} onChange={setScore('ourScore')} /></label>
          <label>Opponent score<input type="number" min="0" value={g.oppScore} onChange={setScore('oppScore')} /></label>
        </div>
        {hasPts && Number(g.ourScore) !== total.values.pts && (
          <p className="small muted">Points in the box score: <b>{total.values.pts}</b>{' '}
            <button className="btn small" onClick={() => edit((gg) => { gg.ourScore = total.values.pts; })}>Use as our score</button>
          </p>
        )}
        <label className="small muted" style={{ display: 'block', marginTop: 10 }}>Notes
          <textarea rows={2} style={{ width: '100%' }} value={g.notes || ''} onChange={setField('notes')} />
        </label>
      </div>

      <h2>Box score</h2>
      {players.length ? (
        <div className="table-wrap">
          <table className="edit grid">
            <thead>
              <tr>
                <th>#</th><th style={{ textAlign: 'left' }}>Player</th><th>Played</th>
                {defs.map((d) => <th key={d.key} title={d.label}>{d.abbr}</th>)}
              </tr>
            </thead>
            <tbody>
              {players.map((r, ri) => {
                const line = g.lines?.[r.playerId];
                const on = played(line);
                const vals = lineValues(sport.defs, line);
                return (
                  <tr key={r.playerId} className={on ? '' : 'dnp'}>
                    <td className="muted">{r.number}</td>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{r.player.name}</td>
                    <td style={{ textAlign: 'center' }}><input type="checkbox" checked={on} onChange={(e) => setPlayed(r.playerId, e.target.checked)} /></td>
                    {defs.map((d) => (d.type === 'formula'
                      ? <td key={d.key} className="calc">{on ? formatValue(d, vals[d.key]) : ''}</td>
                      : (
                        <td key={d.key}>
                          <input type="number" min="0" inputMode="numeric" value={line?.s?.[d.key] ?? ''}
                            data-row={ri} data-col={inputs.indexOf(d)} onKeyDown={onKey}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => setStat(r.playerId, d.key, e.target.value)} />
                        </td>
                      )))}
                  </tr>
                );
              })}
              <tr>
                <td /><td style={{ fontWeight: 700 }}>Team Total</td><td />
                {defs.map((d) => <td key={d.key} className="calc">{formatValue(d, total.values[d.key])}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      ) : <div className="empty">No players registered for this season and sport. Add them on the <Link to="/admin/rosters">Seasons &amp; rosters</Link> tab.</div>}
      <p className="muted small">Typing a number marks the player as played. Untick "Played" for players who did not play, so per-game averages stay right. Enter moves down; Shift+Enter moves up.</p>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn danger" onClick={remove}>Delete game</button>
        <span className="spacer" />
        <Link className="btn" to={back}>Done</Link>
      </div>
    </>
  );
}

export default function GamesAdmin() {
  return (
    <Routes>
      <Route index element={<GameList />} />
      <Route path=":id" element={<GameEditor />} />
    </Routes>
  );
}
