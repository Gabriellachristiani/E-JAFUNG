// Data ilustratif dari desain Portal Jafung. Tidak berisi data pegawai.
const jobs = [
 {id:'A',name:'Contoh Jabatan A',field:'Keuangan',category:'Simulasi',task:'Menelaah ringkasan keuangan.',example:'Mengulas contoh catatan realisasi.',skill:'Membaca dan merangkum data.',levels:{A1:'Membaca catatan dasar.',A2:'Menelaah ringkasan data.',A3:'Merangkum temuan untuk pembahasan.'},prep:'Catat topik yang perlu dipelajari dan konfirmasi dengan pengelola.',learningPractice:{caseTitle:'Menelaah ringkasan realisasi',caseContext:'Anda menerima ringkasan realisasi keuangan ilustratif. Terdapat selisih antara rencana dan realisasi yang perlu ditelusuri sebelum disampaikan dalam rapat.',challenge:'Tentukan informasi yang perlu diperiksa sebelum menyusun catatan analisis.',evidence:['Periode dan sumber data yang digunakan','Perbandingan rencana dengan realisasi','Penjelasan selisih berdasarkan dokumen pendukung','Catatan asumsi dan hal yang masih perlu dikonfirmasi'],reflection:'Apakah kesimpulan sudah didukung data, atau masih berupa dugaan yang perlu diverifikasi?'}},
 {id:'B',name:'Contoh Jabatan B',field:'BMN',category:'Simulasi',task:'Menata catatan barang.',example:'Mencocokkan contoh daftar inventaris.',skill:'Mencatat dan memeriksa data barang.',levels:{B1:'Menata catatan barang.',B2:'Menata catatan barang.'},prep:'Pelajari alur pencatatan dan konfirmasi rujukan.',learningPractice:{caseTitle:'Memeriksa kesesuaian daftar inventaris',caseContext:'Anda menerima daftar inventaris ilustratif yang memuat perbedaan antara catatan administrasi dan hasil pemeriksaan fisik. Data perlu ditelaah sebelum dilakukan tindak lanjut.',challenge:'Susun langkah pemeriksaan untuk memastikan perbedaan data dapat ditelusuri.',evidence:['Identitas dan kode barang pada daftar','Lokasi serta kondisi barang berdasarkan pemeriksaan','Dokumen sumber pencatatan dan riwayat perubahan','Catatan selisih dan tindak lanjut yang perlu dikonfirmasi'],reflection:'Apakah perbedaan sudah didukung bukti pemeriksaan dan dokumen sumber yang sesuai?'}}
];
const topics = [
 ['pembelajaran','Pusat Pembelajaran','Pelajari materi dan kuis berdasarkan jabatan.','book'],
 ['simulasi-pengajuan','Simulasi Proses Pengajuan','Latihan tahapan pengangkatan, kenaikan, dan uji kompetensi.','stairs'],
 ['progres','Progres Belajar','Pantau modul yang telah diselesaikan.','calc'],
 ['pengangkatan','Pengangkatan','Pelajari jalur masuk ke jabatan fungsional.','upload'],
 ['kenaikan','Kenaikan Jenjang','Periksa persiapan menuju jenjang berikutnya.','stairs'],
 ['ukom','Uji Kompetensi','Kenali tahapan dan bahan persiapan ujian.','clip']
];
const tasks = {
 kenaikan:['Catat jenjang tujuan','Kumpulkan referensi panduan','Susun pertanyaan untuk pengelola'],
 pengangkatan:['Baca gambaran tugas jabatan','Catat kompetensi yang ingin dikembangkan','Siapkan pertanyaan tentang jalur masuk'],
 ukom:['Pelajari ruang lingkup tugas','Rangkum contoh pekerjaan tanpa data pribadi','Konfirmasi materi, format, dan jadwal ujian']
};
const faq = [
 ['Apakah saya perlu login?','Tidak. Anda bisa langsung membuka semua panduan.'],
 ['Apakah daftar saya tersimpan?','Centang hanya berlaku selama sesi ini. Cetak daftar jika ingin menyimpannya. Memuat ulang halaman akan menghapus pilihan Anda.'],
 ['Apakah hasil simulasi bisa dipakai untuk pengajuan?','Tidak. Hasil simulasi hanya membandingkan angka yang Anda masukkan dan tidak menentukan kelayakan.']
];
const assistant = [
 ['Bagaimana cara naik jenjang?','Pilih jabatan dan jenjang tujuan pada panduan, lalu periksa persiapan. Konfirmasikan syarat yang berlaku dengan pengelola kepegawaian.','Buka panduan','kenaikan'],
 ['Di mana mencari regulasi?','Buka Regulasi untuk melihat rujukan yang sudah diperiksa. Jika belum tersedia, hubungi pengelola kepegawaian.','Buka regulasi','regulasi'],
 ['Bagaimana mulai belajar di E-JAFUNG?','Pilih jabatan pada Pusat Pembelajaran, selesaikan modul dan kuis, lalu lanjutkan dengan simulasi proses pengajuan.','Buka pembelajaran','pembelajaran']
];
// Hanya tambahkan dokumen publik yang telah diperiksa. Struktur entri ada di README.
const regulations = [];
