// Condense the normal displacement of each SDF-derived palm pad. Reuse
// the link mass, distributed pad shear and hand volume Poisson ratio.
import { readFileSync, writeFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { ANA_BODY } from '../../src/engine/characters/skin-shapes.js'
import { SWING } from '../../src/engine/characters/swing.js'
import { palmPad,wristFade } from '../../src/engine/ana/hand-tissue.js'
import hands from '../../src/engine/ana/hand-table.json' with {type:'json'}

const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0)
export function palmModes({a}) {
  return hands.sides.map(({links},side)=>{
    const [link,mass]=links[15],x=a['node'+side],cells=a['tet'+side]
    const [wx,wy,wz]=ANA_BODY.joints.wrist
    const shape=Float64Array.from({length:x.length/3},(_,i)=>{
      const y=x[3*i+1]-wy
      return wristFade(y)*palmPad(x[3*i]-wx,y,(side?-1:1)*x[3*i+2]-wz)[0]
    })
    let one=0,two=0,k=0
    for(let i=0;i<cells.length;i+=4){
      const ids=Array.from(cells.subarray(i,i+4))
      const h=ids.map(j=>shape[j])
      const sum=h.reduce((s,v)=>s+v,0)
      if(!sum)continue
      const [p,q,r,s]=ids.map(j=>Array.from(x.subarray(3*j,3*j+3)))
      const b=sub(q,p),c=sub(r,p),d=sub(s,p)
      const g=[cross(c,d),cross(d,b),cross(b,c)]
      const det=dot(b,g[0])
      if(!(det>0))throw Error('Invalid hand cell')
      const grad=[0,1,2].map(j=>g.reduce((v,w,l)=>v+w[j]*(h[l+1]-h[0]),0)/det)
      // Exact integrals of the linear shape and its square over the cell.
      const kg=SWING.dense.other*det/6e9
      one+=kg*sum/4
      two+=kg*(dot(h,h)+sum*sum)/20
      // For u = h e_z, twice the passive elastic energy density is
      // mu |grad h|² + (lambda + mu) h_z². The hand solve uses nu=.4,
      // hence lambda/mu=4. Neglecting compression inflates the pad at rest.
      k+=SWING.other*det/6000*(dot(grad,grad)+5*grad[2]**2)
    }
    const scale=one/two, fraction=one*scale/mass, omega2=k/two
    if(!(fraction>0 && fraction<1 && omega2>0))throw Error('Invalid palm mode')
    return {link,fraction,scale,omega2,damping:SWING.a+SWING.b*omega2}
  })
}
if(process.argv[1]===new URL(import.meta.url).pathname){
  const modes=palmModes(await readHeadSdf(readFileSync('public/characters/ana-hand-volume.bin')))
  const text=JSON.stringify(modes,null,2)+'\n'
  if(process.argv.includes('--write'))writeFileSync('src/engine/ana/palm-modes.json',text)
  console.log(text)
}
