// Refit the reduced cervical joint and bilateral muscle landmarks from
// the published rest fields. Run after either head or body bone bake.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

const root = new URL('../../', import.meta.url)
function field(part,suffix='bones') {
  const bytes = gunzipSync(readFileSync(new URL('public/characters/ana-'+part+'-'+suffix+'.bin',root)))
  const start = 8+bytes.readUInt32LE(4)
  const {bodies,arrays,rest,neck} = JSON.parse(bytes.subarray(8,start))
  function array(name,Type) {
    const [offset,n]=arrays[name]
    return new Type(bytes.buffer,bytes.byteOffset+start+offset,n)
  }
  // Closest sampled zero crossing to an estimated anatomical landmark.
  // Only edges within the same brick are needed (the 9th plane is shared).
  function project(name,seed) {
    const i=bodies.findIndex(b=>b.name===name)
    const {lo,h,size}=bodies[i], map=array('map'+i,Uint16Array), sdf=array('bricks'+i,Int8Array)
    const target=seed.map((v,k)=>(v-lo[k])/h)
    let best=(.03/h)**2, hit
    for(let j=0;j<map.length;j++) {
      if(map[j]<2)continue
      const origin=[j%size[0],Math.floor(j/size[0])%size[1],Math.floor(j/(size[0]*size[1]))].map(v=>8*v)
      if(origin.some((x,k)=>Math.max(0,x-target[k],target[k]-x-8)**2>best))continue
      const offset=(map[j]-2)*729
      for(let p=0;p<729;p++){
        const a=sdf[offset+p]
        for(let k=0;k<3;k++){
          const stride=9**k
          if(Math.floor(p/stride)%9===8)continue
          const b=sdf[offset+p+stride]
          if(a*b>0||a===b)continue
          const q=[origin[0]+p%9, origin[1]+Math.floor(p/9)%9, origin[2]+Math.floor(p/81)]
          q[k]+=a/(a-b)
          const d=q.reduce((s,v,t)=>s+(v-target[t])**2,0)
          if(d<best){best=d;hit=q.map((v,t)=>lo[t]+v*h)}
        }
      }
    }
    if(!hit)throw Error('No surface within 30 mm of '+name+' landmark '+seed)
    return hit
  }
  return {rest,neck,project}
}
const head=field('head'), body=field('body'), skin=field('head','skin')
const {disc,atlas,sc}=body.rest
assert.deepEqual(body.rest,JSON.parse(readFileSync(new URL('src/engine/ana/bone-rig.json',root))))
assert.ok(atlas.every((v,k)=>Math.abs(v-(head.neck[0][k]+head.neck[1][k])/2)<1e-7))
// First-order centre of rotation for six equal-compliance discs. Axial
// rotation also crosses C1/C2, which remains unresolved in this joint.
const pivot=[0,1,2].map(k=>disc.slice(17).reduce((s,p)=>s+p[k]/6,0))
// Seeds relative to the sternoclavicular joint, T1 and C1/C2, in metres.
// Fit each side separately. Local skull and chest midlines differ.
// Approximate the fascial guide at the anterolateral lower neck.
// The guide stays in the chest frame below the effective pivot.
function guide(side) {
  const line=skin.project('skin',[pivot[0]+.032,pivot[1]-.012,pivot[2]+side*.030])
  return line.map((v,k)=>v+.18*(pivot[k]-v))
}
const sites=[1,-1].map(side=>({
  guide:guide(side),
  manubrium:body.project('chest',[sc[0]+.028,sc[1]-.012,side*sc[2]/2]),
  mastoid:head.project('cranium',[atlas[0],atlas[1]+.019,atlas[2]+side*.058]),
  cervical:body.project('v:17',[disc[17][0]-.060,disc[17][1]-.014,disc[17][2]+side*.006]),
  occipital:head.project('cranium',[atlas[0]-.069,atlas[1]+.034,atlas[2]+side*.033]),
}))
// The actuator fit is bilateral. Reflect about the fitted cervical
// midline and minimise the discrepancy to BOTH fields. The two sides
// of the scan have different contours, so retain a surface error check.
const mirror=p=>[p[0],p[1],2*pivot[2]-p[2]]
const mean=(a,b)=>a.map((x,k)=>(x+b[k])/2)
const distance=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]))
for(const [site,source,name] of [
  ['guide'],['mastoid',head,'cranium'],['occipital',head,'cranium'],
  // The manubrial section is fixed to the chest on both ends. It can
  // follow the actual sternum without changing the mirrored lever arms.
  ['cervical',body,'v:17']
]){
  const seed=mean(sites[0][site],mirror(sites[1][site]))
  let p=seed
  if(source){
    const project=q=>source.project(name,q)
    for(let j=0;j<10;j++)p=mean(project(p),mirror(project(mirror(p))))
    const error=Math.max(distance(p,project(p)),distance(mirror(p),project(mirror(p))))
    assert.ok(error<.0015 && distance(p,seed)<.003,'Check the bilateral fit at '+site)
  }
  sites[0][site]=p
  sites[1][site]=mirror(p)
}
const file=new URL('src/engine/characters/muscle-body/cervical.json',root)
const result=JSON.stringify({pivot,sites},null,2)+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),result)
else writeFileSync(file,result)
