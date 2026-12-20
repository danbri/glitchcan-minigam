// The dissected view is a schematic of four functional groups per leg.
// All landmarks come from the same solved frame as the clay. Coordinates
// are in the moving actor frame, in metres. +z forward and +x left.
import { Vector3 } from 'three'
import { J } from '../../src/engine/characters/gait.js'
import { lineTaper } from '../../src/engine/characters/muscle-volume.js'

const lerp = (a,b,t) => a.clone().lerp(b,t)
const axis = (a,b) => b.clone().sub(a).normalize()
const forward = (a,b) => new Vector3(0,b.z-a.z,a.y-b.y).normalize()
const place = (v,d,s,x=0) => {
  const p = v.clone().addScaledVector(d,s)
  p.x += x
  return p
}

export function landmarks(f, height, side) {
  const sign = side ? -1 : 1
  const point = id => new Vector3().fromArray(f.joints,3*J[(side?'r':'l') + id])
  const H=point('Hip'), K=point('Knee'), A=point('Ankle'), T=point('Toe')
  const upLeg=forward(H,K), lowLeg=forward(K,A), foot=axis(A,T)
  const s=height/1.75
  const up=axis(A,K), outward=up.clone().cross(lowLeg).multiplyScalar(sign)
  const toActor=([x,y,z])=>A.clone().addScaledVector(outward,x).addScaledVector(up,y).addScaledVector(lowLeg,z)
  const heel=toActor(f.calves[side].heel)
  const knee=place(K,upLeg,.046*s)
  const shin=(t,d,x=0)=>place(lerp(K,A,t),lowLeg,d*s,x*sign*s)
  const thigh=(t,d,x=0)=>place(lerp(H,K,t),upLeg,d*s,x*sign*s)
  return { H,K,A,T,heel,knee,thigh,shin,toActor, lines:[
    [shin(.06,-.026),heel,lowLeg,-.043*s],
    [shin(.10,.008,.016),place(A,foot,.064*s),lowLeg,.024*s],
    [thigh(.02,.012),knee,upLeg,.029*s],
    [thigh(.01,-.034),shin(.055,-.017),upLeg,-.018*s],
  ] }
}

const vertex = `#version 300 es
layout(location=0) in vec2 uv;
uniform mat3 turn;
uniform vec4 view;
uniform vec3 a,b,bow;
uniform vec4 style;  // radius, type, focus, width ratio
uniform float taper[9];
out vec3 p;
out vec2 st;
void main(){
  float t=uv.x;
  float phi=uv.y*6.2831853;
  vec3 axis=normalize(b-a+bow*(4.-8.*t));
  vec3 front=normalize(cross(axis,vec3(1.,0.,0.)));
  vec3 right=cross(front,axis);
  float w=sin(3.14159265*t);
  float r=style.x;
  if(style.y==1.){
    r*=w*(1.+style.z*(w*w-.75))/sqrt(1.+style.z*style.z/16.);
  }else if(style.y==4.){
    float s=t*8.;
    int k=min(7,int(s));
    r*=mix(taper[k],taper[k+1],s-float(k));
  }else if(style.y==2.){
    r*=.72+1.2*pow(1.-t,3.)+.4*t*t;
  }else if(style.y==3.){
    r*=sqrt(max(0.,4.*t*(1.-t)));
  }else{
    r*=.77+.65*pow(abs(2.*t-1.),5.);
  }
  vec3 at=mix(a,b,t)+bow*(4.*t*(1.-t));
  p=turn*(at+r*(cos(phi)*right*style.w+sin(phi)*front/style.w));
  st=uv;
  gl_Position=vec4(p.xy*view.xy+view.zw,-p.z,1.);
}`
const fragment = `#version 300 es
precision highp float;
in vec3 p;
in vec2 st;
uniform vec4 style;
uniform float activation;
uniform float fade;
out vec4 color;
void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(n.z<0.)n=-n;
  vec3 key=normalize(vec3(-.55,.68,.51));
  float light=.49+.51*dot(n,key);
  float shine=pow(max(0.,dot(n,normalize(key+vec3(0,0,1)))),16.);
  vec3 dark=vec3(.23,.13,.095), bright=vec3(1.,.94,.77);
  float grain=0.;
  if(style.y==1.||style.y==2.||style.y==4.){
    float fibre=st.y*35.+1.2*sin(st.x*3.14)+.2*sin(6.28*st.y*7.);
    grain=sin(fibre*6.283)*.1*(1.-smoothstep(.15,.65,fwidth(fibre)));
    if(style.y==1.||style.y==4.){
      dark=mix(vec3(.17,.065,.09),vec3(.40,.055,.045),activation);
      bright=mix(vec3(.69,.28,.23),vec3(1.,.60,.24),activation);
      float tendon=smoothstep(.73,1.,st.x)+1.-smoothstep(0.,.16,st.x);
      bright=mix(bright,vec3(.99,.84,.64),tendon);
      dark=mix(dark,vec3(.43,.27,.19),tendon);
    }
  }
  vec3 c=mix(dark,bright,light)+grain+.18*shine;
  c*=.55+.45*smoothstep(.02,.5,n.z);
  color=vec4(mix(c,vec3(.26,.16,.19),fade),1.);
}`

