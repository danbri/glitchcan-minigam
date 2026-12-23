// present voices: more texts, backends, rates, pitches than the port test
import { createHash } from 'node:crypto'
const [A,B]=await Promise.all(process.argv.slice(2).map(d=>import(d+'/tools/render.mjs')));const {VOICES}=await import(process.argv[3]+'/src/voices.js')
const T=['Hello. I am a physical model of a human voice, speaking in your browser. Is that clear enough?','Dr. Smith paid $3.50 at 7:05, and a red car went by!'];let n=0,bad=0
const h=a=>createHash('sha256').update(Buffer.from(a.buffer)).digest('hex')
for(const v of Object.keys(VOICES))for(const t of T)for(const o of [{},{backend:'formant'},{backend:'hybrid'},{rate:1.4,pitch:.8}]){n++;if(h(A.renderText(t,v,48000,o).audio)!==h(B.renderText(t,v,48000,o).audio)){bad++;console.log('DIFF',v,JSON.stringify(o))}}
console.log(n,'renders, different',bad)
