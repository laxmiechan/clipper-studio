import './styles.css'
import { normalizeWords,parseSrt,findHighlights,captionGroups,makeSrt } from './highlights.js'
import { getAudio,renderClip } from './engine.js'
const $=id=>document.getElementById(id)
const icons={
  upload:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5"/></svg>',
  scissors:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 12 12M8 16 20 4M14 12l6-6"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>',
  spark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z"/></svg>',
  download:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4v12m-5-5 5 5 5-5M4 17v3h16v-3"/></svg>'
}
$('app').innerHTML=`
<header class="top"><a class="brand" href="./"><span class="logo">${icons.scissors}</span><span>clipper<span class="studio">studio.</span><small>LOCAL-FIRST VIDEO LAB</small></span></a><div class="top-right"><span class="badge"><i></i> Browser engine</span><a href="#guide">Cara pakai ↗</a></div></header>
<main>
<section class="intro"><div class="eyebrow"><span>✳</span> CREATE MORE. EDIT LESS.</div><h1>Big videos.<br><em>Small moments.</em></h1><p>Temukan potongan menarik dari video panjang, ubah jadi short vertikal dengan caption, dan export MP4. Semua di browser lo.</p><div class="proof"><span>${icons.lock} Video tetap di perangkat</span><span>No API key</span><span>No watermark</span></div><div class="intro-art" aria-hidden="true"><div class="frame f1"><div class="frame-inner"><b>01.</b><div class="mini-line"></div><div class="mini-line short"></div><small>LONG FORM</small></div></div><div class="frame f2"><div class="frame-inner"><div class="playmark">▶</div><div class="caption-art">FIND YOUR<br><mark>BEST MOMENT.</mark></div><i>9:16</i></div></div><div class="art-tag">✨ CLIP READY</div></div></section>
<div class="workspace-title"><div><span class="eyebrow">01 / WORKSPACE</span><h2>Let's make clips.</h2></div><span class="version">BETA · V0.1</span></div>
<section class="workspace">
<div class="left"><div class="panel source"><div class="panel-heading"><span class="number">01</span><div><h3>Source video</h3><p>Upload video yang boleh lo gunakan.</p></div></div>
<input type="file" id="file" accept="video/*,.mp4,.mov,.webm,.mkv" hidden>
<div id="drop" class="drop" role="button" tabindex="0"><span class="upload-icon">${icons.upload}</span><strong>Drag & drop video here</strong><small>MP4, MOV, WebM · maks. 250 MB / 30 menit</small><button id="browse" type="button" class="button secondary">Pilih video</button></div>
<div id="sourceBox" hidden><div class="source-info"><div><strong id="filename"></strong><small id="filemeta"></small></div><button class="text-btn" id="replace">Ganti video</button></div><video id="sourceVideo" controls playsinline preload="metadata"></video></div>
<button id="demo" class="demo-btn">▶ Coba video demo <span>English · 32 detik</span></button>
</div>
<div class="panel settings"><div class="panel-heading"><span class="number">02</span><div><h3>Clip settings</h3><p>Tentukan gaya dan panjang video.</p></div></div>
<div class="fields"><label>Bahasa audio<select id="language"><option value="auto">Auto detect</option><option value="indonesian">Bahasa Indonesia</option><option value="english">English</option></select></label><label>Durasi target<select id="length"><option value="15">15 detik</option><option value="30" selected>30 detik</option><option value="45">45 detik</option><option value="60">60 detik</option></select></label><label>Jumlah clip<select id="count"><option>3</option><option selected>5</option><option>8</option></select></label><label>Aspect ratio<select id="aspect"><option value="vertical">9:16 · Shorts</option><option value="square">1:1 · Social</option><option value="landscape">16:9 · Landscape</option></select></label><label class="full">Fokus topik (opsional)<input id="focus" placeholder="contoh: insight market, tips, momen lucu"></label></div>
<div class="settings-line"><div><strong>Animated captions</strong><small>Subtitle dengan highlight kata aktif</small></div><label class="switch"><input id="captions" type="checkbox" checked><span></span></label></div>
<div class="fields"><label>Caption style<select id="style"><option value="bold">Bold yellow</option><option value="neon">Mint highlight</option><option value="clean">Clean white</option></select></label><label>Caption position<select id="position"><option value="bottom">Bottom safe zone</option><option value="middle">Center</option></select></label><label class="full">Framing<select id="framing"><option value="crop">Fill · Crop center (adjustable)</option><option value="fit">Fit · Keep full video</option></select></label></div>
<label class="crop-label">Posisi crop <input type="range" id="crop" min="0" max="100" value="50"></label>
<button class="button primary wide" id="analyze" disabled>${icons.spark} Find highlights <span>↗</span></button>
<p class="muted tiny">Model AI diunduh pertama kali. Tunggu sampai selesai; jangan tutup tab.</p>
<div id="status" class="status" aria-live="polite">Pilih video untuk memulai.</div>
<div class="fallback"><label for="srt">Sudah punya subtitle? <b>Import .srt / .vtt</b></label><input type="file" id="srt" accept=".srt,.vtt" disabled hidden><button id="manual" class="text-btn" disabled>+ Manual clip</button></div>
</div></div>
<div class="right"><div class="panel results"><div class="panel-heading results-heading"><span class="number">03</span><div><h3>Generated moments</h3><p id="resSub">Clip terbaik akan muncul di sini.</p></div><span class="pill" id="clipCount">0 clips</span></div>
<div id="empty" class="empty"><div class="empty-icon">${icons.scissors}</div><h3>Good things take a cut.</h3><p>Upload video untuk menemukan momen yang layak dijadikan short. Atau coba demo bawaan.</p><div class="empty-line"><span></span><span></span><span></span><span></span><span></span><span></span></div></div>
<div id="cards" class="cards"></div>
<div id="editor" hidden class="editor"><div class="editor-top"><div><span class="eyebrow">CLIP INSPECTOR</span><h3 id="editTitle">Edit moment</h3></div><span id="editScore" class="score"></span></div><div class="editor-grid"><div class="preview-column"><div id="previewFrame" class="preview-frame"><video id="preview" playsinline controls preload="metadata"></video><div id="previewCaption" class="preview-caption"></div><span class="preview-label">SOURCE PREVIEW</span></div><button class="button secondary wide" id="previewPlay">▶ Play selected range</button></div><div class="edit-controls"><div class="fields"><label>Start (sec)<input id="start" type="number" step="0.1" min="0"></label><label>End (sec)<input id="end" type="number" step="0.1" min="0"></label></div><label>Nama clip<input id="titleInput" maxlength="120"></label><label>Isi transcript<textarea id="clipText" rows="5" readonly></textarea></label><small class="muted">Subtitle menggunakan timestamp Whisper asli; subtitle impor memakai estimasi per kata.</small><button id="saveTrim" class="button secondary wide">Apply trim</button><button id="render" class="button primary wide">${icons.download} Render MP4</button><div id="downloadBox" hidden><video id="exportVideo" controls playsinline></video><a id="download" class="button primary wide" download>↓ Download MP4</a></div><button id="downloadSrt" class="text-btn">Download subtitle .SRT</button><div id="exportStatus" class="status" aria-live="polite"></div></div></div></div>
</div><div class="panel transcript"><div class="panel-heading"><span class="number">04</span><div><h3>Full transcript</h3><p>Transkrip asli dan waktu awal tiap kalimat.</p></div><button class="text-btn" id="copyTranscript" disabled>Copy</button></div><pre id="fullTranscript">Belum ada transcript.</pre></div></div>
</section>
<section id="guide" class="guide"><span class="eyebrow">THE LITTLE DETAILS</span><h2>Made for creators.</h2><div class="guide-grid"><article><span>01</span><h3>Upload & transcribe</h3><p>Whisper multilingual berjalan lokal. Model perlu diunduh sekali; perangkat yang lebih kencang akan memproses lebih cepat.</p></article><article><span>02</span><h3>Review highlights</h3><p>Skor berbasis isi transkrip, pembuka, kepadatan dan fokus topik. Bukan prediksi views. Atur ulang waktu sebelum export.</p></article><article><span>03</span><h3>Export & share</h3><p>FFmpeg WebAssembly membuat MP4 720p dengan crop dan subtitle. File tetap di perangkat user; tidak ada proses upload ke server.</p></article></div><p class="notice">Beta: video panjang dan HP lama bisa lambat atau kehabisan memori. Coba MP4 H.264 1–5 menit di Chrome terbaru. Belum mendukung import link YouTube, auto face tracking, atau posting otomatis.</p></section>
</main><footer><span>clipperstudio. <small>Built for independent creators.</small></span><span>OPEN-SOURCE ENGINES · WHISPER + FFMPEG</span></footer>`
let file, sourceURL, duration=0, words=[], clips=[], selected=-1, worker, busy=false, exportURL, playRange=false
const fmt=t=>{let n=Math.max(0,Math.floor(t));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function status(t,error=false){$('status').textContent=t;$('status').classList.toggle('error',error)}
function exportStatus(t,error=false){$('exportStatus').textContent=t;$('exportStatus').classList.toggle('error',error)}
function settings(){return {length:+$('length').value,count:+$('count').value,focus:$('focus').value,aspect:$('aspect').value,framing:$('framing').value,captions:$('captions').checked,style:$('style').value,position:$('position').value,crop:+$('crop').value/100}}
function controls(){for(let id of ['analyze','srt','manual','browse','replace','demo','render','saveTrim','previewPlay','downloadSrt']) $(id).disabled=busy||(['analyze','srt','manual'].includes(id)&&!file)||(['render','saveTrim','previewPlay','downloadSrt'].includes(id)&&selected<0);$('file').disabled=busy}
function clearExport(){if(exportURL)URL.revokeObjectURL(exportURL);exportURL=null;$('exportVideo').removeAttribute('src');$('downloadBox').hidden=true;exportStatus('')}
function clearClips(){words=[];clips=[];selected=-1;clearExport();drawCards();$('fullTranscript').textContent='Belum ada transcript.';$('copyTranscript').disabled=true}
async function useFile(f){
 if(!f||busy)return
 if(f.size>250*1024*1024){status('File terlalu besar. Batas versi beta 250 MB.',true);return}
 const url=URL.createObjectURL(f)
 const v=document.createElement('video');v.preload='metadata';v.src=url
 try{
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Video metadata tidak bisa dibaca.')),12000);v.onloadedmetadata=()=>{clearTimeout(timeout);resolve()};v.onerror=()=>{clearTimeout(timeout);reject(new Error('Format video tidak bisa dibaca browser. Coba MP4 H.264.'))}})
  if(!Number.isFinite(v.duration)||v.duration<=0||v.duration>1800)throw new Error('Durasi maksimal 30 menit pada versi beta.')
  if(!v.videoWidth)throw new Error('File harus berisi video, bukan audio saja.')
  if(sourceURL)URL.revokeObjectURL(sourceURL)
  file=f;sourceURL=url;duration=v.duration;clearClips();$('sourceVideo').src=url;$('preview').src=url;$('drop').hidden=true;$('sourceBox').hidden=false
  $('filename').textContent=f.name;$('filemeta').textContent=fmt(duration)+' · '+(f.size/1048576).toFixed(1)+' MB · '+v.videoWidth+'×'+v.videoHeight
  status('Video siap. Klik Find highlights untuk mulai.');controls()
 }catch(e){URL.revokeObjectURL(url);status(e.message,true)}
}
$('file').addEventListener('change',e=>{useFile(e.target.files[0]);e.target.value=''})
$('browse').onclick=e=>{e.stopPropagation();$('file').click()}
$('replace').onclick=()=>$('file').click()
$('drop').onclick=()=>$('file').click()
$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}}
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('drag')}
$('drop').ondragleave=()=>$('drop').classList.remove('drag')
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('drag');useFile(e.dataTransfer.files[0])}
$('demo').onclick=async()=>{try{const r=await fetch(new URL('assets/demo.mp4',document.baseURI));if(!r.ok)throw Error('Demo tidak tersedia');await useFile(new File([await r.blob()],'Creator notes - demo.mp4',{type:'video/mp4'}));$('language').value='english';$('framing').value='fit';updatePreview()}catch(e){status(e.message,true)}}
function runWhisper(audio){return new Promise((resolve,reject)=>{
 if(!worker)worker=new Worker(new URL('./transcribe-worker.js',import.meta.url),{type:'module'})
 worker.onmessage=({data})=>{if(data.type==='progress')status(data.message);if(data.type==='done')resolve(data.result);if(data.type==='error')reject(new Error(data.message))}
 worker.onerror=e=>{worker.terminate();worker=null;reject(new Error(e.message||'Whisper worker gagal dimuat.'))}
 worker.postMessage({audio,language:$('language').value},[audio.buffer])
})}
function showTranscript(){
 let lines=[],line=[],last=0
 words.forEach((w,i)=>{if(!line.length)last=w.start;line.push(w.text);if(/[.!?…]$/.test(w.text)||line.length>=18||i===words.length-1){lines.push('['+fmt(last)+'] '+line.join(' '));line=[]}})
 $('fullTranscript').textContent=lines.join('\n')||'Tidak ada ucapan terdeteksi.';$('copyTranscript').disabled=!words.length
}
function generate(){clips=findHighlights(words,duration,settings());selected=-1;showTranscript();drawCards();if(clips.length)select(0)}
$('analyze').onclick=async()=>{
 if(!file||busy)return
 busy=true;controls();status('Menyiapkan video…')
 try{const audio=await getAudio(file,status);const result=await runWhisper(audio);words=normalizeWords(result.chunks,duration)
 if(!words.length)throw new Error('Tidak ada kata terdeteksi. Coba import subtitle atau tambah manual clip.')
 generate();status('Selesai! '+clips.length+' clip ditemukan. Review dan export di panel kanan.')
 }catch(e){status('Gagal: '+e.message+' — Bisa coba import SRT atau manual clip.',true)}
 finally{busy=false;controls()}
}
$('srt').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!file||busy)return;try{words=parseSrt(await f.text(),duration);if(!words.length)throw new Error('Tidak ada timestamp subtitle valid.');generate();status('Subtitle berhasil diimpor. '+clips.length+' clip ditemukan.')}catch(e){status(e.message,true)}}
$('manual').onclick=()=>{if(!file||busy)return;const end=Math.min(duration,+$('length').value);clips.push({start:0,end,hook:'Manual clip '+(clips.length+1),score:null,reason:'Pilihan manual',text:''});drawCards();select(clips.length-1);status('Manual clip ditambahkan. Atur waktu dan render.')}
function drawCards(){
 $('empty').hidden=clips.length>0;$('clipCount').textContent=clips.length+' clips';$('resSub').textContent=clips.length?'Klik clip untuk preview, trim, dan export.':'Clip terbaik akan muncul di sini.';$('editor').hidden=selected<0
 $('cards').innerHTML=clips.map((c,i)=>`<button type="button" class="clip-card ${i===selected?'active':''}" data-index="${i}"><div class="thumb"><span>${String(i+1).padStart(2,'0')}</span><b>▶</b></div><div class="clip-info"><strong>${esc(c.hook||'Clip '+(i+1))}</strong><small>${fmt(c.start)} – ${fmt(c.end)} · ${Math.round(c.end-c.start)}s</small><span>${esc(c.reason)}</span></div><div class="score">${c.score??'—'}<small>fit score</small></div></button>`).join('')
 $('cards').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(!busy)select(+b.dataset.index)})
}
function select(i){selected=i;const c=clips[i];drawCards();clearExport();$('editor').hidden=false;$('editTitle').textContent='Clip '+(i+1);$('editScore').textContent=c.score==null?'MANUAL':c.score+' / 100';$('start').value=c.start.toFixed(1);$('end').value=c.end.toFixed(1);$('start').max=duration;$('end').max=duration;$('titleInput').value=c.hook||'';$('clipText').value=words.filter(w=>w.end>c.start&&w.start<c.end).map(w=>w.text).join(' ');$('preview').pause();$('preview').currentTime=c.start;playRange=false;updatePreview();controls()}
function applyTrim(){if(selected<0)return false;const a=+$('start').value,b=+$('end').value;if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b>duration+.05||b-a<.3){exportStatus('Start dan End tidak valid. Pastikan durasi > 0.3 detik.',true);return false}
 const c=clips[selected],changed=Math.abs(c.start-a)>.05||Math.abs(c.end-b)>.05;c.start=Math.max(0,a);c.end=Math.min(duration,b);c.hook=$('titleInput').value.trim()||'Clip '+(selected+1);if(changed)c.reason='Trim disesuaikan';c.text=words.filter(w=>w.end>c.start&&w.start<c.end).map(w=>w.text).join(' ');$('clipText').value=c.text;drawCards();clearExport();$('preview').currentTime=c.start;updatePreview();return true}
