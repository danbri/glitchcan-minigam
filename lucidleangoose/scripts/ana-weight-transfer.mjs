// Weight transfer on request: shift to one side, hold, return.
//   CHROMIUM=... node scripts/ana-weight-transfer.mjs <recipe.json> '<[gain changes, ...]>' [labs] [seed]
// With a seed, each request runs on its own new varied body.
// The request runs from 2 s to 6 s of a 10 s trial. "share" is the part of the
// foot load on the requested foot from 4 to 6 s, and "back" is the same from 9 s.
import {readFileSync} from 'node:fs'
import {openLab} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
export const requests=[['none',{}],['right 40%',{right:.4}],['right 70%',{right:.7}],['right 100%',{right:1}],['left 70%',{left:.7}],['left 100%',{left:1}]]
// The load share that a request asks for: 50% at rest and 90% at full request.
export const wanted=level=>.5+.4*level
// Two goals of the owner (1 January 2027): respond fast, and in proportion.
// start: seconds from the request to 5 points more load on that foot, held for
// .1 s. error: mean distance from the wanted share, from .5 s after the
// request to its end. A fallen body keeps the largest error.
export function response(path,sign,level,on=480,off=1440){
  const share=path.map(({physics:q})=>(sign>0?q.right:q.left)/Math.max(.05,q.right+q.left))
  const rest=mean(share.slice(on-120,on));let run=0,start=null
  for(let t=on;t<Math.min(off,share.length);t++){run=share[t]>rest+.05?run+1:0;if(run===24){start=(t-23-on)/240;break}}
  // react: first load change of 3 points in either direction, held for .05 s.
  // To move right, a standing body first presses with the left foot.
  let react=null;run=0
  for(let t=on;t<Math.min(off,share.length);t++){run=Math.abs(share[t]-rest)>.03?run+1:0;if(run===12){react=(t-11-on)/240;break}}
  let error=0;for(let t=on+120;t<off;t++)error+=t<share.length&&path[t].physics.hip>.6?Math.abs(share[t]-wanted(level)):.9
  return {react,start,error:error/(off-on-120)}
}
export function shift(path,sign){
  const at=s=>Math.round(s*240),p=path.map(s=>s.physics)
  const share=(a,b)=>p.length<at(b)?null:mean(p.slice(at(a),at(b)).map(q=>(sign>0?q.right:q.left)/Math.max(.05,q.right+q.left)))
  const fall=p.findIndex(q=>q.hip<.6)
  return {share:share(4,6),least:p.length<at(6)?null:Math.min(...p.slice(at(4),at(6)).map(q=>sign>0?q.left:q.right)),
    back:share(9,10),up:Math.min(...p.slice(at(2)).map(q=>q.up)),fall:fall<0?null:fall/240}
}
async function main(){
  const {pooled,down}=await import('./ana-feedback-lateral-search.mjs')
  const [, ,file,variants,n=1,seed]=process.argv,{gains}=JSON.parse(readFileSync(file)),f=v=>v===null?'-':v.toFixed(2)
  const labs=await Promise.all(Array.from({length:+n},()=>openLab()))
  await pooled(labs,JSON.parse(variants),async(lab,d)=>{
    const rows=await lab.record(wire(reference(),{...gains,...d}),requests.map(([id,goals],i)=>({...(seed?quiet(+seed,6)[i]:quiet()[0]),id,request:{goals,from:20,to:60}})),100,down)
    console.log(JSON.stringify(d));rows.forEach(({ticket,path})=>{const sign=ticket.id.startsWith('left')?-1:1,level=Math.max(0,...Object.values(ticket.request.goals)),r=shift(path,sign),s=response(path,sign,level);
      console.log('  '+ticket.id.padEnd(11),'react',level?f(s.react)+' s':'-','start',level?f(s.start)+' s':'-','share',f(r.share),'wanted',wanted(level).toFixed(2),'error',f(s.error),'least other foot',f(r.least),'back',f(r.back),'least up',f(r.up),r.fall===null?'no fall':'FALL '+r.fall.toFixed(1))})
  })
  await Promise.all(labs.map(l=>l.close()))
}
// Not awaited: the search module imports this one.
if(import.meta.main)main().catch(e=>{console.error(e);process.exit(1)})
