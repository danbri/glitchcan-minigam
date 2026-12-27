import{V as R,G as K,Q as wt,M as Y,I as $,a1 as zt,B as tt,F as V,ac as Lt,n as et,A as Nt,a as dt,C as E,x as ce,v as Kt,W as le,k as fe,i as ft,j as jt,a3 as It,c as it,e as qt,d as pt,Z as Rt,D as Tt,f as St,L as vt,E as Xt,P as yt,dj as ue,a0 as ut,a2 as de,ad as he,_ as pe,u as me,dk as ge,aa as xe,a9 as we,aF as be,h as ve}from"./three.core-D198Xm33.js";import{U as Et}from"./three.module-B_kofrnT.js";import{c as ye}from"./splats-DN1oAKCW.js";import{a as Me,h as ke}from"./splat-library-BJRdYfFW.js";import{d as ze}from"./splat-formats-Cgr8y_l7.js";import{r as mt}from"./nature-uY2sBdKR.js";import{patrolRoute as Se}from"./patrol-route-Dee29bvC.js";import{a as Ae}from"./reactive-trees-CUVx_wcU.js";import{j as Pe,i as Ce,f as je,k as Te,q as Fe}from"./body-BTYH5YgO.js";import{d as O}from"./person-field-BYj4ae98.js";import{a as _e}from"./awning-rk8i9BZE.js";import{z as De}from"./time-systems--2YZBOoV.js";import{P as Le,b as Ne}from"./night-windows-BvaJx4Dz.js";const xt=new R(0,1,0),qe=[1.5,.018,.009],Bt=[1.12,1.18,1.28];function Qt(e){return[537550-e.origin.E0,e.origin.N0-180300]}function Re(e){const[n,t]=Qt(e),a=new R(-881.7+n,4,1136.9+t),s=.61249,o=.12944,i=new R(Math.sin(s),Math.tan(o),-Math.cos(s)),r=a.clone().addScaledVector(i,1300);return{label:"Greenland Pier",camera:a.multiplyScalar(.1).toArray(),target:r.multiplyScalar(.1).toArray(),fov:17.37,portraitZoom:24.8,min:2,max:249,near:.06,ground:.16}}function Ee(e){const n=new K,[t,a]=Qt(e),s=[],o=[],i=[],r=[],c=new wt,f=new wt().setFromAxisAngle(xt,-.148),p=new R(-343+t,0,409+a);function l(x,z,M){return new R(x,z,M).applyQuaternion(f).add(p)}function g(x,z,M,S,k,P=f){s.push(new dt().compose(x,P,new R(z,M,S))),o.push(new E(k))}function b(x,z=qe){i.push(x.x,x.y,x.z),r.push(...z)}function v(x,z,M,S){const k=z.clone().sub(x),P=k.length();g(x.clone().lerp(z,.5),M,P,M,S,new wt().setFromUnitVectors(xt,k.normalize()))}g(l(0,76,0),15.8,145.5,11.4,1841432),g(l(0,92,5.71),15.78,112.5,.09,3156775);for(let x=0;x<34;x++){const z=38+x*3.24;g(l(0,z,0),16,.15,11.62,1118227);for(const M of[-4.9,2.95])g(l(M,z+1.35,5.81),1.46,2.25,.2,1052432);x%4===1&&(g(l(-8.21,z-.28,0),.98,.36,10.8,1381140),x%12===5&&b(l(-8.73,z+.28,2.7),[.58,.51,.39]))}g(l(0,146.5,0),16.5,2.75,12.4,2695969),g(l(0,148.2,0),17.2,.62,13,1117710),g(l(0,148.8,0),16.8,.58,12.7,4404780);for(let x=-8;x<9;x+=1.6)g(l(x,149.17,6.35),.11,1.87,.13,1906453);function m(x,z,M,S,k,P,A){const C=Math.cos(P),_=Math.sin(P),j=(D,N,L=0)=>l(x+D*C-L*_,M+N,z+D*_+L*C),F=1447194;for(const D of[-1,1]){for(const N of[-1,1])v(j(D*.77,5-M,N*.77),j(D*.77,0,N*.77),.17,A);for(let N=0;N<Math.floor((M-6)/2.4);N++){const L=-N*2.4,q=N%2===0?.77:-.77;v(j(q,L,D*.77),j(-q,L-2.4,D*.77),.12,A),v(j(D*.77,L,q),j(D*.77,L-2.4,-q),.12,A)}}g(j(0,0),4.1,1.5,3.6,3025190),g(j(.5,1.4,1.2),1.2,1.85,1.05,4800827),b(j(.5,1.9,2.1),Bt),b(j(-1,-26,1.24));const T=(D,N=0,L=0)=>j(1.22+S*D+L*(1-.76*D),.1+k*D,N*(1-.76*D));for(const D of[-1,1]){v(T(0,D*.59,.51),T(1,D*.59,.51),.156,A),v(j(-1,0,D*.76),j(-3.35,10.1,D*.39),.22,A),v(j(.4,0,D*.76),j(-3.35,10.1,D*.39),.17,A),v(j(-3.35,10.1,D*.39),T(1,D*.14),.064,F);for(let N=0;N<17;N++){const L=N%2*2-1;v(T(N/17,D*.58,L*.51),T((N+1)/17,D*.58,-L*.51),.11,A)}}v(T(0,0,-.51),T(1,0,-.51),.21,A),v(T(1),T(1).addScaledVector(xt,-22),.059,F),g(j(-2.3,.3),2.3,1.8,2.1,2696488),b(j(-3.35,10.42)),b(T(1).addScaledVector(xt,.33))}m(-5.3,8.7,157,3,36,.25,5589063),m(-.3,10,128,9.35,37.5,.69,2169889);for(const[x,z,M]of[[-420.2,176,229.3],[-422.8,177,278.6],[-397.4,176,280.1]])b(new R(x+t,z,M+a));b(new R(-22.1+t,215,21.6+a),[.17,.94,.39]),b(new R(1.5+t,239.1,-2.5+a),Bt);const w=x=>new R(-782.8+t,x,1035.4+a);g(w(2.74),.39,6.65,.39,723726,c),g(w(5.76),.63,.16,.63,1447192,c),g(w(5.02),.17,3.75,.17,1052693,c),g(w(4.14),.41,.24,.41,14627617,c),b(w(4.22).add(new R(-.24,0,.24))),b(w(6.99));const u=new Y;u.userData.nightLit=!0;const d=new $(new zt,u,s.length);s.forEach((x,z)=>{d.setMatrixAt(z,x),d.setColorAt(z,o[z])}),d.name="South Quay · crane assembly and pier marker";const h=new tt;h.setAttribute("position",new V(i,3)),h.setAttribute("color",new V(r,3));const y=new Lt(h,new et({transparent:!0,depthWrite:!1,vertexColors:!0,blending:Nt}));return y.name="South Quay · work lights and beacons",y.userData.nightLights=!0,n.add(d,y),n}const Ot={label:"Splats",camera:[-17,25,-22],target:[1.5,14.6,-.8],min:2,max:214,near:.08,ground:.4,fov:49,portraitZoom:23},Gt=new Map([[38583,"North face"],[38584,"East face"],[38585,"West face"],[38586,"South face"],[38760,"Crown"],[38761,"Tower"]]);function Ue(e){const[n,t]=(e||"").split("?");if(n!=="#london")return null;const a=new URLSearchParams(t).get("splats");return a==="trained"?"trained":a===""||a==="synth"?"synth":null}function Ve(e,n,t,a){const s=new Float32Array(Math.ceil(e.data.length/(14*n))*14),o=Math.sqrt(n);let i=0,r=0,c=0;for(const[f,p,l,g,b,v]of e.groups){const m=f>=38764&&f<=38769?1.6:g,w=m<20?t-m:0;for(r+=v*14;i<r;i+=n*14,c+=14){for(let d=0;d<14;d++)s[c+d]=e.data[i+d];s[c+1]+=w;let u=o;if(a==="trained"){const d=Math.max(s[c+7],s[c+8],s[c+9]);d*u>6&&(u=6/d)}if(f===38760&&e.data[i+1]>b-25){const d=Math.max(0,(b-e.data[i+1])/25);a==="synth"&&(s[c]=p+(s[c]-p)*d,s[c+2]=l+(s[c+2]-l)*d),u*=Math.sqrt(d),s[c+13]*=d}for(let d=7;d<=9;d++)s[c+d]*=u}}return s}function We(e){const n=e.mesh;n&&(n.removeFromParent(),n.geometry.dispose(),n.material.dispose()),e.mesh=null}async function Ie(e,n){const t=await fetch("./london/splats/"+e+".bin",{signal:n});if(!t.ok)throw Error("Tower splats unavailable ("+t.status+")");const a=t.body.pipeThrough(new DecompressionStream("gzip"));return ze(await new Response(a).arrayBuffer())}function Be(e,n,t){const a=e*(n?1.35:1);return a<(t===1?30:26)?1:a<(t===2?51:46)?2:a<(t===4?88:82)?4:a<(t===8?162:155)?8:0}async function Oe(e,n,t,a,s,o=Ie){const i=e.add("Tower splats",new K);i.scale.setScalar(t);const r=new AbortController,{signal:c}=r,f=new ce,p=Object.entries(s[n]).map(([m,w])=>{const u=new R((Number(m[0])-1)*180*t,10,(Number(m[1])-1)*180*t);return{key:m,groups:w,volume:new Kt(u,255*t),stride:0}}),l=p.find(m=>m.key==="11");let g=0;function b(m){return m.pending||(g++,m.pending=o(n+"-"+m.key,c).then(w=>{if(c.aborted)throw c.reason;if(w.length!==m.groups.reduce((u,d)=>u+d[5]*14,0))throw Error("Incomplete tower tile");m.data=w,e.revision++}).catch(w=>{throw m.error=w,w}).finally(()=>{g--})),m.pending}function v(m,w){m.stride!==w&&(We(m),m.stride=w,w&&(m.mesh=ye(Ve(m,w,a,n)),m.mesh.name="Docklands "+n+" "+m.key,i.add(m.mesh))),m.mesh&&(m.mesh.material.opacity=e.preset.night?.14:n==="trained"?.58:.72)}return e.cleanup(()=>r.abort()),await b(l),v(l,1),{kind:n,get stats(){let m=0,w=0,u=0;for(const d of p)d.data&&m++,d.mesh&&(w++,u+=d.mesh.splatCount);return{loaded:m,visible:w,count:u,requests:g}},update({camera:m,vp:w,economy:u}){if(c.aborted||!i.visible)return;f.setFromProjectionMatrix(w,le);const d=m.matrixWorld.elements;let h=1/0,y;for(const x of p){const z=x.volume.center,M=Math.hypot(z.x-d[12],z.y-d[13],z.z-d[14]),S=f.intersectsSphere(x.volume)?Be(M,u,x.stride):0;x.data?v(x,S):S&&!x.pending&&M<h&&(h=M,y=x)}y&&!g&&b(y).catch(x=>{c.aborted||console.warn(x)})},buildings:p.flatMap(m=>m.groups.map(([w,u,d,h,y,x])=>({id:w,x:u,z:d,base:h,top:y,count:x}))),async toDocument(m){const w=x=>m==null?Gt.has(x):x===m,u=[],d=[];for(const x of p){if(!x.groups.some(M=>w(M[0])))continue;await b(x);let z=0;for(const[M,,,,,S]of x.groups){if(w(M)){d.push({name:Gt.get(M)??"Building "+M,start:u.length/14,count:S});for(let k=z;k<z+14*S;k++)u.push(x.data[k])}z+=S*14}}if(!u.length)throw Error("Building is outside the splat district");const h=Me((m==null?"One Canada Square":"Building "+m)+" · "+n,u);h.parts=d,h.credit="londat cw-"+n+" · © OpenStreetMap contributors (ODbL) · Environment Agency (OGL v3)";const y=ke(0,h);return y.scale*=1.9,{version:1,meridianWorld:"splats",assets:[h],objects:[y]}}}}function Ge(e){let n=0;for(let t=0,a=e.length;t<a;t+=2){const s=(t+2)%a;n+=e[t]*e[s+1]-e[s]*e[t+1]}return n/2}function He(e,n){return e<30&&Math.abs(Ge(n))/100<2e3}function Ft(e=500){const n=new Map;function t(s,o,i){const r=Math.floor(s/e),c=Math.floor(o/e),f=r+":"+c+(i?":minor":"");return n.has(f)||n.set(f,{col:r,row:c,minor:i,indices:[]}),n.get(f).indices}function a(s,o){const i=[...n.values()].sort((f,p)=>f.minor-p.minor||f.row-p.row||(f.row&1?p.col-f.col:f.col-p.col)),r=[],c=[];for(const f of i){c.push({start:r.length,count:f.indices.length,sphere:new Kt,minor:f.minor});for(const p of f.indices)r.push(p)}return n.clear(),s.setIndex(r),s.userData.ranges=c,s.userData.maxRuns=o,c.length}return{indicesAt:t,finish:a}}function _t(e){const{position:n}=e.attributes,t=new fe,a=new R;for(const s of e.userData.ranges){t.makeEmpty();for(let o=s.start;o<s.start+s.count;o++)t.expandByPoint(a.fromBufferAttribute(n,e.index.getX(o)));t.getBoundingSphere(s.sphere)}}function Ze({buildings:e},n=null){const t=e.reduce((m,[,,w])=>m+w.length/2,0),a=new Float32Array(t*5*3),s=new Uint8Array(a.length),o=n&&Ft(),i=[],r=[7891039,7826276,7889756,7039081,6580342,7041659,7500148].map(m=>new E(m)),c=new E(5857645),f=new E(9934743),p=new E;let l=0;function g(m,w,u,d){a[l]=m.x,a[l+1]=w,a[l+2]=m.y,s[l]=255*u.r*d,s[l+1]=255*u.g*d,s[l+2]=255*u.b*d,l+=3}for(const[m,w,u]of e){const d=[];for(let k=0;k<u.length;k+=2)d.push(new ft(u[k]/10,u[k+1]/10));jt.isClockWise(d)||d.reverse();const h=o?o.indicesAt(d[0].x,d[0].y,He(m,u)):i,y=(Math.imul(u[0],73856093)^Math.imul(u[1],19349663))>>>0,x=r[m>33?4+y%3:y%r.length];p.copy(c).lerp(f,(y>>>9&255)/340).lerp(x,.28);const z=3.8+w-(w?.1:.4),M=3.8+m,S=l/3;for(const k of d)g(k,M,p,1);for(const[k,P,A]of jt.triangulateShape(d,[]))h.push(S+k,S+A,S+P);for(let k=0;k<d.length;k++){const P=d[k],A=d[(k+1)%d.length],C=A.x-P.x,_=A.y-P.y,F=.63+.57*Math.max(0,(-.77*_-.67*C)/Math.hypot(C,_)),T=l/3;g(P,z,x,.58*F),g(A,z,x,.58*F),g(A,M,x,F),g(P,M,x,F),h.push(T,T+1,T+2,T,T+2,T+3)}}const b=new tt;b.setAttribute("position",new It(a,3)),b.setAttribute("color",new It(s,3,!0)),o?(o.finish(b,5),_t(b),b.userData.minorDistance=n):b.setIndex(i);const v=new it(b,new Y({vertexColors:!0}));return v.name="Outer Docklands",v}const{abs:st,cos:Ye,floor:H,max:At,sin:Ke,sqrt:Xe}=Math;function Qe(e=8){if(!(e>0&&Number.isFinite(e)))throw RangeError("Invalid cell size");const n=new Map;function t(s,o,i,r,c,f=0){const p=Ye(f),l=-Ke(f),g=r*.5,b=c*.5,v=st(p)*g+st(l)*b,m=st(l)*g+st(p)*b,w={x:s,y:o,z:i,u:p,v:l,a:g,b},u=H((s+v)/e),d=H((i+m)/e);for(let h=H((s-v)/e);h<=u;h++){n.has(h)||n.set(h,new Map);const y=n.get(h);for(let x=H((i-m)/e);x<=d;x++)y.has(x)||y.set(x,[]),y.get(x).push(w)}}function a(s,o,i=0,r=0){if(!Number.isFinite(s+o+i)||i<0)return r;let c=r;const f=H((s+i)/e),p=H((o+i)/e);for(let l=H((s-i)/e);l<=f;l++){const g=n.get(l);if(g)for(let b=H((o-i)/e);b<=p;b++){const v=g.get(b);if(v)for(let m=0;m<v.length;m++){const w=v[m];if(w.y<=c)continue;const u=s-w.x,d=o-w.z,h=At(0,st(u*w.u+d*w.v)-w.a),y=At(0,st(d*w.u-u*w.v)-w.b),x=h*h+y*y;x===0?c=w.y:x<=i*i&&(c=At(c,w.y-i+Xe(i*i-x)))}}}return c}return{add:t,heightAt:a}}function $e(e,n,t,a){const i=document.createElement("canvas");i.width=i.height=1536;const r=i.getContext("2d");r.fillStyle="#dedee8",r.fillRect(0,0,1536,1536),r.translate(1536/2,1536/2),r.scale(1536/(2*1600),1536/(2*1600));const c=new Path2D,f=new Path2D;for(const[l,g,,,b]of n.buildings){if(g>20||a[1]<.01)continue;const v=-l*a[0]/a[1],m=-l*a[2]/a[1];c.moveTo(b[0]/10,b[1]/10);for(let w=0;w<b.length;w+=2){const u=b[w]/10,d=b[w+1]/10,h=b[(w+2)%b.length]/10,y=b[(w+3)%b.length]/10;c.lineTo(h,y),!((h-u)*m-(y-d)*v>0)&&(f.moveTo(u,d),f.lineTo(u+v,d+m),f.lineTo(h+v,y+m),f.lineTo(h,y),f.closePath())}c.closePath()}r.fillStyle="#7a87a1",r.fill(f),r.strokeStyle="#232c4745",r.lineJoin="round";for(const l of[21,10,5])r.lineWidth=l,r.stroke(c);r.setTransform(1,0,0,1,0,0),r.strokeStyle="#dedee8",r.lineWidth=4,r.strokeRect(0,0,1536,1536);const p=new qt(i);e.material.dispose(),e.material=new et({name:"Thames embankment",fog:!0,vertexColors:!0,side:pt,uniforms:{...Rt.clone(Et.fog),occlusionMap:{value:p},sky:{value:t}},vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 paving;
      varying vec3 tint,local,atlas;
      void main(){
        local=position;
        tint=color;
        atlas=paving;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 tint,local,atlas;
      uniform sampler2D occlusionMap;
      uniform samplerCube sky;
      float random2(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      vec2 grout(vec2 uv){
        vec2 dist=abs(fract(uv+.5)-.5);
        vec2 blur=max(fwidth(uv),vec2(.001));
        return clamp((.034-dist)/blur+.5,0.,1.)*(1.-smoothstep(.4,1.1,blur));
      }
      void main(){
        vec3 shade=texture2D(occlusionMap,vec2(.5)+local.xz/vec2(3200.,-3200.)).rgb;
        vec2 p=mat2(.99,-.14,.14,.99)*local.xz;
        float noise=random2(floor(p*.58));
        float kind=floor(atlas.x+.5);
        vec3 albedo=tint;
        if(kind==1.) {
          // Dressed quay blocks with staggered joints, coping and water stain.
          vec2 brick=atlas.yz*vec2(.86,1.76);
          brick.x+=.5*mod(floor(brick.y),2.);
          vec2 joints=grout(brick);
          float mortar=max(joints.y,joints.x);
          albedo*=mix(.39,1.,smoothstep(.4,2.,local.y))*(.7+.6*random2(floor(brick)))*(1.-mortar*.56);
          albedo+=vec3(.23,.215,.197)*smoothstep(3.42,3.54,local.y);
          albedo*=1.-.7*smoothstep(3.14,3.4,local.y)*(1.-smoothstep(3.4,3.46,local.y));
          albedo*=1.-.83*step(11.54,mod(atlas.y,12.));
        } else if(kind==2.){
          float fw=max(fwidth(atlas.z),.04);
          float offset=abs(atlas.z);
          float dash=(1.-smoothstep(.05,.05+fw,offset))*.07/fw;
          float edge=1.-smoothstep(.085,.085+fw,abs(offset-2.72));
          albedo*=.76+.11*noise;
          albedo+=vec3(.93,.84,.64)*.31*(dash*step(.55,fract(atlas.y*.18))+min(1.,.13/fw)*edge);
        } else if(tint.g>tint.r*1.25){
          albedo*=.66+.43*noise+.17*random2(floor(p*.14));
        } else {
          vec2 joints=grout(p/2.);
          albedo*=(.95+.12*noise)*(1.-.24*max(joints.x,joints.y));
        }
        gl_FragColor=vec4(albedo*shade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        vec3 horizon=vec3(local.x*.1-cameraPosition.x,0.,local.z*.1-cameraPosition.z);
        vec4 haze=linearToOutputTexel(textureCube(sky,horizon));
        gl_FragColor=mix(gl_FragColor,haze,smoothstep(213.,460.,length(horizon)));
      }`}),e.material.addEventListener("dispose",()=>p.dispose())}function bt(e,n,t){const a=new $(e,t??new ue({flatShading:!0}),n.length),s=new dt;for(let o=0;o<n.length;o++){const[i,r,c,f,p,l,g,b=0]=n[o];s.makeScale(f,p,l),s.premultiply(new dt().makeRotationY(b)),a.setMatrixAt(o,s.setPosition(i,r,c)),a.setColorAt(o,new E(g))}return a}let Je;function tn(){const n=new Uint8ClampedArray(1048576),t=mt(20331);for(let o=0;o<n.length;o+=4)n[o]=86,n[o+1]=114,n[o+2]=64;function a(o,i,r,c,f,p,l,g,b=!1){const v=Math.cos(r),m=Math.sin(r),w=Math.abs(v*c)+Math.abs(m*f),u=Math.abs(m*c)+Math.abs(v*f);for(let d=Math.max(0,Math.floor(i-u));d<=Math.min(511,i+u);d++)for(let h=Math.max(0,Math.floor(o-w));h<=Math.min(511,o+w);h++){const y=((h-o)*v+(d-i)*m)/c,x=((d-i)*v-(h-o)*m)/f;if(Math.abs(y)>1||Math.abs(x)>1-y*y)continue;const z=4*(d*512+h),M=b?(Math.abs(x)<.086?1.22:x>0?.88:1.07)+.1*y:1;n[z]=p*M,n[z+1]=l*M,n[z+2]=g*M,n[z+3]=255}}const s=[];for(let o=0;o<39;o++){const i=o*2.4,r=Math.sqrt((o+.4)/39),c=256+179*Math.cos(i)*r+(t()-.5)*20,f=280+162*Math.sin(i)*r+(t()-.5)*20,p=Math.atan2(f,c-256);a((256+c)/2,f/2,p,Math.hypot(f,c-256)*.52,1.1,86,73,49),s.push([c,f,.56+f*9e-4+t()*.38])}for(const[o,i,r]of s)for(let c=0;c<43;c++){const f=t()*6.283,p=t()**.65*52,l=6+t()*9,g=r*(.64+.61*t()),b=t();a(o+p*Math.cos(f),i+p*Math.sin(f),f+t()-.5,l,l*(.37+.25*t()),(77+47*b)*g,(117+28*b)*g,(69-12*b)*g,!0)}return new Uint8Array(n.buffer)}function $t(e,n,t=[]){if(!n.length&&!t.length)return;const a=[],s=[],o=[],i=[],r=[],c=(...h)=>new R(...h);function f(h,y,x,z){const M=y.clone().sub(h).normalize(),S=c().crossVectors(M,c(0,0,1)).normalize(),k=(P,A,C)=>P.clone().addScaledVector(S.clone().applyAxisAngle(M,C*Math.PI*.4),A);for(let P=0;P<5;P++){const A=k(h,x,P),C=k(h,x,P+1),_=k(y,z,P),j=k(y,z,P+1);for(const F of[A,C,_,_,C,j])a.push(...F.toArray())}}function p(h,y,x,z,M,S){const k=c(Math.cos(y),0,-Math.sin(y)),P=c(Math.sin(y)*Math.sin(x),Math.cos(x),Math.cos(y)*Math.sin(x)),A=s.length/3;for(const[C,_]of[[0,0],[1,0],[1,1],[0,1]]){const j=h.clone().addScaledVector(k,z*(C-.5)).addScaledVector(P,M*_);s.push(...j.toArray()),o.push(C,_);const F=S*(.38+.84*_);i.push(F,F,F)}r.push(A,A+1,A+2,A+2,A+3,A)}const l=c(.009,.317,-.013),g=c(-.026,.684,.031);f(c(0,-.025,0),l,.022,.015),f(l,g,.015,.004);for(let h=0;h<6;h++){const y=2.4*h,x=.132+.014*Math.sin(7*h),z=c(Math.sin(y)*x,.394+.037*h,Math.cos(y)*x);f(l.clone().lerp(g,h*.094),z,.009,.002),p(z,y,.45+.14*Math.cos(h),.43,.368,.75+.044*h),p(z,y+1.46,.85-.26*Math.sin(h),.44,.317,.74+.058*h)}for(let h=0;h<3;h++)p(g,h*2.09,.29,.495,.385,1.1);const b=new tt;b.setAttribute("position",new V(a,3)),b.computeVertexNormals();const v=new tt;v.setAttribute("position",new V(s,3)),v.setAttribute("uv",new V(o,2)),v.setAttribute("color",new V(i,3)),v.setIndex(r),v.computeVertexNormals();const m=new Tt(Je??=tn(),512,512);m.colorSpace=St,m.generateMipmaps=!0,m.magFilter=vt,m.minFilter=Xt,m.needsUpdate=!0;const w=new Y({map:m,alphaTest:.34,vertexColors:!0,side:pt});let u;if(n.length){u=bt(b,n.map(([z,M,S,k,P,A,,C])=>[z,M,S,k,P,A,6442305,C])),u.name="London planes · trunks and boughs",e.add(u);const h=new Uint8Array(1024*4);for(let z=0;z<1024;z++){const M=(z%32-15.5)/16,S=(Math.floor(z/32)-15.5)/16;h[4*z+3]=160*Math.max(0,1-M*M-S*S)**3}const y=new Tt(h,32,32);y.magFilter=y.minFilter=vt,y.needsUpdate=!0;const x=bt(new yt().rotateX(-Math.PI/2),n.map(([z,M,S,k,P,A,,C])=>[z,M<4?3.905:M+.023,S,.61*k,1,.47*A,16777215,C]),new Y({map:y,transparent:!0,depthWrite:!1}));x.name="Tree contact",e.add(x)}const d=bt(v,n.concat(t),w);d.name="London planes · leaf sprays",e.add(d),u&&Ae(u,d)}function en(e){const n=[],t=[],a=new K,s=mt(2809);function o(i,r){const c=5.2+s()*5.3,f=c*(.9+s()*.36),p=s()*Math.PI*2;for(let l=0;l<8;l++)s();n.push([i,3.83,r,f,c,f,c<7.2?14280911:16773577,p])}for(let i=0;i<33;i++){const r=-14+i*6.1;o(-566+.4*r+s()*2,r)}for(const[i]of e.parks)if(!(Math.hypot(i[0],i[1])>1e4))for(let r=0;r<i.length;r+=2)s()<.65&&o(i[r]/10,i[r+1]/10);for(const[i,,,r,c]of e.buildings){if(i<18||i>=45||r==="spire"||Math.hypot(c[0],c[1])>1e4)continue;let f=0,p=0;for(let v=0;v<c.length;v+=2)f+=c[v],p+=c[v+1];f/=c.length*5,p/=c.length*5;let l=1/0;for(let v=0;v<c.length;v+=2){const m=c[v]/10,w=c[v+1]/10,u=c[(v+2)%c.length]/10-m,d=c[(v+3)%c.length]/10-w,h=u*(p-w)-d*(f-m);if(h>=0){l=0;break}l=Math.min(l,-h/Math.hypot(u,d))}if(l<4)continue;const g=Math.min(16,l),b=i+3.8;t.push([f,b+1.3,p,g,2.6,g*.73,5465207]),t.push([f-g*.65,b+.71,p+1,g*.2,1.42,g*.4,8950681]),t.push([f+g*.28,b+2,p,g*.08,4,g*.2,4805219])}return $t(a,n),a.add(bt(new zt,t)),a}const I=2568769,lt=10792112,nn=11316130,on=14722905,Pt=14803155,{sin:sn,cos:an,hypot:ht,atan2:rn,PI:Ut}=Math,Mt=3.8,cn=e=>Math.min(1,Math.max(0,e));function Jt(e){const n=[];for(let f=0;f<e.length;f+=2)n.push([e[f]/10,e[f+1]/10]);const t=n.map(f=>f[0]),a=n.map(f=>f[1]),s=Math.min(...t),o=Math.max(...t),i=Math.min(...a),r=Math.max(...a);function c(f,p){if(f<s||f>o||p<i||p>r)return!1;let l=!1;for(let g=0,b=n.length-1;g<n.length;b=g++){const[v,m]=n[b],[w,u]=n[g];m>p!=u>p&&f<v+(w-v)*(p-m)/(u-m)&&(l=!l)}return l}return{points:n,contains:c}}function Dt(e,n,t,a){const s=ht(t-e,a-n),o=(t-e)/(s||1),i=(a-n)/(s||1);return{x:e,z:n,length:s,yaw:-rn(i,o),distance(r,c){const f=r-e,p=c-n,l=s*cn((f*o+p*i)/s);return ht(f-o*l,p-i*l)}}}function ln(e){if(typeof document>"u")return null;const n=document.createElement("canvas");n.width=256,n.height=512;const t=n.getContext("2d");t.fillStyle="#152c3e",t.fillRect(0,0,256,512),t.fillStyle="#f7c34f",t.fillRect(0,0,256,42),t.font="bold 25px sans-serif",t.fillStyle="#142e46",t.fillText("CANARY WHARF",12,30),t.fillStyle="#ecf4ed",t.font="bold 22px sans-serif",t.fillText("E14   /   Docklands",12,83),t.save(),t.beginPath(),t.rect(10,106,236,345),t.clip(),t.fillStyle="#237690",t.fillRect(10,106,236,345),t.translate(128,244),t.scale(.023,.023);function a(o,i){t.beginPath();for(const r of o){t.moveTo(r[0],r[1]);for(let c=2;c<r.length;c+=2)t.lineTo(r[c],r[c+1]);t.closePath()}t.fillStyle=i,t.fill("evenodd")}for(const o of e.land)a(o,"#647886");for(const o of e.parks)a(o,"#86ad82");for(const[o,,,,i]of e.buildings)o>12&&a([i],o>=185?"#ffce62":"#bdcbd0");t.restore(),t.font="16px sans-serif",t.fillStyle="#cad6de",t.fillText("N ↑",13,486),t.fillText("0",77,486),t.fillRect(96,479,46,3),t.fillText("200 m",155,486);const s=new qt(n);return s.colorSpace=St,s}function fn(){const e=mt(17719),n=new Uint8ClampedArray(512*256*4),t=Array.from({length:20},()=>e()*19-9);for(let s=0;s<256;s++)for(let o=0;o<512;o++){const i=s>>6,r=(o+(i&1)*51.2)%512,c=Math.floor(r/102.4),f=r-c*102.4,p=s%64,l=Math.min(f,102.4-f,p,64-p),g=4*Math.sin(o*.067+Math.sin(s*.1))+3*Math.cos(s*.31-o*.18),b=(e()-.5)*21+g,v=l<.94+e()*.48?-58:f<2.6||p<2.6?19:l<2.8?-14:0,m=150+t[5*i+c]+b+v-16*Math.exp(-Math.min(s,255-s)*.119),w=4*(s*512+o);n[w]=m+2,n[w+1]=m,n[w+2]=m+1,n[w+3]=255}const a=new Tt(new Uint8Array(n.buffer),512,256);return a.colorSpace=St,a.generateMipmaps=!0,a.minFilter=Xt,a.magFilter=vt,a.needsUpdate=!0,new ut({map:a,roughness:.83})}function un(e,n,t,a,s){const o=new ut({roughness:.72}),i=new Y,r=new zt,c=[],f=t?null:ln(n),p=new Y({map:f,color:f?16777215:2310231}),l=(k,P,A=o)=>{const C=[];return c.push({name:k,geometry:P,material:A,rows:C}),C},g=l("Street and rooftop fittings",r),b=new de(.5,.5,1,8);b.setIndex(Array.from(b.index.array.slice(0,72))),b.clearGroups();const v=l("Posts and cooling fans",b),m=l("Pedestrian maps",new yt,p),w=l("Illuminated panels",r,i),u=l("Amber crossing beacons",new he(.5,0),i),d=[],h=[],y=new yt().rotateX(-Ut/2),x=l("Crosswalks and road paint",y),z=l("Granite paving",y,t?o:fn());function M(k,P,A,C){const _=an(C),j=-sn(C),F=(D,N)=>[k+D*_-N*j,A+D*j+N*_],T=(D,N=!1)=>(L,q,U,G,nt,B,ot,X=0)=>{const[gt,Wt]=F(L,U);D.push([gt,P+q,Wt,G,nt,B,ot,C+X]),N&&s?.add(gt,P+q+(D===g?nt/2:0),Wt,G,B,C+X)};return{point:F,box:T(g),rod:T(v),light:T(w),leaf:T(h),tree:T(d),globe:T(u),board:T(m),paint:T(x),bed:T(g,!0),pave:T(z,!0)}}function S(){$t(e,d,h);const k=new dt,P=new R,A=new E;for(const{name:C,geometry:_,material:j,rows:F}of c){if(!F.length)continue;const T=new $(_,j,F.length);T.name=C,F===g&&(T.userData.staticInstances=!0),a&&(T.userData.maxDistance=a),_===y&&(T.userData.reflect=!1),F.forEach(([D,N,L,q,U,G,nt,B],ot)=>{k.makeRotationY(B).scale(P.set(q,U,G)).setPosition(D,N,L),T.setMatrixAt(ot,k),T.setColorAt(ot,A.set(nt))}),e.add(T)}}return{frame:M,build:S}}function Ht(e,n){const t=e.filter(a=>a.h>=45);for(const{h:a,min:s,style:o,ring:i}of t){if(o==="spire"||s>85)continue;const r=i.points,c=r.reduce((h,y)=>h+y[0],0)/r.length,f=r.reduce((h,y)=>h+y[1],0)/r.length;if(ht(c,f)>1120||!i.contains(c,f)||t.some(h=>h.h>a&&h.ring.contains(c,f)))continue;const p=r.map(([h,y],x)=>Dt(h,y,...r[(x+1)%r.length])).filter(h=>h.length>.1);if(!p.length)continue;const l=Math.min(...p.map(h=>h.distance(c,f)));if(l<4.5)continue;const g=p.reduce((h,y)=>h.length>y.length?h:y),b=Mt+a,{box:v,rod:m,light:w}=n(c,b,f,g.yaw),u=Math.min(1,l/11),d=a>100?8360348:6451584;v(-2*u,.14,0,9*u,.27,11*u,I),v(-2*u,1.67,0,8*u,3,9.4*u,d),v(-2*u,3.24,0,8.44*u,.19,9.84*u,lt);for(let h=0;h<4;h++)v(-2*u,.68+h*.52,0,8.08*u,.175,9.52*u,4412261);a>95&&a<200&&(m(-3*u,6,1,.14,5.5,.14,lt),v(-3*u,6.6,1,1.42,.068,.13,I),w(-3*u,8.8,1,.22,.2,.22,16726051));for(const h of[-3.54,0,3.54])if(v(4.85*u,.67,h*u,4.2*u,1.29,3.21*u,lt),m(4.85*u,1.34,h*u,2.79*u,.16,2.79*u,I),m(4.85*u,1.46,h*u,.69*u,.2,.69*u,d),a>90)for(let y=0;y<3;y++)v(4.85*u,1.44,h*u,2.65*u,.05,.078,d,y*Ut/3);if(a>72)for(const h of p){if(h.length<3)continue;const y=n(h.x,b,h.z,h.yaw);y.box(h.length/2,.38,0,h.length,.76,.24,6517639),y.box(h.length/2,.81,0,h.length+.05,.12,.32,lt)}}}function te(e,n,t,a){const s=5.5+a()*2;e.box(n,-.046,t,1.46,.346,1.46,I);const o=s+1.36,i=o*(.75+a()*.23);e.tree(n,.124,t,i,o,i,a()>.45?16772810:14479585,a()*6.28)}function dn({box:e,leaf:n},t,a,s){for(const o of[-1,1])e(t+o*.71,.341,a,.095,.46,.52,I);for(let o=0;o<4;o++)e(t,.591,a+(o-1.5)*.142,1.95,.062,.124,o%2?11101761:10245425);for(const o of[-1,1])e(t+o*.71,.794,a+s*.262,.063,.55,.064,I);for(let o=0;o<2;o++)e(t,.81+o*.165,a+s*.256,1.95,.146,.072,11958866);e(t+2.02,.431,a,1.19,.63,.93,5396068),e(t+2.02,.748,a,1.21,.069,.97,lt);for(let o=0;o<3;o++)n(t+1.69+.34*o,.481,a,.92,.685,.94,o===1?16771737:12507822,o*2.4)}function hn(e,n,t){const{paint:a,rod:s,globe:o,box:i,point:r}=e;for(let c=-2;c<=2;c++)a(n,.021,c*1.06,3.63,1,.53,Pt);for(const c of[-1,1]){a(n+c*2.68,.022,c*1.42,.19,1,2.74,Pt),i(n,.123,c*3.69,3.56,.014,1.06,12882038);const f=n+c*1.98,p=c*3.39;if(t(...r(f,p))){s(f,1.525,p,.107,2.83,.107,I);for(let l=0;l<4;l++)s(f,.46+.63*l,p,.114,.313,.114,Pt);o(f,3.039,p,.342,.342,.342,16756783)}}}function pn(e,n,t){const a=mt(17064),s=e.land.map(p=>p.map(Jt)),o=n.filter(p=>p.min<7),i=Se.getSpacedPoints(144).map(p=>[10*p.x,10*p.z]),r=i.slice(1).map((p,l)=>Dt(...i[l],...p));for(const p of r){if(p.x>0||p.z>169||p.z<47)continue;const{bed:l,pave:g}=t(p.x,Mt,p.z,p.yaw),b=p.length;l(b/2,.073,0,b+.14,.162,5.96,5793141);for(const v of[-1,1])l(b/2,.157,v*2.85,b+.06,.042,.22,12163945),g(b/2,.179,v*1.37,b-.021,1,2.691,14999503)}const c=[];for(const[p,l]of e.roads)for(let g=2;g<l.length;g+=2){const b=Dt(l[g-2]/10,l[g-1]/10,l[g]/10,l[g+1]/10);b.length>2&&ht(b.x,b.z)<510&&c.push({...b,bridge:p})}function f(p,l){return!(p>-54&&p<184&&l>17&&l<255&&r.some(g=>g.distance(p,l)<13.4))&&!o.some(g=>g.ring.contains(p,l))&&s.some(([g,...b])=>g.contains(p,l)&&!b.some(v=>v.contains(p,l)))}for(const p of c){const{length:l,x:g,z:b,bridge:v,yaw:m}=p,w=t(g,Mt+(v?4:.18),b,m),{box:u,rod:d,point:h,light:y,board:x}=w;if(v){u(l/2,-.315,0,l,.595,6.42,5002333);for(const k of[-1,1])u(l/2,.284,k*3.11,l,.691,.218,8819616);continue}if(l<15)continue;const z=ht(g,b)<345,M=l-8,S=r.some(k=>k.distance(...h(l/2,0))<9);for(const k of[-1,1]){const P=l/2;if(w.bed(P,-.075,k*4.21,M,.369,2.36,8750471),w.bed(P,-.038,k*3.072,M,.31,.188,nn),w.bed(P,-.05,k*2.92,M,.112,.118,3420731),z){const C=Math.max(1,Math.round(M/4.18)),_=M/C;for(let j=0;j<C;j++){const F=4+j*_;if(w.pave(F+_/2,.12,k*4.27,_,1,2.22,j%3===0?14868185:16119022),S)for(let T=0;T<4;T++)w.paint(F+T*_*.25,.128,k*3.075,.027,1,.179,6577755)}for(let j=7;j<l-5;j+=9.6)if(w.paint(j,.019,k*2.893,.54,1,.155,I),S)for(let F=0;F<5;F++)w.paint(j-.21+.105*F,.023,k*2.893,.033,1,.153,7370099)}const A=k*(S?14.7:3.64);for(let C=k===1?17:28;C<l-5;C+=z?28:43){const[_,j]=h(C,A);if(!f(_,j)||c.some(T=>T!==p&&!T.bridge&&T.distance(_,j)<3.5))continue;if(!z){u(C,3.16,A,.155,6.8,.155,I),y(C,6.58,A,.31,.125,.76,16767388);continue}d(C,3.28,A,.131,7.11,.131,I),u(C,6.78,A-k*.642,.146,.127,1.42,I),y(C,6.69,A-k*1.18,.27,.079,.74,16767388),d(C,.54,A,.236,1.14,.236,4278616),d(C,1.13,A,.195,.085,.195,on);const F=A+k*.89;C+7<l-5&&f(...h(C+7,F))&&te(w,C+7,F,a),!S&&C>=12&&f(...h(C-5,F))&&dn(w,C-5,F,k)}}if(z&&l>47){hn(w,9,f);const k=l-11,P=S?14.4:4.56;if(!f(...h(k,P)))continue;u(k,1.117,P,1.128,2.8,.193,I);for(const A of[-1,1])x(k,1.439,P+A*.101,1.016,2.032,1,16777215,A<0?Ut:0)}}}function mn(e,n=!1,t=null,a=null){const s=new K;s.name="Canary Wharf · street furniture and rooftop plant";const{frame:o,build:i}=un(s,e,n,t,a),r=e.buildings.map(([f,p,,l,g])=>({h:f,min:p,style:l,ring:Jt(g)}));if(n)return s.name="Canary Wharf · rooftop plant",Ht(r.filter(f=>f.h>95),o),i(),s;Ht(r,o),pn(e,r,o);const c=mt(472);for(const[f,p]of[[156.2,161.2],[154.9,169.9],[153.6,178.3],[142.6,154.1],[141.9,162.5],[140.4,171.1],[138.5,180.4]])te(o(f,Mt+.18,p,0),0,0,c);return i(),s}const Z={office:0,limestone:1,brick:2,apartment:3,stainless:4,diagrid:5,pinnacle:6};function ee(e,n,t,a,s,o){const i=Math.abs(Math.floor(e*43+n*197))%997+1,r=t-a,c=Math.hypot(e,n)<45&&(t===194||t===210),f=Math.hypot(e+409,n-254)<4&&t>230,p=e<-490&&e>-680&&n>-295&&n<-80,l=s>0&&r/s<3.65;let g=Z.office;c?g=Z.stainless:o==="diamond"?g=Z.diagrid:f?g=Z.pinnacle:p||t<48?g=t<25||i%5===0&&t<42?Z.brick:Z.limestone:l&&(g=Z.apartment);const b=l||t<35?3.15:4.05,v=s>0&&r/s>=2.5&&r/s<5.3,m=v?s:Math.max(1,Math.round(r/b));return{kind:g,levels:m,seed:c?721:i,levelsFromData:v}}function gn(e,n){const t=[1.55,1.83,2.6,1.8,1.52,1.52,1.54][n],a=n===Z.diagrid?Math.max(1,Math.round(e/12)):0;return{columns:a?a*8:Math.max(1,Math.round(e/t)),diamonds:a}}const Ct=new WeakMap;function ne(e){if(Ct.has(e))return Ct.get(e);const n=document.createElement("canvas");n.width=n.height=2048;const t=n.getContext("2d",{alpha:!1});t.translate(n.width/2,n.height/2);const a=n.width/30720;t.scale(a,a);function s(r,c=!0){t.moveTo(r[0],r[1]);for(let f=2;f<r.length;f+=2)t.lineTo(r[f],r[f+1]);c&&t.closePath()}function o(r,c){t.fillStyle="rgb(0,"+c+",0)";for(const f of r??[]){t.beginPath();for(const p of f)s(p);t.fill("evenodd")}}o(e.land,8),o(e.parks,16),t.lineJoin="round",t.lineWidth=60,t.strokeStyle="rgb(0,24,0)",t.beginPath();for(const[,r]of e.roads??[])s(r,!1);t.stroke();for(const[r,c,f,p,l]of[...e.buildings].sort((g,b)=>g[0]-b[0])){if(p==="spire")continue;let g=0,b=0;for(let d=0;d<l.length;d+=2)g+=l[d],b+=l[d+1];const{kind:v,seed:m}=ee(g/(5*l.length),b/(5*l.length),r,c,f,p),w=40+v*30+m%23,u="rgb("+Math.round(r)+","+w+",";t.beginPath(),s(l),t.fillStyle=u+"0)",t.fill(),t.save(),t.clip(),t.lineWidth=76,t.strokeStyle=u+"76)",t.stroke(),t.lineWidth=20,t.strokeStyle=u+"255)",t.stroke(),t.restore()}const i=new qt(n);return i.flipY=!1,i.generateMipmaps=!1,i.minFilter=vt,Ct.set(e,i),i}function xn(e,n,t){const a=ne(e),s=new et({name:"Docklands façades",vertexColors:!0,fog:!0,uniforms:{...Rt.clone(Et.fog),skyline:{value:a},sky:{value:n},sun:{value:new R(...t).normalize()}},vertexShader:`
      #include <fog_pars_vertex>
      attribute vec4 wall;
      attribute vec4 panel;
      varying vec4 face;
      flat varying vec4 info;
      varying vec3 viewDir, tint, metres;
      varying vec3 planeNormal;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        viewDir=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        metres=position;
        tint=color;
        face=wall;
        info=panel;
        planeNormal=vec3(-sin(wall.z),0.,-cos(wall.z));
        #include <fog_vertex>
      }`,fragmentShader:`
      #include <fog_pars_fragment>
      varying vec4 face;
      flat varying vec4 info;
      varying vec3 viewDir, tint, metres;
      varying vec3 planeNormal;
      uniform samplerCube sky;
      uniform sampler2D skyline;
      uniform vec3 sun;

      float rng(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      // Integrate a repeating line over the pixel footprint. The average
      // remains correct when several mullions fall inside a single pixel.
      float band(float x,float width,float span) {
        float s=max(.0001,span);
        vec2 p=x+width*.5+vec2(-.5,.5)*s;
        vec2 a=floor(p)*width+min(fract(p),width);
        return clamp((a.y-a.x)/s,0.,1.);
      }
      float occlusion(vec3 d) {
        vec3 pos=metres+planeNormal*4.;
        float shade=0., t=9.;
        for(int i=0;i<10;i++){
          vec3 q=pos+d*t;
          float roof=texture2D(skyline,clamp(q.xz/3072.+.5,.001,.999)).r*255.;
          shade=max(shade,smoothstep(-3.,4.,roof+3.8-q.y)*(1.-.0013*t));
          t*=1.54;
        }
        return clamp(shade,0.,1.);
      }
      void main(){
        vec2 uv=face.xy;
        float type=floor(face.w+.5), seed=info.z;
        vec3 N=planeNormal, V=normalize(viewDir);
        float cornice=info.y-uv.y;
        bool stone=type==1., brick=type==2., residential=type==3., steel=type==4., diamond=type==5., pinnacle=type==6.;
        float h=max(0.,metres.y-3.8);
        float openSky=smoothstep(0.,128.,h);
        float sunlight=max(0.,dot(N,sun));
        float silver=steel?.69:pinnacle?.39:.24;
        vec2 cell=floor(uv);
        vec2 fw=max(fwidth(uv),vec2(.0001));
        float detail=1.-smoothstep(.55,1.55,max(fw.x,fw.y));
        float n=rng(cell+vec2(seed,info.w));
        vec3 R=reflect(-V,N);
        // Slight panel bow and manufacturing variations against the sky.
        R.y+=(n-.5)*.028*detail;
        vec3 skyTint=textureCube(sky,normalize(R),2.5).rgb;
        float shade=occlusion(R);
        float grazing=pow(1.-clamp(dot(V,N),0.,1.),3.);
        float sunAngle=clamp(dot(normalize(R),sun),0.,1.);
        float city=dot(N,vec3(.36,0.,-.93));
        float side=.57+.43*city;
        float ao=(.41+.59*smoothstep(0.,62.,h))*(.52+.48*side);
        // Recessed lower elevations and obstructed views lose skylight.
        ao*=1.-.33*shade;
        if(sunlight>.01) sunlight*=1.-.89*occlusion(sun);
        vec3 backing=vec3(.025,.046,.078)*(.55+.45*side);
        vec3 skyGlass=skyTint*vec3(.27,.56,.91)*(.185+.34*openSky+.49*grazing);
        vec3 reflection=mix(min(skyGlass,vec3(1.55)),backing,.87*shade);
        reflection+=vec3(1.2,.52,.23)*pow(sunAngle,96.)*(1.-shade)*.65;
        vec3 glass=(reflection+tint*.35)*ao;
        glass*=.87+.25*mix(.5,n,detail);
        
        vec3 pale=vec3(.247,.263,.288)*(.37+.52*side)+vec3(.83,.48,.25)*sunlight;
        vec3 structure=(stone?pale:brick?vec3(.19,.094,.065)*(.64+.46*side):mix(tint*.46,pale,silver))*ao;
        if(steel)structure*=1.68;
        if(stone)structure*=.78+mod(seed,5.)*.054;
        // Floors share an occupancy bias. Suites share a run of blinds and
        // light temperature. A viewer moving past the wall sees the interior
        // through stationary window frames, with a small parallax offset.
        float suiteSize=brick||stone?2.:residential||pinnacle?3.:4.;
        vec3 tangent=vec3(N.z,0.,-N.x);
        vec2 interior=uv-.26*vec2(dot(V,tangent),V.y*.47)/max(.3,dot(N,V));
        float level=rng(vec2(cell.y,seed));
        float suite=floor(interior.x/suiteSize+level);
        float office=rng(vec2(suite+info.w,cell.y+seed));
        float daylight=.69*office+.31*level;
        float on=smoothstep(.66,.748,daylight);
        float blind=step(.7,n)*.42;
        float blindMask=smoothstep(.85-blind-fw.y*.5,.86-blind+fw.y*.5,fract(uv.y));
        vec3 warmth=mix(vec3(1.22,.676,.222),vec3(.68,.831,.91),smoothstep(.62,.96,rng(vec2(suite+seed,cell.y))));
        float threshold=band(interior.x,.09,fw.x);
        float ceiling=band(interior.y-.7,.095,fw.y);
        float indoor=(.37+.52*ceiling)*(.89+.16*n)*(1.-.85*threshold)*(1.-.81*blindMask);
        float lit=mix(.045,on*indoor,detail);
        glass+=warmth*lit*(1.-.31*openSky);
        // Opaque structural materials and exterior details at metre scale.
        float x=uv.x, y=uv.y;
        float rail=band(y,.077,fw.y);
        float bar=band(x,.063,fw.x);
        float spandrel=band(y,.235,fw.y);
        float fins=band(x/4.,.036,fw.x/4.);
        float edge=1.-smoothstep(.08,.25,min(x,info.x-x));
        vec3 rgb=mix(glass,structure*.56,spandrel);
        rgb=mix(rgb,structure*.3,bar);
        rgb=mix(rgb,structure,max(rail,max(fins,edge)));
        if(stone||brick) {
          float piers=band(x,brick?.44:.29,fw.x);
          float slabs=band(y,brick?.395:.293,fw.y);
          float reveal=band(x+.095,brick?.45:.31,fw.x);
          float header=band(y+.085,brick?.41:.32,fw.y);
          vec3 wall=structure*(1.-.35*band(y*4.,.07,fw.y*4.));
          wall*=1.-.25*band(x*2.,.048,fw.x*2.);
          wall+=pale*.19*band(y-.1,.05,fw.y);
          rgb*=1.-.55*max(reveal,header);
          rgb=mix(rgb,wall,max(piers,slabs));
        }
        if(stone){
          float sill=band(y-.145,.052,fw.y);
          rgb=mix(rgb,structure*1.5,sill);
          rgb*=1.-.32*band(x/4.,.12,fw.x/4.);
        }
        if(steel) {
          float column=band(x,.245,fw.x);
          float belt=band(y,.375,fw.y);
          rgb=mix(rgb,structure,max(column,belt));
          rgb=mix(rgb,structure*.36,band(y-.06,.037,fw.y));
          rgb=mix(rgb,structure*.5,band((y-1.)/12.,.065,fw.y/12.));
          rgb+=.32*structure*band(x-.045,.03,fw.x);
        }
        if(residential||pinnacle){
          float horizontal=band(y,.135,fw.y);
          float vertical=band(x/2.,.054,fw.x/2.);
          rgb=mix(rgb,pale*ao*.74,max(horizontal,vertical));
          if(pinnacle)rgb=mix(rgb,structure*.65,band((y-1.)/18.,.065,fw.y/18.));
        }
        if(diamond){
          // 8 panels across × 7.25 floors tall per structural diamond.
          // Both diagonals share the same phase at every corner.
          vec2 p=vec2(x/8.+y/7.25,x/8.-y/7.25);
          vec2 f=max(fwidth(p),vec2(.0001));
          float lattice=max(band(p.x,.081,f.x),band(p.y,.081,f.y));
          float sh=max(band(p.x+.061,.102,f.x),band(p.y-.061,.102,f.y));
          rgb*=1.-.52*sh;
          rgb=mix(rgb,pale*ao*(1.1+.46*side),lattice);
        }
        // Raised roof caps, service louvres, glazed retail lobbies.
        float parapet=1.-smoothstep(.12,.12+fw.y,cornice);
        rgb=mix(rgb,structure*1.32,parapet);
        if(cornice<1. && h>55. && !pinnacle && !diamond) {
          rgb=mix(rgb,structure*(.4+.53*band(y*10.,.36,fw.y*10.)),.77);
        }
        if (h<4.5)rgb=mix(glass*.89,structure,max(fins,rail));
        gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});return s.addEventListener("dispose",()=>a.dispose()),s}function wn(e,n){return new et({name:"Docklands roofs",vertexColors:!0,fog:!0,side:pt,uniforms:{...Rt.clone(Et.fog),skyline:{value:n?ne(n):null},sun:{value:new R(...e).normalize()}},vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 metres, tint;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        tint=color; metres=position;
        #include <fog_vertex>
      }`,fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 metres,tint;
      uniform vec3 sun;
      float joint(vec2 p){
        vec2 d=abs(fract(p+.5)-.5);
        vec2 k=max(fwidth(p),vec2(.001));
        vec2 lines=clamp(min(d+.5*k,vec2(.015))-max(d-.5*k,vec2(-.015)),0.,1.)/k;
        return max(lines.x,lines.y);
      }
      void main(){
        vec2 p=mat2(.989,-.144,.144,.989)*metres.xz;
        vec3 N=normalize(cross(dFdx(metres),dFdy(metres)));
        float seams=joint(p*vec2(.39,.26));
        vec3 c=vec3(.047,.061,.084)+tint*.21;
        c*=1.-.65*seams;
        if(metres.y>213.9 && dot(metres.xz,metres.xz)<1600.){
          // Brushed steel cladding and horizontal vents at One Canada Square.
          float panel=joint(vec2(metres.y*.67,p.x*.73+p.y*.73));
          c=vec3(.21,.29,.36)+vec3(.94,.57,.29)*max(0.,dot(N,sun));
          c*=.88-.57*panel;
          c*=.9+.1*N.z;
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`})}function oe(e){const n=[],t=[];function a(o,...i){let r;for(const[f,p,l,g=0,b=0]of i){const v=[[-1,0],[1,0],[1,1],[-1,1]].map(([m,w])=>[b+m*p/2,g+w*l,f]);if(r)for(let m=0;m<4;m++){const w=(m+1)%4;c(r[m],r[w],v[w],v[m])}else c(...v.slice().reverse());r=v}c(...r);function c(f,p,l,g){n.push(...f,...p,...l,...l,...g,...f);const b=new E(o);for(let v=0;v<6;v++)t.push(b.r,b.g,b.b)}}e(a);const s=new tt;return s.setAttribute("position",new V(n,3)),s.setAttribute("color",new V(t,3)),s.computeVertexNormals(),new it(s,new ge({vertexColors:!0,side:pt}))}function bn(e){return oe(s=>{for(const o of[-4,4])s(1780027,[-19,2.2,3,-1,o],[13,2.1,3,-1,o],[21,.06,1,.8,o]),s(e,[-19,2.3,.7,1.3,o],[14,2.2,.7,1.3,o],[21,.14,.7,1.3,o]);s(16772053,[-19,10.4,1,2],[14,10.4,1,2],[20,8.6,1,2]),s(1587541,[-16,9,1.85,3],[13,9,1.85,3],[15,8,.1,3]),s(16772053,[-18,9.8,.35,4.85],[13.6,9.8,.35,4.85]),s(16772053,[5,6,1.4,5.2],[12,6,1.4,5.2]),s(1587541,[5,6.2,.85,5.75],[12.3,6.2,.85,5.75]),s(e,[4,7,.4,6.6],[13,7,.4,6.6]),s(6781321,[6,.16,2.3,7],[6.18,.16,2.3,7]),s(16772053,[5.6,2,.18,8.4],[6.8,2,.18,8.4]),s(16772053,[7,1.5,.66,7],[8,1.5,.66,7]);for(const o of[-1,1])s(16772053,[12,.09,1.1,3,o*4.7],[12.13,.09,1.1,3,o*4.7]),s(16772053,[12,.09,.1,4.1,o*4.7],[19,.09,.1,4.1,o*4.25]),s(16772053,[19,.08,1.1,3,o*4.25],[19.13,.09,1.1,3,o*4.25]);for(let o=-16;o<13;o+=3)s(16772053,[o,9.2,1.9,3],[o+.21,9.2,1.9,3]);for(const o of[-4.2,4.2])s(e,[-16,1.3,2,5.2,o],[-12,1.3,2,5.2,o])})}function vn(){return oe(e=>{e(15462135,[-19,.5,.5,1],[-11,3.9,3.9,-1.95],[13,3.9,3.9,-1.95],[17,3,2.6,-1.7],[19,.68,.7,-1]),e(2380657,[-14,4,.64,0],[16,4,.64,0]),e(12923705,[-19,.2,7,1],[-16,.4,7,1],[-10,.5,.1,1]);for(const n of[-1,1])e(13619932,[-9,1.6,.3,1,n*17],[-7,5,.4,.5,n*14],[-1,13,.76,-1,n*6],[5,1,.96,-1,n*1.8]),e(1653077,[-.7,2.2,2.2,-2.7,n*5.8],[4,2.4,2.4,-2.9,n*5.8]),e(16051173,[-19,2,.24,1.7,n*5],[-16,6,.33,1.5,n*3],[-13,1,.33,1.4,n*.5])})}function yn(){const e=new yt(44,104);return e.rotateX(-Math.PI/2).translate(0,.11,-57),new it(e,new et({transparent:!0,depthWrite:!1,uniforms:{time:{value:0}},vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec2 vUv;
      uniform float time;
      void main(){
        float x=abs(vUv.x-.5), y=vUv.y;
        float w=.09+.34*y;
        float wave=sin(103.*y+cos(x*102.+y*13.)+time*-6.);
        float d=(x-w)*34.+wave*.6;
        float alpha=.64*exp(-d*d)+.3*exp(-x*x*40.)*smoothstep(.1,.3,y);
        gl_FragColor=vec4(.79,.88,.97,alpha*(1.-y)*(.84+.16*wave));
      }`}))}function Zt(e,n){const t=new tt;t.setAttribute("position",new V(n.flatMap(s=>s.slice(0,3)),3)),t.setAttribute("color",new V(n.flatMap(s=>s.slice(3)),3));const a=new Lt(t,new et({transparent:!0,blending:Nt,vertexColors:!0,depthWrite:!1}));a.userData.runningLights=!0,e.add(a)}function Mn(e){const n=new K,t=new pe([[-2800,425],[-2350,200],[-1800,-265],[-1460,-375],[-1050,-287],[-845,-123],[-735,137],[-713,770],[-674,1300],[-444,1800],[-219,1990]].map(([i,r])=>new R(i,0,r))),a=t.getLength(),s=vn();n.add(s),Zt(s,[[18,1,-9,.05,1.1,.48],[-18,1,-9,1,.03,.02],[0,-2.14,14,1.2,1.08,.93],[0,8.2,-17,.98,1.05,1.2]]),e(i=>{const r=(i*71+3175)%5900;s.position.set(-3020+r,601-r*.082,-510+r*.062),s.rotation.y=Math.PI/2-.062,s.rotation.x=.052});const o=new R;for(const[i,r,c]of[[.453,12,15945766],[.519,-10,4045009],[.276,9,14952531],[.83,-11,15945766]]){const f=bn(c),p=yn();n.add(f),f.add(p),Zt(f,[[5,5,13,.06,.95,.32],[-5,5,13,.95,.04,.025],[0,9.6,6,1.1,1.03,.79],...[-1,1].flatMap(l=>[-14,-10,-6,-2,2,6,10].map(g=>[l*4.63,4,g,.79,.58,.34]))]),e(l=>{const g=me.euclideanModulo(i+l*r/a,1);t.getPointAt(g,f.position),t.getTangentAt(g,o);const b=Math.sign(r);f.position.x-=b*o.z*41,f.position.z+=b*o.x*41,f.rotation.y=Math.atan2(b*o.x,b*o.z),p.material.uniforms.time.value=l})}return n}const Vt=3.89,Q=Object.freeze({x0:27,z0:137,x1:103,z1:185});function kn(e=globalThis.location?.hash??""){const n=new URLSearchParams(String(e).split("?")[1]??"");if(!n.has("chars")&&n.get("view")!=="aisle")return null;const t=Math.round(Number(n.get("chars")||150));return t>=0?{count:Math.min(600,t),brain:n.get("charbrain")==="agent"?"agent":"rules",hour:Number.isFinite(+n.get("charhour"))&&n.get("charhour")!==null?+n.get("charhour"):19,rate:Number.isFinite(+n.get("charrate"))&&n.get("charrate")!==null?+n.get("charrate"):1}:null}function zn({x0:e,z0:n,x1:t,z1:a}=Q,s=Vt,o=7){const i=[],r=[n+(a-n)*.27,n+(a-n)*.73],c=4.2,f=2.6,p=1.1;let l=0;for(const[v,m]of r.entries())for(const w of[-1,1]){const u=m+w*3.1;for(let d=e+6;d<=t-6;d+=c){if(O(o,l,51)<.12){l++;continue}const h=w<0?0:Math.PI,y=-w,x="stall:"+v+(w<0?"n":"s")+":"+i.filter(M=>M.kind==="stall").length,z=s+.95;i.push({id:x,kind:"stall",x:d,z:u,face:h,width:f,front:[d,u+y*(p*.5+.55)],back:[d,u-y*(p*.5+.55)],box:[d-f/2,u-p/2,d+f/2,u+p/2],counter:[d-f/2,s,u-p/2,d+f/2,z,u+p/2],lanterns:[-.8,.8].map(M=>[d+M,s+2.4,u+y*(p*.5-.05),.3+.1*O(o,l,52)]),props:[0,1,2].map(M=>[d-.7+.7*M+.2*(O(o,l,53+M)-.5),z+.07,u+.15*(O(o,l,56+M)-.5),.06+.03*O(o,l,59+M)]),hue:O(o,l,60)}),l++}}const g=(r[0]+r[1])/2;for(let v=e+9,m=0;v<=t-9;v+=9,m++){const w=m%2?0:Math.PI,u=g+(m%2?.1:-.1);i.push({id:"bench:"+m,kind:"bench",x:v,z:g,face:w,seat:[v,u]})}const b=[["west",e-8,(n+a)/2],["north-west",e+4,n-6],["east",t+10,n+20],["south-east",t+6,a+10],["south",(e+t)/2-20,a+12],["south-west",e-4,a+6]];for(const[v,m,w]of b)i.push({id:"home:"+v+"-gate",kind:"home",x:m,z:w,door:!0});return i.push({id:"work:tower-door-1",kind:"work",x:40,z:125,door:!0}),i.push({id:"work:tower-door-2",kind:"work",x:100,z:134,door:!0}),Te(i,{x0:e,z0:n,x1:t,z1:a})}function Sn(e,n=Vt,t=7){const a=Math.cos(e.face),s=n+.95,o=[];for(let i=-1;i<=1;i++){const r=e.x+i*.72,c=e.z-a*.22,f=O(t,Math.round(e.x*10)+i,71),p=[0,.07,.28,.8,.14,.09][Math.floor(f*6)],l=[];for(let g=0;g<7;g++){const b=O(t,Math.round(e.x*10)+i,80+g),v=O(t,Math.round(e.x*10)+i,90+g);l.push([r+(b-.5)*.4,s+.13+.04*(g%3),c+(v-.5)*.24,.045+.015*b])}o.push({box:[r,s+.07,c,.56,.14,.36],fruit:l,hue:p})}return o}function An(e,n){const t=new K;t.name="Lantern market";const a=new zt(1,1,1),s=new ut({roughness:.85}),o=e.byKind("stall"),i=e.byKind("bench"),r=[...new Set(o.map(M=>Number(M.id.split(":")[1][0])))],c=new $(a,s,o.length*9+i.length*3+r.length*3),f=o.map(M=>Sn(M,n)),p=f.reduce((M,S)=>M+S.reduce((k,P)=>k+P.fruit.length,0),0),l=new $(new xe(1,8,5),new ut({roughness:.55}),Math.max(1,p));l.name="Lantern market · goods";const g=new $(_e(6,4),new ut({roughness:.9,side:2,vertexColors:!0}),o.length),b=new $(a,new Y({color:"#2b2118"}),o.length);c.name="Lantern market · stalls",g.name="Lantern market · awnings",b.name="Lantern market · lantern lines";const v=new dt,m=new wt,w=new R,u=new R,d=new E,h=new we;let y=0;const x=(M,S,k,P,A,C,_,j,F,T=0)=>{m.setFromAxisAngle(new R(1,0,0),T),M.setMatrixAt(S,v.compose(u.set(k,P,A),m,w.set(C,_,j))),F&&M.setColorAt(S,F)};o.forEach((M,S)=>{const[k,P,A,C]=M.box,_=Math.cos(M.face),j=n+.95,F=d.setHSL(.07,.35,.22).clone();x(c,y++,M.x,n+.45,M.z,A-k,.9,C-P,F),x(c,y++,M.x,j-.03,M.z,A-k+.08,.06,C-P+.08,d.setHSL(.08,.3,.42).clone());const T=.18;for(const N of[-1,1])for(const L of[-1,1]){const q=L*((C-P)/2-.05),U=2.55-(_*q-.2)*Math.tan(T)-.026;x(c,y++,M.x+N*((A-k)/2-.05),n+U/2,M.z+q,.07,U,.07,F)}m.setFromEuler(h.set(T,M.face,0,"YXZ")),g.setMatrixAt(S,v.compose(u.set(M.x,n+2.55,M.z+_*.2),m,w.set(A-k+.3,.075,C-P+.9))),g.setColorAt(S,d.setHSL(M.hue,.67,.28));const D=M.lanterns[0][2];x(b,S,M.x,M.lanterns[0][1],D,A-k-.1,.015,.015)});let z=0;f.forEach(M=>M.forEach(S=>{x(c,y++,S.box[0],S.box[1],S.box[2],S.box[3],S.box[4],S.box[5],d.setHSL(.09,.35,.32).clone());for(const[k,P,A,C]of S.fruit)x(l,z,k,P,A,C,C,C,d.setHSL(S.hue,.7,S.hue>.2&&S.hue<.4?.3:.42).clone()),z++})),l.count=z;for(const M of r){const S=o.filter(T=>T.id.startsWith("stall:"+M)),k=S.map(T=>T.z),P=Math.min(...S.map(T=>T.box[0]))-1.5,A=Math.max(...S.map(T=>T.box[2]))+1.5,C=Math.min(...k)-1.4,_=Math.max(...k)+1.4,j=d.setHSL(.09,.08,.46).clone(),F=d.setHSL(.09,.06,.58).clone();x(c,y++,(P+A)/2,n-.005,(C+_)/2,A-P,.02,_-C,j),x(c,y++,(P+A)/2,n+.02,C,A-P,.07,.14,F),x(c,y++,(P+A)/2,n+.02,_,A-P,.07,.14,F)}i.forEach(M=>{const S=d.setHSL(.08,.4,.3).clone();x(c,y++,M.x,n+.44,M.z,1.8,.06,.45,S),x(c,y++,M.x-.8,n+.21,M.z,.08,.42,.4,S),x(c,y++,M.x+.8,n+.21,M.z,.08,.42,.4,S)}),c.count=y;for(const M of[c,g,b,l])M.frustumCulled=!1,t.add(M);return t}function Pn(e,n,{scale:t=.1,ground:a=Vt}={}){const s=zn(Q,a),o=n.rate/60,i=Pe({count:n.count,seed:11,places:s,groundAt:()=>a,startHour:n.hour,hoursPerSecond:o,brain:n.brain}),r=new K;r.name="Characters (lantern market)",r.scale.setScalar(t),r.add(An(s,a));const c=[...s.byKind("stall").map(u=>[u.x,u.z,u.width/2+.3,.85,0,a]),...s.byKind("bench").map(u=>[u.x,u.z,1.05,.35,0,a])],f=Ce(i,{world:e,shadows:c});r.add(f.root),e.add("characters",r);let p=null;const l=[0,0,0],g=Fe(),b=new R;e.animate((u,d)=>{const h=e.clock,y=h?h.instant??h.value??null:null;if(y!==p)if(p=y,h?.instant){const M=Date.parse(h.instant),S=M+De(M,"Europe/London");i.setHour(S/36e5%24)}else h?.value==="night"?i.setHour(21):h?.value==="day"&&i.setHour(13);const x=globalThis.player?.camera;x&&(x.getWorldPosition(b),l[0]=b.x/t,l[1]=b.y/t,l[2]=b.z/t);const z=g(x?l:null,l[1]-a,d);i.update(d,{eye:x?l:null,personBody:z,pxPerM:je(x)}),f.update(),e.revision++}),e.cleanup(()=>{i.dispose(),f.dispose()});const v=u=>[u[0]*t,u[1]*t,u[2]*t];e.characterSystem={system:i,bodies:f,characters(u=12){const d=globalThis.player?.camera,h=d?d.getWorldPosition(new R):new R;return i.list(h.x/t,h.z/t,u).map(y=>({...y,at:v([y.metres[0],y.metres[1]+1.6,y.metres[2]])}))},find:u=>i.find(u),steer:u=>{const{id:d,...h}=u;return i.steer(d,h)},head(u){const d=i.find(u);return!d||d.indoors?null:v([d.x,d.y+d.body.H*.93,d.z])}};const m=(Q.x0+Q.x1)/2,w=(Q.z0+Q.z1)/2;return{system:i,aisle:{label:"Aisle",camera:v([47,a+1.4,172.665]),target:v([39.09,a+.61,171.469]),min:.12,max:120,near:.01,ground:(a+.3)*t,fov:44,portraitZoom:12},viewpoint:{label:"Market",camera:[(m-26)*t,(a+9)*t,(Q.z1+14)*t],target:[m*t,(a+1)*t,w*t],min:.25,max:120,near:.02,ground:(a+.3)*t,fov:45,portraitZoom:6}}}const J=.1,W=3.8,se=Object.freeze({x0:-3e3,x1:2350,z0:-2e3,z1:2700,y:-2,ground:W});function ae(e,n,t,a=0){const s=n-e.lon0,o=t-e.lat0,i=r=>r[0]+r[1]*s+r[2]*o+r[3]*s*o+r[4]*s*s+r[5]*o*o;return[i(e.x)*J,a*J,i(e.z)*J]}function at(e){const n=[];for(let t=0;t<e.length;t+=2)n.push(new ft(e[t]/10,e[t+1]/10));return n}class rt{positions=[];indices=[];colors=[];features=[];vertex(n,t,a,s,o){this.positions.push(n,t,a),this.colors.push(s.r,s.g,s.b),o&&this.features.push(...o)}fill([n,...t],a,s){const o=this.positions.length/3,i=jt.triangulateShape(n,t);for(const r of[n,...t])for(const c of r)this.vertex(c.x,a,c.y,s);for(const[r,c,f]of i)this.indices.push(o+r,o+f,o+c)}quad(n,t,a,s,o,i){const r=this.positions.length/3;this.vertex(...n,o,i?.[0]),this.vertex(...t,o,i?.[1]),this.vertex(...a,o,i?.[2]),this.vertex(...s,o,i?.[3]),this.indices.push(r,r+1,r+2,r,r+2,r+3)}geometry(){const n=new tt;return n.setAttribute("position",new V(this.positions,3)),n.setAttribute("color",new V(this.colors,3)),this.features.length&&n.setAttribute("wall",new V(this.features,4)),this.indices.length&&n.setIndex(this.indices),n}mesh(){return new it(this.geometry(),new Y({vertexColors:!0,side:pt}))}}function kt(e,n,t=!0){for(let a=0;a<e.length-(t?0:1);++a){const s=e[a],o=e[(a+1)%e.length],i=s.distanceTo(o);i>0&&n(s,o,i)}}function Cn(e,n,t,a,s=!0){const o=new rt,i=[],r=new E("#434553"),c=new E("#594d4b"),f=new E("#384c39"),p=new E(3.9,1.7,.48),l=new E("#403e44");function g(m,w,u,d){const h=W-.3;o.quad([m,h,w],[m,h,d],[u,h,d],[u,h,w],r)}s&&(g(-6900,-6900,6900,-2e3),g(-6900,2700,6900,6900),g(-6900,-2e3,-3e3,2700),g(2350,-2e3,6900,2700));function b(m,w,u,d,h,y,x,z,M){const S=o.positions.length/3;for(o.quad(w,u,d,h,y);i.length<S*3;)i.push(0,0,0);i.push(m,0,z,m,0,M,m,x,M,m,x,z)}for(const m of e.land){const w=m.map(at);o.fill(w,W,r);for(const u of w)kt(u,(d,h,y)=>{b(1,[d.x,-3,d.y],[d.x,W,d.y],[h.x,W,h.y],[h.x,-3,h.y],c,y,-3,W);for(let x=7;a&&x<y;x+=14){const z=d.clone().lerp(h,x/y);z.length()<1300&&a.vertex(z.x,W+2,z.y,p)}})}for(const m of e.parks)o.fill(m.map(at),W+.09,f);for(const[m,w]of e.roads){const u=W+(m?4:.18);kt(at(w),(d,h,y)=>{const x=(h.y-d.y)*3/y,z=(d.x-h.x)*3/y;b(2,[d.x+x,u,d.y+z],[d.x-x,u,d.y-z],[h.x-x,u,h.y-z],[h.x+x,u,h.y+z],l,y,-3,3);for(let M=18;a&&M<y;M+=32){const S=d.clone().lerp(h,M/y);a.vertex(S.x+x,u+3,S.y+z,p)}},!1)}const v=o.mesh();return v.geometry.setAttribute("paving",new V(i,3)),$e(v,e,n,t),v}function re(e,n,t,a=new rt,s=null){const o=t&&Ft(125),i=t&&Ft(125),r=[],c=new rt,f=new rt,p=["#427088","#345473","#32607a","#44778b","#395673","#48617b","#456881","#726560"].map(m=>new E(m)),l=new E(.6,.018,.012),g=new E(2,1,.4);s&&(s.drawn=[]);for(const[m,[w,u,d,h,y]]of e.buildings.entries()){const x=s?.map(m),z=d||x?.levels||0,M=x?(1+x.use+(x.podium?Le:0))/64:0,S=at(y),k=S.reduce((L,q)=>L.add(q),new ft).divideScalar(S.length);t&&(f.indices=i.indicesAt(k.x,k.y,!1),h!=="spire"&&(c.indices=o.indicesAt(k.x,k.y,!1)));const P=W+w,A=W+u-.1,C=Math.abs(Math.floor(k.x*43+k.y*197)),_=p[C%(w>60?7:8)];if(h==="spire"){kt(S,(L,q)=>{const U=.5+.5*Math.abs(L.x-q.x)/L.distanceTo(q);f.quad([L.x,P-25,L.y],[q.x,P-25,q.y],[k.x,P,k.y],[k.x,P,k.y],new E(.28*U,.39*U,.48*U))}),a.vertex(k.x,P+1,k.y,l);continue}f.fill([S],P,_.clone().multiplyScalar(.8));const{kind:j,levels:F,seed:T,levelsFromData:D}=ee(k.x,k.y,w,u,z,h);s&&(s.drawn[m]={floors:F,floorHeight:(w-u)/F,use:x?.use??0,podium:!!x?.podium,type:x?.type??null,floorsFrom:D?d?"OSM building:levels or Wikidata P1101 (map.json, via londat area.js)":x?.levelsFrom:"typed default (3.15 m a floor for homes and blocks under 35 m, 4.05 m for towers)"});let N=0;kt(S,(L,q,U)=>{const{columns:G}=gn(U,j),nt=Math.atan2((q.y-L.y)/U,(L.x-q.x)/U),B=(X,gt)=>[X,gt,nt,j],ot=(N++*41+C)%101;for(let X=0;X<4;X++)r.push(G,F,T,ot+M);c.quad([L.x,A,L.y],[q.x,A,q.y],[q.x,P,q.y],[L.x,P,L.y],_,[B(0,0),B(G,0),B(G,F),B(0,F)]),w>105&&U>15&&a.vertex(L.x,P+.7,L.y,l),n[1]<.2&&w>40&&U>36&&a.vertex(L.x,P-.6,L.y,g)})}s&&e.buildings.forEach(([m,,,w,u],d)=>{if(w!=="spire")return;const h=at(u).reduce((x,z)=>x.add(z),new ft).divideScalar(u.length/2);let y=null;e.buildings.forEach(([x,,,z,M],S)=>{if(z==="spire"||!s.drawn[S]||y&&x<=e.buildings[y][0])return;at(M).reduce((P,A)=>P.add(A),new ft).divideScalar(M.length/2).distanceTo(h)<20&&(y=S)}),y!=null&&(s.drawn[d]=s.drawn[y])});const b=c.geometry(),v=f.geometry();return b.setAttribute("panel",new V(r,4)),t&&(o.finish(b,3),i.finish(v,3),_t(b),_t(v)),{walls:b,tops:v}}function jn(e,n,t,a,s,o,i){const r=new K;s||r.add(en(e));const{walls:c,tops:f}=re(e,a,i,n,o);return r.add(new it(f,wn(a,e)),new it(c,xn(e,t,a))),r}function Yt(e){return new Lt(e.geometry(),new et({transparent:!0,depthWrite:!1,blending:Nt,vertexColors:!0,vertexShader:`
      varying vec3 lit;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        lit=color*smoothstep(-190.,-60.,pos.z);
        gl_PointSize=clamp(470./max(-pos.z,1.),2.,18.);
        gl_Position=projectionMatrix*pos;
      }`,fragmentShader:`
      varying vec3 lit;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float r=dot(p,p);
        gl_FragColor=vec4(lit,(exp(-26.*r)+.12*exp(-4.*r)));
      }`}))}function ie(e,n){const t=[];for(const{geometry:a,properties:s}of n.features){if(a?.type!=="Point")continue;const[o,i]=a.coordinates,{title:r,detail:c="",anchorM:f=W}=s??{};if(!r||![o,i,f].every(Number.isFinite))continue;const p=ae(e,o,i,f);Math.hypot(p[0],p[2])>185||t.push({title:String(r),detail:String(c),position:p})}return t}async function ct(e){const n=await fetch("./london/"+e);if(!n.ok)throw new Error("Docklands "+e+" unavailable ("+n.status+")");return n.json()}async function Tn(e,n=[.77,.43,-.67],t=!1,a=!1,{outerGround:s=!0,drawScale:o=null,footways:i=!1}={}){const{add:r,animate:c,pin:f,scene:p}=e,l="./london/rgb2008.jpg",[g,b,v,m,w]=await Promise.all([ct("map.json"),ct("landmarks.geojson"),new be().loadAsync(window.meridianResource?.(l)??l),ct("context.json"),ct("night-use.json").catch(j=>(console.warn("Night windows without data",j),null))]),u=Ne(w);e.londonMap={data:g,context:m,night:u,bounds:se,scale:J},v.flipY=!1,v.colorSpace=St,v.userData.aerial=!0,e.aerial=v,e.cleanup(()=>v.dispose());function d(j,F){F.scale.setScalar(J),r(j,F)}const h=new rt,y=new rt;d("land",Cn(g,p?.background,n,y,s));const x=jn(g,h,p?.background,n,a,u,!!o),z=j=>o&&(()=>{const F=o();return F>1?j*J/F:1/0});x.add(Yt(h),Ze(m,z(4e3)));const M=Ee(g),S=Yt(y);S.userData.quay=!0,M.add(S),x.add(M);const k=e.preset,P={...k,night:!0,sun:[.77,-.34,-.67],fog:["#303542",130,492],deep:"#070b12",light:.035,ambient:.072,top:[.054,.064,.095],middle:[.128,.15,.198],horizon:[.189,.196,.224]};e.looks={day:k,night:P},e.setNight=j=>{M.visible=j,e.preset=j?P:k,e.scene.fog=new ve(...e.preset.fog),e.revision++},e.setNight(t),d("buildings",x),i&&!a&&(e.footways=Qe()),d("wharfDetail",mn(g,a,z(1100),e.footways)),d("traffic",Mn(c));for(const j of ie(g.geo,b))f({...j,layer:"buildings"});const A=[{label:"Skyline",camera:[-104,20,-18],target:[0,7.6,1]},{label:"Aerial",camera:[-67,68,-84],target:[0,5,1]},{label:"River",camera:[-127,11,10],target:[0,6,0]}].map(j=>({...j,min:4,max:214,near:.08,ground:.4,fov:37,portraitZoom:28}));A.push({...Re(g),label:"Greenland Pier"});const C=!a&&kn();if(C){const{viewpoint:j,aisle:F}=Pn(e,C);A.push(j,F)}const _=!a&&Ue(globalThis.location?.hash);if(_){const j=await ct("splats/index.json");return e.splatTiles=await Oe(e,_,J,W,j),A.push(Ot),{...Ot,viewpoints:A}}return{...A[t?3:0],viewpoints:A}}const On=Object.freeze(Object.defineProperty({__proto__:null,LONDON_HOLE:se,london:Tn,londonPins:ie,projectLondon:ae,towerGeometry:re},Symbol.toStringTag,{value:"Module"}));export{se as L,ne as a,_t as b,Ze as c,Ft as d,On as e,Tn as l,He as m,Ge as r,re as t};
