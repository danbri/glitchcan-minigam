// One skin for the whole body of Ana: colour, relief and light from the place in the rest pose. No pictures and no bindings; needs light.js and a layer text (through()).
// Why each part is as it is: skill faces, "Skin of the whole body".
import { ANA_BODY } from '../characters/skin-shapes.js'

/** Share of the ground colour of the pale tone of head.js; the face (skin.js) has the same. */
export const GROUND = [0.947 * 1.085, 1.085 * 0.968, 1.182 * 0.905]
const v3 = (v, d = 4) => `vec3f(${v.map((x) => x.toFixed(d))})`
const { shoulder, elbow, wrist, hip, knee, ankle } = ANA_BODY.joints
/** The places (mm, rest, right side; the left side is mirrored) where the skin is redder and rougher: middle, radius, redder, rougher. of: the part of the body that has the place. */
export const WORN = [
  { n: 'elbow', of: 'arm', at: [elbow[0] - 34, elbow[1] - 6, elbow[2] + 6], r: 34, red: 0.55, rough: 1 },
  { n: 'knee', of: 'leg', at: [knee[0] + 48, knee[1] + 2, knee[2]], r: 44, red: 0.45, rough: 0.8 },
  { n: 'heel', of: 'leg', at: [-62, 22, ankle[2]], r: 42, red: 0.6, rough: 0.9 },
  { n: 'ball of the foot', of: 'leg', at: [120, 0, ankle[2] + 12], r: 46, red: 0.5, rough: 0.6 },
  { n: 'toes', of: 'leg', at: [185, 18, ankle[2] + 10], r: 36, red: 0.5, rough: 0.2 },
  { n: 'knuckles', of: 'hand', at: [wrist[0] + 4, wrist[1] - 92, wrist[2] + 14], r: 26, red: 0.28, rough: 0.5 },
  { n: 'finger tips', of: 'hand', at: [wrist[0] + 14, wrist[1] - 178, wrist[2] - 8], r: 36, red: 0.22, rough: 0 },
]
/** Old scars, in mm of the rest pose with its true side (right: z over 0): from, to, half width. Pale, a little pink at the edge, and smoother than the skin. */
export const SCARS = [
  { n: 'left knee, a fall as a child', of: 'leg', from: [knee[0] + 46, knee[1] - 22, -(knee[2] + 10)], to: [knee[0] + 50, knee[1] - 12, -(knee[2] - 8)], wide: 1.5 },
  { n: 'right shin', of: 'leg', from: [knee[0] + 26, knee[1] - 190, knee[2] + 6], to: [knee[0] + 24, knee[1] - 214, knee[2] + 11], wide: 1.1 },
  { n: 'right forearm, a kitchen burn', of: 'arm', from: [elbow[0] + 4, elbow[1] - 78, elbow[2] + 34], to: [elbow[0] + 9, elbow[1] - 94, elbow[2] + 33], wide: 2.1 },
]
/** The parts that call the material, and what each needs. neck: head and neck from y 1400 mm up; hand: hand and forearm up to y 1000 mm; body: all from the neck line to the forearms and the toes. Where two of them meet they give the same numbers (tests/skin-material.test.js). */
export const SKIN_OF = Object.freeze({ neck: [], hand: ['hand'], body: ['arm', 'leg'] })
const axis = (q, a, b) => `mix(${v3(a, 1)},${v3(b, 1)},clamp((${q}.y-${a[1].toFixed(1)})/${(b[1] - a[1]).toFixed(1)},0.,1.))`

