// Swept muscle fields in the face model's anatomical frame. Rest attachments
// come from face.bin. Bilateral skin insertions use its vertex mirror map.
// The jaw paths complete the groups without authored insertion landmarks
// (adapted from docs/studies/faces/fibres.js, in cm).
import { headOriginMm } from './model.js'
import { chestShare } from './body-joins.js'
import { pack } from './analytic-head-data.js'
import { headAt } from './head-pick.js'
import rig from './bone-rig.json' with { type: 'json' }
import { surface } from '../characters/body-tape.js'
import { ANA_BODY, skinShapes } from '../characters/skin-shapes.js'
import { layer } from '../person-layers.js'
import { boneIndex } from '../characters/layer-rig.js'
import { seenWGSL } from '../characters/skin-shell.js'
import { projectionWGSL } from '../planet-light.js'

const jawPaths={
  masseter:[[[5.6,.3,7],[4.7,-5.6,5.1]],[[6.2,0,5.6],[5.2,-5,4.2]],[[6.4,-.2,3.6],[5.3,-4.5,2.9]]],
  temporalis:[[[5.8,6.4,6.1],[5.3,-.4,5.7]],[[6.7,7.2,3.8],[5.6,-.4,5.4]],[[7,6.4,1],[5.6,-.4,5.2]],[[6.6,4,-2],[5.6,-.5,5]]],
  openers:[[[2.4,-8.3,5.2],[.8,-6.9,9.4],4]],
  pterygoid:[[[2.6,-.4,5.6],[5.2,.4,3.2],5]],
}

// The thin sheet descends from jaw landmarks to pectoral fascia. Fan
// over the medial clavicle span and intersect the trunk SDF just below it.
// Negative index -3 is a thoracic attachment, independent of head turn.
function fascia(body,side,fraction){
  const along=.035+.57*fraction
  const z=(side?1:-1)*(rig.sc[2]+along*(rig.ac[2]-rig.sc[2]))
  const y=rig.sc[1]+along*(rig.ac[1]-rig.sc[1])-.033
  let lo=0, hi=.15
  for(let i=0;i<12;i++){
    const x=(lo+hi)*.5
    if(surface(body,[x,y,z],'rest')[0]< -ANA_BODY.fat.chest)lo=x
    else hi=x
  }
  return [(lo+hi)*.5,y,z,-3]
}

// Sample the same rest field used for Skin. y and lateral distance are
// in millimetres relative to the eyes. Negative indices between -4 and
// -3 store the neck blend from the field, from the head to the chest.
function contour(parts,side,y,lateral){
  const z=(side?1:-1)*lateral
  let rear=-100,front=70
  // Find the frontmost crossing. Along the chin the distance need not
  // be monotone all the way back to the neck.
  while(front>rear && headAt(parts,[front,y,z]).distance> -4)front-=2
  // An edited head can be narrower than the reference at this level.
  if(front<=rear && lateral>1)return contour(parts,side,y,.9*lateral)
  if(front<=rear)throw Error('Missing facial attachment at '+[y,z])
  rear=front
  front+=2
  for(let i=0;i<8;i++){
    const x=(front+rear)/2
    if(headAt(parts,[x,y,z]).distance> -4)front=x
    else rear=x
  }
  return [...[(front+rear)/2,y,z].map((v,i)=>(v+headOriginMm[i])/1000),-4+chestShare(y)]
}

