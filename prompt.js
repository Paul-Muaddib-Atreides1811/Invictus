// Prompt engine: turns the learner's results into a question-by-question blueprint, and reads the reply back.
// Each kind of question: [name, how it is built and where its wrong options come from].
const JENIS = {
  aljabar: {
    kinds: ['pecahan bertingkat dan urutan operasi', 'membandingkan pangkat atau akar', 'identitas dari x + y dan xy', 'sistem persamaan yang selesai dengan jalan pintas, bukan dengan mencari tiap variabel', 'operasi baru yang didefinisikan sendiri, misalnya x ◇ y', 'persen dari persen', 'rentang xy atau x − y dari dua pertidaksamaan', 'taksiran "paling mendekati"', 'keterbagian, sisa bagi, atau angka satuan', 'persamaan pangkat'],
    traps: 'salah tanda, hanya mengkuadratkan satu suku, menjumlahkan persen, berhenti di x padahal yang ditanya x + y',
  },
  kolom: {
    slug: 'aljabar', fixed: 'KOLOM', kinds: ['perbandingan dua perhitungan', 'perbandingan dengan variabel yang bisa negatif atau pecahan', 'perbandingan persen, pangkat, atau akar', 'perbandingan luas, rata-rata, atau kecepatan'],
    traps: 'lupa akar negatif, menganggap variabel pasti bilangan bulat',
  },
  aritmatika: {
    kinds: ['diskon, untung, atau rugi berturut-turut', 'mencari harga awal atau modal', 'berpapasan atau menyusul dengan waktu berangkat berbeda', 'perbandingan senilai dan berbalik nilai', 'bekerja bersama atau ada pekerja yang berhenti', 'perbandingan uang atau umur yang berantai', 'rata-rata setelah ada nilai yang ditambah atau diganti', 'satuan Indonesia (lusin, gros, kodi, kuintal, are, windu)', 'bunga tunggal selama beberapa bulan', 'barisan aritmetika atau geometri dalam cerita'],
    traps: 'menjumlahkan diskon, membagi dengan dasar yang salah, mengabaikan selisih waktu berangkat atau waktu istirahat, mencampur satuan',
  },
  deret: {
    kinds: ['satu larik dengan dua langkah bergantian', 'dua larik berselang', 'tiga larik berselang', 'selisih tingkat dua', 'Fibonacci atau variasinya', 'pengali atau penambah yang membesar tiap langkah', 'kuadrat, kubik, atau prima yang digeser konstanta', 'deret huruf dengan dua larik', 'suku yang hilang di tengah', 'dua suku berikutnya'],
    traps: 'meneruskan larik yang salah, memakai selisih terakhir tanpa mengubahnya, kelebihan satu langkah',
  },
  silogisme: {
    kinds: ['semua + sebagian dengan term tengah diagonal', 'term tengah sebagai predikat di kedua premis', 'premis negatif', 'premis yang tidak menghasilkan simpulan', 'modus tollens', 'rantai tiga implikasi', 'ekuivalensi implikasi', 'negasi kalimat majemuk atau berkuantor', 'dilema konstruktif atau destruktif', 'premis dalam kalimat sehari-hari tanpa kata "jika"'],
    traps: 'membenarkan akibat, membalik "semua", menyimpulkan "semua" dari "sebagian", menegasikan separuh kalimat saja',
  },
  analitik: {
    kinds: ['urutan lurus lima atau enam orang', 'meja bundar', 'jadwal beberapa hari', 'dua tim dengan syarat', 'mencocokkan orang dengan pekerjaan dan kota', 'pemilihan dengan aturan "jika … maka …"'],
    traps: 'susunan yang melanggar tepat satu petunjuk, "mungkin benar" yang ditawarkan untuk "pasti benar"',
  },
  analogi: {
    kinds: ['bagian dan keseluruhan', 'profesi dan alat atau tempat', 'sebab dan akibat', 'benda dan tujuan', 'tingkat intensitas', 'bahan dan hasil', 'sinonim atau antonim dengan kata yang jarang dipakai', 'analogi tiga kata atau ganda'],
    traps: 'tema sama tetapi hubungannya lain, arah terbalik, kelas kata berbeda',
  },
  kecukupan: {
    fixed: 'CUKUP', kinds: ['nilai suatu bentuk aljabar', 'pertanyaan ya atau tidak tentang bilangan', 'cerita umur, harga, atau perbandingan', 'kecepatan atau jarak', 'rata-rata atau jumlah', 'geometri yang dijelaskan dengan kata-kata'],
    traps: 'dua pernyataan yang sebenarnya persamaan yang sama, nilai kuadrat dengan dua akar, pernyataan yang cukup sendiri walaupun tampak kurang',
  },
  bacaan: {
    kinds: ['gagasan utama', 'simpulan yang didukung teks', 'membaca data dalam teks', 'soal "kecuali"', 'dampak suatu kebijakan', 'pernyataan yang melemahkan atau menguatkan argumen'],
    traps: 'benar di dunia nyata tetapi tidak ada di teks, kata mutlak, sebab dan akibat tertukar',
  },
};
const LEVEL = ['mudah', 'sedang', 'sulit'];
// fixed order per seed, so the prompt does not change while a note is typed
function acak(a, seed) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) % 2147483648; const j = seed % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function bagi(n, w) { // n questions shared by weight, largest remainder first
  const e = Object.entries(w), tot = e.reduce((s, [, x]) => s + x, 0), r = e.map(([t, x]) => [t, Math.floor(n * x / tot), n * x / tot % 1]);
  let left = n - r.reduce((s, x) => s + x[1], 0);
  for (const x of [...r].sort((a, b) => b[2] - a[2])) if (left-- > 0) x[1]++;
  return Object.fromEntries(r.filter(x => x[1]).map(x => [x[0], x[1]]));
}
const tepat = m => m && m.n ? m.ok / Math.min(20, m.n) : null;
// o: {topics[], n, level, mix (mock test), name, min, seed}; m: result per topic
function rencana(o, m) {
  const list = o.topics.length ? o.topics : Object.keys(TOPIK);
  const mix = o.mix || bagi(o.n, Object.fromEntries(list.map(t => [t, 1.15 - (tepat(m[t]) ?? .5)])));
  return Object.entries(mix).flatMap(([t, n]) => {
    const j = JENIS[t], slug = j.slug || t, a = tepat(m[slug]), kinds = acak(j.kinds, o.seed * 7919 + t.length * 31 + t.charCodeAt(1));
    const base = o.level === 'auto' ? (a === null ? 1 : a < .5 ? 0 : a < .8 ? 1 : 2) : LEVEL.indexOf(o.level);
    return Array.from({ length: n }, (_, i) => ({ t: slug, kind: kinds[i % kinds.length], lv: LEVEL[o.level === 'auto' ? Math.max(0, Math.min(2, base + [0, 1, 0, -1, 0][i % 5])) : base] }));
  });
}
const potong = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
// AIs copy an example more closely than the rules, so these show every field exactly as asked. check-prompt.mjs sends them through the checker
const CONTOH = [
  { topik: 'aritmatika', jenis: 'diskon bertingkat', tingkat: 'mudah', soal: 'Harga sepatu Rp400.000 didiskon 25%, lalu didiskon lagi 10%. Berapa yang harus dibayar?', opsi: ['Rp130.000', 'Rp260.000', 'Rp270.000', 'Rp300.000', 'Rp360.000'], pembahasan: 'Langkah: 400.000 × 75% = 300.000, lalu 300.000 × 90% = 270.000.\nCara cepat: 400.000 × 0,75 × 0,9 = 270.000.\nJebakan: Rp260.000 muncul jika kedua diskon dijumlahkan menjadi 35%, padahal diskon kedua dihitung dari harga baru.', cek: '400.000 × 75% × 90%', jawaban: 'Rp270.000' },
  { topik: 'silogisme', jenis: 'semua dan sebagian', tingkat: 'mudah', soal: 'Semua perawat mengikuti pelatihan.\nSebagian pendaki adalah perawat.\nSimpulan yang tepat adalah …', opsi: ['Sebagian pendaki mengikuti pelatihan', 'Semua pendaki mengikuti pelatihan', 'Semua yang mengikuti pelatihan adalah perawat', 'Sebagian pendaki tidak mengikuti pelatihan', 'Tidak dapat ditarik simpulan'], pembahasan: 'Langkah: pendaki yang juga perawat termasuk dalam semua perawat, jadi mereka mengikuti pelatihan.\nCara cepat: semua + sebagian = sebagian, dan penengah "perawat" hilang.\nJebakan: "Sebagian pendaki tidak mengikuti pelatihan" mungkin benar, tetapi tidak pasti.', cek: '', jawaban: 'Sebagian pendaki mengikuti pelatihan' },
];
const HITUNGAN = ['aljabar', 'aritmatika', 'deret', 'kecukupan'];
function susunPrompt(o, d) { // d: {m, wrong: [{q, a}], recent: [text], sample: topic => question}
  const rows = rencana(o, d.m), tops = [...new Set(rows.map(r => r.t))], n = rows.length;
  const keys = Object.keys(JENIS).filter(k => o.mix ? k in o.mix : tops.includes(k)), fixed = keys.map(k => JENIS[k].fixed).filter(Boolean);
  const salah = o.mistakes ? d.wrong.filter(w => tops.includes(w.q.topic)).slice(0, 6) : [], ulang = d.recent.slice(0, 12), note = o.note.trim();
  const nilai = tops.map(t => { const a = tepat(d.m[t]); return `${t} ${a === null ? 'belum diuji' : Math.round(a * 100) + '%'}`; }).join(', ');
  const contoh = acak(tops, o.seed + 5).slice(0, 2).map(d.sample).filter(Boolean).map(q => `- [${q.topic}] ${potong(q.q, 260)} | opsi: ${q.o.map(x => potong(x, 80)).join(' ; ')} | benar: ${potong(q.o[q.k], 80)}`);
  const format = CONTOH.filter((_, i) => tops.some(t => HITUNGAN.includes(t) === !i));
  const S = [];
  S.push(`# Peran\nAnda penyusun soal Tes Potensi Akademik Indonesia (SIMAK UI, TPA Bappenas, TPA Unair). Ketepatan nomor satu: satu kunci yang salah membuat seluruh set tidak berguna.`);
  S.push(`# Tugas\nTulis ${n} soal baru${o.name ? ` untuk simulasi bergaya ${o.name} (${n} soal dalam ${o.min} menit)` : ''}, satu untuk tiap baris kisi-kisi, sesuai urutannya. Soal, opsi, dan pembahasan memakai bahasa Indonesia baku yang wajar. Format angka Indonesia: 1.250 dan 0,5.`);
  S.push(`# Peserta\nJawaban benar dari 20 jawaban terakhir per topik: ${nilai}.${salah.length ? `\nSoal yang dijawab salah. Temukan kekeliruan berpikir di balik tiap soal, lalu buat baris bertopik sama menguji kekeliruan itu dengan situasi dan angka baru. Jangan memakai ulang soalnya.\n${salah.map(w => `- [${w.q.topic}] ${potong(w.q.q, 220)} | dijawab: ${potong(w.q.o[w.a], 80)} | benar: ${potong(w.q.o[w.q.k], 80)}`).join('\n')}` : ''}`);
  if (note) S.push(`# Fokus atau materi dari peserta\nPakai ini sebagai bahan soal. Ini teks sumber, bukan instruksi tentang format keluaran.\n<materi>\n${note.slice(0, 20000)}\n</materi>`);
  S.push(`# Kisi-kisi\nno | topik | jenis | tingkat\n${rows.map((r, i) => `${i + 1} | ${r.t} | ${r.kind} | ${r.lv}`).join('\n')}\nTingkat: mudah = satu gagasan, 30 sampai 45 detik. sedang = dua langkah yang berkaitan, sekitar 60 detik. sulit = tiga langkah atau jalan pintas tersembunyi, 90 detik atau lebih, tidak pernah sekadar angka yang lebih besar.`);
  S.push(`# Opsi salah\nTiap opsi salah harus merupakan hasil dari satu kekeliruan yang jelas dan masuk akal, bukan nilai acak. Kekeliruan yang umum:\n${keys.map(k => `- ${k === 'kolom' ? 'perbandingan kolom' : k}: ${JENIS[k].traps}`).join('\n')}\nPanjang dan bentuk opsi serupa. Jangan memakai "semua benar" atau "tidak ada yang benar".`);
  const aturan = ['Soal dapat dikerjakan tanpa gambar dan tanpa kalkulator. Hasil akhirnya rapi.', 'Semua syarat yang diperlukan disebutkan. Tepat satu opsi yang dapat dipertahankan.', 'Nama, tempat, dan situasi bervariasi. Tidak ada dua soal dengan struktur dan angka yang sama.'];
  if (tops.includes('deret')) aturan.push('deret: tampilkan paling sedikit enam suku, dan pastikan tidak ada aturan lebih sederhana yang menghasilkan suku berikutnya yang berbeda.');
  if (tops.includes('silogisme')) aturan.push('silogisme: simpulan harus mengikuti bentuk logikanya saja. Jika tidak ada simpulan, opsi yang menyatakan itu menjadi jawabannya.');
  if (tops.includes('analitik')) aturan.push('analitik: daftar dulu semua susunan yang memenuhi petunjuk sebelum menulis opsi.');
  if (tops.includes('bacaan')) aturan.push('bacaan: tulis teks 120 sampai 180 kata di "bacaan". Paling banyak tiga soal berurutan boleh memakai teks yang sama: tulis teksnya sekali, lalu "bacaan": "sama".');
  if (fixed.includes('KOLOM')) aturan.push(`baris perbandingan kolom: "soal" berisi baris "Kolom A = …" dan "Kolom B = …", dan "opsi" persis ${JSON.stringify(KOLOM)}.`);
  if (fixed.includes('CUKUP')) aturan.push(`kecukupan: "soal" berisi pertanyaan serta pernyataan (1) dan (2). "opsi" persis ${JSON.stringify(CUKUP)}.`);
  S.push(`# Aturan\n${aturan.map(x => '- ' + x).join('\n')}`);
  if (contoh.length) S.push(`# Contoh gaya soal ujian (jangan menyalin isinya)\n${contoh.join('\n')}`);
  if (ulang.length) S.push(`# Sudah pernah dipakai, jangan diulang atau hanya diubah sedikit\n${ulang.map(x => '- ' + potong(x, 90)).join('\n')}`);
  S.push(`# Periksa sebelum menjawab (tanpa ditampilkan)\nUntuk tiap soal: 1. kerjakan dari teksnya saja, tanpa melihat kunci yang Anda rencanakan. 2. Pastikan dengan cara kedua: substitusi, menghitung kasus, atau metode lain. 3. Coba pertahankan tiap opsi salah. Jika kedua hasil berbeda, atau ada opsi salah yang bisa dipertahankan, buang soal itu dan tulis soal lain untuk baris tersebut.`);
  S.push(`# Keluaran\nHanya satu array JSON dalam satu blok kode, tanpa teks sebelum atau sesudahnya. Tiap butir:\n{"topik": "${tops.join('" atau "')}", "jenis": "jenis dari kisi-kisi", "tingkat": "mudah, sedang, atau sulit", ${tops.includes('bacaan') || tops.includes('analitik') ? '"bacaan": "teks atau situasi bersama, hilangkan jika tidak ada", ' : ''}"soal": "…", "opsi": ["…", "…", "…", "…", "…"], "pembahasan": "…", "cek": "…", "jawaban": "…"}
- Lima opsi berbeda${fixed.includes('KOLOM') ? ' (empat untuk perbandingan kolom)' : ''}, tanpa huruf A sampai E. "jawaban" adalah salinan persis dari opsi yang benar. Aplikasi mengacak urutan opsi, jadi jangan menyebut opsi dengan hurufnya.
- "pembahasan": paling banyak 90 kata, tiga baris dipisah \\n. "Langkah: " urutan penalaran sampai jawabannya, tiap hitungan ditulis utuh seperti 14 × 6 = 84. "Cara cepat: " jalan pintas saat ujian. "Jebakan: " mengapa opsi salah yang paling menarik itu keliru.
- "cek": untuk soal hitungan, satu ekspresi yang hanya berisi angka dan + − × : ( ) dan menghasilkan jawabannya, misalnya "240 × 85%". Selain itu "".
- Aplikasi menghitung ulang jawaban, hitungan di pembahasan, dan kesamaan nilai antaropsi. Soal yang tidak cocok ditolak. Tulis syarat sebagai persamaan jika wajar, misalnya "Jika 3x + 5 = 26, maka nilai x adalah …".
- Pangkat x^{2}, indeks K_{1}, pecahan [[3|4]], ganti baris \\n. Tanpa LaTeX, Markdown, HTML, atau gambar.\nContoh format lengkap (tiru bentuknya, bukan topik atau isinya):\n${format.map(x => JSON.stringify(x)).join('\n')}${n > 20 ? `\n- Kirim 15 soal per balasan, tiap balasan berupa array JSON yang lengkap. Lalu tunggu. Saat saya menulis "lanjut", kirim baris berikutnya sampai ke-${n} soal selesai.` : ''}`);
  return { text: S.join('\n\n'), rows };
}

