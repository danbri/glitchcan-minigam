import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '/home/user/wt-identitychk/geckopeach/tools/new-voice-render.mjs'
const [k,n]=process.argv[2].split('/').map(Number)
const T={s1:'Why is it always so cold in your kitchen, even in July?',s2:'She sells fresh fish and sugar at the seaside, usually on Saturdays.',s3:'We sang loudly, danced badly, and went home very late.',s4:'The young engineer measured the pressure in both engines twice.',s5:'Could you stop at the chemist and get me a box of tissues?',s6:'My mother and I were rowing along the river all morning.'}
if(k===0) writeFileSync('sweep-texts.json',JSON.stringify(Object.fromEntries(Object.entries(T).map(([i,t])=>[i,[t,t]]))))
const r=await renderer('new'); let i=0
for (const [id,t] of Object.entries(T)) for (const [rate,pitch] of [[1,1],[.7,.8],[1.3,1.3],[.7,1.3],[1.3,.8]]) for (const folds of ['none','breath','soft','full']) for (const person of ['present','lower','higher','woman']) {
 if (i++%n!==k) continue
 const d=`sweep/${person}_${folds}_${rate}_${pitch}`; mkdirSync(d,{recursive:true}); const {sound,score}=r.say(t,{rate,pitch,folds,person})
 if(!sound.every(Number.isFinite)) console.log('NOT FINITE',d,id)
 writeFileSync(`${d}/${id}.wav`,wav(sound,48000)); writeFileSync(`${d}/${id}.json`,JSON.stringify(score.segments.map(({p,t0,t1})=>({p,t0,t1})))) }
console.log('done')
