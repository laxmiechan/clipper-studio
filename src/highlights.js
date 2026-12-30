// Local transcript ranking only; score is a heuristic, not a predicted view count.
export function normalizeWords(chunks, duration) {
  return (chunks || []).flatMap(chunk=>{
    const start=chunk.timestamp?.[0] == null ? NaN : Number(chunk.timestamp[0]), end=chunk.timestamp?.[1] == null ? NaN : Number(chunk.timestamp[1]);
    const text=String(chunk.text||'').trim()
    if(!text || !Number.isFinite(start)) return []
    return [{text,start:Math.max(0,start),end:Math.min(duration,Number.isFinite(end)?Math.max(start+.02,end):start+.7)}]
  }).filter(w=>w.start<duration&&w.end>w.start).sort((a,b)=>a.start-b.start)
}
export function parseSrt(srt, duration) {
  const stamp=t=>{const a=t.trim().replace(',','.').split(':').map(Number);return a.reduce((n,x)=>n*60+x,0)}
  const out=[]
  for (const block of srt.replace(/\r/g,'').split(/\n\s*\n/)) {
    const lines=block.split('\n'); const i=lines.findIndex(x=>x.includes('-->')); if(i<0)continue
    const [s,e]=lines[i].split('-->'); const start=stamp(s),end=stamp(e.trim().split(/\s+/)[0]); const words=lines.slice(i+1).join(' ').replace(/<[^>]+>/g,'').trim().split(/\s+/).filter(Boolean)
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!words.length)continue
    const d=(end-start)/words.length
    words.forEach((text,j)=>out.push({text,start:start+j*d,end:start+(j+1)*d}))
  }
  return normalizeWords(out.map(w=>({text:w.text,timestamp:[w.start,w.end]})),duration)
}
const signals=/\b(why|how|never|secret|mistake|first|actually|important|because|imagine|what if|reason|think|tip|best|most|kenapa|mengapa|gimana|bagaimana|jangan|rahasia|ternyata|pertama|penting|karena|bayangin|tips|salah|fakta|masalah|solusi|hasil|paling|harus|bukan|cuma|kunci)\b/gi
const fillers=/\b(um|uh|umm|hmm|eee|anu|eh)\b/gi
function occurrences(text, re){ return (text.match(re)||[]).length }
export function findHighlights(words,duration,settings={}) {
  if(!words.length)return []
  const target=Math.min(duration,settings.length||30), count=settings.count||5
  const focus=(settings.focus||'').toLowerCase().split(/\s+/).filter(w=>w.length>2)
  const sentences=[]
  let start=0
  words.forEach((w,i)=>{
    if(/[.!?…]["')]*$/.test(w.text)||i===words.length-1||words[i+1]?.start-w.end>.8||w.end-words[start].start>18) {
      sentences.push({startIndex:start,endIndex:i});start=i+1
    }
  })
  const cand=[]
  for(let i=0;i<sentences.length;i++){
    const first=sentences[i].startIndex
    for(let j=i;j<sentences.length;j++){
      const last=sentences[j].endIndex
      const a=Math.max(0,words[first].start-.1), b=Math.min(duration,words[last].end+.2), len=b-a
      if(len<Math.min(8,target*.45))continue
      if(len>Math.max(target*1.25, target+3)&&j>i)break
      if(len>target*1.45+3)break
      const ws=words.slice(first,last+1), txt=ws.map(x=>x.text).join(' '), hook=ws.slice(0,14).map(w=>w.text).join(' ')
      const unique=new Set(txt.toLowerCase().replace(/[.,!?]/g,'').split(/\s+/)).size/Math.max(ws.length,1)
      const term=focus.reduce((n,x)=>n+(txt.toLowerCase().includes(x)?1:0),0)
      const density=Math.min(1,ws.length/Math.max(1,len)/2.3)
      const score=Math.max(1,Math.min(99,Math.round(38+Math.min(18,occurrences(hook,signals)*8)+Math.min(15,occurrences(txt,signals)*3)+unique*10+density*10+Math.max(0,10-Math.abs(len-target)/target*12)+Math.min(20,term*8)-Math.min(8,occurrences(txt,fillers)*2))))
      cand.push({start:a,end:b,text:txt,hook:hook.replace(/^[\s,]+/,'').slice(0,110),score,reason:term?'Sesuai fokus topik':occurrences(hook,signals)?'Pembuka kuat & konteks lengkap':'Alur percakapan utuh'})
    }
  }
  cand.sort((a,b)=>b.score-a.score||a.start-b.start)
  const picked=[]
  for(const item of cand){
    if(picked.some(p=>Math.max(0,Math.min(item.end,p.end)-Math.max(item.start,p.start))/Math.min(item.end-item.start,p.end-p.start)>.35))continue
    picked.push(item); if(picked.length>=count)break
  }
  if(!picked.length&&words.length) picked.push({start:Math.max(0,words[0].start-.1),end:Math.min(duration,words.at(-1).end+.2),text:words.map(w=>w.text).join(' '),hook:words.slice(0,12).map(w=>w.text).join(' '),score:50,reason:'Segmen percakapan tersedia'})
  return picked
}
export function captionGroups(words,start,end) {
  const overlapping=words.filter(w=>w.end>start&&w.start<end).map(w=>({...w,start:Math.max(0,w.start-start),end:Math.min(end-start,w.end-start)}))
  const groups=[];let current=[]
  for(const w of overlapping){
    if(current.length&&(current.length>=5||w.start-current[0].start>2.3||current.map(x=>x.text).join(' ').length+w.text.length>35||w.start-current.at(-1).end>.65)){
      groups.push(current);current=[]
    } current.push(w)
    if(/[.!?…]$/.test(w.text)){groups.push(current); current=[]}
  } if(current.length)groups.push(current)
  return groups
}
export function assTime(seconds){
  const n=Math.max(0,Math.round(seconds*100)); const h=Math.floor(n/360000),m=Math.floor(n/6000)%60,s=Math.floor(n/100)%60,cs=n%100
  return h+':'+[m,s].map(x=>String(x).padStart(2,'0')).join(':')+'.'+String(cs).padStart(2,'0')
}
const safeAss=s=>String(s).replace(/[{}\\]/g,'').replace(/[\r\n]/g,' ')
export function makeAss(groups, opts={}){
  const w=opts.width||720,h=opts.height||1280, size=Math.round(w*.068), accent=opts.style==='neon'?'&H009BF0D0':'&H0000DCFF'
  const plain=opts.style==='clean', align=opts.position==='middle'?5:2, marg=Math.round(h*.17)
  let s=`[Script Info]
ScriptType: v4.00+
PlayResX: ${w}
PlayResY: ${h}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,${size},&H00FFFFFF,${accent},&H00101010,&H70000000,-1,0,0,0,100,100,0,0,1,4,1,${align},36,36,${marg},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
  for(const group of groups){
    if(plain){s+=`Dialogue: 0,${assTime(group[0].start)},${assTime(group.at(-1).end)},Default,,0,0,0,,${group.map(w=>safeAss(w.text)).join(' ')}\n`;continue}
    group.forEach((word,i)=>{
      const end=group[i+1]?.start??word.end
      if(end<=word.start)return
      const text=group.map((w,j)=>j===i?`{\\c${accent}}${safeAss(w.text)}{\\c&H00FFFFFF}`:safeAss(w.text)).join(' ')
      s+=`Dialogue: 0,${assTime(word.start)},${assTime(end)},Default,,0,0,0,,${text}\n`
    })
  }return s
}
export function makeSrt(groups){
  const st=t=>{const n=Math.max(0,Math.round(t*1000));return [Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+','+String(n%1000).padStart(3,'0')}
  return groups.map((g,i)=>`${i+1}\n${st(g[0].start)} --> ${st(g.at(-1).end)}\n${g.map(w=>w.text).join(' ')}\n`).join('\n')
}
