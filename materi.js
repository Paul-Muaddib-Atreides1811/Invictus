// Ringkasan materi per topik. Blok: teks = paragraf, array = daftar, {t} = tabel, {q, x} = contoh dan pembahasan.
const TOPIK = {
  aljabar: 'Aljabar', aritmatika: 'Aritmatika', deret: 'Deret', silogisme: 'Silogisme',
  analitik: 'Analitik', analogi: 'Analogi', kecukupan: 'Kecukupan data', bacaan: 'Bacaan',
};
const RINGKAS = {
  aljabar: 'Operasi hitung, pangkat, persamaan, dan perbandingan kolom',
  aritmatika: 'Satuan, persen, untung rugi, kecepatan, dan rata-rata',
  deret: 'Deret angka, deret huruf, dan angka berpola',
  silogisme: 'Menarik kesimpulan dari dua premis atau lebih',
  analitik: 'Urutan, posisi duduk, dan pembagian kelompok',
  analogi: 'Hubungan antara pasangan kata',
  kecukupan: 'Menilai cukup tidaknya informasi untuk menjawab',
  bacaan: 'Memahami teks dan memilih simpulan yang didukung',
};
const MATERI = {
  aljabar: [
    { h: 'Urutan operasi', b: ['Kurung, lalu pangkat dan akar, lalu kali dan bagi dari kiri, terakhir tambah dan kurang.', { q: '25 + 100 − 125 × 100 : 50 = …', x: 'Hitung 125 × 100 : 50 = 250 dulu. Hasilnya 125 − 250 = −125.' }] },
    { h: 'Identitas yang paling sering keluar', b: [{ t: [['(a + b)^{2}', 'a^{2} + 2ab + b^{2}'], ['(a − b)^{2}', 'a^{2} − 2ab + b^{2}'], ['a^{2} − b^{2}', '(a + b)(a − b)'], ['x^{2} + y^{2}', '(x + y)^{2} − 2xy'], ['(x − y)^{2}', '(x + y)^{2} − 4xy']] }, { q: 'x + y = 7 dan xy = 12. Berapa x^{2} + y^{2}?', x: '7^{2} − 2 × 12 = 25. Tidak perlu mencari x dan y.' }] },
    { h: 'Pangkat dan akar', b: [{ t: [['a^{m} × a^{n}', 'a^{m + n}'], ['a^{m} : a^{n}', 'a^{m − n}'], ['(a^{m})^{n}', 'a^{m × n}'], ['a^{−n}', '[[1|a^{n}]]'], ['a^{m/n}', 'akar pangkat n dari a^{m}']] }, 'Untuk membandingkan bilangan berpangkat, samakan pangkatnya atau samakan bilangan pokoknya.', { q: 'Mana yang terbesar: 4^{20} atau 3^{30}?', x: '4^{20} = 16^{10} dan 3^{30} = 27^{10}. Jadi 3^{30}.' }] },
    { h: 'Perkiraan cepat', b: ['Soal "paling mendekati" tidak perlu dihitung tepat. Ubah persen ke pecahan dan bulatkan.', { t: [['12,5%', '[[1|8]]'], ['16,67%', '[[1|6]]'], ['33,33%', '[[1|3]]'], ['37,5%', '[[3|8]]'], ['66,67%', '[[2|3]]'], ['87,5%', '[[7|8]]']] }] },
    { h: 'Perbandingan kolom', b: [['Coret bagian yang sama di kedua kolom sebelum menghitung.', 'p% dari q selalu sama dengan q% dari p.', 'Jika ada variabel kuadrat seperti x^{2} = 9, ingat dua kemungkinan: 3 dan −3.', 'Uji bilangan positif, negatif, nol, dan pecahan sebelum memilih "tidak dapat ditentukan".']] },
    { h: 'Batas nilai (interval)', b: ['Untuk xy, kalikan keempat pasangan ujung lalu ambil yang terkecil dan terbesar.', { q: '−5 < x < 2 dan −3 < y < 1. Di mana letak xy?', x: 'Hasil kali ujung: 15, −5, −6, 2. Jadi −6 < xy < 15.' }] },
  ],
  aritmatika: [
    { h: 'Satuan yang perlu dihafal', b: [{ t: [['1 lusin', '12 buah'], ['1 kodi', '20 buah'], ['1 gros', '144 buah'], ['1 rim', '500 lembar'], ['1 ton', '1.000 kg'], ['1 kuintal', '100 kg'], ['1 pon', '0,5 kg'], ['1 ons', '0,1 kg'], ['1 hektare', '1 hm^{2} = 10.000 m^{2}'], ['1 are', '1 dam^{2} = 100 m^{2}'], ['1 liter', '1 dm^{3}'], ['1 abad', '100 tahun'], ['1 windu', '8 tahun'], ['1 lustrum', '5 tahun']] }] },
    { h: 'Persen, untung, dan diskon', b: [['Harga jual = (100% + untung) × harga beli, atau (100% − rugi) × harga beli.', 'Harga awal = harga setelah diskon : (100% − diskon).', 'Diskon bertingkat dikalikan, tidak dijumlahkan.', 'Bunga n bulan = [[n|12]] × bunga setahun × modal.'], { q: 'Diskon 15% lalu 10% dari Rp100.000', x: '100.000 × 0,85 × 0,9 = Rp76.500, bukan Rp75.000.' }] },
    { h: 'Jarak, kecepatan, waktu', b: [{ t: [['Jarak', 'K × W'], ['Berpapasan', 'W = jarak : (K_{1} + K_{2})'], ['Berpapasan, beda waktu berangkat', 'W = (jarak − selisih jarak) : (K_{1} + K_{2})'], ['Menyusul', 'W = selisih jarak : (K_{2} − K_{1})'], ['Selisih jarak', 'selisih waktu × K_{1}']] }, 'Kurangi dulu waktu istirahat dari waktu perjalanan.'] },
    { h: 'Perbandingan', b: [['Senilai: dua besaran naik bersama, seperti barang dan harga.', 'Berbalik nilai: satu naik yang lain turun, seperti pekerja dan hari.', 'Bekerja bersama: waktu = [[a × b|a + b]].', 'Jika dua perbandingan memuat orang yang sama, samakan dulu bagian orang itu.'], { q: 'Jabir : Rian = 3 : 4 dan Rian : Amin = 3 : 2', x: 'Samakan Rian menjadi 12: Jabir 9, Rian 12, Amin 8.' }] },
    { h: 'Rata-rata', b: ['Hitung selisih tiap nilai terhadap target, bukan jumlah totalnya.', { q: 'Nilai 78, 86, 88, 91. Berapa nilai kelima agar rata-rata 85?', x: 'Selisih −7 + 1 + 3 + 6 = +3. Nilai kelima 85 − 3 = 82.' }] },
    { h: 'Barisan', b: [{ t: [['Aritmatika, suku ke-n', 'a + (n − 1)b'], ['Aritmatika, jumlah', '[[n|2]] × (suku pertama + suku terakhir)'], ['Geometri, suku ke-n', 'a × r^{n − 1}'], ['Rata-rata barisan aritmatika', '(suku pertama + suku terakhir) : 2']] }] },
  ],
  deret: [
    { h: 'Langkah mencari pola', b: [['Hitung selisih antarsuku. Kecil dan teratur berarti tambah kurang, besar berarti kali atau pangkat.', 'Anggap satu larik dulu. Jika gagal, pecah menjadi dua larik, lalu tiga.', 'Cek apakah tiap suku jumlah dua suku sebelumnya (Fibonacci).', 'Jika angkanya tidak rapi, hitung selisih dari selisihnya (bertingkat).', 'Pola harus cocok untuk semua suku, tidak boleh ada yang dilewati.']] },
    { h: 'Jenis deret angka', b: [{ t: [['Fibonacci', '4  7  11  18  29  47  76'], ['Satu larik, operasi berurutan', '18  9  3  8  4  2  7 (:2, √, +5)'], ['Dua larik', '12  7  9  10  6  13  3  16 (−3 dan +3)'], ['Tiga larik', '19  22  23  23  19  23  27  16  23 (+4, −3, tetap)'], ['Bertingkat', '1  11  24  39  60 (lihat selisihnya)']] }, 'Dua larik dengan selisih tetap paling sering muncul bila angkanya naik turun bergantian.'] },
    { h: 'Deret huruf', b: ['Ubah huruf menjadi nomor urut. Hafal jangkar EJOTY.', { t: [['E', 'J', 'O', 'T', 'Y'], ['5', '10', '15', '20', '25']] }, 'Deret huruf hampir selalu berupa larik: satu, dua, atau tiga.', { q: 'U, F, R, K, O, P, …, …', x: 'Larik pertama U R O L (−3), larik kedua F K P U (+5). Jawabannya L, U.' }] },
    { h: 'Operasi yang berubah', b: ['Pengali atau penambah bisa ikut naik: ×1, ×2, ×3 atau +1, −2, +3, ×4.', { q: '3, 4, 10, …, 136', x: '×1 + 1, ×2 + 2, ×3 + 3, ×4 + 4. Yang hilang 33.' }] },
    { h: 'Angka berpola', b: ['Untuk gambar atau tabel, uji pola pada kelompok yang lengkap: atas ke bawah, kiri ke kanan, lalu tepi ke tengah. Baru terapkan pada yang kosong.'] },
  ],
  silogisme: [
    { h: 'Mengenali kalimat', b: [{ t: [['Universal', 'semua, setiap, seluruh, tidak ada'], ['Partikular', 'sebagian, beberapa, sementara, tidak semua, nama orang'], ['Negatif', 'bukan, tidak']] }, ['Tidak ada A yang B = semua A bukan B.', 'Tidak semua A adalah B = sebagian A bukan B.', 'Semua A adalah B = semua yang bukan B bukan A.', 'Semua A adalah B tidak sama dengan semua B adalah A.']] },
    { h: 'Hukum menarik kesimpulan', b: [{ t: [['Semua + semua', 'semua'], ['Semua + sebagian', 'sebagian'], ['Sebagian + sebagian', 'tidak bisa disimpulkan'], ['Positif + negatif', 'negatif'], ['Negatif + negatif', 'tidak bisa disimpulkan']] }] },
    { h: 'Posisi penengah', b: ['Penengah adalah kata yang muncul di kedua premis.', { t: [['Menyilang', 'Penengah dihapus. Subjek dan predikat sesuai premis asal.'], ['Sama-sama di kanan', 'Penengah dihapus. Subjek dari premis negatif. Jika keduanya positif, tidak bisa disimpulkan.'], ['Sama-sama di kiri', 'Penengah boleh tetap ada, atau dihapus dan hasilnya "sebagian".']] }, { q: 'Semua A adalah B. Semua A adalah C.', x: 'Model SIMAK UI: semua A adalah B dan C. Model Bappenas: sebagian B adalah C.' }] },
    { h: 'Kalimat majemuk', b: [{ t: [['Modus ponens', 'Jika P maka Q. P terjadi, jadi Q.'], ['Modus tollens', 'Jika P maka Q. Q tidak terjadi, jadi P tidak terjadi.'], ['Rantai', 'Jika P maka Q, jika Q maka R. Jadi jika P maka R.']] }, 'Jika yang diketahui hanya Q terjadi, P tidak dapat disimpulkan. Ini jebakan yang paling sering dipakai.'] },
    { h: 'Setara dan negasi', b: [{ t: [['Jika P maka Q', 'setara: jika tidak Q maka tidak P'], ['Jika P maka Q', 'setara: tidak P atau Q'], ['Negasi "jika P maka Q"', 'P dan tidak Q'], ['Negasi "P atau Q"', 'tidak P dan tidak Q'], ['Negasi "P dan Q"', 'tidak P atau tidak Q'], ['Negasi "semua A adalah B"', 'sebagian A bukan B']] }] },
    { h: 'Dilema (khas TPA Unair)', b: [{ t: [['Konstruktif', 'Jika P maka Q, jika R maka S. P atau R, jadi Q atau S.'], ['Destruktif', 'Jika P maka Q, jika R maka S. Tidak Q atau tidak S, jadi tidak P atau tidak R.']] }] },
  ],
  analitik: [
    { h: 'Urutan mengerjakan', b: [['Baca pertanyaannya dulu, lalu opsinya, baru teksnya.', 'Gambar bagan sederhana: garis untuk urutan, kotak untuk meja, tabel untuk pembagian.', 'Mulai dari petunjuk yang paling pasti, simpan yang bercabang untuk akhir.']] },
    { h: 'Kapan memakai eliminasi', b: [['Soal pemilihan atau pengelompokan.', 'Soal urutan paling awal atau paling akhir.', 'Soal urutan lengkap dari awal sampai akhir.'], 'Pakai satu petunjuk untuk mencoret opsi, lalu lanjut ke petunjuk berikutnya.'] },
    { h: 'Mencoba kemungkinan', b: ['Pada soal pembagian tim, andaikan satu kemungkinan. Jika bertentangan dengan aturan, kemungkinan sebaliknya yang benar.', { q: 'Jika A di tim 1 maka B di tim 2. B ternyata di tim 1.', x: 'A tidak mungkin di tim 1, jadi A di tim 2.' }] },
    { h: 'Duduk melingkar', b: ['Tulis nomor kursi searah jarum jam. Untuk enam orang, kursi 1 berhadapan dengan 4, 2 dengan 5, 3 dengan 6.'] },
  ],
  analogi: [
    { h: 'Buat kalimat penghubung', b: ['Susun satu kalimat yang menjelaskan hubungan kedua kata, lalu pakai kalimat yang sama pada tiap opsi dengan urutan yang sama.', { q: 'Bait : Puisi', x: '"Bait adalah bagian dari puisi." Loteng adalah bagian dari bangunan.' }] },
    { h: 'Hubungan yang sering muncul', b: [{ t: [['Bagian dan keseluruhan', 'kaca : jendela'], ['Profesi dan alat', 'dokter : stetoskop'], ['Benda dan fungsi', 'alarm : memperingatkan'], ['Sebab dan akibat', 'stagnasi : ketertinggalan'], ['Bahan dan hasil', 'beras : bubur'], ['Jenis dan golongan', 'geologi : ilmu'], ['Satuan', 'umur : tahun'], ['Tempat', 'tentara : barak'], ['Sinonim atau antonim', 'ikhlas : tulus, angguk : geleng'], ['Tingkatan', 'hemat : kikir']] }] },
    { h: 'Bila dua opsi terlihat benar', b: [['Perjelas kalimat penghubung: alat atau bahan, fungsi atau cara kerja.', 'Cek kelas kata. Jika pasangannya kata kerja, jawabannya juga kata kerja.', 'Cek arah. "Sebab : akibat" berbeda dengan "akibat : sebab".']] },
  ],
  kecukupan: [
    { h: 'Yang ditanyakan', b: ['Anda tidak perlu menghitung jawabannya, hanya memutuskan apakah jawabannya bisa dipastikan.'] },
    { h: 'Urutan memeriksa', b: [['Catat informasi yang kurang dari soal.', 'Uji pernyataan (1) saja, abaikan (2).', 'Uji pernyataan (2) saja, abaikan (1).', 'Jika keduanya gagal sendiri-sendiri, baru gabungkan.']] },
    { h: 'Arti pilihan jawaban', b: [{ t: [['A', '(1) saja cukup'], ['B', '(2) saja cukup'], ['C', 'cukup bila digabung'], ['D', 'masing-masing cukup'], ['E', 'tetap tidak cukup']] }] },
    { h: 'Jebakan', b: [['Pernyataan yang memberi dua kemungkinan nilai, seperti x^{2} = 9, tidak cukup.', 'Dua persamaan yang sebenarnya sama tidak menambah informasi.', 'Rentang nilai tidak sama dengan satu nilai pasti.']] },
  ],
  bacaan: [
    { h: 'Urutan membaca', b: [['Baca pertanyaannya dulu.', 'Baca opsi dan tandai kata kuncinya.', 'Baca teks untuk mencari kata kunci itu, atau langsung ke bagian data.']] },
    { h: 'Mencoret opsi', b: [['Coret opsi dengan kata mutlak seperti "semua", "pasti", "selalu", kecuali teks menyebutnya.', 'Coret opsi yang mungkin benar di dunia nyata tetapi tidak ada di teks.', 'Pada soal "kecuali", tandai tiap opsi yang benar. Yang tersisa jawabannya.']] },
    { h: 'Soal kebijakan', b: ['Pilih opsi yang menangani penyebab dan dampak yang disebut teks. Hindari yang ekstrem: menghentikan semuanya, atau tidak berbuat apa-apa.'] },
  ],
};
