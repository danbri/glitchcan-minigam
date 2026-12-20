// Two sets share the evening sky and city lights. The Picture House stands
// on Hampstead Heath. The separate cargo study still takes place on the quay.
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
  #else
    coord*=2.6;
    h*=2.3;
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

function skyDome(scene,defines){
  const dome=new T.Mesh(new T.SphereGeometry(860,32,24),new T.ShaderMaterial({defines,vertexShader:vertex,fragmentShader:sky,side:T.BackSide,depthWrite:false}))
  dome.renderOrder=-2
  scene.add(dome)
}

function towers(buildings,defines,B){
  const windows=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({defines,vertexShader:vertex,fragmentShader:offices}),buildings.length)
  const mat=new T.Matrix4()
  for (const [i,[x,y,z,w,h,d]] of buildings.entries()){
    windows.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,y,z))
    if(h>100) {
      B(x,y*2+1,z,1.0,2.5,1,0xff3159,0,true)
      B(x,y*2-.7,z,w+.3,.6,d+.3,0x8caedb,0,true)
    }
  }
  return windows
}

export function dock(scene,{skylineOnly=false}={}){
  if(!skylineOnly)return heath(scene)
  const random=rng(51),defines={NIGHT:1}
  skyDome(scene,defines)
  const {box:B,rail,finish}=scenery('Quayside')
  const buildings=[]
  const city=(x,z,w,h,d)=>{
    if(z>0)return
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
  for(let i=0;i<15;i++)city(-472-i*34,-200-random()*50,28,50+random()*97,41)
  city(-657,-259,66,222,51)
  city(-494,-230,46,136,41)
  // The cargo lane looks lengthwise along the water through a much
  // narrower lens. Move the set across the basin to clear the throw.
  const skyline=new T.Group()
  skyline.add(towers(buildings,defines,B),finish(),cap)
  skyline.position.set(-50,0,-365)
  skyline.scale.set(.45,.253,.45)
  scene.add(skyline)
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

function seating(scene){
  const {box:B,finish}=scenery('Heath · stalls')
  const flares=[]
  const glow=(x,y,z,colour,size)=>flares.push([x,y,z,colour,size])
  const brass=0xb17747
  for(const s of [-1,1]) {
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
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const z=13+j*5.5,x=s*2.5
      B(x,1.29,z,.11,.96,.11,brass)
      B(x,1.82,z,.14,.24,.14,0xffdca4,0,true)
      B(x,1.96,z,.2,.06,.2,brass)
      glow(x,1.82,z,0xffba58,2.15)
    }
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){
      const x=s*(1.94+i*.76),z=7+j*1.39,y=1.28
      B(x,y-.14,z,.64,.55,.59,0x281320)
      B(x,y+.08,z-.11,.61,.15,.55,0x94273d)
      B(x,y+.32,z+.23,.62,.65,.18,0x5c1b33)
      B(x,y+.635,z+.22,.58,.063,.2,0xcd684c)
      B(x+s*.318,y+.18,z,.059,.16,.64,brass)
    }
  }
  scene.add(finish())
  // Camera-facing halos, one additive draw for every lamp.
  const mat=new T.Matrix4()
  const halo=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 uv0; varying vec3 ink;void main(){uv0=uv;ink=instanceColor;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 uv0; varying vec3 ink; void main(){float r=length(uv0-.5);float a=max(0.,1.-r*2.);gl_FragColor=vec4(ink,a*a*a*.63);}`}),flares.length)
  for(const [i,[x,y,z,c,s]] of flares.entries()){
    halo.setMatrixAt(i,mat.makeScale(s,s,s).setPosition(x,y,z))
    halo.setColorAt(i,new T.Color(c))
  }
  scene.add(halo)
}

// From Parliament Hill the buildings are small against the sky. These are
// scenic silhouettes, in the east–west order of the mirrored city.
function london(scene,random){
  const {box:B,rail,finish}=scenery('London')
  const blocks=[]
  for(let i=0;i<180;i++){
    const x=(random()-.5)*1080,z=-255-random()*230
    const height=26+random()**3*14
    blocks.push([x,height/2-25,z,9+random()*21,height,15])
  }
  for(let i=0;i<14;i++){
    const height=40+random()*30
    blocks.push([183+random()*64,height/2-25,-350-random()*68,13,height,15])
  }
  scene.add(towers(blocks,{},B))
  // The Shard and the BT Tower.
  const glass=0x515474
  for(const side of [-1,1]){
    rail(137+side*10,-22,138+side,48-side*3,-315,2,9,glass)
  }
  const shard=new T.Mesh(new T.ConeGeometry(13,74,4),new T.MeshBasicMaterial({color:glass}))
  shard.position.set(137,10,-315)
  scene.add(shard)
  B(-143,10,-306,5,72,6,glass)
  for(const y of [31,34,37,40])B(-143,y,-306,8,2.6,8,0x3e425e)
  B(-143,42,-306,8,.85,8,0xebab72,0,true)
  B(-143,45,-306,1,6,1,glass)
  B(-143,48,-306,1.3,1.3,1.3,0xff7058,0,true)
  scene.add(finish())
}

const meadow=`
varying vec3 wp;
${noise}
void main(){
  vec2 p=wp.xz;
  float d=distance(wp,cameraPosition);
  float speckle=(grain(p*23.)-.5)*(1.-smoothstep(5.,24.,d));
  float turf=grain(p*.23)*.72+grain(p*1.8)*.28;
  vec3 grass=mix(vec3(.009,.031,.029),vec3(.066,.137,.049),turf);
  float path=1.-smoothstep(1.62,1.92,abs(p.x)+speckle*.16+turf*.18);
  vec3 c=mix(grass,vec3(.195,.139,.094)*(.68+.32*turf),path*smoothstep(5.,7.,p.y));
  c*=1.+speckle*.7;
  float lamp=length(vec2(abs(p.x)-2.5,mod(p.y-13.+2.75,5.5)-2.75));
  c+=vec3(.42,.21,.064)*exp(-lamp*1.4)*smoothstep(10.,13.,p.y)*(1.-smoothstep(41.,43.,p.y));
  float stalls=length(max(vec2(abs(abs(p.x)-4.2)-2.6,abs(p.y-9.)-2.),0.));
  c*=.38+.62*smoothstep(0.,1.5,stalls);
  c=mix(c,vec3(.07,.09,.13),smoothstep(20.,170.,d));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

function level(x,z){
  const radius=Math.hypot(x,z-15)
  return .85+T.MathUtils.smoothstep(radius,20,50)*(1.4*Math.sin(x*.13+z*.1)+.7*Math.cos(z*.21))
    -Math.max(radius-32,0)*.082
}

function trees(scene,random){
  const grove=[[-13.4,11,10],[14.5,9,9],[-19,3,6],[17,15,12],[-11,22,8],[13,25,9]]
  for(let i=0;i<110;i++){
    const angle=random()*Math.PI*2,r=43+random()*54
    const x=r*Math.sin(angle),z=15+r*Math.cos(angle)
    // Keep a view down the hill between the two stands of trees.
    if(z<0&&Math.abs(x/(32-z))<.58)continue
    grove.push([x,z,5+random()*9])
  }
  // Low woodland follows the slope below the sightline to the towers.
  for(let j=0;j<64;j++){
    grove.push([-52+j*1.7,-54-random()*16,3+random()*3])
  }
  const bark=new T.InstancedMesh(new T.CylinderGeometry(.019,.04,1,6),new T.MeshLambertMaterial(),grove.length*4)
  const crown=new T.IcosahedronGeometry(1,1)
  const points=crown.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
    const r=1+.115*Math.sin(x*23+y*16+z*8)
    points.setXYZ(i,x*r,y*r,z*r)
  }
  const leaves=new T.InstancedMesh(crown,new T.MeshLambertMaterial({flatShading:true}),grove.length*9)
  const part=new T.Object3D()
  function place(mesh,i,x,y,z,w,h,d,turn,tilt,colour){
    part.position.set(x,y,z)
    part.rotation.set(0,turn,tilt)
    part.scale.set(w,h,d)
    part.updateMatrix()
    mesh.setMatrixAt(i,part.matrix)
    mesh.setColorAt(i,new T.Color(colour))
  }
  for(const [i,[x,z,h]] of grove.entries()){
    const y=level(x,z)
    place(bark,i*4,x,y+h*.29,z,h,h*.62,h,0,0,0x432e2e)
    for(let j=0;j<3;j++){
      const a=j*2.09+i
      place(bark,i*4+j+1,x+.10*h*Math.cos(a),y+h*.44,z-.10*h*Math.sin(a),h*.58,h*.33,h*.58,a,-.72,0x503832)
    }
    for(let j=0;j<9;j++){
      const angle=j*2.4+i,r=h*.26*Math.sqrt(j/8),size=h*(.15+random()*.1)
      const colour=[0x2d5742,0x264a3f,0x44643b,0x466c4a,0x224d41][Math.floor(random()*5)]
      place(leaves,i*9+j,x+r*Math.cos(angle),y+h*(.82-j*.032),z+r*Math.sin(angle),
        size*1.25,size,size,angle,random(),colour)
    }
  }
  const light=new T.DirectionalLight(0xffcf8b,2.6)
  light.position.set(-.65,.56,-.74)
  scene.add(bark,leaves,light,new T.HemisphereLight(0xcad9ff,0xa07674,1.1))
}

export function heath(scene){
  const random=rng(5615)
  skyDome(scene,{})
  london(scene,random)
  const ground=new T.PlaneGeometry(440,440,110,110).rotateX(-Math.PI/2)
  const p=ground.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,level(p.getX(i),p.getZ(i)))
  scene.add(new T.Mesh(ground,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:meadow})))
  trees(scene,random)
  seating(scene)
}