export function dissect(gl) {
  const program=gl.createProgram()
  for (const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  const coords=[],indices=[], n=24, m=22
  for(let i=0;i<=n;i++) for(let j=0;j<=m;j++) {
    coords.push(i/n,j/m)
    const k=i*(m+1)+j
    if(i<n&&j<m)indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  // Only the finite-ended soleus needs cap triangles.
  const openCount=indices.length,last=n*(m+1)
  for(let j=1;j<m-1;j++)indices.push(0,j+1,j,last,last+j,last+j+1)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  const u={}
  gl.useProgram(program)
  gl.uniform1fv(gl.getUniformLocation(program,'taper[0]'),new Float32Array(lineTaper()))
  for(const k of ['turn','view','a','b','bow','style','activation','fade'])u[k]=gl.getUniformLocation(program,k)
  const zero=new Vector3()
  function tube(a,b,r,type=0,bow=zero,focus=0,activation=0,aspect=1){
    gl.uniform3f(u.a,a.x,a.y,a.z)
    gl.uniform3f(u.b,b.x,b.y,b.z)
    gl.uniform3f(u.bow,bow.x,bow.y,bow.z)
    gl.uniform4f(u.style,r,type,focus,aspect)
    gl.uniform1f(u.activation,activation)
    gl.drawElements(gl.TRIANGLES,type===4?indices.length:openCount,gl.UNSIGNED_SHORT,0)
  }
  function knob(c,r,w=1){
    const a=c.clone(),b=c.clone()
    a.y-=r
    b.y+=r
    tube(a,b,r,3,zero,0,0,w)
  }
  // Muscle envelopes follow the routed lines. Spread the two superficial
  // heads over soleus. The thread from the guide to the heel represents
  // either one elastic spring or three neighbouring strands.
  function calfDrawing(calf,mat,leg,sign,s,matched){
    const {toActor,heel}=leg, guide=toActor(calf.guide)
    const direction=axis(heel,guide)
    const fraction=mat.shared?1:0
    for(let j=0;j<3;j++){
      const branch=calf.branches[j], m=mat.branches[j]
      const origin=toActor(branch.origin), wrap=toActor(branch.wrap)
      const proximal=origin.distanceTo(wrap)
      const along=(branch.belly-proximal)/wrap.distanceTo(guide)
      const end=lerp(wrap,guide,along)
      const lateral=j===0?0:(j===1?-1:1)*sign
      const start=lerp(origin,wrap,j===0?.05:.52)
      const bow=new Vector3(lateral*.012*s,0,0)
      bow.addScaledVector(forward(leg.K,leg.A),-(j===0?.004:.023)*s)
      const r=m.radius*Math.sqrt(m.restLength/branch.belly)
      const light=branch.activation
      tube(origin,lerp(start,end,.08).addScaledVector(bow,.2944),.004*s,2)
      tube(start,end,r,j===0&&matched?4:1,bow,branch.focus,light,j===0?1.14:1)
      const join=heel.clone().addScaledVector(direction,mat.free+branch.extension)
      const lane=lateral*(1-fraction)*.005*s
      const cord=guide.clone()
      cord.x+=lane
      join.x+=lane
      tube(lerp(start,end,.90).addScaledVector(bow,.36),cord,.0042*s,2)
      tube(cord,join,.0035*s,0)
      if(!mat.shared||j===0)tube(join,heel,(mat.shared?.007:.0036)*s,2)
    }
  }
  return (frame,materials,height,rotation,view,show,calves,matched=false) => {
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.uniformMatrix3fv(u.turn,false,rotation)
    gl.uniform4fv(u.view,view)
    const s=height/1.75
    const left=landmarks(frame,height,0),right=landmarks(frame,height,1)
    const centre=lerp(left.H,right.H,.5)
    const sacrum=centre.clone().add(new Vector3(0,.051*s,-.049*s))
    const pubis=centre.clone().add(new Vector3(0,-.019*s,.052*s))
    gl.uniform1f(u.fade,0)
    for(let i=0;i<2;i++){
      if(show!=='both'&&show!==(i?'right':'left'))continue
      const {H,K,A,T,knee,heel,thigh,shin,lines}=i?right:left
      gl.uniform1f(u.fade,show==='both'&&rotation[2]*(i?-1:1)<0?.28:0)
      const sign=i?-1:1
      const crest=H.clone().add(new Vector3(sign*.026*s,.093*s,-.022*s))
      const seat=H.clone().add(new Vector3(-sign*.023*s,-.042*s,-.035*s))
      tube(crest,H,.021*s,3,zero,0,0,.87)
      tube(crest,sacrum,.019*s,0,new Vector3(0,-.014*s,0))
      tube(sacrum,H,.016*s)
      tube(H,pubis,.011*s)
      tube(H,seat,.011*s)
      tube(seat,pubis,.008*s,0,new Vector3(0,-.017*s,0))
      tube(knee,shin(.105,.021),.008*s,2)
      const trochanter=thigh(.065,0,.028)
      tube(H,trochanter,.018*s)
      tube(trochanter,K,.019*s)
      tube(K,A,.017*s)
      tube(shin(.06,0,.029),shin(1,0,.023),.008*s)
      knob(H,.032*s)
      knob(trochanter,.026*s)
      knob(K,.037*s,1.14)
      knob(knee,.020*s)
      knob(A,.026*s,1.16)
      knob(heel,.019*s)
      tube(A,heel,.019*s)
      const arch=lerp(A,T,.36)
      tube(A,arch,.014*s)
      tube(heel,arch,.019*s)
      for(let k=-2;k<=2;k++){
        const toe=lerp(A,T,1-.028*(k+1)**2)
        toe.x+=sign*.018*s*k
        const ball=lerp(arch,toe,.67)
        const base=arch.clone()
        base.x+=sign*.008*s*k
        tube(base,ball,.007*s)
        knob(ball,.008*s)
        tube(ball,toe,.0055*s)
      }
      calfDrawing(frame.calves[i],calves[i],i?right:left,sign,s,matched)
      lines.forEach(([a,b,d,bend],j)=>{
        if(j===0)return
        const k=2*j+i, path=frame.fibres[k], mat=materials[k]
        const t=path.length/path.path
        const mid=place(lerp(a,b,t),d,bend*4*t*(1-t))
        const r=mat.radius*Math.sqrt(mat.restLength/path.length)
        // Split the same aggregate into two heads to indicate direction.
        const heads=j===1?1:2
        const radius=r/Math.sqrt(heads)
        for(let h=0;h<heads;h++){
          const spread=(h*2-heads+1)*radius*sign
          const origin=a.clone()
          origin.x+=spread*.85
          const end=mid.clone()
          end.x+=spread*.22
          const bow=d.clone().multiplyScalar(bend*t*t)
          bow.x+=spread*.48
          tube(origin,end,radius,1,bow,path.focus,path.activation,1)
          tube(lerp(origin,end,.92).addScaledVector(bow,.2944),b,.0055*s,2,
            d.clone().multiplyScalar(bend*(1-t)**2))
        }
      })
    }
    gl.bindVertexArray(null)
  }
}
