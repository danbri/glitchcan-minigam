import"./three.module-CwhKuCZI.js";import{a as _,c as E}from"./sdf-graph-CEaX5TM3.js";import{D as P,d as B,N as H,F as R}from"./depth-BBJ8Gq3n.js";import{l as U}from"./sun-sky-Bu9EHR3N.js";import{V,a as F}from"./three.core-_ihabr3U.js";function X({tier:r="desktop",displayFormat:s="bgra8unorm",features:o=null}={}){return r==="quest"?{hdr:!1,format:s,bytes:4,why:"quest tier: 8-bit target, highlights clip; the finish grades only"}:!!o?.has?.("rg11b10ufloat-renderable")?{hdr:!0,format:"rg11b10ufloat",bytes:4,why:"float target, 32 bits a pixel (rg11b10ufloat-renderable)"}:{hdr:!0,format:"rgba16float",bytes:8,why:"float target, 64 bits a pixel (no rg11b10ufloat-renderable)"}}const D=`
fn sceneEncode(x: vec3f) -> vec3f {
  let c = max(x, vec3f(0.0));
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}
fn sceneDecode(x: vec3f) -> vec3f {
  let c = max(x, vec3f(0.0));
  return select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045));
}`;function C(r){return r?D+`
// Linear light in a float target. 60000 keeps a float16 or 11-bit float finite.
fn sceneOutLinear(x: vec3f) -> vec3f { return clamp(x, vec3f(0.0), vec3f(60000.0)); }
fn sceneOut(d: vec3f) -> vec3f { return sceneOutLinear(sceneDecode(d)); }
fn sceneLinear(t: vec3f) -> vec3f { return t; }
fn sceneDisplay(t: vec3f) -> vec3f { return sceneEncode(t); }
`:D+`
// Display levels in the 8-bit target (the store clips at 1).
fn sceneOutLinear(x: vec3f) -> vec3f { return sceneEncode(x); }
fn sceneOut(d: vec3f) -> vec3f { return d; }
fn sceneLinear(t: vec3f) -> vec3f { return sceneDecode(t); }
fn sceneDisplay(t: vec3f) -> vec3f { return t; }
`}const $=r=>/float/.test(String(r));function W(r,{group:s=0,binding:o=0}={}){if(![s,o].every(u=>Number.isSafeInteger(u)&&u>=0))throw new RangeError("Expected nonnegative integer group and binding");const f=_(r),m=`
    @group(${s}) @binding(${o})
    var<uniform> fields: array<vec4f, ${f.data.length/4}>;

    fn localPoint(p: vec3f, t: vec4f, q: vec4f) -> vec3f {
      let v = (p - t.xyz) / t.w;
      return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
    }
    fn sd_sphere(p: vec3f, s: vec4f) -> f32 { return length(p) - s.x; }
    fn sd_ellipsoid(p: vec3f, s: vec4f) -> f32 {
      return (length(p / s.xyz) - 1.0) * s.w;
    }
    fn sd_box(p: vec3f, s: vec4f) -> f32 {
      let d = abs(p) - s.xyz + vec3f(s.w);
      return length(max(d, vec3f(0))) + min(max(d.x, max(d.y, d.z)), 0.0) - s.w;
    }
    fn sd_torus(p: vec3f, s: vec4f) -> f32 {
      return length(vec2f(length(p.xz) - s.x, p.y)) - s.y;
    }
    fn sd_capsule(p: vec3f, s: vec4f) -> f32 {
      let y = p.y - clamp(p.y, -s.y, s.y);
      return length(vec3f(p.x, y, p.z)) - s.x;
    }
    fn sd_cylinder(p: vec3f, s: vec4f) -> f32 {
      let d = vec2f(length(p.xz), abs(p.y)) - s.xy;
      return length(max(d, vec2f(0))) + min(max(d.x, d.y), 0.0);
    }
    fn op_union(a: vec4f, b: vec4f) -> vec4f { return select(b, a, a.w < b.w); }
    fn op_intersect(a: vec4f, b: vec4f) -> vec4f { return select(b, a, a.w > b.w); }
    fn op_subtract(a: vec4f, b: vec4f) -> vec4f {
      return vec4f(a.rgb, max(a.w, -b.w));
    }
    fn op_smoothUnion(a: vec4f, b: vec4f, k: f32) -> vec4f {
      let h = clamp(0.5 + 0.5 * (b.w - a.w) / k, 0.0, 1.0);
      let value = mix(b, a, h);
      return vec4f(value.rgb, value.w - k * h * (1.0 - h));
    }

    // Return linear RGB and the signed distance in model units.
    fn field(p: vec3f) -> vec4f { return ${f.expression}; }

    fn fieldNormal(p: vec3f, epsilon: f32) -> vec3f {
      let d = vec2f(epsilon, -epsilon);
      let n = d.xxx * field(p+d.xxx).w + d.yxy * field(p+d.yxy).w
            + d.yyx * field(p+d.yyx).w + d.xyy * field(p+d.xyy).w;
      return n / max(length(n), 1e-30);
    }

    // Supply a unit direction and a nonnegative ray interval.
    fn traceField(origin: vec3f, direction: vec3f, tMin: f32, tMax: f32,
                  epsilon: f32, steps: u32) -> vec4f {
      var t = tMin;
      for (var i = 0u; i < steps && t <= tMax; i++) {
        let value = field(origin + t * direction);
        if (abs(value.w) < epsilon) { return vec4f(value.rgb, t); }
        t += abs(value.w);
      }
      return vec4f(0, 0, 0, -1);
    }
  `;return{...f,code:m}}const I=`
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
`;function N(r,s){return G(E(r,s))}function G({glsl:r,uniforms:s}){const o="vec4 lucidMap(vec3 p){",f=r.slice(r.indexOf(o)+o.length),m=/\blcU\d+\b/.test(f)?Object.keys(s):[],u=f.split(`
`);let b=0;const y=[];function g(n){const t=/\b(mod|atan)\(/.exec(n);if(!t)return n;const a=t.index+t[0].length;let c=a,v=0,e=-1;for(;c<n.length&&(n[c]==="("&&v++,!(n[c]===")"&&--v<0));c++)n[c]===","&&v===0&&(e=c);const p=g(n.slice(a,e<0?c:e)),i=e<0?"":g(n.slice(e+1,c));let h;if(t[1]==="atan")h=i?"atan2("+p+","+i+")":"atan("+p+")";else{const w="lcA"+b,x="lcB"+b++;y.push("let "+w+"="+p+"; let "+x+"="+i+";"),h="("+w+"-"+x+"*floor("+w+"/"+x+"))"}return n.slice(0,t.index)+h+g(n.slice(c+1))}for(let n of u){n=g(n.replace(/^(float|vec[234]) (lcV\d+)=/,"var $2=").replace(/\bvec([234])\(/g,"vec$1f(").replace(/\bint\(/g,"i32(").replace(/\binverse\(mat4\(/g,"lcInverse(mat4x4f(").replace(/\blcU(\d+)\b/g,(a,c)=>"lcParams["+c+"]."+(Array.isArray(s[a].value)?"xyz":"x")));const t=/^(lcV\d+)\.(yzw|xy|xz|yz)=(.+);$/.exec(n);if(t){const[,a,c,v]=t;if(c==="yzw")n=a+"=vec4f("+a+".x,"+v+");";else{const e="lcPair"+b++,p=[..."xyz"].map(i=>c.includes(i)?e+"."+"xy"[c.indexOf(i)]:a+"."+i);n="let "+e+"="+v+"; "+a+"=vec3f("+p.join(",")+");"}}y.push(n)}const l="@group(0) @binding(0) var<uniform> lcParams:array<vec4f,"+Math.max(1,m.length)+">;";return{code:[I,l,"fn lucidMap(p:vec3f)->vec4f {",...y].join(`
`),names:m}}const T=`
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
  let nearH=scene.inverseClip*vec4f(input.ndc,${H},1.);
  let farH=scene.inverseClip*vec4f(input.ndc,${R},1.);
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
`;function j(r){if(r.lucidField)return G(r.lucidField);if(r.lucidDocument)return N(r.lucidDocument,r.lucidState.values);const{code:s}=W(r.toGraph());return{code:s+`
fn lucidMap(p:vec3f)->vec4f{return field(p).wxyz;}`}}function ee(r,s,o=P){const f=new Map,m=new V,u=new F,b=new F,y=l=>r.createBuffer({label:"Lucid live state",size:l.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});function g(l){const{code:d,names:n}=j(l),t=l.material.uniforms,a=n?new Float32Array(n.length*4):t.fields.value,c=r.createShaderModule({label:"Lucid · "+l.name,code:d+T+C($(s))}),v=r.createRenderPipeline({layout:"auto",vertex:{module:c,entryPoint:"screen"},fragment:{module:c,entryPoint:"march",targets:[{format:s}]},depthStencil:{format:o,depthCompare:B("less"),depthWriteEnabled:!0}}),e=new Float32Array(88),p=y(e),i=a.length?y(a):null,h=[{binding:1,resource:{buffer:p}}];i&&h.push({binding:0,resource:{buffer:i}});const w=r.createBindGroup({layout:v.getBindGroupLayout(0),entries:h});function x(){l.material.removeEventListener("dispose",x),f.delete(l),i?.destroy(),p.destroy()}return l.material.addEventListener("dispose",x),{field:l.lucidField,dispose:x,draw(L,O,q,z){l.updateWorldMatrix(!0,!1);const A=l.matrixWorld;if(u.multiplyMatrices(O,A).toArray(e),b.copy(u).invert().toArray(e,16),A.toArray(e,32),b.copy(A).invert().transpose().toArray(e,48),n){t.lcLower.value.toArray(e,64),t.lcUpper.value.toArray(e,68),e[67]=t.lcRadius.value,e[71]=t.lcFloor.value,e[72]=t.lcLimit.value,e[73]=t.lcStride.value;const S=Math.hypot(.52,.87,.56);e[76]=-.52/S,e[77]=.87/S,e[78]=.56/S;for(let k=0;k<n.length;k++){const M=t[n[k]].value;Array.isArray(M)?a.set(M,k*4):a[k*4]=M}}else t.lower.value.toArray(e,64),t.upper.value.toArray(e,68),e[67]=t.lower.value.distanceTo(t.upper.value)*.5,e[71]=-1e19,e[72]=t.steps.value,e[73]=1,e[74]=t.epsilon.value,e[75]=t.glow.value,t.sun.value.toArray(e,76),e[79]=t.ambient.value;z?(e.set(z.sun,76),n||(e[79]=t.ambient.value*z.ambient),e[86]=z.ambient,e[87]=z.key):e[86]=e[87]=0,q?.color.toArray(e,80),e[83]=q?.density??0,e[84]=q?.near??0,e[85]=q?.far??0,r.queue.writeBuffer(p,0,e),i&&r.queue.writeBuffer(i,0,a),L.setPipeline(v),L.setBindGroup(0,w),L.draw(3)}}}return{draw(l,d,n){d.scene.traverseVisible(t=>{if(!t.isMesh||t.program||!t.material.visible||!t.lucidDocument&&!(t.distanceLocal&&t.toGraph))return;let a=f.get(t);(!a||a.field!==t.lucidField)&&(a?.dispose(),a=g(t),f.set(t,a));const c=d.globe?U(d.globe,d.sky,m.setFromMatrixPosition(t.matrixWorld)):null;a.draw(l,n.vp,d.scene.fog,c)})},dispose(){for(const l of f.values())l.dispose()}}}export{X as a,W as b,ee as c,$ as i,G as l,C as s};