$('saveTrim').onclick=()=>{if(applyTrim())exportStatus('Trim disimpan.')}
$('previewPlay').onclick=()=>{if(selected<0||busy)return;const a=+$('start').value,b=+$('end').value;if(a<0||b<=a||b>duration+.05){exportStatus('Periksa waktu clip.',true);return}playRange=true;$('preview').currentTime=a;$('preview').play().catch(e=>exportStatus(e.message,true))}
$('preview').ontimeupdate=()=>{if(playRange&&$('preview').currentTime>=+$('end').value){$('preview').pause();playRange=false}updatePreview()}
function updatePreview(){const s=settings();$('previewFrame').style.aspectRatio=s.aspect==='square'?'1 / 1':s.aspect==='landscape'?'16 / 9':'9 / 16';$('preview').style.objectFit=s.framing==='fit'?'contain':'cover';$('preview').style.objectPosition=(s.crop*100)+'% center';$('previewCaption').className='preview-caption '+s.style+' '+s.position
 if(selected<0||!s.captions){$('previewCaption').textContent='';return}const c=clips[selected],t=$('preview').currentTime-c.start;const groups=captionGroups(words,c.start,c.end);const group=groups.find(g=>t>=g[0].start&&t<=g.at(-1).end);$('previewCaption').innerHTML=group?group.map((w,i)=>`<span class="${t>=w.start&&t<(group[i+1]?.start??w.end)?'spoken':''}">${esc(w.text)}</span>`).join(' '):''}
