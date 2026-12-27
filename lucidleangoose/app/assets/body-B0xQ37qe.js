import{d as ue,l as pe,D as me,N as re,e as G,A as ae,C as de}from"./ana-CQffwTPG.js";import{p as te}from"./planet-light-B7o2ak0a.js";import"./preload-helper-PPVm8Dsz.js";import"./three.module-B_kofrnT.js";import"./three.core-D198Xm33.js";import"./index-iIXFQ9KQ.js";import"./depth-BBJ8Gq3n.js";import"./resolution-CQyVD8pt.js";import"./field-program-CirZij7n.js";import"./field-sample-DDuuYsxO.js";import"./gpu-lucid-B4qYY5ST.js";import"./sdf-graph-CnAD5U-P.js";import"./sun-sky-Bu9EHR3N.js";import"./time-systems--2YZBOoV.js";import"./governor-CuwHxYLv.js";import"./ab-toggles-CkDpG-It.js";import"./rook-flight-DpIVVRm6.js";import"./nature-uY2sBdKR.js";import"./emissive-CshOxSaQ.js";import"./gpu-facade-_DJ84jsO.js";import"./night-windows-BvaJx4Dz.js";import"./drift-cells-CL-5i7N-.js";import"./mirror-portal-tLS5sLoI.js";import"./SimplexNoise-CP3rPkJS.js";import"./field-character-iOzhfqBT.js";import"./field-fleet-8E3vkoV-.js";import"./draw-count-dc8FI4_C.js";import"./scalar-scrub-B3OguQgs.js";import"./sources-BUVQtT9X.js";import"./rook-duel-DImWkjyo.js";import"./webmcp-world-BFgViXzv.js";import"./nature-forms-PPY1F1H4.js";import"./sdf-mesh-TuAByITN.js";import"./bake-plan-DkwQ493b.js";import"./flight-run-BzAmo2EV.js";import"./cameras-DbnbNqTh.js";import"./story-vars-C1cVTXfq.js";import"./titan-places-DPtxavbX.js";import"./story-world-D4KQmDVv.js";import"./earth-mirror-NCsI3mEg.js";import"./patrol-route-Dee29bvC.js";import"./agent-control-BtnSSKEd.js";import"./wind-CDM5LLO-.js";import"./anatomy-xray-Dv8T7tyN.js";import"./implicit-dUj-LNzl.js";import"./gateway-DgY17IAj.js";import"./world-DWU1biI7.js";import"./GLTFLoader-DEBskuD6.js";import"./lucid-CR34ZW1h.js";import"./splats-DN1oAKCW.js";import"./splat-formats-Cgr8y_l7.js";import"./physics-XCf0uHwG.js";import"./hand-frames-xX9AfoFr.js";import"./apple-BzBXhVGE.js";const ye=""+new URL("assets/flesh-BeM-wrv6.wasm",document.baseURI).href,K=Object.freeze([["clothes","Clothes"],["skin","Skin"],["fat","Fat"],["muscle","Muscles"],["bone","Bones, discs and tendons"]]),Y={muscle:2},ne=/iliotibial|linea alba|inguinal/;function ie(n){const t=new DataView(n);if(t.getUint32(0)!==1279740977)throw Error("Not a layer file");const i=t.getUint32(4,!0),c=JSON.parse(new TextDecoder().decode(new Uint8Array(n,8,i))),y={i1:Int8Array,u1:Uint8Array,i2:Int16Array,u2:Uint16Array,u4:Uint32Array},s={};for(const[u,[m,h,f]]of Object.entries(c.arrays))s[u]=new y[f](n,8+i+m,h);return{...c,arrays:s}}const C=n=>Float32Array.from(n,t=>t*1e-4),se=()=>Object.fromEntries(K.map(([n])=>[n,1]));function he(n){const t=Math.min(K.length-1,Math.max(0,Math.round(n)||0));return Object.fromEntries(K.map(([i],c)=>[i,c<t?0:1]))}function we(n){const{clothes:t,skin:i,fat:c,muscle:y,bone:s}={...se(),...n},u=Math.max(i,c),m=i>=1,h=m||c>=1;return{clothes:t,skin:i,underwear:u,fat:m?0:c,muscle:h?0:y,bone:h?0:s,head:u,hands:u}}function fe(n){const t=n.arrays,i=C(t["part.p"]),c=n.parts.filter(o=>o.k===Y.muscle);function y(o){const A=[],E=[],M=[],U=[],S=[],b=[],B=[];let v=0;for(const a of n.parts){if(!o(a))continue;const[x,O]=a.v,[P,N]=a.t,W=c.indexOf(a);for(const R of a.n.includes("@")?[0,1]:[0]){const F=R?-1:1,L=a.l?ue(a.l,R):-1;for(let l=x;l<x+O;l++){A.push(i[3*l],i[3*l+1],F*i[3*l+2]),E.push(t["part.n"][3*l],t["part.n"][3*l+1],F*t["part.n"][3*l+2]);for(let g=0;g<4;g++){const j=t["part.b"][4*l+g];M.push(L>=0?g?0:L:R?n.mirror[j]:j),U.push(L>=0?g?0:255:t["part.w"][4*l+g])}S.push(W<0?a.k:2*W+R),a.a&&b.push(a.a[0],a.a[1],F*a.a[2])}for(let l=P;l<P+N;l+=3)B.push(...[0,R?2:1,R?1:2].map(g=>t["part.i"][l+g]-x+v));v+=O}}return{position:new Float32Array(A),normal:new Int8Array(E),bones:new Uint8Array(M),weights:new Uint8Array(U),part:new Uint16Array(S),fibre:new Float32Array(b),index:new Uint32Array(B)}}const s=C(t["skin.p"]),u=t["skin.n"],m={normal:u,bones:t["skin.b"],weights:t["skin.w"]},h=s.slice(),f=C(t["wear.f"]),p=t["skin.i"],I=[];for(let o=0;o<h.length;o++)h[o]-=.0018*u[o]/127;for(let o=0;o<p.length;o+=3)Math.max(f[p[o]],f[p[o+1]],f[p[o+2]])>-.03&&I.push(p[o],p[o+1],p[o+2]);return{skin:{...m,position:s,index:p,thickness:C(t["skin.fat"])},underwear:{...m,position:C(t["wear.p"]),arm:Float32Array.from(t["wear.a"],o=>o/255),index:new Uint16Array(I)},fat:{...m,position:h,index:p},muscle:y(o=>o.k===Y.muscle),sheet:y(o=>ne.test(o.n)),bone:y(o=>o.k!==Y.muscle&&!ne.test(o.n))}}function be(n){return n.parts.filter(t=>t.k===Y.muscle).flatMap(t=>["right","left"].map(i=>({name:t.n.replace("@",i),volume:t.vol,axis:t.a,drive:i==="right"?t.r:t.f})))}function ve(n,t,i=new Float32Array(n.length)){return n.forEach((c,y)=>{if(!c.drive.length){i[y]=-1;return}let s=0;for(const[u,m]of c.drive)s+=m*t[u];i[y]=Math.min(1,Math.max(0,s))}),i}const xe={skin:0,underwear:1,fat:2,muscle:3,sheet:4,bone:4},oe=`
struct Row{ a:vec4f, b:vec4f, c:vec4f }
struct Part{ kind:f32, clear:f32, tissue:f32, spare:f32 }
@group(1) @binding(0) var<storage,read> bones:array<Row>;
@group(1) @binding(1) var<uniform> part:Part;
@group(1) @binding(2) var<storage,read> moved:array<vec4f>;
@group(1) @binding(3) var<storage,read> work:array<f32>;
struct Point{
 @location(0) p:vec3f, @location(1) n:vec4f, @location(2) bone:vec4u, @location(3) weight:vec4f,
 @location(4) extra:vec4f, @location(5) node:vec4u, @location(6) share:vec4f
}
struct Lit{
 @builtin(position) pos:vec4f, @location(0) world:vec3f, @location(1) n:vec3f, @location(2) rest:vec3f,
 @location(3) extra:vec4f, @location(4) @interpolate(flat) id:u32
}
fn layerOf(kind:f32,part:f32)->u32{
 if(kind<.5){return ${G.skin};} if(kind<1.5){return ${G.underwear};} if(kind<2.5){return ${G.fat};} if(kind<3.5){return ${G.muscles};}
 if(part<.5){return ${G.bones};} return select(${G.joints},${G.sinew},part<1.5);
}
fn turn(v:Point)->Row{
 var m=Row(vec4f(0.),vec4f(0.),vec4f(0.));
 for(var i=0u;i<4u;i++){let r=bones[v.bone[i]];let w=v.weight[i];m.a+=w*r.a;m.b+=w*r.b;m.c+=w*r.c;}
 return m;
}
fn carry(m:Row,p:vec4f)->vec3f{return vec3f(dot(m.a,p),dot(m.b,p),dot(m.c,p));}
fn place(v:Point,m:Row)->vec3f{
 var p=carry(m,vec4f(v.p,1.));
 // How far the soft tissue is from the place that the bones alone give.
 if(part.tissue>.5){for(var i=0u;i<4u;i++){p+=v.share[i]*moved[v.node[i]].xyz;}}
 return p;
}
@vertex fn shadowOf(v:Point)->@builtin(position) vec4f{return shadowPoint(place(v,turn(v)));}
@vertex fn body(v:Point)->Lit{
 let m=turn(v);let p=lifted(place(v,m),carry(m,vec4f(v.n.xyz,0.)),layerOf(part.kind,v.extra.x));
 return Lit(behind(project(p-F.eye.xyz)),p,carry(m,vec4f(v.n.xyz,0.)),v.p,v.extra,u32(v.extra.x+.5));
}
fn h31(q:vec3f)->f32{let p=fract(q*.3183099+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
fn grain(x:vec3f)->f32{
 let i=floor(x);var f=fract(x);f=f*f*(3.-2.*f);let e=vec2f(0.,1.);
 return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),
            mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z);
}
// Metres inside the hem of the underwear: a sports top with wide straps, and briefs. Rest pose. Also in scripts/layers/pack.py.
fn hem(p:vec3f)->f32{
 let z=abs(p.z);let y=p.y;
 let neck=1.335-.030*(1.-smoothstep(.02,.075,z));
 let hole=select(.05,.150-.030*smoothstep(1.27,1.34,y)-z,y>1.262);
 let strap=min(min(.026-abs(z-.082),y-1.28),1.47-y);
 let top=max(min(min(y-1.115,neck-y),hole),strap);
 let leg=.868+.115*smoothstep(.035,.165,z)+select(-.022,.012,p.x>0.);
 return max(top,min(min(1.005-y,y-leg),.05));
}
@fragment fn paint(f:Lit)->Painted{
 let v=normalize(F.eye.xyz-f.world);let r=f.rest;let k=part.kind;
 var n=normalize(f.n);if(dot(n,v)<0.){n=-n;}
 var colour=vec3f(.36,.205,.15)*(1.+.10*(grain(r*60.)-.5)+.07*(grain(r*700.)-.5));var rough=.55;
 if(k>.5&&k<1.5){
  let inside=min(hem(r),.3*(.38-f.extra.x));if(inside<0.){discard;}
  colour=vec3f(.075,.115,.14)*(.92+.16*grain(r*900.))*select(1.,.72,inside<.007);rough=.92;
 }else if(k>1.5&&k<2.5){colour=vec3f(.80,.58,.25)*(.82+.28*grain(r*260.));rough=.45;}
 else if(k>2.5&&k<3.5){
  let on=work[min(f.id,arrayLength(&work)-1u)];let d=f.extra.yzw;let across=r-d*dot(r,d)*.985;
  let fibre=grain(across*900.)*.6+grain(across*420.)*.4;
  // Grey brown: the solver has no drive for this muscle.
  colour=select(mix(vec3f(.36,.095,.075),vec3f(.86,.20,.07),pow(sat(on),.7)),vec3f(.30,.21,.19),on<0.)*(.72+.5*fibre);
 }else if(k>3.5){
  colour=select(select(vec3f(.42,.55,.60),vec3f(.80,.80,.74),f.extra.x<1.5),vec3f(.80,.71,.55),f.extra.x<.5)*(.90+.16*grain(r*180.));rough=.62;
 }
 var o=give(standard(colour,n,v,rough,f.world,f.pos.xy),layerOf(k,f.extra.x),f.world-F.eye.xyz,n,f.rest,f.pos.xy); o.c.a=part.clear; return o;
}
`;async function ge({device:n,format:t,asset:i,buffer:c,joints:y,light:s,bones:u,tissue:m=null,samples:h=4}){const f=GPUBufferUsage,p=ie(c),I=fe(p),o=be(p),A=pe(p.rest,y),E=n.createShaderModule({label:"Body layers",code:s.wgsl+(/fn project\(/.test(s.wgsl)?"":te)+me+oe}),M=(await E.getCompilationInfo()).messages.find(r=>r.type==="error");if(M)throw Error("Body layers "+M.lineNum+" "+M.message);const U=["float32x3","snorm8x4","uint8x4","unorm8x4","float32x4","uint16x4","unorm8x4"],S=[12,4,4,4,16,8,4],b=U.map((r,e)=>({arrayStride:S[e],attributes:[{shaderLocation:e,format:r,offset:0}]})),{VERTEX:B,FRAGMENT:v}=GPUShaderStage,a={type:"read-only-storage"},x=n.createBindGroupLayout({entries:[{binding:0,visibility:B,buffer:a},{binding:1,visibility:B|v,buffer:{type:"uniform"}},{binding:2,visibility:B,buffer:a},{binding:3,visibility:v,buffer:a}]}),O={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},P=(r,e)=>n.createRenderPipelineAsync({label:"Body layers",layout:n.createPipelineLayout({bindGroupLayouts:[r?s.shadowLayout??s.layout:s.layout,x]}),vertex:{module:E,entryPoint:r?"shadowOf":"body",buffers:b},...!r&&{fragment:{module:E,entryPoint:"paint",targets:[{format:t,...e&&{blend:O}}]},multisample:{count:h}},primitive:{cullMode:e?"back":"none"},depthStencil:{format:"depth32float",depthWriteEnabled:!e,depthCompare:r?"less":"greater",...r&&{depthBias:1,depthBiasSlopeScale:1.25}}}),[N,W,R]=await Promise.all([P(!0),P(!1),P(!1,!0)]);let F=null,L=null;const l=new Float32Array(o.length).fill(-1),g=i("Body layers · work",l,f.STORAGE|f.COPY_DST),j=i("Body layers · tissue",new Float32Array(4*Math.max(1,m?.nodes??0)),f.STORAGE|f.COPY_DST),z=Object.entries(I).map(([r,e])=>{const w=e.position.length/3,k=new Float32Array(4*w),V=new Int8Array(4*w),X=m?.bind?.[r];for(let d=0;d<w;d++)V.set(e.normal.subarray(3*d,3*d+3),4*d),k[4*d]=e.arm?e.arm[d]:e.part?e.part[d]:0,e.fibre?.length&&k.set(e.fibre.subarray(3*d,3*d+3),4*d+1);const le=[e.position,V,e.bones,e.weights,k,X?.node??new Uint16Array(4*w),X?.share??new Uint8Array(4*w)],Q=Uint32Array.from(e.index),Z=new Float32Array([xe[r],1,X?1:0,0]),ee=i("Body layers · part",Z,f.UNIFORM|f.COPY_DST),ce=n.createBindGroup({layout:x,entries:[u,ee,j,g].map((d,H)=>({binding:H,resource:{buffer:d}}))});return{name:r,part:Z,uniform:ee,group:ce,count:Q.length,index:i("Body layers · "+r,Q,f.INDEX),vertices:le.map((d,H)=>i(`Body layers · ${r} ${H}`,d,f.VERTEX))}}),J=["bone","sheet","muscle","fat","skin","underwear"];z.sort((r,e)=>J.indexOf(r.name)-J.indexOf(e.name));let T=se(),_;function $(r){T={...T,...r},_=we(T);for(const e of z)e.part[1]=_[e.name==="sheet"?"muscle":e.name],n.queue.writeBuffer(e.uniform,0,e.part)}$({});const D=r=>r.part[1];function q(r,e,w){r.setPipeline(w),r.setBindGroup(1,e.group),e.vertices.forEach((k,V)=>r.setVertexBuffer(V,k)),r.setIndexBuffer(e.index,"uint32"),r.drawIndexed(e.count)}return{file:p,muscles:o,working:l,triangles:()=>z.reduce((r,e)=>r+(D(e)>0?e.count/3:0),0),get shows(){return _},get state(){return{...T}},set(r,e){if(!(r in T))throw RangeError("No layer: "+r);$({[r]:Math.min(1,Math.max(0,Number(e)))})},peel(r){$(he(r))},update(r,e,w){const k=A(r);return n.queue.writeBuffer(u,48*(re-1),k,12*(re-1)),e&&n.queue.writeBuffer(g,0,ve(o,e,l)),w&&n.queue.writeBuffer(j,0,w),k},async paintWith({wgsl:r,layout:e,targets:w}){const k=n.createShaderModule({label:"Body layers with numbers",code:s.wgsl+(/fn project\(/.test(s.wgsl)?"":te)+r+oe});F=await n.createRenderPipelineAsync({label:"Body layers with numbers",layout:n.createPipelineLayout({bindGroupLayouts:[s.layout,x,e]}),vertex:{module:k,entryPoint:"body",buffers:b},fragment:{module:k,entryPoint:"paint",targets:w},multisample:{count:h},primitive:{cullMode:"none"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})},show(r){if(L=r,!r)return $({});for(const e of z)e.part[1]=1,n.queue.writeBuffer(e.uniform,0,e.part)},shadow(r){r.setBindGroup(0,s.shadowBindGroup??s.bindGroup);for(const e of z)(L?L[e.name]:D(e))>.6&&e.name!=="underwear"&&q(r,e,N)},renderLayered(r){if(F&&L)for(const e of z)L[e.name]>0&&q(r,e,F)},render(r){r.setBindGroup(0,s.bindGroup);for(const e of z)D(e)>=1&&q(r,e,W);for(const e of z)D(e)>0&&D(e)<1&&q(r,e,R)}}}function ke(n){return new Worker(""+new URL("flesh-worker-Bgba5bEz.js",import.meta.url).href,{name:n?.name})}const Ae=async n=>{const t=await fetch(n);if(!t.ok)throw Error("The body layers did not load.");return t.arrayBuffer()},Be=ae["ana-layers.bin"],Pe=ae["ana-flesh.bin"];async function Er({device:n,format:t,asset:i,light:c},y,s){const[u,m,h]=await Promise.all([Be,Pe,ye].map(Ae)),f=new ke,p=fe(ie(u)),I=["skin","underwear","fat","muscle","sheet"];let o,A=null;const E=(a,x)=>new Promise((O,P)=>{o={yes:O,no:P},f.postMessage(a,x)});f.onmessage=({data:a})=>{o.yes(a)},f.onerror=a=>{A=Error("Soft tissue: "+a.message),o?.no(A)};const M=await E({mesh:m,wasm:h,matrices:de,points:Object.fromEntries(I.map(a=>[a,p[a].position]))}),U=await ge({device:n,format:t,asset:i,buffer:u,joints:y,light:c,bones:s,tissue:M});let S=!1,b=0,B=null,v=null;return{layers:U,advance(a){b=Math.min(.1,b+a)},update(a,x){const O=U.update(a,x,B);if(B=null,S||b<=0||A)return;S=!0;const P=b;b=0,E({dt:P,palette:O.slice(),work:U.working.slice()}).then(N=>{B=N.shift,v=N},()=>{}).finally(()=>{S=!1})},get tissue(){return A?{error:A.message}:v&&{ms:v.ms,dt:v.dt,...v.check}},get busy(){return S}}}export{Er as createBody};
