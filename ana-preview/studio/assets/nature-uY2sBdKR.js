import{U as B}from"./three.module-B_kofrnT.js";import{P as F,a as b,V as z,C as S,Z as T,n as C,c as q,D as U,ai as G,z as L,L as R,am as j,m as W,a1 as N,b5 as V,b6 as X,au as Y,b7 as E,o as w}from"./three.core-D198Xm33.js";function O(e){return()=>(e=Math.imul(1664525,e)+1013904223>>>0)/4294967296}function k(){const e=O(87954),t=new U(Uint8Array.from({length:256**2},()=>e()*256),256,256,G);return t.wrapS=t.wrapT=L,t.magFilter=t.minFilter=R,t.needsUpdate=!0,t}const P=`
uniform sampler2D mapNoise;
float noise(vec2 p){
 vec2 f=fract(p);
 return texture2D(mapNoise, (floor(p)+f*f*(3.-2.*f)+.5)/256.).x;
}
float fbm(vec2 p) {
 mat2 m = mat2(1.6,1.2,-1.2,1.6);
 float n=0., w=.52;
 for(int i=0;i<7;i++){
  n+=w*noise(p); p=m*p+14.7; w*=.49;
 }
 return n;
}
`,Z=`
varying vec3 ray;
uniform vec3 sun,planet,top,middle,horizon,halo,planetAxis,planetLight,moonColA,moonColB;
uniform vec4 moonA,moonB;
uniform float planetRadius,cloud,stars,px;
${P}
// The planet, its rings and two glowing moons: the same as the WebGPU sky bake (gpu-ocean.js saturn, moonGlow).
vec3 saturn(vec3 rd, vec3 bg) {
 vec3 center=normalize(planet);
 float radius=planetRadius;
 vec3 axis=normalize(planetAxis);
 vec3 light=normalize(planetLight);
 float b=dot(rd,center);
 vec3 v=b*rd-center;
 float d=length(v);
 float hit=5.;
 vec3 c=bg;
 float h=smoothstep(-.04,.45,rd.y);
 if (b>0. && d<radius) {
   hit=b-sqrt(radius*radius-d*d);
   vec3 n=(rd*hit-center)/radius;
   float lat=dot(n,axis);
   float u=lat+.008*fbm(n.xy*10.);
   float bands=.47+.26*noise(vec2(u*23.,1.))+.15*noise(vec2(u*130.,4.))+.11*cos(28.*u)+.06*noise(vec2(900.*u,3.));
   float l=smoothstep(-.27,1.,dot(n,light));
   float rim=pow(1.-max(dot(n,-rd),0.),3.);
   vec3 tint=mix(vec3(.825,.44,.265),vec3(1.4,1.18,.85),bands);
   vec3 surface=vec3(.072,.112,.199)*bands+tint*(pow(l,.6)*.84+.32*rim*(.25+l));
   c=mix(bg,surface,(.47+.44*h)*smoothstep(0.,.003,radius-d));
 }
 if(abs(dot(center,axis))<.03){
  // seen from inside the ring plane (Titan orbits in it): a line through the disc and its shadow band
  float tc=dot(center,rd);
  vec3 pc=rd*tc-center;
  float yoff=dot(pc,axis);
  float rr=length(pc-axis*yoff)/radius;
  float wy=abs(yoff)/(tc*px);
  float tau=0.;
  if(rr>1.239 && rr<2.27){tau=rr<1.527?.08:rr<1.951?1.8:.55; if(rr>1.951 && rr<2.025) tau=.08;}
  if(hit<5.){
   vec3 n=(rd*hit-center)/radius;
   c*=1.-.6*(1.-smoothstep(.03,.09,abs(dot(n,axis)+sign(dot(light,axis))*.28)));
  }
  if(hit>=5. || dot(pc,center)<0.) c=mix(c,vec3(.9,.82,.66)*(.35+.65*smoothstep(-.2,.3,sun.y+.3)),(1.-exp(-tau*3.))*(1.-smoothstep(0.,1.5,wy))*.8);
  return c;
 }
 float t=dot(center,axis)/dot(rd,axis);
 if(t>0. && t<hit) {
   vec3 q=(rd*t-center)/radius;
   float f=length(q);
   if(f>1.21 && f<2.35) {
     float shade = dot(q,light)<0. ? smoothstep(.985,1.01,length(cross(q,light))) : 1.;
     float a=smoothstep(1.21,1.59,f)*(.48+.34*noise(vec2(28.*f,5.))+.15*sin(167.*f));
     a*= 1.-.93*smoothstep(1.88,1.93,f)*(1.-smoothstep(1.97,2.01,f));
     a*= 1.-.5*smoothstep(2.,2.05,f);
     a+=.4*(1.-smoothstep(.002,.008,abs(f-2.29)));
     c=mix(c,mix(vec3(.19,.16,.26),vec3(1.,.815,.64),shade),a*(.52+.48*h)*smoothstep(0.,.045,2.35-f));
   }
 }
 return c;
}
vec3 moonGlow(vec3 rd, vec4 m, vec3 col){
 if(m.w<=0.) return vec3(0.);
 float dm=dot(rd,normalize(m.xyz));
 if(dm<.85) return vec3(0.);
 float ang=acos(min(dm,1.));
 vec3 c=col*(.06*exp(-ang*10.)+.3*exp(-ang*55.))*(.55+.45*stars);
 float r=max(m.w,px);
 if(ang<r){
  vec3 e1=normalize(cross(m.xyz,vec3(0.,1.,0.)));
  vec2 q=vec2(dot(rd,e1),dot(rd,cross(e1,normalize(m.xyz))))/r;
  float pat=.6*noise(q*3.+vec2(7.))+.4*noise(q*9.);
  c+=col*(1.2+1.3*pat)*(.7+.3*sqrt(1.-min(dot(q,q),1.)))*(m.w/r)*(m.w/r);
 }
 return c;
}
void main(){
 vec3 r=normalize(ray);
 float y=max(0.,r.y);
 float d=length(r-sun);
 vec3 base=mix(horizon,middle,1.-exp(-y*5.));
 base=mix(base,top,1.-exp(-y*y*5.8));
 vec3 c=base;
 vec2 uv=r.xz/(.09+y);
 vec2 s=r.xz/(1.+r.y+.0001)*1200.;
 float spark=texture2D(mapNoise,(floor(s)+.5)/256.).x;
 c+=stars*smoothstep(.17,.61,y)*step(.997,spark)*max(0.,1.-length(fract(s)-.5)*2.)*(.5+.5*noise(s*.03));
 if(planetRadius>0.) c=saturn(r,c);
 float a=fbm(uv*1.8+fbm(uv*1.2)*1.4);
 float b=fbm(uv*vec2(2.3,8.)+a*3.);
 float clouds=smoothstep(.41,.73,.7*a+.3*b)*cloud;
 vec3 grey=mix(vec3(.36,.299,.395),vec3(.07,.13,.23),smoothstep(0.,.45,y));
 vec3 edge=mix(halo,base*1.3,smoothstep(.09,.43,y));
 c=mix(c,mix(edge,grey,smoothstep(.46,.77,a)),clouds*.84*smoothstep(.0,.11,y));
 c+=halo*exp(-d*4.9)*vec3(.68,.38,.195);
 c+=halo*exp(-d*12.)*vec3(.74,.47,.23);
 c+=vec3(.78,.71,.62)*exp(-34.*d);
 c+=vec3(1.8,1.9,1.75)*(1.-smoothstep(.016,.019,d));
 gl_FragColor=vec4(pow(max(c,0.),vec3(2.2))+moonGlow(r,moonA,moonColA)+moonGlow(r,moonB,moonColB),1.);
}`;function $(e,t){const s=o=>e.moons?.[o]?[...e.moons[o].dir,e.moons[o].r]:[0,1,0,0],a=o=>e.moons?.[o]?e.moons[o].color:[0,0,0];return{sun:new z(...e.sun).normalize(),planet:e.planet??[.235,.214,-1],planetRadius:e.planetRadius??0,planetAxis:e.planetAxis??[-.36,.86,.366],planetLight:e.planetLight??[-1,-.28,-.32],moonA:new w(...s(0)),moonB:new w(...s(1)),moonColA:a(0),moonColB:a(1),px:2/t,top:e.top??[.035,.089,.19],middle:e.middle??[.36,.42,.58],horizon:e.horizon??[1,.644,.378],halo:e.halo??[1,.85,.62],cloud:e.cloud??1,stars:e.stars??1}}function J(e,t,s=256){const a=new j,o=k(),p=new C({uniforms:Object.fromEntries(Object.entries({...$(t,s),mapNoise:o}).map(([f,i])=>[f,{value:i}])),side:W,depthWrite:!1,vertexShader:`varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:Z}),v=new N(2,2,2);a.add(new q(v,p));const d=new V(s,{type:e.extensions.has("EXT_color_buffer_float")?X:Y});return new E(.01,10,d).update(e,a),p.dispose(),v.dispose(),o.dispose(),d}function K(e){const t=e.objects?.get("water"),s=e.londonMap;if(!t||!s?.bounds)return null;const{scale:a,bounds:{x0:o,x1:p,z0:v,z1:d}}=s,f=e.globe?12:1,i=new F(p-o,d-v,f,f),u=i.attributes.position;for(let r=0;r<u.count;r++){const m=u.getX(r)+(o+p)/2,c=-u.getY(r)+(v+d)/2,h=e.globe?.seaY(m,c)??0;u.setXYZ(r,m*a,h*a,c*a)}i.deleteAttribute("normal"),i.deleteAttribute("uv");const n={...T.clone(B.fog),mapNoise:{value:k()},sky:{value:null},deep:{value:new S},sun:{value:new z},time:{value:0},panel:{value:null},lit:{value:!1},toPanel:{value:new b}},x=new C({uniforms:n,fog:!0,toneMapped:!1,vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(wp,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,fragmentShader:`
      #include <fog_pars_fragment>
      uniform samplerCube sky;
      uniform sampler2D panel;
      uniform mat4 toPanel;
      uniform bool lit;
      uniform vec3 sun,deep;
      uniform float time;
      varying vec3 wp;
      ${P}
      void main(){
        vec3 eye=cameraPosition-wp;
        vec3 viewDir=normalize(eye);
        float wave=1.-smoothstep(15.,100.,length(eye));
        vec2 q=wp.xz*vec2(2.4,5.8);
        float t=.55*time;
        vec2 n=vec2(noise(q+vec2(t,0.)),noise(q.yx+vec2(-t,0.)))-.5;
        n+=.55*(vec2(noise(q*2.4-t),noise(q*2.1+t))-.5);
        vec3 normal=normalize(vec3(.09*n.x*wave,1.,.14*n.y*wave));
        vec3 ray=reflect(-viewDir,normal);
        float f=.12+.65*pow(1.-clamp(dot(viewDir,normal),0.,1.),4.);
        vec3 light=textureCube(sky,ray).rgb*vec3(.6,.73,.86);
        if(lit){
          vec3 origin=(toPanel*vec4(wp,1.)).xyz;
          vec3 dir=(toPanel*vec4(ray,0.)).xyz;
          if(origin.z>0. && dir.z<-.0001){
            vec2 uv=origin.xy-dir.xy*(origin.z/dir.z);
            if(all(lessThan(abs(uv-.5),vec2(.5))))light=texture2D(panel,mix(vec2(.035),vec2(.965),uv)).rgb;
          }
        }
        float s=clamp(dot(ray,sun),0.,1.);
        vec3 rgb=mix(deep,light,f)+vec3(1.,.74,.41)*pow(s,650.);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`}),l=new q(i,x);l.name="Dock water",l.userData.glFallback=!0,l.raycast=()=>{},t.add(l);const g=new b;return{update(r){const{preset:m,waterPanel:c}=e;if(l.visible=!!r&&m.water!==!1,n.sky.value=r,n.panel.value=c?.map??null,n.lit.value=!!c,!(!l.visible||!t.visible)&&(n.deep.value.set(m.deep),n.sun.value.fromArray(m.sun).normalize(),n.time.value=e.time,c)){const{object:h,reverse:A,width:_,height:y,y:M,z:D}=c;h.updateWorldMatrix(!0,!1),g.copy(h.matrixWorld).invert(),n.toPanel.value.set((A?-1:1)/_,0,0,.5,0,-1/y,0,.5+M/y,0,0,1,-D,0,0,0,1).multiply(g)}},dispose(){l.removeFromParent(),i.dispose(),x.dispose(),n.mapNoise.value.dispose()}}}export{K as d,O as r,J as s};
