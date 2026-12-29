import{d as G,s as I,a as H}from"./heath-wardrobe-CKrDzMb8.js";import{f as X,p as J}from"./planet-light-B7o2ak0a.js";const Y={human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},B=[0,1,1,1,1,1,1,1,1,1,1,1];function l(e,s,i,h,r,o,a){const[d,x,m,c,f,u,y]=a??[],n=Y.human[s];return{name:e,id:e.toLowerCase(),form:s,...n,kg:i,swing:h,pace:r,shape:o,depth:a?{thigh:d,calf:x,arm:m,abdomen:c,glutes:f,jaw:u,chest:y}:n.depth}}const E=[l("Mira","F",110,1,1,B),l("Leon","M",110,1.12,.98,B),l("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),l("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),l("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),l("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),l("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),l("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),l("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),l("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),l("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),l("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])];({...E[0]});const v={...l("Ana","F",74,1.13,1.045,[-49,.957,1.045,.948,.94,1.035,.95,1.055,.965,.942,1.045,1],[.82,1.13,1.08,.71,.95,1.1,.9]),face:.75,look:"flight"};E.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,s,i,h],r)=>{const o=E[e],a=o.shape.slice();a[0]+=r%2?-38:20;for(const d of[2,4,5,8,9])a[d]*=h;return{...o,id:["Dev","Anna","Jane","Saleh"][r],source:o.id,uniform:s,shape:a,kg:i,face:e+24}}));const Q=(e,s,i)=>`
fn variate(seed:f32)->vec4f{
  return fract(sin((seed+1.)*vec4f(17.23,12.51,6.93,4.87))*1003.)-.5;
}
// Measured on the original surfaces. In the F scan the nose is 13 mm
// off the atlas centre. All displacements are continuous across UV seams.
fn sculpt(p:vec3f,interest:f32)->vec3f{
  let f=lens.female;
  let person=u32(lens.face)%12u;
  let side=p.z+select(.013,-.013,person==5u||person==8u)*f;
  let z=abs(side);
  let a=variate(lens.face);
  let b=variate(lens.face+44.);
  let lip=1.555-.017*f;
  let front=smoothstep(.035,.091,p.x)*smoothstep(1.471,1.521,p.y)*(1.-smoothstep(1.63,1.69,p.y));
  let eye=1.-smoothstep(.006,.035,abs(p.y-1.619));
  let nose=(1.-smoothstep(.002,.031,z))*(1.-smoothstep(.007,.043,abs(p.y-1.59+.014*f)));
  let mouth=(1.-smoothstep(.028,.052,z))*(1.-smoothstep(.005,.029,abs(p.y-lip)));
  let chin=1.-smoothstep(lip-.021,lip,p.y);
  let cheek=smoothstep(.012,.054,z)*(1.-smoothstep(.006,.042,abs(p.y-lip-.029)));
  let orbit=eye*smoothstep(.0,.024,z)*(1.-smoothstep(.041,.067,z));
  let id=select(1.,0.,lens.face<=.75);
  let shape=id*vec3f(.014*a.x*nose+.022*a.y*cheek+.013*a.z*chin+.007*b.z*orbit,
    .010*b.x*orbit+.007*b.y*mouth-.014*b.w*chin+.007*a.x*nose,
    side*(.32*a.w*mouth+.22*b.z*orbit+.26*b.y*chin+.38*b.x*nose));
  let effort=clamp(${s},0.,1.);
  let corner=mouth*smoothstep(.002,.029,z);
  let brow=orbit*smoothstep(1.616,1.637,p.y);
  let smile=id*clamp(.65*b.w-.25*f,-.55,.4)+.36*interest-.52*effort;
  let motion=vec3f(.003*cheek*smile,
    .009*corner*smile+.004*cheek*smile+.006*brow*(interest+effort)-.003*effort*chin,
    side*.11*smile*corner);
  let portrait=vec3f(.001*nose+.005*cheek+.002*chin-.002*orbit+.004*mouth,
    (.001+.068*(z-.034))*orbit+.001*mouth-.006*corner,side*(.044*cheek+.04*chin-.04*mouth));
  let ana=vec3f(.009*nose-.008*cheek+.007*chin-.005*orbit,
    (-.003-.073*(z-.034))*orbit-.009*chin-.004*mouth-.003*corner,side*(.12*nose+.095*orbit-.085*mouth));
  return front*(shape+motion+select(vec3f(0.),portrait,lens.face==.5)+select(vec3f(0.),ana,lens.face==.75));
}

// Only the native UV islands can have eyelids. Sample the actual adjacent
// skin as the lid travels across the eye. Time freezes with the solver.
fn lids(col:vec3f,uv:vec2f,layer:i32)->vec3f{
  let f=lens.female>.5;
  let size=select(256.,1024.,f);
  let right=uv.x>select(.5,.495,f);
  let centre=select(vec2f(select(90.,164.,right),191.),
    select(vec2f(482,839.5),vec2f(528,843.5),right),f);
  var q=uv*size-centre;
  q.y*=select(-1.,1.,f);
  if(abs(q.x)>14.||abs(q.y)>8.){return col;}
  let t=${e};
  let span=3.72+1.65*variate(lens.face+27.).z;
  let tick=fract(t/span+fract(.38+lens.face*.231))*span;
  let close=smoothstep(.0,.066,tick)*(1.-smoothstep(.085,.204,tick));
  // Balancing needs vision. Reserve the protective blink for ball impacts.
  let alarm=looking().z;
  let blink=select(max(close,min(.81,${s}*1.5)),close,${i})*(1.-alarm);
  // The two scans have opposite UV directions in both eyes. Move the
  // interior of the palpebral opening and leave its corners anchored.
  var tracked=col;
  let turn=looking().xy;
  let maskEye=1.-smoothstep(.46,1.,length(q/vec2f(11.,4.7)));
  let sampleUV=uv+vec2f(7.,-5.)*turn*select(-1.,1.,f)/size;
  if(maskEye>0.&&dot(turn,turn)>.00001){
    let colour=textureSampleLevel(fabrics,finish,sampleUV,layer,0.).rgb;
    tracked=mix(col,colour,maskEye);
  }
  if(alarm>.02&&f&&abs(q.x)<13.){
    let open=alarm*(1.-smoothstep(6.,13.,abs(q.x)))*(1.-smoothstep(4.,8.,abs(q.y)));
    let iris=textureSampleLevel(fabrics,finish,sampleUV-vec2f(0.,.27*open*q.y/size),layer,0.).rgb;
    return mix(tracked,iris,open);
  }
  if(blink<.015){return tracked;}
  let x=q.x/select(13.,11.,f);
  let y=q.y-1.9*x*x;
  let h=4.6*max(0.,1.-x*x);
  let edge=mix(-h,h,blink);
  let mask=(1.-smoothstep(.63,1.06,abs(x)))*(1.-smoothstep(h+.25,h+2.,abs(y)));
  let lidUV=uv+vec2f(0.,select(1.,-1.,f)*(y+h+1.6)/size);
  let lid=textureSampleLevel(fabrics,finish,lidUV,layer,0.).rgb;
  let lash=1.-smoothstep(.17,1.25,abs(edge-y));
  return mix(tracked,lid*(1.-.54*lash),mask*(1.-smoothstep(edge,edge+1.,y)));
}
fn complexion(base:vec3f,p:vec3f,layer:i32,uv:vec2f,skin:bool)->vec3f{
  let female=lens.female>.5;
  let id=u32(lens.face)%12u;
  let hair=select(layer==4,layer==0&&uv.x<.43&&uv.y>.71875&&p.y>1.39,female);
  if(hair){
    // A little of the original cream collar is baked into the very
    // tips of the scan. Keep its luminance out of the shortened bobs.
    let end=smoothstep(1.47,1.55,p.y);
    let fibre=mix(min(base,vec3f(.098,.053,.036)),base,end);
    if(lens.face==.5){return fibre*vec3f(.47,.44,.48);}
    if(lens.face==.75){return fibre*vec3f(.066,.087,.121)+vec3f(.004,.005,.007);}
    if(id<2u){return fibre;}
    let dye=array<vec3f,12>(
      vec3f(1),vec3f(1),vec3f(.86,.61,.48),vec3f(.89,.85,.88),
      vec3f(.48,.38,.35),vec3f(1.85,.9,.57),vec3f(.28,.30,.36),vec3f(.38,.30,.24),
      vec3f(.62,.46,.42),vec3f(2.2,1.43,.72),vec3f(1.23,1.13,1.05),vec3f(1.68,1.59,1.55))[id];
    let lift=array<f32,12>(1,1,.82,.59,1.2,.85,1.16,1.21,1.,.77,.59,.57)[id];
    let light=min(.29,dot(fibre,vec3f(.23,.68,.09)));
    return dye*pow(max(light,.0002),lift);
  }
  let native=select(layer==1||layer==2,layer==0,female);
  let extremity=p.y<.81&&abs(p.z)>.18;
  if(!skin&&(!native||(p.y<1.446&&!extremity))){return base;}
  let tint=array<vec3f,12>(
    vec3f(1.14,.96,.85),vec3f(1.07,.88,.79),vec3f(1.16,1.01,.93),vec3f(.66,.4,.31),
    vec3f(.81,.6,.47),vec3f(1.21,1.1,.99),vec3f(.39,.22,.16),vec3f(.53,.37,.28),
    vec3f(1.02,.84,.73),vec3f(1.28,1.16,1.12),vec3f(.52,.31,.22),vec3f(1.16,.95,.88))[id];
  var col=base*select(tint,vec3f(1),id<2u);
  var eyeUV=uv;
  // The fringe and forehead share a boundary. Lifting it adds skin
  // above the eyes. Keep the eyelids at their measured height rather
  // than stretching the pixels across the new strip of forehead.
  if(native&&(lens.face==.5||lens.face==.75)&&p.y>1.614&&p.x>.08){
    let u=uv.x*1024.;
    let top=840.+.089*(u-483.)-(p.y-1.618)*560.;
    let remap=vec2f(uv.x,max(top,834.)/1024.);
    let eyelid=textureSampleLevel(fabrics,finish,remap,layer,0.).rgb;
    let skinTone=textureSampleLevel(fabrics,finish,vec2f(506.,835.)/1024.,layer,0.).rgb;
    let forehead=mix(eyelid,skinTone,smoothstep(1.622,1.630,p.y));
    let repair=smoothstep(1.614,1.624,p.y)*smoothstep(.08,.115,p.x);
    col=mix(col,forehead,repair);
    eyeUV=mix(uv,vec2f(remap.x,top/1024.),repair);
  }
  // Rejoin the two scanned lip margins, preserving their native colour
  // and the surrounding philtrum. Local coordinates in the F atlas.
  // Mira2 closes her mouth at rest. Ana keeps a slight asymmetric smile.
  if(native&&(lens.face==.5||lens.face==.75)){
    let ana=lens.face==.75;
    let u=uv*1024.-vec2f(501.5,880.);
    let x=u.x/17.5;
    let y=u.y-.98*x;
    let seam=select(.4-1.35*x*x,-.7*x*x-.66*x,ana);
    let mask=(1.-smoothstep(.88,1.23,abs(x)))*(1.-smoothstep(5.5,9.,abs(y)));
    if(mask>0.){
      let span=max(0.,1.-x*x);
      let surprised=looking().z;
      let gap=mix(select(.0,.84,ana),2.37,surprised)*span;
      let opening=max(0.,2.37*span-gap);
      let d=y-seam;
      let slide=1.-smoothstep(.0,8.,abs(d));
      let offset=select(-1.,1.,d>0.)*opening*slide;
      let src=uv+vec2f(0.,(offset-seam*slide)/1024.);
      let lip=textureSampleLevel(fabrics,finish,src,layer,0.).rgb;
      let rose=1.-smoothstep(1.5,6.2,abs(y));
      let tint=mix(lip,lip*vec3f(.82,.64,.60),rose);
      let crease=(1.-smoothstep(.16,.96,abs(d)))*span*select(.76,.24,ana);
      let aperture=length(vec2f(x*1.42,(d-.4)/4.35));
      let parting=surprised*(1.-smoothstep(.79,1.07,aperture));
      col=mix(col,mix(tint*(1.-crease),vec3f(.053,.012,.012),.9*parting),mask);
    }
  }
  if(lens.face==.5){
    let cheek=1.-smoothstep(.012,.046,length(vec2f(p.y-1.58,abs(p.z+.013)-.053)));
    if(native&&p.x>.085&&p.y>1.623){
      let z=abs(p.z+.013);
      let arc=abs(p.y-1.638-.006*sin((z-.021)*76.));
      let mask=smoothstep(.009,.022,z)*(1.-smoothstep(.048,.069,z));
      col=mix(col,vec3f(.064,.030,.018),.74*mask*(1.-smoothstep(.001,.005,arc)));
    }
    col*=vec3f(1.06,.94,.87)+cheek*vec3f(.13,-.04,-.03);
  }
  if(lens.face==.75){
    col*=vec3f(.79,.648,.57);
    if(native&&p.x>.084&&p.y>1.52){
      let z=abs(p.z+.013);
      let band=(1.-smoothstep(.012,.041,abs(p.y-1.583)))*smoothstep(.009,.047,z);
      let spot=vec2f(p.z,p.y)*186.;
      let seed=flecks(vec3f(floor(spot),41.));
      let radius=length(fract(spot)-.5);
      col*=1.-.48*band*smoothstep(.66,.93,seed)*(1.-smoothstep(.06,.29,radius));
      let brow=abs(p.y-1.634-.007*sin((z-.014)*60.));
      let mask=smoothstep(.006,.019,z)*(1.-smoothstep(.048,.067,z));
      col=mix(col,vec3f(.024,.015,.013),.87*mask*(1.-smoothstep(.002,.006,brow)));
    }
  }
  if(native&&p.y>1.58&&p.y<1.65&&p.x>.055){return lids(col,eyeUV,layer);}
  return col;
}
`,Z=`// Rest-space tailoring before pose. Keep measurements of the source
// for tissue lookup. Don't scale the shoe or move the planted ankle.
fn proportions(p:vec3f,arms:f32,legs:f32,hard:bool,athlete:bool)->vec3f{
  let l=lens.lengths;let b=lens.build;let h=lens.features;
  let y=p.y;
  let chest=smoothstep(1.02,1.33,y);
  let hips=smoothstep(.47,.86,y);
  let crown=smoothstep(1.405,1.53,y);
  let belt=smoothstep(.765,.982,y)*(1.-smoothstep(1.05,1.29,y));
  let girth=mix(1.,b.z,smoothstep(.116,.292,y));
  let side=sign(p.z);
  let shoulder=l.x*.001;
  let jaw=1.-smoothstep(1.51,1.61,y);
  let face=mix(h.x,h.y,jaw);
  let nose=smoothstep(.047,.106,p.x)*(1.-smoothstep(.018,.054,abs(p.z)));
  let headDepth=select(mix(1.,h.z,nose),1.,hard);
  let width=mix(mix(l.w,l.z,chest),select(face,1.,hard),crown);
  let depth=mix(mix(l.w,b.y,chest),headDepth,crown);
  var body=vec3f(p.x*mix(girth,depth,hips),
    y+shoulder*smoothstep(.9,1.345,y),p.z*mix(1.,width,hips));
  // Distribute girth around the trunk, with more abdominal volume
  // forward of the spine. Share that contour with the clothing.
  body.x+=p.x*belt*(b.x-l.w)*mix(.5,1.32,smoothstep(-.08,.08,p.x));
  body.z+=p.z*belt*(b.x-l.w)*.72+
    (p.z-side*.087)*(girth-1.)*(1.-hips);
  let z=select(.215,.237,athlete);
  let armScale=mix(1.,b.w,smoothstep(.8,1.19,y));
  let offset=(l.z-1.)*z+max(0.,b.x-l.z)*.089;
  let sleeve=vec3f((p.x+.021)*armScale-.021,
    1.346+shoulder+(y-1.346)*l.y,p.z+side*offset+(p.z-side*z)*(armScale-1.));
  return mix(body,sleeve,arms);
}
`,ee=`fn flecks(p:vec3f)->f32{
  let a=fract(p*.1031);
  let b=a+dot(a,a.yzx+33.33);
  return fract((b.x+b.y)*b.z);
}
`;async function te(e,s){const[i,h,r,o]=new Uint32Array(s,0,4);let a=16+h*24+r*4;if(i!==826820428||a>s.byteLength||o<1||o>5)throw Error("Invalid clothed model.");const d=e.createTexture({size:[1024,1024,o],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),x=new DataView(s),m=document.createElement("canvas");m.width=m.height=1024;const c=m.getContext("2d");for(let f=0;f<o;f++){const u=x.getUint32(a,!0);a+=4;const y=await createImageBitmap(new Blob([new Uint8Array(s,a,u)]));a+=u;for(let n=0;n<8;n++){const p=1024>>n;c.clearRect(0,0,p,p),c.drawImage(y,0,0,p,p),e.queue.copyExternalImageToTexture({source:m},{texture:d,mipLevel:n,origin:[0,0,f]},[p,p])}y.close()}if(a!==s.byteLength)throw Error("Unexpected model trailer.");return{atlas:d,vertices:h,n:r}}const se=[-.89,I,2.82];function ae(e){return G(e,v.form,v.look,v.id)}const oe=[0,4,8].map(e=>"vec4f("+v.shape.slice(e,e+4).join(",")+")").join(","),le=(e,s)=>X+J+`
struct Fit {female:f32,face:f32,lengths:vec4f,build:vec4f,features:vec4f}
const lens=Fit(1.,${v.face},${oe});
const anchor=vec3f(${e?[0,I,0]:se});
const heading=${e?"0.":"-.32"};
struct Thread {xy:u32,zl:u32,n:u32,uv:u32,weights:u32,extra:u32}
struct Posed {pos:vec4f,n:vec4f}
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
struct Sweep {old:atomic<i32>,along:atomic<i32>}
@group(0) @binding(1) var<storage,read> cut:array<Thread>;
@group(0) @binding(2) var<storage,read_write> pose:array<Posed>;
@group(0) @binding(3) var<storage,read> model:array<Posed>;
@group(0) @binding(4) var<storage,read> indices:array<u32>;
@group(0) @binding(5) var<storage,read_write> result:Record;
@group(0) @binding(6) var fabrics:texture_2d_array<f32>;
@group(0) @binding(7) var finish:sampler;
@group(0) @binding(8) var<uniform> moth:vec4f;
@group(0) @binding(9) var<storage,read_write> sweep:Sweep;
@group(0) @binding(10) var occlusion:texture_depth_2d;
@group(0) @binding(11) var compare:sampler_comparison;
${e?"@group(0) @binding(12) var<storage,read> hands:array<Posed>;":""}
fn rest(v:Thread)->vec3f{
 return .0001*vec3f(vec3i(bitcast<i32>(v.xy<<16u)>>16u,bitcast<i32>(v.xy)>>16u,bitcast<i32>(v.zl<<16u)>>16u));
}
fn layerOf(v:Thread)->i32{return abs(bitcast<i32>(v.zl)>>16u)-2;}
fn turn(a:f32,v:vec2f)->vec2f{return cos(a)*v+sin(a)*vec2f(-v.y,v.x);}
fn yaw(v:vec3f,a:f32)->vec3f{return vec3f(turn(a,v.xz),v.y).xzy;}
fn pitch(v:vec3f,a:f32)->vec3f{return vec3f(turn(a,v.xy),v.z);}
fn watch()->vec2f{
 let d=yaw(moth.xyz-anchor-vec3f(.08,1.55,0),-heading);
 return vec2f(atan2(d.z,d.x),atan2(d.y,length(d.xz)));
}
fn looking()->vec3f{return vec3f(watch()*vec2f(.31,.36),0.);}
${Z}
${ee}
${Q("F.eye.w","0.","true")}

// One small performance for this encounter. The glove rises when the
// lamp moth dips beside Squibb. Both views and the query read this pose.
@compute @workgroup_size(64) fn dress(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&cut)){return;}
 let v=cut[id.x];let p=rest(v);
 let weights=unpack4x8unorm(v.weights);
 let extra=unpack4x8unorm(v.extra);
 let norm=unpack4x8snorm(v.n);
 let arms=weights.w+extra.x;
 let legs=dot(weights.xyz,vec3f(1.));
 let side=sign(p.z);
 let piece=i32(round(127.*norm.w));
 let hard=piece==${H};
 let t=F.eye.w;
 let look=watch();
 var q=proportions(p,arms,legs,hard,extra.y>.5);
 var n=norm.xyz;
${e?"":" if(p.y>1.46 && layerOf(v)<16){q+=sculpt(p,min(1.,abs(look.x)));}"}

${e?`
 let shoulder=vec3f(-.021,1.297,side*.23);
 let elbow=shoulder-vec3f(0.,.2785,0.);
 let upper=select(-.12+.045*sin(t*1.9),F.previous.x,side>0.);
 let lower=select(.29+.045*cos(t*1.9),F.previous.y,side>0.);
 let bearing=select(-.15,F.previous.z,side>0.);
 // Both articulated hands are in the fitted rest frame. The weights at
 // the cuff blend to the original arm before applying either elbow turn.
 if(id.x>=${s}u){
   let h=hands[id.x-${s}u];
   q=mix(q,h.pos.xyz,h.pos.w);
   n=mix(n,h.n.xyz,h.pos.w);
 }
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+yaw(pitch(arm-shoulder,upper),bearing),arms);
 n=mix(n,yaw(pitch(n,upper+lower*extra.x),bearing),arms);
