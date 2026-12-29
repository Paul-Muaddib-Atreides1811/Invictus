// The full history on this device: IndexedDB, one record per session, so saving one answer does not rewrite the others.
// 'sync' (what the online copy looked like, deletions, what still has to be sent) is always written together with the sessions:
// a device that believes it is in sync while sessions are missing would overwrite the online copy with less.
const Gudang = (() => {
  let db = null;
  const buka = () => new Promise((ok, no) => {
    const r = indexedDB.open('invictus', 1); r.onerror = () => no(r.error);
    r.onupgradeneeded = () => { r.result.createObjectStore('sesi', { keyPath: 'id' }); r.result.createObjectStore('info'); };
    r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; ok(); };
  });
  const sekali = async (mode, f) => { if (!db) await buka(); return new Promise((ok, no) => { const t = db.transaction(['sesi', 'info'], mode), out = {}; t.oncomplete = () => ok(out); t.onabort = () => no(t.error || Error('IndexedDB stopped')); f(t.objectStore('sesi'), t.objectStore('info'), out); }); };
  // iOS can cut the connection while the app is in the background: open it again and try once more
  const kerja = (mode, f) => sekali(mode, f).catch(() => { db?.close(); db = null; return sekali(mode, f); });
  return {
    baca: () => kerja('readonly', (s, i, out) => { s.getAll().onsuccess = e => { out.sesi = e.target.result; }; i.get('sync').onsuccess = e => { out.sync = e.target.result || {}; }; i.get('lama').onsuccess = e => { out.lama = e.target.result; }; }),
    // another tab may have stored a newer copy: merge with what is there, inside the same transaction
    tulis: (sesi, hapus, sync) => kerja('readwrite', (s, i) => { for (const x of sesi) s.get(x.id).onsuccess = e => { const o = e.target.result; s.put(o && sahSesi(o, x.id) ? satukan(x, o) : x); }; for (const id of hapus) s.delete(id); i.put(sync, 'sync'); }),
    tandai: lama => kerja('readwrite', (s, i) => { i.put(lama, 'lama'); }), // the old storage, exactly as it was when it was taken over
  };
})();
