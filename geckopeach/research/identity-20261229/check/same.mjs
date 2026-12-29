import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const { renderer } = await import(process.argv[2] + '/geckopeach/tools/new-voice-render.mjs')
const S='/home/user/wt-identitychk/geckopeach/research/'
const T={...JSON.parse(readFileSync(S+'newlive-20261229/texts.json')),...JSON.parse(readFileSync(S+'text-20261229/scripts/listen.json'))}
for (const fs of [48000,44100]) for (const v of ['new','today']) { const r=await renderer(v,fs); let i=0
 for (const [id,t0] of Object.entries(T)) { const t=Array.isArray(t0)?t0[0]:t0; if(fs===44100&&i++%8) continue
  for (const o of v==='new'?[{},{folds:'none'},{folds:'breath'},{folds:'soft'},{folds:'full'},{folds:'full',rate:1.3,pitch:.8,piece:7},{folds:'breath',rate:.7,pitch:1.3}]:[{}, {rate:1,pitch:1},{rate:.8,pitch:1.2}])
   console.log(fs,v,id,JSON.stringify(o),createHash('sha256').update(new Uint8Array(r.say(t,o).sound.buffer)).digest('hex').slice(0,20)) } }
