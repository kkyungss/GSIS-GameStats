import { useEffect, useState } from 'react';

// Loads the published data file that ships with the site.
export function useDb() {
  const [state, setState] = useState({ db: null, error: null });
  useEffect(() => {
    let alive = true;
    fetch(`${import.meta.env.BASE_URL}data/db.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(`Could not load data (${r.status})`); return r.json(); })
      .then((db) => alive && setState({ db, error: null }))
      .catch((e) => alive && setState({ db: null, error: e.message }));
    return () => { alive = false; };
  }, []);
  return state;
}

export const photoUrl = (p) => (p?.photo ? (p.photo.startsWith('data:') ? p.photo : `${import.meta.env.BASE_URL}${p.photo}`) : null);
