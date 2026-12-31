// The cloth and the leather of the orchard outfit: linen, denim, leather, horn. patternWGSL works in the flat pattern: u is the place on the pattern piece in mm, so each seam, stitch and pocket sits where it is sewn. It runs once, when the clothes load, and makes
// a picture of all pieces (outfit-picture.js). weaveWGSL reads that picture and a small tile with the threads: pipeline 'weave' (person.js, with bodyWGSL of skin.js). The patterns: scripts/garments/outfit/patterns.py. Record: docs/people-body/garments.md, "Orchard outfit".
/** Numbers of the parts in the vertex data (byte `part`), after those of the present clothes. */
export const PART = Object.freeze({ linen: 7, inner: 8, horn: 9, denim: 10, metal: 11, leather: 12, sole: 13, lining: 14 })
/** The picture of the pieces: colour, and the height of the cloth (mm) as (height + LOW) / HIGH. The tile with the threads has this size, mm. */
export const LOW = 1.5, HIGH = 6, TILE = 64
/** The threads (0.64 mm) fade out between these sizes of a picture point (length of fwidth, mm): beyond it nothing is read. */
const FINE = [0.7, 1.4]
const v3 = (hex, k = 1) => 'vec3f(' + [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return (k * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).toFixed(4) }).join(',') + ')'
/** The colours of the materials (sRGB). On screen, in the warm light of her room, they look like oat linen (#D8C8A6), dark indigo (#26324C) and worn brown (#6A4228): chosen on pictures of the app, for reddish brown hair and green eyes. */
export const COLOURS = { linen: '#AEA691', inner: '#BBB4A2', thread: '#A8A08A', horn: '#54402F', indigo: '#24282F', worn: '#475058', tobacco: '#A07C50', copper: '#84634A', leather: '#5A4334', scuff: '#7E6A56', sole: '#241E1A' }
const line = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }), ratio = (a, b) => 'vec3f(' + line(a).map((v, k) => (v / line(b)[k]).toFixed(4)).join(',') + ')'
const C = Object.fromEntries(Object.entries(COLOURS).map(([k, h]) => [k, v3(h)]))

