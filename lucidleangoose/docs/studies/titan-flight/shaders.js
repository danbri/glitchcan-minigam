// Camera-relative throughout. Write linear perspective depth for opaque
// surfels and the underlying surface nets into the same hardware buffer.
export const common = `#version 300 es
precision highp float;
uniform vec3 eye, fw, up, rt;
uniform vec2 fov;
uniform float altitude, rad, front, back, detail;
uniform sampler2D grain;
const vec3 sun=vec3(-.766,.46,.45);
vec4 project(vec3 p) {
  float w=dot(p,fw);
  return vec4(vec2(dot(p,rt),dot(p,up))/fov,
    w*(back+front)/(back-front)-2.*back*front/(back-front), w);
}
float haze(vec3 d) {return pow(max(0.,dot(d,normalize(vec3(-.67,.24,-1)))),4.);}
vec3 horizon(vec3 d){return mix(vec3(.82,.518,.258),vec3(1.15,.917,.536),haze(d));}
`
const fragment = `
out vec4 pixel;
float n(vec2 p){return texture(grain,p/256.).r;}
float fb(vec2 p) {
  mat2 r=mat2(1.66,1.26,-1.26,1.66);
  return .51*n(p)+.26*n(r*p)+.14*n(r*r*p)+.07*n(r*r*r*p)+.04*n(r*r*r*r*p);
}
vec3 finish(vec3 c){
  float d=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  return c+(d-.5)*.009;
}
`
export const skyVS =
  common +
  `
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(uv,1,1);
}`
export const skyFS =
  common +
  fragment +
  `
in vec2 uv;
vec3 saturn(vec3 d,vec3 bg,float air) {
  vec3 c=normalize(vec3(.36,.381,-1.));
  vec3 v=d-c*dot(d,c);
  float a=.087;
  if(length(v)>a*2.42||dot(d,c)<0.) return bg;
  vec3 axis=normalize(vec3(-.31,1.,.49));
  float r2=dot(v,v)/(a*a), h=sqrt(max(0.,1.-r2));
  vec3 norm=v/a-d*h;
  float k=dot(norm,axis);
  float bands=.055*sin(k*92.)+.08*sin(k*37.)+.1*sin(k*12.)+.065*sin(k*176.);
  vec3 light=normalize(vec3(-.92,.34,.36));
  float day=pow(max(.0,dot(norm,light)),.46);
  vec3 ball=vec3(.17,.152,.14)+(.83+bands)*day*vec3(1.,.896,.685);
  float t=dot(c,axis)/dot(d,axis);
  vec3 p=(t*d-c)/a;
  float r=length(p);
  float occ=length(p-light*dot(light,p));
  float rings=smoothstep(1.18,1.31,r)*(1.-smoothstep(2.21,2.26,r))*
    (.61+.17*sin(39.*r)+.09*sin(106.*r)+.13*sin(250.*r))*
    smoothstep(.006,.05,abs(r-1.88));
  if(r2<1.&&t>dot(c,d)-h*a)rings=0.;
  vec3 ringCol=vec3(1.,.879,.67)*mix(.19,1.,max(step(0.,dot(light,p)),smoothstep(.93,1.04,occ)));
  vec3 body=mix(bg,ball,1.-smoothstep(.977,1.02,r2));
  return mix(bg,mix(body,ringCol,rings),.99-.45*air);
}
void main(){
  vec3 d=normalize(fw+rt*uv.x*fov.x+up*uv.y*fov.y);
  vec3 o=eye/rad+vec3(0,1,0);
  float b=dot(o,d), rr=length(cross(o,d));
  float air=1.-smoothstep(2000.,150000.,altitude);
  float e=dot(normalize(o),d);
  float halo=haze(d);
  vec3 bg=vec3(.022,.032,.054)+vec3(.059,.08,.105)*fb(d.xy*8.+d.z*3.);
  vec2 s=d.xy/max(.1,abs(d.z))*510.;
  float star=texelFetch(grain,ivec2(mod(floor(s),256.)),0).a;
  bg+=step(.996,star)*max(0.,1.-length(fract(s)-.5)*2.)*.73;
  vec3 sky=mix(horizon(d),mix(vec3(.222,.142,.112),vec3(.46,.267,.12),halo),smoothstep(.0,.91,e));
  vec2 clouds=d.xz/(.18+abs(e))*vec2(2.,12.);
  sky+=(.036+.17*halo)*(fb(clouds+fb(clouds*.5)*2.)-.47);
  sky+=vec3(.36,.24,.13)*pow(halo,8.);
  bg=saturn(d,mix(bg,sky,air),air);
  if(b<0.){
    float edge=rr-1.;
    vec3 q=normalize(o+d*(-b-sqrt(max(.0,1.-rr*rr))));
    float light=smoothstep(-.17,.72,dot(q,normalize(vec3(-.79,.33,.32))));
    vec2 f=vec2(q.x+q.y*.42,q.z+q.y*.18);
    float warp=fb(f*9.);
    float zones=fb(f*6.+warp*2.)+.06*fb(f*170.)+.05*sin(q.z*33.+warp);
    float lake=smoothstep(.673,.706,zones+.14*abs(q.z));
    float bands=fb(vec2(q.x*3.+q.y*2.,q.z*47.+warp*2.));
    float land=1.-smoothstep(25000.,340000.,altitude);
    vec3 soil=mix(vec3(.72,.44,.18),vec3(.205,.123,.096),lake);
    soil*=.76+.29*fb(f*515.)+.14*fb(f*2417.);
    vec3 smog=vec3(.962,.60,.22)*(.72+.42*bands+.11*warp);
    vec3 disk=mix(soil,smog,.71-.68*land);
    disk*=vec3(.11,.114,.17)+light*vec3(1.13,1.06,1.);
    float rim=exp(-abs(edge)*8.);
    disk=mix(disk,vec3(1.,.711,.36)*(.24+.85*light),rim*.75);
    vec3 blue=vec3(.265,.59,.854)*(.13+.93*light);
    vec3 glow=blue*exp(-max(edge-.006,0.)*51.)+vec3(.2,.074,.009)*exp(-abs(edge)*18.);
    disk=mix(disk,blue,.7*exp(-abs(edge)*56.));
    vec3 moon=mix(disk,bg+glow,smoothstep(-.002,.003,edge));
    bg=mix(moon,bg,air);
    if(e<0.)bg=mix(bg,horizon(d)*.87,air*smoothstep(0.,.03,-e));
  }
  pixel=vec4(finish(bg),1.);
}`

