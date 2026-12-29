// Pembuat soal otomatis. Tiap fungsi mengembalikan [teks, opsi, indeks kunci, pembahasan].
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const P = a => a[R(0, a.length - 1)];
const SH = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const N = x => (Math.round(x * 100) / 100).toLocaleString('id-ID').replace('-', '−');
const RP = x => 'Rp' + Math.round(x).toLocaleString('id-ID');
const L = n => String.fromCharCode(65 + ((n - 1) % 26 + 26) % 26);
// lima opsi angka berbeda di sekitar kunci, urut naik
function num(k, near, f = N) {
  const s = new Set([f(k)]), v = [k];
  const put = x => { if (v.length < 5 && Number.isFinite(x) && !s.has(f(x)) && (k < 0 || x >= 0)) { s.add(f(x)); v.push(x); } };
  SH(near).forEach(put);
  const step = f === RP ? Math.max(500, Math.round(Math.abs(k) / 20 / 500) * 500) : Math.max(1, Math.round(Math.abs(k) / 12));
  for (let i = 1; v.length < 5; i++) SH([k + i * step, k - i * step]).forEach(put);
  v.sort((a, b) => a - b);
  return [v.map(f), v.indexOf(k)];
}
const words = (k, rest) => { const o = SH([k, ...rest]); return [o, o.indexOf(k)]; };
const seq = (a, h) => a.map(x => typeof x === 'number' ? N(x) : x).join(', ') + ', …' + (h || '');
const KOLOM = ['Kolom A lebih besar', 'Kolom B lebih besar', 'Kedua kolom sama', 'Tidak dapat ditentukan'];
const CUKUP = ['Pernyataan (1) saja cukup, pernyataan (2) saja tidak cukup', 'Pernyataan (2) saja cukup, pernyataan (1) saja tidak cukup', 'Kedua pernyataan bersama-sama cukup, satu saja tidak cukup', 'Pernyataan (1) saja cukup dan pernyataan (2) saja cukup', 'Kedua pernyataan tidak cukup'];
const op = n => (n < 0 ? '− ' : '+ ') + N(Math.abs(n));
const sg = n => n < 0 ? '−' + N(-n) : '+' + N(n);

function komparasi() {
  const t = R(0, 2);
  if (t === 0) { // p% dari q dan q% dari p selalu sama, atau digeser sedikit
    const p = R(3, 19) * 4, q = R(6, 40) * 5, g = P([0, 0, 5, -5]);
    const A = p * q / 100, B = (q + g) * p / 100;
    return [`Kolom A = ${N(p)}% dari ${N(q)}\nKolom B = ${N(q + g)}% dari ${N(p)}`, KOLOM, A > B ? 0 : A < B ? 1 : 2, `p% dari q selalu sama dengan q% dari p. Kolom A = ${N(A)}, kolom B = ${N(B)}.`];
  }
  if (t === 1) { const n = R(21, 89), d = R(1, 6); return [`Kolom A = ${n}^{2}\nKolom B = ${n - d} × ${n + d}`, KOLOM, 0, `(n − ${d})(n + ${d}) = n^{2} − ${d * d}. Jadi kolom A selalu lebih besar ${d * d}.`]; }
  const a = R(2, 9);
  return [`x^{2} = ${a * a}\nKolom A = x\nKolom B = ${a}`, KOLOM, 3, `x bisa ${a} atau −${a}, jadi hubungannya tidak dapat ditentukan.`];
}

