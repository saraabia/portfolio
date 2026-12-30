/* Keeps every case in this browser, so closing the tab does not lose a sleeping case.
   The platform and the checkpoints are saved together, in one write, so they cannot disagree. */
export function browserSaver(MemorySaver, changed) {
  return class extends MemorySaver {
    async put(...a) { const r = await super.put(...a); changed(); return r; }
    async putWrites(...a) { const r = await super.putWrites(...a); changed(); return r; }
  };
}
const open = () => new Promise((ok, no) => { const r = indexedDB.open('paid-when', 1); r.onupgradeneeded = () => r.result.createObjectStore('desk'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction('desk', mode), q = f(t.objectStore('desk')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
export const load = () => tx('readonly', s => s.get('v1')).catch(() => null);
export const save = v => tx('readwrite', s => s.put(v, 'v1')).catch(() => {});
export const bare = o => Object.assign(Object.create(null), o);
