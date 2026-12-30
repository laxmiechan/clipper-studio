import { pipeline, env } from '@huggingface/transformers'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
let transcriber
self.onmessage=async ({data})=>{
  try{
    if(!transcriber)transcriber=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{
      device:'wasm',dtype:'q8',revision:'5332fcc35e32a33b86612b9a57a89be7906102b1',
      progress_callback:p=>self.postMessage({type:'progress',message:p.status==='progress'&&Number.isFinite(p.progress)?'Mengunduh AI '+Math.round(p.progress)+'% ('+(p.file||'model')+')…':'Menyiapkan Whisper lokal…'})
    })
    self.postMessage({type:'progress',message:'Whisper sedang membaca audio…'})
    const result=await transcriber(data.audio,{language:data.language==='auto'?undefined:data.language,task:'transcribe',chunk_length_s:25,stride_length_s:4,return_timestamps:'word'})
    self.postMessage({type:'done',result})
  }catch(e){self.postMessage({type:'error',message:String(e?.message||e)})}
}