`:`
 let shoulder=vec3f(-.009,1.346+lens.lengths.x*.001,side*.221);
 let elbow=shoulder+vec3f(-.012,-.291*lens.lengths.y,0.);
 let lift=1.-smoothstep(1.86,2.43,moth.y);
 let upper=select(-.17+.024*sin(t*1.51),.13+.44*lift,side>0.);
 let lower=select(.235,.92+.32*lift,side>0.);
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+pitch(arm-shoulder,upper),arms);
 n=mix(n,pitch(n,upper+lower*extra.x),arms);
`}

${e?`
 // F.pole carries the same head transform used for the new face. Keep
 // the curls fixed to the skull, with the collar on the breathing trunk.
 let hair=(piece==2 || (layerOf(v)==0 && p.y>1.35));
 if(hair){
   let neck=vec3f(0.,F.pole.w-anchor.y,0.);
   q=neck+yaw(pitch(q-neck,F.pole.x),F.pole.y);
   n=yaw(pitch(n,F.pole.x),F.pole.y);
 }
 let chest=smoothstep(.84,1.31,p.y)*(1.-legs)*(1.-arms);
 q.y+=F.pole.z*chest;
`:`
 // Ease the wool cowl over her flight harness. The folds stay with
 // the chest while her jaw and goggles follow her head.
 let scarf=piece==1 && (layerOf(v)-16)/256==9;
 if(scarf){
   let hem=1.-smoothstep(1.35,1.47,p.y);
   q+=vec3f(.022*hem,.006,.09*p.z*hem);
 }
 let neck=vec3f(0.,1.442+lens.lengths.x*.001,0.);
 let nod=select(smoothstep(1.406,1.505,p.y)*(1.-arms),0.,scarf);
 let breath=sin(t*1.59+.3);
 let tilt=nod*(.69*look.y-.033+.018*breath);
 let swivel=nod*(.73*look.x+.038);
 q=neck+yaw(pitch(q-neck,tilt),swivel);
 n=yaw(pitch(n,tilt),swivel);
 let chest=smoothstep(.84,1.31,p.y)*(1.-legs)+arms*(1.-smoothstep(.84,1.31,p.y));
 let twist=chest*(-.038+.025*sin(t*.86));
 q=yaw(q,twist)+chest*vec3f(.012+.002*breath,.0035*breath,.012);
 n=yaw(n,twist);
