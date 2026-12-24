import"./three.module-CwhKuCZI.js";import{V as H,a as X,m as oe,Q as ie,a9 as ce,C as ae}from"./three.core-_ihabr3U.js";const le=`
float lcSphere(vec3 p, float r) {
  return length(p) - r;
}

float lcBox(vec3 p, vec3 halfSize) {
  vec3 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0);
}

float lcTorus(vec3 p, float majorRadius, float minorRadius) {
  return length(vec2(length(p.xz) - majorRadius, p.y)) - minorRadius;
}

// Lucid cylinders and capsules are symmetric about y=0. Their h parameter
// is the half-height of the straight section, excluding the rounded ends.
float lcCylinder(vec3 p, float h, float r) {
  vec2 d = vec2(length(p.xz) - r, abs(p.y) - h);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float lcCapsule(vec3 p, float h, float r) {
  p.y = max(abs(p.y) - h, 0.0);
  return length(p) - r;
}

// Distance to the tangent plane at the radial projection. The gradient
// vanishes at the centre, where the shortest radius is exact.
float lcEllipsoid(vec3 p, vec3 radii) {
  vec3 r = max(abs(radii), vec3(1e-6));
  vec3 q = p / r;
  float k = length(q);
  return mix(-min(r.x, min(r.y, r.z)), (k - 1.0) * k / max(length(q/r),1e-20), step(1e-6,k));
}

// A pointed cone has its tip at the origin and its base at y=-h.
// Find the nearer of the two line segments of its meridian section.
float lcCone(vec3 p, float h, float r) {
  vec2 q = vec2(length(p.xz), -p.y);
  vec2 edge = vec2(r, h);
  vec2 side = q - edge * clamp(dot(q, edge) / max(dot(edge, edge), 1e-12), 0.0, 1.0);
  vec2 base = vec2(max(q.x - r, 0.0), q.y - h);
  float d = sqrt(min(dot(base, base), dot(side, side)));
  return d * (1.0-2.0*step(q.x*h,q.y*r)*step(q.y,h));
}

// A round cone is the convex hull of the balls at y=0 and y=h.
// Slider edits can put either ball wholly inside the other.
float lcRoundCone(vec3 p, float r1, float r2, float h) {
  vec2 q = vec2(length(p.xz), p.y);
  q.y*=2.*step(0.,h)-1.; h=abs(h);
  vec2 top = q - vec2(0.0, h);

  float slope = clamp((r1-r2)/max(h,1e-8),-1.,1.);
  float cosine = sqrt(max(1.0 - slope * slope, 0.0));
  float along = dot(q, vec2(-slope, cosine));
  float d=dot(q,vec2(cosine,slope))-r1;
  d=mix(d,length(top)-r2,step(h*cosine,along));
  d=mix(d,length(q)-r1,step(along,0.));
  return mix(d,min(length(q)-r1,length(top)-r2),step(h,abs(r1-r2)));
}

float lcPlane(vec3 p, vec3 n, float h) {
  float len = length(n);
  return (len < 1e-6 ? p.y : dot(p, n) / len) + h;
}

vec4 lcUnion(vec4 a, vec4 b) { return mix(a,b,step(b.x,a.x)); }
vec4 lcIntersect(vec4 a, vec4 b) { return mix(a,b,step(a.x,b.x)); }
vec4 lcSubtract(vec4 a, vec4 b) { return vec4(max(a.x, -b.x), a.yzw); }

vec4 lcSmoothUnion(vec4 a, vec4 b, float k) {
  k=max(k,1e-9);
  float t = clamp(0.5 + 0.5 * (a.x - b.x) / k, 0.0, 1.0);
  vec4 result = mix(a, b, t);
  result.x -= k * t * (1.0 - t);
  return result;
}

vec4 lcSmoothIntersect(vec4 a, vec4 b, float k) {
  k=max(k,1e-9);
  float t = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  vec4 result = mix(a, b, t);
  result.x += k * t * (1.0 - t);
  return result;
}

vec4 lcSmoothSubtract(vec4 a, vec4 b, float k) {
  // Preserve the base material inside the cut.
  return lcSmoothIntersect(a, vec4(-b.x, a.yzw), k);
}

// Match Lucid's GLSL and WGSL. Euler and quaternion rotations act on
// the sample point. For axis-angle the column-major matrix reverses the sign.
vec3 lcRotate(vec3 p, vec3 angles) {
  vec3 a = radians(angles);
  vec3 c = cos(a), s = -sin(a);
  p.xy = mat2(c.z, -s.z, s.z, c.z) * p.xy;
  p.zx = mat2(c.y, -s.y, s.y, c.y) * p.zx;
  p.yz = mat2(c.x, -s.x, s.x, c.x) * p.yz;
  return p;
}

vec3 lcAxis(vec3 p, vec3 axis, float angle) {
  float len = length(axis);
  if (len < 1e-6) return p;
  vec3 n = axis / len;
  float a = radians(angle);
  return mix(n * dot(n, p), p, cos(a)) - sin(a) * cross(n, p);
}

vec3 lcQuaternion(vec3 p, vec4 q) {
  float norm = dot(q, q);
  if (norm < 1e-12) return p;
  vec3 u = cross(q.xyz, p);
  return p + (2.0 / norm) * (cross(q.xyz, u) + q.w * u);
}

float lcHash(float x) {
  return fract(sin(x) * 43758.5453123);
}

// Preserve the Lucid lattice strides so displacements line up with the
// rig evaluator. Interpolate the four x-edges in parallel.
float lcNoise(vec3 p) {
  float cell = dot(floor(p), vec3(1.0, 57.0, 113.0));
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 ids = cell + vec4(0.0, 57.0, 113.0, 170.0);
  vec4 edges = mix(fract(sin(ids) * 43758.5453123),
                   fract(sin(ids + 1.0) * 43758.5453123), f.x);
  vec2 planes = mix(edges.xz, edges.yw, f.y);
  return mix(planes.x, planes.y, f.z);
}

float lcOctaves(vec3 p, int octaves, bool turbulence) {
  float sum = 0.0, weight = 0.5;
  for (int i = 0; i < 6; ++i) {
    if (i >= octaves) break;
    float sampleValue = lcNoise(p);
    sum += weight * (turbulence ? abs(2.0 * sampleValue - 1.0) : sampleValue);
    p *= 2.0;
    weight *= 0.5;
  }
  return sum;
}

float lcFbm(vec3 p, int octaves) { return lcOctaves(p, octaves, false); }
float lcTurbulence(vec3 p, int octaves) { return lcOctaves(p, octaves, true); }
`;function ue(t,c,n,u){function d(){throw new Error("Lucid: unsupported custom expression")}(typeof t!="string"||t.length>4096)&&d();let f;try{f=atob(t)}catch{d()}const r=f.match(/[0-9]*\.[0-9]+(?:[Ee][+-]?\d+)?|[0-9]+\.?[0-9]*(?:[Ee][+-]?\d+)?|[a-zA-Z_]\w*|\S/g)??[];r.length>256&&d();let a=0;function l(p){r[a++]!==p&&d()}function w(){const p=r[a++];if(p==="("){const j=A();return l(")"),"("+j+")"}if(p==="-")return"(-("+w()+"))";if(p==="p"){l(".");const j=r[a++];return["x","y","z"].includes(j)||d(),c+"."+j}if(p==="u_time")return n();if(p==="length")return l("("),l("p"),l(")"),"length("+c+")";if(["sin","cos","abs","sqrt","floor","fract","exp"].includes(p)){l("(");const j=A();return l(")"),p+"("+j+")"}return Number.isFinite(Number(p))||d(),u(Number(p))}function y(){let p=w();for(;r[a]==="*"||r[a]==="/";)p+=" "+r[a++]+" "+w();return p}function A(){let p=y();for(;r[a]==="+"||r[a]==="-";)p+=" "+r[a++]+" "+y();return p}l("vec4"),l("(");const F=[A()];for(let p=1;p<4;p++)l(","),F.push(A());return l(")"),a!==r.length&&d(),"vec4("+F.join(",")+")"}function b(t){throw new Error("Lucid: "+t)}function Y(t){(!Number.isFinite(t)||Math.abs(t)>1e30)&&b("expected a finite scalar");const c=String(t);return/[.e]/.test(c)?c:c+".0"}const W=["","float","vec2","vec3","vec4"],fe=new Set(["abs","floor","ceil","round","fract","sin","cos","tan","asin","acos","sqrt","exp","log","sign"]),he=new Set(["mod","pow","step","smoothstep","mix","clamp","atan"]),ee=new Map([["add","+"],["sub","-"],["mul","*"],["div","/"]]),te=new Map([["group","lcUnion"],["union","lcUnion"],["intersect","lcIntersect"],["subtract","lcSubtract"],["smoothUnion","lcSmoothUnion"],["smoothIntersect","lcSmoothIntersect"],["smoothSubtract","lcSmoothSubtract"]]);function G({code:t,width:c},n){if(c===n)return t;if(c===1&&n>1)return W[n]+"("+t+")";b("expected "+W[n]+", received "+W[c])}function me(t,c){typeof t!="string"&&b("missing expression name"),t==="lerp"&&(t="mix");const n=Math.max(...c.map(r=>r.width)),u=c.map(r=>G(r,n)),[d]=u;function f(r,a=r){(c.length<r||c.length>a)&&b("invalid argument count for "+t)}if(ee.has(t))return f(2,32),{code:"("+u.join(" "+ee.get(t)+" ")+")",width:n};if(t==="neg")return f(1),{code:"(-("+d+"))",width:n};if(t==="min"||t==="max")return f(2,32),{code:u.reduce((r,a)=>t+"("+r+","+a+")"),width:n};if(t==="hash")return f(1),{code:"lcHash("+G(c[0],1)+")",width:1};if(t==="noise"||t==="fbm"||t==="turbulence"){const r=c[0]?.width===3,a=r?1:3;f(a,t==="noise"?a:a+1);const l=r?c[0].code:"vec3("+c.slice(0,3).map(A=>G(A,1)).join(",")+")",w=c[a]?"int(clamp("+G(c[a],1)+",1.,6.))":"4";return{code:t==="noise"?"lcNoise("+l+")":(t==="fbm"?"lcFbm":"lcTurbulence")+"("+l+","+w+")",width:1}}return fe.has(t)?f(1):he.has(t)?t==="atan"?f(1,2):f(["smoothstep","mix","clamp"].includes(t)?3:2):b("unknown expression "+t),{code:t+"("+u.join(",")+")",width:n}}function de(t,c,n,u){const d=(a,...l)=>a+"("+[c,...l].join(",")+")",f=()=>u(n.r??.5),r=()=>u(n.h??1);switch(t){case"sphere":return d("lcSphere",u(n.r??1));case"box":return d("lcBox",u(n.size??[1,1,1],3));case"torus":return d("lcTorus",u(n.major??1),u(n.minor??.3));case"capsule":return d("lcCapsule",r(),u(n.r??.25));case"cylinder":return d("lcCylinder",r(),f());case"ellipsoid":return d("lcEllipsoid",u(n.radii??[1,.5,.5],3));case"plane":return d("lcPlane",u(n.normal??n.n??[0,1,0],3),u(n.h??0));case"roundCone":case"cone":return n.r1!=null||n.r2!=null?d("lcRoundCone",u(n.r1??.5),u(n.r2??0),r()):d("lcCone",r(),f());default:b("unsupported node "+String(t))}}function we(t,c={},{layers:n,isShown:u}={}){const d={},f=new Map,r=new Set,a=[],l=[];let w=0,y=0,A=0,F=!1,p=!1;function j(e,i){const k="lcV"+A++;return l.push(W[e]+" "+k+"="+i+";"),k}function R(e,i){if(Object.hasOwn(i,e))return i[e];if(e==="time")return 0;if(Object.hasOwn(t.params??{},e))return t.params[e].value;b("unknown variable "+e)}function I(e){if((typeof e!="string"||!e||e.length>256)&&b("invalid variable name"),f.has(e))return f.get(e);f.size>=192&&b("too many uniforms");const i=R(e,c),k=Array.isArray(i)?i.length:1;k!==1&&k!==3&&b("invalid uniform width for "+e);const N="lcU"+f.size,E={width:k,code:N};return a.push("uniform "+W[k]+" "+N+";"),f.set(e,E),d[N]={value:null},E}function s(e){for(const[i,{width:k,code:N}]of f){const E=R(i,e);(k===1?Number.isFinite(E):Array.isArray(E)&&E.length===k&&E.every(Number.isFinite))||b("invalid value for "+i),d[N].value=E}}function v(e,i,k=0){if((++y>16e3||k>48)&&b("expression limit exceeded"),typeof e=="number")return{code:Y(e),width:1};if(typeof e=="string")return i.get(e)??I(e);if((!e||typeof e!="object")&&b("expected a number, vector or expression"),e.type==="const")return{code:Y(e.value),width:1};const N=M=>v(M,i,k+1);if(Array.isArray(e)||e.type==="array"){const M=Array.isArray(e)?e:e.values;return(!Array.isArray(M)||M.length<1||M.length>4)&&b("invalid vector"),M.length===1?N(M[0]):{code:W[M.length]+"("+M.map(Q=>G(N(Q),1)).join(",")+")",width:M.length}}const E=e.type==="var"?e.name:e.var;return E!==void 0?i.get(E)??I(E):((!Array.isArray(e.args)||e.args.length<1||e.args.length>32)&&b("invalid expression"),me(e.type==="expr"?e.op:e.expr,e.args.map(N)))}const m="vec4(1e19,0.,0.,0.)";function x(e,i,k,N=0,E=null,M="",Q=!1){(++w>512||N>64)&&b("scene expansion limit exceeded"),(!e||typeof e.type!="string")&&b("invalid node");const T=e.type,V={...e.params,...E},O=e.transform??{};(typeof O!="object"||Object.keys(O).some(o=>!["mat4","translate","rotate","rotateQ","rotateAxis","scale"].includes(o)))&&b("unsupported transform");const S=(o,h=1)=>G(v(o,k),h),U=o=>j(3,o),J=o=>j(4,o);let K;if(O.mat4){(!Array.isArray(O.mat4)||O.mat4.length!==16)&&b("invalid matrix");const o="mat4("+O.mat4.map(h=>S(h)).join(",")+")";i=U("(inverse("+o+")*vec4("+i+",1.)).xyz")}else{if(O.translate!=null&&(i=U(i+" - "+S(O.translate,3))),O.rotateQ)i=U("lcQuaternion("+i+","+S(O.rotateQ,4)+")");else if(O.rotateAxis){const o=S(O.rotateAxis.axis??[0,1,0],3),h=S(O.rotateAxis.angle??0);i=U("lcAxis("+[i,o,h].join(",")+")")}else O.rotate&&(i=U("lcRotate("+i+","+S(O.rotate,3)+")"));if(O.scale!=null){const o=U(S(O.scale,3)),h=U("abs("+o+")");K=j(1,"min("+h+".x,min("+h+".y,"+h+".z))"),i=U(i+" * sign("+o+") / max("+h+",vec3(0.00001))")}}const D=(o=i,h=k)=>x(e.child,o,h,N+1,null,M,Q);let g;if(te.has(T)){(!Array.isArray(e.children)||!e.children.length)&&b("empty "+T);const o=T.startsWith("smooth")?","+S(e.k??V.k??.1):"",h=te.get(T),$=T==="subtract"||T==="smoothSubtract";for(const[C,P]of e.children.entries()){const B=x(P,i,k,N+1,null,M,Q||$&&C>0);if(!B&&$&&C===0)return null;B&&(g=g?J(h+"("+g+","+B+o+")"):B)}}else switch(T){case"ref":{(typeof e.id!="string"||!Object.hasOwn(t.defs??{},e.id))&&b("missing definition "+e.id),r.has(e.id)&&b("cyclic definition "+e.id);const o=new Map(k),h=Object.create(null);for(const[C,P]of Object.entries(V)){const B=v(P,k);o.set(C,{width:B.width,code:j(B.width,B.code)}),h[C]={var:C}}r.add(e.id);const $=n?.ref(M,e.id)??M;g=x(t.defs[e.id],i,o,N+1,h,$,Q),r.delete(e.id);break}case"transform":g=D();break;case"material":{if(g=D(),!g)return null;const o=V.color!=null?S(V.color,3):g+".yzw",h=S(V.emit??V.emission??0);l.push(g+".yzw="+o+"*(1.+2.*"+h+");");break}case"mirror":{const o=e.axis??"x";(typeof o!="string"||!/^[xyz]{1,3}$/.test(o))&&b("bad mirror axis");const h=U(i);for(const $ of"xyz")o.includes($)&&l.push(h+"."+$+"=abs("+i+"."+$+");");g=D(h);break}case"repeat":{F=!0;const o=U("abs("+S(e.period??[2,0,2],3)+")"),h=U("floor("+i+"/max("+o+",vec3(.00001))+.5)*step(vec3(.00001),"+o+")"),$=U(i+"-"+o+"*"+h),C=new Map(k);e.exposeId!=null&&(typeof e.exposeId!="string"&&b("bad cell id"),C.set(e.exposeId,{code:j(1,"dot("+h+",vec3(1.,157.,113.))"),width:1})),g=D($,C);break}case"radial":{const o=new Map([["x","yz"],["y","xz"],["z","xy"]]).get(e.axis??"y");o||b("bad radial axis");const h=U(i),$=i+"."+o,C=j(1,"6.28318530718/max(1.,"+S(e.count??6)+")"),P=j(1,"mod(atan("+$+".y,"+$+".x+.00000001)+.5*"+C+","+C+")-.5*"+C);l.push(h+"."+o+"=length("+$+")*vec2(cos("+P+"),sin("+P+"));"),g=D(h);break}case"select":{const o=x(e.a,i,k,N+1,null,M,Q),h=x(e.b,i,k,N+1,null,M,Q);if(!o&&!h)return null;g=J("mix("+(o??m)+","+(h??m)+",step(.5,"+S(e.cond)+"))");break}case"round":case"shell":{if(g=D(),!g)return null;const o=g+".x";T==="round"?l.push(o+" -= "+S(e.r??.05)+";"):l.push(o+"=abs("+o+") - "+S(e.thickness??.05)+";");break}case"displace":{if(p=!0,g=D(),!g)return null;const o=e.animate?"+"+I("time").code+"*.5":"",h=U(i+"*"+S(e.scale??3)+o),$="int(clamp("+S(e.octaves??4)+",1.,6.))",C=e.noiseType==="turbulence"?"lcTurbulence":"lcFbm",P=e.noiseType==="noise"?"lcNoise("+h+")":C+"("+h+","+$+")";l.push(g+".x+=("+P+"-.5)*2.*"+S(e.amount??.1)+";");break}case"customExpr":if(Q||n?.solid(M),u&&!u(M))return null;F=p=!0,g=J(ue(e.glsl,i,()=>I("time").code,Y));break;default:{if(Q||n?.solid(M),u&&!u(M))return null;T==="plane"&&(F=!0);const o=de(T,i,V,S),h=S(V.color??e.material?.color??(T==="plane"?.5:.8),3);g=J("vec4("+o+","+h+")")}}return K&&g&&l.push(g+".x="+g+".x*"+K+"+(1.-step(.00001,"+K+"))*1e6;"),g}const z=x(t.root,"p",new Map)??m;s(c);const q=[le,...a,"vec4 lucidMap(vec3 p){",...l,"return "+z+";","}"].join(`
`);return q.length>262144&&b("shader size limit exceeded"),{glsl:q,uniforms:d,update:s,count:w,unbounded:F,displaced:p,animated:f.has("time")}}const ne=[0,0,0],pe=new Set(["union","smoothUnion","subtract","intersect"]),ve=new Set(["sphere","box","ellipsoid","torus","capsule","cylinder"]),_=t=>Number.isFinite(t)&&t>0,Z=t=>Array.isArray(t)&&t.length===3&&t.every(Number.isFinite),se=t=>Z(t)&&t.every(_),L=t=>{throw new Error("SDF: "+t)};function re(t,c){const{type:n,position:u=ne,rotation:d=ne,scale:f=1,inputs:r=[],color:a="#ffffff",size:l,round:w=0,radius:y,tube:A,radii:F,height:p,k:j=.1}=t;(!Z(u)||!Z(d)||!_(f))&&L("invalid transform on "+c);const R=new X().compose(new H(...u),new ie().setFromEuler(new ce(...d)),new H().setScalar(f));if(pe.has(n))return(!Array.isArray(r)||r.length<1||n==="subtract"&&r.length<2)&&L("missing inputs on "+c),n==="smoothUnion"&&!_(j)&&L("invalid blend radius on "+c),{type:n,matrix:R,inputs:r,k:j};ve.has(n)||L("unknown type "+n),r.length&&L("primitive has inputs on "+c);const I=()=>L("invalid dimensions on "+c),s=new H;let v,m=1;switch(n){case"box":(!se(l)||!Number.isFinite(w)||w<0||w>Math.min(...l)/2)&&I(),s.fromArray(l).multiplyScalar(.5),v=[...s,w];break;case"ellipsoid":se(F)||I(),s.fromArray(F),v=[...F,Math.min(...F)],m=Math.max(...F)/v[3];break;case"sphere":_(y)||I(),s.setScalar(y),v=[y,0,0,0];break;case"torus":(!_(y)||!_(A))&&I(),s.set(y+A,A,y+A),v=[y,A,0,0];break;default:(!_(y)||!_(p))&&I(),s.set(y,p*.5+(n==="capsule"?y:0),y),v=[y,p*.5,0,0]}Z(a)||Number.isInteger(a)||typeof a=="string"||L("invalid color on "+c);const x=Z(a)?a:new ae(a).toArray();return{type:n,matrix:R,shape:v,rgb:x,extent:s,aspect:m}}function xe(t,c,[n,u,d,f]){const{x:r,y:a,z:l}=c;switch(t){case"sphere":return c.length()-n;case"ellipsoid":return(Math.hypot(r/n,a/u,l/d)-1)*f;case"box":{const w=Math.abs(r)-n+f,y=Math.abs(a)-u+f,A=Math.abs(l)-d+f;return Math.hypot(Math.max(w,0),Math.max(y,0),Math.max(A,0))+Math.min(Math.max(w,y,A),0)-f}case"torus":return Math.hypot(Math.hypot(r,l)-n,a)-u;case"capsule":return Math.hypot(r,Math.max(Math.abs(a)-u,0),l)-n;case"cylinder":{const w=Math.hypot(r,l)-n,y=Math.abs(a)-u;return Math.hypot(Math.max(w,0),Math.max(y,0))+Math.min(Math.max(w,y),0)}}}function ye(t,c,n,u){switch(t){case"union":return Math.min(c,n);case"subtract":return Math.max(c,-n);case"intersect":return Math.max(c,n);case"smoothUnion":{const d=Math.max(u-Math.abs(c-n),0);return Math.min(c,n)-d*d*.25/u}}}function ke(t){const c=t.root,n=new Map,u=new Set;let d=0,f=0;function r(s){if(u.has(s)&&L("cycle at "+s),++d>192&&L("too many expanded nodes"),(typeof s!="string"||!Object.hasOwn(t.nodes,s))&&L("missing node "+s),!n.has(s)){const e=structuredClone(t.nodes[s]);n.set(s,{spec:e,data:re(e,s)})}const v=n.get(s),{type:m,inputs:x}=v.data,z=f;f+=x?m==="smoothUnion"?1:0:4,f>224&&L("exceeded uniform budget, split into smaller meshes"),u.add(s);const q=x?.map(r);return u.delete(s),{record:v,index:z,children:q,matrix:new X,inverse:new X,bounds:new oe}}const a=r(c),l=new Float32Array(f*4),w=new H,y=new ie,A=new H;function F(s,v){const{matrix:m,children:x,bounds:z,index:q,record:{data:e}}=s;if(m.multiplyMatrices(v,e.matrix),m.decompose(w,y,A),s.scale=A.x,!x)s.inverse.copy(m).invert(),z.max.copy(e.extent),z.min.copy(e.extent).negate(),z.applyMatrix4(m),s.aspect=e.aspect,w.toArray(l,q*4),l[q*4+3]=s.scale,y.conjugate().toArray(l,q*4+4),l.set(e.shape,q*4+8),l.set(e.rgb,q*4+12);else{z.makeEmpty(),s.aspect=1;for(const i of x)F(i,m),(e.type!=="subtract"||i===x[0])&&z.union(i.bounds),s.aspect=Math.max(s.aspect,i.aspect);e.type==="smoothUnion"&&(s.k=e.k*s.scale,l[q*4]=s.k,z.expandByScalar(s.k*.25*(x.length-1)*s.aspect))}}function p({children:s,record:{data:{type:v}},index:m}){if(!s){const z=`localPoint(p, fields[${m}], fields[${m+1}])`;return`vec4(fields[${m+3}].rgb, sd_${v}(${z}, fields[${m+2}]) * fields[${m}].w)`}const x=v==="smoothUnion"?`, fields[${m}].x`:"";return s.map(p).reduce((z,q)=>`op_${v}(${z}, ${q}${x})`)}const j=new H;function R(s,v){const{children:m,record:{data:x}}=s;if(!m)return xe(x.type,j.copy(v).applyMatrix4(s.inverse),x.shape)*s.scale;let z=R(m[0],v);for(let q=1;q<m.length;q++)z=ye(x.type,z,R(m[q],v),s.k);return z}const I=new X;return F(a,I),{data:l,expression:p(a),bounds:a.bounds,distance:s=>R(a,s),toGraph(){const s=Object.fromEntries(Array.from(n,([v,m])=>[v,m.spec]));return{root:c,nodes:structuredClone(s)}},setNodes(s){const v=Object.entries(s).map(([m,x])=>{n.has(m)||L("unknown node "+m),("type"in x||"inputs"in x)&&L("topology changes require a new graph");const z=n.get(m),q={...z.spec,...structuredClone(x)};return[z,{spec:q,data:re(q,m)}]});for(const[m,x]of v)Object.assign(m,x);F(a,I)}}}export{ke as a,we as c};
