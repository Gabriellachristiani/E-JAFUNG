'use strict';
window.learningFeature = (() => {
  const state = {job:'A', module:'dasar', track:'kenaikan', completedByJob:{}, answers:{}, quiz:{}};
  const modules = [
    {id:'dasar',title:'Mengenal jabatan dan ruang lingkup tugas',duration:'10 menit',level:'Dasar',summary:'Memahami fungsi jabatan, ruang lingkup pekerjaan, dan keluaran pekerjaan.',lessons:[['Tujuan pembelajaran','Mengenali tujuan jabatan, keluaran pekerjaan, dan pihak yang berkoordinasi.'],['Kenali tugas jabatan','Baca uraian tugas pada profil jabatan. Bedakan aktivitas rutin, analisis, rekomendasi, dan dokumentasi.'],['Hubungkan tugas dengan bukti kerja','Setiap contoh pekerjaan perlu memiliki konteks, proses, keluaran, dan bukti yang dapat ditelusuri.']],quiz:{q:'Informasi apa yang paling membantu memahami ruang lingkup sebuah jabatan?',options:['Hanya nama jabatan','Uraian tugas, keluaran, dan kompetensi','Jumlah pegawai dalam unit'],correct:1,why:'Uraian tugas, keluaran, dan kompetensi memberikan gambaran pekerjaan secara utuh.'}},
    {id:'kompetensi',title:'Kompetensi dan contoh pekerjaan',duration:'15 menit',level:'Menengah',summary:'Menghubungkan kompetensi dengan situasi pekerjaan dan hasil yang diharapkan.',lessons:[['Tujuan pembelajaran','Mengidentifikasi kompetensi teknis dan perilaku yang relevan dengan tugas.'],['Analisis contoh pekerjaan','Uraikan situasi, tindakan, alasan memilih tindakan, dan hasil pekerjaan.'],['Refleksi kompetensi','Tentukan kompetensi yang sudah dikuasai dan area yang perlu dikembangkan.']],quiz:{q:'Saat menjelaskan pengalaman kerja, susunan yang paling informatif adalah ...',options:['Nama kegiatan saja','Situasi, tindakan, alasan, dan hasil','Daftar nama rekan kerja'],correct:1,why:'Struktur situasi–tindakan–alasan–hasil membantu menunjukkan penerapan kompetensi.'}},
    {id:'regulasi',title:'Membaca regulasi dan referensi',duration:'12 menit',level:'Menengah',summary:'Berlatih memeriksa sumber, versi, ruang lingkup, dan keberlakuan referensi.',lessons:[['Tujuan pembelajaran','Membedakan bahan belajar, contoh simulasi, dan ketentuan resmi.'],['Periksa sumber','Utamakan peraturan dari JDIH atau situs instansi penerbit. Catat nomor, tahun, penerbit, dan status perubahan.'],['Gunakan secara hati-hati','Jangan menyimpulkan kelayakan hanya dari ringkasan atau contoh kasus. Konfirmasikan ketentuan yang berlaku.']],quiz:{q:'Apa yang perlu dilakukan sebelum menggunakan suatu dokumen sebagai rujukan?',options:['Memastikan sumber, versi, dan status berlakunya','Mengandalkan judul dokumen','Menggunakan dokumen yang paling mudah ditemukan'],correct:0,why:'Sumber dan status dokumen harus diperiksa agar tidak memakai ketentuan yang sudah berubah.'}}
  ];
  const tracks = {
    pengangkatan:{title:'Simulasi pengangkatan',intro:'Latihan memahami tahapan awal dan pemeriksaan informasi sebelum pengajuan.',steps:[
      {q:'Anda ingin mengetahui jalur pengangkatan untuk jabatan yang dituju. Apa langkah pertama?',o:['Memastikan jenis jabatan dan jalur yang relevan','Langsung mengirim berkas tanpa memeriksa ketentuan','Mengikuti pengalaman rekan tanpa verifikasi'],a:0,why:'Pastikan jenis jabatan dan jalur yang berlaku melalui sumber resmi atau pengelola kepegawaian.'},
      {q:'Anda menemukan dua referensi dengan informasi berbeda. Apa tindakan yang tepat?',o:['Memilih informasi yang paling mudah','Memeriksa tanggal, penerbit, dan status regulasi terbaru','Menggabungkan keduanya tanpa pemeriksaan'],a:1,why:'Periksa sumber dan keberlakuan dokumen. Jika masih berbeda, mintakan klarifikasi kepada pengelola.'},
      {q:'Sebelum melanjutkan pengajuan, apa yang sebaiknya dilakukan?',o:['Menyusun daftar hal yang perlu dikonfirmasi dan menyiapkan bukti yang relevan','Menganggap simulasi ini sebagai persetujuan','Mengirim data pribadi ke kanal yang tidak resmi'],a:0,why:'Simulasi membantu persiapan. Persyaratan dan berkas final tetap harus dikonfirmasi melalui prosedur resmi.'}
    ]},
    kenaikan:{title:'Simulasi kenaikan jenjang',intro:'Latihan menilai kesiapan informasi, rekam pekerjaan, dan tahapan koordinasi.',steps:[
      {q:'Anda berencana naik ke jenjang berikutnya. Apa yang perlu dipastikan lebih dahulu?',o:['Jenjang saat ini, jenjang tujuan, dan ketentuan yang berlaku','Hanya memperkirakan kapan periode dibuka','Mengikuti jenjang rekan kerja'],a:0,why:'Pastikan posisi jenjang dan ketentuan yang berlaku untuk jabatan serta jalur Anda.'},
      {q:'Anda diminta menyiapkan gambaran hasil pekerjaan. Bukti seperti apa yang paling membantu?',o:['Cerita tanpa konteks','Contoh pekerjaan dengan tujuan, proses, keluaran, dan bukti pendukung yang sesuai','Dokumen milik orang lain'],a:1,why:'Bukti harus relevan, dapat ditelusuri, dan tidak mengambil data milik orang lain.'},
      {q:'Ada persyaratan yang belum Anda pahami. Apa langkah paling aman?',o:['Menebak persyaratannya','Menggunakan daftar simulasi sebagai ketentuan final','Mencatat pertanyaan dan mengonfirmasi ke pengelola kepegawaian'],a:2,why:'Persyaratan final harus dikonfirmasi kepada pihak berwenang dan mengacu pada regulasi yang berlaku.'}
    ]},
    ukom:{title:'Simulasi persiapan uji kompetensi',intro:'Latihan memahami kompetensi, menganalisis kasus, dan merefleksikan jawaban.',steps:[
      {q:'Bagaimana cara terbaik memulai persiapan uji kompetensi?',o:['Memetakan ruang lingkup tugas dan kompetensi jabatan','Menghafal jawaban tanpa memahami konteks','Mengandalkan bocoran yang tidak terverifikasi'],a:0,why:'Pemetaan tugas dan kompetensi menjadi dasar belajar yang terarah.'},
      {q:'Dalam studi kasus, informasi apa yang perlu dianalisis?',o:['Hanya nama instansi','Konteks masalah, data relevan, risiko, dan tujuan tindakan','Pendapat tanpa alasan'],a:1,why:'Analisis yang baik mempertimbangkan konteks, data, risiko, dan tujuan.'},
      {q:'Setelah latihan, apa yang sebaiknya dilakukan?',o:['Mengabaikan jawaban yang salah','Menganggap nilai latihan sebagai hasil ujian resmi','Membaca pembahasan dan mengulang materi yang belum dikuasai'],a:2,why:'Evaluasi latihan membantu menemukan materi yang perlu dipelajari ulang.'}
    ]}
  };
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn = (label,action,cls) => '<button type="button" class="'+(cls||'')+'" data-do="'+action+'">'+label+'</button>';
  const job = () => jobs.find(j=>j.id===state.job);
  const completed = () => state.completedByJob[state.job] || (state.completedByJob[state.job]=[]);
  const jobName = () => job()?.name || 'Jabatan belum dipilih';
  const shell = (title,desc,body) => '<div class="wrap page"><div class="lead"><h1>'+title+'</h1><p>'+desc+'</p></div><div class="stack">'+body+'</div></div>';
  function home(){
    return shell('Pusat Pembelajaran','Pilih jabatan dan pelajari materi secara bertahap.', 
      '<div class="learn-toolbar"><label>Jabatan fungsional<select id="learnJob">'+jobs.map(j=>'<option value="'+esc(j.id)+'" '+(j.id===state.job?'selected':'')+'>'+esc(j.name)+'</option>').join('')+'</select></label><div class="learn-summary"><strong>'+esc(jobName())+'</strong><span>'+completed().length+' dari '+modules.length+' modul selesai</span></div></div>'+
      '<div class="learn-grid">'+modules.map(m=>'<article class="card learn-card"><div class="learn-meta"><span class="badge">'+m.level+'</span><span class="small">'+m.duration+'</span></div><h3>'+m.title+'</h3><p>'+m.summary+'</p>'+btn('Mulai modul →','learnModule:'+m.id,'primary')+'</article>').join('')+'</div>'+
      '<div class="panel rows"><h3>Bagaimana pembelajaran bekerja?</h3><p>Pilih modul, pelajari materi, jawab kuis, lalu lihat pembahasan. Materi contoh dapat disesuaikan dengan uraian jabatan dan regulasi yang telah diverifikasi.</p>'+btn('Lihat progres belajar','goProgress')+'</div>');
  }
  function modulePage(){
    const m=modules.find(x=>x.id===state.module)||modules[0],j=job();
    return shell('Modul Pembelajaran',jobName()+' · '+m.duration,
      '<a class="back" href="#pembelajaran">← Kembali ke pusat pembelajaran</a><span class="badge">Materi simulasi · '+m.level+'</span><h2>'+m.title+'</h2><p>'+m.summary+'</p><article class="card rows"><h3>Konteks jabatan yang dipilih</h3><p><strong>Bidang:</strong> '+esc(j?.field||'-')+'</p><p><strong>Contoh tugas:</strong> '+esc(j?.task||'-')+'</p><p><strong>Kompetensi:</strong> '+esc(j?.skill||'-')+'</p><p><strong>Contoh kegiatan:</strong> '+esc(j?.example||'-')+'</p></article>'+
      (j?.learningPractice?'<article class="card rows"><span class="badge">Praktik kontekstual · data ilustratif</span><h3>'+esc(j.learningPractice.caseTitle)+'</h3><p>'+esc(j.learningPractice.caseContext)+'</p><h4>Tantangan latihan</h4><p>'+esc(j.learningPractice.challenge)+'</p><h4>Hal yang perlu ditelusuri</h4><ul>'+j.learningPractice.evidence.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><h4>Pertanyaan refleksi</h4><p>'+esc(j.learningPractice.reflection)+'</p></article>':'')+
      m.lessons.map((l,i)=>'<article class="card rows"><span class="small">MATERI 0'+(i+1)+'</span><h3>'+l[0]+'</h3><p>'+l[1]+'</p></article>').join('')+
      '<section class="card rows"><h3>Uji pemahaman</h3><p>'+m.quiz.q+'</p><div class="rows">'+m.quiz.options.map((o,i)=>'<label class="quiz-option"><input type="radio" name="learnQuiz" value="'+i+'"><span>'+esc(o)+'</span></label>').join('')+'</div>'+
      btn('Periksa jawaban','checkQuiz','primary')+'<div id="learnFeedback" aria-live="polite"></div>'+(completed().includes(m.id)?'<span class="badge">Modul telah diselesaikan</span>':'')+'</section>');
  }
  function simulationPage(){
    const t=tracks[state.track],answers=state.answers[state.track]||{},idx=Object.keys(answers).length,done=idx>=t.steps.length;
    const step=t.steps[Math.min(idx,t.steps.length-1)],score=t.steps.reduce((n,s,i)=>n+(answers[i]===s.a?1:0),0);
    return shell('Simulasi Proses Pengajuan','Latihan mengambil keputusan dalam skenario pengajuan jabatan fungsional. Ini bukan proses pengajuan resmi.',
      '<label>Jabatan fungsional<select id="simJob">'+jobs.map(j=>'<option value="'+esc(j.id)+'" '+(j.id===state.job?'selected':'')+'>'+esc(j.name)+'</option>').join('')+'</select></label><label>Jenis simulasi<select id="simTrack">'+Object.entries(tracks).map(([k,v])=>'<option value="'+k+'" '+(k===state.track?'selected':'')+'>'+v.title+'</option>').join('')+'</select></label>'+
      '<div class="panel rows"><span class="badge">Latihan interaktif · '+esc(jobName())+'</span><h2>'+t.title+'</h2><p>'+t.intro+'</p><p><strong>Fokus jabatan:</strong> '+esc(job()?.task||'-')+'</p><div class="progress-line"><span style="width:'+Math.round(idx/t.steps.length*100)+'%"></span></div><small>Tahap '+Math.min(idx+1,t.steps.length)+' dari '+t.steps.length+'</small></div>'+
      (done?'<section class="card rows"><span class="badge">Simulasi selesai</span><h2>Skor latihan: '+score+'/'+t.steps.length+'</h2><p>'+(score===t.steps.length?'Bagus! Semua keputusan latihan tepat.':'Pelajari kembali pembahasan setiap tahap, lalu coba ulangi simulasi.')+'</p>'+
      t.steps.map((s,i)=>'<div class="simulation-review"><strong>Tahap '+(i+1)+'</strong><p>'+esc(s.q)+'</p><p class="small">Jawaban latihan: '+esc(s.o[answers[i]])+'</p><p>'+esc(s.why)+'</p></div>').join('')+btn('Ulangi simulasi','resetSimulation','primary')+'</section>':
      '<section class="card rows"><span class="small">TAHAP '+(idx+1)+'</span><h3>'+esc(step.q)+'</h3><div class="rows">'+step.o.map((o,i)=>'<label class="quiz-option"><input type="radio" name="simAnswer" value="'+i+'"><span>'+esc(o)+'</span></label>').join('')+'</div>'+btn('Kirim jawaban','submitSimulation','primary')+'<div id="simFeedback" aria-live="polite"></div></section>')+
      '<p class="small">Skor hanya mengukur hasil latihan. Tidak menentukan kelayakan, persetujuan, atau hasil pengajuan sebenarnya.</p>');
  }
  function progressPage(){
    return shell('Progres Belajar','Ringkasan aktivitas pembelajaran pada sesi ini.',
      '<div class="panel rows"><h2>'+completed().length+'/'+modules.length+' modul selesai</h2><div class="progress-line"><span style="width:'+(completed().length/modules.length*100)+'%"></span></div><p>Jabatan yang dipelajari: <strong>'+esc(jobName())+'</strong></p></div>'+
      modules.map(m=>'<div class="row"><div><strong>'+m.title+'</strong><p class="small">'+(completed().includes(m.id)?'Selesai':'Belum selesai')+'</p></div><span class="badge">'+(completed().includes(m.id)?'Selesai':'Dalam proses')+'</span></div>').join('')+
      '<div class="actions">'+btn('Lanjutkan belajar','goLearning','primary')+btn('Mulai simulasi pengajuan','goSimulation')+'</div><p class="small">Progres belum disimpan ke akun atau database. Memuat ulang halaman akan menghapus progres sesi.</p>');
  }
  function action(cmd,param){
    if(cmd==='learnModule'){state.module=param;if(location.hash==='#modul')window.draw();else location.hash='modul';return true;}
    if(cmd==='checkQuiz'){
      const selected=document.querySelector('input[name="learnQuiz"]:checked'),m=modules.find(x=>x.id===state.module)||modules[0],feedback=document.querySelector('#learnFeedback');
      if(!selected){feedback.innerHTML='<p class="err">Pilih jawaban terlebih dahulu.</p>';return true;}
      const ok=Number(selected.value)===m.quiz.correct;
      if(ok&&!completed().includes(m.id))completed().push(m.id);
      feedback.innerHTML='<div class="panel rows"><span class="badge">'+(ok?'Jawaban benar':'Belum tepat')+'</span><p>'+esc(m.quiz.why)+'</p>'+(ok?'<p>Modul ditandai selesai.</p>':'<p>Pelajari kembali materi sebelum mengulang kuis.</p>')+'</div>';return true;
    }
    if(cmd==='submitSimulation'){
      const selected=document.querySelector('input[name="simAnswer"]:checked'),feedback=document.querySelector('#simFeedback'),t=tracks[state.track],answers=state.answers[state.track]||(state.answers[state.track]={}),idx=Object.keys(answers).length;
      if(!selected){feedback.innerHTML='<p class="err">Pilih salah satu jawaban terlebih dahulu.</p>';return true;}
      answers[idx]=Number(selected.value);const step=t.steps[idx],ok=answers[idx]===step.a;
      feedback.innerHTML='<div class="panel rows"><span class="badge">'+(ok?'Pilihan tepat':'Pilihan belum tepat')+'</span><p>'+esc(step.why)+'</p>'+btn(idx+1===t.steps.length?'Lihat hasil simulasi':'Lanjut ke tahap berikutnya','nextSimulation','primary')+'</div>';return true;
    }
    if(cmd==='nextSimulation'){if(location.hash==='#simulasi-pengajuan')window.draw();else location.hash='simulasi-pengajuan';return true;}
    if(cmd==='resetSimulation'){state.answers[state.track]={};window.draw();return true;}
    if(cmd==='goProgress'){location.hash='progres';return true;}
    if(cmd==='goLearning'){location.hash='pembelajaran';return true;}
    if(cmd==='goSimulation'){location.hash='simulasi-pengajuan';return true;}
    return false;
  }
  function change(el){
    if(el.id==='learnJob'){state.job=el.value;if(location.hash==='#pembelajaran')window.draw();else location.hash='pembelajaran';return true;}
    if(el.id==='simJob'){state.job=el.value;window.draw();return true;}
    if(el.id==='simTrack'){state.track=el.value;if(location.hash==='#simulasi-pengajuan')window.draw();else location.hash='simulasi-pengajuan';return true;}
    return false;
  }
  return {home,modulePage,simulationPage,progressPage,action,change};
})();