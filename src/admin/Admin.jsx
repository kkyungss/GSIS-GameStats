import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { loadSettings, saveSettings, fetchDb, saveDb, verifyAccess } from '../lib/github.js';
import { validateDefs } from '../lib/formula.js';
import SettingsAdmin from './SettingsAdmin.jsx';
import GamesAdmin from './GamesAdmin.jsx';
import PlayersAdmin from './PlayersAdmin.jsx';
import RostersAdmin from './RostersAdmin.jsx';
import StatItemsAdmin from './StatItemsAdmin.jsx';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

export default function Admin() {
  const [settings, setSettings] = useState(loadSettings);
  const [state, setState] = useState({ db: null, sha: null, dirty: false, mode: null });
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null); // { kind: 'error' | 'notice', text }
  const [photoPreviews, setPhotoPreviews] = useState({});
  const autoTried = useRef(false);

  // A token saved in this browser connects straight away, so admins only paste it once per device.
  useEffect(() => {
    if (autoTried.current) return;
    autoTried.current = true;
    if (settings.token && settings.owner && settings.repo) connect(settings, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const warn = (e) => { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.dirty]);

  async function connect(next = settings, auto = false) {
    setBusy('Connecting…'); setMsg(null);
    try {
      await verifyAccess(next);
      const { db, sha } = await fetchDb(next);
      saveSettings(next);
      setSettings(next);
      setState({ db, sha, dirty: false, mode: 'github' });
    } catch (e) {
      const text = auto && e.status === 401
        ? 'Your saved token no longer works (it may have expired). Paste a new token to continue.'
        : e.message;
      setMsg({ kind: 'error', text });
    } finally { setBusy(''); }
  }

  async function preview() {
    setBusy('Loading…'); setMsg(null);
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}data/db.json?t=${Date.now()}`, { cache: 'no-store' });
      const db = await r.json();
      setState({ db, sha: null, dirty: false, mode: 'preview' });
    } catch (e) { setMsg({ kind: 'error', text: e.message }); } finally { setBusy(''); }
  }

  async function reload() {
    if (state.dirty && !window.confirm('Discard your unsaved changes and load the latest saved data?')) return;
    if (state.mode === 'github') await connect(); else await preview();
  }

  async function save() {
    for (const s of state.db.sports) {
      const errs = validateDefs(s.defs);
      if (Object.keys(errs).length) { setMsg({ kind: 'error', text: `Fix the ${s.name} stat items before saving: ${Object.entries(errs).map(([k, v]) => `${k}: ${v}`).join('; ')}` }); return; }
    }
    setBusy('Saving…'); setMsg(null);
    try {
      const sha = await saveDb(settings, state.db, state.sha, 'Update stats from admin page');
      setState((s) => ({ ...s, sha, dirty: false }));
      setMsg({ kind: 'notice', text: 'Saved. The public pages update in about a minute.' });
    } catch (e) {
      setMsg({ kind: 'error', text: e.message });
    } finally { setBusy(''); }
  }

  function signOut() {
    if (state.dirty && !window.confirm('You have unsaved changes. Sign out anyway?')) return;
    const next = { ...settings, token: '' };
    saveSettings(next);
    setSettings(next);
    setState({ db: null, sha: null, dirty: false, mode: null });
    setMsg(null);
  }

  // update(db => { ...change db... }) applies a change to a copy and marks it unsaved.
  const update = (mutate) => setState((s) => {
    const db = structuredClone(s.db);
    mutate(db);
    return { ...s, db, dirty: true };
  });

  if (!state.db && busy && settings.token && !msg) {
    return (<><h1>Admin</h1><p className="muted">Connecting with the token saved in this browser…</p></>);
  }

  if (!state.db) {
    return (
      <>
        <h1>Admin</h1>
        {msg && <div className={msg.kind}>{msg.text}</div>}
        <SettingsAdmin settings={settings} onConnect={connect} onPreview={preview} busy={busy} />
      </>
    );
  }

  const ctx = { db: state.db, update, settings, mode: state.mode, photoPreviews, setPhotoPreviews, setMsg };
  return (
    <Ctx.Provider value={ctx}>
      <div className="admin-bar">
        <strong>Admin</strong>
        <span className="small">{state.mode === 'preview' ? 'Practice mode: changes are not saved' : `${settings.owner}/${settings.repo}`}</span>
        <span className="spacer" />
        {busy && <span className="small">{busy}</span>}
        {state.dirty && <span className="dirty small">Unsaved changes</span>}
        <button className="btn small" onClick={reload} disabled={!!busy}>Reload</button>
        {state.mode === 'github' && <button className="btn gold" onClick={save} disabled={!state.dirty || !!busy}>Save</button>}
        <button className="btn small" onClick={signOut} disabled={!!busy}>Sign out</button>
      </div>
      {msg && <div className={msg.kind}>{msg.text}</div>}
      <nav className="admin-tabs">
        <NavLink to="/admin/games">Games</NavLink>
        <NavLink to="/admin/players">Players</NavLink>
        <NavLink to="/admin/rosters">Seasons &amp; rosters</NavLink>
        <NavLink to="/admin/items">Stat items</NavLink>
      </nav>
      <Routes>
        <Route path="games/*" element={<GamesAdmin />} />
        <Route path="players" element={<PlayersAdmin />} />
        <Route path="rosters" element={<RostersAdmin />} />
        <Route path="items" element={<StatItemsAdmin />} />
        <Route path="*" element={<Navigate to="/admin/games" replace />} />
      </Routes>
    </Ctx.Provider>
  );
}
