// Data ilustratif dari desain Portal Jafung. Tidak berisi data pegawai.
const jobs = [
 {id:'A',name:'Contoh Jabatan A',field:'Keuangan',category:'Simulasi',task:'Menelaah ringkasan keuangan.',example:'Mengulas contoh catatan realisasi.',skill:'Membaca dan merangkum data.',levels:{A1:'Membaca catatan dasar.',A2:'Menelaah ringkasan data.',A3:'Merangkum temuan untuk pembahasan.'},prep:'Catat topik yang perlu dipelajari dan konfirmasi dengan pengelola.'},
 {id:'B',name:'Contoh Jabatan B',field:'BMN',category:'Simulasi',task:'Menata catatan barang.',example:'Mencocokkan contoh daftar inventaris.',skill:'Mencatat dan memeriksa data barang.',levels:{B1:'Menata catatan barang.',B2:'Menata catatan barang.'},prep:'Pelajari alur pencatatan dan konfirmasi rujukan.'}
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
const forms = [];
