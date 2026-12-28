// Sync for the web app: one JSON file in the learner's own private GitHub repository, the same approach as Osteon and OrthoLens.
const CLOUD_FILE = 'invictus-sync.json', BANK_FILE = 'invictus-bank.json';
// a, b: {s: {id: session}, g: {id: time deleted}}. The newest version of a session wins, a deleted one stays deleted.
function gabung(a, b) {
  const g = { ...a.g, ...b.g }, s = {};
  for (const x of [a.s, b.s]) for (const [id, v] of Object.entries(x || {})) if (!Object.hasOwn(g, id) && v && Array.isArray(v.ids) && Array.isArray(v.ans) && (!s[id] || v.u > s[id].u)) s[id] = v;
  return { s, g };
}
const b64 = s => { const u = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(r); };
function gh(cfg, path, o = {}) {
  return fetch(`https://api.github.com/repos/${cfg.repo}${path}`, { method: o.method || 'GET', cache: 'no-store', body: o.body, headers: { Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' } })
    .catch(() => { throw Error('Tidak ada koneksi. Jawaban tersimpan di perangkat ini'); })
    .then(r => { if (r.ok || o.pass?.includes(r.status)) return r; throw Error({ 401: 'Token salah atau sudah kedaluwarsa', 403: 'Token tidak bisa menulis di sini. Beri izin Contents: Read and write', 404: 'Repositori tidak ditemukan, atau token tidak bisa membukanya' }[r.status] || `GitHub menjawab dengan galat ${r.status}`); });
}
async function cekRepo(cfg) { const r = await (await gh(cfg, '')).json(); if (!r.private) throw Error('Repositori itu publik. Pakai yang privat'); }
// local: {s, g, sha, bank}; returns {s, g, sha, bank, soal?}
async function sinkron(cfg, local, pending) {
  for (let i = 0; ; i++) {
    const r = await gh(cfg, '/contents/', { pass: [404] }), list = r.ok ? await r.json() : (await gh(cfg, ''), []);
    const f = list.find(x => x.name === CLOUD_FILE), bk = list.find(x => x.name === BANK_FILE), out = { ...local };
    if (bk && bk.sha !== local.bank) { const a = await (await gh(cfg, '/contents/' + BANK_FILE, { raw: true })).json(); if (Array.isArray(a)) { out.soal = a; out.bank = bk.sha; } }
    let push = pending || !f;
    if (f && f.sha !== local.sha) { const far = await (await gh(cfg, '/contents/' + CLOUD_FILE, { raw: true })).json(); Object.assign(out, gabung(local, far)); out.sha = f.sha; push = JSON.stringify(gabung(far, { s: {}, g: {} })) !== JSON.stringify(gabung(far, local)); }
    if (!push) return out;
    // shortcut: the whole history is one file, split it by year once it passes about 5 MB
    const w = await gh(cfg, '/contents/' + CLOUD_FILE, { method: 'PUT', pass: [409, 422], body: JSON.stringify({ message: 'Invictus sync', content: b64(JSON.stringify({ s: out.s, g: out.g })), ...(f ? { sha: f.sha } : {}) }) });
    if (w.ok) { out.sha = (await w.json()).content.sha; return out; }
    if (i >= 3) throw Error('Perangkat lain sedang menyimpan. Coba lagi');
  }
}
