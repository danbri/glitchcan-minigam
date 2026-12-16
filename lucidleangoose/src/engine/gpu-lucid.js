import { isHdrFormat, sceneOutputWGSL } from './scene-output.js'
import { Matrix4, Vector3 } from 'three'
import { compileLucid } from './lucid-compiler.js'
import { createFieldWGSL } from './wgsl.js'
import { DEPTH_FORMAT, FAR_Z, NEAR_Z, depthCompare } from './depth.js'
import { lightAt } from './sun-sky.js'

// Same units as lucid-shape.js. Every sample carries distance first, then
// linear RGB. Distances are analytical, including animation and displacement.
const shapes = /* wgsl */ `
fn lcSphere(p:vec3f,r:f32)->f32{return length(p)-r;}
fn lcBox(p:vec3f,s:vec3f)->f32 {
  let d=abs(p)-s;
  return length(max(d,vec3f(0.)))+min(max(d.x,max(d.y,d.z)),0.);
}
fn lcTorus(p:vec3f,a:f32,b:f32)->f32{return length(vec2f(length(p.xz)-a,p.y))-b;}
fn lcCylinder(p:vec3f,h:f32,r:f32)->f32 {
  let d=vec2f(length(p.xz)-r,abs(p.y)-h);
  return length(max(d,vec2f(0.)))+min(max(d.x,d.y),0.);
}
fn lcCapsule(p:vec3f,h:f32,r:f32)->f32{return length(vec3f(p.x,max(abs(p.y)-h,0.),p.z))-r;}
fn lcEllipsoid(p:vec3f,radii:vec3f)->f32 {
  let r=max(abs(radii),vec3f(1e-6));
  let q=p/r;
  let k=length(q);
  return select(-min(r.x,min(r.y,r.z)),(k-1.)*k/max(length(q/r),1e-20),k>=1e-6);
}
fn lcCone(p:vec3f,h:f32,r:f32)->f32 {
  let q=vec2f(length(p.xz),-p.y);
  let edge=vec2f(r,h);
  let side=q-edge*clamp(dot(q,edge)/max(dot(edge,edge),1e-12),0.,1.);
  let base=vec2f(max(q.x-r,0.),q.y-h);
  let d=sqrt(min(dot(base,base),dot(side,side)));
  return select(d,-d,q.x*h<=q.y*r && q.y<=h);
}
fn lcRoundCone(p:vec3f,r1:f32,r2:f32,height:f32)->f32{
  let h=abs(height);
  let q=vec2f(length(p.xz),select(-p.y,p.y,height>=0.));
  let tip=q-vec2f(0.,h);
  if(h<=abs(r1-r2)){return min(length(q)-r1,length(tip)-r2);}
  let s=clamp((r1-r2)/max(h,1e-8),-1.,1.);
  let c=sqrt(max(1.-s*s,0.));
  let along=dot(q,vec2f(-s,c));
  if(along<=0.){return length(q)-r1;}
  if(along>=h*c){return length(tip)-r2;}
  return dot(q,vec2f(c,s))-r1;
}
fn lcPlane(p:vec3f,n:vec3f,h:f32)->f32{
  let d=length(n);
  return select(p.y,dot(p,n)/max(d,1e-6),d>=1e-6)+h;
}
fn lcUnion(a:vec4f,b:vec4f)->vec4f{return select(a,b,b.x<=a.x);}
fn lcIntersect(a:vec4f,b:vec4f)->vec4f{return select(a,b,b.x>=a.x);}
fn lcSubtract(a:vec4f,b:vec4f)->vec4f{return vec4f(max(a.x,-b.x),a.yzw);}
fn lcSmoothUnion(a:vec4f,b:vec4f,r:f32)->vec4f{
  let k=max(r,1e-9);
  let t=clamp(.5+.5*(a.x-b.x)/k,0.,1.);
  return mix(a,b,t)-vec4f(k*t*(1.-t),0,0,0);
}
fn lcSmoothIntersect(a:vec4f,b:vec4f,r:f32)->vec4f{
  let k=max(r,1e-9);
  let t=clamp(.5+.5*(b.x-a.x)/k,0.,1.);
  return mix(a,b,t)+vec4f(k*t*(1.-t),0,0,0);
}
fn lcSmoothSubtract(a:vec4f,b:vec4f,k:f32)->vec4f{
  return lcSmoothIntersect(a,vec4f(-b.x,a.yzw),k);
}
fn lcRotate(p:vec3f,angles:vec3f)->vec3f{
  let a=radians(angles);
  let c=cos(a);
  let s=-sin(a);
  let xy=mat2x2f(c.z,-s.z,s.z,c.z)*p.xy;
  let zx=mat2x2f(c.y,-s.y,s.y,c.y)*vec2f(p.z,xy.x);
  let yz=mat2x2f(c.x,-s.x,s.x,c.x)*vec2f(xy.y,zx.x);
  return vec3f(zx.y,yz);
}
fn lcAxis(p:vec3f,axis:vec3f,angle:f32)->vec3f{
  let d=length(axis);
  if(d<1e-6){return p;}
  let n=axis/d;
  let a=radians(angle);
  return mix(n*dot(n,p),p,cos(a))-sin(a)*cross(n,p);
}
fn lcQuaternion(p:vec3f,q:vec4f)->vec3f{
  let norm=dot(q,q);
  if(norm<1e-12){return p;}
  let u=cross(q.xyz,p);
  return p+(2./norm)*(cross(q.xyz,u)+q.w*u);
}
fn lcHash(x:f32)->f32{return fract(sin(x)*43758.5453123);}
fn lcNoise(p:vec3f)->f32{
  let cell=dot(floor(p),vec3f(1.,57.,113.));
  let t=fract(p);
  let f=t*t*(3.-2.*t);
  let ids=cell+vec4f(0.,57.,113.,170.);
  let edges=mix(fract(sin(ids)*43758.5453123),fract(sin(ids+1.)*43758.5453123),f.x);
  let planes=mix(edges.xz,edges.yw,f.y);
  return mix(planes.x,planes.y,f.z);
}
fn lcOctaves(p:vec3f,n:i32,turbulent:bool)->f32 {
  var q=p;
  var sum=0.;
  var weight=.5;
  for(var i=0;i<min(6,n);i++){
    let value=lcNoise(q);
    sum+=weight*select(value,abs(2.*value-1.),turbulent);
    q*=2.;
    weight*=.5;
  }
  return sum;
}
fn lcFbm(p:vec3f,n:i32)->f32{return lcOctaves(p,n,false);}
fn lcTurbulence(p:vec3f,n:i32)->f32{return lcOctaves(p,n,true);}

// Explicit inverse for the less common mat4 transform (WGSL has no inverse).
fn lcInverse(input:mat4x4f)->mat4x4f {
  let a=input[0].xyz;
  let b=input[1].xyz;
  let c=input[2].xyz;
  let d=input[3].xyz;
  let w=input[0].w;
  let x=input[1].w;
  let y=input[2].w;
  let z=input[3].w;
  let s=cross(a,b);
  let t=cross(c,d);
  let u=a*x-b*w;
  let v=c*z-d*y;
  let det=dot(s,v)+dot(t,u);
  if(abs(det)<1e-20){return input;}
  return transpose(mat4x4f(
    vec4f(cross(b,v)+t*x,-dot(b,t)),
    vec4f(cross(v,a)-t*w,dot(a,t)),
    vec4f(cross(d,u)+s*z,-dot(d,s)),
    vec4f(cross(u,c)-s*y,dot(c,s))))*(1./det);
}
`

