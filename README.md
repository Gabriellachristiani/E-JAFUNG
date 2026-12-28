# Portal Jafung

Prototipe interaktif E-JAFUNG untuk pembelajaran dan simulasi proses jabatan fungsional ASN bidang keuangan dan barang milik negara. Nama jabatan A dan B, jenjang, materi, dan skenario latihan merupakan data ilustratif. Portal tidak menerima pengajuan resmi dan tidak menetapkan kelayakan.

## Menjalankan di komputer

Ekstrak seluruh ZIP ke satu folder. Klik dua kali `index.html` di folder itu, lalu buka dengan peramban modern yang mengaktifkan JavaScript. Simpan berkas pendukung dalam susunan aslinya. Tidak ada instalasi paket, proses build, akun, atau koneksi database.

Jika menerima juga versi mandiri berupa satu berkas HTML di luar ZIP, cukup gunakan berkas mandiri itu saja. Kedua versi mempunyai fungsi yang sama.

## Menayangkan melalui GitHub Pages

1. Buka [GitHub](https://github.com/new) lalu buat repositori, misalnya `portal-jafung`. Gunakan akun dan pengaturan visibilitas yang sesuai untuk materi yang akan ditampilkan.
2. Di tab **Code**, gunakan **Add file → Upload files**. Pada repositori baru yang kosong, gunakan tautan **uploading an existing file**.
3. Unggah isi folder hasil ekstraksi. Pastikan `index.html` berada di tingkat paling atas dan sejajar dengan `app.js`, `data.js`, `style.css`, `hero.svg`, kedua font TTF, dan `OFL.txt`. Jangan unggah ZIP sebagai pengganti isi folder. Jika memakai versi mandiri, cukup unggah satu `index.html` tersebut.
4. Simpan melalui **Commit changes** ke cabang utama.
5. Buka **Settings → Pages**. Di **Build and deployment**, pilih **Deploy from a branch**, pilih cabang yang memuat berkas (biasanya `main`) dan folder **/(root)**. Klik **Save**.
6. Setelah proses publikasi berhasil, buka tautan yang ditampilkan di halaman **Pages**. Uji ulang pencarian, panduan, dan simulasi di situs yang ditayangkan.

Jika halaman menampilkan 404, periksa lokasi dan huruf kecil pada nama `index.html`, cabang yang dipilih, dan status penerbitan di **Actions**. Jika tampilan tanpa gaya, periksa apakah semua aset ikut terunggah. [Panduan sumber penerbitan GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Batas penggunaan

- Gunakan hanya konten yang boleh diakses publik. Jangan masukkan NIP, berkas internal, kata sandi, atau kunci API ke repositori. Halaman Pages dapat diakses publik walaupun repositori bersifat privat. Konfirmasikan izin publikasi instansi sebelum menggunakan identitas dan materi resmi.
- Portal tidak menyimpan pilihan pengguna ke server, cookie, atau penyimpanan lokal. Muat ulang halaman untuk memulai sesi baru. Konten situs dibaca dari berkas statis. Layanan hosting tetap dapat mencatat permintaan halaman.
- Pusat Pembelajaran menyediakan modul materi dan kuis berdasarkan jabatan. Modul dan skenario saat ini bersifat ilustratif.
- Simulasi Proses Pengajuan menyediakan latihan bertahap untuk pengangkatan, kenaikan jenjang, dan persiapan uji kompetensi. Skor latihan bukan hasil penilaian resmi.
- Progres belajar hanya disimpan di memori halaman selama sesi. Belum ada akun, database, atau penyimpanan lintas perangkat.
- “Tanya AI” masih menggunakan percakapan yang telah disiapkan, bukan layanan AI yang terhubung.
- Regulasi hanya dapat ditampilkan setelah sumber resmi dan status keberlakuannya diverifikasi. Materi contoh tidak dapat dipakai untuk keputusan kepegawaian.

## Mengubah isi

Edit versi ZIP agar konten dan tampilan mudah dipisah. Semua perubahan pada GitHub perlu disimpan melalui commit.

| Berkas | Kegunaan |
| --- | --- |
| index.html | Struktur halaman utama |
| data.js | Profil simulasi, topik, daftar periksa, FAQ, jawaban asisten dan referensi |
| learning.js | Modul e-learning, kuis, simulasi proses pengajuan, evaluasi, dan progres sesi |
| app.js | Navigasi, pemilihan jalur, pencarian, perhitungan dan pencetakan |
| style.css | Warna, tata letak desktop dan ponsel, serta aturan cetak A4 |
| hero.svg | Ilustrasi vektor dari halaman 7 desain Jafung yang diberikan |
| Manrope_*.ttf dan OFL.txt | Font cadangan Manrope beserta lisensi. Situs mendahulukan Plus Jakarta Sans jika tersedia di perangkat. |

Untuk menambah materi pembelajaran, kembangkan koleksi `modules` pada `learning.js` dengan tujuan belajar, materi, dan kuis. Skenario simulasi dikelola pada objek `tracks` di berkas yang sama. Setiap objek jabatan pada `data.js` dapat memiliki `learningPractice` berisi `caseTitle`, `caseContext`, `challenge`, `evidence`, dan `reflection`; bagian ini ditampilkan sebagai studi kasus kontekstual pada modul. Tambahkan satu konfigurasi untuk setiap jabatan resmi yang sudah diverifikasi. Progres penyelesaian modul dipisahkan per jabatan selama sesi browser. Gunakan regulasi yang telah diperiksa dan cantumkan sumber serta status keberlakuannya sebelum menjadikannya materi rujukan.

- Setiap entri `regulations` memuat `title`, `number`, `year`, `publisher`, `topic`, `job`, `description`, `checked` (tanggal pengecekan), dan `url`.

## Pemeriksaan setelah publikasi

- Buka Pusat Pembelajaran, pilih jabatan, selesaikan satu modul dengan jawaban benar, dan pastikan progres bertambah.
- Buka Simulasi Pengajuan, coba jalur pengangkatan, kenaikan jenjang, dan uji kompetensi. Pastikan pembahasan dan skor tampil.
- Buka Progres Belajar dan pastikan modul yang selesai ditandai.
- Buka Kenaikan Jenjang, pilih Contoh Jabatan A, A1 dan A2. Buka rincian jenjang, lanjutkan ke daftar, lalu centang dua tugas. Periksa hasil **Cetak daftar → Cetak / Simpan PDF**. Pilih ukuran A4 dan nonaktifkan header serta footer peramban bila perlu.
- Kembali ke daftar. Ubah jabatan, batalkan konfirmasi, lalu ulangi dan setujui. Pastikan centang lama hilang hanya setelah konfirmasi.
- Bandingkan A dan B dari direktori. Buka profil B dan periksa jalur B1 ke B2. Posisi terakhir tidak menawarkan jenjang tujuan.
- Pada Simulasi angka kredit, masukkan 75,5 dan 100. Hasil seharusnya 24,5 tersisa dengan capaian 75,5%. Coba juga 110 dan 100, nilai negatif, dan target nol.
- Coba pada ponsel dan desktop. Periksa menu, tombol kembali, dan penutupan dialog dengan Escape.

Pengujian akhir tetap perlu dilakukan pada browser desktop dan perangkat seluler sebelum digunakan lebih luas.
