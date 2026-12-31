// Evaluate an exported policy on the app solver, independently of the training reward.
import {readFileSync} from 'node:fs'
const module = new WebAssembly.Module(readFileSync('docs/studies/ana-push/walk-paths.wasm'))
export const policy = JSON.parse(readFileSync('src/engine/ana/walk.json'))

export function run(p, {seconds=12, walk=true, push=[0,0], strength=1, limp=false, stop=Infinity}={}) {
  const w = new WebAssembly.Instance(module,{}).exports
  w.ana_who(0)
  w.ana_body(2)
  w.ana_stand(strength)
  const ptr = w.walk_policy()
  if (p.length!==17 || !p.every(Number.isFinite)) throw Error('Invalid walk policy')
  new Float64Array(w.memory.buffer,ptr,p.length).set(p)
  w.ana_walk(+walk)
  const start=[null,null], high=[0,0]
  let last=-1, steps=0, side=0, travel=0, slip=0, peak=0
  for(let t=0;t<seconds*60;t++){
    if(t===84) w.ana_push(...push)
    if(t===60 && limp) w.ana_limp(1)
    if(t===stop*60) w.ana_walk(0)
    const state=w.ana_tick(4)
    const s=new Float32Array(w.memory.buffer,state,512)
    if (!s[3]) throw Error('Nonfinite solve')
    const a=w.path_state()
    const paths=new Float64Array(w.memory.buffer,a,336)
    if (!paths.every(Number.isFinite)) throw Error('Nonfinite muscle')
    peak=Math.max(peak,...paths.subarray(84,168))
    const feet=[12,15].map(i=>s.slice(4+12*i,7+12*i))
    for(let n=0;n<2;n++){
      const [x,y]=feet[n]
      const load=w.walk_load(n)
      if(load<10){
        start[n]??=x
        high[n]=Math.max(high[n],y)
      }else if(load>40){
        if(start[n]!=null && high[n]>0.095 && x-start[n]>0.05 && last!==n){steps++;last=n}
        start[n]=null
        high[n]=0
      }
    }
    slip+=w.walk_slip()/60
    travel=Math.min(s[4],feet[0][0],feet[1][0])+0.025
    side=Math.max(side,Math.abs(s[6]))
    if(s[1] || t===seconds*60-1) return {up:!s[1], time:(t+1)/60,steps, travel,side,slip,peak}
  }
}
if(process.argv[1]?.endsWith('ana-walk.mjs')){
 const p=process.env.POLICY?JSON.parse(process.env.POLICY):policy
 for(const c of [{},{stop:30,seconds:45},{stop:4},{walk:false},{walk:false,push:[8,0]},{walk:false,push:[0,8]},{walk:false,push:[-8,0]},{walk:false,push:[0,-8]},{limp:true}]){
 const r=run(p,c)
 console.log(JSON.stringify(c),JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(3):v))
 }
}