`}
 // Staggered feet. Keep both tread planes intact.
 q+=legs*(1.-smoothstep(.08,.88,p.y))*side*vec3f(.078,0.,.044);
 pose[id.x]=Posed(vec4f(anchor+yaw(q,heading),1.),vec4f(yaw(n,heading),0.));
}
// Project the posed costume along the key light into a 2.2 m square.
fn lightSpace(p:vec3f)->vec4f{
 let key=normalize(vec3f(.79,.54,-.62));
 let right=normalize(cross(vec3f(0.,1.,0.),key));
 let d=p-anchor-vec3f(0.,.83,0.);
 return vec4f(dot(right,d)/1.1,dot(cross(key,right),d)/1.1,.5-dot(key,d)*.4,1.);
}
@vertex fn suitDepth(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return lightSpace(model[i].pos.xyz);
}
fn visibility(p:vec3f,n:vec3f)->f32{
 let q=lightSpace(p+n*.0012);
 let uv=.5+q.xy*vec2f(.5,-.5);
 var value=0.;
 for(var i=-1;i<=1;i++){
   for(var j=-1;j<=1;j++){
     value+=textureSampleCompareLevel(occlusion,compare,uv+vec2f(f32(i),f32(j))*.0015,q.z-.0005);
   }
 }
 return value/9.;
}
struct Fabric {
 @builtin(position) pos:vec4f,@location(0) world:vec3f,@location(1) normal:vec3f,
 @location(2) uv:vec2f,@location(3) @interpolate(flat) layer:i32,@location(4) point:vec3f
}
@vertex fn dressed(@builtin(vertex_index) i:u32)->Fabric {
 let v=cut[i];let q=model[i];let p=q.pos.xyz;
 return Fabric(project(p-F.eye.xyz),p,q.n.xyz,unpack2x16float(v.uv),layerOf(v),rest(v));
}
@fragment fn lantern(f:Fabric)->@location(0) vec4f {
 let eye=normalize(F.eye.xyz-f.world);
 let face=cross(dpdy(f.world),dpdx(f.world));
 let surface=face*inverseSqrt(max(dot(face,face),1e-18));
 var n=normalize(f.normal);
 let mat=(f.layer-16)/256;
 let p=f.point;
 let detail=1.-smoothstep(.001,.006,length(fwidth(p)));
 let texel=textureSample(fabrics,finish,f.uv,0).rgb;
 var color=select(vec3f(.024,.036,.075),texel,f.layer>=0);
 if(f.layer>=16){
   n=normalize(n+select(-.32,.32,dot(n,surface)>=0.)*surface);
   if(dot(n,eye)<0.){n=-n;}
   let encoded=vec3f((f.uv-1.)*256.,f32((f.layer-16)%256))/255.;
   color=pow(max(encoded,vec3f(0)),vec3f(2.2));
   color*=1.+(flecks(floor(p*620.))-.5)*.19*detail;
 }
 color=complexion(color,p,f.layer,f.uv,mat==6);
 let key=normalize(${e?"vec3f(.79,.54,-.62)":"moth.xyz-f.world"});
 let rim=normalize(vec3f(-.54,.56,.72));
 let fill=normalize(vec3f(.43,.37,.76));
 let edge=pow(1.-sat(dot(n,eye)),3.);
 let sun=visibility(f.world,n);
 let light=vec3f(1.29,.71,.31)*sat(.08+dot(n,key))*(.09+.91*sun);
 let sky=vec3f(.12,.15,.25)*(.78+.51*n.y)+vec3f(.22,.30,.46)*sat(dot(n,fill));
 let orange=vec3f(1.84,.49,.16)*sat(dot(n,rim));
 let glass=mat==7||(mat==5 && p.y>1.65 && p.x>.12);
 let polished=mat==2||glass;
 let gloss=select(select(.02,.068,mat==5),.89,polished);
 let glint=pow(sat(dot(n,normalize(key+eye))),select(29.,70.,polished))*gloss;
 let gold=vec3f(1.,.63,.28);
 let reflection=reflect(-eye,n);
 if(glass){
   // Brass frame around dark convex sky glass. A broad cool strip
   // and amber windows travel across each lens as the head turns.
   let skyLine=smoothstep(-.3,.75,reflection.y);
   color+=skyLine*vec3f(.018,.12,.21);
   let band=exp(-190.*pow(abs(reflection.y-.45),2.));
   let row=smoothstep(.36,.64,cos(47.*reflection.z+f.world.z*33.));
   color+=band*row*vec3f(.94,.39,.085);
 }
 if(mat==9 && p.y<1.5){
    let fold=sin(185.*p.y+41.*p.x+23.*p.z+sin(29.*p.z));
    color*=vec3f(.48,.72,.88)*(.9+.12*fold);
 }
 let lamp=select(0.,pow(sat(dot(reflection,fill)),43.),polished);
 let ambient=mix(.24,1.,smoothstep(0.,.165,f.world.y));
 let shade=ambient*(color*(light+sky+orange)+gold*glint*sun+vec3f(1.,.43,.18)*lamp+
   edge*(orange*.24+sky*.13));
${e?`
 let leaf=.91+.09*sin(6.*f.world.y+4.*sin(10.*f.world.x+6.*f.world.z));
 // Subtle sheen and strands across the larger scanned locks. Travel
 // along the head in rest space so they never slide when Ana turns.
 let hair=(f.layer==0 && p.y>1.35) || (mat==9 && p.y>1.44);
 if(hair){
   let part=smoothstep(.045,.10,p.x);
   let comb=mix(p.x+.007*sin(p.y*53.+p.z*26.),p.z+.006*sin(43.*p.y+19.*p.x),part);
   let striation=.52*sin(1110.*comb)+.31*sin(2651.*comb)+.17*sin(4782.*comb);
   color*=vec3f(1.25,1.10,1.04)*(1.+.26*striation*detail);
   let spec=pow(sat(dot(n,normalize(eye+vec3f(.14,.97,.53)))),11.);
   color+=vec3f(.028,.021,.017)*spec*(.8+.31*striation);
 }
 let daylight=leaf*(color*(vec3f(.49,.54,.59)+.24*n.y+sun*sat(dot(n,key))*vec3f(1.31,.96,.46)+
  .35*sat(dot(n,fill))+vec3f(.49,.31,.15)*sat(dot(n,rim)))+gold*glint*sun);
 return vec4f(pow(max(vec3f(0.),daylight*ambient),vec3f(.4545)),1.);
