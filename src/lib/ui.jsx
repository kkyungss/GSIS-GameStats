import { Link, useSearchParams } from 'react-router-dom';
import { photoUrl } from './useDb.js';
import { formatValue, formatPerGame, visibleDefs, TYPE_LABEL } from './stats.js';

export function Avatar({ player, size = 36 }) {
  const url = photoUrl(player);
  const initials = (player?.name || '?').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {url ? <img src={url} alt="" /> : initials}
    </span>
  );
}

export function Seg({ value, options, onChange }) {
  return (
    <div className="seg">
      {options.map(([v, label]) => (
        <button key={v} type="button" className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

export const TYPE_OPTIONS = [['all', 'All'], ['conference', 'Conference'], ['tournament', 'Tournament']];

// Season / sport / game-type selection, kept in the URL so links can be shared.
export function useFilters(db) {
  const [params, setParams] = useSearchParams();
  const sports = (db?.sports || []).filter((s) => s.active);
  const seasons = [...(db?.seasons || [])].sort((a, b) => b.name.localeCompare(a.name));
  const sportId = params.get('sport') || sports[0]?.id || '';
  const seasonId = params.get('season') || seasons[0]?.id || '';
  const type = params.get('type') || 'all';
  const set = (k, v) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }); };
  return { sports, seasons, sportId, seasonId, type, set, query: `?season=${seasonId}&sport=${sportId}&type=${type}` };
}

export function FilterBar({ f, showSeason = true }) {
  return (
    <div className="controls">
      {showSeason && (
        <label>Season
          <select value={f.seasonId} onChange={(e) => f.set('season', e.target.value)}>
            {f.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      )}
      {f.sports.length > 1 && (
        <label>Sport<Seg value={f.sportId} options={f.sports.map((s) => [s.id, s.name])} onChange={(v) => f.set('sport', v)} /></label>
      )}
      <label>Games<Seg value={f.type} options={TYPE_OPTIONS} onChange={(v) => f.set('type', v)} /></label>
    </div>
  );
}

// rows: [{ key, label (node), number, gp, values }]; total: { gp, values } or null
export function StatTable({ defs, rows, total, perGame = false, showGp = true, firstHeader = 'Player', showNumber = true, extraCols = [] }) {
  const cols = visibleDefs(defs);
  const cell = (d, r) => (perGame ? formatPerGame(d, r.values[d.key], r.gp) : formatValue(d, r.values[d.key]));
  return (
    <div className="table-wrap">
      <table className="stats">
        <thead>
          <tr>
            {showNumber && <th className="l">#</th>}
            <th className="name">{firstHeader}</th>
            {extraCols.map((c) => <th key={c.key} className="l">{c.label}</th>)}
            {showGp && <th>GP</th>}
            {cols.map((d) => <th key={d.key} title={d.label} className={d.type === 'formula' ? 'calc' : ''}>{d.abbr}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {showNumber && <td className="l num">{r.number ?? ''}</td>}
              <td className="name">{r.label}</td>
              {extraCols.map((c) => <td key={c.key} className="l">{r.extra?.[c.key]}</td>)}
              {showGp && <td>{r.gp}</td>}
              {cols.map((d) => <td key={d.key} className={d.type === 'formula' ? 'calc' : ''}>{cell(d, r)}</td>)}
            </tr>
          ))}
          {total && (
            <tr className="total">
              {showNumber && <td />}
              <td className="name">{total.label || 'Team Total'}</td>
              {extraCols.map((c) => <td key={c.key} />)}
              {showGp && <td>{total.gp}</td>}
              {cols.map((d) => <td key={d.key}>{cell(d, total)}</td>)}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function TypeBadge({ type }) {
  return <span className={`badge ${type}`}>{TYPE_LABEL[type] || type}</span>;
}

export function Loading({ error }) {
  if (error) return <div className="error">{error}</div>;
  return <p className="muted">Loading…</p>;
}

export function PlayerLink({ player, query = '' }) {
  return <Link to={`/player/${player.id}${query}`}>{player.name}</Link>;
}

export function VenueBadge({ homeAway }) {
  const v = homeAway || 'home';
  return <span className={`badge venue-${v}`}>{{ home: 'Home', away: 'Away', neutral: 'Neutral' }[v]}</span>;
}
