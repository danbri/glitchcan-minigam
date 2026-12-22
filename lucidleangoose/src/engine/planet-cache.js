import { basis } from './planet-field.js'

// Camera-relative stack of powers of two.
// |layer.w|-1 selects the physical slot. A positive sign requests a refill.
// Unchanged powers of two survive altitude changes. See Planet.lean.
export function terrainCache() {
  const keys = new Array(LEVELS)
  let prevBase, prevCount
  return function plan(eye, agl) {
    const exponent = Math.max(-7, Math.floor(Math.log2(Math.max(0.01, agl * 0.031))))
    let dirty = 0,
      n = 0
    const rows = []
    for (let i = 0; i < LEVELS; i++) {
      const size = 2 ** (exponent + i)
      const x = (Math.round(eye[0] / size / 4) * 4 - GRID / 2) * size
      const z = (Math.round(eye[2] / size / 4) * 4 - GRID / 2) * size
      const slot = (exponent + 7 + i) % LEVELS
      const key = x + ',' + z + ',' + size
      const fresh = key !== keys[slot]
      keys[slot] = key
      rows.push(x, z, size, (slot + 1) * (fresh ? 1 : -1))
      dirty += Number(fresh)
      n++
      if ((size * GRID) / 2 > Math.min(220000, Math.max(2400, agl * 12))) break
    }
    const changed = !!dirty || exponent !== prevBase || n !== prevCount
    prevBase = exponent
    prevCount = n
    return { n, dirty, changed, rows }
  }
}
export const GRID = 96,
  LEVELS = 16,
  SIDE = GRID + 3
export const ROCKS = 5 * 40 * 40,
  TREES = 16 * 16 * 2,
  ICE_CAPACITY = 120000
export const cache =
  basis +
  `
@group(0) @binding(1) var<storage,read> levels:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> cells:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> bodies:array<Body>;
@group(0) @binding(4) var<storage,read> lots:array<Body>;
struct Sample { p:vec4f, n:vec4f }
@group(0) @binding(5) var<storage,read_write> cloud:array<Sample>;
struct Draw {verts:u32, count:atomic<u32>, first:u32, start:u32}
@group(0) @binding(6) var<storage,read_write> draw:Draw;

// A footprint is lighting only. The visibility and contact queries still
// use the clipped ellipsoid. Accumulate once per cached ground sample.
fn occlusion(p:vec2f,spacing:f32)->f32{
  var transmission=1.;
  let light=normalize(F.sun.xz);
  for(var i=0u;i<5u;i++){
    let size=sizeAt(i);
    if(spacing>.36*size){continue;}
    let k=vec2i(floor(p/size+.14*light));
    let rock=stoneProfile(size,k);
    if(emptyLane(size,rock.xy)){continue;}
    let d=(p-rock.xy)/rock.z;
    let shade=clamp(-dot(d,light),0.,.43+1.09*rock.w);
    let footprint=length(d+shade*light);
    let penumbra=.23+min(.76,.55*spacing/rock.z);
    let umbra=1.-smoothstep(.84-penumbra,.84+penumbra,footprint);
    transmission*=1.-.85*umbra*smoothstep(.32,1.1,rock.z/spacing);
  }
  return transmission;
}
@compute @workgroup_size(8,8)
fn ground(@builtin(global_invocation_id) id:vec3u) {
  let layer=levels[id.z];
  if(id.x>=${SIDE}u || id.y>=${SIDE}u || layer.w<=0.){return;}
  let q=layer.xy+(vec2f(id.xy)-1.)*layer.z;
  let raw=baseHeight(q);
  let sea=lake(q);
  let wet=mode()==2u && sea>raw;
  let y=select(raw,sea,wet);
  let lit=shadow(vec3f(q.x,y,q.y))*select(occlusion(q,layer.z),1.,wet);
  let s=(u32(layer.w)-1u)*${SIDE * SIDE}u+id.x+id.y*${SIDE}u;
  cells[s]=vec4f(y,lit,select(0.,sea-raw,wet),raw);
}

@compute @workgroup_size(64)
fn scenery(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=u32(F.south.w)){return;}
  if(i<${ROCKS}u){
    if((u32(F.params.z)&(1u<<(i/1600u)))==0u){return;}
    let j=i%1600u;
    let size=sizeAt(i/1600u);
    let k=vec2i(floor(F.eye.xz/size))+vec2i(vec2u(j%40u,j/40u))-vec2i(20);
    var o=stoneCell(size,k);
    if(o.r.y>0.){o.tint.w=shadow(o.c.xyz);}
    bodies[i]=o;
    return;
  }
  if(F.params.w==0.){return;}
  let j=i-${ROCKS}u;
  if(mode()==3u){
    var tower=lots[j];
    tower.c.y+=land(tower.c.xz);
    bodies[i]=tower;
  }else{
    let k=vec2i(vec2u((j/2u)%16u,j/32u))-vec2i(8);
    let id0=h3(vec3i(k,31))^bitcast<u32>(F.east.w);
    let scale=rand(id0);
    let q=(vec2f(k)+.13+.74*vec2f(rand(id0+1u),rand(id0+2u)))*7.;
    let h=2.+10.*scale;
    let y=land(q);
    let radius=1.2+2.5*rand(id0+3u);
    let colour=mix(vec3f(.025,.53,.48),vec3f(.95,.235,.12),smoothstep(.45,.78,rand(id0+5u)));
    var tree=Body(vec4f(q.x,y+h,q.y,10.),vec4f(radius,radius*.47,radius,scale),vec4f(colour,1.));
    if(j%2u==0u){tree=Body(vec4f(q.x,y+h*.48,q.y,11.),vec4f(.18+.13*scale,h*.54,.25,scale),vec4f(.28,.18,.104,1.));}
    if(abs(q.x)<3.6 || scale<.32 || (mode()==2u && lake(q)>baseHeight(q))){tree.r.y=0.;}
    bodies[i]=tree;
  }
}

// A compact, GPU-resident zero set. Project near-surface cells onto the
// implicit ice. The buffer's drawIndirect header bounds every append.
@compute @workgroup_size(4,4,4)
fn glacier(@builtin(global_invocation_id) id:vec3u){
  let h=.4;
  let x=(vec3f(id)-vec3f(80,6,50))*h;
  let a=ice(x);
  // The projection below can move by .226 along all three axes.
  if(excludes(a,4.,.4,.005)){return;}
  let n=iceNormal(x);
  let slope=max(.28,(ice(x+.09*n)-ice(x-.09*n))/.18);
  let p=x-n*a/slope;
  if(any(abs(p-x)>vec3f(.226)) || abs(ice(p))>.085){return;}
  let i=atomicAdd(&draw.count,1u);
  if(i>=${ICE_CAPACITY}u){atomicMin(&draw.count,${ICE_CAPACITY}u);return;}
  cloud[i]=Sample(vec4f(p,.445),vec4f(iceNormal(p),shadow(p+.11*n)));
}
`

