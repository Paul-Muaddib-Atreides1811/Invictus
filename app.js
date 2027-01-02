{
const $ = s => document.querySelector(s), main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
// ^{..} pangkat, _{..} indeks, [[a|b]] pecahan. Teks di-escape lebih dulu.
const rich = s => esc(s)
  .replace(/\[\[(.+?)\|(.+?)\]\]/g, '<span class="fr"><span>$1</span><span class="vh"> per </span><span>$2</span></span>')
  .replace(/\^\{(.+?)\}/g, '<sup><span class="vh"> pangkat </span>$1</sup>').replace(/_\{(.+?)\}/g, '<sub><span class="vh"> indeks </span>$1</sub>');
const clone = x => JSON.parse(JSON.stringify(x));
const HURUF = 'ABCDE', TOPS = Object.keys(TOPIK), NAMA = { ...TOPIK, ...PSIKOTES }; // the psychological tests are not TPA topics: no pillar, no weakest topic, no prompt
const persen = (a, b) => Math.round(a / b * 100) + '%';
const umumkan = t => { $('#live').textContent = ''; setTimeout(() => $('#live').textContent = t, 60); }; // for screen readers: lives outside the page, or a redraw would swallow it
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const fmt = {}, tgl = (t, l = 'id-ID') => (fmt[l] ||= new Intl.DateTimeFormat(l, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })).format(t); // making a formatter is slow, so keep it

/* ---------- Data. Satu dokumen per sesi latihan; semua statistik dihitung dari situ. ---------- */
let BANK = [], byId = {}, sess = new Map(), dirty = new Set(), gone = new Set(), tomb = {}, sha = '', bankSha = '';
let col = null, syncState = 'wait', syncErr = '', busy = false, full = false;
let KEY = 'invictus1'; const web = /(^|\.)github\.io$|^localhost$/.test(location.hostname); // no Claude platform there: sync goes through cloud.js
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// A backup is a file from outside: every field that reaches the page or the arithmetic is checked, and a date in the future would win every later merge
const sahCadangan = s => { const bulat = Number.isInteger, akhir = Date.now() + 864e5; return sahSesi(s, s?.id) && ['latihan', 'simulasi'].includes(s.mode) && typeof s.title === 'string' && [s.t, s.u].every(x => bulat(x) && x > 0 && x < akhir) && s.ids.length > 0 && s.ids.every(x => typeof x === 'string') && s.ans.length === s.ids.length && s.ans.every(a => bulat(a) && a >= -1 && a < HURUF.length) && bulat(s.i) && s.i >= 0 && s.i < s.ids.length && (s.sec === undefined || s.sec > 0) && (!s.rule || [s.rule.b, s.rule.s].every(Number.isFinite)); };
function pulihkan(teks) { // adds what is missing, never removes. Returns [new or completed sessions, sessions left out]
  let j; try { j = JSON.parse(teks); } catch { /* reported below */ } if (!Array.isArray(j?.invictus)) throw Error('This is not an Invictus backup');
  const baik = j.invictus.filter(sahCadangan), now = gabung({ s: Object.fromEntries(sess), g: tomb }, { s: peta(baik) }).s; let n = 0;
  for (const id in now) if (now[id] !== sess.get(id)) { sess.set(id, now[id]); dirty.add(id); n++; }
  if (n) { keep(); nanti(1500); } return [n, j.invictus.length - baik.length];
}
const peta = l => Object.fromEntries((l || []).filter(Boolean).map(s => [s.id, s]));
function terima(j) { // take in stored sessions, deletions and what still has to be sent
  const now = gabung({ s: Object.fromEntries(sess), g: tomb }, { s: peta(j.s), g: j.t }); sess = new Map(Object.entries(now.s)); tomb = now.g;
  for (const id of j.d || []) dirty.add(id); for (const id of j.g || []) gone.add(id);
}
if (!web) terima(read(KEY, {})); // the web app loads in bukaGudang
let cfg = read('invictus-cloud', { repo: '', token: '', last: 0 });
// Another tab may have saved since: take its sessions in before writing, or they would be lost. The Claude version syncs tabs itself.
function serap() {
  if (!web) return false; const j = read(KEY, {}); let ch = false;
  for (const id of j.g || []) if (!Object.hasOwn(tomb, id)) gone.add(id);
  for (const id in j.t) if (!Object.hasOwn(tomb, id)) { tomb[id] = j.t[id]; ch = sess.delete(id) || ch; }
  for (const v of j.s || []) { if (!sahSesi(v, v?.id) || Object.hasOwn(tomb, v.id)) continue;
    const o = sess.get(v.id), s = o ? satukan(o, v) : v; if (s !== o) { sess.set(v.id, s); ch = true; if (j.d?.includes(v.id)) dirty.add(v.id); } }
  return ch;
}
/* The web app keeps the full history in IndexedDB (simpan.js). localStorage gets the sessions of the last 24 hours and any that IndexedDB
   does not have yet: it saves at once, also when the app is closed right after a tap, and it tells other tabs. Without IndexedDB it keeps all, as before 2.2. */
