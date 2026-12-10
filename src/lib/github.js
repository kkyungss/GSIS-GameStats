// Reading and writing the data files in the GitHub repository from the admin page.
// Each admin uses their own fine-grained personal access token, kept only in their browser.

export const DATA_PATH = 'public/data/db.json';
export const PHOTO_DIR = 'public/data/photos';

const SETTINGS_KEY = 'gsis-admin-settings';

function guessOwner() {
  const host = window.location.hostname;
  return host.endsWith('.github.io') ? host.split('.')[0] : '';
}

export function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { /* ignore */ }
  return { owner: guessOwner(), repo: 'GSIS-GameStats', branch: 'main', token: '', ...saved };
}

export function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

function headers(s) {
  return {
    Authorization: `Bearer ${s.token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

const api = (s, path) => `https://api.github.com/repos/${s.owner}/${s.repo}/contents/${path}`;

async function check(res) {
  if (res.ok) return res;
  let msg = `${res.status} ${res.statusText}`;
  try { const j = await res.json(); if (j.message) msg = `${res.status}: ${j.message}`; } catch { /* ignore */ }
  if (res.status === 401) msg = 'The token was rejected. Check that it is correct and has not expired.';
  if (res.status === 404) msg = 'Repository or file not found. Check the owner, repository name and token access.';
  if (res.status === 409 || res.status === 422) msg = 'Someone else saved changes first. Reload the data, then make your change again.';
  const err = new Error(msg);
  err.status = res.status;
  throw err;
}

function toBase64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64Utf8(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function verifyAccess(s) {
  const res = await fetch(`https://api.github.com/repos/${s.owner}/${s.repo}`, { headers: headers(s) });
  await check(res);
  const repo = await res.json();
  if (!repo.permissions?.push) throw new Error('This token can read the repository but cannot save to it. Give it "Contents: Read and write" access.');
  return repo;
}

// Returns { db, sha } for the current data file on the branch.
export async function fetchDb(s) {
  const res = await check(await fetch(`${api(s, DATA_PATH)}?ref=${encodeURIComponent(s.branch)}&t=${Date.now()}`, { headers: headers(s), cache: 'no-store' }));
  const meta = await res.json();
  let text;
  if (meta.content) {
    text = fromBase64Utf8(meta.content);
  } else {
    // Files over 1 MB come without inline content: fetch the raw file instead.
    const raw = await check(await fetch(`${api(s, DATA_PATH)}?ref=${encodeURIComponent(s.branch)}`, {
      headers: { ...headers(s), Accept: 'application/vnd.github.raw+json' }, cache: 'no-store',
    }));
    text = await raw.text();
  }
  return { db: JSON.parse(text), sha: meta.sha };
}

async function putFile(s, path, base64, message, sha) {
  const body = { message, content: base64, branch: s.branch };
  if (sha) body.sha = sha;
  const res = await check(await fetch(api(s, path), { method: 'PUT', headers: headers(s), body: JSON.stringify(body) }));
  return res.json();
}

// Saves the data file. sha must be the version that was loaded, so two admins cannot overwrite each other.
export async function saveDb(s, db, sha, message) {
  const text = `${JSON.stringify(db, null, 1)}\n`;
  const out = await putFile(s, DATA_PATH, toBase64Utf8(text), message, sha);
  return out.content.sha;
}

// Uploads a photo (a JPEG data URL) and returns the path to store on the player.
export async function uploadPhoto(s, playerId, dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const name = `${playerId}-${Date.now().toString(36)}.jpg`;
  await putFile(s, `${PHOTO_DIR}/${name}`, base64, `Add photo for ${playerId}`);
  return `data/photos/${name}`;
}

// Shrinks an image file to a square-ish JPEG of at most `size` px, so photos stay small.
export function resizeImage(file, size = 480) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('That file could not be read as an image.'));
    img.src = URL.createObjectURL(file);
  });
}
