import{i as j}from"./implicit-dUj-LNzl.js";import{g as I,b as W,c as H,n as V}from"./field-program-CirZij7n.js";import{U as A}from"./three.module-B_kofrnT.js";import{a as L,c as M}from"./sdf-graph-CnAD5U-P.js";import{V as E,a1 as G,Z as q,n as B,m as Z,c as U,P as $}from"./three.core-D198Xm33.js";const J=`
  varying vec3 vExit;
  varying vec3 vOrigin;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    vExit = position;
    vec2 origin = isOrthographic ? view.xy : vec2(0.);
    vOrigin = (inverse(modelViewMatrix) * vec4(origin, 0., 1.)).xyz;
    gl_Position = projectionMatrix * view;
  }
`;function ae(e){return`
    varying vec3 vExit;
    varying vec3 vOrigin;
    uniform mat4 projectionMatrix, modelViewMatrix;
    uniform mat3 normalMatrix;
    uniform vec4 fields[${e.data.length/4}];
    uniform vec3 lower, upper, sun;
    uniform float epsilon, glow, ambient;
    uniform int steps;
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      uniform float logDepthBufFC;
    #endif
    #ifdef USE_FOG
      uniform vec3 fogColor;
      uniform float fogDensity, fogNear, fogFar;
    #endif

    vec3 localPoint(vec3 p, vec4 transform, vec4 q) {
      vec3 v = (p-transform.xyz)/transform.w;
      return v + 2.*cross(q.xyz, cross(q.xyz,v) + q.w*v);
    }
    float sd_sphere(vec3 p, vec4 s) { return length(p)-s.x; }
    float sd_ellipsoid(vec3 p, vec4 s) { return (length(p/s.xyz)-1.)*s.w; }
    float sd_box(vec3 p, vec4 s) {
      vec3 d = abs(p)-s.xyz+s.w;
      return length(max(d,0.)) + min(max(d.x,max(d.y,d.z)),0.) - s.w;
    }
    float sd_torus(vec3 p, vec4 s) { return length(vec2(length(p.xz)-s.x,p.y))-s.y; }
    float sd_capsule(vec3 p, vec4 s) {
      p.y -= clamp(p.y,-s.y,s.y);
      return length(p)-s.x;
    }
    float sd_cylinder(vec3 p, vec4 s) {
      vec2 d = vec2(length(p.xz),abs(p.y))-s.xy;
      return length(max(d,0.)) + min(max(d.x,d.y),0.);
    }
    vec4 op_union(vec4 a, vec4 b) { return a.w < b.w ? a : b; }
    vec4 op_intersect(vec4 a, vec4 b) { return a.w > b.w ? a : b; }
    vec4 op_subtract(vec4 a, vec4 b) { return vec4(a.rgb,max(a.w,-b.w)); }
    vec4 op_smoothUnion(vec4 a, vec4 b, float k) {
      float h = clamp(.5+.5*(b.w-a.w)/k, 0.,1.);
      vec4 result = mix(b,a,h);
      result.w -= k*h*(1.-h);
      return result;
    }
    vec4 field(vec3 p) { return ${e.expression}; }
    vec3 gradient(vec3 p) {
      vec3 n = vec3(0.);
      for(int i=0;i<4;i++){
        vec3 v = vec3(i==0||i==3 ? 1.:-1., i<2 ? 1.:-1., (i%2)==0 ? 1.:-1.);
        n += v * field(p + epsilon*v).w;
      }
      return n;
    }
    void main() {
      vec3 ro = vOrigin;
      float end = length(vExit-ro);
      vec3 rd = (vExit-ro)/end;
      vec3 inv = 1./mix(rd, vec3(1e-9), lessThan(abs(rd),vec3(1e-9)));
      vec3 entry = min((lower-ro)*inv, (upper-ro)*inv);
      #ifdef USE_REVERSED_DEPTH_BUFFER
        float nearNDC = 1.;
      #else
        float nearNDC = -1.;
      #endif
      float nearZ = (nearNDC * projectionMatrix[3][3] - projectionMatrix[3][2])
                  / (projectionMatrix[2][2] - nearNDC * projectionMatrix[2][3]);
      float t = max(max(entry.x, entry.y), max(entry.z, nearZ / (mat3(modelViewMatrix)*rd).z));
      vec4 result;
      vec3 p;
      bool hit = false;
      for(int i=0; i<steps && t<=end; ++i) {
        p = ro+rd*t;
        result = field(p);
        if(abs(result.w)<epsilon) { hit=true; break; }
        t += abs(result.w);
      }
      if(!hit) discard;

      // Write the actual intersection, so regular meshes and transparent
      // layers can be in front of, inside, or behind this volume.
      vec4 view = modelViewMatrix*vec4(p,1.);
      vec4 clip = projectionMatrix*view;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_FragDepth = clip.z/clip.w;
      #else
        gl_FragDepth = .5+.5*clip.z/clip.w;
        #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
          if(!isOrthographic) gl_FragDepth = log2(1.+clip.w)*logDepthBufFC*.5;
        #endif
      #endif
      mat3 toWorld = transpose(mat3(viewMatrix));
      vec3 localNormal = normalize(gradient(p));
      vec3 N = normalize(toWorld * (normalMatrix * localNormal));
      vec3 V = normalize(-toWorld * (mat3(modelViewMatrix) * rd));
      if(dot(N,V)<0.) N = -N;
      float rim = pow(1.-clamp(dot(N,V),0.,1.),3.);
      float lit = max(dot(N,sun),0.);
      float spec = pow(max(dot(N, normalize(sun+V)),0.),42.);
      vec3 sky = mix(vec3(.52,.43,.43),vec3(.94,1.,1.14), N.y*.5+.5);
      // A single outward distance probe darkens contacts between nearby parts.
      float reach = .052*length(upper-lower);
      float visibility = clamp(field(p+localNormal*reach).w/reach,0.,1.);
      vec3 rgb = result.rgb*(glow+ambient*sky+lit*vec3(1.18,1.08,.94));
      rgb += spec*lit*.36 + rim*.16*sky;
      rgb *= .50+.50*visibility;
      gl_FragColor = vec4(rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float vFogDepth = -view.z;
      #include <fog_fragment>
    }
  `}function T(e,i={}){const m=Object.create(null),t=new Map,s=new Map;for(const[r,f]of Object.entries(e.params??{}))t.set(r,f.value);for(const r of e.physics?.bodies??[])t.set("phys_"+r.name,r.pos);for(const[r,f]of Object.entries(i))t.set(r,f);function a(r){if(Array.isArray(r))return r.map(a);if(r&&typeof r=="object"){if(r.var&&t.has(r.var))return t.get(r.var);throw new Error("Unsupported Lucid expression or variable "+JSON.stringify(r))}return r}let p=0;function d(r,f){if(++p>192)throw new Error("Lucid document too large");const{type:o,params:c={},transform:C={}}=r,{translate:x,rotate:w,scale:D,...S}=C;if(Object.keys(S).length)throw new Error("Unsupported Lucid transform");const k=x?.var,v=k?.startsWith("phys_")?k:"n"+p;if(Object.hasOwn(m,v))throw new Error("Duplicate Lucid binding "+v);const n=m[v]={type:o};x!==void 0&&(n.position=a(x)),w!==void 0&&(n.rotation=a(w).map(u=>u*Math.PI/180)),D!==void 0&&(n.scale=a(D));const g=a(c.color)??f,l=a(c.r);switch(o){case"material":case"transform":n.type="union",n.inputs=[d(r.child,g)];break;case"ref":{if(!Object.hasOwn(e.defs??{},r.id))throw new Error("Missing Lucid def "+r.id);const u=JSON.stringify([r.id,g]);if(s.get(u)===null)throw new Error("Cyclic Lucid def "+r.id);s.has(u)||(s.set(u,null),s.set(u,d(e.defs[r.id],g))),n.type="union",n.inputs=[s.get(u)];break}case"group":case"union":case"subtract":case"intersect":case"smoothUnion":o==="group"&&(n.type="union"),n.inputs=r.children.map(u=>d(u,g)),o==="smoothUnion"&&(n.k=a(r.k??c.k??.1));break;case"sphere":n.radius=l??1;break;case"ellipsoid":n.radii=a(c.radii??[1,.5,.5]);break;case"box":n.size=a(c.size??[1,1,1]).map(u=>u*2),n.round=a(c.round??0);break;case"torus":n.radius=a(c.major??1),n.tube=a(c.minor??.3);break;case"capsule":case"cylinder":n.radius=l??(o==="capsule"?.25:.5),n.height=2*a(c.h??1);break;default:throw new Error("Unsupported Lucid node "+o)}return n.inputs||(n.color=g??[.8,.8,.8]),v}return{root:d(e.root),nodes:m}}const O={"Parametric Humpback Whale":[27.9,-.99,.71,-.15,1.45,0,56],"Humpback Whale":[27.9,-.99,.71,-.15,1.45,0,56],"Ball Chain Pendulum":[8.5,.12,.06,.16,0,0,14],"Breathing Torus":[4.8,.36,.68],"Orbital System":[4.12,.25,.56],"Pulsing Sphere":[4.45,.35,.3],"Walk Cycle (Rig)":[3.25,-.89,.22,-.19,.15],"Walk Cycle Test":[3.6,-.89,.22,-.22,.14],"Cobra vs Invaders":[9.5,.39,.39,.2],Draggo:[5,-.63,.47,.12],"Dragon B2-H2 Restore":[6.6,.52,.26,.46,0,.43,43],"Organic Scaly Draggo":[5.85,-.74,.38,.55],"Ignis Drake":[14.9,-.94,.29,2.05,-.45,0,45],"Solaris Drake":[6.2,-.53,.43,.85,0,0,45],"Imported Dragon":[8.4,-.78,.35,-.1,.12],"Hippo v1":[4.95,-.76,.26,-.13,.42],"Distance Field Invaders":[5.7,.1,.18,0,0,0,45],"Pink Elephant":[5.85,-.69,.27,-.18,.5],Puppy:[4.05,-.64,.28,-.07,.33],"Radial Invaders":[7.4,.04,.69],Snowman:[4,.34,.14,.28],"Spirit Creatures":[3.5,.02,.02],"Fearsome Wolf":[8.15,-.85,.25,.66,.71,0,43],"Chunky Animals":[11.5,-.35,.29,-.18,.25,0,55],"Chunky Parametric":[16.3,-.15,.5,-.26,1,0,54],"Nested CSG":[6.1,.18,.2,0,0,0,46],"CSG Operations":[8.4,.08,.22,0,0,0,48],"Ref Parameter Overrides Demo":[5.3,.22,.26,.55,0,0,43],"Smooth Intersect Demo":[5.8,.24,.23,0,0,0,45],"Smooth Union":[5.9,.2,.12,.18,.2,0,52],"Box & Torus Subtract":[5.05,.62,.41,-.18],"Alien Planet":[4,.14,.24,.54,0,.2],"Custom GLSL":[2.5,.54,.4],"Glowing Orb":[3.55,.33,.19,.5],"Rocky Asteroid":[4.2,.6,.21,.54],"Conic Sections":[4.4,.72,-.55,1.3],Celly:[3.85,.27,.31],"Flower Meadow":[2.6,.34,.38,-.24],"Poppy Field":[3.25,.36,.6,1.05],"Single Sunflower":[.85,.42,.52,.26],"Sunflower Field (Fixed)":[5.5,-.13,.22,-.06],"Sunflower Field":[5.1,.1,.16,.34],Sunflower:[3,.28,.18,.05],"Box minus Torus":[4.45,.7,.6,-.15],"Cylinder Array":[4.4,.48,.5,-.1],"Pillar Table":[10.3,.61,.47,.18],"Bouncing Ball":[9.3,.5,.27,.98,0,0,18],"Rotated Boxes":[3.05,.28,.43,-.2],"Simple Table":[4.25,.54,.37,-.1],"Infinite Field":[5.1,.56,.38],"Mirror Symmetry":[5.1,.38,.79],"Radial Flower":[3.65,.42,1.08],"Bouncing Balls":[8.7,.42,.43,.74,0,0,45],"Obstacle Walk":[10.5,-1.14,.38,-.21,1.45,0,52],"Bouncy Quadruped":[5.5,-.85,.24,.42],"Chunky Walk":[3.75,-.88,.26,-.07,.13],"Walk Cycle + Physics":[3.75,-.88,.26,-.07,.13],"Capsule Demo":[4.42,.2,.4,.05,0,0,43],"Primitives Catalogue":[5.2,.17,.29,.36,0,0,54],"Ellipsoid Demo":[5.35,.22,.19,0,0,0,47],"Cobra Mk III":[3.3,-2.45,.53,0,0,0,44],"Elite Wireframe":[3.6,-.53,.52],"Div Expression Test":[13.6,.07,.13,0,0,0,50],"Physical Constraints Tutorial":[5,.2,.28,.81,0,1.03],"Expressions & Animation":[3.7,.26,.35,.5,0,0,44],"Grouping & Hierarchy":[3.1,-.49,.25,.5],"Material & Emission":[4.3,.2,.23,.2,0,0,46],"Modifiers: Round & Shell":[4.5,.29,.25,.5,0,0,46],"Artist Mannequin":[3.35,.4,.16,.85,0,0,20],"Rotation Methods":[6.25,.2,.23,.16,0,0,47],"Transforms Tutorial":[5.25,.25,.3,.12]},R={"Parametric Humpback Whale":[42,.3,.35],"Humpback Whale":[42,.3,.35],"Ball Chain Pendulum":[8,.15,.35,-1],"Walk Cycle (Rig)":[4,.3,.3],"Walk Cycle Test":[6,.3,.3],"Cobra vs Invaders":[8,0,.6],Draggo:[6,.3,.25],"Organic Scaly Draggo":[6,.35,.3,.4,.4],"Ignis Drake":[12,.5,.3,1.5],"Solaris Drake":[7,.4,.25,.6],"Imported Dragon":[9,.5,.25],"Hippo v1":[8,.4,.35],"Pink Elephant":[14,.3,.35],Puppy:[8,.25,.3],Snowman:[5,.3,.5,.4],"Fearsome Wolf":[12,.25,.3,.5],"Chunky Animals":[10,.2,.3],"Chunky Parametric":[14,.15,.35],"Ref Parameter Overrides Demo":[8,.3,.4,.5],"Smooth Intersect Demo":[5,.3,.4],"Conic Sections":[5,.4,.5,.3],Celly:[5,.2,.3],"Pillar Table":[7,.5,1.1,1],"Bouncing Ball":[8,.5,.8],"Obstacle Walk":[8,.2,.4],"Bouncy Quadruped":[5,.2,.35],"Chunky Walk":[5,.3,.3],"Walk Cycle + Physics":[5,.3,.3],"Physical Constraints Tutorial":[8,.4,.3,.5],"Artist Mannequin":[6,.2,.3,.5]};function Q(e,i){if(!i)return!0;if(!Object.hasOwn(R,e))return!1;const[m,t,s,a=0,p=0]=R[e],[d,r,f]=Array.isArray(i.target)?i.target:[0,0,0];return m===i.distance&&t===i.theta&&s===i.phi&&d===0&&r===a&&f===p}const F=(e,i)=>Number.isFinite(e)?e:i;function Y(e){const i=e.camera??{};let m=5;const t=new E;if(!Number.isFinite(i.distance))try{const{bounds:s}=L(T(e)),a=s.getSize(new E).length();Number.isFinite(a)&&a>0&&(m=a*1.5,s.getCenter(t))}catch{}return[F(i.distance,m),F(i.theta,.3),Number.isFinite(i.phi)?Math.PI/2-i.phi:.36,F(i.target?.[1],t.y),F(i.target?.[2],t.z),F(i.target?.[0],t.x)]}function _(e){let i=e.title??e.name;i==="Cylinder Array"&&e.params?.pillarHeight&&(i="Pillar Table"),!i&&e.physics?.bodies?.[0]?.name==="ball"&&(i="Bouncing Ball");const m=typeof i=="string"&&Object.hasOwn(O,i)&&Q(i,e.camera)?O[i]:Y(e),[t,s,a,p=0,d=0,r=0,f=36]=m,o=Math.max(.001,Math.min(t,1e6)),c=o*Math.cos(a),C=o*Math.tan(21*Math.PI/180);return{target:[r,p,d],camera:[r+c*Math.sin(s),p+o*Math.sin(a),d+c*Math.cos(s)],fov:42,portraitZoom:f,min:o*.035,max:o*6,near:o*.001,far:o*48,free:!0,radius:C}}const P=e=>`
  varying vec3 vExit, vOrigin;
  uniform mat4 projectionMatrix, modelViewMatrix;
  uniform mat3 normalMatrix;
  uniform vec3 lcLower, lcUpper;
  uniform float lcRadius, lcStride, lcFloor;
  uniform int lcLimit;
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
    uniform float logDepthBufFC;
  #endif
  #include <fog_pars_fragment>

  ${e.glsl}

  // Sample at the tetrahedron's four vertices to recover a normal.
  vec3 tetra(int i) {
    return vec3(i==1||i==4 ? 1.:-1., i<3 ? 1.:-1., i%2==1 ? 1.:-1.);
  }
  void main() {
    vec3 ro=vOrigin;
    float end=length(vExit-ro);
    vec3 rd=(vExit-ro)/end;
    vec3 inv=1./mix(rd,vec3(1e-9),lessThan(abs(rd),vec3(1e-9)));
    vec3 entry=min((lcLower-ro)*inv,(lcUpper-ro)*inv);
    #ifdef USE_REVERSED_DEPTH_BUFFER
      float nearNDC = 1.;
    #else
      float nearNDC = -1.;
    #endif
    float nearZ=(nearNDC*projectionMatrix[3][3]-projectionMatrix[3][2])/
                (projectionMatrix[2][2]-nearNDC*projectionMatrix[2][3]);
    float t=max(max(entry.x,entry.y),max(entry.z,nearZ/(mat3(modelViewMatrix)*rd).z));
    vec3 p=ro, normalSum=vec3(0.), albedo=vec3(0.);
    float eps=lcRadius*.0006;
    float ao=1.;
    int phase=0;
    bool ground=false;
    // Use one map call site for the entire loop. Duplicating a large
    // parametric assembly for every normal sample overwhelms some drivers.
    for(int i=0;i<lcLimit+6;i++) {
      if(phase==0 && (t>end || i>=lcLimit)) break;
      vec3 probe;
      float reach=(phase==5?.026:.114)*lcRadius;
      if(phase==0){
        p=ro+rd*t;
        eps=clamp(.00034*t,.000065*lcRadius,.003*lcRadius);
        probe=p;
      } else if(phase<=4) probe=p+tetra(phase)*(eps*.85);
      else probe=p+normalSum*reach;
      vec4 hit=lucidMap(probe);
      bool floorHit=probe.y-lcFloor < hit.x;
      if(floorHit) hit=vec4(probe.y-lcFloor, .065,.103,.155);
      if(phase==0) {
        if(abs(hit.x)>eps){
          t+=max(eps*.5,abs(hit.x)*lcStride);
          continue;
        }
        albedo=max(vec3(0.),hit.yzw);
        ground=floorHit;
      } else if(phase<=4){
        normalSum+=tetra(phase)*hit.x;
        if(phase==4){
          normalSum=length(normalSum)>.000001*lcRadius?normalize(normalSum):-rd;
          if(dot(normalSum,rd)>0.) normalSum=-normalSum;
        }
      } else {
        ao*=mix(phase==5?.63:.74,1.,clamp(hit.x/reach,0.,1.));
      }
      phase++;
      if(phase==7) break;
    }
    if(phase!=7) discard;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec4 clip=projectionMatrix*eye;
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_FragDepth=clip.z/clip.w;
    #else
      gl_FragDepth=.5+.5*clip.z/clip.w;
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
        if(!isOrthographic) gl_FragDepth=log2(1.+clip.w)*logDepthBufFC*.5;
      #endif
    #endif
    mat3 cameraToWorld=transpose(mat3(viewMatrix));
    vec3 n=normalize(cameraToWorld*normalMatrix*normalSum);
    vec3 viewDir=normalize(-cameraToWorld*mat3(modelViewMatrix)*rd);
    vec3 key=normalize(vec3(-.52,.87,.56));
    vec3 edge=normalize(vec3(.64,.69,-.72));
    float keyLight=clamp(.07+.93*dot(n,key),0.,1.);
    float rim=pow(1.-clamp(dot(n,viewDir),0.,1.),3.);
    vec3 sky=mix(vec3(.14,.106,.144),vec3(.42,.52,.68),n.y*.5+.5);
    float shine=pow(max(0.,dot(n,normalize(viewDir+key))),46.);
    float kicker=pow(max(0.,dot(n,normalize(viewDir+edge))),26.);
    vec3 rgb=albedo*(sky+keyLight*vec3(1.07,.945,.82)+vec3(.3,.51,.66)*max(0.,dot(n,edge)));
    rgb+=.17*shine*keyLight+vec3(.54,.83,1.)*(kicker*.39+.32*rim);
    rgb=rgb*ao+max(vec3(0.),albedo-1.)*.52;
    if(ground) {
      vec2 st=p.xz*4./lcRadius;
      vec2 bars=abs(fract(st-.5)-.5)/max(fwidth(st),vec2(.0001));
      float grid=1.-smoothstep(.0,1.,min(bars.x,bars.y));
      rgb=albedo*(.66+.42*grid)*ao;
    }
    // Roll off the key light gently, retaining colour on pale surfaces.
    vec3 high=max(rgb-.58,vec3(0.));
    rgb=min(rgb,vec3(.58))+.42*(1.-exp(-high/.42));
    float mist=smoothstep(2.5,11.5,length(p-.5*(lcUpper+lcLower))/lcRadius);
    rgb=mix(rgb,vec3(.066,.113,.165),mist);
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float vFogDepth=-eye.z;
    #include <fog_fragment>
  }
`;function z(e,{params:i={},stage:m=!1,radius:t,center:s,steps:a,stride:p}={}){if(e.fieldVersion===1)return j(e,i);I(e);const d=_(e),r=W(e,i),f=V(y=>{const h=M(e,r.values,{layers:f,isShown:y});for(const b of Object.keys(o.uniforms))delete n[b];Object.assign(n,h.uniforms),g.fragmentShader=P(h),g.needsUpdate=!0,l.lucidField=o=h,l.editRevision++});let o=M(e,r.values,{layers:f});const c=t??d.radius,C=new E().fromArray(s??d.target),x=m&&e.physics?.enabled&&!JSON.stringify(e.root).match(/"type":"plane"/),w=c*(o.unbounded||x?12:3.25),D=x?e.physics.groundY??-2:-1e19,S=a??(o.displaced?120:96),k=p??(o.displaced?.67:o.unbounded?.8:.96);if(!(Number.isFinite(c)&&c>0&&Number.isInteger(S)&&S>0&&S<=512&&k>0&&k<=1&&Number.isFinite(D)))throw Error("Invalid Lucid render settings");const v=new G(w*2,w*2,w*2);v.translate(...C),v.computeBoundingBox();const n={...q.clone(A.fog),...o.uniforms,lcRadius:{value:c},lcLower:{value:v.boundingBox.min},lcUpper:{value:v.boundingBox.max},lcLimit:{value:S},lcStride:{value:k},lcFloor:{value:D}},g=new B({name:"Lucid",side:Z,fog:!0,vertexShader:J,fragmentShader:P(o),uniforms:n}),l=new U(v,g);l.name=e.title??"Lucid",l.lucidDocument=e,l.definitionLayers=f,l.lucidField=o,l.lucidState=r,l.editRevision=0,l.lucidAnimated=!!(o.animated||r.animated);for(const y of["set","reset","step","impulse"]){const h=r[y]?.bind(r);h&&(r[y]=(...b)=>{const N=h(...b);return y!=="step"&&l.editRevision++,o.update(r.values),N})}o.update(r.values),l.toLucid=()=>{const y=structuredClone(e);for(const[h,b]of Object.entries(y.params??{}))b&&typeof b=="object"&&"value"in b&&Object.hasOwn(r.params??r.values,h)&&(b.value=structuredClone((r.params??r.values)[h]));return y},l.toFlow=()=>H(l.toLucid());const u=()=>T(e,r.values);try{L(u()),l.toGraph=()=>structuredClone(u())}catch{}return l.dispose=()=>{v.dispose(),g.dispose()},l}function K(){const e=new U(new $(2,2),new B({depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 v; void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}",fragmentShader:`varying vec2 v;
      void main(){
        vec2 d=v+vec2(.12,-.21);
        vec3 low=vec3(.005,.011,.028);
        vec3 high=vec3(.061,.116,.185);
        vec3 color=mix(low,high,exp(-1.46*dot(d,d)));
        color+=vec3(.006,.022,.021)*max(0.,v.x+.28);
        color+=vec3(.034,.018,.04)*max(0.,-v.x+.22)*max(0.,.66-v.y);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`}));return e.frustumCulled=!1,e.renderOrder=-1e3,e}function oe(e,i,m=null){let t=e.add("sdf",z(i,{stage:!0}));return e.replaceLucid=s=>{const a=_(s),p=z(s,{stage:!0});p.visible=t.visible;const d=e.layers.get("sdf");return d.delete(t),d.add(p),e.objects.set("sdf",p),t.removeFromParent(),t.dispose(),t=p,e.scene.add(t),a},m&&t.program?(t.lucidAnimated=!0,e.animate((s,a)=>{m.step(a),t.setChannels(m.channels)})):e.animate((s,a)=>t.lucidState.step(a)),t.program?e.fieldView=()=>({environment:"studio",programs:t.visible?[t.program]:[]}):(e.scene.add(K()),e.fieldView=()=>({environment:"studio",programs:[]})),{..._(i),lucid:!0}}export{ae as a,z as c,T as f,oe as o,J as v};
