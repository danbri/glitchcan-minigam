import{o as ue,L as ie,R as pe,T as fe,s as be,a as Pe,c as qe,t as le,S as j,G as ce,I as ze}from"./planet-light-B7o2ak0a.js";import{O as Me}from"./index-Sg0of04v.js";const Ce=ue+`
@group(0) @binding(1) var<storage,read> items:array<Body>;
struct Patch { @builtin(position) pos:vec4f,@location(0) @interpolate(flat) index:u32 }
struct Material { @builtin(frag_depth) depth:f32,@location(0) colour:vec4f }
@vertex fn bodyVS(@builtin(vertex_index) i:u32,@builtin(instance_index) index:u32)->Patch{
  let o=items[index];
  let r=length(o.r.xyz);
  let c=o.c.xyz-F.eye.xyz;
  let z=dot(c,F.fw.xyz);
  let side=quad(i);
  let halfFov=F.fw.w*vec2f(F.rt.w,1.);
  let outside=any(abs(vec2f(dot(c,F.rt.xyz),dot(c,F.up.xyz)))>max(z,0.)*halfFov+r*(1.+halfFov));
  if(outside || o.r.y<=0. || z< -r || r<z*F.params.y*.32){return Patch(vec4f(0,0,-1,1),index);}
  if(z<r*1.03){return Patch(vec4f(side,.99,1.),index);}
  let p=project(c);
  let pad=vec2f(r)/(F.fw.w*vec2f(F.rt.w,1.));
  let extent=(pad+abs(p.xy)*r/z)/(z-r);
  return Patch(vec4f(p.xy/z+extent*side,.01,1.),index);
}
fn norm(q:vec3f,o:Body)->vec3f{
  let e=vec3f(min(.04,o.r.x*.021),0,0);
  return normalize(vec3f(shape(q+e,o)-shape(q-e,o),shape(q+e.yxz,o)-shape(q-e.yxz,o),shape(q+e.zyx,o)-shape(q-e.zyx,o)));
}
@fragment fn bodyFS(input:Patch)->Material{
  let o=items[input.index];let k=u32(o.c.w);
  let dir=view(input.pos.xy*F.params.xy*vec2f(2.,-2.)+vec2f(-1,1));
  let v=o.c.xyz-F.eye.xyz;
  let radius=length(o.r.xyz);
  let centre=dot(dir,v);
  let side=centre*dir-v;
  if(length(side)>radius){discard;}
  var t=max(.001,centre-sqrt(max(0.,radius*radius-dot(side,side))));
  var n=vec3f(0,1,0);
  var hit=false;
  if(k==1u||k==10u||k==5u){
    let scale=1./o.r.xyz;
    let offset=side*scale;
    let d=dir*scale;
    let mid= -dot(offset,d)/dot(d,d);
    let b=offset+mid*d;
    let sq=1.-dot(b,b);
    if(sq<=0.){discard;}
    let chord=sqrt(sq/dot(d,d));
    var h=mid-chord;
    var end=mid+chord;
    var normal=offset+h*d;
    if(k==1u){
      for(var j=0u;j<3u;j++){
        let plane=fracture(o.r.w,j);
        let f=plane.w-dot(offset,plane.xyz);
        let g=dot(d,plane.xyz);
        if(g<0.){
          if(f/g>h){h=f/g;normal=plane.xyz;}
        }else if(g>0.){end=min(end,f/g);}
        else if(f<0.){discard;}
      }
      if(h>=end){discard;}
    }
    t=centre+h;
    n=normalize(normal*scale);
    hit=true;
  }else{
    for(var i=0;i<56;i++){
      let p=F.eye.xyz+t*dir;
      let delta=shape(p,o);
      if(delta<.003+.00002*t){n=norm(p,o);hit=true;break;}
      t+=delta;
      if(t>centre+radius){break;}
    }
  }
  if(!hit||t<.019){discard;}
  let localPos=t*dir-v;
  let q=localPos/o.r.xyz;
  var col=o.tint.xyz;
  var glow=vec3f(0.);
  let sun=F.sun.xyz;
  let a=o.r.w;
  var lit=1.;
  if(k==1u){
    let g=noise3(q*vec3f(8.,27.,7.)+vec3f(71.*a));
    let stripe=abs(q.y+q.x*.25+.18*cos(3.*q.z)+g*.14);
    col=col*(.77+.43*g)+.137*(1.-smoothstep(.01,.093,stripe));
    col*=smoothstep(-.78,.41,q.y)*.67+.33;
    lit=o.tint.w;
  }else if(k==10u){
    let edge=atan2(q.z,q.x);
    let veins=pow(sat(.5+.5*sin(edge*22.+3.*q.y)),6.);
    let pulse=pow(sat(1.-abs(q.y+.16)),11.);
    col*=.72+.48*veins+.41*noise3(q*14.);
    glow=col*(.26+.54*pulse+.31*veins+.43*pow(1.-sat(dot(n,-dir)),4.));
  }else if(k==11u){
    col*=.53+.48*noise3(vec3f(q.x*8.,q.y*1.7,q.z*8.));
    glow=vec3f(.059,.16,.14)*smoothstep(.6,1.,q.y);
  }else{
    let angle=atan2(q.z,q.x);
    let row=localPos.y+o.r.y;
    let x=select(localPos.x+localPos.z,angle*o.r.x,k==4u||k==5u);
    let win=fract(vec2f(x*.39,row*.304));
    let mull=min(win.x,1.-win.x);
    let lamp=rand(h3(vec3i(i32(floor(x*.39)),i32(floor(row*.304)),i32(input.index))));
    let band=step(.16,win.y)*step(win.y,.84);
    let panel=smoothstep(.047,.09,mull)*band;
    col=sqrt(max(vec3f(.03),col))*(.49+.24*noise3(localPos*.19));
    let tungsten=mix(vec3f(.126,.53,.61),vec3f(1.,.59,.183),step(.41,lamp));
    let mask=panel*step(.35,lamp);
    glow+=tungsten*mask*(.23+.65*lamp);
    col*=1.-panel*.58;
    if(k==5u){
      let ribs=pow(.5+.5*cos(42.*angle),14.);
      col=mix(vec3f(.025,.29,.356),vec3f(.84,.43,.105),ribs);
      glow+=vec3f(.07,.35,.42)*panel;
      glow+=vec3f(.95,.5,.05)*pow(1.-abs(q.y-.06),52.);
    }else{
      glow+=vec3f(.91,.32,.08)*smoothstep(.94,.98,q.y)*step(q.y,.998);
    }
  }
  let light=vec3f(.39,.445,.571)*(.78+.22*n.y)+lit*sat(dot(n,sun))*vec3f(1.37,1.06,.86);
  let spec=pow(sat(dot(reflect(dir,n),sun)),32.);
  let c=col*light+glow+spec*lit*vec3f(.37,.27,.2);
  return Material(.018/(t*dot(dir,F.fw.xyz)),vec4f(atmo(c,t*dir),1.));
}
`,Se=2575e3,Ee=(s,d)=>Math.max(.58,Math.min(1.02,.49*d/s)),de=(s,d)=>{const w=s.U,T=w.map(P=>P*Se),U=T.map(P=>Math.round(P/4096)*4096),f=T.map((P,i)=>P-U[i]),S=Math.fround(Math.abs(w[0]*931+w[1]*83+w[2]*175)+.21),r=pe+(s.mode===3?d.length:s.mode===5||s.mode===2?fe:0),F=s.mode===3||s.mode===5?[-.69,.34,-.64]:[-.726,.453,.516];return{high:U,low:f,count:r,seed:S,light:F}};async function Ae(s,d,w,T,U,f=null){if(!navigator.gpu)throw Error("WebGPU is unavailable in this browser.");const S=f||await navigator.gpu.requestAdapter();if(!S)throw Error("No WebGPU adapter found.");const r=f?.device??await S.requestDevice();f||r.lost.then(e=>T("The graphics device stopped. "+e.message)),f||(r.onuncapturederror=e=>T(e.error.message)),f||r.pushErrorScope("validation");const F=f?.format??navigator.gpu.getPreferredCanvasFormat(),P=f?.context??s.getContext("webgpu");f||P.configure({device:r,format:F,alphaMode:"opaque"});const i=GPUBufferUsage,K=[];function v(e,o,t=i.STORAGE){const a=r.createBuffer({label:e,size:o,usage:t});return K.push(a),a}let{high:X,low:J,count:z,seed:Q,light:Z}=de(d,w);const x=v("planet frame",192,i.UNIFORM|i.COPY_DST),N=v("level origins",ie*16,i.STORAGE|i.COPY_DST),$=v("splat lattice",j*j*ie*16),V=v("stones and buildings",(pe+Math.max(fe,w.length))*48),ee=v("Drift footprints",Math.max(1,w.length)*48,i.STORAGE|i.COPY_DST),te=v("ice surfels",ze*32),k=v("indirect count",16,i.STORAGE|i.INDIRECT|i.COPY_SRC|i.COPY_DST),A=v("sensor",80,i.STORAGE|i.COPY_DST|i.COPY_SRC),R=v("probe readback",96,i.MAP_READ|i.COPY_DST),M=(e,o)=>r.queue.writeBuffer(e,0,o);w.length&&M(ee,Float32Array.from(w.flatMap(e=>[e.x,e.height*.5,e.z,[4,3,7,5,6][e.kind],e.rx,e.height*.5+.5,e.rz,e.kind,...e.color,1]))),M(k,new Uint32Array([4,0,0,0]));const he={cache:qe,probe:Pe,optics:ue,surfaces:be,objects:Ce},oe={};await Promise.all(Object.entries(he).map(async([e,o])=>{const t=r.createShaderModule({code:o,label:e}),a=(await t.getCompilationInfo()).messages.filter(l=>l.type==="error");if(a.length)throw Error(e+" "+a[0].lineNum+" "+a[0].message);oe[e]=t}));const b={},q=async(e,o,t,a=null,l=!1)=>{const u=oe[e],c={label:o,layout:"auto"},g=a?await r.createRenderPipelineAsync({...c,vertex:{module:u,entryPoint:o},fragment:{module:u,entryPoint:a,targets:[{format:F,...o==="plain"?{blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{}}}:{}}]},primitive:{topology:l?"triangle-list":"triangle-strip"},depthStencil:{depthWriteEnabled:!l||!!f,depthCompare:l?"always":Me("less"),format:"depth32float"}}):await r.createComputePipelineAsync({...c,compute:{module:u,entryPoint:o}}),p=t.flatMap((m,n)=>m?[{binding:n,resource:{buffer:m}}]:[]),h=r.createBindGroup({layout:g.getBindGroupLayout(0),entries:p});b[o]=(m,...n)=>{m.setPipeline(g),m.setBindGroup(0,h),a?o==="crystal"?m.drawIndirect(k,0):m.draw(...n):m.dispatchWorkgroups(...n)}};await Promise.all([q("cache","ground",[x,N,$]),q("cache","scenery",[x,null,null,V,ee]),q("cache","glacier",[x,null,null,null,null,te,k]),q("probe","probe",[x,V,A]),q("probe","resolve",[null,null,A]),q("optics","screen",[x],"heavens",!0),q("surfaces","plain",[x,N,$],"shadeDisc"),q("surfaces","crystal",[x,null,null,te],"shadeDisc"),q("objects","bodyVS",[x,V],"bodyFS")]);const ae=!f&&await r.popErrorScope();if(ae)throw Error(ae.message);const y={adapter:S.info?.description||S.info?.architecture||"WebGPU",bytes:K.reduce((e,o)=>e+o.size,0),bodies:z,levels:0,updates:0,ice:0,frames:0};let re=0,C,Y=!1,G=[],D=!1,O;const _=e=>d.mode===6&&Math.hypot(...e.eye)<125,L=(e,o,t)=>e.f??(_(e)?Math.min(.83,Math.max(.426,.456*t/o)):Ee(o,t)),W=new Uint32Array(20);W[16]=W[17]=4294967295;function H(e,o,t,a,l=0,u=!1,c=x){const{eye:g,fw:p,rt:h,up:m}=e,n=L(e,t,a);M(c,new Float32Array([...g,e.time??0,...p,n,...h,t/a,...m,0,...d.U,d.mode,...d.E,Q,...d.S,_(e)?0:z,...X,re,...J,0,...Z,0,...o,0,1/t,1/a,l,Number(u)]))}let ne=le();function me(e,o){const{n:t,dirty:a,changed:l,rows:u}=ne(e,o);return l&&M(N,new Float32Array(u)),y.levels=t,y.updates+=a,y.lastUpdates=a,{n:t,dirty:a}}let B=Promise.resolve();function ye(e,o=e.eye,t=!1){const a=B.then(()=>I(e,o,t));return B=a.catch(()=>{}),a}function ge(e){const o=B.then(async()=>{d=e,{high:X,low:J,count:z,seed:Q,light:Z}=de(d,w),d.mode===6&&!O&&(O=await U({device:r,format:F,measurement:A,uniform:x,make:v,write:M}),y.market=O.summary),y.bodies=z,ne=le(),Y=!1,D=!1,G=[],M(k,new Uint32Array([4,0,0,0]));const t={eye:[0,2,0],fw:[0,0,-1],rt:[1,0,0],up:[0,1,0]};return await I(t,t.eye,!0),I(t,t.eye,!1)});return B=o.catch(()=>{}),o}async function I(e,o,t,a=!0){const l=e.eye;let u=0;const c=_(e),g=!c&&!t&&!D;if(!c&&!t&&l[1]<8e3&&Math.hypot(...l)<39e4)for(let E=0;E<5;E++){const ve=Math.fround(.064*4**E),se=[l[0],l[2]].map(xe=>Math.floor(Math.fround(Math.fround(xe)/ve))).join(":");se!==G[E]&&(G[E]=se,u|=1<<E)}y.bodies=c?0:z,y.stoneBands=u,H(e,o,s.width,s.height,u,g),M(A,W);const p=r.createCommandEncoder(),h=p.beginComputePass();if((u||g)&&(b.scenery(h,Math.ceil(z/64)),D=!0),!t&&!Y&&d.mode===4&&(b.glacier(h,40,19,25),Y=!0),b.probe(h,c?1:Math.ceil(z/64)),!t&&c&&O.sense(p,h,e,o,L(e,s.width,s.height),s.width,s.height),b.resolve(h,1),h.end(),!a){r.queue.submit([p.finish()]);return}p.copyBufferToBuffer(A,0,R,0,80),p.copyBufferToBuffer(k,0,R,80,16),r.queue.submit([p.finish()]),await R.mapAsync(GPUMapMode.READ);const m=R.getMappedRange().slice(0);R.unmap();const n=new Float32Array(m);return t&&(re=n[0],G=[],D=!1),y.ice=new Uint32Array(m)[21],{datum:n[0],altitude:n[1],ice:n[2],ground:n[3],bed:n[4],landing:n[5],gallery:n[6],gap:n[8],step:n[9],object:n[10],range:n[11],blocked:n[12]!==0,propGap:n[13],nearest:n[14]}}function we(e,o){const t=s.width,a=s.height;if(H(e,e.eye,t,a),_(e)){const g=r.createCommandEncoder(),p=O.render(g,P.getCurrentTexture().createView(),e,L(e,t,a),t,a,H);return r.queue.submit([g.finish()]),y.frames++,p}(!C||C.width!==t||C.height!==a)&&(C?.destroy(),C=r.createTexture({size:[t,a],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}));const l=r.createCommandEncoder(),u=e.eye[1]<115e3&&Math.hypot(...e.eye)<39e4;if(u){const{n:g,dirty:p}=me(e.eye,o);if(p){const h=l.beginComputePass();b.ground(h,Math.ceil(j/8),Math.ceil(j/8),g),h.end()}}const c=l.beginRenderPass({colorAttachments:[{view:P.getCurrentTexture().createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]}],depthStencilAttachment:{view:C.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:f?"store":"discard"}});return b.screen(c,3),u&&(b.plain(c,4,ce*ce*y.levels),d.mode===4&&Math.hypot(...e.eye)<4100&&b.crystal(c),o<6100&&b.bodyVS(c,4,z)),c.end(),r.queue.submit([l.finish()]),y.frames++,C}return{sense:ye,render:we,relocate:ge,stats:y,device:r,populate:(e,o)=>I(e,e.eye,!1,o)}}export{Ee as lensScale,Ae as planetGPU};