let gudang = false, macet = false; const aman = new WeakMap(), bersih = new Set(); // aman: session -> the version stored in IndexedDB; bersih: deletions done there
const panas = s => !gudang || Date.now() - s.u < 864e5 || (dirty.has(s.id) && aman.get(s) !== s.u);
const keep = () => { serap(); full = !write(KEY, { s: [...sess.values()].filter(panas), d: [...dirty], g: [...gone], t: tomb, h: sha }) && (!gudang || macet); simpan(); };
async function tulis() {
  const l = [...sess.values()].filter(s => aman.get(s) !== s.u), u = l.map(s => s.u), h = Object.keys(tomb).filter(id => !bersih.has(id));
  await Gudang.tulis(l, h, { sha, g: tomb, d: [...dirty], h: [...gone] }); l.forEach((s, i) => aman.set(s, u[i])); for (const id of h) bersih.add(id);
}
let antre = Promise.resolve(), tunggu = false; // one write at a time; changes made meanwhile go together in the next one
function simpan() {
  if (!gudang || tunggu) return; tunggu = true;
  antre = antre.then(() => { tunggu = false; return tulis(); }).then(() => { macet = false; }, e => { macet = true; console.error(e); });
}
const batas = p => Promise.race([p, new Promise((_, no) => setTimeout(no, 5000, Error('IndexedDB does not answer')))]);
async function bukaGudang() {
  let lama = null; try { lama = localStorage.getItem('invictus1'); } catch { /* no storage at all */ }
  const isi = read('invictus1', {}), baru = read('invictus2', {});
  try {
    const d = await batas(Gudang.baca()), ada = new Set(d.sesi.map(s => s.id)), dari = new Set(d.sesi);
    const ambilAlih = lama && lama !== d.lama; if (ambilAlih) terima(isi); // first start of 2.2, or an older version ran here since
    terima(baru); // these two first: of equal copies the first one stays, and an earlier move may have failed its check
    terima({ s: d.sesi, t: d.sync.g, d: d.sync.d, g: d.sync.h }); sha = d.sync.sha || '';
    for (const s of sess.values()) if (dari.has(s)) aman.set(s, s.u); for (const id in tomb) if (!ada.has(id)) bersih.add(id);
    await batas(tulis());
    if (ambilAlih) { // compare every session with what was really stored before relying on it. invictus1 itself is never changed
      const cek = new Map((await batas(Gudang.baca())).sesi.map(s => [s.id, JSON.stringify(s)])); for (const s of sess.values()) if (cek.get(s.id) !== JSON.stringify(s)) throw Error('IndexedDB did not store ' + s.id);
      await batas(Gudang.tandai(lama));
    }
    gudang = true; KEY = 'invictus2';
  } catch (e) { console.error(e); terima(baru); terima(isi); sha = isi.h || ''; }
}
// u: when it was last changed. It always grows, or an answer would lose against a copy saved by a device whose clock runs ahead.
function save(s, u = Date.now()) { s.u = Math.max(u, (s.u || 0) + 1); sess.set(s.id, s); dirty.add(s.id); keep(); flush(); }
function drop(id) { sess.delete(id); dirty.delete(id); gone.add(id); tomb[id] = Date.now(); keep(); flush(); }
let retry = 0;
async function flush() { // satu penulisan pada satu waktu
  if (web) return nanti(6e5); // each upload is a new version in the repository: wait for the end of the quiz or for leaving the app
  if (!col || busy) return showSync();
  busy = true; showSync();
  try {
    while (dirty.size || gone.size) {
      if (gone.size) { const [id] = gone; await col.doc(id).delete(); gone.delete(id); }
      else { const [id] = dirty, s = sess.get(id), u = s?.u; if (s) await col.doc(id).set(clone(s)); if (sess.get(id) === s && s?.u === u) dirty.delete(id); }
      keep(); retry = 0;
    }
    syncState = 'ok';
  } catch (e) {
    syncState = 'err';
    if (!/revoked|not_granted|quota|invalid|disabled/.test(e?.code) && retry < 6) setTimeout(flush, 3000 * 2 ** retry++);
  }
  busy = false; showSync();
}
const lalu = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : tgl(t, 'en-GB'); };
function syncText() {
  if (full) return 'Storage on this device is full. Delete old sessions in History';
  if (web && !cfg.token) return 'Saved on this device only. Set up sync';
  if (syncErr) return syncErr;
  if (web && syncState === 'ok' && !busy && (dirty.size || gone.size)) return 'Saved on this device. Uploads when you finish or leave';
  return syncState === 'ok' ? (busy ? 'Saving…' : web ? `Synced ${lalu(cfg.last)}` : 'Synced on all your devices') : syncState === 'wait' ? 'Connecting…' : 'Saved on this device, not synced yet';
}
let siap = false, sw = null; // siap: a newer version is downloaded and waits for a reload
function showSync() {
  for (const e of document.querySelectorAll('.sync')) e.textContent = syncText();
  for (const e of document.querySelectorAll('.ver')) e.textContent = siap ? 'New version ready' : `Version ${RILIS[0][0]}`;
  for (const e of document.querySelectorAll('.baru')) e.hidden = !siap;
  document.body.classList.toggle('busy', busy);
}
let timer = 0, kapan = 0, gagal = 0; // kapan: when the timer ends; gagal: failed syncs in a row
function nanti(ms) { // the earliest planned upload wins: starting a new quiz must not postpone the one just finished
  const t = Date.now() + ms; if (cfg.token && (!timer || t < kapan)) { clearTimeout(timer); kapan = t; timer = setTimeout(() => { timer = 0; cloud(); }, ms); } showSync();
}
let layar = Promise.resolve(); // done when the opening is over: syncing and redrawing during it made it stutter
async function cloud() {
  await layar; if (busy || !cfg.token) return; clearTimeout(timer); timer = 0; busy = true; showSync();
  const u = new Map([...dirty].map(id => [id, sess.get(id)?.u])), hapus = [...gone], c = cfg;
  try {
    const out = await sinkron(cfg, { s: Object.fromEntries(sess), g: tomb, sha, bank: bankSha }, [...dirty, ...gone]);
    if (c !== cfg) return; // disconnected or changed meanwhile
    // answers given while the request was running are kept: merge once more with what is here now
    const now = gabung({ s: Object.fromEntries(sess), g: tomb }, out), ch = Object.keys(now.s).length !== sess.size || Object.values(now.s).some(x => x !== sess.get(x.id));
    sess = new Map(Object.entries(now.s)); tomb = now.g; sha = out.sha;
    for (const [id, t] of u) if (!sess.has(id) || (sess.get(id).u === t && JSON.stringify(sess.get(id)) === JSON.stringify(out.s[id]))) dirty.delete(id); for (const id of hapus) gone.delete(id);
    keep(); cfg.last = Date.now(); write('invictus-cloud', cfg); syncState = 'ok'; syncErr = out.pesan || ''; gagal = 0;
    if (out.soal) { bankSha = out.bank; write('invictus-bank', { sha: bankSha, q: out.soal }); pakaiBank(out.soal); }
    if (ch || out.soal) segar();
    if (out.mmpi) muatMmpi(out.mmpi).catch(() => {}); if (out.mmpi2) muatMmpi(out.mmpi2, 2).catch(() => {}); // tried again at the next sync
  } catch (e) { syncState = 'err'; syncErr = e.message || 'Sync did not work'; if (c === cfg && e.ulangi) nanti(Math.min(6e5, 15000 * 2 ** gagal++)); }
  finally { busy = false; showSync(); if (c !== cfg) nanti(0); } // connected again meanwhile: start over with the new settings
  if (syncState === 'ok' && (dirty.size || gone.size)) nanti(20000);
}
const segar = async () => { await layar; if (page() === 'session' && !cur()) $('#dlg').close(); if (!['practice', 'prompt', 'settings'].includes(page()) && !$('#dlg').open) render(true); };
// a question from the bank file or an AI reply that cannot be shown counts as missing
const sahSoal = q => !!q && typeof q.id === 'string' && Object.hasOwn(NAMA, q.topic) && (q.topic !== 'sjt' || (Array.isArray(q.w) && q.w.length === q.o?.length && q.w.every(Number.isInteger))) && typeof q.q === 'string' && Array.isArray(q.o) && q.o.length <= HURUF.length && q.o[q.k] !== undefined && (!q.t || (Array.isArray(q.t) && q.t.every(Array.isArray)));
let cacat = 0; // questions left out of the bank
// a question with a fault is not asked any more, but saved sessions that used it still open
// statements from the user's own file: pasted, or read from the private repository. Sessions hold only numbers and answers, and the app never uploads the text
// Two lists side by side: e '' is the first one (pasted, or MMPI), e 2 is MMPI-2, only from the repository
let SENDIRI = [], DUA = [];
const bacaSendiri = (e = '') => { try { const a = JSON.parse(localStorage['invictus-sendiri' + e] || '[]'); return Array.isArray(a) ? { l: a } : a; } catch { return { l: [] }; } };
const sidik = l => { let h = 0; for (const c of JSON.stringify(l)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
const muatSendiri = () => { [SENDIRI, DUA] = ['', 2].map(e => { const a = bacaSendiri(e), h = a.h || sidik(a.l); return a.l.map(([n, t]) => ({ id: `sendiri-${h}-${n}`, topic: 'sendiri', q: t, o: ['+ (sesuai)', '− (tidak sesuai)'], k: 0, n })); }); for (const q of [...SENDIRI, ...DUA]) byId[q.id] = q; };
// The file holds [[number, text], …], or {h, l} after a correction: h is the fingerprint of the first version, so the ids and the answers stay.
// It fills an empty device and corrects its own earlier version, or a pasted list that is mostly the same. Another list, or one deleted here ('[]'), is never replaced
const sahDaftar = l => Array.isArray(l) && l.length > 1 && l.every(x => Array.isArray(x) && Number.isInteger(x[0]) && typeof x[1] === 'string');
// A file somebody was given: {tes: [test, …]} or one test, each {h, l, skor}. Fills only what is empty here, so no answers lose their statements
function bukaMmpi(teks) {
  let j; try { j = JSON.parse(teks); } catch { /* the check below says it */ }
  const l = [].concat(j?.tes || j); if (!l.every(a => sahDaftar(a?.l) && /^\w+$/.test(a.h) && sahSkor(a.skor))) throw Error('Ini bukan file MMPI dari Invictus');
  for (const { h, l: soal, skor } of l) { const e = skor.e === 2 ? 2 : ''; if (bacaSendiri(e).l.length) continue; try { localStorage['invictus-sendiri' + e] = JSON.stringify({ h, l: soal, skor }); } catch { throw Error('Penyimpanan perangkat ini penuh'); } }
  muatSendiri();
}
const PILIH_FILE = '<button class="ghost" data-act="bukammpi">Buka file MMPI</button><input type="file" id="filemmpi" accept=".json,application/json" aria-label="File MMPI" hidden>';
const dilihat = {};
async function muatMmpi(versi, e = '') {
  const tempat = 'invictus-sendiri' + e, ada = localStorage[tempat], kini = bacaSendiri(e); if (!cfg.token || ada && (!kini.l.length || !versi || versi === kini.v || versi === dilihat[e])) return;
  const x = await isi(cfg, e ? MMPI2_FILE : MMPI_FILE), a = Array.isArray(x) ? { l: x } : x; if (localStorage[tempat] !== ada || !sahDaftar(a?.l)) return;
  const punya = ada && (kini.h || sidik(kini.l)), mirip = ada && kini.l.length === a.l.length && a.l.every(([n], i) => n === kini.l[i][0]) && a.l.filter(([, t], i) => t === kini.l[i][1]).length >= .5 * a.l.length;
  let h = typeof a.h === 'string' && /^\w+$/.test(a.h) ? a.h : sidik(a.l); dilihat[e] = versi; if (ada && punya !== h) { if (!mirip) return; h = punya; }
  localStorage[tempat] = JSON.stringify({ h, l: a.l, skor: sahSkor(a.skor) ? a.skor : undefined, v: versi }); muatSendiri(); segar();
}
const pakaiBank = a => { const l = a.filter(sahSoal); byId = {}; for (const q of l) byId[q.id] = q; muatSendiri(); BANK = l.filter(q => !bentuk(q).length); cacat = a.length - BANK.length; };
const STATUS = { ok: 'jawaban terverifikasi', ai: 'jawaban belum terverifikasi', manual: 'sudah Anda periksa' }, sumber = q => esc(q.src) + (Object.hasOwn(STATUS, q.st) ? ', ' + STATUS[q.st] : '');
async function connect() {
  const c = window.claude;
  if (web) {
    if (cfg.token) cloud();
    document.addEventListener('visibilitychange', () => document.hidden ? (dirty.size || gone.size) && cloud() : Date.now() - cfg.last > 15000 && cloud());
    addEventListener('storage', e => { if (e.key === KEY && serap()) segar(); });
    addEventListener('online', () => cloud()); return showSync();
  }
  const slow = setTimeout(() => { if (syncState === 'wait') { syncState = 'err'; showSync(); } }, 10000);
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = await user?.id();
    if (!db || !id) throw 0;
    // shortcut: seluruh sesi dibaca sekaligus, ringkas sesi lama jika sudah di atas ~1.000
    const live = db.collection('data/users/' + id);
    live.onSnapshot(snap => {
      clearTimeout(slow); let ch = false; const seen = new Set();
      for (const d of snap.docs) {
        seen.add(d.id); if (gone.has(d.id)) continue;
        const v = d.data(), o = sess.get(d.id); if (!v || !Array.isArray(v.ids) || !Array.isArray(v.ans)) continue;
        if (dirty.has(d.id)) { const g = satukan(o, clone(v)); if (g !== o) { sess.set(d.id, g); ch = true; } continue; }
        if (!o || o.u !== v.u) { sess.set(d.id, clone(v)); ch = true; }
      }
      if (!snap.metadata.fromCache) {
        for (const id of [...sess.keys()]) if (!seen.has(id) && !dirty.has(id)) { sess.delete(id); ch = true; }
        syncState = 'ok';
        if (!col) { col = live; flush(); }
      }
      showSync(); if (ch) { keep(); segar(); }
    }, () => { syncState = 'err'; col = null; showSync(); });
  } catch { clearTimeout(slow); syncState = 'err'; showSync(); }
}

let baris = 200; // rows shown in History
/* ---------- Statistik ---------- */
const soal = (s, id) => { const q = s.qs?.[id]; return q ? sahSoal(q) ? q : undefined : byId[id]; };
function stats(batas = Infinity) { // batas: only sessions started before this time
  const last = new Map(), seen = {}, hist = {}; for (const t of TOPS) hist[t] = [];
  for (const s of [...sess.values()].sort((a, b) => a.t - b.t)) {
    if (s.t >= batas || (s.mode === 'simulasi' && !s.done)) continue;
    s.ids.forEach((id, i) => { const q = soal(s, id); if (!q || s.ans[i] < 0 || !hist[q.topic]) return; const ok = s.ans[i] === q.k; last.set(id, { q, ok, a: s.ans[i], t: s.t }); seen[id] = s.t; hist[q.topic].push(ok); });
  }
  const m = {}; for (const t of TOPS) { const h = hist[t].slice(-20); m[t] = { ok: h.filter(Boolean).length, n: hist[t].length }; }
  return { m, seen, wrong: [...last.values()].filter(x => !x.ok).sort((a, b) => b.t - a.t) };
}
const nilai = s => { let b = 0, x = 0, e = 0, h = 0; s.ids.forEach((id, i) => { const q = soal(s, id); !q ? h++ : s.ans[i] < 0 ? e++ : s.ans[i] === q.k ? b++ : x++; }); return { b, x, e, h, n: s.ids.length, poin: b * (s.rule?.b ?? 1) + x * (s.rule?.s ?? 0) }; };

// answers per day, by the day the session was started
function sepekan() {
  const d = new Date(), l = [...Array(7)].map((_, i) => ({ t: new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6 + i).getTime(), n: 0 })); let b = 0, m = 0;
  for (const s of sess.values()) { const h = l.findLast(h => h.t <= s.t); if (!h || s.jenis) continue; const x = nilai(s); h.n += x.b + x.x; if (s.done || s.mode !== 'simulasi') { b += x.b; m += x.b + x.x; } }
  return { l, b, m, n: l.reduce((a, h) => a + h.n, 0) };
}
// s.w: seconds a practice quiz was really on the screen. A step counts for 5 minutes at most, so a forgotten iPad does not count as studying
let jam = { id: '', t: 0 };
function catat(s) { const n = Date.now(); if (s && jam.id === s.id && jam.t) s.w = Math.round(((s.w || 0) + Math.min(n - jam.t, 3e5) / 1000) * 10) / 10; jam = { id: s?.id || '', t: n }; }
document.addEventListener('visibilitychange', () => { const s = cur(); if (!s || s.done) return; if (document.hidden) { catat(s); jam.t = 0; } else jam = { id: s.id, t: Date.now() }; });
// a mock test runs by the clock. fin: handed in by hand, so its last change is the moment it ended
const lama = s => s.sec ? s.fin ? Math.min(s.sec, Math.round((s.u - s.t) / 1000)) : s.sec : Math.round(s.w || 0);

// s.jenis: 'sjt', 'pribadi' or 'sendiri', only on psychological tests. An SJT answer is worth 1 to 5 points, an empty one 0
const poinSjt = (s, pilih = () => true) => s.ids.reduce((a, id, i) => { const q = soal(s, id); return q && pilih(q) ? [a[0] + (q.w[s.ans[i]] ?? 0), a[1] + 5] : a; }, [0, 0]);

/* ---------- Memulai sesi ---------- */
function ambil(t, n, seen, skip = new Set()) { // soal yang belum atau paling lama tidak dikerjakan lebih dulu
  return SH(BANK.filter(q => (!t || q.topic === t) && !skip.has(q.id))).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0)).slice(0, n);
}
function mulai(o, list) {
  if (!list.length) return tanya('Belum ada soal', '<p class="muted">Topik ini belum ada di bank soal perangkat ini</p>', '', 'Tutup');
  const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), qs = {};
  for (const q of list) if (byId[q.id] !== q) qs[q.id] = clone(q);
  save({ id, t: Date.now(), mode: 'latihan', ...o, ids: list.map(q => q.id), qs, ans: list.map(() => -1), i: 0, done: false });
  location.hash = 'session-' + id;
}
const acakOpsi = q => { const p = SH(q.o.map((_, i) => i)); return { ...q, o: p.map(i => q.o[i]), w: p.map(i => q.w[i]), k: p.indexOf(q.k) }; }; // the best answer must not keep its place
function mulaiPsi(id) {
  if (id === 'negatif') return mulai({ jenis: id, title: 'Latihan kalimat negatif' }, buatNegatif(10));
  if (id === 'sendiri') return mulai({ jenis: id, mode: 'simulasi', title: 'Tes MMPI' }, SENDIRI);
  if (id === 'mmpi2') return mulai({ jenis: 'sendiri', mode: 'simulasi', title: 'Tes MMPI-2' }, DUA);
  if (id === 'pribadi') return mulai({ jenis: 'pribadi', mode: 'simulasi', title: 'Inventori kepribadian' }, PRIBADI.map(x => ({ ...x, topic: 'pribadi', o: ['Ya', 'Tidak'] })));
  const kapan = {}; for (const s of sess.values()) if (s.jenis === 'sjt') for (const i of s.ids) kapan[i] = Math.max(kapan[i] || 0, s.t); // the longest unseen first
  const l = SH(SJT).sort((a, b) => (kapan[a.id] || 0) - (kapan[b.id] || 0)).slice(0, id === 'sjt' ? 10 : SJT_SIM).map(q => acakOpsi({ ...q, topic: 'sjt' }));
  mulai(id === 'sjt' ? { jenis: 'sjt', title: 'Latihan SJT' } : { jenis: 'sjt', mode: 'simulasi', title: 'Simulasi SJT', sec: SJT_MENIT * 60 }, l);
}
const SIM = [
  { id: 'cepat', nama: 'Simulasi singkat', n: 10, min: 10, b: 1, s: 0, mix: { aljabar: 2, aritmatika: 2, deret: 2, silogisme: 2, analogi: 1, analitik: 1 } },
  { id: 'simak-k', nama: 'SIMAK UI, kuantitatif', n: 35, min: 50, b: 4, s: -1, mix: { aljabar: 11, aritmatika: 11, deret: 8, kecukupan: 5 } },
  { id: 'simak-p', nama: 'SIMAK UI, penalaran', n: 25, min: 40, b: 4, s: -1, mix: { silogisme: 15, analitik: 10 } },
  { id: 'bappenas-k', nama: 'TPA Bappenas, kuantitatif', n: 90, min: 60, b: 1, s: 0, mix: { aljabar: 25, deret: 25, kolom: 25, aritmatika: 15 } },
  { id: 'unair', nama: 'TPA Unair', n: 60, min: 60, b: 1, s: 0, mix: { analogi: 12, bacaan: 3, silogisme: 20, analitik: 10, aljabar: 5, aritmatika: 5, deret: 5 } },
];
function mulaiSim(x) {
  const { seen } = stats(), list = [];
  for (const [t, n] of Object.entries(x.mix)) {
    if (t === 'kolom') list.push(...buatSet(n, () => 'aljabar', list, komparasi));
    else if (t === 'bacaan') { const p = P(BANK.filter(q => q.p))?.p; if (p)  list.push(...BANK.filter(q => q.p === p).slice(0, n)); }
    else list.push(...ambil(t, n, seen));
  }
  const t = TOPIK_GEN.filter(t => t in x.mix); list.push(...buatSet(Math.max(0, x.n - list.length), () => P(t), list)); // no question bank on this device yet
  mulai({ mode: 'simulasi', title: x.nama, sec: x.min * 60, rule: { b: x.b, s: x.s } }, list);
}

