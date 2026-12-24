import{U as G}from"./three.module-B_kofrnT.js";import{r as j}from"./nature-uY2sBdKR.js";import{m as I,g as w}from"./landscape-4rflgHNk.js";import{G as U,C as x,Y as V,n as A,Z as T,_ as Z,V as B,c as F,$ as Y,a0 as $,a1 as S,a2 as q,M as D,I as E}from"./three.core-D198Xm33.js";import"./SimplexNoise-CP3rPkJS.js";const H=1,K={arch:{type:"sdf",layer:"gates",options:{sun:[.8,.35,-.45],ambient:.42},graph:{root:"gate",nodes:{hull:{type:"torus",radius:6,tube:.65,rotation:[1.570796,0,0],color:"#54516a"},band:{type:"torus",radius:5.46,tube:.22,rotation:[1.570796,0,0],color:{$:"glow"}},gate:{type:"union",inputs:["hull","band"]}}}}},L=[{id:"west",template:"arch",position:[-13,3,-27],rotation:[0,.24,0],args:{glow:[.25,4,7]}},{id:"east",template:"arch",position:[26,2,-54],scale:.8,rotation:[0,-.4,0],args:{glow:[.25,4,7]}},{id:"voyager",type:"model",url:"./titan/voyager.glb",layer:"spacecraft"}],O={version:H,templates:K,nodes:L};function R(){const f=new U,m=j(786854),y=new x("#121727"),v=new x("#ffc36e"),h=new x("#60e8ff"),c=new V,i=new A({fog:!0,uniforms:T.clone(G.fog),vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 p,n,tint;
      void main(){
        vec4 wp=instanceMatrix*vec4(position,1.);
        p=wp.xyz; n=normalize(mat3(instanceMatrix)*normal);
        tint=instanceColor;
        vec4 mvPosition=modelViewMatrix*wp;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 p,n,tint;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      void main() {
        float x=(p.x+p.z)*3.4;
        float y=p.y*2.7;
        float seed=hash(floor(vec2(x*.35,y)));
        float win=step(.781,seed)*step(.36,fract(y))*step(.25,fract(x))*(1.-abs(n.y));
        float lit=max(0.,dot(n,vec3(.77,.41,-.5)));
        vec3 c=tint*(lit+.3)+vec3(.16,.071,.04)*pow(lit,3.);
        c+=win*mix(vec3(1.,.457,.117),vec3(.083,.65,.86),step(.94,seed))*(.1+.59*hash(floor(p.xz)));
        c+=vec3(.041,.014,.01)*smoothstep(.89,.92,fract(y*.22));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`}),p=[],d=[],M=[];function r(a,e,t,o,l,n,s,g=y){c.position.set(e,t,o),c.scale.set(l,n,s),c.updateMatrix(),a.push([c.matrix.clone(),g])}function _(a,e,t,o,l){const n=y.clone().multiplyScalar(1+m()*6),s=l?M:p;if(r(s,a,(t-1)/2,e,o,t+1,o,n),!(t<5)&&(r(s,a,t*.88,e,o*1.18,t*.14,o*1.18,n),r(s,a,t*1.04,e,o*.63,t*.1,o*.63,n),r(s,a,t*1.12,e,o*.18,t*.2,o*.18,n),r(d,a,t*1.22,e,.16,.16,.16,v),l)){r(M,a,t*.65,e,o*1.2,t*.04,o*1.2,n);for(const u of[.65,.834,.918])r(d,a,t*u,e,1.21*o,.105,1.21*o,h);for(let u=0;u<6;u++){const P=u*Math.PI/3;r(p,a+Math.cos(P)*o*.48,t*.66,e+Math.sin(P)*o*.48,o*.19,t*.7,o*.19,n)}const g=w("#ff461b",3);g.position.set(a,t*1.22,e),f.add(g)}}for(const[a,e,t,o]of[[-34,-43,26,18],[-28,-17,15,8],[48,-63,25,13],[14,-143,32,11]])for(let l=0;l<t*11;l++){const n=m()*2*Math.PI,s=Math.sqrt(m()),g=a+Math.cos(n)*t*s,u=e+Math.sin(n)*t*s;_(g,u,1+o*(1-s)*(.15+m()*.98),.7+m()*2.1,!1)}for(const a of[[-37,-42,34,4],[-30,-54,28,3],[-24,-45,23,2.6],[-43,-38,26,3],[-31,-31,18,3],[42,-56,20,3.5],[53,-73,31,3.2],[58,-60,24,3.5],[9,-121,21,2.5]])_(...a,!0);const C=new Z([[-19,3,51],[-13,3,32],[-9,3.4,10],[-12,4,-14],[-23,4,-29]].map(a=>new B(...a))),k=new F(new Y(C,96,.47,8,!1),new $({color:"#373c51"}));f.add(k);for(let a=0;a<120;a++){const{x:e,y:t,z:o}=C.getPointAt(a/120);a%8===0&&r(p,e,t/2,o,.55,t,.67),r(d,e+.47,t+.04,o,.082,.083,.5,v),r(d,e-.47,t+.04,o,.082,.083,.5,v)}function b(a,e,t){const o=new E(e,t,a.length);a.forEach(([l,n],s)=>{o.setMatrixAt(s,l),o.setColorAt(s,n)}),f.add(o)}return b(p,new S,i),b(M,new q(.5,.5,1,16),i),b(d,new S,new D),f}async function z(f,m){const{add:y,animate:v,pin:h}=f;y("terrain",I(m)),y("city",R()),await f.load(O);const c=f.objects.get("voyager");for(const i of[-2.18,2.18]){const p=w("#35dfff",4.4);p.position.set(i,0,4.32),c.add(p);const d=w("#88faff",8,.28);d.position.copy(p.position),c.add(d)}return v(i=>{c.rotation.set(.055+.025*Math.cos(i),.72+.12*Math.sin(i*.33),.145+.079*Math.cos(i*.83),"YXZ"),c.position.set(8+Math.sin(.25*i)*1.5,14.75+.4*Math.sin(.84*i),24+Math.sin(.24*i)*2)}),h({title:"Kraken Mare",detail:"Titan’s largest sea · methane and ethane",layer:"water",position:[-2,0,1]}),h({title:"Voyager",detail:"Survey craft · glTF",object:c,position:[0,2,0]}),h({title:"Haven",detail:"Procedural settlement · 4 districts",layer:"city",position:[-37,45,-42]}),{camera:[0,17,64],target:[0,17,-12],portraitZoom:36,max:156}}export{z as titan};
