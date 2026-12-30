import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeWords,parseSrt,findHighlights,captionGroups,makeAss,makeSrt,assTime} from '../src/highlights.js'
const words=parseSrt('1\n00:00:00,000 --> 00:00:08,000\nWhy does this matter? This is the most important part.\n\n2\n00:00:08,000 --> 00:00:16,000\nTell a clear short story and check your caption.\n',20)
test('subtitle parse and word timing',()=>{assert.equal(words.length,19);assert.equal(words.at(-1).end,16)})
test('highlights have finite nonoverlap and valid time',()=>{const clips=findHighlights(words,20,{length:15,count:3});assert.ok(clips.length);for(const c of clips){assert.ok(c.start>=0&&c.end<=20&&c.score<=99&&c.end>c.start)}})
test('trim captions have relative nonnegative time',()=>{let g=captionGroups(words,3,12);assert.ok(g.length);assert.ok(g.flat().every(w=>w.start>=0&&w.end<=9));assert.ok(makeAss(g).includes('Dialogue: 0,'));assert.match(makeSrt(g),/00:00:00,/);})
test('invalid subtitle ignored',()=>assert.deepEqual(parseSrt('invalid',20),[]))
test('normalization ignores empty or bad intervals',()=>assert.equal(normalizeWords([{text:' hi ',timestamp:[1,2]},{text:'',timestamp:[2,3]},{text:'later',timestamp:[80,90]}],5).length,1))

test('ASS timestamps use standard H:MM:SS.CS',()=>assert.equal(assTime(62.45),'0:01:02.45'))