/* ---------- Prompt and AI replies ---------- */
let sample = null, ctl = null, hasilPrompt = { text: '', rows: [] };
// kept on the device: iOS often reloads the app while you are in the chat app
const F = { src: 'bank', topic: '', n: '10', kind: 'quiz', topics: [], pn: '10', level: 'auto', mistakes: true, note: '', reply: '', setuju: [], seed: 1, theme: 'auto', intro: true, latih: 'latihan', ...read('invictus-form', {}) };
if (!['auto', ...LEVEL].includes(F.level)) F.level = 'auto'; if (!Array.isArray(F.setuju)) F.setuju = [];
const SUM = 20;
function promptBaru() {
  const st = stats(), x = SIM.find(x => x.id === F.kind);
  const recent = [...sess.values()].sort((a, b) => b.t - a.t).flatMap(s => Object.values(s.qs || {})).filter(q => q?.src === 'AI').map(q => plain(q.q));
  hasilPrompt = susunPrompt({ topics: x ? [] : F.topics, n: +F.pn, level: F.level, mistakes: F.mistakes, note: F.note, seed: F.seed, ...(x ? { mix: x.mix, name: x.nama, min: x.min } : {}) },
    { m: st.m, wrong: st.wrong, recent, sample: t => { const l = BANK.filter(q => q.topic === t && !q.p && !q.t && q.q.length < 260); return l.length ? l[F.seed * 13 % l.length] : TOPIK_GEN.includes(t) ? contohGen[t] ||= buat(t) : null; } });
}
const contohGen = {}, plain = s => String(s).replace(/\[\[(.+?)\|(.+?)\]\]/g, '$1/$2').replace(/[\^_]\{(.+?)\}/g, '^$1');
function mulaiAI(text) {
  const { list } = bacaBalasan(text, F.setuju), x = SIM.find(x => x.id === F.kind), st = $('#rst');
  if (!list.length) { if (st) hitung('Tidak ada soal yang ditemukan. Salin seluruh balasan, termasuk blok kodenya'); return; }
  const tops = [...new Set(list.map(q => q.topic))], nama = x ? `${x.nama}, AI` : `Kuis AI, ${tops.length > 2 ? 'campuran' : tops.map(t => TOPIK[t].toLowerCase()).join(' dan ')}`;
  F.reply = ''; F.setuju = []; F.seed++; simpanF();
  const h = location.hash, di = page() === 'prompt';
  mulai({ title: nama, ...(x ? { mode: 'simulasi', sec: Math.round(x.min * 60 * list.length / x.n), rule: { b: x.b, s: x.s } } : {}) }, list);
  if (!di) location.hash = h; // moved to another page meanwhile: it waits on Home
}
const simpanF = () => write('invictus-form', F);
const GALAT = { not_granted: 'Izin memakai Claude belum diberikan. Buka ulang aplikasi untuk memberi izin', sampling_disabled: 'Claude tidak tersedia untuk akun ini', rate_limited: 'Batas pemakaian Claude tercapai. Coba lagi nanti, atau salin prompt ke AI lain', session_expired: 'Sesi Claude berakhir. Masuk lagi' };
async function tanyaClaude() {
  const n = hasilPrompt.rows.length, say = t => { const e = $('#ast'); if (e) e.textContent = t; };
  ctl = new AbortController(); promptUi(); say('Claude sedang menyusun soal…');
  try {
    const { text } = await sample(hasilPrompt.text, { signal: ctl.signal, cache: false, modelTier: 'complex', onText: ({ text }) => say(`Menulis soal ${Math.min(n, (text.match(/"soal"\s*:/g) || []).length || 1)} dari ${n}`) });
    ctl = null; say(''); const c = bacaBalasan(text);
    if (c.list.length && !c.tunda.length && !c.bad && !c.rusak) mulaiAI(text);
    else { F.reply = text; F.setuju = []; simpanF(); if (page() === 'prompt') { $('#reply').value = text; hitung('Balasan Claude tidak berisi soal. Coba lagi'); $('#rst').scrollIntoView({ block: 'center' }); } } // something was refused or needs a look: show it first
  } catch (e) { say(e?.code === 'cancelled' ? '' : GALAT[e?.code] || 'Claude tidak dapat dihubungi. Coba lagi sebentar lagi'); }
  ctl = null; promptUi();
}

/* ---------- Pages ---------- */
const hash = () => { try { return decodeURIComponent(location.hash.slice(1)) || 'home'; } catch { return 'home'; } };
const page = () => hash().split('-')[0];
const rest = () => hash().slice(page().length + 1);
const top_ = '<div class="top"><svg class="mark" aria-hidden="true"><use href="#mark"/></svg><svg class="word" role="img" aria-label="Invictus"><use href="#word"/></svg></div>';
const back = (h, t) => `<a class="row small muted back" href="#${h}">${ic('left')}${t}</a>`;