export const terrainVS =
  common +
  `
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 attrs;
out vec3 pos, nor, info;
out vec2 disc;
uniform float radius;
void main(){
  pos=p;
  nor=normal;
  info=attrs;
  disc=vec2(0);
  #ifdef SPLAT
    vec3 dx=normalize(cross(normal,abs(normal.y)<.9?vec3(0,1,0):vec3(1,0,0)));
    vec3 dy=cross(normal,dx);
    disc=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
    pos+=radius*(dx*disc.x+dy*disc.y+normal*.043);
  #endif
  gl_Position=project(pos-eye);
}`
export const terrainFS =
  common +
  fragment +
  `
in vec3 pos,nor,info;
in vec2 disc;
vec3 fog(vec3 col,vec3 p) {
  vec3 v=p-eye;
  float l=length(v);
  float h=1.-exp(-l/(155.+max(0.,altitude)*2.2));
  return mix(col,horizon(v/max(l,.001)),h*.91);
}
void main(){
  #ifdef SPLAT
    if(dot(disc,disc)>.94)discard;
  #endif
  vec3 N=normalize(nor);
  vec3 dir=normalize(eye-pos);
  float dist=length(eye-pos);
  float dirt=n(pos.xz*.32);
  vec2 p=pos.xz;
  float occ=info.y, lit=info.x;
  float spec=0.;
  vec3 albedo;
  if(info.z>.5){
    vec2 rock=vec2(pos.x+pos.z*.81,pos.y+.17*pos.x);
    float m=fb(rock*vec2(.53,2.2)+pos.z*.22);
    float beds=rock.y*2.5+.45*sin(.64*pos.z+pos.x*.35)+m*.94;
    float band=n(vec2(beds*2.1,7.));
    float cracks=smoothstep(.06,.13,abs(fract(beds*.42)-.49)+.07*m);
    float quartz=smoothstep(.60,.76,m*.64+band*.36);
    albedo=mix(vec3(.235,.139,.099),vec3(.648,.388,.191),m);
    albedo=mix(albedo,vec3(.835,.686,.481),quartz*.82);
    albedo*= (.69+.55*band)*(.64+.36*cracks);
    p=rock+vec2(0,pos.z*.24);
    occ*=.28+.72*smoothstep(-.25,1.3,pos.y);
    spec=.095;
  }else{
    float grit=fb(p*1.54);
    float stain=fb(p*.14+grit*.75);
    float river=smoothstep(.49,.65,stain);
    float lines=sin(35.*p.x+11.*p.y+16.*grit);
    lines*=1.-smoothstep(2.,24.,dist);
    albedo=mix(vec3(.638,.398,.21),vec3(.215,.183,.165),river);
    albedo*=.66+.53*grit+.14*dirt+.048*lines;
    spec=.045+river*.32;
    float peaks=fb(p*.0015);
    albedo=mix(albedo,mix(vec3(.19,.124,.096),vec3(.77,.485,.235),peaks),smoothstep(70.,520.,dist));
  }
  vec3 grit=texture(grain,p*.19).rgb-.5;
  vec3 sand=texture(grain,p*2.57).rgb-.5;
  vec3 dust=texture(grain,p*8.63).rgb-.5;
  float ripple=n(22.*p+4.*grit.y);
  albedo*=.89+.22*ripple+.47*sand.z+.28*dust.x;
  vec3 mic=texture(grain,p*.035).rgb-.5;
  N=normalize(N+.32*mic+.23*grit+.37*sand+.16*dust);
  float key=max(0.,dot(N,sun))*lit;
  float ao=.42+.58*occ;
  vec3 sky=vec3(.39,.456,.56)*(.73+.33*N.y);
  float wet=pow(max(.0,dot(N,normalize(dir+sun))),18.)*spec;
  vec3 col=albedo*(sky*ao+key*vec3(1.24,1.06,.83))+
    wet*lit*vec3(1.,.86,.63)+vec3(.031,.023,.02)*occ;
  col*=.925+.17*mic.y+.18*grit.x+.08*dirt;
  col+=vec3(.013,.021,.039)*(1.-lit);
  float shaft=exp(-.032*dot(pos.xz-vec2(3.,-3.),pos.xz-vec2(3.,-3.)));
  col+=shaft*(.08+.43*albedo)*vec3(.73,.89,1.);
  float edge=max(abs(pos.x),abs(pos.z));
  float fade=1.-smoothstep(125000.,177000.,edge);
  pixel=vec4(finish(fog(col,pos)),fade*(1.-smoothstep(24000.,95000.,altitude)));
}`

