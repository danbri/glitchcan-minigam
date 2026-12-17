// Draw Crumb's field at the live pose. The head can use an offline
// surface with live cheek and jaw weights. Limbs stay independent.
import * as T from 'three'
import { compileField } from '../../src/engine/field-program.js'
import { crumbleChannels } from '../../src/worlds/crumble-c-body.js'
import { createBarHand } from '../../src/engine/characters/bar-hand.js'
import { skull, shellIds } from './shell.mjs'

const vertexShader=`
attribute vec3 origin;
attribute vec4 rotation, dims, pigment;
varying vec3 N, P, local;
varying vec4 ink;
varying vec3 segment;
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
  segment=dims.yzw;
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
varying vec3 segment;
void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  vec3 key=normalize(vec3(.83,.64,.48)), edge=normalize(vec3(-.9,.42,-.62));
  float sun=max(0.,dot(n,key));
  float rim=pow(1.-max(0.,dot(n,v)),3.);
  float fur=step(8.,ink.w);
  float eye=step(5.,ink.w)*(1.-fur);
  vec3 cell=floor(local*vec3(670.,153.,670.));
  float hairs=fract(sin(dot(cell,vec3(18.43,73.12,34.26)))*3203.)*2.-1.;
  vec3 c=ink.rgb*(vec3(.41,.5,.81)+sun*vec3(2.86,1.9,1.2)+vec3(.55,.65,.87)*n.y);
  c+=vec3(.14,.63,.81)*max(0.,dot(n,edge))*(rim+.11)*(.34+.47*fur);
  c+=vec3(1.3,.49,.17)*rim*(sun+.05)*(.4+.26*fur);
  c*=1.+.20*hairs*fur;
  c+=(.046+.94*eye-.039*fur)*pow(max(0.,dot(n,normalize(key+v))),20.+eye*35.);
  #ifndef TUFT
  if(segment.z<-.5){
    // Cornea and iris share the same surface, including under the lid.
    vec2 q=local.xy-ink.xy;
    float r=length(q),dw=clamp(fwidth(r),.00015,.0025);
    float iris=smoothstep(.003-dw,.003+dw,r)*(1.-smoothstep(.007-dw,.007+dw,r));
    c=vec3(.002,.001,.001)+vec3(.16,.063,.018)*iris*(.56-.36*clamp(q.y/.007,-1.,1.));
    c+=vec3(.037,.048,.08)*max(0.,n.y);
    c+=vec3(1.,.89,.72)*pow(max(0.,dot(n,normalize(key+v))),140.);
    float highlight=length(q-vec2(-.002,.003));
    c+=vec3(.98,.79,.5)*(1.-smoothstep(.00042,.0015+dw,highlight));
  }
  if(segment.z>1.5){
    // Local coordinates in metres keep the folds on the moving skin.
    float axial=segment.x-local.y;
    float width=max(fwidth(axial),.00024);
    float bend=.0015*sin(local.x*242.)+.00038*sin(local.z*850.);
    float ridge=abs(fract((axial+bend)*414.)-.5);
    float folds=(1.-smoothstep(.03,.23,ridge))*exp(-abs(axial-.004)*105.)
                 *(1.-smoothstep(.001,.003,width));
    c*=1.-.38*folds+.098*hairs;
    if(segment.z>2.5&&local.z>0.){
      // A shallow, dark nail plate on the back of each distal pad.
      vec2 uv=vec2(local.x,axial-.001)/segment.y;
      float d=length(max(abs(uv)-vec2(.24,.34),0.))-.39;
      float edge=max(.025,width/segment.y);
      float nail=1.-smoothstep(-edge,edge,d);
      vec3 shell=c*.45+vec3(.024,.018,.018);
      shell+=vec3(.33,.23,.15)*pow(max(0.,dot(n,normalize(key+v))),47.);
      shell+=.08*(1.-smoothstep(-.64,-.54,uv.y));
      c=mix(c*(1.-.55*exp(-abs(d)*12.)),shell,nail);
    }
  }
  #endif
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
function batch(stage,parts,hair,aim){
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
  const frame=new T.Matrix4(),rotation=new T.Quaternion()
  const along=new T.Vector3(),across=new T.Vector3(),back=new T.Vector3()
  const kinds=parts.map(p=>aim&&/^eye[LR]$/.test(p.id)?-1:p.type!=='taper'?0:p.layerId!=='/PalmR'?1:p.id.endsWith('Tip')?3:2)
  const parents=parts.map((p,i)=>kinds[i]===3?parts.find(s=>s.id===p.id.replace(/Tip$/,p.id==='thumbTip'?'Prox':'Mid')):null)
  return ()=>{
    for(let i=0;i<parts.length;i++){
      const {center,quat,size:d,color,finish,a,b}=parts[i]
      xyz.setXYZ(i,center.x,center.y,center.z)
      // Roll around the tip axis is irrelevant for a plain taper.
      // For a nail, use the bend plane of the two last phalanges.
      const parent=parents[i]
      let q=quat
      if(parent){
        along.subVectors(b,a).normalize()
        back.subVectors(parent.b,parent.a)
        across.crossVectors(along,back)
        if(across.lengthSq()>1e-12){
          across.normalize()
          back.crossVectors(across,along)
          q=rotation.setFromRotationMatrix(frame.makeBasis(across,along,back))
        }
      }
      rot.setXYZW(i,q.x,q.y,q.z,q.w)
      size.setXYZW(i,d.x,d.y,d.z,kinds[i])
      if(kinds[i]===-1)ink.setXYZW(i,aim.x,aim.y,0,0)
      else ink.setXYZW(i,color.x,color.y,color.z,finish)
    }
    xyz.needsUpdate=rot.needsUpdate=size.needsUpdate=ink.needsUpdate=true
  }
}

export function fieldPose(doc){
  const hand=createBarHand({offset:[0,0,0]},-1)
  const actor=compileField({...doc,defs:{...doc.defs,PalmR:hand.definition},
    channels:{...doc.channels,...hand.channels}}),channels={}
  const parts=actor.groups.flatMap(g=>g.shapes)
  let prior=null,time=-1
  function update(sim,game,force=false){
    if(!force&&sim===prior&&sim.time===time)return false
    crumbleChannels(sim,channels,doc.physics.channels.shapes)
    Object.assign(channels,game.hand.pose(sim,game.parcel,game.handTime,game.grasp))
    actor.update(channels)
    time=sim.time
    prior=sim
    return true
  }
  return {parts,update}
}

export function coat(stage,doc,face){
  const {parts,update}=fieldPose(doc)
  const head=face&&skull(stage,face,doc)
  const left=parts.find(p=>p.id==='cheekL'),right=parts.find(p=>p.id==='cheekR')
  const baked=head?shellIds(doc):new Set()
  const aim=head&&new T.Vector2()
  const skin=batch(stage,parts.filter(p=>!baked.has(p.id)&&!(head&&/^(iris|pupil|nostril|lip)/.test(p.id))),false,aim)
  const hair=batch(stage,parts.filter(p=>p.finish===9&&!baked.has(p.id)),true)
  return game=>{
    if(!update(game.ape.sim,game))return
    if(head){
      const frame=game.ape.sim.headFrame
      head(game.ape.sim,left.center,right.center)
      lookAt(frame,game.parcel.position,aim)
    }
    skin()
    hair()
  }
}

// Project the target from the midpoint of the authored eyes into the
// head frame. The corneas share a gaze direction with limited travel.
export function lookAt({origin,x,y,z},target,aim){
  const a=target[0]-origin[0],b=target[1]-origin[1],c=target[2]-origin[2]
  const f=Math.max(.2,a*z[0]+b*z[1]+c*z[2]-.185)
  const l=a*x[0]+b*x[1]+c*x[2],u=a*y[0]+b*y[1]+c*y[2]-.028
  const s=.012/Math.hypot(f,l,u)
  aim.set(Math.max(-.008,Math.min(.008,l*s)),Math.max(-.004,Math.min(.004,u*s)))
}
