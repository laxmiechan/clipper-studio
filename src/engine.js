import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import { makeAss, captionGroups } from './highlights.js'
let ffmpeg, loading
export async function getFF(onProgress){
  if(!ffmpeg){
    if(!loading)loading=(async()=>{
      const instance=new FFmpeg()
      const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm'
      onProgress?.('Menyiapkan engine video (~32 MB)…')
      await instance.load({coreURL:await toBlobURL(base+'/ffmpeg-core.js','text/javascript'),wasmURL:await toBlobURL(base+'/ffmpeg-core.wasm','application/wasm')})
      ffmpeg=instance;return instance
    })().catch(err=>{loading=null;throw err})
    return loading
  }return ffmpeg
}
let serial=0
async function cleanup(ff, files){for(const file of files)try{await ff.deleteFile(file)}catch{}}
const inputName=f=>'source-'+(++serial)+'.'+((f.name||'video.mp4').split('.').at(-1).replace(/[^a-z0-9]/gi,'')||'mp4')
export async function getAudio(file,onProgress){
  const ff=await getFF(onProgress), input=inputName(file), output='audio-'+serial+'.wav'
  try{
    await ff.writeFile(input,await fetchFile(file));onProgress?.('Mengekstrak audio 16 kHz…')
    const rc=await ff.exec(['-hide_banner','-loglevel','error','-i',input,'-vn','-ac','1','-ar','16000','-c:a','pcm_s16le',output])
    if(rc!==0)throw new Error('Audio tidak ditemukan atau format video tidak didukung.')
    const data=await ff.readFile(output);const ctx=new AudioContext({sampleRate:16000})
    try {const decoded=await ctx.decodeAudioData(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));return new Float32Array(decoded.getChannelData(0))}
    finally{await ctx.close()}
  }finally{await cleanup(ff,[input,output])}
}
export async function renderClip(file,clip,words,options,onProgress){
  const ff=await getFF(onProgress)
  const input=inputName(file),output='clip-'+serial+'.mp4',ass='captions-'+serial+'.ass',font='fonts/DejaVuSans-Bold.ttf'
  const [width,height]=options.aspect==='square'?[720,720]:options.aspect==='landscape'?[1280,720]:[720,1280]
  const length=Math.max(.1,clip.end-clip.start)
  const groups=captionGroups(words,clip.start,clip.end)
  let filter=options.framing==='fit'
    ?`scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=0x101014`
    :`scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}:(iw-ow)*${options.crop??.5}:(ih-oh)/2`
  if(options.captions&&groups.length){
    try{await ff.createDir('fonts')}catch{}
    await ff.writeFile(font,await fetchFile(new URL('assets/DejaVuSans-Bold.ttf',document.baseURI).href))
    await ff.writeFile(ass,new TextEncoder().encode(makeAss(groups,{width,height,style:options.style,position:options.position})))
    filter+=`,ass=${ass}:fontsdir=fonts`
  }
  filter+=',setsar=1'
  const progress=({time})=>{if(time>=0)onProgress?.('Rendering '+Math.min(99,Math.round(time/1e6/length*100))+'%…')}
  ff.on('progress',progress)
  try{
    await ff.writeFile(input,await fetchFile(file))
    onProgress?.('Rendering MP4…')
    const rc=await ff.exec(['-hide_banner','-loglevel','error','-ss',String(clip.start),'-i',input,'-t',String(length),'-vf',filter,'-map','0:v:0','-map','0:a?','-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','128k','-movflags','+faststart',output])
    if(rc!==0)throw new Error('Render gagal. Coba video MP4 H.264 yang lebih kecil, atau nonaktifkan caption.')
    const data=await ff.readFile(output)
    return new Blob([data],{type:'video/mp4'})
  }finally{ff.off('progress',progress);await cleanup(ff,[input,output,ass,font])}
}