function pilar(t, m, n) {
  const dari = Math.min(20, m.n), h = 104 * m.ok / 20, full = m.ok >= 16 ? 'full' : 's';
  return `<a class="col" style="--n:${n}" href="#lessons-${t}" aria-label="${TOPIK[t]}, ${m.n ? `${m.ok} benar dari ${dari} jawaban terakhir` : 'belum mulai'}"><svg viewBox="0 0 56 140" aria-hidden="true">
<rect class="${full}" x="3" y="2" width="50" height="7"/><rect class="${full}" x="9" y="11" width="38" height="4"/><rect class="s" x="12" y="17" width="32" height="104"/>${h ? `<rect class="f" x="12" y="${121 - h}" width="32" height="${h}"/>` : ''}
<path class="g" d="M20 17v104M28 17v104M36 17v104"/><rect class="s" x="9" y="123" width="38" height="4"/><rect class="s" x="3" y="129" width="50" height="7"/></svg><span><b>${TOPIK[t]}</b><br><i>${m.n ? `${m.ok} dari ${dari}` : 'Belum mulai'}</i></span></a>`;
}
const tesMmpi = () => [['MMPI', SENDIRI, ''], ['MMPI-2', DUA, ' data-id="2"']].map(([n, l, id]) => `<button data-act="mmpi"${id}><span class="g"><b>Tes ${n}</b><span class="small muted">${l.length ? `${l.length} pernyataan. ` : ''}Skor dan profil muncul setelah selesai</span></span>${ic('right')}</button>`).join('');
const radio = (name, list, v) => `<div class="chips">${list.map(([k, t]) => `<label><input type="radio" name="${name}" id="${name}-${k || 'all'}" value="${k}"${v === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const hari = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
const barisSesi = s => { const r = nilai(s), p = s.jenis === 'sjt' && poinSjt(s); return `<a href="#session-${s.id}"><span class="g"><b>${esc(s.title)}</b><span class="small muted">${s.done ? '' : `Belum selesai, ${s.ans.filter(a => a >= 0).length} dijawab. `}${s.mode === 'simulasi' && !/simulasi/i.test(s.title) ? 'Simulasi. ' : ''}${tgl(s.t)}</span></span>${!s.done ? '' : ['pribadi', 'sendiri'].includes(s.jenis) ? '<span class="score">Selesai</span>' : `<span class="score">${p ? p.join('/') : `${r.b}/${r.n}`}${r.n ? `<small class="muted">${p ? 'poin' : persen(r.b, r.n)}</small>` : ''}</span>`}${ic('right')}</a>`; };
let grew = false;
const V = {
  home() {
    const { m, wrong, seen } = stats(), open = [...sess.values()].filter(s => !s.done).sort((a, b) => b.t - a.t)[0];
    const ada = TOPS.filter(t => BANK.some(q => q.topic === t) || TOPIK_GEN.includes(t));
    const urut = ada.map(t => [t, m[t].n ? m[t].ok / Math.min(20, m[t].n) : -1]).sort((a, b) => a[1] - b[1]), lemah = urut[0][0], baru = !Object.keys(seen).length, dicoba = urut.find(x => x[1] >= 0);
    const sisa = open && open.ans.filter(a => a < 0).length, dari = t => `${m[t].ok} benar dari ${Math.min(20, m[t].n)} jawaban terakhir`, usai = [...sess.values()].filter(s => s.done).sort((a, b) => b.t - a.t).slice(0, 4), w = sepekan(), top = Math.max(1, ...w.l.map(h => h.n));
    const html = `<div class="page">${top_}<header><h1>Home</h1></header>
${open ? `<section class="panel next"><div class="g"><h2>${esc(open.title)}</h2><p class="muted">${sisa} dari ${open.ids.length} soal belum dijawab. ${open.sec ? `Waktu masih berjalan, sisa ${Math.ceil(sisaDetik(open) / 60)} menit` : 'Bisa dilanjutkan dari perangkat mana pun'}</p></div><div class="row"><a class="btn" href="#session-${open.id}">Lanjutkan</a><button class="ghost" data-act="buang" data-id="${open.id}">Hapus sesi</button></div></section>`
      : `<section class="panel next"><div class="g"><h2>${baru ? 'Mulai dengan 10 soal campuran' : `Latih ${TOPIK[lemah].toLowerCase()}`}</h2><p class="muted">${baru ? 'Hasilnya mengisi pilar dan menunjukkan topik yang perlu didahulukan' : m[lemah].n ? `Topik terlemah Anda, ${dari(lemah)}` : `Belum pernah dicoba.${dicoba ? ` Dari yang sudah, terlemah ${TOPIK[dicoba[0]].toLowerCase()}, ${dari(dicoba[0])}` : ''}`}</p></div><div class="row"><button class="btn" data-act="cepat" data-t="${baru ? '' : lemah}">Mulai 10 soal</button>${!baru && !m[lemah].n && dicoba ? `<button class="ghost" data-act="cepat" data-t="${dicoba[0]}">Latih ${TOPIK[dicoba[0]].toLowerCase()}</button>` : ''}</div></section>`}
<div class="list">${tesMmpi()}</div>
<section class="stack"><h2>Penguasaan topik</h2><p class="muted small">Tiap pilar terisi oleh jawaban benar dari 20 jawaban terakhir. Buka pilar untuk materinya</p>
<div class="cols${grew ? '' : ' in'}">${TOPS.map((t, i) => pilar(t, m[t], i)).join('')}</div></section>
${baru ? '' : `<div class="acts"><section class="stack"><div class="row between"><h2>Hasil terakhir</h2><a class="link small tap" href="#history">Semua sesi</a></div>${usai.length ? `<div class="list">${usai.map(barisSesi).join('')}</div>` : '<p class="muted">Belum ada sesi yang selesai</p>'}</section>
<div class="stack lega"><section class="stack"><h2>7 hari terakhir</h2><p class="muted">${w.n ? `${w.n} soal dijawab${w.m ? `, ${persen(w.b, w.m)} benar` : ''}` : 'Belum ada soal yang dijawab pekan ini'}</p>${w.n ? `<ol class="week">${w.l.map(h => `<li${h.n ? '' : ' class="nol"'}><span>${h.n || '<span aria-hidden="true">0</span>'}</span><i style="height:${Math.round(h.n / top * 56)}px" aria-hidden="true"></i><span class="muted">${hari.format(h.t)}</span></li>`).join('')}</ol>` : ''}</section>
<section class="stack"><h2>${wrong.length ? `${wrong.length} soal perlu diulang` : 'Tidak ada soal yang perlu diulang'}</h2><p class="muted">${wrong.length ? 'Soal keluar dari daftar ini setelah dijawab benar' : 'Soal yang dijawab salah akan terkumpul di sini'}</p>${wrong.length ? `<div class="row"><button class="ghost" data-act="ulang">${wrong.length > 20 ? 'Ulangi 20 di antaranya' : 'Ulangi yang salah'}</button><a class="ghost" href="#prompt">Buat prompt dari soal ini</a></div>` : ''}</section></div></div>`}
<a class="small muted syncm" href="#settings"><span class="sync"></span></a></div>`;
    grew = true; return html;
  },
  lessons() {
    const t = rest();
    const blok = b => typeof b === 'string' ? `<p>${rich(b)}</p>` : Array.isArray(b) ? `<ul>${b.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : b.t ? `<table>${b.t.map(r => `<tr>${r.map(c => `<td>${rich(c)}</td>`).join('')}</tr>`).join('')}</table>` : `<div class="eg"><p>${rich(b.q)}</p><p>${rich(b.x)}</p></div>`;
    if (Object.hasOwn(MATERI_PSI, t)) { const x = MATERI_PSI[t]; return `<div class="page narrow"><header>${back('lessons', 'Lessons')}<h1>${x.nama}</h1><p class="muted">${x.ringkas}</p></header>
<div class="row">${t === 'sjt' ? '<button class="btn" data-act="psi" data-id="sjt">Latihan 10 soal</button><button class="ghost" data-act="psi" data-id="sjtsim">Simulasi</button>' : `<button class="btn" data-act="mmpi">Tes MMPI</button><button class="btn" data-act="mmpi" data-id="2">Tes MMPI-2</button><button class="ghost" data-act="psi" data-id="negatif">Latih kalimat negatif</button>${SENDIRI.length ? '<button class="ghost" data-act="tempelpsi">Ganti pernyataan</button>' : ''}`}</div>
<div class="lesson">${x.isi.map(s => `<section><h2>${s.h}</h2>${s.b.map(blok).join('')}</section>`).join('')}<section><h2>Sumber</h2><ul>${x.sumber.map(([n, u]) => `<li>${u ? `<a class="link" href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>` : n}</li>`).join('')}</ul></section></div></div>`; }
    if (!Object.hasOwn(MATERI, t)) return `<div class="page"><header><h1>Lessons</h1><p class="muted">Rumus, pola, dan cara mengerjakan tiap topik</p></header><div class="list two">${TOPS.map(t => `<a href="#lessons-${t}"><span class="g"><b>${TOPIK[t]}</b><span class="small muted">${RINGKAS[t]}</span></span>${ic('right')}</a>`).join('')}</div>
<section class="stack"><h2>Psikotes</h2><div class="list two">${Object.entries(MATERI_PSI).map(([t, x]) => `<a href="#lessons-${t}"><span class="g"><b>${x.nama}</b><span class="small muted">${x.ringkas}</span></span>${ic('right')}</a>`).join('')}</div></section></div>`;
    const n = Math.min(10, BANK.filter(q => q.topic === t).length || (TOPIK_GEN.includes(t) ? 10 : 0));
    return `<div class="page narrow"><header>${back('lessons', 'Lessons')}<h1>${TOPIK[t]}</h1><p class="muted">${RINGKAS[t]}</p></header>
<div class="row">${n ? `<button class="btn" data-act="cepat" data-t="${t}">Latihan ${n} soal</button>` : ''}<button class="ghost" data-act="buatdari" data-t="${t}">Buat prompt</button></div>
<div class="lesson">${MATERI[t].map(s => `<section><h2>${s.h}</h2>${s.b.map(blok).join('')}</section>`).join('')}</div></div>`;
  },
  practice() {
    const src = [['bank', 'Bank soal', BANK.length ? `${BANK.length} soal dari materi Anda, dengan pembahasan` : `Belum ada di perangkat ini. Perlu berkas ${BANK_FILE} di repositori pribadi Anda`], ['auto', 'Soal otomatis', 'Angka dan kalimat baru setiap kali, tanpa menunggu']];
    if (!BANK.length) F.src = 'auto';
    return `<div class="page latih" data-latih="${F.latih}"><header><h1>Practice</h1><p class="muted">Latihan tanpa batas waktu, atau simulasi berwaktu seperti ujian</p></header><fieldset class="pilih"><legend class="vh">Jenis</legend>${radio('latih', [['latihan', 'Latihan'], ['simulasi', 'Simulasi'], ['psikotes', 'Psikotes']], F.latih)}</fieldset><form id="f" class="page form">
<fieldset><legend>Sumber soal</legend><div class="src">${src.map(([v, a, b]) => `<label><input type="radio" name="src" id="src-${v}" value="${v}"${F.src === v ? ' checked' : ''}${v === 'bank' && !BANK.length ? ' disabled' : ''}><span><b>${a}</b><small>${b}</small></span></label>`).join('')}<a href="#prompt"><span><b>Prompt AI</b><small>Soal yang disusun dari hasil Anda oleh AI pilihan Anda</small></span></a></div></fieldset>
<fieldset><legend>Topik</legend>${radio('topic', [['', 'Campuran'], ...TOPS.map(t => [t, TOPIK[t]])], F.topic)}<p class="small muted" id="note" hidden>Analogi dan bacaan hanya ada di bank soal dan prompt AI</p></fieldset>
<fieldset><legend>Jumlah soal</legend>${radio('n', ['5', '10', '20'].map(n => [n, n]), F.n)}</fieldset>
<div class="row"><button class="btn">Mulai latihan</button></div></form>
<section class="stack" data-bag="simulasi"><header class="stack"><h2>Simulasi</h2><p class="muted small">Berwaktu, pembahasan muncul di akhir. Komposisi topik mengikuti materi yang ada</p></header>
<div class="list two">${SIM.map(x => `<button data-act="sim" data-id="${x.id}"><span class="g"><b>${x.nama}</b><span class="small muted">${x.n} soal, ${x.min} menit${x.s ? `, benar +${x.b}, salah −${-x.s}` : ', tanpa pengurangan nilai'}</span></span>${ic('right')}</button>`).join('')}</div></section>
<section class="stack" data-bag="psikotes"><header class="stack"><h2>Psikotes</h2><p class="muted small">Terpisah dari TPA: tidak mengisi pilar dan tidak memengaruhi topik terlemah</p></header>
<div class="list two">${tesMmpi()}${[['sjt', 'Latihan SJT', `10 dari ${SJT.length} situasi, pembahasan setelah tiap jawaban`], ['sjtsim', 'Simulasi SJT', `${SJT_SIM} dari ${SJT.length} situasi, ${SJT_MENIT} menit, nilai 1 sampai 5 tiap jawaban`], ['pribadi', 'Inventori kepribadian', `${PRIBADI.length} pernyataan Ya atau Tidak, mengenal format tes seperti MMPI`], ['negatif', 'Latihan kalimat negatif', '10 soal Benar atau Salah, supaya kata tidak dan jarang tidak menjebak Anda']].map(([id, a, b]) => `<button data-act="psi" data-id="${id}"><span class="g"><b>${a}</b><span class="small muted">${b}</span></span>${ic('right')}</button>`).join('')}<a href="#lessons-sjt"><span class="g"><b>Materi SJT</b><span class="small muted">${MATERI_PSI.sjt.ringkas}</span></span>${ic('right')}</a><a href="#lessons-mmpi"><span class="g"><b>Materi MMPI</b><span class="small muted">${MATERI_PSI.mmpi.ringkas}</span></span>${ic('right')}</a></div></section></div>`;
  },
  prompt() {
    return `<div class="page"><header><h1>Prompt</h1><p class="muted">Mengubah hasil Anda menjadi prompt rinci untuk kuis atau simulasi berikutnya. Tempel ke AI mana pun, lalu bawa balasannya kembali ke sini</p></header>
<div class="split${atur ? '' : ' tutup'}"><div class="atur"><p class="muted" id="ringkas"></p><button class="ghost" data-act="atur" aria-expanded="${atur}" aria-controls="p">Ubah isi prompt</button></div><form id="p" class="form">
<fieldset><legend>Yang ingin dibuat</legend>${radio('kind', [['quiz', 'Kuis'], ...SIM.map(x => [x.id, x.nama])], F.kind)}</fieldset>
<div id="quizonly" class="form"><fieldset><legend>Topik</legend><div class="chips">${TOPS.map(t => `<label><input type="checkbox" name="topics" id="topics-${t}" value="${t}"${F.topics.includes(t) ? ' checked' : ''}><span>${TOPIK[t]}</span></label>`).join('')}</div><p class="small muted" id="tnote"></p></fieldset>
<fieldset><legend>Jumlah soal</legend>${radio('pn', ['5', '10', '20', '30'].map(n => [n, n]), F.pn)}</fieldset></div>
<fieldset><legend>Tingkat kesulitan</legend>${radio('level', [['auto', 'Sesuai hasil saya'], ['mudah', 'Mudah'], ['sedang', 'Sedang'], ['sulit', 'Sulit']], F.level)}</fieldset>
<label class="check"><input type="checkbox" name="mistakes" id="mistakes"${F.mistakes ? ' checked' : ''}><span><b>Sasar kesalahan saya</b><small class="muted" id="mnote"></small></span></label>
<div><label class="lab" for="note_">Fokus atau materi (opsional)</label><textarea id="note_" name="note" placeholder="Contoh: perbanyak deret huruf, atau tempel catatan di sini">${esc(F.note)}</textarea></div></form>
<div class="form"><section class="panel"><div class="row between"><h2>1. Salin prompt</h2><span class="small muted" id="size"></span></div>
<textarea id="out" readonly aria-label="Prompt" spellcheck="false"></textarea>
<div class="row"><button class="btn" data-act="salin">Salin prompt</button>${navigator.share ? '<button class="ghost" data-act="bagikan">Bagikan</button>' : ''}<button class="ghost" data-act="variasi">Variasi baru</button></div>
<p class="small muted" id="cst" role="status"></p></section>
<section class="panel" id="here"${sample ? '' : ' hidden'}><h2>Atau langsung dibuat Claude di sini</h2><p class="small muted">Memakai kuota Claude Anda. Paling banyak ${SUM} soal</p><div class="row"><button class="ghost" id="ask" data-act="tanya">Buat dengan Claude</button><button class="ghost" id="stop" data-act="stop" hidden>Hentikan</button></div><p class="small muted" id="ast" role="status"></p></section>
<section class="panel"><h2>2. Tempel balasan</h2><label class="vh" for="reply">Balasan dari AI</label><textarea id="reply" name="reply" placeholder="Tempel seluruh balasan. Beberapa balasan boleh ditempel berurutan">${esc(F.reply)}</textarea>
<div class="row"><button class="btn" data-act="pakai">Mulai kuis</button>${navigator.clipboard?.readText ? '<button class="ghost" data-act="tempel">Tempel</button>' : ''}</div><p class="small muted" id="rst" role="status"></p><div id="cek"></div></section></div></div></div>`;
  },
  history() {
    const l = [...sess.values()].sort((a, b) => b.t - a.t), sisa = l.length - baris, usai = l.filter(s => s.done && !s.jenis).slice(0, 10).map(nilai), rata = l => persen(l.reduce((a, r) => a + r.b, 0), l.reduce((a, r) => a + r.n, 0) || 1);
    return `<div class="page narrow"><header><h1>History</h1><p class="muted">${l.length ? 'Buka sesi untuk melanjutkannya atau membaca pembahasannya' : 'Belum ada sesi'}</p>${usai.length === 10 ? `<p>5 sesi terakhir ${rata(usai.slice(0, 5))} benar, 5 sesi sebelumnya ${rata(usai.slice(5))}</p>` : ''}</header>${l.length ? `<div class="list">${l.slice(0, baris).map(barisSesi).join('')}</div>${sisa > 0 ? `<div class="row"><button class="ghost" data-act="lagi">Tampilkan ${Math.min(200, sisa)} sesi berikutnya</button></div>` : ''}` : '<div class="row"><a class="btn" href="#practice">Mulai latihan</a></div>'}</div>`;
  },
  settings() {
    const head = '<h2>Sync</h2><p class="muted sync" role="status"></p>', page = isi => `<div class="page narrow" lang="en"><header><h1>Settings</h1></header>
<fieldset><legend>Appearance</legend>${radio('theme', [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']], F.theme)}</fieldset>
<label class="check"><input type="checkbox" name="intro" id="introon"${F.intro ? ' checked' : ''}><span><b>Play the intro</b><small class="muted">Every time the app opens. Tap the screen to skip it</small></span></label>
<section class="form setsec">${head}${isi}</section>
${web ? `<section class="stack"><h2>Backup</h2><p class="muted">Keeps your answers in a file, without GitHub. Restoring adds what is missing and removes nothing; sessions you deleted stay deleted</p>
<p class="muted">On iPhone and iPad, add Invictus to the Home Screen: Safari may clear a website that was not opened for a week</p>
<div class="row"><button class="ghost" data-act="cadang"${sess.size ? '' : ' disabled'}>Save backup</button><button class="ghost" data-act="pulih">Restore backup</button></div><input type="file" id="berkas" accept=".json,application/json" aria-label="Backup file" hidden><p class="small muted" id="bst" role="status"></p></section>` : ''}
<section class="stack"><h2>Update log</h2><p class="muted ver"></p><div class="row"><button class="ghost" data-act="log">View update log</button><button class="btn baru" data-act="muat" hidden>Update</button></div></section></div>`;
    if (!web) return page(`<p>Your answers are stored with your Claude account. Open the app with the same account on every device.</p><div class="row"><button class="btn" data-act="sync">Sync now</button></div>`);
    const form = `<form id="c" class="form"><div><label class="lab" for="repo">Private repository</label><input id="repo" value="${esc(cfg.repo || (location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] + '/Invictus-data' : ''))}" placeholder="name/Invictus-data" autocapitalize="off" autocorrect="off" spellcheck="false" required></div>
<div><label class="lab" for="token">Access token</label><input id="token" type="password" placeholder="github_pat_…" autocomplete="off" required></div><div class="row"><button class="btn">Connect</button><p class="small bad" id="cerr" role="alert"></p></div></form>`;
    return page(`${cfg.token ? `<div class="row"><button class="btn" data-act="sync">Sync now</button><button class="ghost" data-act="putus">Disconnect</button></div><p class="muted">Connected to ${esc(cfg.repo)}. ${BANK.length ? `${BANK.length} questions in the bank${cacat ? `, ${cacat} left out because they are incomplete` : ''}` : `No ${BANK_FILE} found in it yet`}</p>`
      : `<p>Your answers and the question bank live in your private GitHub repository, as in Osteon and OrthoLens. Do this once on each device.</p><p class="muted">The question bank is optional: a file named ${BANK_FILE} in that repository. Without it, automatic questions, mock tests and AI prompts still work.</p>${form}
<section class="lesson"><section><h2>How to get the token</h2><ul><li>On GitHub, open a <a class="link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">new fine-grained token</a> and choose when it expires.</li><li>Repository access: Only select repositories, then your Invictus data repository.</li><li>Permissions: Contents, Read and write.</li><li>Copy the token and paste it here on each device.</li></ul><p class="muted small">The token is stored in this browser without protection. Another app on the same web address, or someone using this device unlocked, could read it, so let it open only this one repository.</p></section></section>`}`);
  },
  session() { const s = cur(); return !s ? '<div class="page narrow"><header><h1>Sesi tidak ditemukan</h1><p class="muted">Sesi ini sudah dihapus atau belum sampai ke perangkat ini</p></header><div class="row"><a class="btn" href="#home">Ke Home</a></div></div>' : s.done ? hasil(s) : kuis(s); },
};
const cur = () => page() === 'session' ? sess.get(rest()) : null;
const sisaDetik = s => s.sec ? Math.max(0, Math.ceil((s.t + s.sec * 1000 - Date.now()) / 1000)) : 0;
const hilang = 'Soal ini tidak ada di perangkat ini. Hubungkan sinkronisasi untuk memuat bank soal';

const tandaan = s => Array.isArray(s.tandai) ? s.tandai : []; // questions marked to look at again, by index
function kuis(s) {
  const q = soal(s, s.ids[s.i]), a = s.ans[s.i], sim = s.mode === 'simulasi', sjt = q?.topic === 'sjt', pribadi = ['pribadi', 'sendiri'].includes(q?.topic), show = !sim && (a >= 0 || !q), n = s.ids.length, akhir = s.i === n - 1;
  const terisi = s.ans.filter(x => x >= 0).length, td = tandaan(s), ada = td.includes(s.i);
  return `<div class="qhead"><div class="row"><a class="ghost icon" href="#home" aria-label="Tutup ke Home, jawaban tetap tersimpan">${ic('x')}</a><h1>${pribadi ? 'Pernyataan' : 'Soal'} ${s.i + 1} dari ${n}<span class="muted">${sim ? `<br>${terisi} dijawab${td.length ? `, ${td.length} ditandai` : ''}` : q ? ', ' + (sjt ? 'SJT' : NAMA[q.topic].toLowerCase()) : ''}</span></h1>${s.sec ? `<span class="time${sisaDetik(s) < 300 ? ' low' : ''}" id="time" role="timer" aria-label="Sisa waktu">${mmss(sisaDetik(s))}</span>` : ''}${sim ? `<button class="ghost daftar" data-act="daftar">${ic('grid')}Daftar<span class="vh"> soal</span></button>` : ''}</div>
<div class="prog"><i style="transform:scaleX(${(sim ? terisi : s.i + (show ? 1 : 0)) / n})"></i></div></div>
${!q ? `<div class="quiz-body"><p id="q" tabindex="-1">${hilang}. Soal ini tidak dihitung</p></div>` : `<div class="quiz-body${q.p ? ' has' : ''}">${q.p ? `<div class="read" tabindex="0" aria-label="Bacaan">${rich(q.p)}</div>` : ''}
<div class="ask"><div class="stack"><div class="row between asal"><p class="small muted">${pribadi ? 'Apakah ini menggambarkan diri Anda?' : sim ? NAMA[q.topic] : sjt ? esc(q.asp) : sumber(q)}</p>${sim ? `<button class="ghost tandai" data-act="tandai" aria-pressed="${ada}">${ic('flag')}${ada ? 'Ditandai' : 'Tandai'}</button>` : ''}</div><div class="q" id="q" tabindex="-1">${rich(q.q)}</div>${q.topic === 'sendiri' && artiKata(q.q).length ? `<p class="small muted">${artiKata(q.q).map(([k, a]) => `<b>${k}</b>: ${a}`).join('<br>')}</p>` : ''}${tabel(q)}</div>
<div class="opts">${q.o.map((o, i) => { const y = show && i === q.k, x = show && i === a && a !== q.k && !(sjt && q.w[i] > 2); return `<button class="opt${y ? ' y' : x ? ' n' : ''}" data-act="jawab" data-i="${i}" aria-pressed="${i === a}"${show ? ' disabled' : ''}><span class="l">${HURUF[i]}</span><span>${rich(o)}</span>${sjt && show ? `<span class="poin">${q.w[i]}<span class="vh"> poin</span></span>` : ''}${y ? ic('check') + '<span class="vh">jawaban benar</span>' : x ? ic('x') + '<span class="vh">jawaban Anda</span>' : ''}</button>`; }).join('')}</div>
<div>${show ? `<div class="fb" tabindex="-1"><b class="${a === q.k ? 'good' : sjt && q.w[a] > 2 ? '' : 'bad'}">${sjt ? a === q.k ? 'Pilihan terbaik, 5 poin' : `Pilihan Anda bernilai ${q.w[a]}. Yang terbaik ${HURUF[q.k]}` : a === q.k ? 'Benar' : `Salah, jawabannya ${HURUF[q.k]}`}</b><p class="wrap" id="bahas">${rich(q.x)}</p>${sjt ? `<p class="small muted">${esc(q.src)}</p>` : ''}</div>` : ''}</div></div></div>`}
<div class="qfoot"><div>${sim ? `<button class="ghost" data-act="geser" data-d="-1"${s.i ? '' : ' disabled'}>Sebelumnya</button><span class="grow"></span>${akhir ? '<button class="btn" data-act="selesai">Selesai</button>' : '<button class="btn" data-act="geser" data-d="1">Berikutnya</button>'}`
    : `<span class="hint">Tekan <kbd>A</kbd> sampai <kbd>${HURUF[(q?.o.length || 5) - 1]}</kbd> untuk menjawab, <kbd>Enter</kbd> untuk lanjut</span><button class="btn" data-act="lanjut"${show ? '' : ' disabled'}>${akhir ? 'Lihat hasil' : 'Soal berikutnya'}</button>`}</div></div>`;
}
const tabel = q => q.t ? `<table class="tb">${q.t.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>` : '';
const hapusSesi = s => `<div class="row"><button class="ghost bahaya" data-act="buang" data-id="${s.id}">Hapus sesi</button></div>`;
const palang = (nama, b, n, ket = '') => `<div><span>${nama}</span><span class="prog" aria-hidden="true"><i style="transform:scaleX(${n ? b / n : 0})"></i></span><span>${b}/${n}</span>${ket ? `<small class="muted">${ket}</small>` : ''}</div>`;
function hasilSjt(s) {
  const [p, maks] = poinSjt(s), r = nilai(s), dtk = lama(s), td = tandaan(s), asp = [...new Set(s.ids.map(id => soal(s, id)?.asp).filter(Boolean))].map(a => [a, ...poinSjt(s, q => q.asp === a)]).sort((a, b) => a[1] / a[2] - b[1] / b[2]), beda = r.x + r.e;
  return `<div class="page narrow"><header>${back('history', 'History')}<h1>${esc(s.title)}</h1><p class="muted">${tgl(s.t)}${s.sec && !s.fin ? '. Waktu habis, jawaban yang sudah diisi tetap dinilai' : ''}</p></header>
<section class="res"><p class="big">${p}<span class="muted"> / ${maks}</span></p><dl>${[['Pilihan terbaik', r.b], ['Pilihan lain', r.x], ['Kosong', r.e], ...(dtk ? [['Waktu', mmss(dtk)]] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
<p class="muted">Kunci latihan ini disusun dari pedoman perilaku resmi, bukan kunci resmi seleksi mana pun. Poinnya untuk belajar, bukan ramalan kelulusan</p>
<div class="row"><button class="btn" data-act="psi" data-id="sjt">Latihan 10 soal lagi</button><a class="ghost" href="#lessons-sjt">Baca materinya</a></div>
<section class="stack"><h2>Poin per aspek</h2><div class="bars">${asp.map(([a, b, n]) => palang(esc(a), b, n)).join('')}</div></section>
<section id="bahasan" data-s="${saring}"><h2>Pembahasan</h2>${beda && r.b || td.length ? radio('saring', [['semua', `Semua ${r.n}`], ...(beda ? [['salah', `Belum terbaik ${beda}`]] : []), ...(td.length ? [['tanda', `Ditandai ${td.length}`]] : [])], saring) : ''}${s.ids.map((id, i) => { const q = soal(s, id), a = s.ans[i], ok = a === q?.k; if (!q) return ''; return `<details class="${ok ? 'ok' : ''}${td.includes(i) ? ' tanda' : ''}"><summary><span class="muted">${q.w[a] ?? 0}<span class="vh"> poin</span></span><span class="t">${i + 1}. ${rich(q.q)}</span></summary><div class="d"><ul class="nilai">${q.o.map((o, n) => [o, q.w[n], n]).sort((x, y) => y[1] - x[1]).map(([o, w, n]) => `<li><b>${w}</b><span>${rich(o)}${n === a ? ' <span class="muted">(pilihan Anda)</span>' : ''}</span></li>`).join('')}</ul><p class="wrap">${rich(q.x)}</p><p class="small muted">${esc(q.asp)}. ${esc(q.src)}</p></div></details>`; }).join('')}</section>${hapusSesi(s)}</div>`;
}
function hasilPribadi(s) { // counts only: there are no Indonesian norms for the Yes/No form, so no "high" or "low" compared with other people
  const l = s.ids.map((id, i) => ({ q: soal(s, id), id, a: s.ans[i] })).filter(x => x.q && x.a >= 0), searah = x => x.a === x.q.k, cari = id => l.find(x => x.id === id);
  const psg = PASANGAN.map(([a, b]) => [cari(a), cari(b)]).filter(([a, b]) => a && b), cocok = psg.filter(([a, b]) => searah(a) === searah(b)).length, ya = l.filter(x => x.a === 0).length;
  return `<div class="page narrow"><header>${back('history', 'History')}<h1>${esc(s.title)}</h1><p class="muted">${tgl(s.t)}. ${l.length} dari ${s.ids.length} pernyataan dijawab</p></header>
<p>Ini bukan MMPI, bukan diagnosis, dan tidak dibandingkan dengan orang lain. Hasilnya hanya merangkum jawaban Anda sendiri</p>
<section class="stack"><h2>Lima sifat kepribadian</h2><div class="bars">${FAKTOR.map(([nama, ket], f) => { const x = l.filter(x => x.q.f === f); return palang(nama, x.filter(searah).length, x.length, ket); }).join('')}</div><p class="small muted">Angka menunjukkan berapa jawaban yang mengarah ke sifat itu. Angka kecil bukan nilai buruk</p></section>
<section class="stack"><h2>Cara Anda menjawab</h2><ul class="titik"><li>${psg.length ? `${cocok} dari ${psg.length} pasang pernyataan yang isinya berkaitan dijawab searah` : 'Belum cukup jawaban untuk memeriksa konsistensi'}</li><li>${l.length ? `${persen(ya, l.length)} jawaban Anda adalah Ya` : 'Belum ada jawaban'}</li></ul><p class="muted">MMPI juga memeriksa konsistensi dan kecenderungan menjawab Ya atau Tidak terus-menerus, dengan skala dan norma yang jauh lebih lengkap</p></section>
<div class="row"><a class="btn" href="#lessons-mmpi">Pelajari MMPI</a><button class="ghost" data-act="psi" data-id="pribadi">Isi lagi</button></div>${hapusSesi(s)}</div>`;
}
let promptHasil = ''; // for the button under the profile on screen
function hasilSendiri(s) { // without a scoring key on this device: answers only
  const no = id => +id.split('-').at(-1), ya = s.ans.filter(a => a === 0).length, tidak = s.ans.filter(a => a === 1).length;
  const teks = s.ids.map(id => soal(s, id)?.q || ''), ada = teks.some(Boolean), data = ['', 2].map(bacaSendiri).find(a => a.skor && a.l.length === s.ids.length), skor = data?.skor, vrin = skor?.s.find(x => x.k === 'VRIN')?.d, jawab = Object.fromEntries(s.ids.map((id, i) => [no(id), s.ans[i]])), semua = vrin ? [] : pasanganUlang(teks), psg = semua.filter(([a, b]) => s.ans[a] >= 0 && s.ans[b] >= 0), beda = vrin ? vrin.filter(([a, x, c, y]) => jawab[a] === x && jawab[c] === y).map(([a, , c]) => [a, c].map(n => s.ids.findIndex(id => no(id) === n))) : psg.filter(([a, b]) => s.ans[a] !== s.ans[b]), kosong = s.ids.filter((id, i) => !(s.ans[i] >= 0)).map(no), jwb = i => ['Ya', 'Tidak'][s.ans[i]];
  let deret = [0, 0]; for (let i = 0, a = 0; i < s.ans.length; i++) { if (!(s.ans[i] >= 0) || s.ans[i] !== s.ans[a]) a = i; if (s.ans[i] >= 0 && i - a + 1 > deret[0]) deret = [i - a + 1, a]; }
  const pola = [vrin ? `${beda.length} pasangan dijawab bertentangan (VRIN). Rata-rata orang sekitar 5` : !ada ? 'Konsistensi tidak dapat diperiksa karena teks pernyataannya tidak ada di perangkat ini' : !semua.length ? 'Daftar ini tidak memuat pernyataan yang diulang, jadi konsistensi tidak dapat diperiksa' : !psg.length ? 'Belum ada pasangan pernyataan berulang yang terjawab keduanya' : `${psg.length - beda.length} dari ${psg.length} pasang pernyataan yang sama atau hampir sama dijawab sama`, ya + tidak ? `${persen(ya, ya + tidak)} jawaban Anda Ya, ${persen(tidak, ya + tidak)} Tidak` : 'Belum ada jawaban', kosong.length ? `${kosong.length} pernyataan kosong: nomor ${kosong.slice(0, 40).join(', ')}${kosong.length > 40 ? ', dan seterusnya' : ''}` : 'Tidak ada pernyataan yang kosong', ...(deret[0] > 1 ? [`Jawaban sama berturut-turut paling panjang: ${deret[0]}, nomor ${no(s.ids[deret[1]])} sampai ${no(s.ids[deret[1] + deret[0] - 1])}`] : []), ...(lama(s) && ya + tidak ? [`Rata-rata ${(lama(s) / (ya + tidak)).toFixed(1).replace('.', ',')} detik per pernyataan. MMPI yang selesai dalam 60 sampai 90 menit berarti sekitar 6 sampai 10 detik`] : [])];
  const jk = ['0', '1'].indexOf(localStorage['invictus-jk']), prof = skor && jk >= 0 && profilMmpi(skor, jawab, jk), dua = skor?.e === 2;
  promptHasil = prof ? promptMmpi({ dua, prof, jk, catatan: skor.c?.[jk] || '', pola, beda: beda.map(([a, b]) => `Nomor ${no(s.ids[a])} dan ${no(s.ids[b])} ${vrin ? 'dijawab bertentangan' : 'berisi hal yang sama tetapi dijawab berbeda'}`) }) : '';
  const skala = l => `<div class="bars">${l.map(x => `<div><span>${esc(x.n)}</span><span class="prog" aria-hidden="true"><i style="transform:scaleX(${Math.max(0, Math.min(100, x.T)) / 100})"></i></span><span>${x.T}</span><small class="muted">${esc(x.a.replace(/\.?$/, '.'))} Skor mentah ${x.m}${x.banding === '-' ? '' : `, T pembanding ${x.banding}`}</small></div>`).join('')}</div>`;
  const profil = !skor ? '<section class="stack"><h2>Profil</h2><p class="muted">Kunci skor belum ada di perangkat ini. Hubungkan Sync di Settings, lalu buka lagi hasil ini</p></section>' : `<section class="stack"><h2>Profil</h2><div class="row" role="group" aria-label="Tabel T yang dipakai">${['Laki-laki', 'Perempuan'].map((x, i) => `<button class="${i === jk ? 'btn' : 'ghost'}" data-act="norma" data-id="${i}" aria-pressed="${i === jk}">${x}</button>`).join('')}</div>${!prof ? '<p class="muted">Pilih tabel norma untuk melihat skor Anda dan membuat prompt AI</p>' : `${kosong.length > 29 ? `<p><b>${kosong.length} pernyataan kosong. Dengan 30 atau lebih, hasilnya kemungkinan tidak valid</b></p>` : ''}<p class="muted">Angka di kanan adalah skor T. Rata-rata 50, dan ${dua ? '65 ke atas' : 'di atas 70'} disebut tinggi</p><h3>Skala validitas</h3>${skala(prof.filter(x => x.g === 'v'))}<h3>Skala klinis</h3>${skala(prof.filter(x => x.g === 'k'))}${prof.some(x => x.g === 'i') ? `<h3>Skala isi</h3>${skala(prof.filter(x => x.g === 'i'))}` : ''}<p class="small muted">${esc(skor.c?.[jk] || '')}</p><p class="small muted">Skor dihitung dengan kunci dan norma yang bukan berkas resmi penerbit. Ini gambaran untuk latihan, bukan diagnosis. Jika isinya terasa benar dan berat, bicarakan dengan psikolog atau dokter</p>`}</section>`;
  return `<div class="page narrow"><header>${back('history', 'History')}<h1>${esc(s.title)}</h1><p class="muted">${tgl(s.t)}</p></header>
<section class="res"><p class="big">${ya + tidak}<span class="muted"> / ${s.ids.length}</span></p><dl>${[['Ya', ya], ['Tidak', tidak], ['Kosong', s.ids.length - ya - tidak]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${prof ? '<div class="row"><button class="btn" data-act="promptmmpi">Buat prompt AI</button></div>' : ''}</section>
${profil}
<section class="stack"><h2>Pola jawaban</h2><ul class="titik">${pola.map(x => `<li>${x}</li>`).join('')}</ul>${beda.length ? `<h3>Pasangan yang dijawab ${vrin ? 'bertentangan' : 'berbeda'}</h3><ul class="nilai">${beda.map(([a, b]) => `<li><span>${[a, b].map(i => `${no(s.ids[i])}. ${esc(teks[i])} <b>${jwb(i)}</b>`).join('<br>')}</span></li>`).join('')}</ul>` : ''}<p class="small muted">Ini hanya menunjukkan seberapa cermat dan konsisten Anda menjawab. Beda pada satu atau dua pasang bisa terjadi karena salah baca atau berubah pikiran</p></section>
<section class="stack"><h2>Jawaban Anda</h2><ol class="jawab">${s.ids.map((id, i) => `<li value="${no(id)}"><b>${['Ya', 'Tidak'][s.ans[i]] || 'Kosong'}</b> ${soal(s, id) ? esc(soal(s, id).q) : '<span class="muted">Teksnya tidak ada di perangkat ini</span>'}</li>`).join('')}</ol></section>${hapusSesi(s)}</div>`;
}
function hasil(s) {
  if (s.jenis === 'sjt') return hasilSjt(s); if (s.jenis === 'pribadi') return hasilPribadi(s); if (s.jenis === 'sendiri') return hasilSendiri(s);
  const r = nilai(s), per = {}; s.ids.forEach((id, i) => { const q = soal(s, id); if (!q) return; const p = per[q.topic] ||= [0, 0]; p[1]++; if (s.ans[i] === q.k) p[0]++; });
  const bobot = s.rule && s.rule.s, salah = r.x + r.e, dijawab = r.b + r.x, dtk = lama(s), td = tandaan(s), dulu = stats(s.t).m, topik = Object.entries(per).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  const lemah = !s.jenis && topik.find(([, [b, n]]) => n > 1 && b / n < .7), nama = lemah && TOPIK[lemah[0]].toLowerCase(), fakta = [['Akurasi', dijawab ? persen(r.b, dijawab) : 'Belum ada'], ['Benar', r.b], ['Salah', r.x], ['Kosong', r.e], ...(bobot ? [['Nilai', `${String(r.poin).replace('-', '−')} dari ${r.n * s.rule.b}`]] : []), ...(dtk ? [['Waktu', mmss(dtk)], ...(dijawab ? [['Per soal', `${Math.round(dtk / dijawab)} detik`]] : [])] : [])];
  return `<div class="page narrow"><header>${back('history', 'History')}<h1>${esc(s.title)}</h1><p class="muted">${tgl(s.t)}${s.sec && !s.fin ? '. Waktu habis, jawaban yang sudah diisi tetap dinilai' : ''}${r.h ? `. ${r.h} soal tidak ada di perangkat ini dan tidak dinilai` : ''}</p></header>
<section class="res"><p class="big">${r.b}<span class="muted"> / ${r.n}</span></p><dl>${fakta.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
<section class="stack"><h2>${salah ? 'Langkah berikutnya' : 'Semua benar'}</h2><p class="muted">${lemah ? `Yang paling perlu dilatih dari sesi ini adalah ${nama}, ${lemah[1][0]} dari ${lemah[1][1]} benar` : s.jenis ? 'Baca seluruh kalimat dahulu, lalu cocokkan dengan faktanya' : salah ? 'Tidak ada topik di bawah 70%. Ulangi soal yang belum benar' : 'Lanjutkan ke topik lain atau simulasi yang lebih panjang'}</p>
<div class="row">${salah ? '<button class="btn" data-act="ulangsesi">Ulangi yang salah</button>' : '<a class="btn" href="#practice">Latihan lain</a>'}${lemah ? `<button class="ghost" data-act="cepat" data-t="${lemah[0]}">Latih ${nama}</button><a class="ghost" href="#lessons-${lemah[0]}">Baca materinya</a>` : ''}${s.jenis ? `<button class="ghost" data-act="psi" data-id="${s.jenis}">10 soal baru</button>` : '<a class="ghost" href="#prompt">Buat prompt</a>'}</div></section>
${s.jenis ? '' : `<section class="stack"><h2>Hasil per topik</h2><div class="bars">${topik.map(([t, [b, n]]) => { const d = dulu[t], k = Math.min(20, d.n); return `<div><span>${TOPIK[t]}</span><span class="prog" aria-hidden="true"><i style="transform:scaleX(${b / n})"></i></span><span>${b}/${n}</span>${k >= 5 ? `<small class="muted">${persen(b, n)} benar, sebelum sesi ini ${persen(d.ok, k)} dari ${k} jawaban</small>` : ''}</div>`; }).join('')}</div></section>`}
<section id="bahasan" data-s="${saring}"><h2>Pembahasan</h2>${salah && r.b || td.length ? radio('saring', [['semua', `Semua ${s.ids.length}`], ...(salah ? [['salah', `Belum benar ${salah}`]] : []), ...(td.length ? [['tanda', `Ditandai ${td.length}`]] : [])], saring) : ''}${s.ids.map((id, i) => { const q = soal(s, id), a = s.ans[i]; if (!q) return ''; const ok = a === q.k, t = td.includes(i); return `<details class="${ok ? 'ok' : ''}${t ? ' tanda' : ''}"><summary><span class="${ok ? 'good' : a < 0 ? 'muted' : 'bad'}">${ic(ok ? 'check' : a < 0 ? 'kosong' : 'x')}<span class="vh">${ok ? 'Benar' : a < 0 ? 'Kosong' : 'Salah'}</span></span><span class="t">${i + 1}. ${rich(q.q)}</span>${t ? `<span class="muted">${ic('flag')}<span class="vh">Ditandai</span></span>` : ''}</summary><div class="d">${q.p ? `<div class="read small">${rich(q.p)}</div>` : ''}${tabel(q)}${!ok ? `<p class="${a < 0 ? 'muted' : 'bad'}">${a < 0 ? 'Tidak dijawab' : `Jawaban Anda: ${HURUF[a]}. <span>${rich(q.o[a])}</span>`}</p>` : ''}<p class="good">Jawaban benar: ${HURUF[q.k]}. <span>${rich(q.o[q.k])}</span></p><p class="wrap">${rich(q.x)}</p><p class="small muted">${sumber(q)}</p></div></details>`; }).join('')}</section>
<div class="row"><button class="ghost bahaya" data-act="buang" data-id="${s.id}">Hapus sesi</button></div></div>`;
}

let saring = 'semua'; // which explanations are shown
let lastHash = null;
function render(same) {
  // close every mock test whose time is up. Not as "changed now": an old copy must not look newer than the one you worked on
  for (const x of [...sess.values()]) if (!x.done && x.sec && !sisaDetik(x)) { x.done = true; save(x, 0); }
  if (hash() !== lastHash) saring = 'semua';
  const f = document.activeElement, kunci = !main.contains(f) ? '' : f.id ? '#' + CSS.escape(f.id) : f.dataset.act ? `[data-act="${f.dataset.act}"]` + (f.dataset.i ? `[data-i="${f.dataset.i}"]` : '') : ''; // a redraw must not lose the place of the keyboard
  const s = cur(), y = main.scrollTop, open = [...document.querySelectorAll('details')].map(d => d.open);
  try { main.innerHTML = (Object.hasOwn(V, page()) ? V[page()] : V.home)(); if (page() === 'practice') formUi(); if (page() === 'prompt') { promptUi(); if (F.reply) hitung(); } }
  catch (e) { console.error(e); main.innerHTML = `<div class="page narrow"><header><h1>Halaman ini tidak dapat ditampilkan</h1><p class="muted">Ada data yang rusak. Halaman lain tetap dapat dipakai</p></header><div class="row"><a class="btn" href="#practice">Practice</a><a class="ghost" href="#settings">Settings</a></div></div>`; }
  document.body.classList.toggle('quiz', !!(s && !s.done)); if (s && !s.done && jam.id !== s.id) jam = { id: s.id, t: Date.now() };
  document.title = `${$('#main h1')?.firstChild.textContent || 'TPA'} | Invictus`;
  for (const a of document.querySelectorAll('[data-nav]')) (a.dataset.nav === page() || (page() === 'session' && a.dataset.nav === 'history')) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (same) { main.scrollTop = y; document.querySelectorAll('details').forEach((d, i) => d.open = !!open[i]); } else main.scrollTop = 0;
  if (hash() !== lastHash) { if (lastHash !== null) main.focus({ preventScroll: true }); lastHash = hash(); }
  else if (!$('#dlg').open && document.activeElement === document.body && f !== document.body) ((same && kunci && $(kunci)) || main).focus({ preventScroll: true });
  showSync();
}
function formUi() {
  for (const e of document.querySelectorAll('[name=topic]')) { const off = F.src === 'auto' && e.value && !TOPIK_GEN.includes(e.value); e.disabled = off; if (off && e.checked) { F.topic = ''; $('#topic-all').checked = true; } }
  $('#note').hidden = F.src !== 'auto';
}
let atur = false; // on a phone the choices of the prompt are folded: the defaults are good, and copying comes first
function promptUi() {
  if (page() !== 'prompt') return; promptBaru();
  const w = stats().wrong.filter(x => hasilPrompt.rows.some(r => r.t === x.q.topic)).length, n = hasilPrompt.rows.length;
  $('#out').value = hasilPrompt.text; $('#size').textContent = `${n} soal, ${hasilPrompt.text.split(/\s+/).length} kata`;
  $('#ringkas').textContent = `${F.kind === 'quiz' ? 'Kuis' : SIM.find(x => x.id === F.kind)?.nama}, ${n} soal${F.kind !== 'quiz' ? '' : F.topics.length ? ', ' + F.topics.map(t => TOPIK[t].toLowerCase()).join(', ') : ', semua topik'}. Kesulitan: ${{ auto: 'sesuai hasil Anda', mudah: 'mudah', sedang: 'sedang', sulit: 'sulit' }[F.level]}`;
  $('#quizonly').hidden = F.kind !== 'quiz'; $('#tnote').textContent = F.topics.length ? 'Topik yang lebih lemah mendapat lebih banyak soal' : 'Belum dipilih: semua topik, lebih banyak di topik yang lemah';
  $('#mnote').textContent = w ? `Menyertakan paling banyak 6 dari ${w} soal yang masih salah, supaya AI menguji kekeliruan yang sama` : 'Belum ada soal yang salah di topik ini';
  $('#here').hidden = !sample; $('#ask').disabled = !!ctl || n > SUM; $('#stop').hidden = !ctl;
}
// the safe choice has the focus, so a stray Enter neither hands in a test nor deletes anything
function tanya(judul, isi, tombol, batal = 'Batal') { const d = $('#dlg'); d.innerHTML = `<div class="in"><h2 id="dlgt">${judul}</h2>${isi}<div class="row">${tombol}<button class="ghost" data-act="tutup">${batal}</button></div></div>`; if (!d.open) d.showModal(); (d.querySelector('[aria-current]') || d.querySelector('[data-act=tutup]')).focus(); }

$('#dlg').addEventListener('click', e => { const d = e.currentTarget, r = d.getBoundingClientRect(); if (e.target.closest('a[href^="#"]') || e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close(); }); // a tap outside closes it, the same as Batal
let dijawab = 0; // a double Enter must not skip the explanation
const ACT = {
  psi({ id }) {
    if (['sjt', 'negatif'].includes(id)) return mulaiPsi(id);
    id === 'sjtsim' ? tanya('Simulasi SJT', `<p class="muted">${SJT_SIM} situasi dalam ${SJT_MENIT} menit. Waktu terus berjalan walaupun aplikasi ditutup</p>`, '<button class="btn" data-act="psigo" data-id="sjtsim">Mulai simulasi</button>')
      : tanya('Inventori kepribadian', '<p class="muted">Ini bukan MMPI dan bukan alat diagnosis. Jawab sesuai keadaan Anda sekarang. Tidak ada jawaban benar atau salah, dan tidak ada batas waktu</p><p class="muted">Jika sinkronisasi menyala, jawabannya ikut tersimpan di repositori pribadi Anda</p>', '<button class="btn" data-act="psigo" data-id="pribadi">Mulai</button>');
  },
  async mmpi({ id }) { // goes on with an unfinished test, else starts one. Only the first time asks for the statements
    const s = [...sess.values()].filter(s => s.jenis === 'sendiri' && !s.done && (s.title === 'Tes MMPI-2') === (id === '2') && s.ids.every(id => byId[id])).sort((a, b) => b.t - a.t)[0];
    if (s) return location.hash = 'session-' + s.id;
    const e = id === '2' ? 2 : '', judul = e ? 'Tes MMPI-2' : 'Tes MMPI'; let salah = '';
    if (!(e ? DUA : SENDIRI).length && cfg.token && !localStorage['invictus-sendiri' + e]) { const h = location.hash, d = $('#dlg'); tanya(judul, '<p class="muted" id="muat" role="status">Memuat soal…</p>', ''); try { await muatMmpi('', e); } catch (x) { salah = x.message || 'Tidak ada koneksi'; /* no such file, or offline: paste instead */ } if (!d.open || !$('#muat') || location.hash !== h) return; d.close(); }
    if (e) return DUA.length ? mulaiPsi('mmpi2') : tanya(judul, `<p class="muted">${cfg.token ? 'Soal MMPI-2 belum bisa dimuat dari repositori pribadi Anda. Periksa koneksi, lalu coba lagi' + (salah ? `</p><p class="small muted">${esc(salah)}` : '') : 'Soal MMPI-2 tersimpan di repositori pribadi Anda. Hubungkan Sync di Settings pada perangkat ini, lalu buka lagi tes ini. Atau, jika Anda diberi file MMPI, buka di sini'}</p><p class="err" id="terr" role="alert"></p>`, '<a class="btn" href="#settings">Buka Settings</a>' + PILIH_FILE, 'Tutup');
    SENDIRI.length ? mulaiPsi('sendiri') : ACT.tempelpsi();
  },
  norma(d) { localStorage['invictus-jk'] = d.id; render(true); },
  promptmmpi() { tanya('Prompt analisis MMPI', `<p class="muted">Salin, lalu tempel ke Claude, ChatGPT, atau Gemini. Isinya skor dan pola jawaban Anda, tanpa nama dan tanpa teks pernyataan</p><label class="vh" for="out">Prompt analisis</label><textarea id="out" readonly>${esc(promptHasil)}</textarea><p class="small muted" id="cst" role="status"></p>`, `<button class="btn" data-act="salin">Salin prompt</button>${navigator.share ? '<button class="ghost" data-act="bagikan">Bagikan</button>' : ''}`, 'Tutup'); },
  tempelpsi() { tanya('Tes MMPI', '<p class="muted">' + (cfg.token ? '' : 'Jika Anda sudah menyimpan soal di repositori pribadi, hubungkan Sync di Settings dan soalnya dimuat sendiri. Jika Anda diberi file MMPI, buka file itu. Atau tempel di sini: ') + 'Buka PDF soal Anda, pilih semua teks, salin, lalu tempel. Cukup sekali. Teks yang ditempel hanya disimpan di perangkat ini. Jika sinkronisasi menyala, hanya nomor dan jawaban yang ikut tersimpan di repositori pribadi Anda</p><label class="vh" for="tempelan">Daftar pernyataan bernomor</label><textarea id="tempelan" placeholder="1. Pernyataan pertama"></textarea><p class="err" id="terr" role="alert"></p>', '<button class="btn" data-act="simpanpsi">Mulai tes</button>' + (SENDIRI.length ? '' : PILIH_FILE) + (SENDIRI.length ? '<button class="ghost bahaya" data-act="lupakan">Hapus pernyataan</button>' : '')); },
  bukammpi() { $('#filemmpi').click(); },
  simpanpsi() {
    const l = bacaPernyataan($('#tempelan').value); if (l.length < 2) return $('#terr').textContent = 'Tidak ada daftar bernomor di teks ini. Setiap pernyataan perlu diawali nomor, misalnya 1.';
    try { localStorage['invictus-sendiri'] = JSON.stringify(l); } catch { return $('#terr').textContent = 'Penyimpanan perangkat ini penuh'; }
    muatSendiri(); $('#dlg').close(); mulaiPsi('sendiri');
  },
  lupakan() { for (const q of SENDIRI) delete byId[q.id]; localStorage['invictus-sendiri'] = '[]'; localStorage.removeItem('invictus-acuan'); SENDIRI = []; $('#dlg').close(); render(true); },
  psigo({ id }) { $('#dlg').close(); mulaiPsi(id); },
  cepat({ t }) { let l = ambil(t, 10, stats().seen); if (!l.length) l = buatSet(10, i => t || TOPIK_GEN[i % TOPIK_GEN.length]); mulai({ title: t ? TOPIK[t] : 'Latihan campuran' }, l); },
  ulang() { mulai({ title: 'Ulangi yang salah' }, SH(stats().wrong.map(x => x.q)).slice(0, 20)); },
  ulangsesi() { const s = cur(); mulai({ title: 'Ulangi yang salah', ...(s.jenis ? { jenis: s.jenis } : {}) }, s.ids.filter((id, i) => soal(s, id) && s.ans[i] !== soal(s, id).k).map(id => soal(s, id))); },
  buatdari({ t }) { F.kind = 'quiz'; F.topics = [t]; simpanF(); location.hash = 'prompt'; },
  buang({ id }) { tanya('Hapus sesi ini?', '<p class="muted">Jawabannya ikut terhapus di semua perangkat</p>', `<button class="btn bahaya" data-act="hapus" data-id="${id}">Hapus sesi</button>`); },
  lagi() { baris += 200; render(true); },
  hapus({ id }) { $('#dlg').close(); drop(id); if (web) nanti(1500); if (page() === 'session') location.hash = 'history'; else render(); },
  tutup() { $('#dlg').close(); },
  stop() { ctl?.abort(); },
  tanya() { if (sample && !ctl) tanyaClaude(); },
  async salin() {
    const o = $('#out'), st = $('#cst');
    try { await navigator.clipboard.writeText(o.value); } catch { o.focus(); o.select(); if (!document.execCommand('copy')) { st.textContent = 'Gagal menyalin. Pilih teks di atas lalu salin'; return; } }
    st.textContent = 'Tersalin. Tempel ke Claude, ChatGPT, atau Gemini' + (page() === 'prompt' ? ', lalu kembali dengan balasannya' : '');
  },
  bagikan() { navigator.share({ text: $('#out').value }).catch(() => {}); },
  variasi() { F.seed++; simpanF(); promptUi(); $('#cst').textContent = 'Jenis soal sudah diacak ulang'; },
  async tempel() { try { const t = await navigator.clipboard.readText(); if (page() !== 'prompt') return; $('#reply').value = F.reply = (F.reply ? F.reply + '\n' : '') + t; simpanF(); hitung(); } catch { if (page() !== 'prompt') return; $('#reply').focus(); $('#rst').textContent = 'Tekan lama di kotak, lalu pilih Tempel'; } },
  setuju({ i }) { const q = bacaBalasan(F.reply, F.setuju).tunda[+i]?.q; if (!q) return; F.setuju.push(q.q); simpanF(); hitung(); $('#rst').scrollIntoView({ block: 'nearest' }); },
  pakai() { mulaiAI($('#reply').value); },
  sync() { // answers, and a look for a newer version
    sw?.update().catch(() => {});
    if (web) { if (cfg.token) return cloud(); $('#dlg').close(); location.hash = 'settings'; return; }
    if (col) flush(); else if (syncState === 'err') { syncState = 'wait'; showSync(); connect(); }
  },
  log() {
    const d = $('#dlg'); d.innerHTML = `<div class="in" lang="en"><h2 id="dlgt">Update log</h2><div class="logs" tabindex="0">${RILIS.map(([v, t, l]) => `<section><h3>Version ${v}<span class="muted small">${t}</span></h3><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>
<p class="muted small sync" role="status"></p><div class="row"><button class="btn baru" data-act="muat" hidden>Update</button><button class="btn" data-act="sync"><svg class="i putar" aria-hidden="true"><use href="#i-sync"/></svg>Sync</button><button class="ghost" data-act="tutup">Close</button></div></div>`;
    showSync(); if (!d.open) d.showModal();
  },
  muat() { location.reload(); },
  async cadang() {
    const nama = `invictus-backup-${new Date().toLocaleDateString('sv')}.json`, f = new File([JSON.stringify({ invictus: [...sess.values()] })], nama, { type: 'application/json' });
    if (navigator.maxTouchPoints && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') $('#bst').textContent = 'The backup was not saved. Try again'; return; } } // a Home Screen app on iOS cannot download
    else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: nama }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    if (page() === 'settings') $('#bst').textContent = `Backup made: ${sess.size} sessions`;
  },
  pulih() { $('#berkas').click(); },
  putus() { tanya('Disconnect this device?', '<p class="muted">Your answers stay here and in the repository</p>', '<button class="btn bahaya" data-act="putusya">Disconnect</button>', 'Cancel'); },
  putusya() { $('#dlg').close(); cfg = { repo: '', token: '', last: 0 }; clearTimeout(timer); timer = 0; write('invictus-cloud', cfg); syncErr = ''; sha = ''; keep(); render(); },
  sim({ id }) { const x = SIM.find(x => x.id === id); tanya(x.nama, `<p class="muted">${x.n} soal dalam ${x.min} menit. Waktu terus berjalan walaupun aplikasi ditutup</p>`, `<button class="btn" data-act="simgo" data-id="${id}">Mulai simulasi</button>`); },
  simgo({ id }) { $('#dlg').close(); mulaiSim(SIM.find(x => x.id === id)); },
  jawab({ i }) {
    const s = cur(); if (!s || s.done) return; i = +i; const sim = s.mode === 'simulasi';
    if (!sim && s.ans[s.i] >= 0) return;
    s.ans[s.i] = sim && s.ans[s.i] === i ? -1 : i; catat(s); save(s); render(true);
    if (['pribadi', 'sendiri'].includes(s.jenis) && s.ans[s.i] >= 0 && s.i < s.ids.length - 1) return pindah(s, s.i + 1); // fast, as on paper. Sebelumnya goes back
    if (sim) document.querySelector(`.opt[data-i="${i}"]`)?.focus({ preventScroll: true });
    else { umumkan(`${$('.fb b')?.textContent}. ${$('#bahas')?.textContent}`); dijawab = Date.now(); $('.fb')?.scrollIntoView({ block: 'nearest' }); $('.fb')?.focus({ preventScroll: true }); }
  },
  isi() { main.focus(); },
  atur() { atur = !atur; $('.split').classList.toggle('tutup', !atur); $('[data-act=atur]').setAttribute('aria-expanded', atur); },
  tandai() { const s = cur(), t = tandaan(s); s.tandai = t.includes(s.i) ? t.filter(i => i !== s.i) : [...t, s.i]; save(s); render(true); $('.tandai')?.focus({ preventScroll: true }); },
  geser({ d }) { pindah(cur(), cur().i + +d); },
  ke({ i }) { $('#dlg').close(); pindah(cur(), +i); },
  lanjut() { const s = cur(); if (s.ans[s.i] < 0 && soal(s, s.ids[s.i])) return; if (s.i < s.ids.length - 1) return pindah(s, s.i + 1); catat(s); s.done = true; save(s); render(); if (web) nanti(1500); },
  daftar() { const s = cur(), t = tandaan(s); tanya('Daftar soal', `<p class="muted small">Yang gelap sudah dijawab. Bendera berarti ditandai</p><div class="nums">${s.ids.map((_, i) => `<button data-act="ke" data-i="${i}" class="${s.ans[i] >= 0 ? 'a' : ''}" aria-label="Soal ${i + 1}, ${s.ans[i] >= 0 ? 'terjawab' : 'belum dijawab'}${t.includes(i) ? ', ditandai' : ''}"${i === s.i ? ' aria-current="true"' : ''}>${i + 1}${t.includes(i) ? ic('flag') : ''}</button>`).join('')}</div>`, '<button class="ghost" data-act="selesai">Selesaikan</button>', 'Kembali ke soal'); },
  selesai() {
    const s = cur(), t = tandaan(s), e = s.ans.filter(a => a < 0).length, k = s.ans.indexOf(-1);
    tanya(s.sec ? 'Selesaikan simulasi?' : 'Selesaikan inventori?', `<dl class="cek"><div><dt>Dijawab</dt><dd>${s.ids.length - e} dari ${s.ids.length}</dd></div><div><dt>Kosong</dt><dd>${e}</dd></div><div><dt>Ditandai</dt><dd>${t.length}</dd></div>${s.sec ? `<div><dt>Sisa waktu</dt><dd>${mmss(sisaDetik(s))}</dd></div>` : ''}</dl><p class="muted">Setelah dikumpulkan, jawaban tidak dapat diubah</p>`,
      `${e ? `<button class="btn" data-act="ke" data-i="${k}">Buka yang kosong</button>` : ''}<button class="${e ? 'ghost' : 'btn'}" data-act="akhiri">Kumpulkan</button>${!e && t.length ? `<button class="ghost" data-act="ke" data-i="${Math.min(...t)}">Buka yang ditandai</button>` : ''}`, 'Kembali ke soal');
  },
  akhiri() { $('#dlg').close(); const s = cur(); s.done = s.fin = true; save(s); render(); if (web) nanti(1500); },
};
function pindah(s, i) { if (i < 0 || i >= s.ids.length) return; s.i = i; catat(s); save(s); render(); $('#q')?.focus({ preventScroll: true }); }
function hitung(kosong = '') { // what the checks found in the pasted reply
  const { list, tunda, tolak, rusak } = bacaBalasan(F.reply, F.setuju), ada = list.length + tunda.length + tolak.length + rusak, n = k => list.filter(q => q.st === k).length;
  $('#rst').textContent = !ada ? kosong : [`${list.length} soal siap${n('ok') ? ` (${n('ok')} terverifikasi)` : ''}`, tunda.length && `${tunda.length} perlu Anda tinjau`, tolak.length && `${tolak.length} ditolak`, rusak && `${rusak} tidak terbaca`].filter(Boolean).join(', ');
  const kotak = (q, sebab, isi = '') => `<details><summary><span class="t">${rich(q)}</span></summary><div class="d"><p class="bad">${sebab.map(x => rich(x)).join('<br>')}</p>${isi}</div></details>`;
  $('#cek').innerHTML = (tunda.length ? `<h3>Perlu ditinjau</h3><p class="small muted">Tidak masuk kuis sebelum Anda setujui. Membukanya memperlihatkan jawabannya</p>${tunda.map(({ q, sebab }, i) => kotak(q.q, sebab, `<p class="wrap">${rich(q.q)}</p><ul>${q.o.map((o, k) => `<li${k === q.k ? ' class="good"' : ''}>${rich(o)}</li>`).join('')}</ul><p class="muted wrap">${rich(q.x)}</p><div class="row"><button class="ghost" data-act="setuju" data-i="${i}">Sudah saya periksa, pakai</button></div>`)).join('')}` : '') + (tolak.length ? `<h3>Ditolak</h3>${tolak.map(t => kotak(t.q, t.sebab)).join('')}` : '');
}

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset); });
document.addEventListener('input', e => {
  const t = e.target; if (t.name === 'saring') return $('#bahasan').dataset.s = saring = t.value;
  if (!t.name || !t.closest('#f, #p, #main')) return;
  if (t.name === 'topics') F.topics = [...document.querySelectorAll('[name=topics]:checked')].map(x => x.value);
  else F[t.name] = t.type === 'checkbox' ? t.checked : t.value;
  simpanF(); if (t.name === 'theme') tema(); if (t.name === 'latih') $('.latih').dataset.latih = t.value;
  if (t.name === 'src') formUi(); else if (t.name === 'reply') hitung(); else if (t.closest('#p')) { promptUi(); $('#cst').textContent = ''; }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'filemmpi' && t.files[0]) {
    const f = t.files[0]; t.value = ''; try { bukaMmpi(await f.text()); } catch (x) { const k = $('#terr'); if (k) k.textContent = x.message; return; }
    return tanya('File MMPI terbuka', '<p class="muted">Tes ini tersimpan di perangkat ini dan selalu ada di Home. Jawaban Anda tidak dikirim ke pemberi file</p>', [[SENDIRI, 'sendiri', 'MMPI'], [DUA, 'mmpi2', 'MMPI-2']].filter(x => x[0].length).map(([, id, n]) => `<button class="btn" data-act="psigo" data-id="${id}">Mulai Tes ${n}</button>`).join(''), 'Nanti');
  }
  const f = t.id === 'berkas' && t.files[0]; if (!f) return; t.value = ''; let m;
  try { const [n, buruk] = pulihkan(await f.text()); m = (n ? `${n} sessions restored` : 'Nothing new in this backup') + (buruk ? `. ${buruk} damaged sessions left out` : ''); if (page() === 'settings') render(true); } catch (x) { m = x.message; }
  if (page() === 'settings') $('#bst').textContent = m;
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const n = +F.n, t = F.topic;
  if (e.target.id === 'c') {
    const c = { repo: $('#repo').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, ''), token: $('#token').value.trim(), last: 0 }, err = $('#cerr');
    if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) return err.textContent = 'Write the repository as name/repository';
    if (!c.token.startsWith('github_pat_')) return err.textContent = 'Use a fine-grained token. It starts with github_pat_';
    err.textContent = '';
    try { await cekRepo(c); } catch (x) { return err.textContent = x.message; }
    cfg = c; sha = ''; bankSha = ''; write('invictus-cloud', cfg); syncState = 'wait'; render(); await cloud(); return page() === 'settings' && render();
  }
  if (e.target.id !== 'f') return;
  if (F.src === 'bank') return mulai({ title: t ? TOPIK[t] : 'Latihan campuran' }, ambil(t, n, stats().seen));
  mulai({ title: `Soal otomatis, ${t ? TOPIK[t].toLowerCase() : 'campuran'}` }, buatSet(n, i => t || TOPIK_GEN[i % TOPIK_GEN.length]));
});
document.addEventListener('keydown', e => {
  if (e.repeat && ['Enter', ' '].includes(e.key) && !e.target.closest('textarea,input')) return e.preventDefault(); // a held key is one press
  if (hentikan) { if (['Enter', 'Escape', ' '].includes(e.key)) { e.preventDefault(); hentikan(); } return; }
  const s = cur(); if (!s || s.done || $('#dlg').open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest('button,a,input') && !e.target.closest('.opts,.tandai')) return; // letters answer only from the question itself
  const i = 'abcde'.indexOf(e.key.toLowerCase()); if (e.key.length === 1 && i >= 0) { const b = document.querySelectorAll('.opt')[i]; if (b && !b.disabled) b.click(); return; }
  if (e.key.toLowerCase() === 't' && s.mode === 'simulasi') return ACT.tandai();
  if (e.key === 'ArrowRight' && s.mode === 'simulasi') pindah(s, s.i + 1);
  if (e.key === 'ArrowLeft' && s.mode === 'simulasi') pindah(s, s.i - 1);
  if (e.key === 'Enter' && Date.now() - dijawab > 300 && s.mode !== 'simulasi' && !e.target.closest('button,a')) ACT.lanjut();
});
addEventListener('hashchange', () => render());
setInterval(showSync, 6e4); // "Synced 5 min ago"
setInterval(() => { const s = cur(); if (!s || s.done || !s.sec) return; const d = sisaDetik(s), t = $('#time'); if (!d) { $('#dlg').close(); render(); main.focus({ preventScroll: true }); return umumkan('Waktu habis. Ini hasil simulasi Anda'); } if (t) { t.textContent = mmss(d); t.classList.toggle('low', d < 300); if (d === 300 || d === 60) umumkan(`Sisa waktu ${d / 60} menit`); } }, 1000);

const akar = document.documentElement, asal = akar.dataset.theme; // the Claude app sets its own theme
function tema() {
  const v = F.theme === 'auto' ? asal : F.theme; if (v) akar.dataset.theme = v; else delete akar.dataset.theme;
  document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => m.content = ['#f3eee4', '#101114'][v ? +(v === 'dark') : i]);
}

/* ---------- Opening ---------- */
let hentikan = null;
// Zoom is free, except during the opening: a page that opens enlarged would push the logo out of the middle
const zoom = bebas => $('meta[name=viewport]').content = `width=device-width, initial-scale=1, ${bebas ? '' : 'maximum-scale=1, '}viewport-fit=cover`;
function intro() { // every time the app is opened, also with reduced motion: asked for by the owner. A tap ends it
  hentikan?.(); const el = $('#intro'), vv = window.visualViewport; let done = false, W = 0, sejak = 0, jam = 0; const awal = performance.now();
  if (!el.firstChild) el.innerHTML = lapisanIntro($('#word path').getAttribute('d'));
  let bebas; layar = new Promise(r => bebas = r);
  const end = () => { if (done) return; done = true; hentikan = null; clearTimeout(jam); el.classList.add('out'); setTimeout(() => { if (!hentikan) { el.hidden = true; zoom(true); } bebas(); }, 260); };
  // An iPad opens the app upright and turns it. Until 0.5 s after the last size change Safari shows the page stretched by new width / old
  // width (1.44), which puts the logo at the bottom right, and the page cannot see that (WebKit: _updateLiveResizeTransform). So wait it out.
  const tenang = navigator.maxTouchPoints && Math.min(screen.width, screen.height) >= 700 ? 1000 : 200;
  const siaga = now => {
    if (done) return; const w = innerWidth + innerHeight * 1e4 + (vv?.scale || 1);
    if (w !== W || (vv && Math.abs(vv.scale - 1) > .01)) { W = w; sejak = now; }
    if (now - sejak < tenang && now - awal < tenang + 1300) return requestAnimationFrame(siaga);
    el.className = 'main'; jam = setTimeout(end, INTRO_MS);
  };
  zoom(false); hentikan = end; el.className = ''; el.hidden = false; el.onclick = end; requestAnimationFrame(siaga);
}
// A Home Screen app usually comes back from the background without loading again. That counts as opening it, but a short trip to copy a reply does not.
let pergi = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) pergi = Date.now(); else if (pergi && Date.now() - pergi > 3e5 && F.intro && !document.body.classList.contains('quiz')) intro(); });

async function pasang() { // the install button exists only in the Claude app for Mac
  const d = await window.claude?.use?.('desktop'); if (!d) return;
  if (d.app?.dock) {
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), x = c.getContext('2d'), m = $('#mark path').getAttribute('d');
    x.fillStyle = '#101114'; x.fillRect(0, 0, 256, 256); x.scale(.25, .25); x.translate(71.68, 112.19); x.scale(.88064, .88064); x.fillStyle = '#b99a62'; x.fill(new Path2D(m));
    d.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {});
  }
  if (await d.install?.state() === 'available') { const b = $('#install'); b.hidden = false; b.onclick = () => d.install.request().then(r => { if (r === 'installed') b.hidden = true; }, () => {}); }
}
async function start(d) {
  if (d?.F) Object.assign(F, d.F); tema();
  muatSendiri(); // also without a question bank
  const b = read('invictus-bank', null); // the public site ships no bank: it comes from the private repository
  if (web) { await bukaGudang(); if (Array.isArray(b?.q)) { bankSha = b.sha; pakaiBank(b.q); } }
  else try { pakaiBank(await (await fetch('bank.json')).json()); } catch { /* automatic questions and prompts still work */ }
  render(); if (F.intro) intro(); else { $('#intro').hidden = true; zoom(true); }
  connect(); pasang().catch(() => {}); if (web && sess.size) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear the answers when space runs low
  if (web) { const n = navigator.serviceWorker; if (n?.controller) n.addEventListener('controllerchange', () => { siap = true; showSync(); });
    layar.then(() => n?.register('sw.js')).then(r => sw = r).catch(() => {}); return; }
  sample = await window.claude?.use?.('sample') || null; promptUi();
}
window.claude?.hot?.snapshot(() => ({ F }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
