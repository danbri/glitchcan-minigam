import {yardWGSL} from '../src/engine/characters/avbd-yard.js'
const stones=22*18
export const yardCount=stones+6*5
// Match the solver tile lookup in world coordinates. Only the drawing
// window follows the person. Angle, width and top come from furniture().
export function yardDrawing(site,seated){
  return yardWGSL(site,seated)+`
const STONES=${stones}u;
fn yardPart(i:u32,p:vec3f)->vec3f{
  if(i<STONES){
    let row=i32(i/22u)-9;
    let col=i32(i%22u)-11+i32(floor(originX()/.24));
    let tile=vec2i(col,row);
    let centre=(vec2f(tile)+vec2f(.5+.5*f32(row&1),.5))*vec2f(.24,.16);
    return vec3f(centre.x+.12*p.x,stoneLevel(tile)+.095*(p.y-1.),centre.y+.08*p.z);
  }
  let id=(i-STONES)/6u;
  let piece=(i-STONES)%6u;
  let t=furniture(id,${seated?'bodies[0].excitation.w':'0.'});
  let table=id==2u||id==4u;
  var h=t.top+.021*(p.y-1.);
  var xz=p.xz*t.halfSpan;
  if(piece>0u&&piece<=4u){
    let signX=select(-1.,1.,piece%2u==0u);
    let signZ=select(-1.,1.,piece>2u);
    xz=vec2f(signX,signZ)*(t.halfSpan-.035)+.018*p.xz;
    let ground=stoneLevel(tileAt(t.origin+orientTop(t,xz)));
    h=mix(ground,t.top-.042,.5+.5*p.y);
  }
  if(piece==5u){
    xz.x=-t.halfSpan.x+.024+.012*p.x;
    h=select(t.top+.16*(1.+p.y),t.top-.064+.03*p.y,table);
  }
  let world=t.origin+orientTop(t,xz);
  return vec3f(world.x,h,world.y);
}
fn yardPaint(i:u32,p:vec3f,face:u32)->vec4f{
  let side=select(select(.52,.68,face>=3u),1.,face==0u);
  if(i>=STONES){
    let id=(i-STONES)/6u;
    let piece=(i-STONES)%6u;
    let grain=.035*cos(43.*p.x+7.*sin(6.*p.z))+.018*sin(93.*p.x);
    let oak=vec3f(.64,.36,.19)+grain;
    let enamel=select(vec3f(.18,.35,.36),vec3f(.83,.37,.15),id==0u);
    let tint=select(enamel,oak,piece==0u||piece==5u);
    return vec4f(side*tint,1.);
  }
  let w=yardPart(i,p);
  let tile=tileAt(w.xz);
  let speckle=.048*sin(dot(vec2f(tile),vec2f(7.58,38.27)));
  let bevel=1.-smoothstep(.89,1.,max(abs(p.x),abs(p.z)));
  var color=vec3f(${site.planet==='titan'?'.56,.368,.241':'.396,.443,.46'})+speckle;
  for(var k=0u;k<2u;k++){
    let s=bodies[k];
    let d=(w.xz-vec2f(s.ankle.x+.047,s.side.effort.x))*vec2f(6.,13.);
    color*=1.-.79*exp(-dot(d,d)-16.*max(0.,s.ankle.y-w.y-.082));
  }
  for(var k=0u;k<5u;k++){
    let t=furniture(k,${seated?'bodies[0].excitation.w':'0.'});
    let dx=(w.xz-t.origin)/t.halfSpan;
    color*=1.-.37*exp(-.57*dot(dx,dx));
  }
  return vec4f(color*side*mix(.63,1.,bevel),1.);
}
`
}
