import { useState } from 'react';
import { useAdmin } from './Admin.jsx';
import { roster } from '../lib/stats.js';
import { newId } from '../lib/defaults.js';

function Seasons() {
  const { db, update } = useAdmin();
  const [name, setName] = useState('');
  const add = (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || db.seasons.some((s) => s.name === n)) return;
    update((d) => d.seasons.push({ id: newId('s'), name: n }));
    setName('');
  };
  const remove = (s) => {
    if (db.games.some((g) => g.seasonId === s.id)) { window.alert(`${s.name} has games, so it can't be deleted.`); return; }
    if (!window.confirm(`Delete season ${s.name} and its rosters?`)) return;
    update((d) => { d.seasons = d.seasons.filter((x) => x.id !== s.id); d.rosters = d.rosters.filter((r) => r.seasonId !== s.id); });
  };
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Seasons</h3>
      <div className="row">
        {[...db.seasons].sort((a, b) => b.name.localeCompare(a.name)).map((s) => (
          <span key={s.id} className="chip">{s.name} <button className="btn small" style={{ padding: '0 6px', marginLeft: 4 }} onClick={() => remove(s)} title="Delete season">×</button></span>
        ))}
        <form onSubmit={add} className="row">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 2027-28" style={{ width: 120 }} />
          <button className="btn primary small" type="submit" disabled={!name.trim()}>+ Add season</button>
        </form>
      </div>
    </div>
  );
}

export default function RostersAdmin() {
  const { db, update } = useAdmin();
  const seasons = [...db.seasons].sort((a, b) => b.name.localeCompare(a.name));
  const [seasonId, setSeasonId] = useState(seasons[0]?.id || '');
  const [sportId, setSportId] = useState(db.sports.find((s) => s.active)?.id || db.sports[0].id);
  const [pick, setPick] = useState('');
  const [copyFrom, setCopyFrom] = useState('');

  const list = roster(db, seasonId, sportId);
  const registered = new Set(list.map((r) => r.playerId));
  const available = db.players.filter((p) => !registered.has(p.id)).sort((a, b) => a.name.localeCompare(b.name));
  const sport = db.sports.find((s) => s.id === sportId);

  const editReg = (pid, mut) => update((d) => mut(d.rosters.find((r) => r.seasonId === seasonId && r.sportId === sportId && r.playerId === pid)));
  const addPlayer = () => {
    if (!pick) return;
    update((d) => d.rosters.push({ seasonId, sportId, playerId: pick, number: '', order: list.length }));
    setPick('');
  };
  const removePlayer = (r) => {
    const used = db.games.some((g) => g.seasonId === seasonId && g.sportId === sportId && g.lines?.[r.playerId]);
    if (used) { window.alert(`${r.player.name} has stats in this season's games. Remove those stats first.`); return; }
    update((d) => { d.rosters = d.rosters.filter((x) => !(x.seasonId === seasonId && x.sportId === sportId && x.playerId === r.playerId)); });
  };
  const move = (idx, dir) => update((d) => {
    const regs = roster(d, seasonId, sportId);
    const j = idx + dir;
    if (j < 0 || j >= regs.length) return;
    [regs[idx], regs[j]] = [regs[j], regs[idx]];
    regs.forEach((r, i) => { d.rosters.find((x) => x.seasonId === seasonId && x.sportId === sportId && x.playerId === r.playerId).order = i; });
  });
  const copy = () => {
    if (!copyFrom) return;
    update((d) => {
      roster(d, copyFrom, sportId).forEach((r) => {
        if (!d.rosters.some((x) => x.seasonId === seasonId && x.sportId === sportId && x.playerId === r.playerId)) {
          d.rosters.push({ seasonId, sportId, playerId: r.playerId, number: r.number, order: r.order });
        }
      });
    });
  };

  return (
    <>
      <Seasons />
      <h2>Roster</h2>
      {!seasons.length ? <div className="empty">Add a season first.</div> : (
        <>
          <div className="controls">
            <label>Season
              <select value={seasonId} onChange={(e) => setSeasonId(e.target.value)}>
                {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label>Sport
              <select value={sportId} onChange={(e) => setSportId(e.target.value)}>
                {db.sports.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? '' : ' (hidden)'}</option>)}
              </select>
            </label>
          </div>
          {!sport.active && <div className="notice">{sport.name} is hidden on the public pages. Turn it on in the Stat items tab when you're ready.</div>}
          <div className="table-wrap">
            <table className="edit">
              <thead><tr><th>Order</th><th>#</th><th>Player</th><th /></tr></thead>
              <tbody>
                {list.map((r, i) => (
                  <tr key={r.playerId}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn small" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>{' '}
                      <button className="btn small" onClick={() => move(i, 1)} disabled={i === list.length - 1}>↓</button>
                    </td>
                    <td><input type="text" value={r.number ?? ''} style={{ width: 60 }} onChange={(e) => editReg(r.playerId, (x) => { x.number = e.target.value; })} /></td>
                    <td style={{ fontWeight: 600 }}>{r.player.name}</td>
                    <td><button className="btn small danger" onClick={() => removePlayer(r)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!list.length && <div className="empty">Nobody registered for {sport.name} in this season yet.</div>}
          <div className="row" style={{ marginTop: 12 }}>
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose a player…</option>
              {available.map((p) => <option key={p.id} value={p.id}>{p.name}{p.birthYear ? ` (${p.birthYear})` : ''}</option>)}
            </select>
            <button className="btn primary" onClick={addPlayer} disabled={!pick}>+ Register</button>
            <span className="spacer" />
            <select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
              <option value="">Copy roster from…</option>
              {seasons.filter((s) => s.id !== seasonId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button className="btn" onClick={copy} disabled={!copyFrom}>Copy</button>
          </div>
          <p className="muted small">New players are added on the Players tab. The order here is the order on the stats tables.</p>
        </>
      )}
    </>
  );
}