export function facialSweeps({common,person},head,body=skinShapes(ANA_BODY)) {
  const parts=pack(head)
  const paths=[]
  for(const [i,m] of common.muscles.entries())for(const side of [0,1]){
    const rigid=(p,jaw=false)=>[...person.hard.map(r=>
      r[0]*(side?-p[0]:p[0])+r[1]*p[1]+r[2]*p[2]+r[3]),jaw?-2:-1]
    const insert=j=>[0,0,0,side?common.a.mirror[j]:j]
    const at=(m.at??[]).map(insert)
    const add=(a,b,width,ring=false,c=null,d=null)=>
      paths.push({id:m.id,side,a,b,c,d,width:width*.001,ring,channel:2*i+side})
    // Consecutive fibres bound the sides of a continuous thin belly.
    // Keep their order along BOTH margins or the sheet folds over itself.
    const fan=(edges,depth)=>{
      for(let j=1;j<edges.length;j++)add(...edges[j-1],depth,false,...edges[j])
    }
    const row=(a,b,depth)=>fan(a.map((p,j)=>[p,b[j]]),depth)
    if(m.id==='buccinator'){
      // The deep cheek fans from the alveolar margins and raphe toward
      // the modiolus, under the more superficial zygomatic and smile bands.
      const corner=common.muscles.find(p=>p.lips==='outer').at
      fan([[[4.6,-1,6.7],insert(corner[3])],[[5,-2.7,5.8],at[0]],[[4.4,-4.7,6.7],insert(corner[5])]]
        .map(([p,q],j)=>[rigid(p,j===2),q]),3.3)
    }else if(m.id==='masseter'||m.id==='temporalis'){
      fan(jawPaths[m.id].map(([a,b])=>[rigid(a),rigid(b,true)]),m.id==='masseter'?6:4)
    }else if(jawPaths[m.id]){
      for(const [a,b,w] of jawPaths[m.id])add(rigid(a),rigid(b,true),w)
    }else if(m.lips || m.ring || m.lid){
      // These are ordered arcs. Connecting each point to the first
      // would fill the orbit or bridge the mouth when it opens.
      // Span the space between concentric arcs, following the actual
      // moving lid and lip margins. Never span across an aperture.
      const pick=(points,t)=>insert(points[Math.round(t*(points.length-1))])
      let inner
      if(m.ring){
        inner=at.map((_,j)=>j<=6?pick(common.a.lashL,j/6):pick(common.a.lashU,(12-j)/6))
      }else if(m.lips==='outer'){
        inner=common.muscles.find(p=>p.lips==='inner').at.map(insert)
      }else if(m.lips==='inner'){
        inner=at.map((_,j)=>pick(j<=4?common.a.lipU:common.a.lipL,Math.min(j,8-j)/8+.5))
      }
      for(let j=1;j<at.length;j++)add(at[j-1],at[j],m.lid?1.7:2.3,true,inner?.[j-1],inner?.[j])
    }else if(m.id==='platysma'){
      // Follow the mandibular margin from chin to angle. Sorting by
      // distance from midline alone reverses the last two attachments.
      at.sort((a,b)=>person.a.p[3*b[3]]-person.a.p[3*a[3]])
      const margin=[rigid([1,-6.8,9.5],true),...at]
      // As the sheet passes under the chin it turns toward the
      // throat. Follow the neck contour before fanning over the chest.
      const collar=margin.map((_,j)=>fascia(body,side,j/(margin.length-1)))
      const throat=margin.map((_,j)=>contour(parts,side,-159,1+7.5*j))
      const jaw=margin.map((_,j)=>contour(parts,side,-142+3*j,1+7.5*j))
      row(collar,throat,1.6)
      row(throat,jaw,1.5)
      row(jaw,margin,1.5)
    }else if(m.id.startsWith('frontalis')){
      const inner=m.id==='frontalisInner'
      const brow=inner?[...at,insert(common.muscles.find(g=>g.id==='frontalisOuter').at[0])]:at
      const span=inner?[1,11,21,33]:[33,43,50]
      const galea=span.map(z=>contour(parts,side,65-.003*z*z,z))
      const middle=span.map(z=>contour(parts,side,45-.002*z*z,z))
      row(galea,middle,2.1)
      row(middle,brow,2.1)
    }else if(m.bone){
      const width=14*m.r/Math.sqrt(at.length)
      for(const p of at)add(rigid(m.bone,m.jaw),p,width)
    }
  }
  return paths
}

