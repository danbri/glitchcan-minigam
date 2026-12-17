// Sample the skull in its own frame, with weights for the soft cheeks
// and a hinged jaw. The neck muscles keep their own live geometry.
import { Vector3 } from 'three'
import { compileField } from '../../src/engine/field-program.js'
import { regionDistance } from '../../src/engine/field-sample.js'
import { meshSDF } from '../../src/engine/sdf-mesh.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { shellIds, packShell, cheekRest } from './shell.mjs'

const min=(a,b,k)=>Math.min(a,b)-Math.max(0,k-Math.abs(a-b))**2/(4*k)
const cut=(a,b,k)=>-min(-a,b,k)
const smooth=(a,b,x)=>{
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
const oval=(x,y,z,a,b,c)=>(Math.sqrt((x/a)**2+(y/b)**2+(z/c)**2)-1)*Math.min(a,b,c)

export function faceField(doc){
  const ids=shellIds(doc)
  const channels={},defs={}
  for(const s of doc.physics.channels.shapes)if(ids.has(s.id)){
    channels[s.id+'_c']=s.kind==='fat'?cheekRest(doc,s.id).toArray():s.p
    channels[s.id+'_q']=[0,0,0]
  }
  for(const id of ['Skull','Muzzle']){
    const group=doc.defs[id]
    defs[id]={...group,children:group.children.filter(c=>ids.has(c.id))}
  }
  const root={type:'union',children:Object.keys(defs).map(id=>({type:'ref',id}))}
  const [skull,muzzle]=compileField({fieldVersion:1,defs,channels,root}).groups
  const p=new Vector3()
  // Work in metres. Round the joint between regions. Shape recesses
  // for the ears and eyes instead of applying a second dark sphere.
  return (x,y,z)=>{
    p.set(x,y,z)
    let d=min(regionDistance(skull,p),regionDistance(muzzle,p),.036)
    if(d>.045)return d
    const u=Math.abs(x)
    if(z>.09){
      // Set a fleshy rim around each eye. The centre remains just
      // behind the cornea, with the upper lid covering its top edge.
      d=min(d,oval(u-.062,y-.029,z-.171,.044,.026,.021),.012)
      d=cut(d,oval(u-.062,y-.027,z-.196,.021,.008,.009),.004)
      // The centre projects below the two wings, with a shallow
      // groove down to the lip. Open the nostrils outwards.
      d=min(d,oval(x,y+.034,z-.22,.032,.034,.032),.01)
      d=cut(d,oval(u-.033,y+.022+.46*(u-.033),z-.244,.019,.0105,.014),.005)
      d=cut(d,oval(x,y+.072,z-.241,.007,.024,.009),.006)
      d=min(d,oval(u-.033,y-.058-.16*(u-.035),z-.172,.053,.022,.037),.009)
      d=min(d,oval(x,y+.12,z-.211,.072,.015,.018),.008)
    }
    if(u>.145)d=cut(d,oval(u-.202,y-.025,z+.013,.014,.032,.016),.005)
    return d
  }
}

// Grid coordinates are dense in front of the eyes. Remap the crossings
// to physical units and take the gradient there for the correct normal.
const X=u=>.14*u+.09*u**3
const Y=u=>-.033+.136*u+.14*u**3
const Z=u=>.275+.126*(u-1)+.0375*(u-1)**3
export function sculpt(doc,cells=44){
  const sdf=faceField(doc)
  const cheek=cheekRest(doc,'cheekL')
  const {positions,normals,indices}=meshSDF((x,y,z)=>sdf(X(x),Y(y),Z(z)),[-1,-1,-1,1,1,1],cells)
  const tint=new Uint8Array(positions.length/3*4)
  const n=new Vector3(),h=.003
  for(let i=0;i<positions.length;i+=3){
    const x=X(positions[i]),y=Y(positions[i+1]),z=Z(positions[i+2]),u=Math.abs(x)
    positions.set([x,y,z],i)
    n.set(sdf(x+h,y,z)-sdf(x-h,y,z),sdf(x,y+h,z)-sdf(x,y-h,z),sdf(x,y,z+h)-sdf(x,y,z-h)).normalize()
    n.toArray(normals,i)
    const hair=smooth(.18,.139,z-.31*u)+smooth(.068,.106,y)
    const ear=smooth(.147,.18,u)*smooth(.055,0,Math.abs(z+.015))
    const fur=Math.max(0,Math.min(1,hair)-ear)
    const soft=smooth(.112,.049,Math.hypot(u-cheek.x,y-cheek.y,z-cheek.z))
    const socket=1-smooth(.009,.039,Math.hypot(u-.062,y-.028,(z-.18)*.5))
    const nose=smooth(.212,.239,z)*(1-smooth(.03,.06,Math.abs(y+.023)))
    let ao=1
    for(const t of [.009,.024,.05])ao-=.24*Math.max(0,1-sdf(x+t*n.x,y+t*n.y,z+t*n.z)/t)
    const i4=i/3*4
    tint.set([fur,Math.max(nose,socket),ao*(1-.24*ear),soft].map(v=>Math.round(Math.max(0,Math.min(1,v))*255)),i4)
  }
  return {positions,normals,indices,tint}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const doc=JSON.parse(readFileSync('docs/studies/05-figures/ape.json'))
  const result=sculpt(doc,process.argv[3]?Number(process.argv[3]):undefined)
  const bytes=packShell(result)
  writeFileSync(process.argv[2]??'docs/studies/05-figures/ape-face.bin',new Uint8Array(bytes))
  console.log(result.positions.length/3,'vertices,',result.indices.length/3,'triangles,',bytes.byteLength,'bytes')
}