// First frame reads the datum from the GPU, then every query returns a
// signed gap, its limiting class, and a forward range. Storage survives
// across draws. Strictly positive travel estimates are advisory.
export const probe =
  basis +
  `
@group(0) @binding(1) var<storage,read> bodies:array<Body>;
struct Result {data:array<vec4f,4>, minGap:atomic<u32>, ray:atomic<u32>, blocked:atomic<u32>}
@group(0) @binding(2) var<storage,read_write> output:Result;
fn floorAt(p:vec3f)->f32{return p.y-land(p.xz);}
fn selectRange(t:f32,k:u32){atomicMin(&output.ray,(u32(min(t,20000.)*1000.)<<4u)|k);}
fn testBody(b:Body,p:vec3f,start:vec3f){
  if(b.r.y<=0.){return;}
  let rad=length(b.r.xyz);
  let k=u32(b.c.w);
  let d=b.c.xyz-p;
  let path=p-start;
  let t=sat(-dot(d,path)/max(1e-8,dot(path,path)));
  let near=p-t*path;
  if(length(near-b.c.xyz)<rad+.2){
    let gap=shape(p,b);
    if(gap<.06 && gap<shape(start,b)-.000001){atomicOr(&output.blocked,1u);}
    if(length(path)<5. && shape(near,b)<.0 && shape(start,b)>.0){atomicOr(&output.blocked,1u);}
  }
  if(length(d)<rad+20.){
    atomicMin(&output.minGap,(u32(clamp(20.+shape(p,b),0.,1000.)*10000.)<<4u)|k);
  }
  let centre=dot(d,F.fw.xyz);
  if(centre< -rad || length(d-centre*F.fw.xyz)>rad){return;}
  var dist=max(0.,centre-rad);
  for(var i=0;i<56;i++){
    let v=shape(p+F.fw.xyz*dist,b);
    if(v<.001){selectRange(dist,k);break;}
    dist+=v;
    if(dist>centre+rad){break;}
  }
}
@compute @workgroup_size(64)
fn probe(@builtin(global_invocation_id) id:vec3u){
  let p=F.eye.xyz; let start=F.previous.xyz;
  if(id.x<u32(F.south.w)){testBody(bodies[id.x],p,start);}
  if(id.x!=0u){return;}
  let y=land(p.xz);
  // Beyond the tangent patch report radial height above the reference sphere.
  let radial=length(p+vec3f(0,R,0))-R;
  let h=mix(p.y-y,radial,smoothstep(120000.,220000.,length(p)));
  let rock=ice(p);
  output.data[0]=vec4f(geom(vec2f(0)),h,rock,y);
  output.data[1]=vec4f(land(vec2f(0.,-33.)),land(vec2f(0.,44.)),land(vec2f(0.,-8.)),land(vec2f(0.)));
  let delta=length(p-start);
  if(delta>0. && min(h,floorAt(start))<delta*2.+45.){
    let prior=min(floorAt(start),ice(start));
    for(var i=1;i<=16;i++){
      let at=mix(start,p,f32(i)/16.);
      let gap=min(floorAt(at),ice(at));
      if(gap<.065 && gap<prior-.00001){atomicOr(&output.blocked,2u);}
    }
  }
  if(h<2200.){
    var t=0.;
    for(var i=0;i<128;i++){
      let a=p+t*F.fw.xyz; let ground=floorAt(a); let wall=ice(a);
      if(min(ground,wall)<.008){selectRange(t,select(0u,2u,wall<ground));break;}
      t+=max(.004,min(ground*.66,wall*.36));
      if(t>2500.){break;}
    }
  }
}
@compute @workgroup_size(1)
fn resolve(){
  let g=atomicLoad(&output.minGap);
  let obj=select(f32(g>>4u)*.0001-20.,1e7,g==0xffffffffu);
  let h=output.data[0].y;
  let wall=output.data[0].z;
  let d=solidGap(h*.5,wall*.25,select(1e7,obj,(g&15u)==1u),select(obj,1e7,(g&15u)==1u));
  let r=atomicLoad(&output.ray);
  output.data[2]=vec4f(d,travelLimit(d,1e6),f32(r&15u),f32(r>>4u)*.001);
  output.data[3]=vec4f(f32(atomicLoad(&output.blocked)),obj,f32(g&15u),0.);
}
`