const GEN = {
  deret: [
    () => { const a = R(3, 30), b = R(20, 70), p = R(2, 9), q = P([-7, -5, -4, -3, 4, 6, 11]); const s = []; for (let i = 0; i < 3; i++) s.push(a + i * p, b + i * q); const k = a + 3 * p; return [seq(s), ...num(k, [k + 1, k - 1, b + 3 * q, k + p, s[5] + p]), `Dua larik: suku ganjil ${sg(p)}, suku genap ${sg(q)}. ${N(a + 2 * p)} ${op(p)} = ${N(k)}.`]; },
    () => { const s = [R(1, 9), R(2, 12)]; while (s.length < 7) s.push(s.at(-1) + s.at(-2)); const k = s.pop(), n = s.length; return [seq(s), ...num(k, [k + 1, k - 2, k + 3, s[n - 1] * 2 - s[n - 2], k - 1]), `Pola Fibonacci: tiap suku jumlah dua suku sebelumnya. ${N(s[n - 2])} + ${N(s[n - 1])} = ${N(k)}.`]; },
    () => { const m = R(2, 4), c = P([-3, -2, -1, 1, 2, 3, 4]), s = [R(3, 7)]; while (s.length < 6) s.push(s.at(-1) * m + c); const k = s.pop(), z = s.at(-1); return [seq(s), ...num(k, [z * m, z * m - c, k + m, k - 1, z + (z - s.at(-2))]), `Pola ×${m} lalu ${sg(c)}. ${N(z)} × ${m} ${op(c)} = ${N(k)}.`]; },
    () => { let d = R(2, 7), dd = R(2, 6); const s = [R(1, 20)], ds = []; while (s.length < 7) { s.push(s.at(-1) + d); ds.push(d); d += dd; } const k = s.pop(), z = s.at(-1); return [seq(s), ...num(k, [z + ds.at(-2), k + dd, k + 1, k - 1, k + 2]), `Selisihnya ${ds.join(', ')}, jadi bertambah ${dd} tiap langkah. ${N(z)} + ${ds.at(-1)} = ${N(k)}.`]; },
    () => { const a = R(2, 9), m = P([2, 3]), s = [R(2, 9)]; for (let i = 0; i < 6; i++) s.push(i % 2 ? s.at(-1) * m : s.at(-1) + a); const k = s.pop(), z = s.at(-1); return [seq(s), ...num(k, [z + a, z * m + a, k + m, k - a, k - 1]), `Pola +${a}, ×${m} berulang. ${N(z)} × ${m} = ${N(k)}.`]; },
    () => { const a = R(2, 9), c = P([-2, -1, 0, 1, 2, 3]), s = [0, 1, 2, 3, 4].map(i => (a + i) ** 2 + c), k = (a + 5) ** 2 + c; return [seq(s), ...num(k, [(a + 6) ** 2 + c, k + 2, k - 1, k - 2 * a, k + 1]), `Kuadrat berurutan ${a}^{2}, ${a + 1}^{2}, …${c ? ` lalu ${sg(c)}` : ''}. ${a + 5}^{2}${c ? ' ' + op(c) : ''} = ${N(k)}.`]; },
    () => { const a = R(1, 8), b = R(12, 22), p = R(2, 4), q = P([-3, -2, -4, 3]); const s = []; for (let i = 0; i < 3; i++) s.push(L(a + i * p), L(b + i * q)); const k = a + 3 * p; return [seq(s), ...words(L(k), SH([1, -1, 2, -2, p + 5]).slice(0, 4).map(d => L(k + d))), `Dua larik: ${s[0]} ${s[2]} ${s[4]} maju ${p}, dan ${s[1]} ${s[3]} ${s[5]} ${q < 0 ? 'mundur ' + -q : 'maju ' + q}. ${s[4]} maju ${p} menjadi ${L(k)}.`]; },
  ],
  aljabar: [
    () => { const x = R(3, 12), y = R(2, 11), k = x * x + y * y, s = x + y, p = x * y; return [`Jika x + y = ${s} dan xy = ${p}, maka x^{2} + y^{2} = …`, ...num(k, [s * s, s * s - p, s * s + 2 * p, k + 2, k - 4]), `x^{2} + y^{2} = (x + y)^{2} − 2xy = ${N(s * s)} − ${N(2 * p)} = ${N(k)}.`]; },
    () => { const x = R(11, 60), y = R(2, 10), k = x * x - y * y; return [`Jika x + y = ${x + y} dan x − y = ${x - y}, maka x^{2} − y^{2} = …`, ...num(k, [(x + y) ** 2, k + 10, k - 10, k + x, x * y]), `x^{2} − y^{2} = (x + y)(x − y) = ${x + y} × ${x - y} = ${N(k)}.`]; },
    () => { const x = R(2, 12), y = R(2, 12), a = R(2, 5), b = R(2, 5), c = R(1, 4); const k = x + y; const d = R(1, 4); if (a * d === b * c) return GEN.aljabar[2](); return [`Jika ${a}x + ${b}y = ${a * x + b * y} dan ${c === 1 ? '' : c}x + ${d === 1 ? '' : d}y = ${c * x + d * y}, maka x + y = …`, ...num(k, [x, y, k + 1, k + 2, k - 2]), `Eliminasi memberi x = ${x} dan y = ${y}. Jumlahnya ${k}.`]; },
    () => { const n = P([80, 120, 150, 200, 240, 250, 400, 500]), a = P([10, 20, 25, 40, 50]), b = P([10, 20, 25, 30]); const k = n * (1 + a / 100) * (1 - b / 100); return [`Bilangan ${n} dinaikkan ${a}%, lalu hasilnya diturunkan ${b}%. Hasil akhirnya …`, ...num(k, [n * (1 + (a - b) / 100), n * (1 + a / 100), n * (1 - b / 100), n, n * (1 + a / 100) - b]), `${n} × ${N(1 + a / 100)} × ${N(1 - b / 100)} = ${N(k)}. Persentasenya dikalikan bertahap, bukan dijumlahkan.`]; },
    () => { const b = P([2, 3, 5, 7]), m = R(3, 9), n = R(3, 9), q = R(2, 6), k = m * n - q * 2; return [`[[(${b}^{${m}})^{${n}}|${b}^{${q}} × ${b}^{${q}}]] = ${b}^{x}. Nilai x adalah …`, ...num(k, [m + n - 2 * q, m * n - q * q, m * n - q, m * n, k + 1]), `Pangkat dari pangkat dikalikan, pembagian mengurangi: ${m} × ${n} − (${q} + ${q}) = ${k}.`]; },
    () => { const a = R(2, 6), b = R(1, 9), x = R(1, 6), y = R(1, 6), f = (u, v) => a * u + u * v - b; const k = f(x, y); return [`Untuk semua bilangan x dan y didefinisikan x ◇ y = ${a}x + xy − ${b}. Nilai ${x} ◇ ${y} adalah …`, ...num(k, [f(y, x), k + b, k + a, k - 1, k + 2 * b]), `${a} × ${x} + ${x} × ${y} − ${b} = ${N(k)}.`]; },
    komparasi,
  ],
  aritmatika: [
    () => { const h = R(2, 20) * 50000, a = P([10, 15, 20, 25, 30]), b = P([5, 10, 20]); const k = Math.round(h * (100 - a) * (100 - b) / 1e4); return [`Harga tas ${RP(h)} didiskon ${a}%, lalu didiskon lagi ${b}%. Berapa yang harus dibayar?`, ...num(k, [h * (100 - a - b) / 100, h * (100 - a) / 100, h * (100 - b) / 100, k + 5000], RP), `${RP(h)} × ${100 - a}% × ${100 - b}% = ${RP(k)}. Diskon bertingkat dikalikan.`]; },
    () => { const m = R(4, 60) * 20000, u = P([10, 20, 25, 30, 40]), rugi = Math.random() < .4, f = 1 + (rugi ? -u : u) / 100; return [`Barang dijual seharga ${RP(m * f)} dan pedagang ${rugi ? 'rugi' : 'untung'} ${u}% dari harga beli. Berapa harga belinya?`, ...num(m, [m * f * (1 + (rugi ? u : -u) / 100), m * f, m + 20000, m - 20000], RP), `Harga jual = ${N(f * 100)}% harga beli. ${RP(m * f)} : ${N(f)} = ${RP(m)}.`]; },
    () => { const a = R(4, 9) * 10, b = R(3, 8) * 10, t = R(2, 6) / 2; const k = t * 60, jam = m => `${8 + Math.floor(m / 60)}`.padStart(2, '0') + '.' + `${m % 60}`.padStart(2, '0'); return [`Jarak kota A dan B ${N((a + b) * t)} km. Ani dari A dengan ${a} km/jam dan Beni dari B dengan ${b} km/jam berangkat pukul 08.00 saling mendekat. Pukul berapa mereka berpapasan?`, ...words(jam(k), SH([k + 30, k - 15, k + 15, k + 45, k + 60]).slice(0, 4).map(jam)), `Waktu = jarak : jumlah kecepatan = ${N((a + b) * t)} : ${a + b} = ${N(t)} jam. Pukul ${jam(k)}.`]; },
    () => { const d = P([10, 20, 30]), v = d * R(Math.ceil(40 / d), Math.floor(80 / d)), h = P([1, 2]), k = v * h / d * (v + d); return [`Bus berangkat dengan kecepatan ${v} km/jam. Mobil menyusul ${h} jam kemudian dengan ${v + d} km/jam lewat jalan yang sama. Pada jarak berapa km bus tersusul?`, ...num(k, [v * h, k + v, k - v, k + d, v * h / d * v]), `Selisih jarak ${v * h} km. Waktu menyusul ${v * h} : ${d} = ${N(v * h / d)} jam. Jarak ${v + d} × ${N(v * h / d)} = ${N(k)} km.`]; },
    () => { const [a, b, k] = P([[3, 6, 2], [6, 12, 4], [4, 12, 3], [10, 15, 6], [12, 6, 4], [20, 30, 12], [12, 24, 8], [15, 30, 10], [20, 5, 4], [9, 18, 6]]); return [`Tono menyelesaikan pekerjaan dalam ${a} jam, Rudi dalam ${b} jam. Jika bekerja bersama, pekerjaan selesai dalam … jam`, ...num(k, [(a + b) / 2, a + b, Math.abs(a - b), k + 1, k + 2]), `[[${a} × ${b}|${a} + ${b}]] = [[${a * b}|${a + b}]] = ${k} jam.`]; },
    () => { const p = SH([2, 3, 4, 5, 7, 8]).slice(0, 3), u = R(2, 30) * 5000, d = Math.abs(p[0] - p[2]), t = p[0] + p[1] + p[2]; return [`Uang Ayu : Bima : Citra = ${p.join(' : ')}. Selisih uang Ayu dan Citra ${RP(d * u)}. Jumlah uang mereka bertiga …`, ...num(t * u, [d * u * t, (t + 1) * u, (t - 1) * u, (t - 2) * u, p[1] * u], RP), `Selisih ${d} bagian = ${RP(d * u)}, satu bagian ${RP(u)}. Total ${t} bagian = ${RP(t * u)}.`]; },
    () => { const n = R(4, 8), g = R(1, 3), r = R(60, Math.min(85, 90 - (n + 1) * g)), k = r + (n + 1) * g; return [`Rata-rata nilai ${n} ulangan adalah ${r}. Berapa nilai ulangan berikutnya agar rata-ratanya menjadi ${r + g}?`, ...num(k, [r + g, r + n * g, k + 1, k - 2, k + g]), `Total baru ${n + 1} × ${r + g} = ${(n + 1) * (r + g)}, total lama ${n} × ${r} = ${n * r}. Selisihnya ${k}.`]; },
    () => { const o = R(4, 12), h = R(3, 10), k0 = P([2, 3, 4]); const o2 = o * k0, h2 = h * k0; return [`Pekerjaan selesai oleh ${o2} orang dalam ${h} hari. Berapa orang dibutuhkan agar selesai dalam ${h2} hari?`, ...num(o, [o2 * k0, o2, o + 1, o + 2, o - 1]), `Perbandingan terbalik: ${o2} × ${h} = n × ${h2}, jadi n = ${o}.`]; },
  ],
  silogisme: [
    () => { const [a, b, c] = P(RANTAI); return [`Jika ${a[0]}, maka ${b[0]}.\nJika ${b[0]}, maka ${c[0]}.\n${cap(c[1])}.`, ...words(cap(a[1]), [cap(a[0]), cap(b[0]), `${cap(a[0])} tetapi ${c[1]}`, 'Tidak dapat disimpulkan']), `Akibat terakhir tidak terjadi, jadi sebabnya tidak terjadi (modus tollens dua kali). Kesimpulan: ${a[1]}.`]; },
    () => { const [a, b, c] = P(RANTAI); return [`Jika ${a[0]}, maka ${b[0]}.\nJika ${b[0]}, maka ${c[0]}.\n${cap(c[0])}.`, ...words('Tidak dapat disimpulkan', [cap(a[0]), cap(b[0]), cap(a[1]), cap(b[1])]), `Yang diketahui akibatnya. Akibat bisa muncul dari sebab lain, jadi tidak dapat disimpulkan.`]; },
    () => { const [a, b, c] = P(RANTAI); return [`Jika ${a[0]}, maka ${b[0]}.\nJika ${b[0]}, maka ${c[0]}.`, ...words(`Jika ${c[1]}, maka ${a[1]}`, [`Jika ${c[0]}, maka ${a[0]}`, `Jika ${a[1]}, maka ${c[1]}`, `Jika ${b[0]}, maka ${a[0]}`, `Jika ${a[0]}, maka ${c[1]}`]), `Rantainya: ${a[0]} → ${c[0]}. Yang setara hanya kontraposisinya: ${c[1]} → ${a[1]}.`]; },
    () => { const [m, p, s] = P(KELAS); return [`Semua ${m} ${p}.\nSebagian ${s} adalah ${m}.`, ...words(`Sebagian ${s} ${p}`, [`Semua ${s} ${p}`, `Semua ${s} tidak ${p}`, `Semua yang ${p} adalah ${m}`, 'Tidak dapat disimpulkan']), `Penengah "${m}" menyilang sehingga hilang. Semua + sebagian = sebagian.`]; },
    () => { const [m, p, s] = P(KELAS); return [`Semua ${m} ${p}.\nSebagian ${s} tidak ${p}.`, ...words(`Sebagian ${s} bukan ${m}`, [`Semua ${s} bukan ${m}`, `Sebagian ${s} adalah ${m}`, `Semua ${s} adalah ${m}`, `Sebagian ${m} tidak ${p}`]), `Penengah "${p}" sama-sama di kanan. Subjek diambil dari premis negatif, dan kesimpulannya negatif.`]; },
    () => { const [m, p, s] = P(KELAS); return [`Semua ${m} ${p}.\nSebagian ${s} ${p}.`, ...words('Tidak dapat disimpulkan', [`Sebagian ${s} adalah ${m}`, `Semua ${s} adalah ${m}`, `Sebagian ${s} bukan ${m}`, `Semua ${m} adalah ${s}`]), `Penengah sama-sama di kanan dan kedua premis positif, jadi tidak ada kesimpulan yang pasti.`]; },
    () => { const [m, p, s] = P(KELAS), b = Math.random() < .5; return b ? [`Jika pernyataan "Semua ${m} ${p}" salah, maka …`, ...words(`Sebagian ${m} tidak ${p}`, [`Semua ${m} tidak ${p}`, `Tidak ada ${m} yang ${p}`, `Semua yang ${p} adalah ${m}`, 'Tidak dapat disimpulkan']), 'Negasi "semua A adalah B" adalah "sebagian A bukan B".'] : [`Jika pernyataan "Tidak ada ${m} yang ${p}" salah, maka …`, ...words(`Sebagian ${m} ${p}`, [`Semua ${m} ${p}`, `Semua ${m} tidak ${p}`, `Sebagian ${m} tidak ${p}`, 'Tidak dapat disimpulkan']), '"Tidak ada A yang B" berarti semua A bukan B. Negasinya sebagian A adalah B.']; },
  ],
  analitik: [
    () => { const n = SH(['Adi', 'Bela', 'Caca', 'Dodi', 'Eka', 'Fajar', 'Gita', 'Hana']).slice(0, 5), [lebih, kurang, sifat] = P([['lebih tinggi', 'lebih pendek', 'tinggi'], ['lebih tua', 'lebih muda', 'tua'], ['lebih berat', 'lebih ringan', 'berat']]);
      const c = [0, 1, 2, 3].map(i => Math.random() < .5 ? `${n[i]} ${lebih} dari ${n[i + 1]}.` : `${n[i + 1]} ${kurang} dari ${n[i]}.`), i = R(1, 3);
      return [SH(c).join(' ') + `\nSiapa yang ter${sifat} ke-${i + 1}?`, SH(n), -1, `Urutan dari yang ter${sifat}: ${n.join(', ')}.`, n[i]]; },
    () => { const n = SH(['Ari', 'Beni', 'Cika', 'Dewi', 'Evan', 'Fitri']); // melingkar: kursi i berhadapan dengan i+3
      return [`Enam orang duduk melingkar menghadap ke tengah meja. ${n[0]} berhadapan dengan ${n[3]}. ${n[1]} duduk di antara ${n[0]} dan ${n[2]}. ${n[4]} berhadapan dengan ${n[1]}.\nSiapa yang berhadapan dengan ${n[5]}?`, SH(n.slice(0, 5)), -1, `Urutan melingkar: ${n.join(', ')}. ${n[5]} berhadapan dengan ${n[2]}.`, n[2]]; },
  ],
  kecukupan: [
    () => { const d = R(2, 9), s = 2 * R(13, 26) + d; return [`Berapakah umur Rani?\n(1) Jumlah umur Rani dan Sari ${s} tahun\n(2) Umur Rani ${d} tahun lebih tua dari Sari`, CUKUP, 2, 'Dua bilangan yang tidak diketahui membutuhkan dua persamaan berbeda.']; },
    () => { const x = R(2, 9), a = R(2, 6), b = R(1, 9); return [`Berapakah nilai x?\n(1) ${a}x + ${b} = ${a * x + b}\n(2) x^{2} = ${x * x}`, CUKUP, 0, `(1) memberi x = ${x}. (2) memberi x = ${x} atau −${x}, jadi tidak pasti.`]; },
    () => { const x = R(2, 9), a = R(2, 6); return [`Berapakah nilai x?\n(1) x^{2} = ${x * x}\n(2) ${a}x = ${a * x}`, CUKUP, 1, `(2) memberi x = ${x}. (1) memberi dua kemungkinan.`]; },
    () => { const s = R(4, 15); return [`Berapakah luas sebuah persegi?\n(1) Keliling persegi ${4 * s} cm\n(2) Panjang sisinya ${s} cm`, CUKUP, 3, `Masing-masing langsung menentukan sisi ${s} cm, jadi luasnya ${s * s} cm^{2}.`]; },
    () => { const s = R(8, 30); return [`Berapakah nilai x?\n(1) x + y = ${s}\n(2) 3x + 3y = ${3 * s}`, CUKUP, 4, 'Persamaan (2) hanya tiga kali persamaan (1), jadi tidak ada informasi baru.']; },
    () => { const l = R(3, 12), m = P([2, 3]); return [`Berapakah luas sebuah persegi panjang?\n(1) Kelilingnya ${2 * (l + m * l)} cm\n(2) Panjangnya ${m} kali lebarnya`, CUKUP, 2, `Digabung: 2(${m}l + l) = ${2 * (l + m * l)}, l = ${l}, luas ${m * l * l} cm^{2}. Sendiri-sendiri tidak cukup.`]; },
  ],
};
const cap = s => s[0].toUpperCase() + s.slice(1);
const RANTAI = [
  [['hujan turun', 'hujan tidak turun'], ['jalan menjadi licin', 'jalan tidak menjadi licin'], ['pengendara mengurangi kecepatan', 'pengendara tidak mengurangi kecepatan']],
  [['Dina belajar rutin', 'Dina tidak belajar rutin'], ['nilai Dina naik', 'nilai Dina tidak naik'], ['Dina menerima beasiswa', 'Dina tidak menerima beasiswa']],
  [['harga beras naik', 'harga beras tidak naik'], ['pemerintah membuka operasi pasar', 'pemerintah tidak membuka operasi pasar'], ['stok gudang berkurang', 'stok gudang tidak berkurang']],
  [['listrik padam', 'listrik tidak padam'], ['genset menyala', 'genset tidak menyala'], ['tagihan solar bertambah', 'tagihan solar tidak bertambah']],
  [['bus terlambat', 'bus tidak terlambat'], ['Raka naik ojek', 'Raka tidak naik ojek'], ['uang jajan Raka berkurang', 'uang jajan Raka tidak berkurang']],
  [['musim panen tiba', 'musim panen belum tiba'], ['petani merekrut buruh', 'petani tidak merekrut buruh'], ['warung desa ramai', 'warung desa tidak ramai']],
  [['museum mengadakan pameran', 'museum tidak mengadakan pameran'], ['tempat parkir penuh', 'tempat parkir tidak penuh'], ['petugas membuka lahan tambahan', 'petugas tidak membuka lahan tambahan']],
  [['Sinta lolos wawancara', 'Sinta tidak lolos wawancara'], ['Sinta pindah ke Bandung', 'Sinta tidak pindah ke Bandung'], ['Sinta menyewa kamar kos', 'Sinta tidak menyewa kamar kos']],
];
const KELAS = [
  ['peneliti', 'berpikir kritis', 'penulis'], ['atlet renang', 'berlatih setiap pagi', 'mahasiswa'], ['anggota koperasi', 'membayar iuran', 'pedagang pasar'],
  ['penerima beasiswa', 'mengikuti pembinaan', 'pengurus organisasi'], ['pramusaji hotel', 'memakai seragam', 'warga kampung itu'], ['dokter hewan', 'menyukai binatang', 'dosen'],
  ['pemain orkestra', 'membaca not balok', 'guru musik'], ['relawan bencana', 'mengikuti pelatihan', 'pegawai kantor itu'],
];
const TOPIK_GEN = Object.keys(GEN);
function buat(topic, f = P(GEN[topic])) {
  const r = f(), k = r[4] ? r[1].indexOf(r[4]) : r[2];
  return { id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), topic, lv: 2, src: 'Soal otomatis', q: r[0], o: r[1], k, x: r[3] };
}
function buatSet(n, topik, ada = [], f) { // n questions that differ from each other and from those in ada
  const teks = new Set(ada.map(q => q.q)), l = [];
  for (let i = 0; i < n; i++) { let q, h, c = 0; do { q = buat(topik(i), f); h = periksa(q); } while ((teks.has(q.q) || h.sebab.length) && ++c < 100); if (h.st === 'tolak') continue; if (h.st === 'ok') q.st = 'ok'; teks.add(q.q); l.push(q); }
  return l;
}
