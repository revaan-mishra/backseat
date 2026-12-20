// Personal outfit screenshots. Stored in IndexedDB so they can never exhaust the small
// localStorage quota that progress saving depends on. Values are JPEG data URLs.
const DB = 'backseat-photos', STORE = 'photos', LEGACY_KEY = 'backseat3-personal-photos';

const wrap = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
  });
}
const tx = async (mode, fn) => {
  const db = await openDB();
  try {
    const t = db.transaction(STORE, mode), result = await fn(t.objectStore(STORE));
    await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
    return result;
  } finally { db.close(); }
};

export const putPhoto = (id, url) => tx('readwrite', s => { s.put(url, id); });
export const deletePhoto = id => tx('readwrite', s => { s.delete(id); });

// Load every photo. Photos left in localStorage by earlier versions are copied across first and
// the old key is removed only after IndexedDB has confirmed the write.
export async function loadPhotos(storage = globalThis.localStorage) {
  let legacy = {};
  try { legacy = JSON.parse(storage?.getItem(LEGACY_KEY) || '{}') || {}; } catch { legacy = {}; }
  const legacyIds = Object.keys(legacy).filter(id => typeof legacy[id] === 'string');
  if (legacyIds.length) {
    await tx('readwrite', s => { for (const id of legacyIds) s.put(legacy[id], id); });
    try { storage.removeItem(LEGACY_KEY); } catch { /* quota irrelevant for removal; ignore */ }
  } else if (storage?.getItem?.(LEGACY_KEY) !== null) {
    try { storage.removeItem(LEGACY_KEY); } catch { /* ignore */ }
  }
  return tx('readonly', async s => {
    const keys = await wrap(s.getAllKeys()), values = await wrap(s.getAll());
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
  });
}