`:"return vec4f(pow(max(vec3f(0.),shade),vec3f(.4545)),1.);"}
}
`,re=`
fn edge2(v:vec3f,e:vec3f)->f32{
 let d=v-e*sat(dot(v,e)/max(dot(e,e),1.e-24));
 return dot(d,d);
}
fn gap(p:vec3f,a:vec3f,b:vec3f,c:vec3f)->f32{
 let ab=b-a;let bc=c-b;let ca=a-c;let normal=cross(ab,-ca);
 let x=p-a;let y=p-b;let z=p-c;
 let nn=dot(normal,normal);
 if(nn>1.e-22 && dot(cross(ab,x),normal)>=0. && dot(cross(bc,y),normal)>=0. && dot(cross(ca,z),normal)>=0.){
   return abs(dot(normal,x))*inverseSqrt(nn);
 }
 return sqrt(min(edge2(x,ab),min(edge2(y,bc),edge2(z,ca))));
}
@compute @workgroup_size(64) fn query(@builtin(global_invocation_id) id:vec3u){
 let i=3u*id.x;
 if(i>=arrayLength(&indices)){return;}
 let eye=F.eye.xyz;let dir=F.fw.xyz;let old=F.previous.xyz;
 let travel=length(old-eye);
 let centre=anchor+vec3f(0.,.84,0.)-eye;
 // Skip even the triangle loads for distant, off-axis views.
 let closest=centre-dir*max(0.,dot(centre,dir));
 if(dot(closest,closest)>1.44 && length(centre)>max(4.2,travel+1.3)){return;}
 let a=model[indices[i]].pos.xyz;
 let b=model[indices[i+1u]].pos.xyz;
 let c=model[indices[i+2u]].pos.xyz;
 let box=length(max(max(min(a,min(b,c))-eye,eye-max(a,max(b,c))),vec3f(0)));
 if(box<3.){
   let d=gap(eye,a,b,c);
   atomicMin(&result.gap,(u32((20.+d)*10000.)<<4u)|7u);
 }
 if(travel>0. && box<travel+.06){
   atomicMin(&sweep.old,i32(gap(old,a,b,c)*1e6));
   var best=.055;
   for(var j=1;j<=8;j++){
     best=min(best,gap(mix(old,eye,f32(j)*.125),a,b,c));
   }
   atomicMin(&sweep.along,i32(best*1e6));
 }
 let ab=b-a;let ac=c-a;let h=cross(dir,ac);
 let den=dot(ab,h);
 if(abs(den)<=1.e-11){return;}
 let q=cross(eye-a,ab);
 let u=dot(eye-a,h)*sign(den);
 let v=dot(dir,q)*sign(den);
 let t=dot(ac,q)*sign(den);
 if(u>=0. && v>=0. && u+v<=abs(den) && t>0.){
    atomicMin(&result.ray,(u32(min(t/abs(den),20000.)*1000.)<<4u)|7u);
 }
}
`;async function ce({device:e,hdr:s,asset:i,make:h,bind:r,frames:o,flame:a,measurement:d,sweep:x,url:m,picking:c=null}){const f=await fetch(m??"../picture-house/heath-human-F.bin");if(!f.ok)throw Error("Could not load Ana’s Heath scan ("+f.status+").");const u=await f.arrayBuffer(),{atlas:y}=await te(e,u),n=c?c(G(u,v.form,"denim",v.id)):ae(u),{bytes:p,indices:g}=n,w=GPUBufferUsage,q=c&&i("Ana · weighted palms and fingers",n.pose(0),w.STORAGE);let S=0;const P=i("Ana · tailored rest mesh",p,w.STORAGE),F=i("Ana · triangles",g,w.INDEX|w.STORAGE),L=p.length/24,k=h("Ana · posed vertices",L*32,w.STORAGE),z=e.createShaderModule({code:le(c,n.start)+re,label:"Orchid Walk · Ana"}),T=(await z.getCompilationInfo()).messages.filter(t=>t.type==="error");if(T.length)throw Error("Ana "+T[0].lineNum+" "+T[0].message);const M=t=>e.createComputePipelineAsync({layout:"auto",compute:{module:z,entryPoint:t}}),[j,R,_,$]=await Promise.all([M("dress"),M("query"),e.createRenderPipelineAsync({layout:"auto",vertex:{module:z,entryPoint:"suitDepth"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less",depthBias:1,depthBiasSlopeScale:1.25}}),e.createRenderPipelineAsync({layout:"auto",vertex:{module:z,entryPoint:"dressed"},fragment:{module:z,entryPoint:"lantern",targets:[{format:s}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})]),C=e.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),O=y.createView({dimension:"2d-array"}),V=r(j,[o[0],P,k,null,null,null,null,null,a,null,null,null,q]),D=r(R,[o[0],null,null,k,F,d,null,null,null,x]),N=r(_,[null,null,null,k]),A=e.createTexture({size:[1024,1024],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}).createView(),W=e.createSampler({minFilter:"linear",magFilter:"linear",compare:"less-equal"}),K=o.map(t=>r($,[t,P,null,k,null,null,O,C,a,null,A,W]));return{triangles:g.length/3,shadow:A,grasp(t){q&&t!==S&&(S=t,e.queue.writeBuffer(q,0,n.pose(S)))},pose(t){t.setPipeline(j),t.setBindGroup(0,V),t.dispatchWorkgroups(Math.ceil(L/64))},sense(t){this.pose(t),t.setPipeline(R),t.setBindGroup(0,D),t.dispatchWorkgroups(Math.ceil(g.length/192))},light(t,U){const b=t.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:A,depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});b.setPipeline(_),b.setBindGroup(0,N),b.setIndexBuffer(F,"uint32"),b.drawIndexed(g.length),U?.(b),b.end()},render(t,U){t.setPipeline($),t.setBindGroup(0,K[U]),t.setIndexBuffer(F,"uint32"),t.drawIndexed(g.length)}}}export{v as a,ce as f,se as m};
