// Question checker. Only arithmetic and rules, no AI and no network: it recalculates the answer from the question text itself.
// Rule for all of it: a question that is not understood completely is never called right or wrong, only "not verified".
/* ---------- Numbers and expressions: Indonesian notation (1.250 and 0,5), x^{2}, [[a|b]], √, %, x : y ---------- */
const HURUF_VAR = /^[a-zA-Z]$/, SATUAN = /\s*(km\/jam|m\/detik|km|cm|kg|gram|liter|jam|menit|detik|hari|minggu|bulan|tahun|orang|buah|kali|siswa|halaman|butir|m|g)(\^\{[23]\})?\.?$/i;
const siap = s => String(s).replace(/[−–—]/g, '-').replace(/[×·✕]/g, '*').replace(/÷/g, '/').replace(/²/g, '^{2}').replace(/³/g, '^{3}')
  .replace(/(\d*)([½¼¾⅓⅔⅛])/g, (_, n, f) => { const [a, b] = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4], '⅓': [1, 3], '⅔': [2, 3], '⅛': [1, 8] }[f]; return n ? `(${n}+${a}/${b})` : `(${a}/${b})`; }).replace(/Rp\.?\s?(?=\d)/g, '');
function rumus(teks) { // text -> {f(env), v: names of its variables, op: number of operations} or null when it is not a plain expression
  const s = siap(teks).trim(), v = new Set(); let i = 0, op = 0; const gagal = () => { throw 0; }, sp = () => { while (s[i] === ' ') i++; };
  const kena = t => { sp(); if (!s.startsWith(t, i)) return false; i += t.length; return true; }, mulai = () => { sp(); return i < s.length && /[\d(√[a-zA-Z]/.test(s[i]); };
  function dasar() {
    sp(); let m, r;
    if (kena('[[')) { const a = jumlah(); kena('|') || gagal(); const b = jumlah(); kena(']]') || gagal(); op++; r = e => a(e) / b(e); }
    else if (kena('(')) { r = jumlah(); kena(')') || gagal(); }
    else if (kena('√')) { const a = dasar(); op++; r = e => Math.sqrt(a(e)); return r; }
    else if ((m = /^(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?(?![.,]?\d)/.exec(s.slice(i)))) { i += m[0].length; const n = +(m[1].replace(/\./g, '') + (m[2] || '').replace(',', '.')); if (kena('%')) return () => n / 100; r = () => n; }
    else if ((m = /^[a-zA-Z]+/.exec(s.slice(i)))) { if (m[0].length > 2 || /^(km|kg|cm|mm|ke|di|jt|rb|ml|dm|ia|an)$/i.test(m[0])) gagal(); const n = s[i++]; v.add(n); r = e => e[n]; }
    else gagal();
    if (s.startsWith('^{', i)) { i += 2; const a = r, b = jumlah(); kena('}') || gagal(); op++; r = e => Math.pow(a(e), b(e)); }
    return r;
  }
  function kali() {
    let a = minus(), bagi = false;
    for (;;) {
      if (kena('*')) { const x = a, y = minus(); op++; a = e => x(e) * y(e); bagi = false; }
      else if (kena('/') || kena(':')) { const x = a, y = minus(); op++; a = e => x(e) / y(e); bagi = true; }
      else if (mulai()) { if (bagi || /\d/.test(s[i])) gagal(); const x = a, y = dasar(); op++; a = e => x(e) * y(e); } // 6 : 2(1 + 2) can be read in two ways
      else return a;
    }
  }
  function minus() { if (kena('-')) { const a = minus(); return e => -a(e); } if (kena('+')) return minus(); return dasar(); }
  function jumlah() { let a = kali(); for (;;) { if (kena('+')) { const x = a, y = kali(); op++; a = e => x(e) + y(e); } else if (kena('-')) { const x = a, y = kali(); op++; a = e => x(e) - y(e); } else return a; } }
  try { const f = jumlah(); sp(); if (i < s.length) return null; return { f, v, op }; } catch { return null; }
}
const hitungNilai = t => { const r = rumus(t); if (!r || r.v.size) return NaN; const x = r.f({}); return Math.abs(x) < 1e15 ? x : NaN; };
const dekat = (a, b, t = 1e-9) => Math.abs(a - b) <= t * Math.max(1, Math.abs(a), Math.abs(b));
function nilaiOpsi(t) { // {n, satuan}; a ratio of three or more numbers is not one number
  let s = String(t).trim().replace(/[.;]$/, ''); if ((s.match(/ : /g) || []).length > 1) return { n: NaN, satuan: '' };
  const m = SATUAN.exec(s), a = m && /\d|\]\]|\}/.test(s.slice(0, m.index)) ? s.slice(0, m.index) : s; const n = hitungNilai(a); return { n, satuan: isNaN(n) || a === s ? '' : (m[1] + (m[2] || '')).toLowerCase() };
}
const angkaDi = t => (siap(t).match(/(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?/g) || []).map(x => +x.replace(/\./g, '').replace(',', '.'));
const polos = t => siap(t).toLowerCase().replace(/[.;!?"'“”]+/g, '').replace(/\s+/g, ' ').trim();
function samaOpsi(a, b) {
  if (polos(a) === polos(b)) return true;
  const x = nilaiOpsi(a), y = nilaiOpsi(b); if (!isNaN(x.n) && !isNaN(y.n)) return dekat(x.n, y.n) && (x.satuan === y.satuan || !x.satuan || !y.satuan);
  const p = rumus(a), q = rumus(b); if (!p || !q || !p.v.size || [...p.v].sort().join() !== [...q.v].sort().join()) return false; // 2(x + 1) and 2x + 2
  return [[1.37, 2.11, .83], [2.9, .71, 1.93], [.47, 3.3, 2.7]].every(w => { const e = {}; [...p.v].sort().forEach((n, i) => { e[n] = w[i % 3] + i; }); const u = p.f(e), z = q.f(e); return isFinite(u) && dekat(u, z); });
}
/* ---------- Equations: every value the asked expression can take, searched from many fixed starting points ---------- */
function syarat(t) { // "x + y = 7" -> an equation, "x > 0" or "x positif" -> a limit, anything else -> null
  let m = /^([a-zA-Z])\s+(?:bilangan\s+)?(positif|negatif)$/.exec(t.trim()); if (m) return { batas: m[2] === 'positif' ? e => e[m[1]] > 1e-9 : e => e[m[1]] < -1e-9, v: new Set([m[1]]) };
  m = siap(t).split(/(=|<=|>=|≤|≥|<|>|≠)/); if (m.length !== 3) return null; const a = rumus(m[0]), b = rumus(m[2]); if (!a || !b) return null; const v = new Set([...a.v, ...b.v]); if (!v.size) return null;
  if (m[1] === '=') return { f: e => a.f(e) - b.f(e), besar: e => Math.abs(a.f(e)) + Math.abs(b.f(e)), v };
  const d = e => a.f(e) - b.f(e); return { v, batas: { '<': e => d(e) < -1e-9, '>': e => d(e) > 1e-9, '≤': e => d(e) < 1e-9, '<=': e => d(e) < 1e-9, '≥': e => d(e) > -1e-9, '>=': e => d(e) > -1e-9, '≠': e => Math.abs(d(e)) > 1e-6 }[m[1]] };
}
function selesaikan(syr, target, skala = 100) { // distinct values of target(env) over the solutions found, at most 6
  const eq = syr.filter(s => s.f), vs = [...new Set([...syr.flatMap(s => [...s.v]), ...target.v])], n = vs.length, hasil = []; if (!n || n > 4 || !eq.length) return null;
  let r = 7; const acak = () => (r = (r * 1103515245 + 12345) % 2147483648) / 1073741824 - 1, env = x => Object.fromEntries(vs.map((k, i) => [k, x[i]])), F = x => { const e = env(x); return eq.map(q => q.f(e)); }, besar = a => a.reduce((s, y) => s + y * y, 0);
  for (let c = 0; c < 60 && hasil.length < 6; c++) {
    const w = [4, 20, 100, Math.max(100, skala)][c % 4]; let x = vs.map(() => acak() * w), y = F(x), e0 = besar(y), lam = 1e-3; if (!isFinite(e0)) { x = x.map(Math.abs); y = F(x); e0 = besar(y); if (!isFinite(e0)) continue; }
    for (let it = 0; it < 60 && e0 > 1e-26; it++) {
      const J = vs.map((_, j) => { const h = 1e-6 * Math.max(1, Math.abs(x[j])), p = [...x], q = [...x]; p[j] += h; q[j] -= h; const a = F(p), b = F(q); return a.map((z, k) => (z - b[k]) / (2 * h)); });
      const A = J.map((a, i) => J.map((b, j) => a.reduce((s, z, k) => s + z * b[k], 0) + (i === j ? lam * (1 + a.reduce((s, z) => s + z * z, 0)) : 0))), g = J.map(a => -a.reduce((s, z, k) => s + z * y[k], 0));
      for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; [g[i], g[p]] = [g[p], g[i]]; for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; g[k] -= f * g[i]; } }
      const d = Array(n); for (let i = n - 1; i >= 0; i--) { d[i] = g[i]; for (let j = i + 1; j < n; j++) d[i] -= A[i][j] * d[j]; d[i] /= A[i][i]; }
      const x2 = x.map((z, i) => z + d[i]), y2 = F(x2), e2 = besar(y2); if (e2 < e0) { x = x2; y = y2; e0 = e2; lam = Math.max(lam / 9, 1e-14); } else { lam *= 7; if (lam > 1e9 || !isFinite(lam)) break; }
    }
    const e = env(x); if (!eq.every((q, i) => Math.abs(y[i]) <= 1e-9 * Math.max(1, q.besar(e))) || !syr.every(s => !s.batas || s.batas(e))) continue;
    const z = target.f(e); if (isFinite(z) && !hasil.some(h => dekat(h, z, 1e-5))) hasil.push(z);
  }
  return hasil;
}
/* ---------- Sequences: which options continue the row by a simple rule ---------- */
function atur(s) { // cost of the simplest rule that fits every term, Infinity if none does
  const n = s.length, d = a => a.slice(1).map((x, i) => x - a[i]), tetap = a => a.length > 1 && a.every(x => dekat(x, a[0])), bagi = a => a.slice(1).map((x, i) => x / a[i]), larik = (a, k) => Array.from({ length: k }, (_, j) => a.filter((_, i) => i % k === j));
  const dasar = a => tetap(d(a)) ? 2 : a.every(x => x) && tetap(bagi(a)) && a[1] !== -a[0] ? 2 : Infinity, D = d(s), Q = s.every(x => x) ? bagi(s) : null, c = [dasar(s)];
  if (n > 4) { if (tetap(d(D)) || (D.every(x => x) && tetap(bagi(D)))) c.push(3); if (Q && tetap(d(Q))) c.push(3); if (tetap(s.slice(2).map((x, i) => x - s[i + 1] - s[i]))) c.push(3);
    const m = (s[2] - s[1]) / (s[1] - s[0]); if (isFinite(m)) { const k = s[1] - m * s[0]; if (s.slice(1).every((x, i) => dekat(x, m * s[i] + k))) c.push(3); } }
  if (n > 5) { if (tetap(d(d(D)))) c.push(4); const pr = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]; for (const a of [s, D]) for (let i = 0; i + a.length <= pr.length; i++) { const g = a.map((x, j) => x - pr[i + j]); if (tetap(g)) c.push(dekat(g[0], 0) ? 3 : 6); } // primes, or primes moved by a number
    if (n > 6 && [0, 1].every(p => tetap(d(D.filter((_, i) => i % 2 === p))))) c.push(6); // two steps in turn
    for (const p of [0, 1]) { const A = [], B = []; for (let i = 0; i < n - 1; i++) (i % 2 === p ? A : B).push(i); if (Q && tetap(A.map(i => D[i])) && tetap(B.map(i => Q[i]))) c.push(4); } } // +a, ×m in turn
  if (n > 6) { const l = larik(s, 2); if (l.every(a => a.length > 2 && dasar(a) < 9)) c.push(5); }
  if (n > 8) { const l = larik(s, 3); if (l.every(a => a.length > 2 && dasar(a) < 9)) c.push(6); const E = larik(D, 3); if (E.every(a => a.length > 1 && tetap(a))) c.push(5); }
  return Math.min(...c);
}
function deret(q) { // index -> cost, or null when the text is not a plain row of numbers or letters
  const t = q.q.replace(/^[^\d\n]*?(?=[−-]?\d)/, m => /[A-Za-z]{2,}.*[:\n]\s*$|^$/.test(m) ? '' : m).replace(/\.\.\./g, '…').trim().replace(/[.?]$/, ''), bag = t.split(/,\s+/).map(x => x.trim()); if (bag.length < 5) return null;
  const huruf = bag.every(x => /^[A-Z]$|^…$/.test(x)), nilai = x => huruf ? (/^[A-Z]$/.test(x) ? x.charCodeAt(0) - 64 : NaN) : hitungNilai(x), kosong = bag.flatMap((x, i) => x === '…' ? [i] : []);
  if (!kosong.length || kosong.length > 2 || bag.some((x, i) => !kosong.includes(i) && isNaN(nilai(x)))) return null;
  return q.o.map(o => { const isi = kosong.length === 2 ? o.split(/\s+dan\s+|,\s+/) : [o]; if (isi.length !== kosong.length || isi.some(x => isNaN(nilai(x)))) return null; const s = bag.map(nilai); kosong.forEach((p, i) => { s[p] = nilai(isi[i]); }); return atur(s); });
}
/* ---------- Reading the question: {benar: indexes that are right} or {nilai: [values]}, null when not understood ---------- */
const TANYA = /^(?:maka\s+)?(?:(?:berapakah|berapa|tentukan|hitunglah|carilah)\s+)?(?:(?:besar\s+|besarnya\s+)?(?:nilai|hasil)(?:\s+dari)?\s+)?(.+?)\s*(?:adalah|=|sama dengan|paling dekat dengan|paling mendekati)?\s*[…?.\s]*$/i;
const kalimat = t => t.replace(/\.\.\./g, '…').split(/\n+|\.\s+(?=[A-Z])|,?\s+maka\s+/).map(x => x.trim()).filter(Boolean);
const pecah = t => t.replace(/^(?:jika|bila|apabila|diketahui|misalkan|diberikan)(?:\s+bahwa)?\s+/i, '').replace(/[.,]$/, '').split(/,\s+(?:dan\s+)?|\s+dan\s+|\s+serta\s+/).map(x => x.trim()).filter(Boolean);
const semuaSyarat = l => { const r = l.flatMap(pecah).map(syarat); return r.length && r.every(Boolean) ? r : null; };
function kerjakan(q) {
  const t = q.q.trim(), skala = Math.max(1, ...angkaDi(t)); let m;
  if (q.o.join() === KOLOM.join()) {
    const b = t.split(/\n+/), A = b.find(x => /^Kolom A\s*=/.test(x)), B = b.find(x => /^Kolom B\s*=/.test(x)); if (!A || !B) return null;
    const isi = x => x.replace(/^Kolom [AB]\s*=\s*/, '').replace(/(%)\s+dari\s+/g, '$1 × ').replace(/\.$/, ''), a = rumus(isi(A)), c = rumus(isi(B)), lain = b.filter(x => x !== A && x !== B); if (!a || !c) return null;
    const v = new Set([...a.v, ...c.v]); if (!v.size) { if (lain.length) return null; const x = a.f({}), y = c.f({}); return isFinite(x - y) ? { benar: [dekat(x, y) ? 2 : x > y ? 0 : 1] } : null; }
    const s = lain.length ? semuaSyarat(lain) : null; if (!s) return null; const h = selesaikan(s, { f: e => { const x = a.f(e), y = c.f(e); return dekat(x, y, 1e-7) ? 0 : Math.sign(x - y); }, v }, skala);
    return !h || !h.length ? null : { benar: [h.length > 1 ? 3 : h[0] > 0 ? 0 : h[0] < 0 ? 1 : 2] };
  }
  if (q.o.join() === CUKUP.join()) {
    m = /^([\s\S]*?)\n\(1\)\s*(.+)\n\(2\)\s*(.+)$/.exec(t); if (!m) return null; const k = kalimat(m[1]), x = rumus((TANYA.exec(k.at(-1)) || [])[1] || '?'), u = k.length > 1 ? semuaSyarat(k.slice(0, -1)) : []; if (!x || !x.v.size || !u) return null;
    const [s1, s2] = [m[2], m[3]].map(y => semuaSyarat([y])); if (!s1 || !s2) return null; const cukup = s => { const h = selesaikan([...u, ...s], x, skala); return h && h.length ? h.length === 1 : null; }, a = cukup(s1), b = cukup(s2), c = cukup([...s1, ...s2]);
    return a === null || b === null || c === null ? null : { benar: [a && b ? 3 : a ? 0 : b ? 1 : c ? 2 : 4] };
  }
  if (q.topic === 'deret') { const c = deret(q); if (!c || c.some(x => x === null) || c.every(x => x === Infinity)) return null; const min = Math.min(...c);
    if ((min > 3 || /^[A-Z]$/.test(q.o[0])) && c[q.k] > min) return { beda: q.o[c.indexOf(min)] }; // a rarer rule, or letters that may start again at A: not certain enough to refuse
    return { benar: c.flatMap((x, i) => x === min ? [i] : []), lain: c.flatMap((x, i) => x > min && x < Infinity ? [i] : []) }; }
  // stepwise percentages: "Harga tas Rp200.000 didiskon 20%, lalu didiskon lagi 10%. …"
  m = /^(?:Bilangan|Harga(?: [a-z]+){0,3}|Gaji(?: [A-Za-z]+){0,2})\s+((?:Rp\s?)?[\d.,]*\d)\s+((?:(?:,\s*)?(?:lalu |kemudian |dan )?(?:hasilnya |harganya )?(?:dinaikkan|naik|diturunkan|turun|didiskon|dipotong)(?: lagi)?(?: sebesar)? [\d,]+%)+)\.\s*(?:Hasil akhirnya|Harga akhirnya|Harganya menjadi|Berapa yang harus dibayar\?|Berapa harga akhirnya\?|Berapa hasil akhirnya\?)[\s…?.]*(?:adalah)?[\s…?.]*$/.exec(t);
  if (m) { let x = hitungNilai(m[1]); for (const [, k, p] of m[2].matchAll(/(dinaikkan|naik|diturunkan|turun|didiskon|dipotong)[^\d]*([\d,]+)%/g)) x *= 1 + (/naik/.test(k) ? 1 : -1) * +p.replace(',', '.') / 100; return { nilai: [x] }; }
  const k = kalimat(t); if (k.length < 1 || k.length > 5) return null;
  m = /([a-z])\s*([◇◊⊕⊗∆△★☆○∘▲■#@])\s*([a-z])\s*=\s*(.+?)[.,]?$/.exec(k[0]); // an operation made up for this question
  if (m && k.length === 2) { const r = rumus(m[4]), x = (TANYA.exec(k[1]) || [])[1]?.split(m[2]).map(hitungNilai); return r && x?.length === 2 && !x.some(isNaN) && [...r.v].every(n => n === m[1] || n === m[3]) && m[1] !== m[3] ? { nilai: [r.f({ [m[1]]: x[0], [m[3]]: x[1] })] } : null; }
  const x = rumus((TANYA.exec(k.at(-1)) || [])[1] || '?'); if (!x || !isFinite(x.op)) return null;
  if (!x.v.size) return k.length === 1 && x.op ? { nilai: [x.f({})] } : null;
  const s = k.length > 1 ? semuaSyarat(k.slice(0, -1)) : null; if (!s) return null; const h = selesaikan(s, x, skala); return h && { nilai: h, sistem: true };
}
/* ---------- The explanation ---------- */
const desimal = t => (/,(\d+)%?\D*$/.exec(t) || [, ''])[1].length;
function salahHitung(x) { // the first "a = b" in the text where both sides are plain numbers and differ
  const potong = (t, akhir) => { // the plain expression at the end (left side) or the start (right side) of the text
    t = t.trim(); if (rumus(t)) return [t, false]; const w = t.split(/\s+/);
    for (let i = 1; i < w.length; i++) { const e = akhir ? w.slice(i).join(' ') : w.slice(0, -i).join(' '), tepi = akhir ? w[i - 1] : w[w.length - i]; if (!rumus(e)) continue; return /^[("]?[A-Za-z]{3,}[a-z]*[,:.)"]?$/.test(tepi) && !/^(sisa|lusin|kodi|gros|rim|kuintal|ton|are|windu|ribu|juta|bagian|persen)/i.test(tepi) ? [e, true] : null; }
    return null; };
  for (const bag of x.replace(/\.\.\./g, '…').split(/[;\n→⇒≈…]|\.(?:\s|$)|,\s+|(?<=\S):\s|\s(?:jadi|sehingga|maka|karena|dan|lalu)\s/)) { const p = bag.split('='); if (p.length < 2 || /[<>≤≥≠]/.test(bag)) continue;
    for (let i = 0; i + 1 < p.length; i++) { const A = potong(p[i], true), C = potong(p[i + 1].replace(/\.$/, ''), false); if (!A || !C) continue; const [a, cut] = A, [b] = C, op = rumus(a).op;
      if (!(op || (!cut && rumus(b).op))) continue; // "setengah dari 100 = 50": the words carry the calculation
      const u = hitungNilai(a), v = hitungNilai(b); if (isNaN(u) || isNaN(v) || dekat(u, v, 1e-7)) continue;
      if (/^[\d.,]+%$/.test(a.trim()) !== /^[\d.,]+%$/.test(b.trim()) && !/%/.test(a.trim().slice(0, -1)) && !/[*×/:]/.test(siap(a + b))) continue; // "70% = 350 orang" is a way of speaking
      const d = desimal(b); if (d && Math.abs(u - v) <= .5000001 * 10 ** -d * (/%\s*$/.test(b) ? .01 : 1)) continue; return `${a.trim()} = ${b.trim()}`; } }
  return '';
}
/* ---------- Stages ---------- */
const TAMPIL = /\\[a-z]+|<\/?[a-z][^>]*>|\$[^$\n]+\$|\*\*|[\u0000-\u0009\u000b-\u001f]/i;
function bentuk(q) { // structure: reasons to refuse. Used for every new question, never for sessions already saved
  const l = [], o = Array.isArray(q.o) ? q.o : [], x = String(q.x || ''), semua = [q.q, ...o, x, q.p || ''].join(' \n'), kolom = o.join() === KOLOM.join(), cukup = o.join() === CUKUP.join();
  if (typeof q.q !== 'string' || q.q.trim().length < 3) return ['teks soal kosong']; if (o.length < (kolom || q.src !== 'AI' ? 4 : 5) || o.length > 5 || o.some(y => typeof y !== 'string' || !y.trim())) return ['opsi tidak lengkap'];
  if (!Number.isInteger(q.k) || o[q.k] === undefined) return ['jawaban tidak ada di antara opsi'];
  if (TAMPIL.test(semua)) l.push('berisi LaTeX, HTML, atau tanda format yang tidak dapat ditampilkan');
  for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) if (samaOpsi(o[i], o[j])) { l.push(`opsi "${o[i]}" dan "${o[j]}" bernilai sama`); i = j = 9; }
  if (x.trim().length < 10) l.push('tidak ada pembahasan');
  if (!q.t && /(gambar|grafik|diagram|tabel) (di atas|berikut|di bawah|tersebut)|berdasarkan (gambar|grafik|diagram|tabel)/i.test(q.q) && !(q.p && /tabel|data/i.test(q.q))) l.push('membutuhkan gambar atau tabel yang tidak ada');
  if (!q.p && (q.topic === 'bacaan' || /(bacaan|teks|wacana|paragraf) (di atas|tersebut)/i.test(q.q))) l.push('bacaannya tidak ada');
  if ((q.topic === 'kecukupan') !== cukup) l.push('opsi tidak sesuai dengan topik kecukupan data'); else if (cukup && !/\(1\)[\s\S]+\(2\)/.test(q.q)) l.push('pernyataan (1) dan (2) tidak lengkap');
  if (kolom !== /Kolom A[\s\S]+Kolom B/i.test(q.q)) l.push('opsi tidak sesuai dengan perbandingan kolom'); if (q.topic === 'deret' && !/…|\.\.\.|\?|[a-z]/.test(q.q)) l.push('deret tanpa suku yang ditanyakan');
  return l;
}
// 'ok' the answer was recalculated from the question, 'ai' nothing wrong found but not proven, 'tunggu' something needs a look, 'tolak' wrong
function periksa(q) {
  const tolak = bentuk(q), tanda = []; if (tolak.length) return { st: 'tolak', sebab: tolak };
  const V = q.o.map(nilaiOpsi), kunci = V[q.k].n, angkaSemua = V.every(v => !isNaN(v.n)), tulis = n => N(n).slice(0, 24); let yakin = false, h = null;
  try { h = kerjakan(q); } catch { h = null; }
  if (h?.beda) tanda.push(`pola lain memberi "${h.beda}"`);
  if (h?.benar) {
    if (!h.benar.includes(q.k)) { if (h.benar.length === 1 && !h.lain?.includes(q.k)) tolak.push(`kunci salah: hitungan aplikasi "${q.o[h.benar[0]]}"`); else tolak.push(`lebih dari satu jawaban: pola yang lebih sederhana memberi "${q.o[h.benar[0]]}"`); }
    else if (h.benar.length > 1) tolak.push(`lebih dari satu jawaban: ${h.benar.map(i => `"${q.o[i]}"`).join(' dan ')}`); else { yakin = true; if (h.lain?.length) tanda.push(`pola lain memberi "${q.o[h.lain[0]]}"`); }
  } else if (h?.nilai && angkaSemua) {
    const tepat = (v, i) => dekat(v, V[i].n, h.sistem ? 1e-5 : 1e-9), pas = h.nilai.some(v => V.some((_, i) => tepat(v, i))), cocok = (v, i) => { const d = desimal(q.o[i]); return tepat(v, i) || (!pas && d > 0 && Math.abs(v - V[i].n) <= .5000001 * 10 ** -d); }, kena = q.o.map((_, i) => h.nilai.some(v => cocok(v, i)));
    if (!h.nilai.length) tanda.push('aplikasi tidak menemukan penyelesaian untuk syaratnya');
    else if (/paling (dekat|mendekati)|taksiran/i.test(q.q)) { const j = V.map(v => Math.abs(v.n - h.nilai[0])), i = j.indexOf(Math.min(...j)); if (i === q.k) yakin = true; else tolak.push(`kunci salah: yang terdekat dengan ${tulis(h.nilai[0])} adalah "${q.o[i]}"`); }
    else if (h.nilai.length > 3) tolak.push('informasinya tidak cukup: banyak nilai yang memenuhi');
    else if (!kena[q.k]) tolak.push(kena.includes(true) ? `kunci salah: hitungan aplikasi "${q.o[kena.indexOf(true)]}"` : `tidak ada opsi yang benar: hitungan aplikasi ${tulis(h.nilai[0])}`);
    else if (kena.filter(Boolean).length > 1) tolak.push(`lebih dari satu jawaban: ${q.o.filter((_, i) => kena[i]).map(o => `"${o}"`).join(' dan ')}`);
    else if (h.nilai.length > 1) tanda.push(`ada nilai lain yang memenuhi syarat: ${tulis(h.nilai.find(v => !cocok(v, q.k)))}`); else yakin = true;
  }
  // the explanation: calculations, the answer it ends at, options named by letter (they are shuffled)
  const x = q.x, salah = salahHitung(x), bag = x.split(/[=≈;\n]|\.(?:\s|$)|,\s|(?<=\S):\s|\s(?:jadi|yaitu|maka|adalah|atau|→)\s/).map(y => nilaiOpsi(y).n), n = [...angkaDi(x), ...bag.filter(y => !isNaN(y)).map(Math.abs)];
  const akhir = nilaiOpsi((x.match(/=\s*([^=]*?)[.\s]*$/) || [])[1] || '').n, ada = v => x.includes(q.o[q.k]) || n.some(y => dekat(y, Math.abs(v)) || dekat(y, Math.abs(v) * 100)); if (salah) tolak.push(`hitungan di pembahasan salah: ${salah}`);
  if (q.src === 'AI' && ![KOLOM, CUKUP].some(y => y.join() === q.o.join()) && /\b([Jj]awaban(nya)?( yang)?( benar| tepat)?( adalah)?|[Oo]psi|[Pp]ilihan)\s*:?\s*\(?[A-E]\b(?!\s*[=+×:−-])/.test(x)) tolak.push('pembahasan menyebut opsi dengan huruf, padahal urutan opsi diacak');
  if (angkaSemua && !ada(kunci)) { const i = V.findIndex((v, i) => i !== q.k && dekat(akhir, v.n)); if (i >= 0) tolak.push(`pembahasan berakhir pada opsi lain: "${q.o[i]}"`); else if (!yakin) tanda.push('pembahasan tidak menyebut jawabannya'); }
  if (q.cek) { const c = hitungNilai(String(q.cek).split('=')[0]); if (!isNaN(c) && !isNaN(kunci) && !dekat(c, kunci, 1e-6) && !dekat(c * 100, kunci, 1e-6) && !(desimal(q.o[q.k]) && Math.abs(c - kunci) <= .5000001 * 10 ** -desimal(q.o[q.k]))) tolak.push(`hitungan "cek" memberi ${tulis(c)}, bukan jawabannya`); }
  // wrong options and wording
  if (q.o.some(o => /semua (jawaban|opsi|pilihan)?\s*(di atas )?benar|tidak ada (jawaban |opsi |pilihan )?yang benar/i.test(o))) tanda.push('memakai opsi "semua benar" atau "tidak ada yang benar"');
  const pj = q.o.map(o => o.length), lainnya = Math.max(...pj.filter((_, i) => i !== q.k)); if (!angkaSemua && pj[q.k] > 60 && pj[q.k] > 1.8 * lainnya) tanda.push('opsi yang benar jauh lebih panjang, mudah ditebak');
  if (angkaSemua && kunci && !/\^|\|/.test(q.o.join()) && V.some(v => v.n && (Math.abs(v.n / kunci) > 200 || Math.abs(v.n / kunci) < 1 / 200))) tanda.push('ada opsi yang terlalu jauh dari jawaban');
  if (q.topic === 'silogisme' && q.q.split(/[.,;\n]\s*/).filter(y => y.trim().length > 5).length < 2) tanda.push('kurang dari dua premis'); if (q.topic === 'deret' && !q.t && !yakin && q.q.split(/[,;→]\s|\s{2,}/).length < 5) tanda.push('deret terlalu pendek untuk satu pola yang pasti'); if (q.topic === 'analogi' && !/:|analog|hubungan|makna|sinonim|antonim|lawan|persamaan|arti|padanan/i.test(q.q)) tanda.push('tidak tampak seperti soal analogi');
  return tolak.length ? { st: 'tolak', sebab: tolak } : tanda.length ? { st: 'tunggu', sebab: tanda, hitung: yakin } : { st: yakin ? 'ok' : 'ai', sebab: [] };
}
