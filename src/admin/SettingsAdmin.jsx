import { useState } from 'react';

export default function SettingsAdmin({ settings, onConnect, onPreview, busy }) {
  const [s, setS] = useState(settings);
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value.trim() });
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Connect to GitHub</h2>
      <p className="muted">Saving writes the data to the GitHub repository. Each admin uses their own access token, which is kept only in this browser.</p>
      <div className="form-grid">
        <label>Repository owner (GitHub user or organization)<input type="text" value={s.owner} onChange={set('owner')} /></label>
        <label>Repository<input type="text" value={s.repo} onChange={set('repo')} /></label>
        <label>Branch<input type="text" value={s.branch} onChange={set('branch')} /></label>
        <label>Access token<input type="password" value={s.token} onChange={set('token')} placeholder="github_pat_…" autoComplete="off" /></label>
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn primary" disabled={!s.owner || !s.repo || !s.token || !!busy} onClick={() => onConnect(s)}>{busy || 'Connect'}</button>
        <button className="btn" disabled={!!busy} onClick={onPreview}>Practice without saving</button>
      </div>
      <h3>How to make an access token</h3>
      <ol className="steps small">
        <li>Sign in to GitHub, then open <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens</b>.</li>
        <li>Choose <b>Generate new token</b>. Set <b>Repository access</b> to <i>Only select repositories</i> and pick <code>{s.repo || 'GSIS-GameStats'}</code>.</li>
        <li>Under <b>Repository permissions</b>, set <b>Contents</b> to <i>Read and write</i>.</li>
        <li>Generate the token, copy it, and paste it above. Don't share it; anyone with it can change the data.</li>
      </ol>
      <p className="muted small">On a shared computer, clear the token after use: browser settings → clear site data for this page.</p>
    </div>
  );
}
