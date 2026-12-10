import { useState } from 'react';
import { useAdmin } from './Admin.jsx';
import { validateDefs } from '../lib/formula.js';

const FORMATS = [['int', 'Number'], ['dec1', 'Decimal (0.0)'], ['dec2', 'Decimal (0.00)'], ['pct', 'Percent (0%)'], ['pct1', 'Percent (0.0%)']];

export default function StatItemsAdmin() {
  const { db, update } = useAdmin();
  const [sportId, setSportId] = useState(db.sports[0].id);
  const [newKey, setNewKey] = useState('');
  const sport = db.sports.find((s) => s.id === sportId);
  const errors = validateDefs(sport.defs);

  const editSport = (mut) => update((d) => mut(d.sports.find((s) => s.id === sportId)));
  const editDef = (key, mut) => editSport((s) => mut(s.defs.find((x) => x.key === key)));
  const move = (i, dir) => editSport((s) => {
    const j = i + dir;
    if (j < 0 || j >= s.defs.length) return;
    [s.defs[i], s.defs[j]] = [s.defs[j], s.defs[i]];
  });
  const usage = (key) => db.games.filter((g) => g.sportId === sportId).reduce((n, g) => n + Object.values(g.lines || {}).filter((l) => l.s && key in l.s).length, 0);
  const remove = (d) => {
    const used = d.type === 'formula' ? 0 : usage(d.key);
    const msg = used
      ? `"${d.abbr}" has numbers entered in ${used} player lines. Deleting it hides those numbers (they stay in the data and come back if you re-add the key "${d.key}"). Delete?`
      : `Delete "${d.abbr}"?`;
    if (window.confirm(msg)) editSport((s) => { s.defs = s.defs.filter((x) => x.key !== d.key); });
  };
  const add = (e) => {
    e.preventDefault();
    const key = newKey.trim();
    if (!key) return;
    editSport((s) => s.defs.push({ key, abbr: key.toUpperCase(), label: key, type: 'input', format: 'int', visible: true }));
    setNewKey('');
  };

  return (
    <>
      <div className="controls">
        <label>Sport
          <select value={sportId} onChange={(e) => setSportId(e.target.value)}>
            {db.sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Public pages
          <select value={sport.active ? 'on' : 'off'} onChange={(e) => editSport((s) => { s.active = e.target.value === 'on'; })}>
            <option value="on">Shown</option>
            <option value="off">Hidden</option>
          </select>
        </label>
      </div>
      <div className="notice small">
        <b>Typed in</b> items are entered for each game. <b>Calculated</b> items use a formula of other items' keys with + − × ÷ and brackets,
        for example <code>2 * fg2m + 3 * fg3m + ftm</code> or <code>fgm / fga</code>. Percentages are always worked out from totals, so season and career rates are correct.
        Dividing by zero gives 0.
      </div>
      <div className="table-wrap">
        <table className="edit">
          <thead><tr><th>Order</th><th>Key</th><th>Column name</th><th>Description</th><th>Kind</th><th>Formula</th><th>Format</th><th>Show</th><th>Leader</th><th /></tr></thead>
          <tbody>
            {sport.defs.map((d, i) => (
              <tr key={d.key}>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn small" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>{' '}
                  <button className="btn small" onClick={() => move(i, 1)} disabled={i === sport.defs.length - 1}>↓</button>
                </td>
                <td><code>{d.key}</code></td>
                <td><input type="text" value={d.abbr} style={{ width: 80 }} onChange={(e) => editDef(d.key, (x) => { x.abbr = e.target.value; })} /></td>
                <td><input type="text" value={d.label} onChange={(e) => editDef(d.key, (x) => { x.label = e.target.value; })} /></td>
                <td>
                  <select value={d.type} onChange={(e) => editDef(d.key, (x) => { x.type = e.target.value; if (x.type === 'formula' && !x.formula) x.formula = '0'; })}>
                    <option value="input">Typed in</option>
                    <option value="formula">Calculated</option>
                  </select>
                </td>
                <td>
                  {d.type === 'formula' && <input type="text" value={d.formula || ''} style={{ minWidth: 170 }} onChange={(e) => editDef(d.key, (x) => { x.formula = e.target.value; })} />}
                  {errors[d.key] && <div className="err-text">{errors[d.key]}</div>}
                </td>
                <td>
                  <select value={d.format || 'int'} onChange={(e) => editDef(d.key, (x) => { x.format = e.target.value; })}>
                    {FORMATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </td>
                <td style={{ textAlign: 'center' }}><input type="checkbox" checked={d.visible !== false} onChange={(e) => editDef(d.key, (x) => { x.visible = e.target.checked; })} /></td>
                <td style={{ textAlign: 'center' }}><input type="checkbox" checked={!!d.leader} onChange={(e) => editDef(d.key, (x) => { x.leader = e.target.checked; })} /></td>
                <td><button className="btn small danger" onClick={() => remove(d)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="row" style={{ marginTop: 12 }} onSubmit={add}>
        <input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value.replace(/[^A-Za-z0-9_]/g, ''))} placeholder="new key, e.g. min" style={{ width: 170 }} />
        <button className="btn primary" type="submit" disabled={!newKey || sport.defs.some((d) => d.key === newKey)}>+ Add item</button>
        <span className="muted small">The key is what formulas use. It can't be changed later, so keep it short (letters, digits, _).</span>
      </form>
      <p className="muted small">"Leader" items appear as leader tiles on the team page.</p>
    </>
  );
}
