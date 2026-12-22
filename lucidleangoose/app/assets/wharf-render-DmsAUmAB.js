import{f as Ee}from"./fixed-layer-DVujGxkr.js";import{b as He,V as X}from"./index-s2wgJejO.js";import{c as je,v as Xe}from"./company-D1nZu2GX.js";import{wildlife as Ye,district as $e}from"./wharf-layout-3NXh236_.js";import{f as Je,p as Ke}from"./planet-light-B7o2ak0a.js";import{lighting as Qe,tideHeight as Ze}from"./thames-clock-BaSZwJWN.js";const et=Je+Ke+`
struct Rooms { glow:vec4f,haze:vec4f }
@group(0) @binding(1) var albedo:texture_2d<f32>;
@group(0) @binding(2) var albedoSampler:sampler;
@group(0) @binding(3) var citySky:texture_cube<f32>;
@group(0) @binding(4) var<uniform> draw:Rooms;
@group(0) @binding(5) var aerial:texture_2d<f32>;
@group(0) @binding(6) var skyOut:texture_storage_2d_array<rgba16float,write>;
@group(0) @binding(7) var scene:texture_2d<f32>;
@group(0) @binding(8) var mirror:texture_2d<f32>;
@group(0) @binding(9) var depth:texture_depth_2d;
@group(0) @binding(10) var shine:texture_2d<f32>;

${He}
fn noise(p:vec2f)->f32{
 let i=floor(p);let f=fract(p);let a=f*f*(3.-2.*f);
 return mix(mix(ldnHash(i),ldnHash(i+vec2f(1,0)),a.x),mix(ldnHash(i+vec2f(0,1)),ldnHash(i+1.),a.x),a.y);
}
fn billow(p:vec2f)->f32{
 var q=p;var n=0.;var a=.54;
 for(var i=0;i<6;i++){
  n+=a*noise(q);q=mat2x2f(1.69,1.25,-1.25,1.69)*q+3.6;a*=.491;
 }
 return n;
}
fn heavens(d:vec3f)->vec3f{
 let day=F.pole.x;let warm=F.pole.y;
 let y=max(0.,d.y);
 let face=sat(dot(d,F.sun.xyz));let luna=sat(dot(d,F.east.xyz));
 let horizon=mix(vec3f(.084,.089,.17),vec3f(.66,.848,1.04),day);
 let zenith=mix(vec3f(.002,.006,.029),vec3f(.046,.21,.54),day);
 let fire=vec3f(1.7,.375,.088)*(.36+.78*pow(face,4.));
 let dusk=mix(fire,vec3f(.15,.117,.26),smoothstep(.0,.36,y));
 var sky=mix(zenith,horizon,exp(-6.*y));
 sky=mix(sky,dusk,warm*exp(-1.7*y));
 let mist=vec3f(1.,.555,.24)*warm;
 sky+=mist*(.4*pow(face,11.)+1.8*pow(face,139.));
 sky+=vec3f(.27,.45,.84)*(1.-day)*(.28*pow(luna,19.)+.5*pow(luna,310.));
 let uv=d.xz/(y+.027)*vec2f(.95,1.6);
 let cloud=billow(uv+vec2f(7.,4.));
 let mass=smoothstep(.48,.715,cloud)*smoothstep(.012,.163,y);
 let edge=1.-smoothstep(.47,.7,cloud);
 let lit=mix(vec3f(.024,.036,.076),vec3f(.54,.675,.86)+edge*.65,day);
 let cloudLight=mix(lit,vec3f(.32,.155,.206)+vec3f(1.38,.436,.166)*edge,warm);
 sky=mix(sky,cloudLight*(.66+.34*cloud+pow(face,7.)*.62),mass);
 return max(sky,vec3f(.001));
}
@compute @workgroup_size(8,8) fn bakeSky(@builtin(global_invocation_id) id:vec3u){
 let uv=2.*(vec2f(id.xy)+.5)/vec2f(textureDimensions(skyOut))-1.;
 let u=uv.x;let v=uv.y;
 var d=vec3f(1.,-v,-u);
 switch id.z {
  case 1:{d=vec3f(-1.,-v,u);}
  case 2:{d=vec3f(u,1.,v);}
  case 3:{d=vec3f(u,-1.,-v);}
  case 4:{d=vec3f(u,-v,1.);}
  case 5:{d=vec3f(-u,-v,-1.);}
  default:{}
 }
 textureStore(skyOut,vec2i(id.xy),i32(id.z),vec4f(heavens(normalize(d)),1.));
}
struct Screen{@builtin(position) pos:vec4f,@location(0) uv:vec2f}
@vertex fn full(@builtin(vertex_index) i:u32)->Screen{
 let p=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return Screen(vec4f(p*2.-1.,0.,1.),vec2f(p.x,1.-p.y));
}
fn ray(uv:vec2f)->vec3f{
 let xy=(uv-.5)*vec2f(2.,-2.);
 return normalize(F.fw.xyz+F.fw.w*(F.rt.xyz*F.rt.w*xy.x+F.up.xyz*xy.y));
}
fn skyAt(d:vec3f)->vec3f{return textureSampleLevel(citySky,albedoSampler,d,0.).rgb;}
@fragment fn sky(s:Screen)->@location(0) vec4f{
 let d=ray(s.uv);var col=skyAt(d);
 let solar=distance(d,F.sun.xyz);
 let lunar=distance(d,F.east.xyz);
 col+=smoothstep(-.015,.018,F.sun.y)*vec3f(1.,.71,.39)*(8.*(1.-smoothstep(.011,.012,solar))+2.*exp(-42.*solar));
 let phase=dot(d-F.east.xyz,F.sun.xyz)/.015;
 let seas=billow(d.xz*453.+d.y*318.);
 let disc=(1.-smoothstep(.014,.015,lunar))*smoothstep(-.1,.01,d.y);
 col+=vec3f(.93,.952,1.)*disc*(.22+1.16*seas)*smoothstep(-.15,.12,phase-dot(F.sun.xyz,F.east.xyz)*sqrt(sat(1.-lunar*lunar/.000225)));
 let dots=vec2f(atan2(d.z,d.x),asin(clamp(d.y,-1.,1.)))*520.;
 col+=vec3f(.61,.83,1.)*(1.-F.pole.x)*smoothstep(.07,.3,d.y)*step(.997,ldnHash(floor(dots)))*(1.-smoothstep(.04,.48,length(fract(dots)-.5)));
 return vec4f(col,1.);
}
fn air(c:vec3f,p:vec3f)->vec3f{
 let r=p-F.eye.xyz;let dist=length(r);
 let tint=skyAt(normalize(vec3f(r.x,.07*dist,r.z)));
 let amount=1.-exp(-dist*mix(.000143,.000122,F.pole.x));
 return mix(c,tint*.82,amount);
}
struct Wall{@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) tint:vec3f,@location(2) face:vec4f,@location(3) panel:vec4f}
@vertex fn panelVS(@location(0) p:vec3f,@location(1) c:vec3f,@location(2) face:vec4f,@location(3) panel:vec4f)->Wall{
 return Wall(project(p-F.eye.xyz),p,c,face,panel);
}
@vertex fn roofVS(@location(0) p:vec3f,@location(1) c:vec3f)->Wall{
 return Wall(project(p-F.eye.xyz),p,c,vec4f(0),vec4f(0));
}
fn grade(c:vec3f)->vec3f{
 return c*mix(vec3f(.97,1.,1.1),vec3f(1.36,.77,.57),F.pole.y);
}
@fragment fn panelFS(m:Wall)->@location(0) vec4f{
 let v=normalize(F.eye.xyz-m.p);
 var c=vec3f(0.);
 if(F.pole.x>.01){c=grade(ldnWindows(m.p,m.tint,m.face,m.panel,v,F.sun.xyz))*F.pole.x;}
 if(F.pole.x<.999){c+=ldnNightWindows(m.p,m.tint,m.face,m.panel,v)*(1.-F.pole.x)*1.27;}
 return vec4f(air(c,m.p),1.);
}
@fragment fn roofFS(m:Wall)->@location(0) vec4f{
 let color=ldnRoof(m.p,m.tint,F.sun.xyz,normalize(F.eye.xyz-m.p));
 return vec4f(air(grade(color),m.p),1.);
}
@fragment fn outerFS(m:Wall)->@location(0) vec4f{
 let n=normalize(cross(dpdy(m.p),dpdx(m.p)));
 let uv=vec2f((m.p.x+m.p.z)*.38,m.p.y*.32);
 let lamp=step(.84,ldnHash(floor(uv)))*step(.35,fract(uv.y))*step(.25,fract(uv.x))*(1.-abs(n.y));
 let c=mix(.054*m.tint+lamp*vec3f(.67,.365,.168),grade(m.tint*(.69+sat(dot(n,F.sun.xyz)))),F.pole.x);
 return vec4f(air(c,m.p),1.);
}
@group(0) @binding(11) var animalDepth:texture_depth_2d;
@group(0) @binding(12) var<uniform> lightView:mat4x4f;
fn shelter(p:vec3f)->f32{
 let h=lightView*vec4f(p,1.);
 if(h.w<=0.){return 1.;}
 let pos=h.xy/h.w*vec2f(.5,-.5)+.5;
 if(any(abs(pos-.5)>vec2f(.488))){return 1.;}
 let c=vec2i(pos*vec2f(textureDimensions(animalDepth)));
 var sum=0.;
 for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){
   let z=textureLoad(animalDepth,c+vec2i(i,j),0);
   sum+=step(h.z/(h.w-.008),z);
 }}
 return 1.-sum*.067;
}
struct Bank{@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) @interpolate(flat) k:u32}
@vertex fn bankVS(@location(0) v:vec4f)->Bank{
 let p=select(v.xyz,v.xyz+F.high.xyz,v.w>=10.);
 return Bank(project(p-F.eye.xyz),p,u32(v.w));
}
@fragment fn bankFS(b:Bank)->@location(0) vec4f{
 let p=b.p;let n=normalize(cross(dpdy(p),dpdx(p)));
 let k=b.k;let day=F.pole.x;let v=normalize(F.eye.xyz-p);
 let shadow=ldnSun(p,vec3f(0,1,0),F.sun.xyz);
 var c=vec3f(.21,.179,.151);
 if(k==1u){
   let w=vec2f((p.x+p.z)*.77,p.y*2.8);
   let block=ldnHash(floor(w));
   c=vec3f(.14,.109,.084)*(.54+block*.62)*(.49+.51*smoothstep(F.up.w,F.up.w+.89,p.y));
 }
 if(k==2u){c=vec3f(.076,.157,.082);}
 if(k==3u){c=vec3f(.077,.069,.073);}
 if(k==5u){
   // A negative alpha marks an enclosed basin in the HDR target.
   let d=reflect(-v,vec3f(0.,1.,0.));
   return vec4f(air(skyAt(d)*.45+vec3f(.014,.042,.046)*day,p),-1.);
 }
 if(k>=6u){
   let uv=select(p.xz,p.zy,abs(n.x)>.5);
   let grain=noise(uv*vec2f(6.,76.));
   let seam=1.-smoothstep(.44,.5,abs(fract(uv.x*4.7)-.5));
   c=vec3f(.208,.114,.063)*(.48+.64*grain)*(.34+.66*seam);
   if(k==7u){c=vec3f(.123,.068,.047)*(.67+.42*noise(uv*vec2f(54.,5.)));}
   if(k==8u){c=vec3f(.064,.079,.085);}
   if(k==10u){c=vec3f(.045,.079,.12);}
   if(k==11u){c=vec3f(.83,.79,.71);}
   if(k==12u){c=mix(vec3f(.018,.066,.104),vec3f(.82,.74,.52),step(.89,fract((p.z-F.high.z)*.76)));}
   if(k==13u){c=vec3f(.82,.055,.008);}
   if(k==14u){return vec4f(5.,4.,2.,1.);}
 }
 c=grade(c*(.43+.74*shadow))*mix(vec3f(.063,.099,.185),vec3f(1.),day);
 if(k>=6u && k<10u){
   let d=p.xz-vec2f(-930.,20.);
   let bird=p.xz-vec2f(-929.6,21.19);
   c*=1.-.81*exp(-dot(bird,bird)*295.);
   let pool=exp(-.32*dot(d,d));
   c+=vec3f(.27,.124,.041)*pool*(.2+.8*sat(n.y))*(1.-day);
   c*=shelter(p)*(1.-.56*exp(-dot(d,d)*10.));
 }
 if(k==12u){let pane=(p.z-F.high.z)*.76;
   c+=vec3f(1.,.59,.21)*(1.-day)*step(.12,fract(pane))*(.31+.92*ldnHash(vec2f(floor(pane),1.)));}
 if(F.pole.w>.5 && p.y<F.up.w){discard;}
 return vec4f(air(c,p),1.);
}
struct Lamp{@builtin(position) pos:vec4f,@location(0) uv:vec2f,@location(1) rgb:vec3f}
@vertex fn lampVS(@builtin(vertex_index) i:u32,@location(0) item:vec4f)->Lamp{
 let v=item.xyz-F.eye.xyz;
 let uv=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
 var clip=project(v);
 let r=clamp(.4/length(v)/F.fw.w,.004,.036);
 clip=vec4f(clip.xy+uv*r*clip.w*vec2f(1./F.rt.w,1.),clip.z*1.0005,clip.w);
 var rgb=select(vec3f(5.,2.33,.54),vec3f(1.76,1.88,2.1),item.w==2.);
 if(item.w==3.){rgb=vec3f(6.2,.15,.09)*(.41+.59*smoothstep(-.32,.01,sin(F.eye.w*3.03+item.x*.027)));}
 return Lamp(clip,uv,rgb);
}
@fragment fn lampFS(l:Lamp)->@location(0) vec4f{
 let r=dot(l.uv,l.uv);
 return vec4f(l.rgb*(exp(-r*13.)+.057*exp(-r*2.65))*(1.-F.pole.x),0.);
}
`,tt=et+`
fn ripples(p:vec2f,dist:f32)->vec2f{
 let t=F.eye.w;
 var slope=vec2f(0.);
 var dir=vec2f(.98,.2);
 var k=.61;
 // Grazing rays span a long footprint along the river. Average out the
 // unresolved short waves, especially at the far embankment.
 let grazing=abs(F.eye.y-F.up.w)/dist;
 let footprint=dist*F.fw.w/F.params.y/max(.15,sqrt(grazing));
 var amplitude=.68;
 for(var i=0;i<10;i++){
    let a=dot(dir,p)*k+t*sqrt(9.81*k);
    let w=amplitude*(1.-smoothstep(.48,3.7,k*footprint));
    slope+=dir*w*sin(a+.48*slope.x);
    k*=1.57;amplitude*=.892;
    dir=mat2x2f(.452,.892,-.892,.452)*dir;
 }
 let gust=noise(p*.061+vec2f(t*.11,t*.05));
 let aft=F.high.z-p.y;
 let wake=abs(p.x-F.high.x)-.26*aft;
 slope+=vec2f(.5,1.)*sin(wake*3.6)*exp(-abs(wake)*.22)*smoothstep(8.,22.,aft)*(1.-smoothstep(52.,107.,aft));
 return slope*mix(.009,.42+.63*gust,F.pole.z*F.pole.z);
}
fn water(p:vec3f,d:vec3f,uv:vec2f,dist:f32)->vec3f{
 let wind=F.pole.z;
 let q=ripples(p.xz,dist);
 let n=normalize(vec3f(q.x*.094,1.,q.y*.094));
 let disp=vec2f(dot(F.rt.xz,q)*.009,dot(F.fw.xz,q)*.066)/F.fw.w;
 let slope=clamp(disp,vec2f(-.18),vec2f(.18));
 // Reduce displacement at the image border instead of smearing edge texels.
 let lookup=uv+slope*smoothstep(vec2f(0.),abs(slope)+.002,min(uv,1.-uv));
 let blur=vec2f(.0011*wind,.0058*wind);
 var reflected=vec3f(0.);
 for(var i=-2;i<=2;i++){
   reflected+=textureSampleLevel(mirror,albedoSampler,lookup+blur*f32(i),0.).rgb*.2;
 }
 let fresnel=.065+.905*pow(1.-sat(-dot(d,n)),3.8);
 let silt=F.south.xyz*mix(vec3f(.092,.156,.276),vec3f(.55,1.15,1.47),F.pole.x);
 let glint=reflect(d,n);
 let light=select(F.east.xyz,F.sun.xyz,F.sun.y>0.);
 let sparkle=pow(sat(dot(glint,light)),920.);
 let aft=F.high.z-p.z;
 let foam=exp(-abs(abs(p.x-F.high.x)-.26*aft)*.57)*smoothstep(9.,12.,aft)*(1.-smoothstep(27.,91.,aft));
 let bow=exp(-abs(abs(p.x-F.high.x)-2.75-.3*(aft+11.))*2.)*smoothstep(-13.,-9.,aft)*(1.-smoothstep(-5.,19.,aft));
 let trail=(foam+bow)*(.28+.6*noise(p.xz*2.8+F.eye.w));
 var c=mix(silt,reflected,fresnel)*(.94+.063*q.x);
 c+=sparkle*mix(vec3f(.09,.14,.26),vec3f(1.8,.9,.37),F.pole.x)*smoothstep(0.,.055,light.y);
 return c+vec3f(.4,.53,.55)*trail*(.16+.84*F.pole.x);
}
struct WetSurface { @location(0) color:vec4f, @builtin(frag_depth) depth:f32 }
@fragment fn river(s:Screen)->WetSurface{
 let d=ray(s.uv);
 let pixel=vec2i(s.pos.xy);
 let t=textureLoad(depth,pixel,0);
 let src=textureLoad(scene,pixel,0);
 let dist=(F.eye.y-F.up.w)/max(1e-7,-d.y);
 let p=F.eye.xyz+dist*d;
 let z=dist*dot(d,F.fw.xyz);
 if(d.y<0. && z>=.018 && src.a>=0. && t*z<.018 && p.x> -3000. && p.x<2350. && p.z> -2000. && p.z<2700.){
   return WetSurface(vec4f(water(p,d,s.uv,dist),1.),.018/z);
 }
 return WetSurface(vec4f(src.rgb,1.),t);
}
@fragment fn glare(s:Screen)->@location(0) vec4f{
 var light=vec3f(0.);
 let stepUV=1./F.params.xy;
 for(var y=-2;y<=2;y++){
  for(var x=-2;x<=2;x++){
    let o=vec2f(f32(x),f32(y));
    let c=textureSampleLevel(scene,albedoSampler,s.uv+stepUV*o,0.).rgb;
    light+=max(c-.69,vec3f(0.))*.04;
  }
 }
 return vec4f(light,1.);
}
@fragment fn finish(s:Screen)->@location(0) vec4f{
 let uv=s.uv;
 var bloom=vec3f(0.);
 for(var i=-3;i<=3;i++){
  for(var j=-2;j<=2;j++){
   let delta=vec2f(f32(i),f32(j));
   bloom+=textureSampleLevel(shine,albedoSampler,uv+delta*vec2f(6.,4.)/F.params.xy,0.).rgb*exp(-.32*dot(delta,delta))*.12;
  }
 }
 let c=textureSampleLevel(scene,albedoSampler,uv,0.).rgb;
 let edge=1.-.31*dot(uv-.5,uv-.5);
 let x=(c+.81*bloom)*edge*mix(1.1,1.25,F.pole.x);
 let film=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);
 let grain=ldnHash(s.pos.xy)-.5;
 return vec4f(pow(max(film,vec3f(.0002)),vec3f(.4545))+.012*grain,1.);
}
`;function rt(u,T){const s=([r,F,A])=>[r,-F,A],x=s(u.eye);return x[1]+=2*T,{...u,eye:x,fw:s(u.fw),rt:s(u.rt),up:s(u.up)}}function ot(u,T){const s=new X(-930,4.38,20.42),x=new X(...u.key);x.y=Math.max(.16,x.y);const r=x.normalize().lerp(new X(-2.3,1.42,-1.12).normalize(),Math.max(0,1-T*2)).normalize().negate(),F=r.clone().cross(new X(0,1,0)).normalize(),A=F.clone().cross(r);return{...u,fw:r.toArray(),rt:F.toArray(),up:A.toArray(),eye:s.addScaledVector(r,-24).toArray(),f:.094}}async function ft(u,T,s=null){const x=s||await navigator.gpu?.requestAdapter();if(!x)throw Error("WebGPU unavailable");const r=s?.device??await x.requestDevice();s||r.addEventListener("uncapturederror",e=>T(e.error)),s||r.lost.then(e=>T(Error(e.message||"WebGPU device lost")));const F=s?.context??u.getContext("webgpu"),A=s?.format??navigator.gpu.getPreferredCanvasFormat();s||F.configure({device:r,format:A,alphaMode:"opaque"});const d=GPUBufferUsage,v=GPUTextureUsage,k="rgba16float",E=(e,t)=>r.createBuffer({size:e,usage:t|d.COPY_DST}),R=(e,t)=>r.queue.writeBuffer(e,0,t),Y=(e,t=d.VERTEX)=>{const o=E(e.byteLength,t);return R(o,e),o},G=(e,t)=>r.createBindGroup({layout:e.getBindGroupLayout(0),entries:t.flatMap((o,c)=>o?[{binding:c,resource:o instanceof GPUBuffer?{buffer:o}:o}]:[])}),M=r.createShaderModule({label:"Thames",code:tt}),$=(await M.getCompilationInfo()).messages.filter(e=>e.type==="error");if($.length)throw Error("Thames "+$[0].lineNum+" "+$[0].message);const _=[E(192,d.UNIFORM),E(192,d.UNIFORM)],ce=E(32,d.UNIFORM),J=E(96,d.STORAGE|d.COPY_SRC),se=Ye(),_e=[$e(s?.london),je(r,k,J,se)],V=r.createSampler({minFilter:"linear",magFilter:"linear"}),fe=r.createTexture({size:[256,256,6],format:k,usage:v.TEXTURE_BINDING|v.STORAGE_BINDING}),B=fe.createView({dimension:"cube"}),pe=r.createTexture({size:[1,1],format:"rgba8unorm",usage:v.TEXTURE_BINDING}).createView(),ue={operation:"add",srcFactor:"one",dstFactor:"one"};function S(e,t,o=[],c=!0){const n=e==="lampVS",p=o.map((f,l)=>({arrayStride:f*4,stepMode:n?"instance":"vertex",attributes:[{shaderLocation:l,offset:0,format:"float32x"+f}]}));return r.createRenderPipelineAsync({layout:"auto",label:t,vertex:{module:M,entryPoint:e,buffers:p},fragment:{module:M,entryPoint:t,targets:[{format:t==="finish"?A:k,...n?{blend:{color:ue,alpha:ue}}:{}}]},...n?{primitive:{topology:"triangle-strip"}}:{},...c?{depthStencil:{format:"depth32float",depthWriteEnabled:t==="river"||!n&&e!=="full",depthCompare:e==="full"?"always":"greater"}}:{}})}const[b,I,ve,K,Ve,Re,Ge,Be,de,me,xe,ye]=await Promise.all([..._e,r.createComputePipelineAsync({layout:"auto",compute:{module:M,entryPoint:"bakeSky"}}),S("full","sky"),S("panelVS","panelFS",[3,3,4,4]),S("roofVS","roofFS",[3,3]),S("roofVS","outerFS",[3,3]),S("bankVS","bankFS",[4]),S("lampVS","lampFS",[4]),...["river","glare","finish"].map(e=>S("full",e,[],e==="river"))]),Pe=G(ve,[_[0],null,null,null,null,null,fe.createView({dimension:"2d-array"})]),ge=r.createTexture({size:[2048,2048],format:"rgba8unorm",usage:v.TEXTURE_BINDING|v.RENDER_ATTACHMENT|v.COPY_DST});r.queue.copyExternalImageToTexture({source:b.atlas},{texture:ge},[2048,2048]);const Q=ge.createView(),he=_.map(e=>G(K,[e,null,V,B]));function we(e,t,o,c){const n=t.map(l=>Y(l)),p=Y(new Uint32Array(o),d.INDEX),f=_.map(l=>G(e,[l,...c]));return(l,y)=>{l.setPipeline(e),l.setBindGroup(0,f[y]),n.forEach((g,j)=>l.setVertexBuffer(j,g)),l.setIndexBuffer(p,"uint32"),l.drawIndexed(o.length)}}function Z(e,t,o,c){return we(e,o.map(n=>{const p=t.attributes[n].array;return p instanceof Uint8Array?Float32Array.from(p,f=>f/255):p}),t.index.array,c)}const W=288,be=E(64,d.UNIFORM),ee=e=>r.createTexture({size:[W,W],format:e,usage:v.TEXTURE_BINDING|v.RENDER_ATTACHMENT}).createView(),ze=ee("depth32float"),Ue=ee("depth32float"),Ne=ee(k),q=[we(Be,[b.shore.points],b.shore.indices,[Q,V,B,null,null,null,null,null,null,null,ze,be]),Z(Ve,b.walls,["position","color","wall","panel"],[Q,V,B,ce,pe]),Z(Re,b.tops,["position","color"],[Q,V,B,null,pe]),Z(Ge,b.outer,["position","color"],[null,V,B])],De=Y(new Float32Array(b.shore.lights)),Ce=_.map(e=>G(de,[e])),Fe=[Ee(r,k),Ee(r,k)],O={layers:Fe.map(e=>e.stats),...b.counts,frames:0,skyUpdates:0,adapter:x.info?.architecture,fields:se.map(e=>e.program.visibleGroups.length)};let H,ke,te=[],Se,Te;function P(e,t,o=!1,c=!1){const n=r.createTexture({size:[e,t],format:o?"depth32float":k,usage:v.TEXTURE_BINDING|v.RENDER_ATTACHMENT|v.COPY_DST|(c?0:v.COPY_SRC)});return te.push(n),{tex:n,view:n.createView()}}function Le(e,t){if(Se===e+":"+t)return;Se=e+":"+t,te.forEach(l=>l.destroy()),te=[],H=[1,.66].map(l=>{const y=Math.ceil(e*l),g=Math.ceil(t*l);return{w:y,h:g,c:P(y,g),z:P(y,g,!0),other:P(y,g,!0,!0)}});const o=P(e,t),c=P(Math.ceil(e/4),Math.ceil(t/4)),[n,p]=H,f=(l,y,g=[])=>G(l,[_[0],null,V,null,null,null,null,y.view,...g]);ke=[[me,f(me,n.c,[p.c.view,n.z.view]),o.view,n.other],[xe,f(xe,o),c.view],[ye,f(ye,o,[null,null,c.view])]]}function U(e,t,o,c="clear"){return e.beginRenderPass({colorAttachments:[{view:t,loadOp:c,storeOp:"store",clearValue:[0,0,0,1]}],...o?{depthStencilAttachment:{view:o.view,depthClearValue:0,depthLoadOp:c,depthStoreOp:"store"}}:{}})}const re=(e,t,o)=>{e.setPipeline(t),e.setBindGroup(0,o),e.draw(3)},oe=new Uint32Array(24);oe[16]=oe[17]=4294967295;function Me(e,{hour:t,phase:o,wind:c,t:n}){const p=u.width,f=u.height;Le(p,f);const{key:l,sun:y,moon:g,windows:j,daylight:z,warmth:We,river:qe}=Qe(t),N=Ze(o),Oe=[.092+.7*z,.129+.528*z,.22+.31*z,.084+.168*z],D={...e,key:l,tint:Oe,lamp:.205-.199*z,time:n},ae=[D,rt(D,N)],ne=e.f;for(const[i,a]of ae.entries())R(_[i],new Float32Array([...a.eye,n,...a.fw,ne,...a.rt,p/f,...a.up,N,z,We,c,i,...g,0,...qe,0,-748,N,-42+(n*6.3+98)%464-98,0,0,0,0,0,...y,0,...a.eye,0,p,f,0,0]));const h=r.createCommandEncoder(),C=h.beginComputePass();Te!==t&&(R(ce,new Float32Array([...j.slice(0,3),0,...j.slice(3),0])),C.setPipeline(ve),C.setBindGroup(0,Pe),C.dispatchWorkgroups(32,32,6),Te=t,O.skyUpdates++);const le=Math.hypot(e.eye[0]+913,e.eye[1]-5,e.eye[2]-20)<135;R(J,oe),le&&(I.beginSweep(),I.update(h,C,D,D.eye,n,ne,p,f)),C.end();const Ae=U(h,Ne,{view:ze});if(le){const i=ot(D,z);R(be,new Float32Array(Xe(i,i.f,1).elements)),I.render(Ae,2,i,i.f,W,W,Ue)}Ae.end();for(const[i,a]of H.entries()){const L=s?.mode?.()==="source";L||Fe[i].draw(h,ae[i],a.c.tex,a.z.tex,[t,N,c],()=>{const m=U(h,a.c.view,a.z);re(m,K,he[i]);for(let ie=1;ie<q.length;ie++)q[ie](m,i);m.end()});const w=U(h,a.c.view,a.z,L?"clear":"load");if(L){re(w,K,he[i]);for(const m of q)m(w,i)}else q[0](w,i);if(z<1&&(w.setPipeline(de),w.setBindGroup(0,Ce[i]),w.setVertexBuffer(0,De),w.draw(4,b.shore.lights.length/4)),w.end(),le){h.copyTextureToTexture({texture:a.z.tex},{texture:a.other.tex},[a.w,a.h]);const m=U(h,a.c.view,a.z,"load");I.render(m,i,ae[i],ne,a.w,a.h,a.other.view),m.end()}}for(const[i,a,L,w]of ke){const m=U(h,L||F.getCurrentTexture().createView(),w);re(m,i,a),m.end()}return r.queue.submit([h.finish()]),O.frames++,O.level=N,H[0].other.tex}async function Ie(){const e=r.createBuffer({size:96,usage:d.COPY_DST|d.MAP_READ}),t=r.createCommandEncoder();t.copyBufferToBuffer(J,0,e,0,96),r.queue.submit([t.finish()]),await e.mapAsync(GPUMapMode.READ);const o=new Uint32Array(e.getMappedRange())[17];return e.unmap(),e.destroy(),o===4294967295?null:{actor:["","Fox","Gull","Gull"][o&15],range:(o>>>4)/1e3}}return{render:Me,probe:Ie,stats:O,device:r}}export{rt as reflect,ft as renderer};
