import fs from 'node:fs'
import { makeAss,captionGroups } from '../src/highlights.js'
globalThis.self={location:{href:import.meta.url}}
const ff=(await import('@ffmpeg/core')).default
const c=await ff({wasmBinary:fs.readFileSync('node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.wasm')})
c.setLogger(({message})=>{if(message.includes('libass')||message.includes('Error')||message.includes('fontselect'))console.log(message)})
c.FS.writeFile('src.mp4',fs.readFileSync('public/assets/demo.mp4'))
c.FS.writeFile('DejaVuSans-Bold.ttf',fs.readFileSync('public/assets/DejaVuSans-Bold.ttf'))
c.FS.writeFile('captions.ass',new TextEncoder().encode(makeAss(captionGroups([{text:'This',start:0,end:.5},{text:'works!',start:.5,end:2}],0,3),{width:720,height:1280,style:'bold'})))
c.exec('-hide_banner','-loglevel','info','-ss','0','-i','src.mp4','-t','3','-vf','scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280:(iw-ow)*0.5:(ih-oh)/2,ass=captions.ass:fontsdir=.,setsar=1','-map','0:v:0','-map','0:a?','-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','128k','-movflags','+faststart','test.mp4')
console.log('code',c.ret)
if(c.ret!==0)process.exit(1)
fs.writeFileSync(process.argv[2]||'/tmp/clipper-wasm-test.mp4',c.FS.readFile('test.mp4'))
