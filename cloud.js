// Sync for the web app: one JSON file in the learner's own private GitHub repository, the same approach as Osteon and OrthoLens.
const CLOUD_FILE = 'invictus-sync.json', BANK_FILE = 'invictus-bank.json', MMPI_FILE = 'invictus-mmpi.json', MMPI2_FILE = 'invictus-mmpi2.json'; // the owner's own statements, see muatMmpi
// a, b: {s: {id: session}, g: {id: time deleted}}. A deleted session stays deleted. Of two copies the newest wins, but a mock test
// finished by hand (fin) beats an open copy, and answers given to a practice quiz on either device are kept.
function satukan(a, b) { // returns a itself when b adds nothing
  const [v, w] = (!!b.fin - !!a.fin || b.u - a.u) > 0 ? [b, a] : [a, b];
  if (v.mode !== 'latihan' || v.ans.length !== w.ans.length || !v.ans.some((x, i) => x < 0 && w.ans[i] >= 0)) return v;
  return { ...v, ans: v.ans.map((x, i) => x < 0 ? w.ans[i] : x), i: Math.max(v.i, w.i), done: v.done || w.done };
}
// A damaged session is left out: one bad record must not stop the app. The id ends up in links, so only plain characters are allowed.
const sahSesi = (v, id) => !!v && v.id === id && /^[\w-]+$/.test(id) && Array.isArray(v.ids) && Array.isArray(v.ans);
function gabung(a, b) {
  const g = { ...a.g, ...b.g }, s = {};
  for (const x of [a.s, b.s]) for (const [id, v] of Object.entries(x || {})) if (!Object.hasOwn(g, id) && sahSesi(v, id)) s[id] = s[id] ? satukan(s[id], v) : v;
  return { s, g };
}
const b64 = s => { const u = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(r); };
const ulangi = m => Object.assign(Error(m), { ulangi: true }); // a passing problem: worth trying again by itself
function gh(cfg, path, o = {}) {
  return fetch(`https://api.github.com/repos/${cfg.repo}${path}`, { method: o.method || 'GET', cache: 'no-store', body: o.body, headers: { Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' } })
    .catch(() => { throw ulangi('No connection. Your answers are saved on this device'); })
    .then(r => { if (r.ok || o.pass?.includes(r.status)) return r; throw (r.status >= 500 || r.status === 429 ? ulangi : Error)({ 401: 'The token is wrong or has expired', 403: 'The token cannot write here. Give it Contents: Read and write', 404: 'Repository not found, or the token cannot see it' }[r.status] || `GitHub answered with error ${r.status}`); });
}
async function cekRepo(cfg) { const r = await (await gh(cfg, '')).json(); if (!r.private) throw Error('That repository is public. Use a private one'); }
const RUSAK = f => `${f} is damaged. On GitHub, open its History and restore an older version`;
async function isi(cfg, file) { // {} for an empty file, null for a damaged one
  const t = (await (await gh(cfg, '/contents/' + file, { raw: true })).text()).trim();
  try { const j = JSON.parse(t || '{}'); return j && typeof j === 'object' ? j : null; } catch { return null; }
}
// One file per month, so an upload stays small. The month comes from the start time inside the session id: a session, its copies and its
// deletion always meet in the same file, on every device.
const berkas = id => { const t = parseInt(id.slice(1, -4), 36); return `invictus-sync-${t > 1.6e12 && t < 4e12 ? new Date(t).toISOString().slice(0, 7) : 'other'}.json`; };
function perBulan({ s, g }) { const m = {}, di = id => m[berkas(id)] ||= { s: {}, g: {} }; for (const id in s) di(id).s[id] = s[id]; for (const id in g) di(id).g[id] = g[id]; return m; }
// local: {s, g, sha: {file: version last read or written}, bank}; ubah: ids changed here since the last sync. Returns {s, g, sha, bank, soal?, pesan?}.
// pesan: the bank could not be read, the answers were still saved. CLOUD_FILE, the single file used before 2.3, is still read (a device
// may run an old version) but never written or deleted.
async function sinkron(cfg, local, ubah) {
  const kirim = new Set([...ubah].map(berkas)); if (typeof local.sha !== 'object') local = { ...local, sha: {} };
  for (let i = 0; ; i++) {
    const r = await gh(cfg, '/contents/', { pass: [404] }), list = r.ok ? await r.json() : (await gh(cfg, ''), []);
    const ada = Object.fromEntries(list.filter(x => /^invictus-sync(-[\w-]+)?\.json$/.test(x.name)).map(x => [x.name, x.sha])), bk = list.find(x => x.name === BANK_FILE), out = { ...local, sha: { ...local.sha }, mmpi: list.find(x => x.name === MMPI_FILE)?.sha, mmpi2: list.find(x => x.name === MMPI2_FILE)?.sha }, far = {};
    if (bk && bk.sha !== local.bank) { const a = await isi(cfg, BANK_FILE); if (Array.isArray(a)) { out.soal = a; out.bank = bk.sha; } else out.pesan = RUSAK(BANK_FILE); }
    const tarik = l => Promise.all(l.filter(n => ada[n] && !far[n]).map(async n => { const x = await isi(cfg, n); if (!x) throw Error(RUSAK(n)); far[n] = x; Object.assign(out, gabung(out, x)); out.sha[n] = ada[n]; }));
    await tarik(Object.keys(ada).filter(n => ada[n] !== local.sha[n]));
    for (const id in out.s) if (out.s[id] !== local.s[id]) kirim.add(berkas(id)); for (const id in out.g) if (!Object.hasOwn(local.g, id)) kirim.add(berkas(id)); // came from another file
    for (const n in perBulan(out)) if (!ada[n]) kirim.add(n);
    await tarik([...kirim]); // never write a file without knowing what is in it: this device may have lost its history
    let tabrak = false; const bulan = perBulan(out), kosong = { s: {}, g: {} };
    for (const n of new Set([...kirim, ...Object.keys(far)])) {
      if (!bulan[n] || (far[n] && JSON.stringify(gabung(far[n], kosong)) === JSON.stringify(gabung(far[n], bulan[n])))) continue;
      const w = await gh(cfg, '/contents/' + n, { method: 'PUT', pass: [409, 422], body: JSON.stringify({ message: 'Invictus sync', content: b64(JSON.stringify(bulan[n])), ...(ada[n] ? { sha: ada[n] } : {}) }) });
      if (!w.ok) { tabrak = true; break; } out.sha[n] = (await w.json()).content.sha;
    }
    if (!tabrak) return out;
    if (i >= 3) throw ulangi('Another device is saving at the same time. Try again');
    local = out;
  }
}
