// The close view of South Dock. The house uses the same coordinates
// and facade as the Moglob placement. The skyline is a stage set.
import * as T from 'three'
import { scenery } from '../../src/worlds/picture-house.js'

function rng(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
const vertex=`
varying vec3 wp;
varying vec3 normalW;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  wp=(modelMatrix*p).xyz;
  normalW=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}
`
const noise=`
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float grain(vec2 p){
  vec2 t=fract(p);
  t=t*t*(3.-2.*t);
  vec2 i=floor(p);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
  mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),t.x),t.y);
}
`
const sky=`
varying vec3 wp;
${noise}
void main(){
  vec3 ray=normalize(wp-cameraPosition);
  #ifdef NIGHT
    ray.y*=3.2;
  #endif
  float h=max(0.,ray.y);
  float sun=length(ray.xy-vec2(-.48,.048));
  vec3 c=mix(vec3(.93,.31,.145),vec3(.18,.205,.41),smoothstep(-.04,.24,h));
  c=mix(c,vec3(.012,.032,.115),smoothstep(.08,.53,h));
  c=mix(c,vec3(.004,.008,.028),smoothstep(.35,.88,h));
  c+=vec3(.78,.29,.07)*exp(-5.*sun);
  vec2 p=ray.xz*3./max(.04,h+.015);
  float cloud=grain(p)*.6+.25*grain(3.*p)+.15*grain(9.*p);
  c=mix(c,vec3(.08,.09,.20)+exp(-h*8.)*vec3(.63,.2,.09),
    smoothstep(.42,.8,cloud)*.69*smoothstep(.0,.11,h));
  vec2 g=ray.xy*340.;
  float star=step(.994,hash(floor(g)))*max(0.,1.-3.5*length(fract(g)-.5));
  c+=star*smoothstep(.12,.43,h);
  #ifdef NIGHT
    c*=vec3(.57,.49,.84);
    c+=vec3(.08,.05,.17)*exp(-abs(h-.23)*9.);
  #endif
  c+=.0012*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
const offices=`
varying vec3 wp;
varying vec3 normalW;
${noise}
void main(){
  vec3 n=abs(normalW);
  float depth=length(wp.xz);
  float h=wp.y;
  float coord=n.x*wp.z+n.z*wp.x;
  #ifdef NIGHT
    coord*=1.32;
    h*=1.68;
    depth*=.32;
  #endif
  float wall=floor(n.x*wp.x+n.z*wp.z);
  float block=hash(vec2(wall,23.));
  vec2 uv=vec2(coord/(1.9+.9*block),h/(3.3+.65*block));
  vec2 cell=floor(uv),f=fract(uv);
  float row=hash(vec2(floor(cell.x/5.)+wall,cell.y));
  float seed=hash(cell+wall);
  float lit=step(.73+.09*block,seed*.44+row*.56);
  float pane=smoothstep(.03,.13,f.x)*(1.-smoothstep(.88,1.,f.x))*step(.29,f.y)*step(f.y,.92);
  float spec=pow(.5+.5*sin(coord*.061+wall*.2+h*.016),6.);
  vec3 c=mix(vec3(.006,.011,.026),vec3(.016,.048,.095),block)*(.55+.45*n.z);
  c+=vec3(.023,.041,.058)*spec*(.4+.6*pane);
  c+=vec3(.019,.029,.039)*step(.946,f.x);
  c+=pane*mix(vec3(.003,.009,.017)*row,
    mix(vec3(1.24,.64,.28),vec3(.36,.66,.91),step(.76,seed))*(.22+.86*row),lit);
  c+=vec3(.045,.022,.016)*step(f.y,.05);
  c+=vec3(.032,.10,.16)*step(.93,block)*step(.84,f.x);
  float haze=smoothstep(26.,640.,depth)*.64;
  gl_FragColor=vec4(mix(c,mix(vec3(.44,.145,.143),vec3(.035,.058,.16),smoothstep(.0,.52,h/depth)),haze),1.);
  #include <colorspace_fragment>
}`
const water=`
varying vec3 wp;
uniform sampler2D reflection;
uniform mat4 mirrorProjection;
uniform float time;
uniform float xr;
${noise}
void main(){
  vec3 dir=normalize(cameraPosition-wp);
  vec4 k=mirrorProjection*vec4(wp,1.);
  vec2 uv=k.xy/k.w*.5+.5;
  vec2 p=wp.xz;
  float dist=length(cameraPosition-wp);
  float fade=1.-smoothstep(20.,120.,dist);
  float a=grain(p*vec2(.86,4.6)+vec2(time*.16,time*.29));
  float b=grain(p*vec2(2.1,21.)-time*.47);
  float z=(a-.5)+(b-.5)*.54*fade+.18*sin(p.y*36.+a*9.+time*1.62)*fade;
  uv+=vec2((b-.5)*.013,z*(.035+.026*fade));
  vec3 blue=vec3(.025,.058,.095);
  vec3 c=texture2D(reflection,clamp(uv,.002,.998)).rgb;
  c=mix(c,blue+xr*vec3(.11,.12,.18)*z,xr);
  c=mix(vec3(.008,.031,.049),c*vec3(.64,.83,.90),.79-.6*dir.y);
  c+=vec3(.085,.115,.14)*smoothstep(.4,.7,z)*fade;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

export function dock(scene,{skylineOnly=false}={}){
  const random=rng(51)
  const defines=skylineOnly?{NIGHT:1}:{}
  const dome=new T.Mesh(new T.SphereGeometry(860,32,24),new T.ShaderMaterial({defines,vertexShader:vertex,fragmentShader:sky,side:T.BackSide,depthWrite:false}))
  dome.renderOrder=-2
  scene.add(dome)
  const {box:B,rail,finish}=scenery('Quayside')
  const buildings=[],flares=[]
  // Reserve a band of evening sky around the crown.
  const city=(x,z,w,h,d)=>{
    if(skylineOnly&&z>0)return
    const centre=z<0&&Math.abs(x/z)<.36
    const height=centre?Math.min(h,(-z+25)*(.10+.15*Math.abs(Math.sin(x)))):h
    buildings.push([x,height/2,z,w,height,d])
  }
  for(let i=0;i<54;i++){
    const angle=random()*6.283,r=230+random()*315
    city(Math.cos(angle)*r,Math.sin(angle)*r,14+random()*36,28+random()**1.8*189,14+random()*36)
  }
  for(const s of [-1,1]) for(let i=0;i<10;i++) {
    const x=s*(12+i*34), h=18+random()*30
    city(x,-83-random()*25,22+random()*14,h,20)
    city(x,99+random()*62,31,26+random()*80,35)
    if (i<6)city(x*1.29,-153-random()*32,31+random()*12,h+random()*94,34)
  }
  // The pyramid of One Canada Square, west of centre in the mirror.
  buildings.push([-101,105,-317,47,210,47])
  const cap = new T.Mesh(new T.ConeGeometry(34,25,4),new T.MeshBasicMaterial({color:0x344263}))
  cap.rotation.y=Math.PI/4
  cap.position.set(-101,222.5,-317)
  scene.add(cap)
  for(const s of [-1,1]){
    B(-101+23.54*s,105,-293.4,1.16,210,.86,0xd6b6aa)
    rail(-101+23.54*s,210,-101,235,-293.4,1.2,.9,0xffdcb1,true)
  }
  B(-101,236,-317,2.75,1.75,2.7,0xff4a2e,0,true)
  city(114,-226,42,174,38)
  city(155,-244,34,131,35)
  city(-155,-237,39,167,45)
  city(-117,-229,26,104,30)
  city(89,-179,24,108,37)
  if(skylineOnly){
    for(let i=0;i<15;i++)city(-472-i*34,-200-random()*50,28,50+random()*97,41)
    city(-657,-259,66,222,51)
    city(-494,-230,46,136,41)
  }
  const windows=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({defines,vertexShader:vertex,fragmentShader:offices}),buildings.length)
  const mat=new T.Matrix4()
  for (const [i,[x,y,z,w,h,d]] of buildings.entries()){
    windows.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,y,z))
    if(h>100) {
      B(x,y*2+1,z,1.0,2.5,1,0xff3159,0,true)
      B(x,y*2-.7,z,w+.3,.6,d+.3,0x8caedb,0,true)
    }
  }
  scene.add(windows)
  if(!skylineOnly){
  const glow=(x,y,z,colour,size)=>flares.push([x,y,z,colour,size])
  const gold=0xffc878,brass=0xb17747,edge=0x384956,dark=0x132331
  for(const s of [-1,1]) {
    B(0,1,s*53,751,2,13,0x202739)
    for(let i=-27;i<=27;i++){
      const x=i*9
      B(x,3,s*46.8,.10,5.9,.1,dark)
      B(x,6,s*46.8,.7,.32,.7,gold,0,true)
      glow(x,6,s*46.8,gold,3.5)
    }
    for(let i=0;i<4;i++) {
      const x=s*(7.25+i*.86)
      glow(x,11.9-i*.97,2.47,0x3cffe6,1.6)
      glow(x,6,2.52,i%2?0xff882c:0x15ffeb,1.8)
    }
    for(let j=0;j<3;j++)glow(s*9.95,2.26,3+j*1.43,0xffaf40,1.2)
  }
  for(let i=-6;i<=6;i++){
    glow(i,10.24,1.85,0xffb56b,2.4)
    glow(i*.4,11.86,1.67,0x24dbcf,1.5)
    glow(i,1.45,2.51,0xffb55c,1.1)
  }
  // Timber apron, aisle studs, brass rails, lights and upholstered seats.
  for(let i=0;i<98;i++){
    const z=6.18+i*.38
    const width=z<13?15.3:5.5
    B(0,.73,z,width,.27,.369,[0x283341,0x323a43,0x252e39,0x373943][i%4])
    for(const s of [-1,1]){
      if(i%3===0)B(s*1.6,.876,z,.046,.018,.19,gold,0,true)
      B(s*(width/2-.1),.89,z,.12,.11,.38,edge)
    }
  }
  for (const s of [-1,1]){
    for(const [x,lo,hi,n] of [[7.55,5.96,12.87,3],[2.67,13,43,11]]) {
      for(let j=0;j<=n;j++){
        const z=lo+j*(hi-lo)/n
        const lamp=j%2===0
        B(s*x,1.08,z,.16,1.81,.16,brass)
        B(s*x,1.92,z,.25,.12,.25,edge)
        B(s*x,1.06,z,.22,.32,.22,dark)
        if(lamp){
          B(s*x,2.19,z,.155,.46,.155,0xffdca4,0,true)
          B(s*x,2.46,z,.24,.08,.24,brass)
          glow(s*x,2.19,z,0xffa94c,1.87)
        }
      }
      for(const h of [1.37,1.81])B(s*x,h,(lo+hi)*.5,.048,.045,hi-lo,brass)
    }
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){
      const x=s*(1.94+i*.76),z=7+j*1.39,y=1.31+j*.055
      B(x,y-.14,z,.64,.55,.59,0x281320)
      B(x,y+.08,z-.11,.61,.15,.55,0x94273d)
      B(x,y+.32,z+.23,.62,.65,.18,0x5c1b33)
      B(x,y+.635,z+.22,.58,.063,.2,0xcd684c)
      B(x+s*.318,y+.18,z,.059,.16,.64,brass)
    }
  }
  }
  const quay=finish()
  if(skylineOnly){
    // The cargo lane looks lengthwise along the water through a much
    // narrower lens. Move the set across the basin to clear the throw.
    const skyline=new T.Group()
    skyline.add(quay,windows,cap)
    skyline.position.set(-50,0,-365)
    skyline.scale.set(.45,.253,.45)
    scene.add(skyline)
  }else scene.add(quay)
  // Camera-facing halos, one additive draw for every lamp.
  const halo=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 uv0; varying vec3 ink;void main(){uv0=uv;ink=instanceColor;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 uv0; varying vec3 ink; void main(){float r=length(uv0-.5);float a=max(0.,1.-r*2.);gl_FragColor=vec4(ink,a*a*a*.63);}`}),flares.length)
  for(const [i,[x,y,z,c,s]] of flares.entries()){
    halo.setMatrixAt(i,mat.makeScale(s,s,s).setPosition(x,y,z))
    halo.setColorAt(i,new T.Color(c))
  }
  if(flares.length)scene.add(halo)
  const reflected=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(720,384,{type:T.UnsignedByteType})
  const uniforms={time:{value:0},reflection:{value:target.texture},mirrorProjection:{value:new T.Matrix4()},xr:{value:0}}
  const surface=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:water,uniforms}))
  surface.rotation.x=-Math.PI/2
  scene.add(surface)
  const gaze=new T.Vector3()
  return function drawWater(t,camera,renderer,refresh) {
    uniforms.time.value=t
    uniforms.xr.value=renderer.xr.isPresenting?1:0
    if(!refresh||renderer.xr.isPresenting)return
    camera.getWorldDirection(gaze)
    reflected.position.copy(camera.position)
    reflected.position.y*=-1
    gaze.y*=-1
    reflected.lookAt(gaze.add(reflected.position))
    reflected.projectionMatrix.copy(camera.projectionMatrix)
    reflected.updateMatrixWorld()
    uniforms.mirrorProjection.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
    surface.visible=false
    renderer.setRenderTarget(target)
    renderer.render(scene,reflected)
    renderer.setRenderTarget(null)
    surface.visible=true
  }
}