// Only lower the fixed instruction vocabulary emitted by compileLucid. The
// validator, ref expansion, type checks and safe custom-expression parser
// stay shared with WebGL. User identifiers never enter generated shader text.
export function lucidWGSL(doc, values) {
  return lowerLucid(compileLucid(doc, values))
}

export function lowerLucid({ glsl, uniforms }) {
  const header = 'vec4 lucidMap(vec3 p){'
  const source = glsl.slice(glsl.indexOf(header) + header.length)
  // If a smooth operation has fewer than two remaining operands, its radius
  // may be the only uniform. WebGPU's auto layout omits an unused binding.
  const names = /\blcU\d+\b/.test(source) ? Object.keys(uniforms) : []
  const lines = source.split('\n')
  let id = 0
  const body = []
  // GLSL has atan(y,x) and Euclidean mod. Hoist operands exactly once so
  // nested modulus expressions can have vector arguments and negative cells.
  function calls(line) {
    const match = /\b(mod|atan)\(/.exec(line)
    if (!match) return line
    const start = match.index + match[0].length
    let i = start,
      nesting = 0,
      comma = -1
    for (; i < line.length; i++) {
      if (line[i] === '(') nesting++
      if (line[i] === ')' && --nesting < 0) break
      if (line[i] === ',' && nesting === 0) comma = i
    }
    const a = calls(line.slice(start, comma < 0 ? i : comma))
    const b = comma < 0 ? '' : calls(line.slice(comma + 1, i))
    let result
    if (match[1] === 'atan') result = b ? 'atan2(' + a + ',' + b + ')' : 'atan(' + a + ')'
    else {
      const x = 'lcA' + id,
        y = 'lcB' + id++
      body.push('let ' + x + '=' + a + '; let ' + y + '=' + b + ';')
      result = '(' + x + '-' + y + '*floor(' + x + '/' + y + '))'
    }
    return line.slice(0, match.index) + result + calls(line.slice(i + 1))
  }
  for (let line of lines) {
    line = calls(
      line
        .replace(/^(float|vec[234]) (lcV\d+)=/, 'var $2=')
        .replace(/\bvec([234])\(/g, 'vec$1f(')
        .replace(/\bint\(/g, 'i32(')
        .replace(/\binverse\(mat4\(/g, 'lcInverse(mat4x4f(')
        .replace(
          /\blcU(\d+)\b/g,
          (name, n) => 'lcParams[' + n + '].' + (Array.isArray(uniforms[name].value) ? 'xyz' : 'x'),
        ),
    )
    const swizzle = /^(lcV\d+)\.(yzw|xy|xz|yz)=(.+);$/.exec(line)
    if (swizzle) {
      const [, q, pair, expr] = swizzle
      if (pair === 'yzw') line = q + '=vec4f(' + q + '.x,' + expr + ');'
      else {
        const temp = 'lcPair' + id++
        const xyz = [...'xyz'].map((c) =>
          pair.includes(c) ? temp + '.' + 'xy'[pair.indexOf(c)] : q + '.' + c,
        )
        line = 'let ' + temp + '=' + expr + '; ' + q + '=vec3f(' + xyz.join(',') + ');'
      }
    }
    body.push(line)
  }
  const params =
    '@group(0) @binding(0) var<uniform> lcParams:array<vec4f,' + Math.max(1, names.length) + '>;'
  const code = [shapes, params, 'fn lucidMap(p:vec3f)->vec4f {', ...body].join('\n')
  return { code, names }
}

// Native WebGPU depth uses [0,1]. Reconstruct in model space so the same
// ray marcher handles perspective, orthographic and parented objects.
const raster = /* wgsl */ `
struct View{
  clip:mat4x4f, inverseClip:mat4x4f, model:mat4x4f, normal:mat4x4f,
  lower:vec4f, upper:vec4f, settings:vec4f, sun:vec4f, fog:vec4f, haze:vec4f,
}
@group(0) @binding(1) var<uniform> scene:View;
struct Vertex{@builtin(position) position:vec4f,@location(0) ndc:vec2f}
struct Surface{@location(0) color:vec4f,@builtin(frag_depth) depth:f32}
@vertex fn screen(@builtin(vertex_index) i:u32)->Vertex{
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
  return Vertex(vec4f(p[i],0.,1.),p[i]);
}
fn srgb(c:vec3f)->vec3f{
  return select(1.055*pow(max(c,vec3f(0.)),vec3f(1./2.4))-.055,12.92*c,c<=vec3f(.0031308));
}
fn tetra(i:i32)->vec3f{
  let probes=array<vec3f,4>(vec3f(1,1,1),vec3f(-1,1,-1),vec3f(-1,-1,1),vec3f(1,-1,-1));
  return probes[clamp(i-1,0,3)];
}
@fragment fn march(input:Vertex)->Surface{
  let nearH=scene.inverseClip*vec4f(input.ndc,${NEAR_Z},1.);
  let farH=scene.inverseClip*vec4f(input.ndc,${FAR_Z},1.);
  let ro=nearH.xyz/nearH.w;
  let span=farH.xyz/max(farH.w,1e-20)-ro;
  let rd=normalize(span);
  let footprint=fwidth(rd);
  let inv=1./select(rd,vec3f(1e-9),abs(rd)<vec3f(1e-9));
  let lo=scene.lower.xyz;
  let hi=scene.upper.xyz;
  let a=(lo-ro)*inv;
  let b=(hi-ro)*inv;
  let first=min(a,b);
  let last=max(a,b);
  var t=max(max(first.x,first.y),max(0.,first.z));
  let end=min(min(last.x,last.y),min(length(span),last.z));
  if(t>end){discard;}
  let radius=scene.lower.w;
  let floorY=scene.upper.w;
  let limit=i32(scene.settings.x);
  let stride=scene.settings.y;
  let fixedEpsilon=scene.settings.z;
  let pip=fixedEpsilon>0.;
  var p=ro;
  var norm=vec3f(0.);
  var albedo=vec3f(0.);
  var eps=radius*.0006;
  var ao=1.;
  var phase=0;
  var ground=false;

  // One call site for the entire expanded graph. Four tetrahedral samples
  // and two outward probes reuse the field evaluated during traversal.
  for(var i=0;i<limit+6;i++){
    if(phase==0 && (t>end || i>=limit)){break;}
    var probe:vec3f;
    let reach=select(.114,.026,phase==5)*radius;
    if(phase==0){
      p=ro+rd*t;
      eps=select(clamp(.00034*t,.000065*radius,.003*radius),fixedEpsilon,pip);
      probe=p;
    }else if(phase<=4){probe=p+tetra(phase)*(eps*.85);}
    else{probe=p+norm*reach;}
    var hit=lucidMap(probe);
    let floorHit=probe.y-floorY<hit.x;
    if(floorHit){hit=vec4f(probe.y-floorY,.065,.103,.155);}
    if(phase==0){
      if(abs(hit.x)>eps){
        t+=max(eps*.5,abs(hit.x)*stride);
        continue;
      }
      albedo=max(vec3f(0.),hit.yzw);
      ground=floorHit;
    }else if(phase<=4){
      norm+=tetra(phase)*hit.x;
      if(phase==4){
        if(length(norm)>.000001*radius){norm=normalize(norm);}
        else{norm=-rd;}
        if(dot(norm,rd)>0.){norm=-norm;}
      }
    }else{ao*=mix(select(.74,.63,phase==5),1.,clamp(hit.x/reach,0.,1.));}
    phase++;
    if(phase==7){break;}
  }
  if(phase!=7){discard;}
  let clip=scene.clip*vec4f(p,1.);
  let n=normalize((scene.normal*vec4f(norm,0.)).xyz);
  let viewDir=normalize((scene.model*vec4f(-rd,0.)).xyz);
  let key=scene.sun.xyz;
  // A globe world's sky (sun-sky.js lightAt): haze.z the sky light's weight, haze.w the sun's; 1 and 1 elsewhere.
  let skyLit=scene.haze.z>0.;
  let amb=select(1.,scene.haze.z,skyLit);
  let keyGain=select(1.,scene.haze.w,skyLit);
  let edge=normalize(vec3f(.64,.69,-.72));
  let keyLight=clamp(.07*amb+.93*keyGain*dot(n,key),0.,1.);
  let rim=pow(1.-clamp(dot(n,viewDir),0.,1.),3.);
  let sky=mix(vec3f(.14,.106,.144),vec3f(.42,.52,.68),n.y*.5+.5)*amb;
  let shine=pow(max(0.,dot(n,normalize(viewDir+key))),46.);
  let kicker=pow(max(0.,dot(n,normalize(viewDir+edge))),26.);
  var rgb=albedo*(sky+keyLight*vec3f(1.07,.945,.82)+vec3f(.3,.51,.66)*amb*max(0.,dot(n,edge)));
  rgb+=.17*shine*keyLight+vec3f(.54,.83,1.)*amb*(kicker*.39+.32*rim);
  rgb=rgb*ao+max(vec3f(0.),albedo-1.)*.52;
  if(ground){
    let st=p.xz*4./radius;
    let width=(footprint.xz+abs(rd.xz)*footprint.y/max(abs(rd.y),.00001))*t*4./radius;
    let bars=abs(fract(st-.5)-.5)/max(width,vec2f(.0001));
    let grid=1.-smoothstep(0.,1.,min(bars.x,bars.y));
    rgb=albedo*(.66+.42*grid)*ao;
  }
  let high=max(rgb-.58,vec3f(0.));
  rgb=min(rgb,vec3f(.58))+.42*(1.-exp(-high/.42));
  let mist=smoothstep(2.5,11.5,length(p-.5*(hi+lo))/radius);
  rgb=mix(rgb,vec3f(.066,.113,.165)*amb,mist);
  if(pip){
    let ambient=scene.sun.w;
    let glow=scene.settings.w;
    let hemi=mix(vec3f(.52,.43,.43),vec3f(.94,1.,1.14),n.y*.5+.5);
    let lit=max(dot(n,key),0.)*keyGain;
    rgb=albedo*(glow+ambient*hemi+lit*vec3f(1.18,1.08,.94));
    rgb=(rgb+shine*lit*.36+rim*.16*hemi)*ao;
  }
  let depth=length((scene.model*vec4f(rd*t,0.)).xyz);
  var fog=0.;
  if(scene.fog.w>0.){fog=1.-exp(-pow(depth*scene.fog.w,2.));}
  else if(scene.haze.y>scene.haze.x){fog=smoothstep(scene.haze.x,scene.haze.y,depth);}
  return Surface(vec4f(sceneOut(mix(srgb(rgb),srgb(scene.fog.rgb),fog)),1.),clip.z/clip.w);
}
`

// Pip and portable SDF layers use the packed graph compiler. Reuse its native
// field function and the running solver's packed buffer, including bound edits.
function program(mesh) {
  if (mesh.lucidField) return lowerLucid(mesh.lucidField)
  if (mesh.lucidDocument) return lucidWGSL(mesh.lucidDocument, mesh.lucidState.values)
  const { code } = createFieldWGSL(mesh.toGraph())
  return { code: code + '\nfn lucidMap(p:vec3f)->vec4f{return field(p).wxyz;}' }
}

// The cover of a field's box (state: clip at 0, lower at 64, upper at 68, the box in the mesh's space) in a
// width x height target: 0 outside the view (all eight corners beyond one side plane, or behind the eye),
// 2 in front of the eye (rect: x, y, w, h of its screen rectangle, 2 pixels of margin), 1 otherwise (the
// box crosses the eye plane: the whole target). Without a size, 1 unless outside.
const corner = new Float64Array(32)
export function boxCover(state, width, height, rect) {
  let left = 0,
    right = 0,
    below = 0,
    above = 0,
    behind = 0
  for (let i = 0; i < 8; i++) {
    const x = state[i & 1 ? 68 : 64],
      y = state[i & 2 ? 69 : 65],
      z = state[i & 4 ? 70 : 66]
    const cx = state[0] * x + state[4] * y + state[8] * z + state[12]
    const cy = state[1] * x + state[5] * y + state[9] * z + state[13]
    const cw = state[3] * x + state[7] * y + state[11] * z + state[15]
    corner[i * 4] = cx
    corner[i * 4 + 1] = cy
    corner[i * 4 + 3] = cw
    if (cx < -cw) left++
    if (cx > cw) right++
    if (cy < -cw) below++
    if (cy > cw) above++
    if (cw <= 0) behind++
  }
  if (left === 8 || right === 8 || below === 8 || above === 8 || behind === 8) return 0
  if (behind || !(width > 0 && height > 0)) return 1
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity
  for (let i = 0; i < 8; i++) {
    const w = corner[i * 4 + 3]
    const nx = corner[i * 4] / w,
      ny = corner[i * 4 + 1] / w
    if (nx < x0) x0 = nx
    if (nx > x1) x1 = nx
    if (ny < y0) y0 = ny
    if (ny > y1) y1 = ny
  }
  if (!(Number.isFinite(x0) && Number.isFinite(x1) && Number.isFinite(y0) && Number.isFinite(y1))) return 1
  // NDC y up, framebuffer y down
  const px0 = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * width) - 2)
  const px1 = Math.min(width, Math.ceil((x1 * 0.5 + 0.5) * width) + 2)
  const py0 = Math.max(0, Math.floor((0.5 - y1 * 0.5) * height) - 2)
  const py1 = Math.min(height, Math.ceil((0.5 - y0 * 0.5) * height) + 2)
  if (px1 <= px0 || py1 <= py0) return 0
  rect[0] = px0
  rect[1] = py0
  rect[2] = px1 - px0
  rect[3] = py1 - py0
  return 2
}

export function createLucidGPU(device, format, depthFormat = DEPTH_FORMAT) {
  const entries = new Map()
  const place = new Vector3()
  const clip = new Matrix4()
  const inv = new Matrix4()
  const rect = [0, 0, 0, 0]
  // drawn: fields drawn; culled: box outside the view; scissored: drawn inside the box's screen rectangle
  const stats = { drawn: 0, culled: 0, scissored: 0 }
  const makeBuffer = (data) =>
    device.createBuffer({
      label: 'Lucid live state',
      size: data.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  function build(mesh) {
    const { code, names } = program(mesh)
    const u = mesh.material.uniforms
    const data = names ? new Float32Array(names.length * 4) : u.fields.value
    const module = device.createShaderModule({ label: 'Lucid · ' + mesh.name, code: code + raster + sceneOutputWGSL(isHdrFormat(format)) })
    const pipe = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'screen' },
      fragment: { module, entryPoint: 'march', targets: [{ format }] },
      depthStencil: { format: depthFormat, depthCompare: depthCompare('less'), depthWriteEnabled: true },
    })
    const state = new Float32Array(88)
    const viewBuffer = makeBuffer(state)
    const params = data.length ? makeBuffer(data) : null
    const bindings = [{ binding: 1, resource: { buffer: viewBuffer } }]
    if (params) bindings.push({ binding: 0, resource: { buffer: params } })
    const group = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: bindings })
    function dispose() {
      mesh.material.removeEventListener('dispose', dispose)
      entries.delete(mesh)
      params?.destroy()
      viewBuffer.destroy()
    }
    mesh.material.addEventListener('dispose', dispose)
    return {
      field: mesh.lucidField,
      dispose,
      draw(pass, vp, fog, light, width, height) {
        mesh.updateWorldMatrix(true, false)
        const model = mesh.matrixWorld
        clip.multiplyMatrices(vp, model).toArray(state)
        inv.copy(clip).invert().toArray(state, 16)
        model.toArray(state, 32)
        inv.copy(model).invert().transpose().toArray(state, 48)
        if (names) {
          u.lcLower.value.toArray(state, 64)
          u.lcUpper.value.toArray(state, 68)
          state[67] = u.lcRadius.value
          state[71] = u.lcFloor.value
          state[72] = u.lcLimit.value
          state[73] = u.lcStride.value
          const norm = Math.hypot(0.52, 0.87, 0.56)
          state[76] = -0.52 / norm
          state[77] = 0.87 / norm
          state[78] = 0.56 / norm
          for (let i = 0; i < names.length; i++) {
            const x = u[names[i]].value
            if (Array.isArray(x)) data.set(x, i * 4)
            else data[i * 4] = x
          }
        } else {
          u.lower.value.toArray(state, 64)
          u.upper.value.toArray(state, 68)
          state[67] = u.lower.value.distanceTo(u.upper.value) * 0.5
          state[71] = -1e19
          state[72] = u.steps.value
          state[73] = 1
          state[74] = u.epsilon.value
          state[75] = u.glow.value
          u.sun.value.toArray(state, 76)
          state[79] = u.ambient.value
        }
        // A globe world: the meshes' sun and its light at this field (sun-sky.js lightAt).
        if (light) {
          state.set(light.sun, 76)
          if (!names) state[79] = u.ambient.value * light.ambient
          state[86] = light.ambient
          state[87] = light.key
        } else state[86] = state[87] = 0
        fog?.color.toArray(state, 80)
        state[83] = fog?.density ?? 0
        state[84] = fog?.near ?? 0
        state[85] = fog?.far ?? 0
        // The fragment shader discards every ray that misses the field's box: a box outside the view is not
        // drawn, and a box in front of the eye is drawn in its screen rectangle only. Same image, fewer fragments.
        const cover = boxCover(state, width, height, rect)
        if (cover === 0) {
          stats.culled++
          return
        }
        device.queue.writeBuffer(viewBuffer, 0, state)
        if (params) device.queue.writeBuffer(params, 0, data)
        pass.setPipeline(pipe)
        pass.setBindGroup(0, group)
        if (cover === 2) pass.setScissorRect(rect[0], rect[1], rect[2], rect[3])
        pass.draw(3)
        if (cover === 2) {
          pass.setScissorRect(0, 0, width, height)
          stats.scissored++
        }
        stats.drawn++
      },
    }
  }
  return {
    draw(pass, world, view) {
      world.scene.traverseVisible((mesh) => {
        if (!mesh.isMesh || mesh.program || !mesh.material.visible) return
        if (!mesh.lucidDocument && !(mesh.distanceLocal && mesh.toGraph)) return
        let entry = entries.get(mesh)
        if (!entry || entry.field !== mesh.lucidField) {
          entry?.dispose()
          entry = build(mesh)
          entries.set(mesh, entry)
        }
        const light = world.globe ? lightAt(world.globe, world.sky, place.setFromMatrixPosition(mesh.matrixWorld)) : null
        entry.draw(pass, view.vp, world.scene.fog, light, view.width, view.height)
      })
    },
    stats,
    dispose() {
      for (const entry of entries.values()) entry.dispose()
    },
  }
}
