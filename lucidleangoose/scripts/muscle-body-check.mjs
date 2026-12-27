// Does the muscle body in JavaScript move as the Rust solver of the app? node scripts/muscle-body-check.mjs <push x> <push z, N s> <seconds>   Prints the largest difference of a joint (mm). Record: docs/character-physics-gpu.md
import { readFileSync } from 'node:fs'
const D=new URL('../', import.meta.url).pathname
const { person } = await import(D+'src/engine/characters/muscle-body/model.js'); const { createPerson, createRoom, PHASE } = await import(D+'src/engine/characters/muscle-body/solve.js')
const w = (await WebAssembly.instantiate(readFileSync(D+'docs/studies/ana-push/ana.wasm'), {})).instance.exports
const secs=+(process.argv[4]??2)
for (const [x,z] of [process.argv.slice(2,4).map(Number)]) {
  w.ana_who(0); w.ana_body(2); w.ana_stand(1); w.ana_steps(1); const st=()=>new Float32Array(w.memory.buffer, w.ana_tick(0), 512)
  const s=createPerson(person()), room=createRoom({people:[s]}); let worst=0,t0=performance.now()
  for(let n=0;n<240*(1+secs);n++){ if(n===240){ w.ana_push(x,z) } if(n>=240&&n<264){ s.ext=[x/24,0,z/24] }
    w.ana_tick(1); room.step(); const a=st(); let e=0; for(let b=0;b<17;b++) for(let k=0;k<3;k++) e=Math.max(e,Math.abs(a[4+12*b+k]-s.kin.p[b][k])); worst=Math.max(worst,e)
    if([0,1,2,5,20,100,239,264,300,360,480,600,719,959].includes(n)) console.log(n,'err mm',(1000*e).toFixed(4),'phase',w.ana_phase(),s.stepper?.phase,'fallen',a[1],!!s.tumble,'contacts',a[2],room.contacts.length,'com',s.kin.com.map(v=>v.toFixed(3)).join()) }
  if(worst>1e-5)process.exitCode=1; console.log('worst mm',1000*worst,'ms/step',(performance.now()-t0)/240/(1+secs)) }
