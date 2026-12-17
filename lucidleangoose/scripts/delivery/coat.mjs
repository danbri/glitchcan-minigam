// Draw Crumb's field primitives at the live pose. This lower detail view
// preserves the bone frames and finishes, but omits smooth SDF blending.
import * as T from 'three'
import { compileField } from '../../src/engine/field-program.js'
import { crumbleChannels } from '../../src/worlds/crumble-c-body.js'

const vertexShader=`
attribute vec3 origin;
attribute vec4 rotation, dims, pigment;
varying vec3 N, P, local;
varying vec4 ink;
#ifdef TUFT
attribute vec3 strand;
#endif
vec3 turn(vec3 p){return p+2.*cross(rotation.xyz,cross(rotation.xyz,p)+rotation.w*p);}
void main(){
  vec3 d=max(dims.xyz,vec3(.0001));
  vec3 p=position*d;
  vec3 n=normalize(position/d);
  if(dims.w>.5){
    float t=step(0.,position.y);
    float slope=clamp((d.x-d.z)/(2.*d.y),-.99,.99);
    float h=mix(slope,sign(position.y),abs(position.y));
    n=vec3(normalize(position.xz+vec2(.000001))*sqrt(max(0.,1.-h*h)),h).xzy;
    p=n*mix(d.x,d.z,t)+vec3(0.,(t*2.-1.)*d.y,0.);
  }
  local=p;
  N=normalize(mat3(modelMatrix)*turn(n));
  ink=pigment;
  #ifdef TUFT
    float l=min(.038,max(d.x,d.z)*.24)*strand.z;
    vec3 fall=vec3(0.,-1.,0.);
    vec3 down=(fall-dot(N,fall)*N);
    vec3 across=normalize(cross(N,fall)+vec3(.00001));
    vec3 tuft=across*strand.x*.115+strand.y*(down+.56*N);
    ink.rgb*=.77+.25*strand.z;
    P=(modelMatrix*vec4(origin+turn(p),1.)).xyz+l*tuft;
  #else
    P=(modelMatrix*vec4(origin+turn(p),1.)).xyz;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragmentShader=`
varying vec3 N,P,local;
varying vec4 ink;
void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  vec3 key=normalize(vec3(.83,.64,.48)), edge=normalize(vec3(-.9,.42,-.62));
  float sun=max(0.,dot(n,key));
  float rim=pow(1.-max(0.,dot(n,v)),3.);
  float fur=step(8.,ink.w);
  float eye=step(5.,ink.w)*(1.-fur);
  vec3 cell=floor(local*vec3(290.,57.,290.));
  float hairs=fract(sin(dot(cell,vec3(18.43,73.12,34.26)))*3203.)*2.-1.;
  vec3 c=ink.rgb*(vec3(.41,.5,.81)+sun*vec3(2.86,1.9,1.2)+vec3(.55,.65,.87)*n.y);
  c+=vec3(.14,.63,.81)*max(0.,dot(n,edge))*(rim+.11)*(.34+.47*fur);
  c+=vec3(1.3,.49,.17)*rim*(sun+.05)*(.4+.26*fur);
  c*=1.+.29*hairs*fur;
  c+=(.046+.94*eye-.039*fur)*pow(max(0.,dot(n,normalize(key+v))),20.+eye*35.);
  c*=.57+.43*smoothstep(.20,.72,P.y);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

// One seed patch instanced across the coat. The roots move with the
// local surface rather than sliding over it as a world-space texture.
function tufts(){
  let seed=89
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const p=[],st=[]
  for(let i=0;i<995;i++){
    const a=random()*6.283185,y=random()*2-1,r=Math.sqrt(1-y*y),l=.56+.92*random()
    for(let j=0;j<3;j++){
      p.push(r*Math.cos(a),y,r*Math.sin(a))
      st.push(j-1,j===1?1:-.11,l)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('strand',new T.Float32BufferAttribute(st,3))
  return geometry
}
function batch(stage,parts,hair){
  const base=hair?tufts():new T.SphereGeometry(1,20,15)
  const g=new T.InstancedBufferGeometry()
  for(const k of Object.keys(base.attributes))g.setAttribute(k,base.attributes[k])
  g.setIndex(base.index)
  g.instanceCount=parts.length
  const attr=(name,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(n*parts.length),n)
    g.setAttribute(name,a)
    return a.setUsage(T.DynamicDrawUsage)
  }
  const xyz=attr('origin',3),rot=attr('rotation',4),size=attr('dims',4),ink=attr('pigment',4)
  const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader,fragmentShader,
    defines:hair?{TUFT:1}:{},side:hair?T.DoubleSide:T.FrontSide}))
  mesh.frustumCulled=false
  stage.add(mesh)
  return ()=>{
    for(let i=0;i<parts.length;i++){
      const {center,quat,size:d,color,type,finish}=parts[i]
      xyz.setXYZ(i,center.x,center.y,center.z)
      rot.setXYZW(i,quat.x,quat.y,quat.z,quat.w)
      size.setXYZW(i,d.x,d.y,d.z,type==='taper'?1:0)
      ink.setXYZW(i,color.x,color.y,color.z,finish)
    }
    xyz.needsUpdate=rot.needsUpdate=size.needsUpdate=ink.needsUpdate=true
  }
}

export function fieldPose(doc){
  const actor=compileField(doc),channels={}
  const parts=actor.groups.flatMap(g=>g.shapes)
  let prior=null,time=-1
  function update(sim){
    if(sim===prior&&sim.time===time)return false
    actor.update(crumbleChannels(sim,channels,doc.physics.channels.shapes))
    time=sim.time
    prior=sim
    return true
  }
  return {parts,update}
}

export function coat(stage,doc){
  const {parts,update}=fieldPose(doc)
  const skin=batch(stage,parts,false),hair=batch(stage,parts.filter(p=>p.finish===9),true)
  return sim=>{
    if(!update(sim))return
    skin()
    hair()
  }
}
