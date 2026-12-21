// Shared physical and visible test site. X forward, Y up, Z right.
// The two outdoor profiles are approximate, in SI. The kit mass is an
// experimental load, not a specification for a pressure vessel.
export const climates={
  earth:{g:9.81,rho:1.225,kit:0},
  titan:{g:1.352,rho:5.3,kit:12}
}
export function yard(seed,planet='earth'){
  if(!Number.isInteger(seed)||seed<0||seed>65535||!Object.hasOwn(climates,planet))throw RangeError('Invalid yard')
  let state=seed
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>8)/16777216
  const range=(a,b)=>a+(b-a)*random()
  const object=(x,z,top,depth,width,yaw)=>({x,z,top,depth,width,yaw})
  // First top is the chair under test. The others stay in world space.
  const tops=[
    object(0,0,range(.452,.47),.19,.22,range(-.38,.38)),
    object(-.61,-.65,range(.4,.51),.2,.235,range(-1.2,1.2)),
    object(.49,-1.15,range(.68,.83),.44,.33,range(-.37,.37)),
    object(1.62,-.88,range(.41,.57),.21,.2,range(-1.2,1.2)),
    object(2.76,-1.05,range(.61,.96),.42,.32,range(-.66,.66))]
  const rise=range(.012,.069),rough=range(.002,.013),stair=5+Math.floor(random()*4)
  return {seed,planet,...climates[planet],tops,rise,rough,stair}
}
export function yardWGSL(site,seated){
  const {seed,rough,rise,stair,tops}=site
  return `
struct Top { origin:vec2f, halfSpan:vec2f, top:f32, axes:vec2f }
fn furniture(id:u32,dz:f32)->Top{
  var obj=array<Top,5>(
    ${tops.map(({x,z,top,depth,width,yaw},i)=>
      'Top(vec2f('+x+','+z+'),vec2f('+depth+','+width+'),'+top+',vec2f('+Math.cos(yaw)+','+Math.sin(yaw)+'))').join(',\n    ')});
  var a=obj[id];
  if(id==0u){a.origin+=${seated?'vec2f(0.,dz)':'vec2f(.06,-.76+dz)'};}
  return a;
}
fn orientTop(t:Top,p:vec2f)->vec2f{return t.axes*p.x+vec2f(-t.axes.y,t.axes.x)*p.y;}
fn overTop(t:Top,p:vec2f)->bool{
  let d=p-t.origin;
  return abs(dot(d,t.axes))<=t.halfSpan.x&&abs(dot(d,vec2f(-t.axes.y,t.axes.x)))<=t.halfSpan.y;
}
fn stoneLevel(tile:vec2i)->f32{
  if(tile.x<2){return 0.;}
  var h=u32(tile.x)*15823u+u32(tile.y)*89017u+${seed}u;
  h=(h^(h>>16u))*2246822519u;h=(h^(h>>13u))*3266489917u;
  let bump=f32(h>>16u)/65535.*${rough};
  let tier=clamp((tile.x-${stair}+2)/2,0,2);
  return bump+f32(tier)*${rise};
}
fn tileAt(p:vec2f)->vec2i{
  let row=i32(floor(p.y/.16));
  return vec2i(i32(floor(p.x/.24-.5*f32(row&1))),row);
}
fn yardFloor(p:vec3f)->f32{
  var y=stoneLevel(tileAt(p.xz));
  if(p.y>.32&&p.z< -.35){
    for(var i=0u;i<5u;i++){
      let t=furniture(i,0.);
      if(p.y>t.top-.07&&overTop(t,p.xz)){y=max(y,t.top);}
    }
  }
  return y;
}
`
}
