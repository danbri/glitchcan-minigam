import{U as g,W as F,X as E,Y as H,Z as W,c as U,$ as Y,a0 as N,a1 as V,a2 as q,a3 as j,a4 as Q,V as v,M as _,a5 as X,a6 as J,a7 as Z}from"./index-C32FKMy7.js";const C={coat:g.Torso|g.LegL|g.Head|g.Skirt|g.Scarf,suit:g.Torso|g.LegL|g.Bubble|g.Pack,android:g.ShellTorso|g.Halo},k=[[.89,.35,.042],[.024,.29,.32],[.76,.078,.031]],z=[.88,.72,.47],G=[.038,.027,.026];function $(e,l){const c=Math.abs(l|0)%k.length,i=k[c],a=c===1?k[0]:z,t=c===0?z:i;return{skin:e==="coat"?[[.72,.4,.22],[.37,.16,.084],[.57,.26,.13]][c]:G,hair:[[.055,.021,.015],[.024,.014,.012],[.28,.21,.15]][c],upper:i,coat:e==="android"?t:e==="suit"?a:i,lower:e==="android"?[.56,.27,.083]:e==="suit"?i:[.032,.06,.084],hat:a,shoe:G,glass:[.012,.065,.085],band:e==="suit"?[.24,.15,.077]:a,light:c===0?[.18,.94,1]:[1,.51,.08]}}function K(e,l){for(const t of[e.ArmL,e.ArmR]){const r=t.children.find(o=>o.params.color==="skin");r.params.color="shoe"}const c=t=>t.map(r=>r*l),i=(t,r,o)=>({type:"ellipsoid",transform:{translate:c(t)},params:{radii:c(r),color:o}}),a=(t,r,o,p)=>({type:"material",params:{color:p,finish:"cloth"},child:{type:"taper",params:{start:t,end:r,r1:o,r2:o}}});e.Scarf.children.pop(),e.Lapels={type:"transform",transform:{translate:"chest",rotate:"bodyTurn",scale:"bodyS"},child:{type:"union",children:[a([-.11,.08,.06],[.074,.011,.116],.038,"hat"),a([.117,.074,.045],[-.068,-.018,.143],.037,"hat"),a([-.065,-.018,.143],[-.096,-.223,.167],.032,"hat"),...[0,1,2].map(t=>a([-.028,-.087*t-.108,.147+.015*t],[.046,-.087*t-.108,.147+.015*t],.012,"shoe"))]}},e.Face={type:"transform",transform:{translate:"head",rotate:"headTurn"},child:{type:"union",children:[...[-1,1].flatMap(t=>[i([t*.33,.045,.92],[.144,.081,.058],z),i([t*.318,.048,.976],[.065,.077,.037],"hair"),i([t*.31-.018,.081,1.009],[.018,.021,.011],z),i([t*.34,.21,.915],[.163,.04,.029],"hair"),i([t*.69,-0,.6],[.127,.46,.145],"hair")]),i([-.19,.658,.724],[.49,.18,.145],"hair"),i([.36,.63,.696],[.31,.23,.15],"hair"),i([0,-.12,.97],[.105,.165,.139],"skin"),i([0,-.44,.905],[.154,.026,.025],[.29,.032,.025])]}}}function ee(e,l=0){if(!Object.hasOwn(C,e))throw RangeError("Unknown settler "+e);const c=e==="coat"?l%3===1?g.Hood|g.Bag:g.Hat:0,i={outfit:e==="suit"?"loper":e,features:C[e]|c},a=F(E(l,{gravity:1.35}),i.outfit),t=$(e,l),r=new Float32Array(H*3),o=e==="coat"?W(a):0,p={};let w=0;function x(s,h=0,m=0){const f=Math.min(q,Math.max(-q,h)),y=Math.max(0,Math.min(1,m)),b=(l===1||l===2?-.18:0)+.065*y*Math.sin(s*3+l);Y(r,a,{t:s,lookYaw:f,lookPitch:b,talk:.35*y,gesture:y,sit:.13,handClearance:o,groundL:w,groundR:w}),N(p,r,a,{t:s,yaw:f,seed:l,look:i,palette:t,ground:w}),e==="coat"&&p.bagAt&&(p.bagAt[0]+=.09*p.bodyS,p.bagAt[2]+=.2*p.bodyS);for(const d of[p.capTurn,p.headTurn])d[0]=b*180/Math.PI,d[1]=f*180/Math.PI;return p}const{lHeel:A,lToe:P,wShoe:T,wSole:S}=x(0);w=Math.max((S??T)-A[1],(S?.92*S:.85*T)-P[1]);const M=V("near");for(const s in M)g[s]&i.features||delete M[s];if(e==="coat"&&K(M,a.headR),e==="suit"){const s=(m,f,y,b,d,B="fitting")=>({type:"material",params:{color:d,finish:B},child:{type:"box",params:{size:[y,b,.009],round:.004},transform:{translate:[m,f,-.078]}}});M.Battery={type:"transform",transform:{translate:"packAt",rotate:"packTurn",scale:"bodyS"},child:{type:"union",children:[s(0,.03,.081,.093,"shoe"),...[-1,1].map(m=>s(.105*m,0,.009,.168,"lower")),...[0,1,2,3].map(m=>s(0,m*.03-.024,.063,.006,"band")),s(0,-.126,.07,.012,"light","lamp")]}};const h=(m,f,y)=>({type:"material",params:{color:y,finish:"fitting"},child:{type:"torus",params:{major:f,minor:.008},transform:{translate:[0,m,.011]}}});M.HelmetSeal={type:"transform",transform:{translate:"capAt",rotate:"capTurn",scale:"bodyS"},child:{type:"union",children:[h(.115,.126,"lower"),h(-.084,.125,"shoe"),h(-.1,.11,"band")]}},M.Earphones={type:"transform",transform:{translate:"capAt",rotate:"capTurn",scale:"bodyS"},child:{type:"union",children:[-1,1].map(m=>({type:"material",params:{color:"coat",finish:"fitting"},child:{type:"ellipsoid",transform:{translate:[m*.15,0,-.012]},params:{radii:[.026,.073,.076]}}}))}}}const n={type:"union",children:Object.keys(M).map(s=>({type:"ref",id:s}))},u=U({fieldVersion:1,defs:M,root:n,channels:x(0)});return{program:u,pose:(s,h=0,m=0)=>u.update(x(s,h,m))}}const te=`
// Supply the same lamp and night levels as a fleet instance. The sun has
// already been rotated into the actor frame in camera().
@fragment fn night(input:Tile)->Fragment {
 pose.turn=vec4f(0.,0.,0.,1.);
 pose.light=vec4f(.95,.14,0.,0.);
 var hit=traceAt(input,input.id,camera.vp,camera.eye.xyz);
 // m_tone encodes display levels. Recover its linear output before the
 // Wharf HDR pass applies the river's exposure and transfer function.
 if(camera.control.x==4.){
   let a=max(.0001,hit.color.a);
   let x=pow(max(hit.color.rgb/a,vec3f(0.)),vec3f(2.2));
   let radiance=min(x,vec3f(.6))-.4*log(clamp((1.-x)*2.5,vec3f(.001),vec3f(1.)));
   hit.color=vec4f(radiance*a,hit.color.a);
 }
 return hit;
}
struct Query { before:vec4f, aim:vec4f }
@group(0) @binding(3) var<uniform> probe:Query;
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
@group(0) @binding(4) var<storage,read_write> result:Record;
// A retreat from Parkie used to hit a different part of the same body.
// Compare union minima in micrometres, as in Planet.actor_escape/actor_stop.
struct Sweep {old:atomic<i32>,along:atomic<i32>}
@group(0) @binding(9) var<storage,read_write> sweep:Sweep;
@compute @workgroup_size(1)
fn resolveContact(){
 if(atomicLoad(&sweep.along)+10<atomicLoad(&sweep.old)){atomicOr(&result.blocked,4u);}
}
@compute @workgroup_size(32)
fn check(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&regions)){return;}
 let g=regions[id.x];
 if(g.info.y<1.){return;}
 let eye=camera.eye.xyz;
 let dir=probe.aim.xyz;
 let k=u32(probe.aim.w);
 let scale=probe.before.w;
 let bound=length(max(max(g.low.xyz-eye,eye-g.high.xyz),vec3f(0.)))*scale;
 let delta=eye-probe.before.xyz;
 if(bound<max(3.,length(delta)*scale+.1)){
   let d=regionDistance(g.info,eye)*scale;
   atomicMin(&result.gap,(u32(clamp(20.+d,0.,1000.)*10000.)<<4u)|k);
   if(bound<length(delta)*scale+.1 && length(delta)>0.){
     let old=regionDistance(g.info,probe.before.xyz)*scale;
     atomicMin(&sweep.old,i32(old*1e6));
     for(var i=1;i<=8;i++){
       let q=mix(probe.before.xyz,eye,f32(i)*.125);
       let gap=regionDistance(g.info,q)*scale;
       atomicMin(&sweep.along,i32(gap*1e6));
     }
   }
 }
 let span=slab(eye,dir,g.low.xyz,g.high.xyz);
 if(span.y<=max(0.,span.x)){return;}
 let t=traceInterval(g.info,eye,dir,max(.00001,span.x),span.y);
 if(t>=0.){atomicMin(&result.ray,(u32(min(t*scale,20000.)*1000.)<<4u)|k);}
}
`;function ae(e){return new v(.53+.16*Math.sin(e*.62),2.07+.29*Math.cos(e*1.24)+.068*Math.sin(4.1*e),1.42+.22*Math.cos(e*.62))}const L=new v(0,1,0);function R(e,l,c,i,a,t=1){const r=new _().makeRotationY(a).scale(new v(t,t,t)).setPosition(c,0,i);return{...e,code:l,scale:t,yaw:a,matrix:r,inverse:r.clone().invert()}}function oe(){const e=U(X),l=U(J),c={program:e,pose(a){const t=Math.sin(a*1.53),r=.5+.5*Math.sin(a*.62);e.update({head:[.18+.23*r,3.83+.12*t-.18*r,4.12],neck:[.12,3.91+.085*t,3.65],headTurn:[10+5*r+2*t,12+15*r,3-6*r],spread:.43+.035*t,beat:.085*t,blink:Math.pow(Math.max(0,Math.sin(a*1.27+1.3)),150),fire:.16+.39*r,jaw:.2+.064*t,lookX:.41*r,lookY:-.32,breath:.54+.4*t,wind:.13*Math.cos(a*1.2)})}},i={program:l,pose(a){l.update(Z({time:a,look:-.18+.25*Math.sin(a*.62),wave:.19+.56*Math.pow(.5+.5*Math.sin(a*.62),3),scowl:.18}))}};return[R(c,8,-1.35,-3.4,.135,.78),R(i,9,1.43,1.64,-.9,1),...[[-1.92,1.68,2.41,1,"coat"],[-2.74,1.17,2.2,2,"suit"],[3.23,1.21,-1.76,3,"android"],[-3.5,-2,1,5,"coat"],[4,-2.3,-.98,7,"suit"],[-5.4,1,-1.5,8,"android"],[4.72,1.43,-1.71,9,"coat"]].map(([a,t,r,o,p])=>{const w=ee(p,o);return R({...w,pose(x){w.pose(x,.18*Math.sin(.91*x+o),.32*Math.max(0,Math.sin(.72*x+o)))}},p==="android"?13:12,a,t,r)})]}function re({eye:e,rt:l,up:c,fw:i},a,t){const r=(o,p)=>[...o.map(w=>w/p),-o.reduce((w,x,A)=>w+x*e[A],0)/p];return new _().set(...r(l,a*t),...r(c,a),0,0,0,.018,...r(i,1))}function O(e,l,c,i,a){const t=re(l,c,i/a).multiply(e.matrix),r=new v(...l.eye).applyMatrix4(e.inverse),o=new Float32Array(52);t.toArray(o),r.toArray(o,16);const p=new v(-.65,.74,.4).normalize().applyAxisAngle(L,-e.yaw);return ae(l.time||0).applyMatrix4(e.inverse).toArray(o,20),o[23]=1.04,e.code===12&&p.set(-.46,.66,.74).normalize(),p.toArray(o,24),o.set([.84,.63,.45,.56],28),o[32]=e.code===8?1:5,e.code!==8&&(o.set([.17,.34,.64,1],20),o.set([.91,.56,.32,e.code===9?.55:.38],28)),e.animal&&(new v(-932.3,5.8,19.3).applyMatrix4(e.inverse).toArray(o,20),o[23]=l.lamp,new v(...l.key).applyAxisAngle(L,-e.yaw).toArray(o,24),o.set(l.tint,28),o.set([4,0,e.yaw,e.animal],32)),o[33]=(e.animal?2*c:.17)/a,o[34]=e.yaw,e.animal||(o[35]=e.code===8?0:.88),new _().makeTranslation(-r.x,-r.y,-r.z).multiply(t.invert()).toArray(o,36),o}async function ie(e,l,c,i=oe()){const a=[];for(const n of i){const u=n.matrix.elements[12],s=n.matrix.elements[14];if(!n.animal)if(n.code===8){a.push(u,s,2.34,3.46);for(const h of n.program.visibleGroups){const m=h.shapes[0];if(!m.layerId.endsWith("/Paw/Toe"))continue;const f=m.center.clone().applyMatrix4(n.matrix);a.push(f.x,f.z,.24,.48)}}else a.push(u,s,n.code===9?.61:.39,.45)}const t=e.createShaderModule({label:"Orchid Walk · Lucid fields",code:j()+te}),r=(await t.getCompilationInfo()).messages.filter(n=>n.type==="error");if(r.length)throw Error("Orchid fields "+r[0].lineNum+" "+r[0].message);const[o,p,w]=await Promise.all([e.createRenderPipelineAsync({layout:"auto",vertex:{module:t,entryPoint:"quad"},fragment:{module:t,entryPoint:"night",targets:[{format:l}]},primitive:{topology:"triangle-strip"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}}),e.createComputePipelineAsync({layout:"auto",compute:{module:t,entryPoint:"check"}}),e.createComputePipelineAsync({layout:"auto",compute:{module:t,entryPoint:"resolveContact"}})]),x=(n,u)=>e.createBindGroup({layout:n.getBindGroupLayout(0),entries:u.flatMap((s,h)=>s?[{binding:h,resource:h===6?s:{buffer:s}}]:[])}),A=n=>e.createBuffer({size:n,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),P=e.createBuffer({size:8,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),T=new Int32Array([55e3,55e3]),S=x(w,[null,null,null,null,c,null,null,null,null,P]),M={device:e,fieldMode:"portable"};for(const n of i){n.batch=Q(M,n.program,!1);const{shapes:u,ranges:s,rests:h}=n.batch.portableInputs,m=n.query=A(32);n.views=Array.from({length:n.animal?3:2},()=>A(208)),n.test=x(p,[n.views[0],u,s,m,c,null,null,null,h,P]),n.groups=[],n.bind=(f,y)=>x(o,[n.views[f],u,s,null,null,null,y,null,h])}return{actors:i,contacts:a,sweep:P,beginSweep(){e.queue.writeBuffer(P,0,T)},update(n,u,s,h,m,f,y,b){for(const d of i){d.pose(m,s);const B=O(d,s,f,y,b);d.batch.encode(n,B.subarray(0,36),null);const I=new v(...h).applyMatrix4(d.inverse),D=new v(...s.fw).transformDirection(d.inverse);e.queue.writeBuffer(d.query,0,new Float32Array([...I,d.scale,...D,d.code])),e.queue.writeBuffer(d.views[0],0,B),u.setPipeline(p),u.setBindGroup(0,d.test),u.dispatchWorkgroups(Math.ceil(d.batch.count/32))}u.setPipeline(w),u.setBindGroup(0,S),u.dispatchWorkgroups(1)},render(n,u,s,h,m,f,y){n.setPipeline(o);for(const b of i)e.queue.writeBuffer(b.views[u],0,O(b,s,h,m,f)),b.groups[u]?.depth!==y&&(b.groups[u]={depth:y,bind:b.bind(u,y)}),n.setBindGroup(0,b.groups[u].bind),n.draw(4,b.batch.count)}}}export{ie as c,ae as m,R as p,re as v};