/** tone: linear colour of the skin (shape.tone of person.js). of: a key of SKIN_OF. Call skinAt, or skinLight for the light that goes with it to the picture pass (litBy of look.js). */
export function skinMaterialWGSL({ tone, of = 'body' }) {
  const scars = (part) => SCARS.filter((w) => w.of === part).map(({ n, from, to, wide }) => `scar=max(scar,sm_line(rest,${v3(from, 1)},${v3(to, 1)},${wide.toFixed(2)},px)); /* ${n} */`).join('\n  '), hand = of === 'hand', neck = of === 'neck', body = of === 'body', worn = (part) => WORN.filter((w) => w.of === part).map(({ n, at, r, red, rough }) => `{ let g=sm_at(q,${v3(at, 1)},${r.toFixed(1)}); red+=${red.toFixed(2)}*g; worn+=${rough.toFixed(2)}*g; } /* ${n} */`).join('\n  ')
  return `
const SKIN_TONE=${v3(tone.map((t, i) => t * GROUND[i]), 5)};
struct Flesh { c:vec3f, fall:f32 }
// The change of the place from one picture point to the next: take it where all points of a picture block come (not inside an if).
struct Near { rx:vec3f, ry:vec3f, sx:vec3f, sy:vec3f, px:f32 }
fn skinNear(rest:vec3f,p:vec3f)->Near{ let rx=dpdx(rest); let ry=dpdy(rest); return Near(rx,ry,dpdx(p),dpdy(p),clamp(max(length(rx),length(ry)),.01,60.)); }
struct Ground { tint:vec3f, rough:f32, relief:f32 }
fn sm_hash(p:vec3i)->f32{ var h=(u32(p.x)*0x8da6b343u)^(u32(p.y)*0xd8163841u)^(u32(p.z)*0xcb1ab31fu); h=(h^(h>>13u))*0x5bd1e995u; h=(h^(h>>15u))*0x27d4eb2du; return f32((h^(h>>16u))&0xffffffu)/16777215.; }
fn sm_grid(p:vec3i)->f32{ return sm_hash(p&vec3i(31)); }
// Smooth noise 0 to 1 (w) with its slope for each unit (xyz). It comes again after 32 units. Without the slope: sm_value() of light.js, one read.
fn sm_noise(p:vec3f)->vec4f{ let i=vec3i(floor(p)); let f=fract(p); let u=f*f*f*(f*(f*6.-15.)+10.); let d=30.*f*f*(f*(f-2.)+1.);
 let a=sm_grid(i); let b=sm_grid(i+vec3i(1,0,0)); let c=sm_grid(i+vec3i(0,1,0)); let e=sm_grid(i+vec3i(1,1,0)); let g=sm_grid(i+vec3i(0,0,1)); let h=sm_grid(i+vec3i(1,0,1)); let j=sm_grid(i+vec3i(0,1,1)); let k=sm_grid(i+vec3i(1,1,1));
 let k1=b-a; let k2=c-a; let k3=g-a; let k4=a-b-c+e; let k5=a-c-g+j; let k6=a-b-g+h; let k7=b+c+g+k-a-e-h-j;
 return vec4f(d*vec3f(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k4*u.x+k5*u.z+k7*u.x*u.z,k3+k6*u.x+k5*u.y+k7*u.x*u.y),a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.x*u.z+k7*u.x*u.y*u.z); }
// Marks: at most one round mark in each cell, wholly inside it. share: how many cells have one; wide: radius least and most, mm. 1 in the middle.
fn sm_marks(q:vec3f,cell:f32,share:f32,wide:vec2f,seed:i32,px:f32)->f32{ let i0=vec3i(floor(q/cell)); let i=i0+vec3i(seed); if(sm_hash(i)>share){return 0.;} let at=vec3f(.25)+.5*vec3f(sm_hash(i+91),sm_hash(i+47),sm_hash(i+13));
 let r=mix(wide.x,wide.y,sm_hash(i+7)*sm_hash(i+29)); let far=length(q-(vec3f(i0)+at)*cell); let soft=min(max(.35*r,px),.25*cell-r); return (1.-smoothstep(r-soft*.5,r+soft,far))*min(1.,r/max(px,.01)); }
/** A line from a to b with half width w and uneven sides, mm: 1 in the middle. */
fn sm_line(q:vec3f,a:vec3f,b:vec3f,w:f32,px:f32)->f32{ let o=q-a; let l=b-a; if(dot(o,o)>4.*dot(l,l)+400.){ return 0.; } let t=clamp(dot(o,l)/dot(l,l),0.,1.); let far=length(o-t*l)+.8*(sm_value(q/2.6+61.)-.5); return (1.-smoothstep(.5*w,1.4*w+px,far))*min(1.,2.*w/max(px,.01)); }
fn sm_at(q:vec3f,at:vec3f,r:f32)->f32{ let d=q-at; return exp(-dot(d,d)/(r*r)); }
/** Colour of the skin without light. rest: mm; px: size of a picture point on the skin, mm. The neck and the head join at y 1480 to 1530: above it the face has its own colour. */
fn skinGround(rest:vec3f,px:f32)->Ground{
 let q=vec3f(rest.xy,abs(rest.z)); let below=${hand ? '1.' : '1.-smoothstep(1430.,1500.,rest.y)'}; var red=0.; var worn=0.;
 // the inner side of the arm and the trunk see little sun; the outer forearm, the shoulders and the top of the chest see more
 ${neck ? 'let armed=0.; let inner=0.;' : `let armed=smoothstep(150.,190.,q.z)${hand ? '' : `*(1.-smoothstep(${(shoulder[1] - 30).toFixed(1)},${(shoulder[1] + 20).toFixed(1)},q.y))`}; let bone=${hand ? axis('q', wrist, elbow) : `select(${axis('q', wrist, elbow)},${axis('q', elbow, shoulder)},q.y>${elbow[1].toFixed(1)})`}; let round=normalize(vec2f(q.x-bone.x,q.z-bone.z)+1e-4); let inner=armed*smoothstep(-.1,.8,dot(round,normalize(vec2f(.45,-.9))));`}
 let leg=${neck ? '0.' : `1.-smoothstep(${(hip[1] - 120).toFixed(1)},${hip[1].toFixed(1)},q.y)`}; let trunk=${body ? '(1.-armed)*(1.-leg)*(1.-smoothstep(1290.,1400.,q.y))' : '0.'}; // the hand has the relief of the leg
 let sun=${hand ? 'armed*(1.-inner)' : `(armed*(1.-inner)*(1.-.6*smoothstep(1180.,1300.,q.y))+.8*smoothstep(1320.,1400.,q.y)*below*(1.-inner))*below`};
 ${hand ? worn('hand') : ''}${body ? `if(armed>0.){ ${worn('arm')} }\n if(leg*(1.-armed)>0.){\n  ${worn('leg')} }` : ''}
 let wideNoise=sm_value(rest/64.); let middle=sm_value(rest/23.+17.); let near=sm_value(rest/7.+5.);
 red+=.10*(wideNoise-.5)+.14*(middle-.5)*(.6+leg)+.07*(near-.5); red-=.10*inner+.08*trunk;
 // Skin is not one colour: small red fields where blood is near, pale ones between them; more on the thighs, the seat and the upper chest than on the back.
 let field=smoothstep(.52,.80,middle)-.7*smoothstep(.50,.24,middle); let chest=smoothstep(1270.,1360.,q.y)*smoothstep(0.,50.,q.x)*(1.-smoothstep(150.,185.,q.z)); let back=smoothstep(1230.,1330.,q.y)*(1.-smoothstep(-60.,-20.,q.x))*(1.-smoothstep(175.,205.,q.z));
 red+=(.10+.07*leg+.12*chest+.04*back)*field*below+.10*chest*below; let brown=.10*sun-.05*inner-.05*trunk+.03*(near-.5)+.06*(wideNoise-.5)*below;
 var c=SKIN_TONE*mix(vec3f(1.),exp(-vec3f(.03,.42,.38)*red)*exp(-vec3f(.6,1.,1.15)*brown),below);
 // veins, faint and cool, on the inner side of the wrist and on the back of the hand
 ${neck ? '' : `let vein=armed*(1.-smoothstep(900.,1010.,q.y))*smoothstep(700.,790.,q.y); if(vein>.01){ let w=q.z-bone.z+(q.x-bone.x)+16.*(sm_value(vec3f(rest.y/34.,rest.z/80.,3.))-.5)+.10*(q.y-860.); let line=exp(-pow((abs(w-2.)-11.)/2.2,2.)); c*=mix(vec3f(1.),vec3f(.925,.965,.985),vein*line*max(inner,.5)); }`}
 // freckles where the sun comes, and a few small moles: gone before a picture point is wider than they are
 if(px<3.){ let fade=1.-smoothstep(2.,3.,px); let spots=fade*sm_marks(rest,7.5,.03+.24*sun,vec2f(.35,1.05),3,px); c*=mix(vec3f(1.),vec3f(.86,.74,.66),spots*below*(.45+.55*sun)); let mole=fade*sm_marks(rest,74.,.30,vec2f(.7,1.5),40,px); c*=mix(vec3f(1.),vec3f(.50,.36,.30),mole*below*.85); }
 ${neck ? '' : `if(px<5.&&q.y<1400.){ // moles of 3 to 6 mm: a few on the whole body, most of them flat and light; none on the neck, where they would cost time in the view of the face
  let fade=(1.-smoothstep(3.,5.,px))*(1.-smoothstep(1365.,1400.,q.y)); let big=fade*sm_marks(rest+20.,118.,.34,vec2f(1.4,3.1),140,px); c*=mix(vec3f(1.),mix(vec3f(.52,.37,.30),vec3f(.74,.58,.48),fract(rest.y*.0087)),big*below*.8);
  // healed and fresh spots on the shoulders, the upper back and the chest
  let spot=fade*sm_marks(rest+7.,19.,.13*max(back,.55*chest),vec2f(.7,1.9),60,px); c*=mix(vec3f(1.),vec3f(.93,.70,.66),spot*below*.75); }`}
 ${hand || neck ? '' : `if(px<3.5){ var scar=0.; if(armed>0.){ ${scars('arm')} } if(leg*(1.-armed)>0.){ ${scars('leg')} } c=mix(c,vec3f(dot(c,vec3f(.34)))*vec3f(1.22,1.06,1.0)*1.04,.55*min(scar,1.));
  // stretch marks at the hip: thin pale lines that run down and outward
  let hipAt=smoothstep(${(hip[1] - 40).toFixed(1)},${(hip[1] + 10).toFixed(1)},q.y)*(1.-smoothstep(${(hip[1] + 60).toFixed(1)},${(hip[1] + 110).toFixed(1)},q.y))*smoothstep(120.,145.,q.z)*(1.-armed); if(hipAt>.01){ let w=q.y*.32+q.x+9.*(sm_value(rest/21.+77.)-.5); let cut=abs(fract(w/6.3)-.5)*6.3; let some=smoothstep(.56,.72,sm_value(vec3f(rest.x/9.,rest.y/26.,rest.z/26.)+5.)); c=mix(c,c*vec3f(1.07,1.12,1.12),(1.-smoothstep(.45,.95+px,cut))*some*hipAt*(1.-smoothstep(2.,3.5,px))); } }`}
 // openings of the small hairs: only near
 ${neck ? '' : 'if(px<.7&&q.y<1400.){ let pore=(1.-smoothstep(.35,.7,px))*(1.-smoothstep(1365.,1400.,q.y))*sm_marks(rest,2.9,.55,vec2f(.13,.3),200,px); c*=mix(vec3f(1.),vec3f(.90,.78,.74),pore*below*(.35+.4*leg+.3*armed)); }'}
 // the chin and the jaw keep light away from the upper neck
 c*=1.-vec3f(.27,.33,.36)*smoothstep(1398.,1478.,rest.y)*(1.-smoothstep(1500.,1540.,rest.y))*(1.-smoothstep(42.,72.,rest.x));
 worn=min(worn,1.); return Ground(c,.50+.07*worn*below+.05*leg*below+.04*(near-.5),(.55+.75*worn+.25*leg)*below); }
/** Slope of the fine relief for each mm: small fields between fine lines, longer lines where the skin folds. It goes away before a picture point is wider than a field. */
const sm_turn=mat3x3f(.36,.48,-.8,-.8,.6,0.,.48,.64,.6); // so that no field lies along an axis of the body
fn skinRelief(rest:vec3f,px:f32)->vec3f{ var g=vec3f(0.); if(px>1.15){return g;} let q=sm_turn*rest; let bend=sm_noise(q/5.3).xyz; let part=sm_noise(q/19.+7.); let way=normalize(part.xyz+bend*.35+1e-4); // the lines change their direction from place to place
 let a=1.-smoothstep(.16,.5,px); if(a>0.){ let w=q+.5*bend; let f=sm_noise(w/.62); g+=(a*.075*f.xyz*(1.-2.*abs(f.w-.5)))*sm_turn; g+=(a*.03*sm_noise(q.zxy/.37+9.).yzx)*sm_turn; }
 let b=1.-smoothstep(.45,1.15,px); if(b>0.){ g+=(b*.022*sm_noise((q+1.1*bend)/1.7+3.).xyz)*sm_turn; let l=sm_noise((q+2.2*bend+way*dot(q,way)*-.62)/2.3+41.); g+=(b*.026*(l.xyz-way*.62*dot(l.xyz,way)))*sm_turn; } return g; }
fn neckNoise(rest:vec3f)->vec3f{ return vec3f(sm_value(rest/17.+3.),sm_value(rest/48.+23.),sm_value(rest/26.+11.)); }
/** Form of the neck that the mesh does not have, mm: the muscle from behind the ear to the breast bone with the hollow in front of it, and two faint lines across the throat.
 * w: neckNoise(rest). It changes slowly: once for a point, not again for the two steps beside it. rx, ry: the change of the place to the next picture points. The form goes away in small pictures of her, where a picture point is 2 to 4 mm wide. */
fn neckForm(rest:vec3f,w:vec3f)->f32{ let z=abs(rest.z); let on=smoothstep(1395.,1425.,rest.y)*(1.-smoothstep(1488.,1512.,rest.y)); let front=smoothstep(-12.,8.,rest.x); let way=mix(11.,58.,clamp((rest.y-1415.)/118.,0.,1.));
 let a=(z-way)/9.5; let b=(z-way+15.)/7.; var h=2.6*exp(-a*a)-1.5*exp(-b*b)*smoothstep(4.,12.,z); let up=rest.y-.32*(41.-rest.x)+3.*(w.x-.5)+13.*(w.y-.5);
 let one=(up-1469.)/2.6; let two=(up-1442.)/3.; let some=smoothstep(.25,.6,w.z); h-=.12*exp(-one*one)*some+.08*exp(-two*two)*(1.-some); return h*on*front; }
fn neckStep(rest:vec3f,rx:vec3f,ry:vec3f,px:f32)->vec2f{ if(px>4.||rest.y<1395.||rest.y>1512.){return vec2f(0.);} let w=neckNoise(rest); return (vec2f(neckForm(rest+rx,w),neckForm(rest+ry,w))-neckForm(rest,w))*(1.-smoothstep(2.,4.,px)); }
${body ? `/** Thickness of the flesh for light that goes through (mm) and bend of the form (1/mm), from the place alone. At the join of the forearm they are those of the hand (skin.js), at the neck those of the face. */
fn skinForm(rest:vec3f)->vec2f{ let z=abs(rest.z); let y=rest.y; let arm=smoothstep(150.,190.,z); let leg=1.-smoothstep(${(hip[1] - 60).toFixed(1)},${(hip[1] + 40).toFixed(1)},y);
 let limb=mix(vec2f(12.,.05),vec2f(16.,.018),smoothstep(${(elbow[1] - 90).toFixed(1)},${(shoulder[1] - 40).toFixed(1)},y));
 let low=mix(mix(vec2f(7.,.06),vec2f(10.,.03),1.-smoothstep(120.,165.,rest.x)),mix(vec2f(12.,.02),vec2f(18.,.013),smoothstep(300.,620.,y)),smoothstep(60.,130.,y));
 let trunk=mix(vec2f(18.,.010),vec2f(14.,.036),smoothstep(1380.,1415.,y)); return mix(mix(trunk,low,leg),limb,arm*(1.-leg*step(z,170.))); }` : ''}
/** Fine hair that no eye sees alone: a soft light edge. s: share of the sun. */
fn skinFuzz(n:vec3f,v:vec3f,s:f32)->vec3f{ return pow(1.-sat(dot(n,v)),4.)*.035*(L.sunColour.rgb*s*sat(dot(n,L.sunTo.xyz)+.3)+skyAt(n))*vec3f(.92,.84,.78); }
/** more: part (free), openness to the sky 0 to 1, thickness of the flesh in mm, bend 1/mm. colour: factor on the ground, for a picture that adds detail. */
fn skinLight(rest:vec3f,n:vec3f,v:vec3f,p:vec3f,frag:vec2f,more:vec4f,colour:vec3f,by:Near)->Flesh{
 let rx=by.rx; let ry=by.ry; let px=by.px; let k=skinGround(rest,min(px,8.)); let g=skinRelief(rest,px)*k.relief;
 let sx=by.sx; let sy=by.sy; let r1=cross(sy,n); let r2=cross(n,sx); let det=dot(sx,r1); var dh=(vec2f(dot(g,rx),dot(g,ry))${body ? '+neckStep(rest,rx,ry,px)*step(abs(rest.z),90.)' : ''})*step(px,6.); let bent=abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2)*.001; let n1=select(n,normalize(bent),dot(bent,n)>.3*length(bent)&&abs(det)>1e-14);
 let c=k.tint*colour; let sky=mix(.35,1.,clamp(more.y,0.,1.)); let s=sunlitFrom(p,n,frag,CLOTH_EDGE); var o=plain(c,n1,v,k.rough,.0248,s)*mix(vec3f(sky),vec3f(1.),.35);
 // red light goes farther under the skin than green and blue: a warm soft edge of the shadow, more where the form is round and small
 let reach=vec3f(.42,.17,.09)*mix(.8,1.35,clamp(more.w/.10,0.,1.)); let nl=dot(n1,L.sunTo.xyz); let turn=clamp((nl+reach)/(1.+reach),vec3f(0.),vec3f(1.)); o+=max(vec3f(0.),turn*turn*(1.+.5*reach)-max(0.,nl))*L.sunColour.rgb/PI*c*mix(.35,1.,s);
 o+=exp(-more.z/vec3f(3.4,1.1,.6))*sat((.35-nl)/1.35)*L.sunColour.rgb/PI*c*mix(2.,.8,through());
 o+=skinFuzz(n,v,s);
 let nf=dot(n,L.sunTo.xyz); let tf=clamp((nf+reach)/(1.+reach),vec3f(0.),vec3f(1.)); let soft=max(vec3f(0.),tf*tf*(1.+.5*reach)-max(0.,nf))*L.sunColour.rgb*mix(.35,1.,s);
 return Flesh(o,dot(L.sunColour.rgb*s*sat(nf)+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))+skyAt(n)+soft,vec3f(.3333))); }
fn skinAt(rest:vec3f,n:vec3f,v:vec3f,p:vec3f,frag:vec2f,more:vec4f)->vec3f{ return skinLight(rest,n,v,p,frag,more,vec3f(1.),skinNear(rest,p)).c; }
`
}
