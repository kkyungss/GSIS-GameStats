import { useState } from 'react';
import { useAdmin } from './Admin.jsx';
import { Avatar } from '../lib/ui.jsx';
import { newId } from '../lib/defaults.js';
import { resizeImage, uploadPhoto } from '../lib/github.js';

export default function PlayersAdmin() {
  const { db, update, settings, mode, photoPreviews, setPhotoPreviews, setMsg } = useAdmin();
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [q, setQ] = useState('');
  const [uploading, setUploading] = useState(null);

  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = newId('p');
    update((d) => d.players.push({ id, name: name.trim(), birthYear: birthYear ? Number(birthYear) : null, photo: null }));
    setName(''); setBirthYear('');
  };
  const edit = (id, mut) => update((d) => mut(d.players.find((p) => p.id === id)));

  const regsOf = (pid) => db.rosters.filter((r) => r.playerId === pid).map((r) => {
    const s = db.seasons.find((x) => x.id === r.seasonId);
    const sp = db.sports.find((x) => x.id === r.sportId);
    return `${s?.name || '?'} ${sp?.name || '?'}`;
  });
  const hasStats = (pid) => db.games.some((g) => g.lines?.[pid]);

  const remove = (p) => {
    if (hasStats(p.id)) { window.alert(`${p.name} has game stats, so they can't be deleted. Remove them from rosters instead.`); return; }
    if (!window.confirm(`Delete ${p.name}?`)) return;
    update((d) => { d.players = d.players.filter((x) => x.id !== p.id); d.rosters = d.rosters.filter((r) => r.playerId !== p.id); });
  };

  const onPhoto = async (p, file) => {
    if (!file) return;
    setUploading(p.id);
    try {
      const dataUrl = await resizeImage(file);
      if (mode === 'github') {
        const path = await uploadPhoto(settings, p.id, dataUrl);
        setPhotoPreviews((m) => ({ ...m, [p.id]: dataUrl }));
        edit(p.id, (pp) => { pp.photo = path; });
        setMsg({ kind: 'notice', text: `Photo uploaded for ${p.name}. Press Save to keep it on their profile.` });
      } else {
        edit(p.id, (pp) => { pp.photo = dataUrl; });
      }
    } catch (e) {
      setMsg({ kind: 'error', text: e.message });
    } finally { setUploading(null); }
  };

  const list = db.players.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <form className="card row" onSubmit={add} style={{ alignItems: 'flex-end' }}>
        <label className="small muted" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>Name
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="First Last" />
        </label>
        <label className="small muted" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>Birth year
          <input type="number" min="1990" max="2030" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} style={{ width: 110 }} />
        </label>
        <button className="btn primary" type="submit" disabled={!name.trim()}>+ Add player</button>
        <span className="spacer" />
        <input type="text" placeholder="Search players" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <p className="muted small">Jersey numbers are set per season and sport on the Seasons &amp; rosters tab, because a player can wear different numbers in different sports.</p>
      <div className="table-wrap">
        <table className="edit">
          <thead><tr><th>Photo</th><th>Name</th><th>Birth year</th><th>Registered</th><th /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                    <Avatar player={photoPreviews[p.id] ? { ...p, photo: photoPreviews[p.id] } : p} size={40} />
                    <label className="btn small">
                      {uploading === p.id ? 'Uploading…' : p.photo ? 'Change' : 'Upload'}
                      <input type="file" accept="image/*" hidden onChange={(e) => onPhoto(p, e.target.files[0])} />
                    </label>
                    {p.photo && <button className="btn small" onClick={() => edit(p.id, (pp) => { pp.photo = null; })}>Remove</button>}
                  </div>
                </td>
                <td><input type="text" value={p.name} onChange={(e) => edit(p.id, (pp) => { pp.name = e.target.value; })} /></td>
                <td><input type="number" value={p.birthYear ?? ''} style={{ width: 90 }} onChange={(e) => edit(p.id, (pp) => { pp.birthYear = e.target.value ? Number(e.target.value) : null; })} /></td>
                <td className="small muted">{regsOf(p.id).join(', ') || '—'}</td>
                <td><button className="btn small danger" onClick={() => remove(p)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length && <div className="empty">No players yet.</div>}
    </>
  );
}