/** The pattern of linen and denim. w: size of a picture point in mm; the noise is sk_noise of skinMaterialWGSL. */
export const patternWGSL = `
// One row of stitches at the distance at from an edge: x the height in mm, y how much of the thread is seen. d: distance to the edge, s: way along it, w: size of a picture point in mm.
fn sewn(d:f32,at:f32,s:f32,w:f32)->f32{ let half=max(.42,.55*w); let line=(1.-smoothstep(half*.55,half*1.35,abs(d-at)))*min(1.,.42/half*1.1); let near=1.-smoothstep(.35,1.1,w); return line*mix(.68,smoothstep(-.45,-.05,cos(s*2.0944)),near); }
fn row2(d:f32,a:f32,b:f32,s:f32,w:f32)->f32{ return max(sewn(d,a,s,w),sewn(d,b,s+1.4,w)); }
// A layer of cloth that ends at d = 0 and lies on another one (d > 0: on it): height and shade of its edge.
fn ledge(d:f32,h:f32,w:f32)->vec2f{ let on=smoothstep(-.35-.5*w,.35+.5*w,d); return vec2f(h*on,1.-.38*exp(-max(-d,0.)/1.6)*(1.-on)*min(1.,1.6/max(w,.4))); }
struct Cloth { c:vec3f, h:f32, rough:f32 }
fn linenAt(u:vec2f,k:i32,d:f32,s:f32,free:f32,w:f32,inner:bool)->Cloth{
 var c=select(${C.linen},${C.inner},inner)*(1.+.05*(sk_noise(u/70.+5.)-.5)); var h=0.;
 if(w<1.1){ let fine=1.-smoothstep(.35,1.1,w); let a=sk_noise(vec2f(u.x*1.55,u.y*.045))+sk_noise(vec2f(u.x*.045,u.y*1.55)+31.); c*=1.+fine*.15*(a-1.); h+=.07*fine*a; }
 if(w<7.){ // slubs; washed cloth: small soft creases, stronger beside the seams
  let mid=1.-smoothstep(2.,7.,w); let slub=sk_noise(vec2f(u.x*.7,u.y*.013)+7.); c*=1.+mid*.055*(slub*slub-.33); let cr=sk_noise(u/vec2f(8.,11.)+4.)-.5; h+=.45*cr*mid*(.45+1.1*exp(-d/9.)); if(d<20.){ h+=.30*exp(-d/5.)*sin(s*.62+2.*sin(s*.17)+cr)*mid; } }
 var t=0.; var shade=1.;
 if(k==0){ // front: the placket with its two rows, on her left side a soft pocket
  let x=abs(u.x); if(u.y>780.){ let e=ledge(15.-x,.9,w); h+=e.x; shade*=e.y; t=max(t,sewn(x,11.5,u.y,w)); let over=ledge(u.x+14.5,.5,w); h+=over.x; }
  let q=vec2f(u.x-122.,1296.-u.y); let wide=54.-1.5*smoothstep(0.,120.,q.y); let round=length(max(abs(vec2f(q.x,q.y-60.))-vec2f(wide-14.,46.),vec2f(0.)))-14.; let bag=-max(max(abs(q.x)-wide,q.y-120.),max(-q.y,select(-99.,round,q.y>60.)));
  let e=ledge(bag,1.0,w); h+=e.x+.5*smoothstep(26.,0.,q.y)*step(0.,bag)*(1.-smoothstep(0.,40.,abs(q.x))); shade*=e.y; if(q.y>4.){ t=max(t,sewn(bag,2.4,u.x+u.y,w)); } t=max(t,sewn(q.y,19.,u.x,w)*step(2.,bag)); shade*=1.-.22*exp(-max(-bag,0.)/3.)*step(-6.,q.y)*step(q.y,0.)*step(abs(q.x),wide);
  t=max(t,sewn(free,7.5,u.x,w)*step(2.,abs(u.x)*0.+6.)); }
 if(k==1){ t=max(t,sewn(free,7.5,u.x,w)); }
 if(k==2){ h+=.7; if(d<12.){ t=max(t,sewn(d,3.2,s,w)); let e=ledge(d,.7,w); h+=e.x-.7; shade*=e.y; } } // yoke: it lies on the back and on the fronts
 if((k==0||k==1)&&free>9.&&d<12.){ t=max(t,sewn(d,4.5,s,w)); }
 if(k==4){ t=max(t,sewn(free,5.,u.x,w)); }
 if(k==5){ t=max(t,sewn(free,3.,s,w)); }
 if(k==6){ t=max(t,sewn(free,6.,s,w)); }
 shade*=1.-.30*exp(-d*d/1.3)*min(1.,1.1/max(w,.5)); h-=.6*exp(-d*d/1.6);
 let hemmed=select(8.6,0.,k==3); if(hemmed>0.&&free<40.&&k!=5){ h+=.55*(1.-smoothstep(hemmed-.5,hemmed+.5,free)); shade*=1.-.14*exp(-pow((free-hemmed-.8)/.9,2.)); }
 c=mix(c,${C.thread},t*.62); h+=.18*t-.12*step(.01,t)*(1.-t); c*=shade; return Cloth(c,h,.86); }
// Denim: dark blue across with white below it, so what is rubbed gets paler.
fn denimAt(u:vec2f,k:i32,d:f32,s:f32,edge:f32,rest:vec3f,w:f32)->Cloth{
 let fine=1.-smoothstep(.22,.7,w); let mid=1.-smoothstep(1.2,4.5,w); let twill=sin((u.x+u.y)*5.2); let x=abs(u.x); var streak=.5; if(mid>0.){ streak=sk_noise(vec2f(u.x*1.1,u.y*.018))*.6+sk_noise(vec2f(u.x*2.6,u.y*.05)+9.)*.4; }
 var h=.07*fine*twill+.05*mid*streak; var rub=.16+.30*(streak-.45)*mix(.45,1.,mid)+.10*(sk_noise(u/45.)-.5);
 let front=k==0; if(front){ let mid0=(x-118.)/62.; rub+=.30*exp(-mid0*mid0)*(exp(-pow((u.y-665.)/115.,2.))+.75*exp(-pow((u.y-500.)/62.,2.)))+.12*exp(-pow((u.y-850.)/50.,2.))*exp(-mid0*mid0*.5); } // thighs and knees
 if(k==1){ rub+=.22*exp(-pow((x-140.)/75.,2.)-pow((u.y-850.)/70.,2.))+.14*exp(-pow((u.y-480.)/60.,2.)); } // seat, hollow of the knee
 var t=0.; var shade=1.; let inside=x<118.;
 if(k<2){ // felled seams: two rows on the inner leg and in the middle; one row at the top of the side seam; rubbed ridges beside the inner seams
  if(inside){ t=max(t,row2(d,2.2,8.4,s,w)*select(0.,1.,front||u.y>742.)); h+=.55*(1.-smoothstep(9.3,10.2,d)); }
  else if(u.y>800.){ t=max(t,sewn(d,2.2,s,w)*select(0.,1.,!front)); }
  // The side seam is a soft pale line, stronger and weaker over some 10 cm: dashes of 12 mm showed from 3 m.
  if(d<14.){ let ridge=exp(-pow((d-4.2)/2.4,2.)); let roll=sin(s*.53+2.6*sin(s*.071)+1.3*sin(s*.19)); h-=.7*exp(-d*d/1.4);
   if(inside){ rub+=ridge*(.24+.24*roll); h+=.35*ridge*roll; } else { let slow=sk_noise(vec2f(s/90.,2.)); rub+=exp(-pow((d-3.5)/4.5,2.))*(.05+.16*slow*slow); h+=.10*ridge*roll; } shade*=1.-.45*exp(-d*d/.9)*min(1.,1./max(w,.5)); }
  if(rest.y<200.){ // the hem, 13 mm, with its twisted ridges
   t=max(t,sewn(edge,13.,u.x,w)); h+=.95*(1.-smoothstep(14.,14.8,edge)); shade*=1.-.25*exp(-pow((edge-15.2)/.8,2.)); let rope=pow(.5+.5*sin((u.x+edge*1.3)*.62),2.); rub+=(1.-smoothstep(11.,14.,edge))*(.12+.38*rope)+.5*(1.-smoothstep(.2,2.2,edge)); h+=.35*rope*(1.-smoothstep(11.,14.,edge)); } }
 if(front){ h+=.9+.8*step(0.,u.x); } // the whole front lies on the pocket bag, and one half on the other
 if(front&&u.y>820.){ // pocket mouths, fly, rivets
  let q=vec2f((x-256.)/152.,(u.y-1010.)/86.); let l=length(q); let g=(l-1.)*l/max(length(q/vec2f(152.,86.)),1e-4); let e=ledge(g,.9,w); if(u.y<1008.){ h+=e.x-.9; shade*=e.y; t=max(t,row2(g,2.4,8.6,x+u.y,w)); rub+=.35*exp(-pow((g-1.)/1.6,2.)); }
  if(u.x>0.){ let y=u.y-886.; let f=select((length(vec2f(u.x/37.,min(y,0.)/38.))-1.)*37.,u.x-37.,y>0.); t=max(t,row2(-f,0.6,6.8,u.x+u.y,w)*step(848.,u.y)); rub+=.25*exp(-pow((u.x-1.)/1.4,2.))*step(852.,u.y); }
  let r=min(length(vec2f(x-107.,u.y-1001.)),length(vec2f(x-249.,u.y-929.))); if(r<4.2){ return Cloth(${C.copper}*(.75+.35*smoothstep(1.6,2.2,r)),.9*sqrt(max(0.,1.-r*r/17.6)),.35); } }
 if(k==1&&u.y>760.){ // yoke and pockets of the back
  let line=mix(952.,971.,x/270.); let g=line-u.y; let e=ledge(-g,.8,w); h+=e.x; shade*=e.y; t=max(t,row2(-g,2.4,8.6,u.x,w)); rub+=.25*exp(-pow((g+4.)/3.,2.));
  let q=vec2f(x-133.-.05*(938.-u.y),936.-u.y); let wide=mix(71.,62.,clamp(q.y/120.,0.,1.)); let bag=min(min(wide-abs(q.x),q.y),(148.-26.*abs(q.x)/62.-q.y)*.92); let p=ledge(bag,1.1,w); h+=p.x; shade*=p.y; if(bag>0.){ t=max(t,row2(bag,2.2,8.2,q.x+q.y,w)); } rub+=.32*exp(-pow((bag-1.)/1.7,2.))+.10*step(0.,bag); t=max(t,sewn(q.y,17.,u.x,w)*step(1.,bag)); }
 if(k==2){ let y=u.y; t=max(t,max(sewn(y,3.,u.x,w),sewn(y,37.,u.x,w))); rub+=.35*(1.-smoothstep(0.,2.5,min(y,40.-y))); let r=length(vec2f(u.x-8.,y-20.)); if(r<8.6){ return Cloth(${C.copper}*(.55+.5*smoothstep(5.8,6.6,r)*(1.-smoothstep(7.6,8.4,r))),1.6*sqrt(max(0.,1.-r*r/76.)),.32); } }
 if(k==3){ let y=min(abs(u.x),99.); t=max(t,sewn(y,3.6,u.y,w)); rub+=.30*smoothstep(3.8,5.6,y); }
 var c=mix(${C.indigo},${C.worn},clamp(rub,0.,1.)*clamp(rub,0.,1.)*(3.-2.*clamp(rub,0.,1.))); c*=1.+fine*.35*twill+.22*mid*(streak-.5); c=mix(c,${C.tobacco},t*.80); return Cloth(c*shade,h+.30*t,.88); }
`
/** The threads, one tile that repeats: r linen, g the twill of the denim, b its streaks; 0.5 on average. p: 0 to 1. */
export const threadsWGSL = `
fn round2(p:vec2f,n:vec2f)->f32{ let i=floor(p); var f=fract(p); f=f*f*(3.-2.*f); let a=i%n; let b=(i+1.)%n; return mix(mix(sk_hash(a),sk_hash(vec2f(b.x,a.y)),f.x),mix(sk_hash(vec2f(a.x,b.y)),sk_hash(b),f.x),f.y); }
fn threads(p:vec2f)->vec3f{ return vec3f(.5*(round2(p*vec2f(100.,3.),vec2f(100.,3.))+round2(p*vec2f(3.,100.)+vec2f(0.,0.),vec2f(3.,100.))),.5+.5*sin((p.x+p.y)*333.0088),round2(p*vec2f(120.,3.),vec2f(120.,3.))); }
`
export const weaveWGSL = `
@group(1) @binding(12) var pieces:texture_2d<f32>; // outfit-picture.js
@group(1) @binding(13) var threads:texture_2d<f32>;
struct Cloth { c:vec3f, h:f32, rough:f32 }
fn leatherAt(rest:vec3f,w:f32,p:u32)->Cloth{
 let grain=sk_noise(rest.xy*.9+rest.z*.7); let blot=sk_noise(vec2f(rest.x*.05+rest.z*.03,rest.y*.06)); if(p==13u){ let line=.5+.5*sin(rest.y*2.6); return Cloth(${C.sole}*(.8+.35*grain)*(1.-.12*line*(1.-smoothstep(.4,1.4,w))),.08*grain,.7); }
 if(p==14u){ return Cloth(${C.leather}*.35,0.,.8); }
 let toe=smoothstep(120.,205.,rest.x)*(1.-smoothstep(24.,60.,rest.y)); let heel=(1.-smoothstep(-74.,-50.,rest.x))*(1.-smoothstep(30.,70.,rest.y)); let low=1.-smoothstep(14.,34.,rest.y); let scuff=smoothstep(.50,.82,sk_noise(vec2f(rest.x*.16+rest.z*.11,rest.y*.23)+5.)*.65+.35*grain); let bend=exp(-pow((rest.x-98.)/9.,2.))*step(30.,rest.y);
 var c=mix(${C.leather}*(.82+.36*blot),${C.scuff},clamp(scuff*(.16+.52*max(toe,heel)+.25*low),0.,.7)); c*=1.-.25*bend*(.5+grain*.5); return Cloth(c,.10*grain,mix(.46,.62,scuff)); }
// uv: the place in the picture of the pieces; tint.b and flesh.w: the place in the tile of the threads. Boots, buttons: uv on the thing itself.
@vertex fn weaveVertex(i:Corner,@location(8) way:vec4f,@location(9) s0:vec4u,@location(10) s1:vec2u,@location(11) n0:vec4u,@location(12) n1:vec2u,@location(13) sn:vec4u,@location(14) sk:vec4f)->Body{
 let k=foldKind(i.p,i.tint.y,i.b1.z); let dn=2.*foldAt(i.p,k,n0,n1); var r=rolled(i.n,i.p,i.tint.y); if(k>0u){r+=dn;} let s=swung(i.p,way.w); if(s.z>0.){ r.y+=dot(i.n.xz,s.xy)/s.z*s.w; }
 let m=blend(i.b0,i.b1,i.w0,i.w1); var n=normalize(moved(m,vec4f(r,0.))); if(k==0u){n+=withChest(dn)/P.e.z;} let o=worn(m,i.p,way,i.tint.y,i.b1.z,s0,s1); let w=o.at+swayed(sn,sk)-F.eye.xyz; if(o.lean.w>0.){ n=mix(normalize(n),o.lean.xyz,o.lean.w); } return Body(project(w),w,clothNormal(n,sn,sk),i.uv,i.tint.rgb,vec4f(i.p*P.e.z*1000.,i.tint.w),15u,i.b1.z,f32(i.b1.w)*.2); }
@fragment fn weaveFragment(i:Body,@builtin(front_facing) ahead:bool)->Painted{
 let g=textureSample(pieces,edge,i.uv); let fw=length(fwidth(i.flesh.xyz)); let tu=vec2f(i.tint.b,i.flesh.w); let tx=dpdx(tu); let ty=dpdy(tu);
 var f=vec3f(0.); if(fw<${FINE[1]}){ f=(textureSampleGrad(threads,wrap,tu,tx,ty).rgb-.5)*(1.-smoothstep(${FINE[0].toFixed(1)},${FINE[1]},fw)); } // the threads: only where a picture point is smaller than one
 let v=normalize(-i.p); let front=ahead||dot(normalize(i.n),v)>-.2; // on the outline of a fold one sample can hit the triangle that just turns away: it is lit like the cloth beside it, not like the inner side
 let n1=normalize(i.n)*select(-1.,1.,front); let n0=n1-2.*min(0.,dot(n1,v))*v; // the side that she shows looks at the eye, also in a sharp fold
  let p=i.p+F.eye.xyz; let q=i.part; var m=Cloth(g.rgb,g.a*${HIGH}.-${LOW},.87);
 if(q==${PART.linen}u||q==${PART.inner}u){ m.c*=1.+.30*f.r; m.h+=.14*f.r; if(!front){ m.c*=select(${ratio(COLOURS.inner, COLOURS.linen)},${ratio(COLOURS.linen, COLOURS.inner)},q==${PART.inner}u); } }
 else if(q==${PART.denim}u){ m.c*=1.+.60*f.g+.30*f.b; m.h+=.14*f.g; if(!front){ m.c=mix(m.c,vec3f(.30,.34,.40),.55); } }
 else if(q==${PART.horn}u){ let hole=length(abs(i.uv)-vec2f(1.35)); m=Cloth(${C.horn}*(.65+.7*sk_noise(i.uv*.55+i.flesh.y))*(1.-.75*(1.-smoothstep(.45,.75,hole))),0.,.34); }
 else if(q==${PART.metal}u){ m=Cloth(${C.copper},0.,.3); } else { m=leatherAt(vec3f(i.uv,i.tint.b),max(fw*.7,.02),q); }
 let n=bumped(n0,i.p,m.h); let c=m.c*mix(1.,i.tint.r,.85)*select(.62,1.,front); let shiny=q>=${PART.leather}u||q==${PART.horn}u||q==${PART.metal}u; var o:vec3f; if(shiny){ o=plain(c,n,v,m.rough,.042,sunlitFrom(p,n0,i.pos.xy,CLOTH_EDGE)*mix(1.,i.tint.r,.5)); } else { o=standard(c,n,v,m.rough,p,i.pos.xy); }
 return give(o,partLayer(q),i.p,n0,i.flesh.xyz*.001,i.pos.xy); }
`
