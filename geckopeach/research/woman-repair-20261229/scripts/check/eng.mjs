import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { createHash } from 'node:crypto'
const S='/tmp/claude-0/s/771556418488/scratchpad/woman3chk/',[c,dir,ff,...names]=process.argv.slice(2)
const { renderer, wav } = await import(S+c+'/geckopeach/tools/new-voice-render.mjs'),F=JSON.parse(readFileSync(S+c+'/geckopeach/research/'+ff)),T=JSON.parse(readFileSync(S+'T.json')),r=await renderer('new')
const h=(y)=>createHash('sha256').update(new Uint8Array(y.buffer,y.byteOffset,y.byteLength)).digest('hex').slice(0,12)
mkdirSync('sweep',{recursive:true})
for(const n of names){r.speaker.addRhythm(n,readFileSync(`${S}${dir}/new-voice-${n}.json`,'utf8'),readFileSync(`${S}${dir}/new-voice-${n}.bin`).buffer.slice(0));const person={...F[n].person,rhythm:n}
  for(const i of ['q03','q19']){const a=[1,7,10,50].map(piece=>h(r.say(T[i],{folds:'breath',person,piece}).sound));console.log(n,i,'pieces 1 7 10 50 equal',new Set(a).size===1,a.join(' '))}
  let bad=0,c=0,top=0;for(const [folds,rate,pitch] of [['none',1,1],['breath',1,1],['soft',1,1],['full',1,1],['breath',.7,.8],['breath',1.3,1.3],['breath',.7,1.3],['breath',1.3,.8]])for(const i of ['q01','q03','q07','q10','q19','q32']){const y=r.say(T[i],{folds,rate,pitch,person}).sound;c++;if(!y.every(Number.isFinite))bad++;for(const v of y)top=Math.max(top,Math.abs(v));writeFileSync(`sweep/${n}-${folds}-${rate}-${pitch}-${i}.wav`,wav(y,48000))}
  console.log(n,'sounds',c,'not finite',bad,'largest',top.toFixed(2))
  for(const t of ['Go.','Mmm?','zzgrk','','S.','Shh! Sss.','It is 23:15; call 0117 4960 000!']){try{const y=r.say(t,{folds:'breath',person}).sound;if(!y.every(Number.isFinite))console.log('NOT FINITE',n,t)}catch(e){console.log(n,JSON.stringify(t),'ERROR',e.message)}}}
