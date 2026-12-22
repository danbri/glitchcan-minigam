import{b as He,f as je,V as $}from"./index-C2tLyUXv.js";import{c as Xe,v as Ye}from"./company-DZT7y9bu.js";import{wildlife as $e,district as Je}from"./wharf-layout-BuonKIk9.js";import{f as Ke,p as Qe}from"./planet-light-B7o2ak0a.js";import{lighting as Ze,tideHeight as et}from"./thames-clock-BFZ-6wNa.js";const tt=Ke+Qe+`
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
`,rt=tt+`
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
`;function ot(u,S){const s=([r,F,T])=>[r,-F,T],m=s(u.eye);return m[1]+=2*S,{...u,eye:m,fw:s(u.fw),rt:s(u.rt),up:s(u.up)}}function at(u,S){const s=new $(-930,4.38,20.42),m=new $(...u.key);m.y=Math.max(.16,m.y);const r=m.normalize().lerp(new $(-2.3,1.42,-1.12).normalize(),Math.max(0,1-S*2)).normalize().negate(),F=r.clone().cross(new $(0,1,0)).normalize(),T=F.clone().cross(r);return{...u,fw:r.toArray(),rt:F.toArray(),up:T.toArray(),eye:s.addScaledVector(r,-24).toArray(),f:.094}}async function ft(u,S,s=null){const m=s||await navigator.gpu?.requestAdapter();if(!m)throw Error("WebGPU unavailable");const r=s?.device??await m.requestDevice();s||r.addEventListener("uncapturederror",e=>S(e.error)),s||r.lost.then(e=>S(Error(e.message||"WebGPU device lost")));const F=s?.context??u.getContext("webgpu"),T=s?.format??navigator.gpu.getPreferredCanvasFormat();s||F.configure({device:r,format:T,alphaMode:"opaque"});const v=GPUBufferUsage,d=GPUTextureUsage,A="rgba16float",E=(e,t)=>r.createBuffer({size:e,usage:t|v.COPY_DST}),R=(e,t)=>r.queue.writeBuffer(e,0,t),J=(e,t=v.VERTEX)=>{const o=E(e.byteLength,t);return R(o,e),o},B=(e,t)=>r.createBindGroup({layout:e.getBindGroupLayout(0),entries:t.flatMap((o,l)=>o?[{binding:l,resource:o instanceof GPUBuffer?{buffer:o}:o}]:[])}),I=r.createShaderModule({label:"Thames",code:rt}),K=(await I.getCompilationInfo()).messages.filter(e=>e.type==="error");if(K.length)throw Error("Thames "+K[0].lineNum+" "+K[0].message);const _=[E(192,v.UNIFORM),E(192,v.UNIFORM)],pe=E(32,v.UNIFORM),Q=E(96,v.STORAGE|v.COPY_SRC),W=$e();s?.addActors?.(W);const _e=[Je(s?.london),Xe(r,A,Q,W)],V=r.createSampler({minFilter:"linear",magFilter:"linear"}),ue=r.createTexture({size:[256,256,6],format:A,usage:d.TEXTURE_BINDING|d.STORAGE_BINDING}),G=ue.createView({dimension:"cube"}),de=r.createTexture({size:[1,1],format:"rgba8unorm",usage:d.TEXTURE_BINDING}).createView(),ve={operation:"add",srcFactor:"one",dstFactor:"one"};function k(e,t,o=[],l=!0){const n=e==="lampVS",p=o.map((f,i)=>({arrayStride:f*4,stepMode:n?"instance":"vertex",attributes:[{shaderLocation:i,offset:0,format:"float32x"+f}]}));return r.createRenderPipelineAsync({layout:"auto",label:t,vertex:{module:I,entryPoint:e,buffers:p},fragment:{module:I,entryPoint:t,targets:[{format:t==="finish"?T:A,...n?{blend:{color:ve,alpha:ve}}:{}}]},...n?{primitive:{topology:"triangle-strip"}}:{},...l?{depthStencil:{format:"depth32float",depthWriteEnabled:t==="river"||!n&&e!=="full",depthCompare:e==="full"?"always":"greater"}}:{}})}const[w,q,me,Z,Ve,Re,Be,Ge,xe,ye,ge,he]=await Promise.all([..._e,r.createComputePipelineAsync({layout:"auto",compute:{module:I,entryPoint:"bakeSky"}}),k("full","sky"),k("panelVS","panelFS",[3,3,4,4]),k("roofVS","roofFS",[3,3]),k("roofVS","outerFS",[3,3]),k("bankVS","bankFS",[4]),k("lampVS","lampFS",[4]),...["river","glare","finish"].map(e=>k("full",e,[],e==="river"))]),Pe=B(me,[_[0],null,null,null,null,null,ue.createView({dimension:"2d-array"})]),we=r.createTexture({size:[2048,2048],format:"rgba8unorm",usage:d.TEXTURE_BINDING|d.RENDER_ATTACHMENT|d.COPY_DST});r.queue.copyExternalImageToTexture({source:w.atlas},{texture:we},[2048,2048]);const ee=we.createView(),be=_.map(e=>B(Z,[e,null,V,G]));function ze(e,t,o,l){const n=t.map(i=>J(i)),p=J(new Uint32Array(o),v.INDEX),f=_.map(i=>B(e,[i,...l]));return(i,x)=>{i.setPipeline(e),i.setBindGroup(0,f[x]),n.forEach((y,Y)=>i.setVertexBuffer(Y,y)),i.setIndexBuffer(p,"uint32"),i.drawIndexed(o.length)}}function te(e,t,o,l){return ze(e,o.map(n=>{const p=t.attributes[n].array;return p instanceof Uint8Array?Float32Array.from(p,f=>f/255):p}),t.index.array,l)}const O=288,Fe=E(64,v.UNIFORM),re=e=>r.createTexture({size:[O,O],format:e,usage:d.TEXTURE_BINDING|d.RENDER_ATTACHMENT}).createView(),ke=re("depth32float"),Ue=re("depth32float"),Ne=re(A),H=[ze(Ge,[w.shore.points],w.shore.indices,[ee,V,G,null,null,null,null,null,null,null,ke,Fe]),te(Ve,w.walls,["position","color","wall","panel"],[ee,V,G,pe,de]),te(Re,w.tops,["position","color"],[ee,V,G,null,de]),te(Be,w.outer,["position","color"],[null,V,G])],De=J(new Float32Array(w.shore.lights)),Le=_.map(e=>B(xe,[e])),oe=[0,1].map(()=>je(r,A,{maxShift:.65})),j={layers:oe.map(e=>e.stats),...w.counts,frames:0,skyUpdates:0,adapter:m.info?.architecture,fields:W.map(e=>e.program.visibleGroups.length)};let X,Se,ae=[],Te,Ae;function P(e,t,o=!1,l=!1){const n=r.createTexture({size:[e,t],format:o?"depth32float":A,usage:d.TEXTURE_BINDING|d.RENDER_ATTACHMENT|d.COPY_DST|(l?0:d.COPY_SRC)});return ae.push(n),{tex:n,view:n.createView()}}function Ce(e,t){if(Te===e+":"+t)return;Te=e+":"+t,ae.forEach(i=>i.destroy()),ae=[],X=[1,.66].map(i=>{const x=Math.ceil(e*i),y=Math.ceil(t*i);return{w:x,h:y,c:P(x,y),z:P(x,y,!0),other:P(x,y,!0,!0)}});const o=P(e,t),l=P(Math.ceil(e/4),Math.ceil(t/4)),[n,p]=X,f=(i,x,y=[])=>B(i,[_[0],null,V,null,null,null,null,x.view,...y]);Se=[[ye,f(ye,n.c,[p.c.view,n.z.view]),o.view,n.other],[ge,f(ge,o),l.view],[he,f(he,o,[null,null,l.view])]]}function U(e,t,o,l="clear"){return e.beginRenderPass({colorAttachments:[{view:t,loadOp:l,storeOp:"store",clearValue:[0,0,0,1]}],...o?{depthStencilAttachment:{view:o.view,depthClearValue:0,depthLoadOp:l,depthStoreOp:"store"}}:{}})}const ne=(e,t,o)=>{e.setPipeline(t),e.setBindGroup(0,o),e.draw(3)},le=new Uint32Array(24);le[16]=le[17]=4294967295;function Me(e,{hour:t,phase:o,wind:l,t:n}){const p=u.width,f=u.height;Ce(p,f);const{key:i,sun:x,moon:y,windows:Y,daylight:z,warmth:We,river:qe}=Ze(t),N=et(o),Oe=[.092+.7*z,.129+.528*z,.22+.31*z,.084+.168*z],D={...e,key:i,tint:Oe,lamp:.205-.199*z,time:n},ie=[D,ot(D,N)],L=e.f;for(const[c,a]of ie.entries())R(_[c],new Float32Array([...a.eye,n,...a.fw,L,...a.rt,p/f,...a.up,N,z,We,l,c,...y,0,...qe,0,-748,N,-42+(n*6.3+98)%464-98,0,0,0,0,0,...x,0,...a.eye,0,p,f,0,0]));const g=r.createCommandEncoder(),C=g.beginComputePass();Ae!==t&&(R(pe,new Float32Array([...Y.slice(0,3),0,...Y.slice(3),0])),C.setPipeline(me),C.setBindGroup(0,Pe),C.dispatchWorkgroups(32,32,6),Ae=t,j.skyUpdates++);const ce=Math.hypot(e.eye[0]+913,e.eye[1]-5,e.eye[2]-20)<135;R(Q,le),ce&&(q.beginSweep(),q.update(g,C,D,D.eye,n,L,p,f)),C.end();const Ee=U(g,Ne,{view:ke});if(ce){const c=at(D,z);R(Fe,new Float32Array(Ye(c,c.f,1).elements)),q.render(Ee,2,c,c.f,O,O,Ue)}Ee.end();for(const[c,a]of X.entries()){const M=s?.mode?.()==="source";if(!M){const b={...ie[c],lens:[f/(p*L),1/L,0,0]};oe[c].draw(g,b,a.c.tex,a.z.tex,[t,N,l],()=>{const se=U(g,a.c.view,a.z);ne(se,Z,be[c]);for(let fe=1;fe<H.length;fe++)H[fe](se,c);se.end()},(s?.mode?.()??"live")==="live")}const h=U(g,a.c.view,a.z,M?"clear":"load");if(M){ne(h,Z,be[c]);for(const b of H)b(h,c)}else H[0](h,c);if(z<1&&(h.setPipeline(xe),h.setBindGroup(0,Le[c]),h.setVertexBuffer(0,De),h.draw(4,w.shore.lights.length/4)),h.end(),ce){g.copyTextureToTexture({texture:a.z.tex},{texture:a.other.tex},[a.w,a.h]);const b=U(g,a.c.view,a.z,"load");q.render(b,c,ie[c],L,a.w,a.h,a.other.view),b.end()}}for(const[c,a,M,h]of Se){const b=U(g,M||F.getCurrentTexture().createView(),h);ne(b,c,a),b.end()}return r.queue.submit([g.finish()]),j.frames++,j.level=N,X[0].other.tex}async function Ie(){const e=r.createBuffer({size:96,usage:v.COPY_DST|v.MAP_READ}),t=r.createCommandEncoder();t.copyBufferToBuffer(Q,0,e,0,96),r.queue.submit([t.finish()]),await e.mapAsync(GPUMapMode.READ);const o=new Uint32Array(e.getMappedRange())[17];return e.unmap(),e.destroy(),o===4294967295?null:{actor:W.find(l=>l.code===(o&15))?.name,range:(o>>>4)/1e3}}return{render:Me,probe:Ie,stats:j,device:r,clearLayers:()=>oe.forEach(e=>e.invalidate())}}export{ot as reflect,ft as renderer};
