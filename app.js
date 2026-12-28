'use strict';
const $ = s => document.querySelector(s);
const main = $('#main'), modal = $('#modal');
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
 book:'M2 4Q7 2 12 6Q17 2 22 4V19Q17 17 12 21Q7 17 2 19ZM12 6V21',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0M16 16l5 5',
 arrow:'M4 12H20M13 5l7 7-7 7',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',
 upload:'M12 16V3M7 8l5-5 5 5M4 14v6h16v-6',
 stairs:'M2 21h6v-6h6V9h7V3h-6M21 3v6',
 clip:'M8 4H4v18h16V4h-4M8 2h8v5H8ZM8 13l3 3 5-5',
 menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5L5 19',
 chat:'M4 17a9 9 0 1 1 4 3L3 22ZM8 12h.2M12 12h.2M16 12h.2',
 calc:'M5 2h14v20H5ZM8 6h8M8 11h1M12 11h1M16 11h.1M8 16h1M12 16h1M16 16h.1',
 compare:'M3 6h15l-3-3M21 18H6l3 3M18 6l-3 3M6 18l3-3'
};
function icon(n){return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`}
const badge='<span class="badge">Data simulasi • Bukan ketentuan resmi</span>';
const btn=(label,action,cls='',attr='')=>`<button type="button" class="${cls}" data-do="${action}" ${attr}>${label}</button>`;
const link=(label,href,cls='btn')=>`<a class="${cls}" href="#${href}">${label}</a>`;
const lead=(title,desc,back='beranda',text='Kembali')=>`<a class="back" href="#${back}">← ${text}</a><div class="lead"><h1>${title}</h1><p>${desc}</p></div>`;
function field(label,id,options,value='',placeholder='Semua',disabled=false){
 return `<label>${label}<select id="${id}" ${disabled?'disabled':''}><option value="">${placeholder}</option>${options.map(o=>{
  const [k,v]=Array.isArray(o)?o:[o,o];return `<option value="${esc(k)}" ${value===k?'selected':''}>${esc(v)}</option>`
 }).join('')}</select></label>`
}
const unique=a=>Array.from(new Set(a.filter(Boolean)));
const page=html=>`<div class="wrap page">${html}</div>`;
let route='',selected=[],filters=['','',''],query='',kind='',pending=null,fromProfile='direktori';
const state={job:'',now:'',goal:'',step:1,checks:{kenaikan:[],pengangkatan:[],ukom:[]}};
// Pilihan pengguna hanya hidup di memori selama sesi halaman.
const job=()=>jobs.find(j=>j.id===state.job);
const levels=()=>Object.keys(job()?.levels||{});
const ready=()=>state.now&&state.goal&&levels().indexOf(state.goal)>levels().indexOf(state.now);
const jobField=()=>field('Jabatan','jabatan',jobs.map(j=>[j.id,j.name]),state.job,'Pilih jabatan');
const note='Centang hanya membantu Anda menyiapkan dokumen. Kelengkapan resmi diperiksa oleh pihak berwenang.';
const links=[['beranda','Beranda'],['kenaikan','Panduan'],['regulasi','Regulasi'],['pembelajaran','Pembelajaran'],['simulasi-pengajuan','Simulasi Pengajuan'],['progres','Progres Belajar'],['pengangkatan','Pengangkatan'],['ukom','Uji Kompetensi'],['direktori','Direktori jabatan'],['simulasi','Simulasi angka kredit'],['belajar','Ruang Belajar']];
$('#logo').innerHTML=icon('book');
$('#chat').innerHTML=icon('chat')+'Tanya AI';
$('#hamburger').innerHTML=icon('menu')+'Menu';
function menu(open){
 $('#menu').classList.toggle('open',open);
 $('#hamburger').setAttribute('aria-expanded',String(open));
}
function navigation(){
 const active=['pengangkatan','ukom','materi','cetak'].includes(route)?'kenaikan':route;
 $('#menu').innerHTML=links.map(([id,title],i)=>`<a href="#${id}" class="${i>3?'extra':''}" ${active===id?'aria-current="page"':''}>${title}</a>`).join('');
 menu(false);
}
function searchBar(value=''){
 return `<form class="search" id="global" role="search"><div class="searchbar">${icon('search')}<input type="search" aria-label="Cari jabatan, panduan, atau peraturan" id="q" placeholder="Cari jabatan, panduan, atau peraturan" value="${esc(value)}" autocomplete="off" maxlength="120"><button class="primary">Cari</button></div><div id="suggest"></div></form>`
}
function questions(){return '<div class="rows" id="questions">'+faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')+'<p hidden id="noFAQ">Pertanyaan tidak ditemukan.</p></div>'}
function home(){return `
<section class="hero"><div class="wrap">
 <div class="intro"><div class="kicker">PORTAL KARIER ASN</div><h1>Cari informasi<br>jabatan fungsional</h1><p>Panduan karier ASN bidang keuangan dan barang milik negara.</p>${searchBar()}</div>
 <img src="hero.svg" alt="Buku terbuka dengan tangga menuju laptop">
</div></section>
<section class="wrap section"><h2>Pilih topik</h2><div class="topics">
 ${topics.map(([id,title,desc,img])=>`<a class="topic" href="#${id}"><span class="icon">${icon(img)}</span><span class="copy">${title}<small>${desc}</small></span>${icon('arrow')}</a>`).join('')}
</div></section>
<section class="tinted section"><div class="wrap stack"><h2>Jelajahi jabatan</h2>${directory()}
<div class="tools">${[['compare','Bandingkan jabatan','direktori'],['stairs','Peta karier','kenaikan'],['calc','Simulasi angka kredit','simulasi']].map(([i,t,l])=>link(icon(i)+t+icon('arrow'),l,'')).join('')}</div></div></section>
<section class="wrap section columns"><div class="stack"><h2>Ruang Belajar</h2>${link('Materi persiapan uji kompetensi →','materi','')}${link('Glosarium dan pertanyaan umum →','belajar','')}<h3>Informasi terbaru</h3><p>Belum ada pengumuman terverifikasi.</p></div><div class="stack"><h2>Pertanyaan Umum</h2>${questions()}</div></section>`}
function directory(){
 const opts=[unique(jobs.map(j=>j.field)),unique(jobs.map(j=>j.category)),unique(jobs.flatMap(j=>Object.keys(j.levels)))];
 return `${badge}<div class="filters">${['Bidang','Kategori','Jenjang'].map((t,i)=>field(t,'dir'+i,opts[i],filters[i])).join('')}</div><div id="jobRows" class="rows">${jobRows()}</div>`
}
function jobRows(){
 const [f,c,l]=filters;
 const show=jobs.filter(j=>(!f||j.field===f)&&(!c||j.category===c)&&(!l||l in j.levels));
 return (show.map(j=>{
  const picked=selected.includes(j.id);
  return `<div class="row"><div><strong>${j.name}</strong><p>${j.field} · ${Object.keys(j.levels).join(', ')}</p></div><div class="actions">${btn(picked?'✓ Dipilih':'Pilih '+j.id,'pick:'+j.id,picked?'active':'',`aria-pressed="${picked}" ${!picked&&selected.length===2?'disabled':''}`)}${link('Lihat profil','profil-'+j.id)}</div></div>`
 }).join('')||'<p class="empty">Tidak ada jabatan yang sesuai dengan filter.</p>')+`
 <div class="actions">${btn('Bandingkan','compare','primary',selected.length===2?'':'disabled')}<span class="small" aria-live="polite">${selected.length} dari 2 dipilih</span>${btn('Hapus filter','clearFilters')}${selected.length?btn('Hapus pilihan','clearPicks'):''}</div>`
}
function compare(){
 if(selected.length!==2)return directoryPage();
 const pair=selected.map(id=>jobs.find(j=>j.id===id));
 const aspects=[['Tugas',j=>j.task],['Kompetensi',j=>j.skill],['Jenjang',j=>Object.keys(j.levels).join(', ')],['Jalur pengangkatan',()=> 'Belum tersedia.'],['Rujukan',()=> 'Belum tersedia.']];
 return page(lead('Bandingkan jabatan','Bandingkan tugas dan kompetensi kedua jabatan.','direktori')+`<div class="stack">${badge}<div class="card"><div class="facts headings"><strong>Aspek</strong>${pair.map(j=>'<strong>'+j.name+'</strong>').join('')}</div>${aspects.map(([a,val])=>`<div class="facts"><strong>${a}</strong>${pair.map(j=>`<span><b class="mobile">${j.name} · </b>${val(j)}</span>`).join('')}</div>`).join('')}</div><div class="actions">${pair.map(j=>link('Lihat profil '+j.name,'profil-'+j.id)).join('')}</div></div>`)
}
function profile(j){
 return page(lead(j.name,'Gambaran tugas bidang '+(j.id==='A'?'keuangan.':'barang milik negara.'),fromProfile)+`<div class="stack">${badge}<div class="card stack">${[['Tugas',j.task],['Contoh kegiatan',j.example],['Kompetensi',j.skill],['Jenjang',Object.keys(j.levels).join(', ')],['Jalur pengangkatan dan rujukan','Belum tersedia.']].map(([t,d])=>`<div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div><div class="actions">${btn('Lihat panduan','guide:'+j.id,'primary')}${link('Direktori jabatan','direktori')}</div></div>`)
}
function directoryPage(){return page(lead('Direktori jabatan','Pilih dua jabatan berbeda untuk membandingkan tugas, kompetensi, jenjang, dan rujukan.')+'<div class="stack">'+directory()+'</div>')}
function roadmap(){return `<div class="panel rows"><h3>Peta karier</h3><p class="small">Pilih titik jenjang untuk melihat rincian.</p><div class="route">${levels().map(l=>btn(l+'<small>'+(l===state.now?'Saat ini':l===state.goal?'Tujuan':'Jenjang')+'</small>','level:'+l,[state.now,state.goal].includes(l)?'active':'')).join('<i></i>')}</div></div>`}
function step(n,label,content){
 const open=state.step===n;
 return `<div class="step" id="step${n}">${btn('0'+n+' &nbsp;'+label+icon(open?'up':'down'),'step:'+n,'stepHead',`aria-expanded="${open}" ${n>1&&!ready()?'disabled':''}`)}${open?'<div class="stepBody rows">'+content+'</div>':n===1&&ready()?`<div class="actions stepBody"><span>${job().name} · ${state.now} → ${state.goal}</span>${btn('Ubah','step:1')}${btn('Lihat peta karier','map')}</div>`:n===2&&state.step===3?'<p>Persyaratan resmi belum tersedia.</p>':''}</div>`
}
function checklist(k){
 const checked=state.checks[k];
 return `<div class="rows"><strong aria-live="polite" id="count">${checked.length} dari 3 ditandai</strong><progress id="progress" max="3" value="${checked.length}" aria-label="Persiapan"></progress>
 ${tasks[k].map((t,i)=>`<label class="check"><input type="checkbox" data-item="${i}" ${checked.includes(i)?'checked':''}>${t}</label>`).join('')}
 <div class="actions">${btn('Atur ulang','resetList')}${link('Cetak daftar','cetak-'+k,'btn primary')}</div><p class="small">${note}</p></div>`
}
function promotion(){
 const choices=state.now?levels().slice(levels().indexOf(state.now)+1):[];
 const last=state.now&&!choices.length;
 const first=`<div class="grid">${jobField()}${field('Jenjang saat ini','now',levels(),state.now,'Pilih jenjang',!job())}${field('Jenjang tujuan','goal',choices,state.goal,'Pilih jenjang',!choices.length)}</div>
 ${job()?roadmap():''}${last?'<p>Anda telah memilih jenjang terakhir pada jalur ini.</p>':''}<div class="actions">${ready()?btn('Periksa persyaratan','step:2','primary'):''}${job()?btn('Ubah pilihan','resetPath'):''}</div>`;
 const second=`<h4>Persyaratan resmi</h4><p>Persyaratan untuk pilihan ini belum tersedia. Periksa sumber resmi sebelum menyiapkan berkas.</p><h4>Saran persiapan</h4><p>Catat jenjang tujuan dan susun pertanyaan untuk pengelola kepegawaian.</p><div class="actions">${btn('Lanjut ke daftar dokumen','step:3','primary')}${link('Buka regulasi','regulasi')}</div>`;
 return `<h2>Langkah persiapan</h2><p class="small">Pilihan dan centang bersifat sementara. Cetak daftar sebelum meninggalkan sesi.</p>${badge}${step(1,'Pilih jenis jabatan',first)}${step(2,'Periksa persyaratan',second)}${step(3,'Siapkan dokumen',checklist('kenaikan'))}`
}
// Panduan berbagi pilihan jabatan, tetapi memiliki daftar periksa terpisah.
function guide(k){
 const [,title,desc]=topics.find(t=>t[0]===k);
 const exam=k==='ukom';
 const body=k==='kenaikan'?promotion():`${badge}${jobField()}
 <div class="card rows">${exam?`<h3>Materi belajar</h3><p>Pelajari ruang lingkup tugas dan rangkum contoh pekerjaan yang pernah Anda tinjau.</p>${link('Buka materi persiapan','materi','')}<h3>Rujukan ujian</h3><p>Belum ada rujukan ujian atau jadwal resmi untuk pilihan ini.</p>`:`<h3>Jalur pengangkatan</h3><p>${job()?'Jalur resmi untuk '+job().name+' belum tersedia. Tanyakan jalur yang berlaku kepada pengelola kepegawaian.':'Pilih jabatan untuk meninjau konteks dan persiapan awal.'}</p>${job()?link('Lihat profil jabatan','profil-'+state.job,''):link('Jelajahi jabatan','direktori','')}`}</div>
 <div class="card rows"><h3>Daftar persiapan ${exam?'ujian':'awal'}</h3><p class="small">Pilihan bersifat sementara. Cetak sebelum meninggalkan sesi.</p>${checklist(k)}</div>`;
 return page(`<div class="crumbs">${link('Beranda','beranda','')} / ${link('Panduan','kenaikan','')} / ${title}</div>
 <div class="lead"><h1>${title}</h1><p>${k==='kenaikan'?'Rencanakan langkah berikutnya pada jalur jabatan fungsional.':desc}</p></div>
 <div class="guide"><aside class="panel side"><h3>Topik panduan</h3>${topics.map(([id,name])=>link(name,id,id===k?'active':'')).join('')}</aside>
 <div class="mobile">${field('Topik panduan','topic',topics,k,'Pilih topik')}</div><div class="rows">${body}</div></div>`)
}
function printView(k){
 if(!tasks[k]||k==='kenaikan'&&!ready())return guide('kenaikan');
 const checked=state.checks[k],count=checked.length+' dari 3 ditandai';
 return page(lead('Pratinjau cetak','Tampilan kertas A4 · '+count,k,'Kembali ke daftar')+`<div class="actions noPrint">${btn('Cetak / Simpan PDF','print','primary')}</div><br><article class="paper stack"><h2>Portal Jafung · Lembar persiapan</h2>${badge}<h3>${topics.find(t=>t[0]===k)[1]}</h3><p>Jabatan · ${job()?.name||'Belum dipilih'}${k==='kenaikan'?'<br>Jenjang saat ini · '+state.now+' &nbsp; Jenjang tujuan · '+state.goal:''}</p><strong>${count}</strong>${tasks[k].map((t,i)=>'<div>'+(checked.includes(i)?'☑':'☐')+' &nbsp; '+t+'</div>').join('')}<p class="small">${note}</p></article>`)
}
function library(){
 return page(lead('Ruang Belajar','Baca artikel, pelajari istilah, dan temukan jawaban singkat.')+`<div class="columns"><div class="stack"><h2>Artikel</h2><p>Bahan belajar umum untuk ASN yang mengenal jabatan fungsional.</p>${link('Materi persiapan uji kompetensi →','materi','')}<div class="panel rows"><h3>Glosarium</h3><p>JF · Jabatan fungsional<br>AK · Angka kredit<br>Ukom · Uji kompetensi<br>BMN · Barang milik negara</p></div></div><div class="stack"><h2>Pertanyaan Umum</h2><input id="faq" type="search" aria-label="Cari pertanyaan" placeholder="Cari pertanyaan">${questions()}</div></div>`)
}
function article(){return page(lead('Materi persiapan uji kompetensi','Bahan belajar umum, bukan kisi-kisi ujian resmi.','ukom','Kembali ke Uji Kompetensi')+`<div class="stack">
 ${[['Kenali ruang lingkup tugas','Pelajari gambaran tugas dan istilah jabatan yang ingin didalami.'],['Latih penjelasan contoh pekerjaan','Rangkum tujuan, langkah, dan hasil dari satu contoh kegiatan. Hindari mencantumkan data pribadi.'],['Konfirmasi rujukan','Tanyakan materi, format, dan jadwal ujian kepada pengelola. Rujukan resmi belum tersedia.']].map(([a,b],i)=>`<div class="card rows"><h3>0${i+1} · ${a}</h3><p>${b}</p></div>`).join('')}
 <div>${link('Buka glosarium','belajar')}</div></div>`)}
function documents(isReg){
 const source=isReg?regulations:forms;
 return page(lead(isReg?'Regulasi':'Formulir',isReg?'Temukan ketentuan dari sumber resmi yang sudah diperiksa.':'Temukan pratinjau formulir kosong yang bersumber resmi.')+`<div class="stack">
 ${isReg||source.length?`<form id="docs" class="searchbar">${icon('search')}<input id="docQuery" type="search" aria-label="Cari dokumen" placeholder="${isReg?'Cari judul atau nomor peraturan':'Cari formulir'}"><button class="primary">Cari</button></form>`:''}
 ${isReg?`<div class="actions">${['Topik','Tahun','Penerbit','Jabatan'].map((n,i)=>field(n,'doc'+i,unique(source.map(r=>String(r[['topic','year','publisher','job'][i]]))),'','Semua',!source.length)).join('')}</div>`:''}
 <div id="docList" class="rows" aria-live="polite">${docRows(source,isReg)}</div><div>${link('Kembali ke panduan','kenaikan')}</div></div>`)
}
function docRows(rows,reg){
 if(!rows.length)return `<div class="empty rows"><h3>${reg?'Belum ada regulasi terverifikasi':'Belum ada formulir yang dapat diunduh'}</h3><p>${reg?'Dokumen dan tautan resmi akan ditampilkan setelah sumber diperiksa.':'Berkas kosong akan ditampilkan setelah sumber dan versinya diperiksa.'}</p></div>`;
 return rows.map(r=>`<article class="card rows"><h3>${esc(r.title)}</h3><p>${esc(reg?[r.number,r.year,r.publisher,r.topic,r.job].join(' · '):[r.format,r.version,r.publisher].join(' · '))}</p><p>${esc(r.description)}</p><small>Sumber diperiksa pada ${esc(r.checked)}</small>${/^https:\/\//.test(r.url)?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${reg?'Buka peraturan resmi':'Buka formulir kosong'} ↗</a>`:''}</article>`).join('')
}
function findDocs(){
 const reg=route==='regulasi',source=reg?regulations:forms;
 const rows=source.filter(r=>matches([r.title,r.number,r.description].join(' '),$('#docQuery').value)&&(!reg||['topic','year','publisher','job'].every((k,i)=>!$('#doc'+i).value||$('#doc'+i).value===String(r[k]))));
 $('#docList').innerHTML=source.length&&!rows.length?'<p>Dokumen tidak ditemukan.</p>'+btn('Hapus filter','clearDocs'):docRows(rows,reg);
}
const searchItems=[
 ...topics.map(([id,title,desc])=>['Panduan',title,id,desc]),
 ['Panduan','Simulasi angka kredit','simulasi','Hitung sisa angka kredit menuju target.'],
 ['Panduan','Peta karier','kenaikan','Jelajahi jenjang pada jalur jabatan pilihan Anda.'],
 ['Jabatan','Direktori jabatan fungsional','direktori','Bandingkan dua jabatan fungsional.'],
 ...jobs.map(j=>['Jabatan',j.name,'profil-'+j.id,j.field+' · '+Object.keys(j.levels).join(', ')+' · '+j.task]),
 ['Materi belajar','Materi persiapan uji kompetensi','materi','Bahan belajar umum dan latihan.'],
 ['Materi belajar','Ruang Belajar','belajar','Glosarium dan pertanyaan umum.'],
 ...faq.map(([a,b])=>['FAQ',a,'belajar',b]),
 ['Regulasi','Regulasi','regulasi','Daftar peraturan dan rujukan.'],
 ['Pembelajaran','Pusat Pembelajaran','pembelajaran','Materi dan kuis setiap jabatan.'],
 ['Simulasi','Simulasi Proses Pengajuan','simulasi-pengajuan','Latihan pengangkatan, kenaikan jenjang, dan uji kompetensi.'],
 ['Progres','Progres Belajar','progres','Pantau modul pembelajaran yang diselesaikan.'],
 ...regulations.map(r=>['Regulasi',r.title,'regulasi',r.number+' '+r.description]),

];
function normal(s){return s.toLowerCase().trim().replace(/\b(jafung|jf)\b/g,'jabatan fungsional').replace(/\bukom\b/g,'uji kompetensi').replace(/\bak\b/g,'angka kredit')}
function matches(text,q){const t=normal(text);return normal(q).split(/\s+/).every(w=>t.includes(w))}
function results(q){return searchItems.filter(([,title,id,desc])=>matches(title+' '+desc+(id.startsWith('profil')?' jabatan fungsional':''),q))}
function searchPage(){
 const rows=query?results(query):searchItems.slice(0,4);
 const groups=unique(searchItems.map(r=>r[0]));
 const body=groups.filter(g=>!kind||kind===g).map(g=>{
 const items=rows.filter(r=>r[0]===g);
 return items.length?`<div class="rows"><h3>${g} · ${items.length} hasil</h3>${items.map(([,title,id,desc])=>`<div class="row"><div><strong>${esc(title)}</strong><p>${esc(desc)}</p></div>${link('Buka '+esc(title),id)}</div>`).join('')}</div>`:''
 }).join('');
 return page(lead(query?'Hasil pencarian':'Topik populer','Telusuri jabatan, panduan, materi belajar, atau peraturan.')+`<div class="stack">${searchBar(query)}<p class="small">JF = jabatan fungsional · AK = angka kredit · ukom = uji kompetensi</p>
 ${query?'<div class="actions">'+['',...groups].map(g=>btn(g||'Semua hasil','kind:'+g,kind===g?'active':'')).join('')+'</div>':''}
 ${body||'<div class="empty stack"><h3>Tidak ada hasil</h3><p>Coba kata kunci lain seperti “ukom” atau hapus filter yang dipilih.</p><div>'+btn('Hapus filter','resetSearch')+'</div></div>'}</div>`)
}
function calculator(){
 return page(lead('Simulasi angka kredit','Bandingkan angka kredit saat ini dengan target pilihan Anda.')+`<form class="stack" id="calc" autocomplete="off">${badge}
 <div class="columns">${['Angka kredit saat ini','Target angka kredit'].map((t,i)=>`<label>${t}<input id="val${i}" inputmode="decimal" placeholder="${i?'Contoh 100':'Contoh 75,5'}" maxlength="16" aria-describedby="err${i}"><span class="err" id="err${i}"></span></label>`).join('')}</div>
 <div class="actions"><button class="primary">Hitung</button>${btn('Atur ulang','resetCalc')}${btn('Gunakan angka contoh','examples')}</div><div id="answer" aria-live="polite"></div>
 <p class="small">Simulasi ini membandingkan angka yang Anda masukkan. Hasilnya tidak menentukan kelayakan kenaikan jenjang atau penetapan angka kredit.</p></form>`)
}
function calculate(){
 let bad=false;
 const [a,b]=[0,1].map(i=>{
 const el=$('#val'+i),s=el.value.trim().replace(',','.'),n=Number(s);
 let err='';
 if(!s)err=i?'Isi target angka kredit.':'Isi angka kredit saat ini.';
 else if(!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)||!Number.isFinite(n)||Math.abs(n)>999999999||s.split('.')[1]?.length>6)err='Gunakan maksimal 9 angka sebelum koma dan 6 angka desimal, tanpa pemisah ribuan.';
 else if(i&&n<=0)err='Target harus lebih besar dari nol.';
 else if(n<0)err='Angka kredit tidak boleh negatif.';
 $('#err'+i).textContent=err;el.setAttribute('aria-invalid',String(!!err));
 if(err&&!bad){el.focus();bad=true}return n
 });
 const answer=$('#answer');answer.innerHTML='';if(bad)return;
 const fmt=n=>n.toLocaleString('id-ID',{maximumFractionDigits:8}),pct=a/b*100;
 answer.innerHTML=`<div class="panel rows"><h2>${fmt(a)} dari ${fmt(b)}</h2><progress max="100" value="${Math.min(pct,100)}" aria-label="Capaian"></progress><strong>Sisa ${fmt(Math.max(0,b-a))} · Capaian ${fmt(pct)}%</strong>${a>=b?'<p>Target angka yang Anda masukkan sudah tercapai.</p>':''}</div>`
}
function pop(title,content,chat=false){
 modal.className=chat?'chat':'';
 modal.innerHTML=`<div class="chatHead"><h2 id="modalTitle">${title}</h2>${btn(icon('close'),'close','close','aria-label="Tutup"')}</div><div class="stack">${content}</div>`;
 if(!modal.open)modal.showModal();
 modal.querySelector('.close').focus()
}
function chat(i){
 const a=assistant[i];
 const msg=a?`<div class="bubble me"><strong>Anda</strong><p>${a[0]}</p></div><div class="bubble"><strong>Asisten AI Jafung</strong><p>${a[1]}</p></div>${link(a[2],a[3],'btn primary')}${btn('Lihat pertanyaan lain','ask')}`:`<div class="bubble"><strong>Halo! Ada yang bisa dibantu?</strong><p>Pilih pertanyaan untuk mencoba percakapan.</p></div>${assistant.map(([q],n)=>btn(q,'ask:'+n)).join('')}`;
 pop('Asisten AI Jafung','<span class="badge">Simulasi percakapan</span>'+msg+'<p class="small">Jangan kirim NIP atau data pribadi. Jawaban bukan ketentuan resmi.</p>',true)
}
function showLevel(l){
 pop('Rincian jenjang '+l,`${badge}<p><strong>Contoh tugas</strong><br>${job().levels[l]}</p><p><strong>Persiapan</strong><br>${job().prep}</p>${btn('Tutup rincian','close','primary')}`)
}
// Navigasi hash mendukung GitHub Pages pada subfolder repositori.
function draw(top=false){
 let key=location.hash.substring(1)||'beranda';
 if(key==='cetak-kenaikan'&&!ready())key='kenaikan';
 if(route!==key&&key.startsWith('profil-'))fromProfile=['bandingkan','cari','pengangkatan','direktori','beranda'].includes(route)?route:'direktori';
 route=key;
 if(modal.open)modal.close();
 navigation();
 const screens={beranda:home,direktori:directoryPage,bandingkan:compare,belajar:library,materi:article,simulasi:calculator,cari:searchPage,regulasi:()=>documents(true),pembelajaran:()=>learningFeature.home(),modul:()=>learningFeature.modulePage(),'simulasi-pengajuan':()=>learningFeature.simulationPage(),progres:()=>learningFeature.progressPage()};
 let html;
 if(Object.hasOwn(screens,key))html=screens[key]();
 else if(topics.some(t=>t[0]===key))html=guide(key);
 else if(key.startsWith('profil-')&&jobs.some(j=>j.id===key.slice(7)))html=profile(jobs.find(j=>j.id===key.slice(7)));
 else if(key.startsWith('cetak-')&&Object.hasOwn(tasks,key.slice(6)))html=printView(key.slice(6));
 else html=home();
 main.innerHTML=html;
 document.title=($('h1')?.innerText.replace(/\n/g,' ')||'Beranda')+' | Portal Jafung';
 if(top){main.focus({preventScroll:true});window.scrollTo(0,0)}
}
function go(page){if(location.hash==='#'+page)draw(true);else location.hash=page}
function focusStep(n){
 const el=$('#step'+n);if(!el)return;
 el.querySelector('button').focus({preventScroll:true});
 if(el.getBoundingClientRect().bottom>innerHeight-78||el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'})
}
// Jangan menghapus centang lama sampai pengguna menyetujui perubahan jalur.
function setPath(patch,toGuide=false){
 const changed=patch.job!==undefined&&patch.job!==state.job;
 const affected=changed?Object.keys(tasks):['kenaikan'];
 const apply=()=>{
 if(changed||!toGuide){
   for(const k of affected)state.checks[k]=[];
   Object.assign(state,{step:1},patch)
 }else state.step=1;
 if(toGuide)go('kenaikan');else{draw();$('#'+('job' in patch?'jabatan':'now' in patch?'now':'goal'))?.focus({preventScroll:true})}
 };
 if((changed||!toGuide)&&affected.some(k=>state.checks[k].length)){
 pending=apply;
 pop('Ganti jalur dan hapus centang sebelumnya?',`<p>${changed?'Centang pada semua panduan akan dihapus jika Anda mengganti jabatan.':'Centang pada panduan kenaikan jenjang akan dihapus.'}</p><div class="actions">${btn('Batal','close')}${btn('Ganti jalur','confirm','primary')}</div>`)
 }else apply()
}
function refreshRows(action){
 $('#jobRows').innerHTML=jobRows();
 const target=Array.from($('#jobRows').querySelectorAll('button')).find(b=>b.dataset.do===action);
 target?.focus({preventScroll:true})
}
// Aksi yang dapat dipicu tombol dan dialog.
function action(cmd,param){
 switch(cmd){
 case 'close':modal.close();break;
 case 'confirm':{const run=pending;pending=null;modal.close();run?.();break}
 case 'print':window.print();break;
 case 'ask':chat(param);break;
 case 'level':showLevel(param);break;
 case 'map':pop('Peta karier',badge+roadmap());break;
 case 'pick':selected=selected.includes(param)?selected.filter(id=>id!==param):[...selected,param].slice(0,2);refreshRows('pick:'+param);break;
 case 'clearFilters':filters=['','',''];[0,1,2].forEach(i=>$('#dir'+i).value='');refreshRows(cmd);break;
 case 'clearPicks':selected=[];refreshRows('clearFilters');break;
 case 'compare':go('bandingkan');break;
 case 'guide':setPath({job:param,now:'',goal:''},true);break;
 case 'resetPath':setPath({job:'',now:'',goal:''});break;
 case 'step':state.step=Number(param);draw();focusStep(param);break;
 case 'resetList':state.checks[route]=[];draw();if(route==='kenaikan')focusStep(3);break;
 case 'kind':kind=param;draw();break;
 case 'resetSearch':if(!kind)query='';kind='';draw();$('#q').focus();break;
 case 'clearDocs':draw();break;
 case 'resetCalc':draw();$('#val0').focus();break;
 case 'examples':pop('Pilih skenario simulasi',badge+['75,5 dari 100','110 dari 100','Contoh angka tidak valid'].map((l,i)=>btn(l,'example:'+i)).join(''));break;
 case 'example':modal.close();$('#val0').value=['75,5','110','-5'][param];$('#val1').value=param==='2'?'0':'100';calculate();break;
 default: if(window.learningFeature&&window.learningFeature.action(cmd,param))break;
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');
 if(!e.target.closest('#global')&&$('#suggest'))$('#suggest').replaceChildren();
 if(!e.target.closest('header'))menu(false);
 if(e.target===modal){
 const box=modal.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
 }
 if(!el)return;
 if(el.id==='hamburger')return menu(!$('#menu').classList.contains('open'));
 if(el.id==='chat')return chat();
 if(el.matches('.skip')){e.preventDefault();main.focus();return}
 if(el.matches('a[href^="#"]')){
 menu(false);modal.close();
 if(el.hash===location.hash){e.preventDefault();draw(true)}
 return
 }
 if(el.dataset.do)action(...el.dataset.do.split(':'))
});
document.addEventListener('change',e=>{
 const el=e.target,{id,value}=el;
 if(window.learningFeature&&window.learningFeature.change(el))return;
 if(id==='topic'){if(value)go(value);else el.value=route}
 if(id==='jabatan'){el.value=state.job;setPath({job:value,now:'',goal:''})}
 if(id==='now'){el.value=state.now;setPath({now:value,goal:''})}
 if(id==='goal'){el.value=state.goal;setPath({goal:value})}
 if(/^dir\d$/.test(id)){filters[Number(id[3])]=value;refreshRows('')}
 if(/^doc\d$/.test(id))findDocs();
 if(el.hasAttribute('data-item')){
 const list=state.checks[route],idx=Number(el.dataset.item);
 if(el.checked)list.push(idx);else list.splice(list.indexOf(idx),1);
 $('#count').textContent=list.length+' dari 3 ditandai';$('#progress').value=list.length
 }
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='global'){query=$('#q').value.trim();kind='';go('cari')}
 if(e.target.id==='calc')calculate();
 if(e.target.id==='docs')findDocs()
});
document.addEventListener('input',e=>{
 const {id,value}=e.target;
 if(id==='q'){
 const items=value.trim()?results(value).slice(0,5):[];
 $('#suggest').innerHTML=items.map(([,t,k])=>link(esc(t),k,'')).join('')||(value.trim()?'<span>Tidak ada saran. Coba kata kunci lain.</span>':'')
 }
 if(id==='faq'){
 let count=0;
 for(const d of document.querySelectorAll('#questions details')){d.hidden=!matches(d.textContent,value);if(!d.hidden)count++}
 $('#noFAQ').hidden=!!count
 }
 if(id==='docQuery')findDocs();
 if(id==='val0'||id==='val1'){$('#answer').replaceChildren();$('#err'+id.at(-1)).textContent='';e.target.removeAttribute('aria-invalid')}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){menu(false);$('#suggest')?.replaceChildren()}
 if(e.key==='ArrowDown'&&e.target.id==='q'&&$('#suggest a')){e.preventDefault();$('#suggest a').focus()}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('#global'))$('#suggest')?.replaceChildren()});
window.addEventListener('hashchange',()=>draw(true));
draw();