for(const id of ['aspect','framing','captions','style','position','crop'])$(id).oninput=()=>{clearExport();updatePreview()}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}
$('downloadSrt').onclick=()=>{if(selected<0)return;const c=clips[selected];const groups=captionGroups(words,c.start,c.end);if(!groups.length){exportStatus('Belum ada subtitle untuk clip ini.',true);return}downloadBlob(new Blob([makeSrt(groups)],{type:'text/plain'}),'clip-'+(selected+1)+'.srt')}
$('render').onclick=async()=>{if(!file||selected<0||busy||!applyTrim())return;busy=true;controls();$('sourceVideo').pause();$('preview').pause();exportStatus('Menyiapkan render…')
 try{const clip=clips[selected],blob=await renderClip(file,clip,words,settings(),exportStatus);exportURL=URL.createObjectURL(blob);$('exportVideo').src=exportURL;$('download').href=exportURL;$('download').download='clipper-studio-'+(selected+1)+'.mp4';$('downloadBox').hidden=false;exportStatus('MP4 siap! '+(blob.size/1048576).toFixed(1)+' MB. Preview hasil render sebelum download.')}
 catch(e){exportStatus(e.message,true)}finally{busy=false;controls()}}
$('copyTranscript').onclick=async()=>{try{await navigator.clipboard.writeText($('fullTranscript').textContent);$('copyTranscript').textContent='Copied!';setTimeout(()=>$('copyTranscript').textContent='Copy',1300)}catch{status('Clipboard tidak tersedia.',true)}}
controls()