// Sample the zero set of an elliptical sweep in its transverse plane.
// The radial signed field is length(local.xy / radii) - 1. End caps round
// over the last quarter turn. The GPU derives a triangle strip directly
// from the two moving landmarks and the muscle's own activation.
const rings=16, sides=12
export const fibreCode=(jawRow,centre)=>/* wgsl */`
struct Fibre { a:vec4f, b:vec4f, c:vec4f, d:vec4f, shape:vec4f }
@group(1) @binding(0) var<storage,read> paths:array<Fibre>;
@group(1) @binding(1) var<storage,read> rig:array<mat3x4f>;
@group(1) @binding(2) var<storage,read> points:array<f32>;
@group(1) @binding(3) var<storage,read> normals:array<f32>;
@group(1) @binding(4) var<uniform> facePose:array<vec4f,${jawRow+3}>;
@group(1) @binding(5) var<storage,read> effort:array<f32>;
fn landmark(a:vec4f)->vec3f {
 if(a.w< -2.5){
   let h=rig[${boneIndex('head')}u];
   let chest=rig[${boneIndex('chest')}u];
   let delta=vec4f(a.xyz,1.)*chest-vec4f(0.,0.,0.,1.)*h;
   let onChest=(h*delta).xyz/max(dot(h[0].xyz,h[0].xyz),1e-8);
   return mix(a.xyz,onChest,4.+a.w);
 }
 if(a.w< -1.5){
   let j=${jawRow}u;
   return vec4f(a.xyz,1.)*mat3x4f(facePose[j],facePose[j+1u],facePose[j+2u]);
 }
 if(a.w<0.){return a.xyz;}
 let i=3u*u32(a.w);
 return vec3f(points[i],points[i+1u],points[i+2u])-.003*vec3f(normals[i],normals[i+1u],normals[i+2u]);
}
struct Band {
 @builtin(position) pos:vec4f, @location(0) p:vec3f,
 @location(1) way:vec3f, @location(2) rest:vec3f, @location(3) colour:vec3f
}
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->Band{
 let f=paths[id]; let a=landmark(f.a); let b=landmark(f.b);
 let power=effort[u32(f.shape.z)]; let h=rig[${boneIndex('head')}u];
 let axis=normalize(b-a+vec3f(1e-8));
 let radial=normalize(.5*(a+b)-vec3f(${centre.join()})+vec3f(1e-8));
 var across=cross(radial,axis);
 if(length(across)<.01){across=cross(select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(axis.y)>.9),axis);}
 across=normalize(across);
 let up=cross(axis,across);
 let end=f32(v/(${sides+1}u))/${rings}.;
 let sheet=f.shape.y>1.;
 let t=select(clamp((end-.125)/.75,0.,1.),end,sheet);
 let cap=(end-.125-.75*t)*12.5663706;
 let angle=f32(v%${sides+1}u)*6.2831853/${sides}.;
 let belly=sin(t*3.14159265);
 let width=f.shape.x*mix(.62+.38*belly,1.,min(1.,f.shape.y))*(1.+.12*power);
 let flat=select(.48,.21,f.a.w< -2.5);
 let depth=flat*width;
 var normal=normalize(cos(cap)*(across*cos(angle)*flat+up*sin(angle))+axis*sin(cap));
 let centre=mix(a,b,t)+up*belly*min(.005,.11*distance(a,b))*(1.-f.shape.y);
 var x=centre+cos(cap)*(width*across*cos(angle)+depth*up*sin(angle))+axis*depth*sin(cap);
 if(sheet){
   let outer=mix(a,b,t);
   let inner=mix(landmark(f.c),landmark(f.d),t);
   let gap=.5*(outer-inner);
   let mid=outer-gap;
   let tangent=normalize(gap+vec3f(1e-8));
   let surfaceNormal=cross(axis,tangent);
   let radialOut=normalize(mid-vec3f(${centre.join()})+vec3f(1e-8));
   let direction=select(-1.,1.,dot(surfaceNormal,radialOut)>0.);
   let out=normalize(select(radialOut,surfaceNormal*direction,length(surfaceNormal)>.01));
   let r=f.shape.x*(1.+.14*power);
   let swell=select(0.,min(.002,.045*distance(a,b))*belly,f.shape.y>2.);
   x=mid+cos(angle)*gap+out*(r*sin(angle)+swell);
   normal=normalize(tangent*cos(angle)*r+out*max(length(gap),.0005)*sin(angle));
 }
 let spread=effort[0]; let key=fract(.618034*(1.+floor(f.shape.z*.5)));
 let turn=f.shape.w*spread*(.3+.65*key);
 let q=x-vec3f(${centre.join()});
 let delta=vec3f(q.x*cos(turn)-q.z*sin(turn)-q.x,0.,q.x*sin(turn)+q.z*cos(turn)-q.z);
 let travel=vec3f(.1*sin(spread*3.14159),.18*spread*(key-.5),f.shape.w*spread*(.14+.18*key));
 let p=vec4f(x+delta+travel,1.)*h-F.eye.xyz;
 let n=normalize(vec4f(normal,0.)*h);
 let red=mix(vec3f(.415,.135,.105),vec3f(.54,.165,.122),power)*(.92+.16*key);
 let tone=mix(red,vec3f(.78,.58,.43),.32*(1.-belly)*(1.-min(1.,f.shape.y)));
 return Band(project(p),p,n,x,tone);
}
@fragment fn fibreFragment(i:Band)->Seen{
 let n=normalize(i.way); let eye=normalize(-i.p);
 let rgb=standard(i.colour,n,eye,.88,i.p+F.eye.xyz,i.pos.xy)+.16*i.colour*max(0.,dot(n,eye));
 return seen(give(rgb,${layer('muscles').n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`

