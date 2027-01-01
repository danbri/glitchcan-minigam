// Steady wind from eight angles on the reference body, as on the Holosuite wind slider.
//   CHROMIUM=... node scripts/ana-wind-evaluate.mjs <output.json> <speeds, m/s, with commas> <recipe.json> [recipe.json ...]
// 0 degrees pushes forward and 90 degrees pushes right. Wind starts at 1.3 s and each trial lasts 9.3 s.
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {openLab,windForce} from './ana-feedback-cma.mjs'
import {measure,pooled,down} from './ana-feedback-lateral-search.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {atomic} from './ana-feedback-search.mjs'
const [, ,output,speeds,...files]=process.argv,blocks=140,report={}
const all=files.flatMap(f=>speeds.split(',').flatMap(v=>[0,45,90,135,180,225,270,315].map(angle=>({name:basename(f,'.json'),speed:+v,angle}))))
const actors=Object.fromEntries(files.map(f=>[basename(f,'.json'),materialize(JSON.parse(readFileSync(f)))]))
const jobs=files.flatMap(f=>{const own=all.filter(t=>t.name===basename(f,'.json'));return Array.from({length:Math.ceil(own.length/6)},(_,i)=>own.slice(6*i,6*i+6))})
const labs=await Promise.all([0,1,2,3].map(()=>openLab()))
await pooled(labs,jobs,async(lab,set)=>{
  const tickets=set.map(({speed,angle})=>({...quiet()[0],id:speed+'-'+angle,
    wind:{block:20,force:[Math.cos(angle*Math.PI/180)*windForce(speed),Math.sin(angle*Math.PI/180)*windForce(speed)]}}))
  ;(await lab.record(actors[set[0].name],tickets,blocks,down)).forEach(({path},i)=>{
    const {name,speed,angle}=set[i],m=measure(path,blocks)
    ;((report[name]??={})[speed]??={})[angle]={fall:m.fall,stance:m.last,hold:m.hold,knee:Math.max(...path.map(s=>Math.max(s.physics.kneeR,s.physics.kneeL)))*180/Math.PI}
  })
  atomic(output,report)
})
await Promise.all(labs.map(l=>l.close()))
for(const [name,r] of Object.entries(report))for(const [v,a] of Object.entries(r)){
  const rows=Object.entries(a).sort((x,y)=>x[0]-y[0])
  console.log(name,v+' m/s','falls',rows.filter(([,m])=>m.fall!==null).length,'of 8 |',rows.map(([d,m])=>d+'° '+(m.fall?'fall '+m.fall.toFixed(1):m.stance?'stance':'up')).join(', '))
}
