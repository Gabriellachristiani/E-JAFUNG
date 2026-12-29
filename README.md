# Portal Jafung

Prototipe interaktif E-JAFUNG untuk pembelajaran dan simulasi proses jabatan fungsional ASN bidang keuangan dan barang milik negara. Nama jabatan A dan B, jenjang, materi, dan skenario latihan merupakan data ilustratif. Portal tidak menerima pengajuan resmi dan tidak menetapkan kelayakan.

## Menjalankan di komputer

Ekstrak seluruh ZIP ke satu folder. Klik dua kali `index.html` di folder itu, lalu buka dengan peramban modern yang mengaktifkan JavaScript. Simpan berkas pendukung dalam susunan aslinya. Materi dan simulasi dapat dipakai secara lokal tanpa akun. Untuk chat daring, ikuti bagian TAMFUNG di bawah.

Versi HTML mandiri yang lama tidak menyertakan halaman chat baru.

## Menayangkan melalui GitHub Pages

1. Buka [GitHub](https://github.com/new) lalu buat repositori, misalnya `portal-jafung`. Gunakan akun dan pengaturan visibilitas yang sesuai untuk materi yang akan ditampilkan.
2. Di tab **Code**, gunakan **Add file → Upload files**. Pada repositori baru yang kosong, gunakan tautan **uploading an existing file**.
3. Unggah isi folder hasil ekstraksi. Pastikan `index.html` berada di tingkat paling atas dan sejajar dengan `ai.html`, folder `ai/`, `learning.js`, `app.js`, `data.js`, `style.css`, `hero.svg`, kedua font TTF, dan `OFL.txt`. Jangan unggah ZIP sebagai pengganti isi folder. Jika memakai versi mandiri, cukup unggah satu `index.html` tersebut.
4. Simpan melalui **Commit changes** ke cabang utama.
5. Buka **Settings → Pages**. Di **Build and deployment**, pilih **Deploy from a branch**, pilih cabang yang memuat berkas (biasanya `main`) dan folder **/(root)**. Klik **Save**.
6. Setelah proses publikasi berhasil, buka tautan yang ditampilkan di halaman **Pages**. Uji ulang pencarian, panduan, dan simulasi di situs yang ditayangkan.

Jika halaman menampilkan 404, periksa lokasi dan huruf kecil pada nama `index.html`, cabang yang dipilih, dan status penerbitan di **Actions**. Jika tampilan tanpa gaya, periksa apakah semua aset ikut terunggah. [Panduan sumber penerbitan GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Batas penggunaan

- Gunakan hanya konten yang boleh diakses publik. Jangan masukkan NIP, berkas internal, kata sandi, atau kunci API ke repositori. Halaman Pages dapat diakses publik walaupun repositori bersifat privat. Konfirmasikan izin publikasi instansi sebelum menggunakan identitas dan materi resmi.
- Pilihan belajar dan simulasi hanya berlaku di memori halaman. Muat ulang halaman untuk memulai sesi baru. Konten situs dibaca dari berkas statis. Layanan hosting tetap dapat mencatat permintaan halaman.
- Pusat Pembelajaran menyediakan modul materi dan kuis berdasarkan jabatan. Modul dan skenario saat ini bersifat ilustratif.
- Simulasi Proses Pengajuan menyediakan latihan bertahap untuk pengangkatan, kenaikan jenjang, dan persiapan uji kompetensi. Skor latihan bukan hasil penilaian resmi.
- Progres belajar hanya disimpan di memori halaman selama sesi. Riwayat AI terpisah dari progres belajar.
- “TAMFUNG” membuka panel chat di halaman yang sama. Pengiriman dinonaktifkan sampai layanan dikonfigurasi.
- Regulasi hanya dapat ditampilkan setelah sumber resmi dan status keberlakuannya diverifikasi. Materi contoh tidak dapat dipakai untuk keputusan kepegawaian.

## TAMFUNG (Tanya Masalah Jafung)

`ai.html` menyediakan chat umum, contoh pertanyaan, login email, riwayat per akun dan hapus percakapan. Portal utama tetap berjalan tanpa backend. Di bagian atas portal, pilih **Masuk** lalu **User** atau **Super Admin**. Klik **TAMFUNG** untuk membuka jendela chat kecil di kanan bawah. Anda bisa menggulir materi dan berpindah modul sambil tetap membuka chat. Klik **×** atau tekan **Esc** untuk menutupnya. Draf dan sesi chat tetap ada selama halaman portal belum dimuat ulang. Di perangkat bersama, gunakan **Keluar dari akun** sebelum meninggalkan portal.

### Akses portal

- Materi dan simulasi tetap dapat diakses tamu. Login berada di header portal. Menekan Kirim sebagai tamu membuka dialog akun dan mempertahankan draf. Pengiriman perlu dikonfirmasi kembali setelah login.
- **User** menggunakan alamat email sendiri dan kode sekali pakai. Pengguna baru dapat mendaftar saat meminta kode.
- **Super Admin** khusus untuk satu akun Tata Usaha yang ID dan email terverifikasinya cocok dengan data di skema privat. Masukkan kata sandi akun E-JAFUNG, kemudian kode email dalam 10 menit. Kode diterbitkan oleh Supabase Auth. Sesi yang hanya memakai kata sandi atau hanya memakai kode tidak memperoleh peran Super Admin.
- Peran diverifikasi oleh server. Kedua peran hanya melihat dan menghapus percakapan masing-masing. Akun portal tidak memberi akses ke dashboard Supabase.
- Saat keluar, draf, lampiran dan percakapan yang terlihat di panel dibersihkan. Gunakan tombol akun di header untuk keluar sebelum meninggalkan perangkat bersama.

### Konfigurasi pengiriman dan aktivasi

1. Gunakan proyek Supabase khusus E-JAFUNG. Terapkan migrasi ai_chat, portal_roles, dan portal_otp sesuai urutan. Daftarkan satu akun pengelola terverifikasi lewat SQL Editor privat menggunakan perintah berikut. Ganti parameter dengan alamat resmi. Jangan simpan alamat atau sandi akun di repositori.

   ```sql
   insert into portal_private.super_admin(account_id,verified_email)
   select id, lower(email) from auth.users
   where lower(email)=lower('<email-pengelola>') and email_confirmed_at is not null
     and deleted_at is null and not is_anonymous;
   ```

2. Di Authentication → Emails, aktifkan Custom SMTP. Untuk Gmail, gunakan smtp.gmail.com, port 587 dengan STARTTLS, nama pengirim E-JAFUNG dan alamat pengirim yang sama dengan akun SMTP. Isi sandi aplikasi Google langsung di dashboard. Gunakan akun yang diizinkan instansi. Periksa batas pengiriman dan perlindungan dari penyalahgunaan.
3. Aktifkan konfirmasi email. Salin isi `supabase/templates/login-code.html` ke **Confirm signup** dan **Magic Link**. Atur kode 6 digit, masa berlaku 600 detik dan waktu tunggu kirim ulang 60 detik. Matikan akun anonim. Konfigurasi lokal di config.toml tidak otomatis mengubah dashboard proyek terkelola.
4. Pastikan email uji diterima, uji akun admin, terapkan migrasi enforce_portal_session, lalu pasang fungsi ai-chat dan frontend pada waktu yang sama. Aktifkan pendaftaran pengguna setelah pemeriksaan peran berlaku. Uji pengguna baru dan pengguna lama. Gunakan `tests/portal-roles.sql` dan `tests/permissions.sql` di lingkungan uji dengan transaksi rollback.
5. Di **Edge Functions → Secrets**, atur `CHAT_ORIGIN` sesuai asal halaman tanpa path atau garis miring akhir (misalnya `https://gabriellachristiani.github.io`), `GEMINI_MODEL` sesuai ID model yang mendukung generateContent dan PDF (tanpa awalan models/), serta `GEMINI_API_KEY`. Kunci Gemini dan kunci rahasia Supabase harus tetap di server. Jangan menuliskannya ke berkas aplikasi atau log.
6. Dari root repo, jalankan `supabase login`, lalu `supabase functions deploy ai-chat --project-ref PROJECT_REF` menggunakan Supabase CLI. Ganti PROJECT_REF dengan ID proyek uji. Biarkan verifikasi JWT aktif. Fungsi juga memeriksa pengguna melalui Auth sebelum mengakses riwayat.
7. Isi hanya `url` (https://PROJECT_REF.supabase.co) dan `publishableKey` (awalan sb_publishable_) di `ai/config.js`. Biarkan nilai kosong jika layanan belum siap. Untuk uji lokal gunakan `python -m http.server 8000 --bind 127.0.0.1` dan set CHAT_ORIGIN ke `http://127.0.0.1:8000`. Hentikan server setelah uji. Untuk penggunaan daring pilih origin HTTPS khusus yang dikelola dan dipercaya.
8. Masuk dengan akun pertama. Uji pertanyaan umum, lampiran contoh, tindak lanjut dan buka ulang percakapan. Keluar, masuk dengan akun kedua, lalu pastikan chat pertama tidak terlihat. Masuk kembali ke akun pertama dan uji hapus chat. Tinjau izin, retensi, anggaran API dan persetujuan pengiriman data ke penyedia sebelum dipakai pegawai.

### Batas dan privasi

- Pakai data contoh atau publik. Gemini menerima pertanyaan, hingga enam pasang tanya-jawab sebelumnya dan satu lampiran pada giliran saat ini. E-JAFUNG hanya menyimpan pertanyaan, jawaban (termasuk kutipan bila ada), jenis lampiran, identitas akun, nomor urut, waktu dan ID percakapan di PostgreSQL. Hapus chat berlaku pada riwayat aplikasi. Retensi pihak penyedia mengikuti konfigurasi dan ketentuan penyedia.
- Batas awal per akun 20 permintaan per jam kalender, termasuk kegagalan setelah reservasi kuota. Maksimal 100 pasang tanya-jawab per chat dan 4.000 karakter per pertanyaan. Jika dua tab mengirim ke posisi yang sama, buka kembali riwayat saat terjadi konflik.
- PDF hingga 1 MiB. CSV, TXT, MD dalam UTF-8 hingga 48.000 byte. Untuk Excel, ekspor lembar yang dipilih ke CSV. Untuk Word, simpan ke PDF atau TXT. Lampirkan kembali jika pertanyaan berikutnya memerlukan berkas asli.
- Token akses hanya ada di memori tab. Masuk kembali setelah memuat ulang atau sesi berakhir. Pengguna dapat menghapus percakapan miliknya. Akses baca dan hapus dibatasi RLS. Hanya fungsi server yang menulis hasil dan menambah kuota.
- Model menerima deskripsi singkat portal, tanpa pencarian web atau basis regulasi terverifikasi. Jawaban perlu ditinjau. Chat tidak menentukan kelayakan ASN.

### Pengujian

- `node --test tests/*.test.mjs` menggunakan Node 22+ dengan layanan tiruan.
- `python -m pip install playwright`, `python -m playwright install chromium`, lalu `python tests/chat-browser.py` untuk uji desktop dan ponsel dengan respons jaringan tiruan. Jalankan dari root repo. Pengujian memakai konfigurasi tiruan untuk kedua kondisi koneksi.
- Uji integrasi proyek nyata perlu dilakukan terpisah menggunakan data rekaan.

Rujukan pengelola meliputi [Supabase Auth untuk Edge Functions](https://supabase.com/docs/guides/functions/auth), [server secrets](https://supabase.com/docs/guides/functions/secrets), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) dan [Gemini generateContent](https://ai.google.dev/api/generate-content).

## Mengubah isi

Edit versi ZIP agar konten dan tampilan mudah dipisah. Semua perubahan pada GitHub perlu disimpan melalui commit.

| Berkas | Kegunaan |
| --- | --- |
| index.html | Struktur halaman utama |
| data.js | Profil simulasi, topik, daftar periksa, FAQ dan referensi |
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