export async function createFacialFibres({device,light,asset},person,palette,{wgsl,layout,targets}) {
  const {face,surface}=person, paths=facialSweeps(face,person.skinForm.data)
  const data=new Float32Array(paths.flatMap(p=>[...p.a,...p.b,...(p.c??p.a),...(p.d??p.b),p.width,p.c?(p.ring?2:3):+p.ring,1+p.channel,p.side?1:-1]))
  const index=[]
  for(let y=0;y<rings;y++)for(let x=0;x<sides;x++){
    const a=y*(sides+1)+x,b=a+sides+1
    index.push(a,b,a+1,a+1,b,b+1)
  }
  const U=GPUBufferUsage, effort=new Float32Array(face.act.length+1)
  const pathsBuffer=asset('Face · attachments',data,U.STORAGE)
  const active=asset('Face · recruitment',effort,U.STORAGE)
  const mesh=asset('Face · sweep triangles',new Uint16Array(index),U.INDEX)
  const buffers=[pathsBuffer,palette.world,...surface.moving.slice(0,2),surface.uniform,active]
  const links=device.createBindGroupLayout({entries:buffers.map((_,binding)=>({
    binding,visibility:GPUShaderStage.VERTEX,buffer:{type:binding===4?'uniform':'read-only-storage'}}))})
  const group=device.createBindGroup({layout:links,entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))})
  const empty=device.createBindGroupLayout({entries:[]}), blank=device.createBindGroup({layout:empty,entries:[]})
  const code=light.wgsl+(/fn project\(/.test(light.wgsl)?'':projectionWGSL)+wgsl+seenWGSL(true)+fibreCode(surface.jawRow, face.person.hard.map(r=>r[3]))
  const module=device.createShaderModule({label:'Facial muscle sweeps',code})
  const pipe=await device.createRenderPipelineAsync({label:'Facial muscles',
    layout:device.createPipelineLayout({bindGroupLayouts:[light.layout,links,empty,layout]}),
    vertex:{module,entryPoint:'fibreVertex'},fragment:{module,entryPoint:'fibreFragment',targets},
    multisample:{count:4},depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}})
  return {
    draw(pass,table,spread){
      effort[0]=spread;effort.set(face.act,1)
      device.queue.writeBuffer(active,0,effort)
      pass.setPipeline(pipe)
      pass.setBindGroup(0,light.bindGroup);pass.setBindGroup(1,group)
      pass.setBindGroup(2,blank);pass.setBindGroup(3,table)
      pass.setIndexBuffer(mesh,'uint16');pass.drawIndexed(index.length,paths.length)
    },
    close(){pathsBuffer.destroy();active.destroy();mesh.destroy()}
  }
}