export const stoneVS =
  common +
  `
layout(location=0) in vec3 p;
layout(location=1) in vec3 attrs;
out vec2 disc;
flat out vec3 center, data;
void main(){
  center=p;
  data=attrs;
  disc=2.*vec2(gl_VertexID&1,gl_VertexID>>1)-1.;
  float radius=attrs.x*detail;
  #ifdef SHADOW
    vec3 q=p+radius*vec3(disc.x*1.57+.34,-.125,disc.y*1.14-.22);
  #else
    vec3 q=p+radius*(disc.x*rt+disc.y*up);
  #endif
  gl_Position=project(q-eye);
}`
export const stoneFS =
  common +
  fragment +
  `
in vec2 disc;
flat in vec3 center,data;
void main(){
  float r=data.x*detail;
  #ifdef SHADOW
    float a=1.-dot(disc,disc);
    if(a<=0.)discard;
    pixel=vec4(.042,.026,.022,.86*a);
  #else
    // Intersect an oblate, slightly irregular ice cobble in view space.
    vec3 v=center-eye+(rt*disc.x+up*disc.y)*r;
    vec3 dir=normalize(v);
    vec3 scale=vec3(1.+.3*data.y,1.3+.94*data.y,1.);
    vec3 delta=(eye-center)*scale/r, ray=dir*scale;
    float t=-dot(ray,delta)/dot(ray,ray);
    vec3 off=delta+t*ray;
    float wear=.016+.05*data.y;
    float h=1.-dot(off,off)-wear*(1.+sin(7.*off.x+4.*off.z+data.y*51.)*cos(4.*off.y+2.*off.x));
    if(h<=0.||t<0.)discard;
    float depth=r*(t-sqrt(h/dot(ray,ray)));
    vec3 local=(dir*depth+(eye-center))/r;
    vec3 N=normalize(local*scale*scale);
    vec2 p=vec2(local.x+.4*local.z,local.y+.4*local.z);
    float a=fb(7.*p+data.y*300.);
    vec3 fleck=texture(grain,p*.27).xyz-.5;
    N=normalize(N+.17*fleck+.08*sin(local.zxy*12.+data.y*93.));
    vec3 rock=mix(vec3(.145,.134,.143),vec3(.67,.527,.349),pow(data.y,2.8));
    float vein=abs(local.y+.18*local.x+.08*sin(local.z*6.)-.49*data.y+.15*(a-.5));
    rock*=.6+.64*a+.28*smoothstep(.58,.7,a)+.27*fleck.y;
    rock+=vec3(.09,.074,.047)*(1.-smoothstep(.01,.055,vein));
    float l=max(0.,dot(N,sun))*data.z;
    vec3 color=rock*(vec3(.44,.53,.66)+vec3(1.3,1.06,.83)*l);
    color+=vec3(.32,.285,.264)*pow(max(.0,dot(N,normalize(sun-dir))),22.)*data.z;
    color*=.46+.54*smoothstep(-.17,.5,local.y);
    pixel=vec4(finish(mix(color,horizon(dir),.91*(1.-exp(-depth/160.)))),1.);
    gl_FragDepth=back/(back-front)*(1.-front/(depth*dot(dir,fw)));
  #endif
}`