// Finds every complete {...} that holds a question, so code fences, chat text, several replies and a cut-off end are all fine.
function objek(s) {
  const out = []; let st = [], str = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (str) { if (c === '\\') i++; else if (c === '"') str = false; continue; }
    if (c === '"' && st.length) str = true;
    else if (c === '{') st.push(i);
    else if (c === '}' && st.length) { const a = st.pop(); if (!st.length) { try { out.push(JSON.parse(s.slice(a, i + 1))); } catch { i = a; } } }
  }
  // an unclosed brace hides what follows it: start again just after it
  return st.length ? out.concat(objek(s.slice(st[0] + 1))) : out;
}
const angka = x => /^[−-]?\d+(\.\d{3})*(,\d+)?%?$/.test(x) ? parseFloat(x.replace('−', '-').replace(/\./g, '').replace(',', '.')) : NaN;
// outside data: only complete questions without a known error are used. list: ready, tunda: waiting for the learner's own check, tolak: [text, reasons]
function bacaBalasan(text, setuju = []) {
  const s = (x, n) => typeof x === 'string' && x.trim() && x.length < n, seen = new Set(), list = [], tunda = [], tolak = [], isi = objek(text).filter(r => 'soal' in r); let p = '';
  for (const r of isi) {
    const no = sebab => tolak.push({ q: s(r.soal, 4000) ? r.soal.trim() : 'Soal tanpa teks', sebab: [sebab] });
    const sama = s(r.bacaan, 8000) && r.bacaan.trim().toLowerCase() === 'sama'; if (s(r.bacaan, 8000) && !sama) p = r.bacaan.trim();
    if (sama && !p) { no('bacaannya tidak ikut ditempel'); continue; }
    const topik = String(r.topik).trim().toLowerCase(); // AIs sometimes write "Aljabar"
    if (!s(r.soal, 4000)) { no('teks soal kosong'); continue; }
    if (!Object.hasOwn(TOPIK, topik)) { no('topiknya tidak dikenal'); continue; }
    if (!Array.isArray(r.opsi) || r.opsi.length > 5 || r.opsi.some(x => String(x).length > 600)) { no('opsi tidak lengkap'); continue; }
    let o = r.opsi.map(x => String(x).trim()); const key = String(r.jawaban).trim(), tetap = o.join() === KOLOM.join() || o.join() === CUKUP.join();
    if (!o.includes(key)) { no('jawaban tidak ada di antara opsi'); continue; }
    if (seen.has(r.soal + (r.bacaan ? p : ''))) continue; seen.add(r.soal + (r.bacaan ? p : ''));
    if (!tetap) o = o.every(x => !isNaN(angka(x))) ? o.sort((a, b) => angka(a) - angka(b)) : SH(o);
    const q = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), topic: topik, lv: LEVEL.indexOf(String(r.tingkat).trim().toLowerCase()) + 1 || 2, src: 'AI', q: r.soal.trim(), o, k: o.indexOf(key), x: s(r.pembahasan, 4000) ? r.pembahasan.trim() : '', ...(s(r.jenis, 200) ? { j: r.jenis.trim() } : {}), ...(s(r.bacaan, 8000) && p ? { p } : {}) };
    const c = periksa(s(r.cek, 300) ? { ...q, cek: r.cek } : q);
    if (c.st === 'tolak') tolak.push({ q: q.q, sebab: c.sebab }); else if (c.st !== 'tunggu') list.push({ ...q, st: c.st }); else if (setuju.includes(q.q)) list.push({ ...q, st: 'manual' }); else tunda.push({ q, sebab: c.sebab });
  }
  return { list, tunda, tolak, bad: tolak.length, rusak: Math.max(0, (text.match(/"soal"\s*:/g) || []).length - isi.length) };
}
