import"./three.module-B_kofrnT.js";import{p as Qt,g as Yt,h as Zt}from"./field-sample-DDuuYsxO.js";import{a as Ve,V as U,Q as xe,k as pt,a9 as Xt}from"./three.core-D198Xm33.js";const $t=2**21,ot=96,rt=new Set(["__proto__","prototype","constructor"]),ht=/^[a-zA-Z_][\w.-]*$/,es=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/,it=new Map([["true",!0],["false",!1],["nil",null]]),It=new Set(["translate","rotate","rotate-q","rotate-axis","mat4","scale"]),Tt=new Set(["union","intersect","subtract","smoothUnion","smoothSubtract","smoothIntersect","group"]),Ct=new Set(["transform","material","repeat","mirror","radial","round","shell","displace"]),Nt=new Set(["comment","notes","id","material","physics","exposeId","glsl","axis","k","count","period","thickness","octaves","noiseType","animate","amount","cond"]),ie=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),Ce=e=>ie(e)&&typeof e.type=="string"&&e.type.length>0,Re=e=>ht.test(e)&&!it.has(e),Me=e=>Re(e)?e:JSON.stringify(e),ts=e=>"  ".repeat(e),Ee=(e,t)=>":"+Me(e)+" "+t;function _t(e){let t=e?.fieldVersion===1?24e4:6e4;function s(n,f){if(f>ot||--t<0)throw Error("Lucid S-expression complexity limit exceeded");if(!(n===null||typeof n=="string"||typeof n=="boolean"||Number.isFinite(n))){if(!Array.isArray(n)&&!(ie(n)&&[Object.prototype,null].includes(Object.getPrototypeOf(n))))throw Error("Expected a finite JSON value");for(const[a,g]of Object.entries(n)){if(rt.has(a))throw Error("Invalid Lucid key "+a);s(g,f+1)}}}if(s(e,0),!Ce(e?.root))throw Error("Expected a Lucid scene with a root node")}function se(e,t,s,n="(",f=")"){if(!t.length)return n+e+f;const a=n+e,g=a+(e?" ":"")+t.join(" ")+f;if(g.length+s*2<=110&&!g.includes(`
`))return g;const x=`
`+ts(s+1);return a+x+t.join(x)+f}function Ge(e,t,s=!1){return Object.entries(e).map(([n,f])=>{const a=s&&n==="type"&&typeof f=="string"&&Re(f)?f:fe(f,t+1);return Ee(s&&n==="description"?"desc":n,a)})}function at(e,t){return typeof e=="string"&&Re(e)?e:Array.isArray(e)?se("",e.map(s=>at(s,t+1)),t,"[","]"):ie(e)&&typeof e.expr=="string"&&Re(e.expr)&&Array.isArray(e.args)&&Object.keys(e).length===2?se(e.expr,e.args.map(s=>at(s,t+1)),t):fe(e,t)}function ss(e,t){return Object.entries(e).map(([s,n])=>Ee(s==="description"?"desc":s,["surface","shade","body","args","model","type"].includes(s)?at(n,t+1):fe(n,t+1)))}function fe(e,t){if(e===null)return"nil";if(Object.is(e,-0))return"-0";if(typeof e!="object")return JSON.stringify(e);if(Array.isArray(e))return se("",e.map(n=>fe(n,t+1)),t,"[","]");const s=Object.keys(e).length;return s===1&&typeof e.var=="string"&&ht.test(e.var)?"$"+e.var:s===2&&typeof e.expr=="string"&&e.expr!=="map"&&Re(e.expr)&&Array.isArray(e.args)?se(e.expr,e.args.map(n=>fe(n,t+1)),t):se("map",Ge(e,t),t)}function Rt(e,t){return t==="params"||t==="transform"?[null,t]:t.startsWith("node.")?[null,t.slice(5)]:e==="round"&&t==="radius"?[null,"r"]:e==="displace"&&t==="freq"?[null,"scale"]:e==="displace"&&t==="strength"?[null,"amount"]:It.has(t)?["transform",t==="rotate-q"?"rotateQ":t==="rotate-axis"?"rotateAxis":t]:Nt.has(t)?[null,t]:["params",t]}function ns(e,t){const s=[];for(let[n,f]of Object.entries(e)){if(n==="rotateAxis"){if(!ie(f)||Object.keys(f).length!==2||!("axis"in f)||!("angle"in f))return null;n="rotate-axis",f=[f.axis,f.angle]}else if(n==="rotateQ")n="rotate-q";else if(!It.has(n)||n.startsWith("rotate-"))return null;s.push(Ee(n,fe(f,t)))}return s.length?s:null}function ze(e,t){if(!Ce(e))throw Error("Expected a Lucid node");const s=[],n=[];e.type==="ref"&&typeof e.id=="string"&&s.push(JSON.stringify(e.id));for(const[f,a]of Object.entries(e))if(!(f==="type"||e.type==="ref"&&f==="id"&&typeof a=="string"))if(f==="params"&&ie(a)&&Object.keys(a).length&&Object.keys(a).every(g=>Rt(e.type,g)[0]==="params"))s.push(...Ge(a,t));else if(f==="transform"&&ie(a))s.push(...ns(a,t+1)??[Ee(f,fe(a,t+1))]);else if(f==="children"&&Tt.has(e.type)&&Array.isArray(a)&&a.length)for(const g of a)n.push(ze(g,t+1));else if(f==="child"&&Ct.has(e.type)&&Ce(a))n.push(ze(a,t+1));else if(e.type==="select"&&["a","b"].includes(f)&&Ce(e.a)&&Ce(e.b))f==="a"&&n.push(ze(e.a,t+1),ze(e.b,t+1));else{let g=f;e.type==="displace"&&f==="scale"?g="freq":e.type==="round"&&f==="r"?g="radius":!Nt.has(f)&&!["transform","params"].includes(f)&&(g="node."+f),s.push(Ee(g,fe(a,t+1)))}return se(Me(e.type),[...s,...n],t)}function Ws(e){_t(e);const t=typeof e.title=="string",s=[];for(const[f,a]of Object.entries(e))if(!(f==="title"&&t))if(f==="root")s.push(se("root",[ze(a,2)],1));else if(f==="params"&&ie(a)){const g=Object.entries(a).map(([x,m])=>!ie(m)||"desc"in m?se(Me(x),[fe(m,3)],2):se(Me(x),Ge(m,2,!0),2));s.push(se(f,g,1))}else if(f==="materials"&&ie(a))s.push(se(f,Object.entries(a).map(([g,x])=>se(Me(g),ie(x)?ss(x,2):[fe(x,3)],2)),1));else if(f==="defs"&&ie(a)){const g=Object.entries(a).map(([x,m])=>se(Me(x),[ze(m,3)],2));s.push(se(f,g,1))}else["camera","rig","physics"].includes(f)&&ie(a)?s.push(se(f,Ge(a,1),1)):s.push(Ee(f,fe(a,1)));const n="(scene"+(t?" "+JSON.stringify(e.title):"")+`
  `+s.join(`
  `)+")";if(n.length>$t)throw Error("Lucid S-expression size limit exceeded");return n}function Js(e){return yt(e)}function os(e){return yt(e,null,"library")}function Ks(e){const t=new Map;return{doc:yt(e,t),tokens:t.values()}}function yt(e,t,s="scene"){if(typeof e!="string"||e.length>$t)throw Error("Expected Lucid text of at most 2 MiB");let n=0,f=0,a=36e4;function g(c){const b=e.slice(0,n).split(`
`);throw new SyntaxError("Lucid S-expression at "+b.length+":"+(b.at(-1).length+1)+" — "+c)}function x(){for(;n<e.length;)if(/\s/.test(e[n]))n++;else if(e[n]===";"){const c=e.indexOf(`
`,n);n=c<0?e.length:c+1}else break;return e[n]}function m(c){x()!==c&&g("Expected "+c),n++,c==="("||c==="["?++f>ot&&g("Nesting limit exceeded"):(c===")"||c==="]")&&f--}function k(){--a<0&&g("Token limit exceeded")}function j(){const c=n++;for(;n<e.length;){const b=e[n++];if(b==="\\")n++;else if(b==='"')try{return JSON.parse(e.slice(c,n))}catch{g("Invalid string escape")}}g("Unterminated string")}function M(){x(),k();const c=n;for(;n<e.length&&!/[\s()\[\]{}"$:;,]/.test(e[n]);)n++;return n===c&&g("Expected a symbol"),e.slice(c,n)}function A(){const c=x()==='"'?j():M();return rt.has(c)&&g("Invalid Lucid key "+c),c}function S(c,b,r){rt.has(b)&&g("Invalid Lucid key "+b),Object.hasOwn(c,b)&&g("Duplicate field "+b),c[b]=r}function C(){k();const c=x();if(c==='"')return j();if(c==="$")return n++,{var:A()};if(c==="["){m("[");const r=[];for(;x()!=="]";)r.push(C());return m("]"),r}if(c==="("){m("(");const r=A();let l;if(r==="map")l=R();else{const u=[];for(;x()!==")";)u.push(C());l={expr:r,args:u}}return m(")"),l}const b=M();if(it.has(b))return it.get(b);if(es.test(b)){const r=Number(b);if(Number.isFinite(r)||g("Non-finite number"),t){const l=Symbol();return t.set(l,{start:n-b.length,end:n,value:r}),l}return r}return(!ht.test(b)||["NaN","Infinity"].includes(b))&&g("Invalid atom "+b),b}function R(c=!1){const b={};for(;x()===":";){m(":");const r=A();S(b,c&&r==="desc"?"description":r,C())}return b}function B(c){const b=n;let r=0;for(;n<e.length;){const l=e[n];if(l==='"'){j();continue}if(n++,(l==="{"||l==="[")&&++r+f>ot&&g("Legacy JSON nesting limit exceeded"),(l==="}"||l==="]")&&--r===0){let u;try{u=JSON.parse(e.slice(b,n))}catch{g("Invalid legacy JSON")}return u.type!==c&&g("Legacy JSON node type mismatch"),u}}g("Unterminated legacy JSON")}function z(){m("(");const c=A();if(x()==="{"){const l=B(c);return m(")"),l}const b={type:c};c==="ref"&&x()!==":"&&x()!==")"&&(b.id=A());const r=[];for(;x()!==")";){if(x()==="("){r.push(z());continue}m(":");const l=A(),[u,y]=Rt(c,l);let L=C();l==="rotate-axis"&&((!Array.isArray(L)||!(L.length===4||L.length===2))&&g("Expected [axis angle] or [x y z angle]"),L={axis:L.length===2?L[0]:L.slice(0,3),angle:L.at(-1)}),u?(Object.hasOwn(b,u)||(b[u]={}),ie(b[u])||g("Expected "+u+" record"),S(b[u],y,L)):S(b,y,L)}return m(")"),Tt.has(c)?r.length&&S(b,"children",r):c==="select"&&r.length===2?(S(b,"a",r[0]),S(b,"b",r[1])):Ct.has(c)&&r.length===1?S(b,"child",r[0]):r.length&&g("Unexpected child count for "+c),b}function D(c){const b={};for(;x()==="(";){m("(");const r=A();c==="defs"?S(b,r,z()):S(b,r,x()===":"||x()===")"?R(!0):C()),m(")")}return b}if(m("("),s==="library"){M()!=="library"&&g("Expected (library ...)");const c={};for(;x()!==")";){m("(");const b=A();["structs","consts","functions","externs","materials","models"].includes(b)||g("Unknown library section "+b),S(c,b,D(b)),m(")")}return m(")"),x()!==void 0&&g("Trailing input after library"),c}M()!=="scene"&&g("Expected (scene ...)");const h={};for(x()==='"'&&(h.title=j());x()!==")";)if(x()===":")m(":"),S(h,A(),C());else{m("(");const c=A();c==="root"?S(h,c,z()):c==="params"||c==="defs"||c==="materials"?S(h,c,D(c)):["rig","physics","camera"].includes(c)?S(h,c,R()):g("Unknown scene section "+c),m(")")}if(m(")"),x()!==void 0&&g("Trailing input after scene"),t){let c=function(b,r){if(typeof b=="symbol"){const l=t.get(b);return l.pointer=r,l.value}if(b&&typeof b=="object")for(const l of Object.keys(b)){const u=l.replaceAll("~","~0").replaceAll("/","~1");b[l]=c(b[l],r+"/"+u)}return b};c(h,"")}return _t(h),h}const Ft={f32:1,vec2:2,vec3:3,vec4:4},rs={f32:"f32",vec2:"vec2f",vec3:"vec3f",vec4:"vec4f",bool:"bool"},is={f32:"float",vec2:"vec2",vec3:"vec3",vec4:"vec4",bool:"bool"},Te=e=>e===1?"f32":"vec"+e,ke=e=>Ft[e]??0,Bt=["sin","cos","tan","exp","log","sqrt","abs","floor","fract","sign","inverseSqrt"],Dt=["min","max","clamp","mix","step","smoothstep","pow","atan2"],wt=Object.freeze([...Bt,...Dt,"dot","length","distance","cross","reflect"]),xt={wgsl:{},glsl:{inverseSqrt:"inversesqrt",atan2:"atan"}},lt={add:"+",sub:"-",mul:"*",div:"/"},ct={lt:"<",gt:">",le:"<=",ge:">=",eq:"==",ne:"!="},as=new Set(["do","let","var","set","when","return"]),Fe=new Set([..."fn let var const struct return if else for while loop break continue switch case default discard true false".split(" "),..."in out inout uniform layout flat smooth sample input output filter common partition active texture buffer shared".split(" "),..."float int uint bool vec2 vec3 vec4 mat2 mat3 mat4 f32 i32 u32 vec2f vec3f vec4f highp mediump lowp precision".split(" "),..."self ref mod noise half fixed long short double unsigned enable requires diagnostic alias override select".split(" "),...Object.keys(lt),...Object.keys(ct),..."and or not neg if sum at do set when".split(" ")]),je=/^[a-zA-Z_][a-zA-Z0-9_]*$/;class ls extends Error{}const E=(e,t)=>{throw new ls((e?e+": ":"")+t)},kt=e=>e!==null&&typeof e=="object"&&!Array.isArray(e)&&typeof e.expr=="string",jt=e=>Array.isArray(e.args)?e.args:[];function Oe(e,t){Number.isFinite(e)||E("","non-finite number "+e);let s=String(Math.abs(e));return/[.e]/.test(s)?s.includes("e")&&!s.includes(".")&&(s=s.replace("e",".0e")):s+=".0",e<0||Object.is(e,-0)?"(-"+s+")":s}function dt(e,t){t!=="wgsl"&&t!=="glsl"&&E("","unknown language "+t);const s=t==="wgsl"?rs:is,n=e.structs??{},f=e.consts??{},a=new Map,g=r=>{const l=n[r];if(!l)return null;const u={};for(let y=0;y<l.length;y+=2)u[l[y]]=l[y+1];return u},x=(r,l)=>{if(s[r])return s[r];if(n[r])return r;E(l,"unknown type "+r)},m=[];for(const[r,l]of Object.entries(n)){je.test(r)||E(r,"bad struct name");const u=[];for(let y=0;y<l.length;y+=2){const[L,o]=[l[y],l[y+1]];(!je.test(L)||Fe.has(L))&&E(r,"bad field name "+L),u.push(t==="wgsl"?L+":"+x(o,r):x(o,r)+" "+L+";")}m.push(t==="wgsl"?"struct "+r+"{"+u.join(",")+"}":"struct "+r+"{"+u.join("")+"};")}const k=new Map;for(const[r,l]of Object.entries(f)){if(je.test(r)||E(r,"bad const name"),typeof l=="number")k.set(r,"f32");else if(Array.isArray(l)&&l.every(L=>typeof L=="number")&&l.length>=2&&l.length<=4)k.set(r,Te(l.length));else if(Array.isArray(l)){k.set(r,"list");continue}else E(r,"bad const value");const u=k.get(r),y=typeof l=="number"?Oe(l):s[u]+"("+l.map(L=>Oe(L)).join(",")+")";m.push(t==="wgsl"?`const m_${r}:${s[u]}=${y};`:`const ${s[u]} m_${r}=${y};`)}const j=(r,l,u)=>{const y=l.args??[];y.length%2&&E(u,"args are name type pairs");const L=[];for(let o=0;o<y.length;o+=2)(!je.test(y[o])||Fe.has(y[o]))&&E(u,"bad argument name "+y[o]),x(y[o+1],u),L.push([y[o],y[o+1]]);return x(l.type,u),{name:r,params:L,type:l.type}},M=r=>t==="wgsl"?`fn m_${r.name}(${r.params.map(([l,u])=>l+":"+x(u)).join(",")})->${x(r.type)}`:`${x(r.type)} m_${r.name}(${r.params.map(([l,u])=>x(u)+" "+l).join(",")})`;for(const[r,l]of Object.entries(e.externs??{}))a.set(r,j(r,l,"extern "+r));if(t==="glsl")for(const r of Object.keys(e.externs??{}))m.push(M(a.get(r))+";");function A(r,l){const u="function "+r;(!je.test(r)||Fe.has(r)||wt.includes(r))&&E(u,"bad function name"),a.has(r)&&E(u,"defined twice");const y=j(r,l,u);a.set(r,y);const L=new Map(y.params.map(([v,d])=>[v,{type:d,mutable:!1}])),o=[];let i=!1;S(l.body,L,o,1,y,u,()=>i=!0),i||E(u,"no (return ...)"),m.push(M(y)+`{
`+o.join(`
`)+`
}`)}function S(r,l,u,y,L,o,i){(!kt(r)||!as.has(r.expr))&&E(o,"expected a statement, got "+JSON.stringify(r)?.slice(0,60));const v=jt(r),d=" ".repeat(y),p=w=>{const[O,T]=v;(v.length!==2||typeof O!="string"||!je.test(O))&&E(o,"("+r.expr+" name value)"),(Fe.has(O)||wt.includes(O)||a.has(O)||O in f)&&E(o,"the name "+O+" is taken"),l.has(O)&&E(o,O+" is already defined (use a new name)");const q=z(T,l,o);q.type==="list"&&E(o,"a list is not a value"),l.set(O,{type:q.type,mutable:w}),u.push(d+(t==="wgsl"?`${w?"var":"let"} ${O}=${q.code};`:`${x(q.type)} ${O}=${q.code};`))};switch(r.expr){case"do":for(const w of v)S(w,l,u,y,L,o,i);return;case"let":return p(!1);case"var":return p(!0);case"set":{const[w,O]=v;(v.length!==2||typeof w!="string")&&E(o,"(set name value)");const T=w.split(".")[0];l.get(T)?.mutable||E(o,"set "+w+": "+T+" is not a (var ...)");const $=z(w,l,o),I=C(z(O,l,o),$.type,o,"set "+w);u.push(d+`${w}=${I};`);return}case"when":{const[w,...O]=v,T=z(w,l,o);T.type!=="bool"&&E(o,"(when ...) needs a bool condition");const q=[],$=new Map(l);for(const I of O)S(I,$,q,y+1,L,o,()=>{});u.push(d+`if(${T.code}){`,...q,d+"}");return}case"return":{v.length!==1&&E(o,"(return value)");const w=C(z(v[0],l,o),L.type,o,"return");u.push(d+`return ${w};`),i();return}}}function C(r,l,u,y){if(r.type===l)return r.code;if(r.type==="f32"&&ke(l)>1)return`${s[l]}(${r.code})`;E(u,`${y}: expected ${l}, got ${r.type}`)}function R(r,l,u){const y=r.split(".");let L;const o=y[0];if(l.has(o)){const i=l.get(o);if(i.value!==void 0)return y.length>1&&E(u,"a loop index has no fields"),{code:Oe(i.value),type:"f32"};L=i.type}else if(k.has(o)){if(L=k.get(o),L==="list")return{code:null,type:"list",name:o};y[0]="m_"+o}else E(u,"unknown name "+o);for(const i of y.slice(1)){const v=g(L);if(v)i in v||E(u,L+" has no field "+i),L=v[i];else if(ke(L)>1&&/^([xyzw]{1,4}|[rgba]{1,4})$/.test(i)){const d=ke(L);[...i].map(w=>"xyzw".indexOf(w)>=0?"xyzw".indexOf(w):"rgba".indexOf(w)).some(w=>w>=d)&&E(u,`${r}: no such component of ${L}`),L=Te(i.length)}else E(u,`${r}: ${L} has no part ${i}`)}return{code:y.join("."),type:L}}function B(r,l,u){let y=1;for(const L of r){const o=ke(L.type);o||E(l,`${u}: ${L.type} is not a number or vector`),o>1&&y>1&&o!==y&&E(l,`${u}: mixes vec${y} and vec${o}`),y=Math.max(y,o)}return Te(y)}function z(r,l,u){if(typeof r=="number")return{code:Oe(r),type:"f32"};if(typeof r=="boolean")return{code:String(r),type:"bool"};if(typeof r=="string")return R(r,l,u);r?.var&&E(u,"$"+r.var+": material parameters are not supported yet; use a number"),kt(r)||E(u,"not an expression: "+JSON.stringify(r)?.slice(0,60));const y=r.expr,L=jt(r);if(y==="sum"){const[d,p,w]=L;(typeof d!="string"||!je.test(d)||!Number.isInteger(p)||p<1||p>16)&&E(u,"(sum index count expression), count 1..16");const O=[];let T=null;for(let q=0;q<p;q++){const $=new Map(l);$.set(d,{type:"f32",value:q});const I=z(w,$,u);T??=I.type,I.type!==T&&E(u,"sum: terms differ in type"),O.push("("+I.code+")")}return{code:"("+O.join("+")+")",type:T}}if(y==="at"){const[d,p]=L,w=typeof d=="string"?f[d]:null,O=z(p,l,u),T=l.get(p)?.value;(!Array.isArray(w)||k.get(d)!=="list")&&E(u,"(at LIST i): LIST is a const list"),(T===void 0||O.type!=="f32")&&E(u,"(at LIST i): i is a (sum ...) index");const q=w[T];if(typeof q=="number")return{code:Oe(q),type:"f32"};if(Array.isArray(q)&&q.length>=2&&q.length<=4)return{code:s[Te(q.length)]+"("+q.map($=>Oe($)).join(",")+")",type:Te(q.length)};E(u,"at: bad list element")}const o=L.map(d=>z(d,l,u));if(o.some(d=>d.type==="list")&&E(u,y+": a list is only read by (at LIST i)"),y in lt){(o.length<2||(y==="sub"||y==="div")&&o.length!==2)&&E(u,`(${y} ...) arity`);const d=B(o,u,y);return{code:"("+o.map(p=>p.code).join(lt[y])+")",type:d}}if(y==="neg")return o.length!==1&&E(u,"(neg a)"),B(o,u,y),{code:"(-"+o[0].code+")",type:o[0].type};if(y in ct)return(o.length!==2||o.some(d=>d.type!=="f32"))&&E(u,`(${y} a b) compares two scalars`),{code:`(${o[0].code}${ct[y]}${o[1].code})`,type:"bool"};if(y==="and"||y==="or")return(o.length<2||o.some(d=>d.type!=="bool"))&&E(u,`(${y} ...) of bools`),{code:"("+o.map(d=>d.code).join(y==="and"?"&&":"||")+")",type:"bool"};if(y==="not")return(o.length!==1||o[0].type!=="bool")&&E(u,"(not bool)"),{code:"(!"+o[0].code+")",type:"bool"};if(y==="if"){(o.length!==3||o[0].type!=="bool")&&E(u,"(if bool a b)");let[d,p,w]=o;const O=p.type===w.type?p.type:B([p,w],u,"if"),T=C(p,O,u,"if"),q=C(w,O,u,"if");return{code:t==="wgsl"?`select(${q},${T},${d.code})`:`((${d.code})?(${T}):(${q}))`,type:O}}if(y in Ft&&y!=="f32"){const d=ke(y),p=o.reduce((w,O)=>w+ke(O.type),0);return(o.some(w=>!ke(w.type))||!(p===d||o.length===1&&p===1))&&E(u,`(${y} ...) needs ${d} components`),{code:`${s[y]}(${o.map(w=>w.code).join(",")})`,type:y}}if(n[y]){const d=n[y];o.length*2!==d.length&&E(u,`(${y} ...) takes ${d.length/2} values`);const p=o.map((w,O)=>C(w,d[2*O+1],u,y+"."+d[2*O]));return{code:`${y}(${p.join(",")})`,type:y}}if(Bt.includes(y))return o.length!==1&&E(u,`(${y} a)`),B(o,u,y),{code:`${xt[t][y]??y}(${o[0].code})`,type:o[0].type};if(Dt.includes(y)){const d={min:2,max:2,clamp:3,mix:3,step:2,smoothstep:3,pow:2,atan2:2}[y];o.length!==d&&E(u,`(${y} ...) takes ${d} values`);const p=B(o,u,y);return{code:`${xt[t][y]??y}(${o.map(w=>C(w,p,u,y)).join(",")})`,type:p}}if(y==="dot"||y==="distance")return(o.length!==2||o[0].type!==o[1].type)&&E(u,`(${y} a b) of one type`),{code:`${y}(${o[0].code},${o[1].code})`,type:"f32"};if(y==="length")return o.length!==1&&E(u,"(length a)"),{code:`length(${o[0].code})`,type:"f32"};if(y==="cross")return(o.length!==2||o.some(d=>d.type!=="vec3"))&&E(u,"(cross vec3 vec3)"),{code:`cross(${o[0].code},${o[1].code})`,type:"vec3"};if(y==="reflect")return(o.length!==2||o[0].type!==o[1].type)&&E(u,"(reflect i n)"),{code:`reflect(${o[0].code},${o[1].code})`,type:o[0].type};const i=a.get(y);i||E(u,"unknown function "+y),i.params.length!==o.length&&E(u,`(${y} ...) takes ${i.params.length} values`);const v=o.map((d,p)=>C(d,i.params[p][1],u,y+" "+i.params[p][0]));return{code:`m_${y}(${v.join(",")})`,type:i.type}}for(const[r,l]of Object.entries(e.functions??{}))A(r,l);const D=Object.entries(e.materials??{}).sort((r,l)=>r[1].id-l[1].id),h=new Set,c=e.contract;for(const[r,l]of D){(!Number.isInteger(l.id)||l.id<0||l.id>255||h.has(l.id))&&E("material "+r,"needs a unique :id 0..255"),h.add(l.id),c.models.includes(l.model)||E("material "+r,":model is one of "+c.models.join(", "));const u=y=>({expr:"return",args:[y]});A("surface_"+r,{args:c.surface.args,type:c.surface.type,body:{expr:"do",args:[{expr:"var",args:["s",c.surface.input]},l.surface??{expr:"do",args:[]},u("s")]}}),l.shade&&A("shade_"+r,{args:c.shade.args,type:c.shade.type,body:{expr:"do",args:[{expr:"var",args:["rgb",c.shade.input]},l.shade,u("rgb")]}})}const b=(r,l,u,y)=>{const L=j(r,{args:["id","f32",...u.args],type:u.type},r),o=u.args.filter((v,d)=>d%2===0),i=D.filter(([,v])=>l==="surface"||v.shade).map(([v,d])=>` if(id==${Oe(d.id)}){return m_${l}_${v}(${o.join(",")});}`);a.set(r,L),m.push(M(L)+`{
`+i.join(`
`)+`
 return `+y+`;
}`)};c&&(b("surface","surface",c.surface,c.surface.fallback),b("shade","shade",c.shade,c.shade.fallback));for(const[r,l]of Object.entries(e.models??{}))A(r,l);return m.join(`
`)}const cs=`
(library
 (structs
  (Ctx :fields [p vec3 loc vec3 q vec3 turn vec4 view vec3 ng vec3 sun vec3 fur f32 footprint f32 species f32 wear f32 env f32 along f32 rest vec3 bend vec4])
  (Surface :fields [albedo vec3 n vec3 spec f32 rough f32 scatter vec3 cavity f32 sheen vec3 diffuse f32 glow f32 rim vec3 emitColor vec3 emit f32 blend f32 opacity f32])
  (Light :fields [flame vec4 beacon vec4 accent vec4 control vec4 lamp f32])
  (HardTerms :fields [albedo vec3 diffuse vec3 fresnel f32 sky vec3 horizon vec3 glint vec3 key vec3 nh f32 ndl f32 fill vec3]))
 (consts
  ; Hair (docs/crumble-c-anatomy-20261215.md): inward displacement depth (also the field shader's hairRelief),
  ; the Turing wavenumber k_c (scripts/fields/turing-kc.mjs), its six fixed directions and phases, the locks.
  (HAIR_DEPTH 0.035)
  (TURING_K 7)
  (TURING_DIRS [[0.894 0.447 0] [-0.276 0.447 0.851] [-0.276 0.447 -0.851] [0.724 -0.447 0.526] [0.724 -0.447 -0.526] [0 1 0]])
  (TURING_PHASE [0.3 1.9 4.1 2.6 5.2 0.8])
  (LOCK_DEPTH 0.04)
  (LOCK_SCALE [7 1.4 7])
  ; A medusa's bell (finish jelly), in the bell's frame (metres; y the axis, the apex at 0): the gonads' ring
  ; centre and ring radius, the ring canal's radius; for the jellyfish of worlds/jellyfish.js (1.2 m bell).
  (GONAD_R 0.42)
  (GONAD_W 0.2)
  (RING_R 1.02))
 (functions
  (unit :args [p vec3] :type vec3 :body (return (mul p (inverseSqrt (max 1e-18 (dot p p))))))
  (spin :args [q vec4 v vec3] :type vec3
   :body (return (add v (mul 2 (cross q.xyz (add (cross q.xyz v) (mul q.w v)))))))
  (hash3 :args [p vec3] :type f32
   :body (do (let q (fract (mul p 0.1031)))
             (let r (add q (vec3 (dot q (add q.yzx (vec3 33.33))))))
             (return (fract (mul (add r.x r.y) r.z)))))
  (noise3 :desc "Value noise in 0..1." :args [p vec3] :type f32
   :body (do (let i (floor p)) (let f (fract p)) (let u (mul f f (sub (vec3 3) (mul 2 f))))
             (let a (mix (mix (hash3 i) (hash3 (add i (vec3 1 0 0))) u.x) (mix (hash3 (add i (vec3 0 1 0))) (hash3 (add i (vec3 1 1 0))) u.x) u.y))
             (let b (mix (mix (hash3 (add i (vec3 0 0 1))) (hash3 (add i (vec3 1 0 1))) u.x) (mix (hash3 (add i (vec3 0 1 1))) (hash3 (add i (vec3 1 1 1))) u.x) u.y))
             (return (mix a b u.z))))
  (grad3 :args [i vec3] :type vec3
   :body (do (let h (mul (hash3 i) 6.2832)) (let z (sub (mul (hash3 (add i (vec3 17.1))) 2) 1))
             (let r (sqrt (max 0 (sub 1 (mul z z))))) (return (vec3 (mul r (cos h)) (mul r (sin h)) z))))
  (corner :args [i vec3 f vec3 o vec3] :type f32 :body (return (dot (grad3 (add i o)) (sub f o))))
  (perlin3 :desc "Perlin gradient noise, about -1..1." :args [p vec3] :type f32
   :body (do (let i (floor p)) (let f (fract p))
             (let u (mul f f f (add (mul f (sub (mul f 6) (vec3 15))) (vec3 10))))
             (let x0 (mix (corner i f (vec3 0 0 0)) (corner i f (vec3 1 0 0)) u.x))
             (let x1 (mix (corner i f (vec3 0 1 0)) (corner i f (vec3 1 1 0)) u.x))
             (let x2 (mix (corner i f (vec3 0 0 1)) (corner i f (vec3 1 0 1)) u.x))
             (let x3 (mix (corner i f (vec3 0 1 1)) (corner i f (vec3 1 1 1)) u.x))
             (return (mul 1.6 (mix (mix x0 x1 u.y) (mix x2 x3 u.y) u.z)))))
  (cell :args [p vec2] :type f32
   :body (do (let u (fract (mul p.xyx 0.1031))) (let v (add u (vec3 (dot u (add u.yzx (vec3 33.33))))))
             (return (fract (mul (add v.x v.y) v.z)))))
  (scour :desc "One pass of wire wool. The two channels hold scuffed lacquer and deeper cuts. Coordinates in mm."
   :args [uv vec2 extent vec2 fw f32] :type vec2
   :body (do
     (let grid (div uv extent))
     (let h (cell (floor grid)))
     (let d (sub (fract grid) (vec2 0.5)))
     (let k (sub (fract (mul h 19.7)) 0.5))
     (let j (sub (fract (mul h 6.13)) 0.5))
     (let x (add d.x (mul 0.47 j)))
     (let slope (add (mul k 2.8) (mul x 2.9 (sub (fract (mul h 13.8)) 0.5))))
     (let y (mul extent.y (add d.y (mul 0.59 (sub h 0.5)) (mul x slope))))
     (let tail (sub 1 (smoothstep 0.065 (add 0.425 (mul k 0.22)) (abs x))))
     (let fade (mul tail (sub 1 (smoothstep 0.37 0.5 (max (abs d.y) (abs d.x))))))
     (let band (sub 1 (smoothstep 0 (add 12 (mul j 12)) (abs y))))
     (let freq (add 0.39 (mul 0.49 h) (mul x k 0.34)))
     (let fibre (mul y freq))
     (let wire (abs (sub (fract fibre) 0.5)))
     (let scale (mul freq fw))
     (let width (clamp scale 0.15 0.5))
     (let rake (fract (add (mul (floor fibre) 0.382) (mul 9 h))))
     (let strand (mul (sub 1 (smoothstep 0 width wire)) (div 0.19 width) (add 0.045 (mul 0.94 rake))))
     (let wool (mul band (mix strand 0.1 (smoothstep 0.26 0.75 scale)) (smoothstep 0.07 0.38 (fract (mul h 5.4)))))
     (let edge (max 0.84 (mul fw 1.13)))
     (let core (mul (sub 1 (smoothstep 0 edge (abs y))) (div 0.84 edge) (smoothstep 0.46 0.8 (fract (mul h 4.91)))))
     (let pressure (add 0.64 (mul 0.36 (smoothstep 0.04 0.49 (abs (sub (fract (add (mul x 4) (mul h 8))) 0.5))))))
     (return (mul (vec2 wool (mul core pressure)) fade))))
  (abrasion :desc "Crossing strokes on a rigid part. Filter in part metres and skip beyond the detail range."
   :args [q vec3 footprint f32] :type vec2
   :body (do
     (when (ge footprint 0.002) (return (vec2 0)))
     (let p (mul q 1000))
     (let fw (mul 4300 footprint))
     (let a (vec2 (dot p (vec3 0.92 -0.39 0.52)) (dot p (vec3 0.39 0.92 -0.41))))
     (let b (vec2 (dot p (vec3 -0.77 -0.64 0.73)) (dot p (vec3 0.64 -0.77 0.47))))
     (let first (scour a (vec2 164 37) fw))
     (let second (scour b (vec2 69 21) fw))
     (return (mul (max first second) (sub 1 (smoothstep 0.00045 0.002 footprint))))))
  (pigment :desc "2D value noise in 0..1 (the pattern of most finishes)." :args [p vec2] :type f32
   :body (do (let i (floor p)) (let s (fract p)) (let a (mul s s (sub (vec2 3) (mul 2 s))))
             (return (mix (mix (cell i) (cell (add i (vec2 1 0))) a.x) (mix (cell (add i (vec2 0 1))) (cell (add i (vec2 1 1))) a.x) a.y))))
  (hairWarp :desc "Value-noise warp of the hair pattern (slope <= 1.5 per cell, .3 cells/m)." :args [q vec3] :type vec3
   :body (do (let s (mul q 0.3))
             (return (sub (vec3 (noise3 s) (noise3 (add s (vec3 19.7 3.1 7.3))) (noise3 (add s (vec3 5.2 23.9 11.4)))) (vec3 0.5)))))
  (turing :desc "The Turing field T (w, -1..1) and its gradient (xyz): six plane waves at k_c, warped." :args [q vec3] :type vec4
   :body (do (let w (add q (hairWarp q)))
             (let t (sum i 6 (cos (add (mul TURING_K (dot (at TURING_DIRS i) w)) (at TURING_PHASE i)))))
             (let g (neg (sum i 6 (mul (sin (add (mul TURING_K (dot (at TURING_DIRS i) w)) (at TURING_PHASE i))) TURING_K (at TURING_DIRS i)))))
             (return (mul (vec4 (div g 6) (div t 6)) (vec4 1.6 1.6 1.6 1.6)))))
  (caustic :desc "Caustics: a moving web of bright lines on surfaces under water, 0..1 (two drifting value noises)." :args [p vec2 t f32] :type f32
   :body (do (let a (add (mul p 1.9) (vec2 (mul t 0.31) (mul t -0.23))))
             (let b (add (mul p 2.7) (vec2 (mul t -0.27) (mul t 0.19)) (vec2 5.3 1.7)))
             (let n (add (pigment a) (pigment b)))
             (return (pow (sub 1 (abs (sub n 1))) 6))))
  (gelOpacity :desc "Opacity of clear gel: Beer-Lambert over the path through it (k per metre), a floor and a Fresnel rim." :args [thick f32 k f32 floor f32 rim f32] :type f32
   :body (return (clamp (add floor (mul (sub 1 floor) (sub 1 (exp (mul (neg k) thick)))) (mul 0.45 rim)) 0 1)))
  (locks :desc "Hair locks: value noise stretched along the bone (local y)." :args [q vec3] :type f32
   :body (return (noise3 (mul q LOCK_SCALE))))
  (tone :desc "The field pass's roll-off to display levels (linear knee at .6, then 1/2.2)." :args [rgb vec3] :type vec3
   :body (do (let highlight (max (vec3 0) (sub rgb (vec3 0.6))))
             (return (pow (clamp (add (min rgb (vec3 0.6)) (mul 0.4 (sub (vec3 1) (exp (mul (neg highlight) 2.5))))) (vec3 0) (vec3 1)) (vec3 0.454545)))))
  (srgbDecode :desc "sRGB levels to linear light (scene-output.js sceneDecode)." :args [x vec3] :type vec3
   :body (do (let c (max x (vec3 0)))
             (return (mix (div c 12.92) (pow (div (add c 0.055) 1.055) (vec3 2.4)) (step (vec3 0.04045) c)))))
  (srgbEncode :desc "Linear light to sRGB levels, over 1 where the light is (scene-output.js sceneEncode)." :args [x vec3] :type vec3
   :body (do (let c (max x (vec3 0)))
             (return (mix (mul c 12.92) (sub (mul 1.055 (pow (max c (vec3 1e-9)) (vec3 0.416667))) 0.055) (step (vec3 0.0031308) c)))))
  (emitOver :desc "Emission in linear light (HDR: no roll-off, no clamp) over a toned surface in display levels."
   :args [display vec3 light vec3] :type vec3
   :body (do (when (le (max light.r (max light.g light.b)) 0) (return display))
             (return (srgbEncode (add (srgbDecode display) light)))))
  (shadeDefault :desc "The hard-surface mix of a finish with no :shade." :args [t HardTerms s Surface] :type vec3
   :body (return (add t.diffuse (add (mul t.sky t.fresnel 0.1) (mul t.key (pow t.nh 30) 0.05))))))
 (externs
  (occlusion :args [p vec3 n vec3] :type f32)
  (thickness :args [p vec3 d vec3] :type f32))
 (materials
  (plain :id 0 :model character :desc "Paint as it is.")
  (scale :id 1 :model character :desc "Soft imbricated skin: staggered ridges, not cells."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let wave (pigment (mul a 4)))
     (let uv (add (mul a (vec2 37 47)) (mul wave 2)))
     (let scallop (sin (add uv.y (mul 1.6 (cos (mul uv.x 0.5))) (mul 0.32 (sin (mul uv.x 1.5))))))
     (let grain (pigment (mul a 43)))
     (let pore (pow (add 0.5 (mul 0.5 scallop)) 4))
     (set s.n (unit (add s.n (vec3 (mul 0.065 (sin uv.x) scallop) (mul 0.06 scallop) (mul 0.065 (sub grain 0.5))))))
     (set s.albedo (mul s.albedo (sub (add 0.57 (mul 0.33 wave) (mul 0.18 grain)) (mul 0.145 pore))))
     (set s.spec (add 0.1 (mul 0.066 wave)))
     (set s.rough 51)))
  (horn :id 2 :model character :desc "Banded horn with a fine grain."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let grain (pigment (mul a (vec2 62 14))))
     (let band (add 0.5 (mul 0.5 (sin (add (mul c.loc.y 49) (mul c.loc.x 4) (mul grain 2))))))
     (set s.albedo (mul s.albedo (add 0.8 (mul 0.053 band) (mul 0.16 grain))))
     (set s.n (unit (add s.n (vec3 0.008 (mul band 0.021) 0))))
     (set s.spec 0.104)))
  (belly :id 3 :model character :desc "Soft skin; under a character light (env 4) bare skin: matte, a faint rim."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (set s.albedo (mul s.albedo (add 0.9 (mul 0.08 (pigment (mul a 19))) (mul 0.04 (pigment (mul a 51))))))
     (set s.rim (vec3 0.25))
     (when (eq c.env 4) (set s.spec 0.012) (set s.rough 14))))
  (wing :id 4 :model character :desc "A thin membrane: striae, veins and light through it."
   :surface (do (let uv c.loc.xy)
     (let face (clamp (dot c.ng c.view) 0 1))
     (let grain (pigment (mul uv (vec2 4.3 9))))
     (let stria (add (mul uv.x 40) (mul (sin (add (mul uv.y 4) grain)) 1.6)))
     (let veins (pow (add 0.5 (mul 0.5 (sin (add stria (mul 2.3 grain))))) 10))
     (let density (sub (add 0.76 (mul grain 0.33) (mul 0.13 (sin (mul stria 0.36)))) (mul veins 0.21)))
     (set s.albedo (mul s.albedo density))
     (set s.scatter (mul s.albedo (vec3 1.35 0.7 0.33) (add 0.24 (mul 0.55 face)) (add 0.55 (mul 0.55 (max c.ng.z 0)))))
     (set s.spec 0.018)))
  (flesh :id 5 :model character :desc "Wet flesh: a broad sheen." :surface (do (set s.spec 0.22) (set s.rough 65)))
  (gem :id 6 :model character :desc "A hard bright glint (eyes, gems)." :surface (do (set s.spec 0.88) (set s.rough 105)))
  (fur :id 7 :model character :desc "Short fur: grain along the body; finer on small animals (species > 0)."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let uv (mul a (if (gt c.species 0) 4.2 1)))
     (let grain (add (mul 0.7 (pigment (mul (add uv (vec2 (mul (sin (mul uv.y 11)) 0.013) 0)) (vec2 82 18)))) (mul 0.3 (pigment (mul uv 113)))))
     (set s.albedo (mul s.albedo (add 0.89 (mul 0.15 grain))))
     (set s.n (unit (add s.n (vec3 (mul 0.07 (sub grain 0.5)) 0.01 0))))
     (set s.spec 0.018)))
  (toasted :id 8 :model character :desc "Baked sugar: a gradual caramel edge, fine pores and a warm rim."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let rim (pow (sub 1 (clamp (dot c.ng c.view) 0 1)) 3))
     (let crust (add (mul 0.63 (pigment (mul a 0.72))) (mul 0.25 (pigment (mul a 2.2))) (mul 0.12 (pigment (mul a 6.1)))))
     (let grain (pigment (mul a 12.5)))
     (let pore (smoothstep 0.72 0.96 grain))
     (let toasted (smoothstep 0.46 0.82 (add crust (mul 0.065 pore) (mul 0.085 (max 0 s.n.y)))))
     (set s.albedo (mul s.albedo (mix (vec3 1 0.995 0.98) (vec3 0.79 0.292 0.076) toasted)))
     (set s.albedo (mul s.albedo (sub 1 (mul 0.18 pore))))
     (set s.scatter (mul (vec3 0.125 0.053 0.019) (add 0.28 rim) (sub 1 toasted)))
     (set s.spec (add 0.024 (mul 0.068 toasted)))))
  (hair :id 9 :model character
   :desc "Hair (Crumble, the loris, any furred character): stripes of a Turing field, locks along a combed flow fixed to the body (down and back in the rest pose, turned with each part; Perlin swirl), two Marschner-like highlights along the strands (R white, TRT tinted) and light through the hair from behind (TT), roots darker than tips, grime by rest height, tips that let the background through at grazing angles near the eye. All patterns are in the rest pose (c.q, c.rest), scaled by the body's height (c.species in env 4; 12.7 m, Crumble's, if 0). Fine strands fade with distance (c.fur, c.footprint); stripes and sheen stay."
   :surface (do
     (let size (if (gt c.species 0) c.species 12.7))
     (let k (div 12.7 size))
     (let q (mul c.q k)) (let n0 s.n)
     (let tz (turing q))
     (let stripe (add 0.5 (mul 0.5 (clamp tz.w -1 1))))
     (let gW (spin c.turn tz.xyz))
     ; the comb: down and back in the rest pose (down the limbs, back along the trunk), turned with the part
     (var comb (spin c.bend (vec3 0 -1 -0.6)))
     (set comb (sub comb (mul n0 (dot n0 comb))))
     (when (lt (dot comb comb) 1e-6) (set comb (cross n0 (vec3 1 0 0))))
     (set comb (unit comb))
     (var tang (cross n0 gW))
     (let strength (clamp (div (length tang) (mul 1.6 TURING_K)) 0 1))
     (set tang (unit (add tang (mul comb 1e-4))))
     (set tang (if (lt (dot tang comb) 0) (neg tang) tang))
     (var flow (unit (mix comb tang (mul 0.75 strength (abs (dot tang comb))))))
     (let swirl (mul 0.8 (perlin3 (mul q 0.45))))
     (set flow (unit (add (mul flow (cos swirl)) (mul (cross n0 flow) (sin swirl)))))
     (let across (cross n0 flow))
     (let sw (add q (mul 1.2 (hairWarp q)) (vec3 (mul 0.12 tz.w) 0 (mul 0.12 tz.w))))
     (let fine (noise3 (add (mul sw (vec3 18 3 18)) (vec3 4.1))))
     (let strand (smoothstep 0.2 0.8 (add (mul 0.5 (locks sw)) (mul 0.5 fine))))
     (let clump (noise3 (add (mul q (vec3 2.4 0.5 2.4)) (vec3 9.3))))
     ; locks are 1/7 (of Crumble's metres) wide: fade them where a pixel covers more than half of one
     (let detail (mul (mix 0.6 1 c.fur) (clamp (sub 1 (sub (mul c.footprint k 12) 0.5)) 0 1)))
     (let lk (locks q))
     (let e 0.05)
     (let lg (sub (vec3 (locks (add q (vec3 e 0 0))) (locks (add q (vec3 0 e 0))) (locks (add q (vec3 0 0 e)))) (vec3 lk)))
     (let lockN (mul (spin c.turn (div lg e)) LOCK_DEPTH 1.6))
     (let n (unit (sub (add n0 (mul lockN (mix 0.5 1 c.fur)) (mul across (mul (sub strand 0.5) 0.7 detail))) (mul gW (mul HAIR_DEPTH 0.12 c.fur)))))
     (set s.n n)
     ; root (0) to tip (1) within a lock: the gaps between locks are roots
     (let tip (mix 0.6 (smoothstep 0.15 0.85 strand) detail))
     ; colour: stripes, clumps, grime by rest height (more on the lower limbs), grubby specks
     (let r (mul c.rest k))
     (let dirt (add (mul 0.6 (noise3 (add (mul r 0.7) (vec3 3.1)))) (mul 0.4 (noise3 (mul r 2.3)))))
     (let low (sub 1 (smoothstep 0.5 6 r.y)))
     (let grime (clamp (sub (add (mul 0.3 dirt) (mul 0.6 low)) 0.1) 0 0.8))
     (var albedo (mul s.albedo (mul (add 0.88 (mul 0.18 stripe)) (add 0.9 (mul 0.2 clump)) (mix 1 (add 0.45 (mul 1 strand)) detail) (add 0.62 (mul 0.55 lk)))))
     (set albedo (mix albedo (mul albedo (vec3 1.5 1.3 1.1)) (mul 0.5 strand detail stripe)))
     (set albedo (mix albedo (vec3 0.105 0.08 0.055) (mul grime 0.7)))
     (set albedo (mul albedo (sub 1 (mul 0.35 (step 0.86 (hash3 (floor (mul q 7)))) grime detail))))
     (set s.albedo albedo)
     ; along the strands (Kajiya-Kay lobes shifted as Marschner's): R toward the root, white; TRT toward the tip, tinted
     (let L c.sun)
     (let H (unit (add L c.view)))
     (let t1 (unit (add flow (mul n 0.12))))
     (let t2 (unit (sub flow (mul n 0.2))))
     (let s1 (pow (sqrt (max 0 (sub 1 (mul (dot t1 H) (dot t1 H))))) 60))
     (let s2 (pow (sqrt (max 0 (sub 1 (mul (dot t2 H) (dot t2 H))))) 22))
     ; TT: light through the hair from behind, at the silhouette, more through the tips
     (let tt (mul (pow (clamp (neg (dot c.view L)) 0 1) 3) (pow (sub 1 (abs (dot n0 c.view))) 2) (add 0.4 (mul 0.6 tip))))
     (let tl (dot flow L))
     (set s.diffuse (mix (max (dot n L) 0) (div (mul (sqrt (max 0 (sub 1 (mul tl tl)))) (max 0 (add (dot n L) 0.25))) 1.25) 0.6))
     (set s.sheen (add (mul (add (mul (vec3 0.05 0.047 0.043) s1) (mul albedo 1.1 s2)) (add 0.6 (mul 0.4 stripe)) (mix 1 (add 0.6 (mul 0.8 strand)) detail)) (mul albedo 1.6 tt)))
     (set s.glow (mul (add 0.6 (mul 0.4 (smoothstep 0.2 0.9 stripe))) (add 0.6 (mul 0.4 strand))))
     (set s.cavity (mul (clamp (occlusion c.p n) 0.35 1) (add 0.6 (mul 0.4 (smoothstep 0 2.4 r.y))) (add 0.92 (mul 0.08 stripe)) (mix 0.8 1 tip)))
     (set s.spec 0)
     (set s.rough 12)
     (set s.rim (mul albedo 5))
     (set s.emitColor (mul (vec3 1 0.62 0.3) 0.5))
     ; at grazing angles near the eye the tips of the locks let what is behind through: a soft, hairy edge
     (let graze (smoothstep 0.75 0.97 (sub 1 (abs (dot c.ng c.view)))))
     (set s.opacity (sub 1 (mul 0.9 graze c.fur detail (smoothstep 0.35 0.8 (sub 1 fine)))))))
  (jelly :id 10 :model character
   :desc "A medusa's bell (Chrysaora, the compass jellyfish): clear gel whose opacity follows the path through it, a soft Fresnel rim, light scattered inside; seen through the gel, in the bell's own frame (c.q): four gonads between the radial canals (drawn a few centimetres deeper: parallax), sixteen radial canals, the ring canal, sixteen brown V marks and the brown centre; thirty-two lappets cut at the margin (c.along: the bell's profile parameter); the margin glows (emit, bioluminescence) at night in water (env 7)."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 3))
     (let thick (thickness c.p (neg c.view)))
     (let vq (spin (vec4 (neg c.turn.xyz) c.turn.w) c.view))
     (let deep (sub c.q (mul vq 0.07)))
     (let r (length (vec2 deep.x deep.z)))
     (let phi (atan2 deep.z deep.x))
     (let ang (mul (sub (fract (div (add phi 0.7854) 1.5708)) 0.5) 1.5708))
     (let w (vec2 (sub (mul r (cos ang)) GONAD_R) (mul r (sin ang))))
     (let fold (add 0.6 (mul 0.4 (sin (mul (atan2 w.y w.x) 11)))))
     (let gonad (mul (smoothstep 0.075 0.03 (abs (sub (length w) GONAD_W))) (smoothstep 0.2 0.05 w.x) fold))
     (let rs (length (vec2 c.q.x c.q.z)))
     (let ps (atan2 c.q.z c.q.x))
     (let canals (mul (smoothstep 0.93 1 (cos (mul ps 16))) (smoothstep 0.3 0.5 rs)))
     (let ring (smoothstep 0.04 0.01 (abs (sub rs RING_R))))
     (let s16 (mul (sub (fract (div ps 0.3927)) 0.5) 0.3927))
     (let vx (mul rs (cos s16)))
     (let vy (abs (mul rs (sin s16))))
     (let vee (mul (smoothstep 0.045 0.015 (abs (sub vy (mul (sub vx 0.22) 0.3)))) (smoothstep 0.2 0.28 vx) (smoothstep 0.98 0.8 vx)))
     (let brown (max (mul vee 0.85) (smoothstep 0.2 0.1 rs)))
     (let lobe (sub 0.9 (mul 0.08 (sqrt (abs (sin (mul ps 16)))))))
     (let cut (smoothstep lobe (add lobe 0.025) c.along))
     (var albedo (mix s.albedo (vec3 0.86 0.5 0.62) (mul gonad 0.8)))
     (set albedo (mix albedo (vec3 0.42 0.22 0.1) brown))
     (set albedo (add albedo (mul (vec3 0.08 0.08 0.07) (max canals ring))))
     (set s.albedo albedo)
     (var opacity (gelOpacity thick 5 0.1 rim))
     (set opacity (max opacity (max (mul 0.72 gonad) (mul 0.78 brown))))
     (set opacity (max opacity (mul 0.3 (max canals ring))))
     (set s.opacity (mul opacity (sub 1 cut)))
     (set s.scatter (mul (vec3 0.42 0.58 0.72) (add 0.3 (mul 0.7 (sub 1 (exp (mul -5 thick)))))))
     (set s.spec 0.6)
     (set s.rough 70)
     (set s.rim (vec3 0.75 0.92 1))
     (set s.emitColor (vec3 0.2 0.85 1))
     (set s.emit (add (mul 2.2 (smoothstep 0.78 0.92 c.along)) (mul 0.06 gonad)))))
  (frill :id 11 :model character
   :desc "An oral arm's frilled curtain: thin translucent gel, folds in the normal, a paler edge, light through it, a night glow on the edges of the folds."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 3))
     (let thick (thickness c.p (neg c.view)))
     (let fold (sub (pigment (vec2 (mul (add c.p.x c.p.z) 7) (mul c.p.y 2.5))) 0.5))
     (let crimp (sin (add (mul c.p.y 23) (mul fold 4))))
     (set s.n (unit (add s.n (mul (vec3 fold (mul crimp 0.35) (neg fold)) 0.5))))
     (set s.albedo (mul s.albedo (add 0.85 (mul 0.3 (add 0.5 (mul 0.5 crimp))))))
     (set s.opacity (gelOpacity thick 14 0.3 rim))
     (set s.scatter (mul s.albedo (vec3 0.55 0.5 0.48) (add 0.4 (mul 0.6 face))))
     (set s.spec 0.4)
     (set s.rough 55)
     (set s.rim (vec3 0.9 0.85 0.85))
     (set s.emitColor (vec3 0.2 0.8 1))
     (set s.emit (add 0.04 (mul 0.32 rim)))))
  (gel :id 12 :model character
   :desc "Fine clear gel (tentacles): mostly see-through, a rim, light scattered inside, a faint glow at night."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 2))
     (let thick (thickness c.p (neg c.view)))
     (let bead (add 0.5 (mul 0.5 (sin (mul (add c.p.x c.p.y c.p.z) 41)))))
     (set s.albedo (mul s.albedo (add 0.85 (mul 0.25 bead))))
     (set s.opacity (gelOpacity thick 30 0.35 rim))
     (set s.scatter (mul s.albedo 0.6))
     (set s.spec 0.35)
     (set s.rough 45)
     (set s.rim (vec3 0.9 0.8 0.75))
     (set s.emitColor (vec3 0.2 0.8 1))
     (set s.emit 0.25)))
  (scoria :id 13 :model character
   :desc "Scoria and ash in metres (Squibb's crater and cave): dark pitted rock in reddish oxidised blotches, paler ash on what faces up, pits that tilt the normal. Colour and normal only: no displacement, so the march is unchanged."
   :surface (do (let a (add c.p.xz (mul c.p.y (vec2 0.71 0.37))))
     (let blot (add (mul 0.6 (pigment (mul a 0.13))) (mul 0.4 (pigment (mul a 0.41)))))
     (let grain (pigment (mul a 3.7)))
     (let pit (smoothstep 0.7 0.92 (pigment (add (mul a 9.1) (vec2 3 1)))))
     (let red (clamp (mul 2.2 (sub blot 0.45)) 0 1))
     (let ash (mul (smoothstep 0.55 0.95 s.n.y) (smoothstep 0.35 0.7 (pigment (add (mul a 0.9) (vec2 11 7))))))
     (let tinted (mix s.albedo (mul s.albedo (vec3 1.45 0.9 0.72)) red))
     (set s.albedo (mul (mix tinted (vec3 0.15 0.14 0.13) (mul 0.6 ash)) (add 0.75 (mul 0.4 grain)) (sub 1 (mul 0.5 pit))))
     (let tilt (vec3 grain (pigment (add (mul a 3.1) (vec2 5 2))) (pigment (add (mul a 2.9) (vec2 9 4)))))
     (set s.n (unit (add s.n (mul 0.3 (sub tilt 0.5)))))))
  (eye :id 14 :model character
   :desc "A nocturnal animal's eye (the slow loris): a dark wet cornea with a sharp glint and a sky rim; behind it the tapetum lucidum sends a lamp's light back towards the lamp, so the eye shines amber when the light is near the viewer. The shine's level is the paint's emission (the caller sets it from the angle between the lamp, the eye and the viewer); the disc fades towards the eye's edge (the pupil looks at the viewer)."
   :surface (do
     (let facing (clamp (dot c.ng c.view) 0 1))
     (set s.albedo (mul s.albedo (add 0.55 (mul 0.45 (smoothstep 0.55 0.95 facing)))))
     (set s.spec 0.9)
     (set s.rough 220)
     (set s.cavity 1)
     (set s.rim (vec3 0.35 0.4 0.5))
     (set s.emitColor (vec3 1 0.52 0.12))
     (set s.glow (pow facing 6))))
  (paint :id 16 :model hard :desc "A clear coat over paint: Schlick's Fresnel reflects the sky, a sharp sun glint."
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul t.fresnel 0.5))) (mul t.fresnel t.sky 0.9) t.glint (mul t.key (pow t.nh 40) 0.08))))
  (glass :id 17 :model hard :desc "Tinted glass that mostly reflects."
   :shade (set rgb (add (mul t.albedo t.fill 0.35) (mul (mix 0.06 1 t.fresnel) t.sky (add 0.55 (div (mul 0.45 t.albedo) (max 0.001 (max t.albedo.r (max t.albedo.g t.albedo.b)))))) t.glint)))
  (chrome :id 18 :model hard :desc "Chrome: the sky in the paint's colour."
   :shade (set rgb (add (mul t.albedo (mix t.sky t.horizon 0.3) (mix 0.75 1 t.fresnel)) (mul t.albedo t.key t.ndl 0.2) (mul t.glint 1.4))))
  (rubber :id 19 :model hard :desc "Rubber: matte, a broad faint sheen."
   :shade (set rgb (add (mul t.diffuse 0.9) (mul t.sky t.fresnel 0.12) (mul t.key (pow t.nh 18) 0.03))))
  (lamp :id 20 :model hard :desc "A lamp lens; it glows by the lamps' level (Light.lamp) times its emission."
   :shade (set rgb (add (mul t.diffuse 0.5) (mul t.fresnel t.sky 0.5) t.glint)))
  (rust :id 21 :model hard
   :desc "Paint that rusts from the ground up (the rest pose's metres, c.rest: the patches stay on a moving limb; most below 1.3 m), in blotches and streaks that run down, with dark pits that also tilt the normal. A gradient, so it shows at phone size. c.wear adds to it (a unit's wear; Parkie)."
   :surface (do (let r c.rest) (let a (add r.xy (mul r.z (vec2 0.63 0.73))))
     (let blot (add (mul 0.6 (pigment (mul a 2.7))) (mul 0.4 (pigment (mul a 7.3)))))
     (let drip (pigment (vec2 (mul (add r.x r.z) 13) (mul r.y 1.1))))
     (let rust (clamp (add (mul 0.9 (smoothstep 1.4 0.1 r.y)) (mul 1.7 (sub blot 0.5)) (mul 0.6 (sub drip 0.45)) c.wear) 0 1))
     (let grain (pigment (mul a 41)))
     (let pit (mul (smoothstep 0.68 0.93 grain) rust))
     (set s.albedo (mul (mix s.albedo (mix (vec3 0.46 0.16 0.045) (vec3 0.15 0.055 0.025) (pigment (mul a 11))) rust) (sub 1 (mul 0.55 pit))))
     (set s.n (unit (add s.n (mul 0.45 rust (sub (vec3 grain (pigment (add (mul a 37) 7)) (pigment (add (mul a 29) 3))) 0.5)))))
     (set s.blend rust))
   :shade (set rgb (mix (add (mul t.diffuse (sub 1 (mul t.fresnel 0.3))) (mul t.fresnel t.sky 0.3) (mul t.glint 0.4)) (add (mul t.diffuse 0.92) (mul t.key (pow t.nh 10) 0.025)) s.blend)))
  ; ---- People (characters/person-field.js), drawn as a fleet in env 5: Drift City's walkers' materials
  ; (drift-city/src/scene.wgsl surface() case 24, parts 1-8; propPerson's 20-27), values copied, not restyled.
  ; Patterns use the part's own frame (c.q: the frame of the region's first primitive), so they do not slide over
  ; a person who walks; c.species is the night level (0 day .. 1 night; field-fleet.js fleetState); fine detail
  ; fades to its mean where a pixel is larger than it (c.footprint). Emission is added after the roll-off and
  ; scaled by the lamps' level (Light.lamp = 0.3 + 0.7 x night for people, body.js lampLevel): a finish that
  ; copies Drift's (k0 + k1 x windows) divides by it.
  (suit :id 22 :model hard
   :desc "Drift's workwear suit, upper body (case 24, part 1): quilted insulation in bands, a stitched seam, wear in the weave, mottling; a soft broad sheen."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 110)) 0 1))
     (var wv 0.5)
     (when (gt fine 0) (set wv (mix 0.5 (noise3 (mul q 55)) fine)))
     (let mo (noise3 (add (mul q 6) (vec3 3.1 7.7 1.3))))
     (let fq (clamp (sub 1.6 (mul c.footprint 120)) 0 1))
     (let groove (mix 0.225 (pow (abs (sin (mul c.rest.y 26))) 12) fq))
     (let quilt (sub 1 (mul 0.22 groove)))
     (let u (add (mul q.x 3) (mul q.z 3)))
     (let fw (max 0.002 (mul c.footprint 4.3)))
     (let seam (mul (smoothstep (add 0.0075 fw) (sub 0.0075 fw) (abs (sub (fract u) 0.5))) (clamp (div 0.0075 fw) 0 1) (step -0.15 q.y)))
     (var a (mul s.albedo quilt (add 0.82 (mul 0.26 wv)) (add 0.85 (mul 0.25 mo))))
     (set a (mix a (add (mul a 0.55) (vec3 0.03)) seam))
     (set s.albedo a)
     (set s.n (unit (add s.n (vec3 0 (mul 0.16 fq (sin (mul c.rest.y 52))) 0))))
     (set s.blend mo))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.12) (mul t.key (pow t.nh 12) (add 0.22 (mul 0.2 s.blend)) 0.12))))
  (suitLeg :id 23 :model hard
   :desc "Drift's suit on the legs (case 24, part 1): the weave and mottling, and tholin dust climbing from the boots (Drift: to 0.35 m, 0.7 m on lopers; here by the distance down the leg in the thigh's frame, c.q.y, about 0.71 m less it above the ground of a 1.7 m person)."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 110)) 0 1))
     (var wv 0.5)
     (when (gt fine 0) (set wv (mix 0.5 (noise3 (mul q 55)) fine)))
     (let mo (noise3 (add (mul q 6) (vec3 3.1 7.7 1.3))))
     (var a (mul s.albedo (add 0.82 (mul 0.26 wv)) (add 0.85 (mul 0.25 mo))))
     (let high (sub 0.71 q.y))
     (let dustH (add 0.5 (mul 0.2 mo)))
     (set a (mix a (mul (vec3 0.32 0.2 0.1) (add 0.8 (mul 0.3 wv))) (mul (smoothstep dustH 0.05 high) 0.85)))
     (set s.albedo a)
     (set s.blend mo))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.12) (mul t.key (pow t.nh 12) (add 0.22 (mul 0.2 s.blend)) 0.12))))
  (boot :id 24 :model hard
   :desc "Boots and gloves (case 24, part 2): scuffed rubber, caked with tholin at the soles (what faces down)."
   :surface (do
     (let fine (clamp (sub 2 (mul c.footprint 80)) 0 1))
     (var sc 0.5)
     (when (gt fine 0) (set sc (mix 0.5 (noise3 (mul c.q 40)) fine)))
     (let cake (clamp (add (mul 0.9 (smoothstep 0.35 -0.45 c.ng.y)) (mul 0.25 (sub sc 0.5))) 0 0.9))
     (set s.albedo (mix (mul s.albedo (add 0.8 (mul 0.5 sc))) (vec3 0.28 0.17 0.09) cake))
     (set s.blend sc))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.2) (mul t.key (pow t.nh (add 8 (mul 10 s.blend))) 0.5 0.1))))
  (visor :id 25 :model hard
   :desc "Visors and bubble helmets (case 24, part 3): black glass with the sky in it (0.3 + 0.6 Fresnel), a sharp glint, tinted by the paint (gold for gliders), the face faintly lit inside, more at night (half Drift's 0.03 + 0.18: here it is added after the tone transform; it fades to the rim as the square of n.v)."
   :surface (do
     (let night c.species)
     (set s.emitColor (vec3 1 0.7 0.45))
     ; the glow is inside the glass: full where the visor faces you, none at the rim (where the sky is)
     (let face (clamp (dot s.n c.view) 0 1))
     (set s.emit (div (mul (add 0.015 (mul 0.09 night)) face face) (add 0.3 (mul 0.7 night)))))
   :shade (do
     (let tint (div t.albedo (max 0.001 (max t.albedo.r (max t.albedo.g t.albedo.b)))))
     (set rgb (add (mul t.albedo t.fill 0.04) (mul t.sky (add 0.3 (mul 0.6 t.fresnel)) (mix (vec3 1) tint 0.7)) (mul t.glint 1.6) (mul t.key (pow t.nh 200) 0.6)))))
  (shell :id 26 :model hard
   :desc "Android shells (case 24, part 7): black lacquer, brass, porcelain or chrome; hard and polished (spec 1.3, rough 0.12), the sky in it (0.2 + 0.6 Fresnel). Fine scratches scatter its glints."
   :surface (do
     (let wear (abrasion c.q c.footprint))
     (set s.blend (max wear.x wear.y))
     (set s.albedo (mix s.albedo (vec3 0.28 0.3 0.32) (mul 0.62 s.blend))))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.5 t.fresnel))) (mul t.sky (add 0.2 (mul 0.6 t.fresnel)) (mix (vec3 1) t.albedo 0.5)) (mul (add (mul t.key (pow t.nh 60) 0.4) t.glint) (sub 1 (mul 0.7 s.blend))))))
  (mask :id 27 :model hard
   :desc "An android's masked face (the shell, part 7) with plates: a brow line over the lit slit, seams down the cheeks, a grille at the mouth and a ridge for the nose, in the head's frame (c.q, +z the face; metres of a 0.115 m head). Lines fade where a pixel is wider than them."
   :surface (do
     (let q c.q)
     (let fw (max 0.0015 c.footprint))
     (let front (smoothstep 0.02 0.07 q.z))
     (let brow (smoothstep (add 0.003 fw) 0 (abs (sub q.y 0.035))))
     (let cheek (mul (smoothstep (add 0.003 fw) 0 (abs (sub (abs q.x) 0.05))) (smoothstep 0.01 -0.01 q.y) (smoothstep -0.09 -0.06 q.y)))
     (let grilleBox (mul (smoothstep 0.034 0.028 (abs q.x)) (smoothstep -0.085 -0.08 q.y) (smoothstep -0.045 -0.05 q.y)))
     (let grille (mul grilleBox (smoothstep 0.35 0.7 (abs (sin (mul q.y 520)))) (clamp (div 0.004 fw) 0 1)))
     (let lines (mul front (max (max brow cheek) grille) (clamp (div 0.006 fw) 0 1)))
     (set s.albedo (mul s.albedo (sub 1 (mul 0.6 lines))))
     (let ridge (mul front (smoothstep 0.012 0 (abs q.x)) (smoothstep 0.03 0.0 q.y) (smoothstep -0.05 -0.03 q.y)))
     (set s.n (unit (add s.n (mul (spin c.turn (vec3 (mul (sign q.x) 0.35 ridge) (mul 0.5 brow front) 0)) 1)))))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.5 t.fresnel))) (mul t.sky (add 0.2 (mul 0.6 t.fresnel)) (mix (vec3 1) t.albedo 0.5)) (mul t.key (pow t.nh 60) 0.4) t.glint)))
  (band :id 28 :model hard
   :desc "Retroreflective bands (case 24, part 1: albedo 0.6, 0.62, 0.58): they flare where they face the viewer, 0.9 x pow(n.v, 4) x (0.04 + 0.35 x night), in (0.9, 0.95, 0.85)."
   :surface (do
     (let night c.species)
     (let face (clamp (dot c.ng c.view) 0 1))
     (set s.emitColor (vec3 0.9 0.95 0.85))
     (set s.emit (div (mul 0.9 (pow face 4) (add 0.04 (mul 0.35 night))) (add 0.3 (mul 0.7 night))))))
  (cape :id 29 :model hard
   :desc "A glider's wing-cape (case 24, part 5): neon cloth (the paint, Drift's neon x 0.6), light through it from behind (0.45), a glow of its own (0.05 + 0.4 x night), a sheen at grazing angles."
   :surface (do
     (let night c.species)
     (set s.emit (div (add 0.05 (mul 0.4 night)) (mul 0.6 (add 0.3 (mul 0.7 night)))))
     (set s.n (unit (add s.n (mul 0.12 (sub (vec3 (noise3 (mul c.p 7)) 0.5 (noise3 (add (mul c.p 7) (vec3 5.1)))) (vec3 0.5)))))))
   :shade (set rgb (add (mul t.diffuse 0.9) (mul t.albedo t.key (max 0 (neg t.ndl)) 0.45) (mul t.albedo (add t.key t.fill) 0.4 (pow (div (max 0 (sub t.fresnel 0.04)) 0.96) 0.6)))))
  (fitting :id 30 :model hard
   :desc "Packs, belts and fittings (case 24, parts 4 and 10). Wire wool dulls the enamel. A cut shows blue-green primer and sometimes bright metal."
   :surface (do
     (let wear (abrasion c.q c.footprint))
     (let lacquer (mul s.albedo (add 0.8 (mul 0.3 (noise3 (add (mul c.q 7) (vec3 2.3)))))))
     (let scourTint (mix lacquer (vec3 0.48 0.34 0.245) (mul 0.78 wear.x)))
     (let groove (mix (vec3 0.016 0.185 0.19) (vec3 0.55 0.56 0.58) (smoothstep 0.73 0.97 wear.y)))
     (set s.albedo (mix scourTint groove wear.y))
     (set s.blend (max wear.x wear.y)))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.4 t.fresnel))) (mul t.fresnel t.sky (add 0.5 (mul 0.4 s.blend))) (mul t.key (pow t.nh (sub 18 (mul 7 s.blend))) (sub 0.15 (mul 0.082 s.blend))) (mul t.glint (sub 0.5 (mul 0.42 s.blend))))))
  (cloth :id 31 :model hard
   :desc "Wool and cotton (propPerson case 20: albedo x 0.78 + 0.34 wool noise, a tweed fleck 0.05; spec 0.06): matte with a fabric sheen at grazing angles (the key and fill along the rim)."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 90)) 0 1))
     (var wool 0.5)
     (when (gt fine 0) (set wool (mix 0.5 (noise3 (mul q 38)) fine)))
     (let fleck (mul (step 0.93 (hash3 (floor (mul q 180)))) (clamp (sub 2 (mul c.footprint 400)) 0 1)))
     (set s.albedo (add (mul s.albedo (add 0.78 (mul 0.34 wool))) (mul (vec3 0.05) fleck))))
   :shade (set rgb (add (mul t.diffuse 0.97) (mul t.albedo (add t.key t.fill) 0.35 (pow (div (max 0 (sub t.fresnel 0.04)) 0.96) 0.6)) (mul t.key (pow t.nh 8) 0.012)))))
 (models
  (shadeCharacter :desc "Envs 0-4: the dragon worlds' fire and gem light (0-3) and a character under the world's sun, sky and a lantern (4)."
   :args [c Ctx s Surface L Light] :type vec3
   :body (do
     (let env c.env) (let n s.n) (let albedo s.albedo) (let p c.p) (let view c.view)
     (let rim (pow (sub 1 (clamp (dot c.ng view) 0 1)) 3))
     (let yaw L.control.z)
     (let day (if (eq env 1) 0 1))
     (let localSun (vec3 (add (mul 0.77 (cos yaw)) (mul 0.67 (sin yaw))) 0.43 (sub (mul 0.77 (sin yaw)) (mul 0.67 (cos yaw)))))
     (let key (unit (if (eq env 2) localSun (mix (vec3 0.55 0.85 0.55) (vec3 -0.6 0.88 0.67) day))))
     (let sun (unit (vec3 -0.79 0.45 -0.57)))
     (let sky (mix (vec3 0.29 0.19 0.147) (vec3 0.41 0.55 0.8) (add (mul n.y 0.5) 0.5)))
     (let warm (vec3 1 0.445 0.16))
     (let diffuse (max 0 (dot key n)))
     (let bounce (max 0 (dot sun n)))
     (let occ (if (eq env 1) (add 0.32 (mul 0.68 (smoothstep 0.02 1.32 p.y))) 1))
     (let front (mix (vec3 0.49 0.72 1.12) (vec3 1.18 1.01 0.82) day))
     (let base (mul albedo (add (mul sky (mix 0.39 0.61 day)) (mul diffuse front) (mul warm bounce 2.12))))
     (let glint (mul s.spec (pow (max 0 (dot (unit (add view key)) n)) s.rough)))
     (let border (mul (add 0.011 (mul 0.64 rim)) (add 0.18 (mul 1.55 bounce))))
     (var rgb (mul occ (add base s.scatter (mul front glint) (mul warm border) (mul (vec3 0.26 0.52 0.95) rim diffuse 0.33))))
     (when (eq env 2)
       (let ambient (mix (vec3 0.26 0.24 0.216) (vec3 0.59 0.77 1) (add 0.5 (mul 0.5 n.y))))
       (let foot (if (eq c.species 2) 1 (add 0.37 (mul 0.63 (smoothstep 0 (if (eq c.species 1) 0.16 1.2) p.y)))))
       (let skyGloss (mul (vec3 0.13 0.2 0.29) rim (add 0.4 (mul 0.6 (max n.y 0)))))
       (set rgb (mul foot (add (mul albedo (add ambient (mul (vec3 1.08 1 0.83) diffuse))) (mul s.scatter 0.6) skyGloss glint))))
     (when (eq env 3)
       ; warm backlight and cool sky fill in the clearing, in each fox's own frame
       (let toLight (unit (vec3 (add (mul -0.32 (cos yaw)) (mul 0.85 (sin yaw))) 0.48 (sub (mul -0.32 (sin yaw)) (mul 0.85 (cos yaw))))))
       (let fill (mix (vec3 0.35 0.3 0.29) (vec3 0.6 0.68 0.78) (add 0.5 (mul 0.5 n.y))))
       (let sunlit (max 0 (dot n toLight)))
       (let edgeLight (mul (vec3 1 0.62 0.23) rim (add 0.09 (mul 0.78 sunlit))))
       (let gleam (add (mul 0.82 s.spec (pow (max 0 (dot (unit (add view toLight)) n)) s.rough)) (mul 0.54 glint)))
       (let shadow (add 0.34 (mul 0.66 (smoothstep 0 0.165 p.y))))
       (set rgb (mul shadow (add (mul albedo (add fill (mul (vec3 0.9 0.67 0.39) sunlit))) edgeLight (vec3 gleam) s.scatter))))
     (when (eq env 4)
       ; wrapped diffuse with a warm band where light enters the fur, a back-lit halo, field AO, a lantern
       (let sunDir c.sun)
       (let keyLight L.accent.xyz)
       (let skyLight (mul (mix (vec3 0.3 0.28 0.26) (vec3 0.56 0.66 0.86) (add 0.5 (mul 0.5 n.y))) L.accent.w))
       (let ndl (dot n sunDir))
       (let wrapped (max 0 (div (add ndl 0.45) 1.45)))
       (let enter (mul (vec3 1 0.6 0.4) (max 0 (sub wrapped (max ndl 0)))))
       (let halo (mul rim (add (mul skyLight 0.55) (mul keyLight 0.9 (pow (max 0 (dot (neg view) sunDir)) 2))) s.rim))
       (let gloss (mul s.spec (pow (max 0 (dot (unit (add view sunDir)) n)) s.rough) keyLight))
       (let toLamp (sub L.flame.xyz p))
       (let lampFall (div L.flame.w (add 1 (mul 0.09 (dot toLamp toLamp)))))
       (let lamp (mul (vec3 1 0.6 0.28) lampFall (add 0.25 (mul 0.75 (max 0 (div (add (dot n (unit toLamp)) 0.3) 1.3))))))
       (let direct (if (ge s.diffuse 0) (add s.diffuse (mul 0.3 enter)) (add (max ndl 0) (mul 0.55 enter))))
       (set rgb (add (mul s.cavity (add (mul albedo (add skyLight (mul keyLight direct) lamp)) halo (mul s.sheen keyLight))) gloss))
       (set rgb (add rgb (mul (if (lt s.emitColor.x 0) albedo s.emitColor) s.emit s.glow))))
     (when (eq env 6)
       ; a cave (worlds/placed.js fieldLight, field-actors.js caveState; docs/squibb-chamber-20261215.md): daylight
       ; comes in by the opening only. L.accent: the opening's centre on the ground (xyz) and its radius (w);
       ; L.control.z, w: the sun's azimuth and the sine of its elevation, all in the field's own frame (y up).
       ; The sun lights a point when the ray to it leaves by the opening; the sky by the share of it the opening
       ; covers; under them a faint warm bounce. The flame and the beacon (the lava) below add their light.
       (let opening L.accent.xyz)
       (let mouth L.accent.w)
       (let depth (max 0 (sub opening.y p.y)))
       (let rise L.control.w)
       (let level (sqrt (max 0 (sub 1 (mul rise rise)))))
       (let toSun (vec3 (mul level (sin L.control.z)) rise (mul level (cos L.control.z))))
       (let daylight (smoothstep -0.06 0.1 rise))
       (let across (length (sub (vec2 p.x p.z) (vec2 opening.x opening.z))))
       (let skyShare (mul (sub 1 (div depth (sqrt (add (mul depth depth) (mul mouth mouth))))) (smoothstep (mul 2.5 mouth) mouth across)))
       (let reach (div depth (max rise 0.02)))
       (let exit (length (sub (add (vec2 p.x p.z) (mul (vec2 toSun.x toSun.z) reach)) (vec2 opening.x opening.z))))
       (let sunSeen (if (gt depth 0) (smoothstep mouth (mul 0.85 mouth) exit) 1))
       (let skyLight (mul (vec3 0.33 0.42 0.58) skyShare (add 0.55 (mul 0.45 n.y))))
       (let sunLight (mul (vec3 1.18 1.01 0.82) sunSeen (max 0 (dot n toSun))))
       (let warmth (mul (vec3 0.05 0.032 0.024) (add 0.6 (mul 0.4 (max n.y 0)))))
       (set rgb (mul albedo (add warmth (mul daylight (add skyLight sunLight))))))
     (when (eq env 7)
       ; a body in water (field-water.js; c.sun, the world's sun in the actor's frame): L.flame.xyz the water's
       ; extinction per metre, L.flame.w the surface's height; L.accent the sun's light (rgb) and the sky's (w);
       ; L.beacon.w the time (s) for caustics; c.species the night level (the glow). The sun and sky fall off
       ; with the water above the point (Beer-Lambert); gel takes a wrapped diffuse, light through it from
       ; behind, its scatter and a rim of the sky; the colour comes back premultiplied by s.opacity.
       (let under (max 0 (sub L.flame.w p.y)))
       (let dim (exp (mul (neg L.flame.xyz) under)))
       (let sunDir c.sun)
       (let keyLight (mul L.accent.xyz dim))
       (let skyLight (mul (mix (vec3 0.16 0.26 0.27) (vec3 0.36 0.52 0.56) (add 0.5 (mul 0.5 n.y))) L.accent.w dim))
       (let ndl (dot n sunDir))
       (let wrap (max 0 (div (add ndl 0.6) 1.6)))
       (let through (pow (max 0 (dot (neg view) sunDir)) 3))
       (let caust (mul (caustic (vec2 p.x p.z) L.beacon.w) (smoothstep 0 0.3 under) (max 0 ndl)))
       (let lit (add skyLight (mul keyLight (add wrap (mul 1.6 caust)))))
       (let inner (mul s.scatter (add skyLight (mul keyLight (add (mul 0.6 wrap) (mul 1.4 through))))))
       (let gloss (mul s.spec (pow (max 0 (dot (unit (add view sunDir)) n)) s.rough) keyLight))
       (let sheen (mul rim (add skyLight (mul keyLight 0.3)) s.rim))
       (let glow (mul s.emitColor s.emit c.species))
       (set rgb (add (mul (add (mul albedo lit) inner) s.opacity) gloss sheen glow)))
     (when (and (ne env 4) (ne env 7))
       (set rgb (add rgb (mul albedo s.emit)))
       ; a cave light's own colours (env 6; field-actors.js caveState; a Drift room's two lamps, titan-rooms.js):
       ; L.control.y packs the beacon's and the flame's r g b at 4 bits each, beacon 4096 + flame; 0 for none
       (let packed (if (eq env 6) L.control.y 0))
       (let hiB (floor (div packed 4096)))
       (let loF (sub packed (mul hiB 4096)))
       (let bR (floor (div hiB 256)))
       (let bG (floor (div (sub hiB (mul bR 256)) 16)))
       (let ownGem (div (vec3 bR bG (sub hiB (add (mul bR 256) (mul bG 16)))) 15))
       (let fR (floor (div loF 256)))
       (let fG (floor (div (sub loF (mul fR 256)) 16)))
       (let ownFire (div (vec3 fR fG (sub loF (add (mul fR 256) (mul fG 16)))) 15))
       (let toFire (sub L.flame.xyz p))
       (let heat (div L.flame.w (add 0.2 (dot toFire toFire))))
       (let fire (if (gt loF 0.5) ownFire (vec3 1 0.23 0.026)))
       (set rgb (add rgb (mul fire heat (add albedo 0.12) (add 0.29 (mul 0.71 (max 0 (dot n (unit toFire))))))))
       (let toGem (sub L.beacon.xyz p))
       ; the beacon's colour: L.accent (the gem's), or in a cave (env 6, where L.accent is the opening) the lava's or
       ; the light's own
       (let gem (if (eq env 6) (if (gt hiB 0.5) ownGem (vec3 1 0.42 0.12)) L.accent.xyz))
       (set rgb (add rgb (div (mul gem L.beacon.w (add 0.018 albedo) (max 0 (dot n (unit toGem)))) (add 0.16 (dot toGem toGem))))))
     (return rgb)))
  (shadeHard :desc "Env 5: hard surfaces (vehicles, Parkie) under the world's sun and sky (world frame), then the finish's own mix (:shade); its emission is added after the roll-off (surfaceColor)."
   :args [c Ctx s Surface L Light id f32] :type vec3
   :body (do
     (let n s.n) (let v c.view) (let albedo s.albedo)
     (let sun c.sun) (let key L.accent.xyz) (let amb L.accent.w) (let zenith L.flame.xyz)
     (let horizon (mix zenith (mul (vec3 0.86 0.88 0.9) amb) 0.55))
     (let r (reflect (neg v) n))
     (let ground (add (mul (vec3 0.05 0.05 0.052) amb) (mul key 0.02)))
     (let sky (if (lt r.y -0.02) ground (mix horizon zenith (smoothstep 0 0.6 r.y))))
     (let face (clamp (dot n v) 0 1))
     (let fresnel (add 0.04 (mul 0.96 (pow (sub 1 face) 5))))
     (let ndl (max (dot n sun) 0))
     (let fill (mul (mix (vec3 0.36 0.34 0.31) (vec3 0.62 0.7 0.82) (add 0.5 (mul 0.5 n.y))) amb))
     ; the car's own shade underneath (actor metres, ground at y=0)
     (let under (add 0.45 (mul 0.55 (smoothstep 0.05 0.55 c.p.y))))
     (let diffuse (mul albedo (add (mul key ndl) (mul fill under))))
     (let hv (unit (add v sun)))
     (let nh (max (dot n hv) 0))
     (let glint (mul key (pow nh 420) 6 (step 0 ndl)))
     (return (shade id (HardTerms albedo diffuse fresnel sky horizon glint key nh ndl fill) s))))
  (surfaceColor :desc "The whole surface: the finish (by id) on the paint, the lighting model of the env, the roll-off; rgb premultiplied by the opacity (w)."
   :args [c Ctx paint vec4 id f32 L Light] :type vec4
   :body (do
     (let s (surface id c (Surface (max paint.xyz (vec3 0)) c.ng 0.055 30 (vec3 0) 1 (vec3 0) -1 1 (vec3 1) (vec3 -1) paint.w 0 1)))
     ; a hard surface's lamps (L.lamp: the emitter's radiance, emissive.js) are light, not paint: after the roll-off,
     ; in the finish's emission colour (emitColor; below 0: the albedo)
     (when (eq c.env 5) (return (vec4 (emitOver (tone (shadeHard c s L id)) (mul (if (lt s.emitColor.x 0) s.albedo s.emitColor) s.emit L.lamp)) 1)))
     (when (eq c.env 7) (return (vec4 (tone (shadeCharacter c s L)) s.opacity)))
     (return (vec4 (mul (tone (shadeCharacter c s L)) s.opacity) s.opacity))))))
`,ds=Object.freeze({models:["character","hard"],surface:{args:["c","Ctx","s0","Surface"],type:"Surface",input:"s0",fallback:"s0"},shade:{args:["t","HardTerms","s","Surface"],type:"vec3",input:"t.diffuse",fallback:"m_shadeDefault(t,s)"}});function us(e){return{structs:Object.fromEntries(Object.entries(e.structs??{}).map(([t,s])=>[t,s.fields])),consts:e.consts??{},functions:e.functions??{},externs:e.externs??{},materials:e.materials??{},models:e.models??{},contract:ds}}const fs=Object.freeze(us(os(cs)));let we=fs,gt=0;const Be=new Map,Qs=()=>gt;function Ys(e){const t=e+gt;let s=Be.get(t);if(!s){for(const n of Be.keys())n.startsWith(e)&&Be.delete(n);Be.set(t,s=dt(we,e))}return s}const Vt=e=>Object.entries(we.materials).filter(([,t])=>t.model===e).sort((t,s)=>t[1].id-s[1].id).map(([t])=>t),ms=e=>Object.hasOwn(we.materials,e)?we.materials[e].id:-1;function ps(e){if(!e||typeof e!="object")return[];const t={...we,materials:{...we.materials}},s=[];for(const[n,f]of Object.entries(e)){const a=t.materials[n],g=f.model??a?.model??"character";let x=f.id??a?.id;if(x===void 0){const k=new Set(Object.values(t.materials).map(j=>j.id));for(x=g==="hard"?16:0;k.has(x);)x++;if(g==="character"&&x>15)throw Error("No free character finish id for "+n)}const m={...f,id:x,model:g};a&&JSON.stringify(a)===JSON.stringify(m)||(t.materials[n]=m,s.push(n))}return s.length&&(dt(t,"wgsl"),dt(t,"glsl"),we=Object.freeze(t),gt++),s}function hs(e){const t={};for(const s of e)Object.hasOwn(we.materials,s)&&(t[s]=we.materials[s]);return t}function ys(e){const t=new Set,s=(n,f=0)=>{if(!(!n||typeof n!="object"||f>96)){if(Array.isArray(n))return n.forEach(a=>s(a,f+1));typeof n.finish=="string"&&t.add(n.finish);for(const[a,g]of Object.entries(n))a!=="materials"&&s(g,f+1)}};return s(e.root),s(e.defs),t}function Zs(e){if(e?.fieldVersion!==1)return e;const t=e.materials??{},s=[...ys(e)].filter(n=>!Object.hasOwn(t,n));return s.length?{...e,materials:{...hs(s),...t}}:e}const Gt=new Map,Xs=(e,t)=>Gt.set(e,t),gs=e=>Gt.get(e?.meridianWorld)??null;function Pt(e){if(!e?.root?.type)throw Error("Expected a Lucid document with a root node");let t=e.fieldVersion===1?24e4:48e3;function s(n,f){if(--t<0||f>100)throw Error("Lucid document exceeds the complexity limit");if(typeof n=="number"&&!Number.isFinite(n))throw Error("Expected a finite Lucid number");if(n&&typeof n=="object")for(const[a,g]of Object.entries(n)){if(a==="__proto__"||a==="constructor"||a==="prototype")throw Error("Invalid Lucid key");s(g,f+1)}}s(e,0)}const K=e=>String(e).replaceAll("~","~0").replaceAll("/","~1"),te=e=>Object.entries(e??{});function en(e){Pt(e);const t=structuredClone(e),s=t.fieldVersion===1,n=new Map,f=[],a=new Map,g=new Map;function x(h,c,b,r,l){if(n.has(h))return n.get(h);const u={id:h,kind:c,op:b,name:r,data:l,inputs:[],outputs:[]};return n.set(h,u),u}function m(h,c,b,r="value"){if(!h||!c)return;const l={from:h.id,to:c.id,port:b,kind:r};f.push(l),h.outputs.push(l),c.inputs.push(l)}function k(h,c,b,r,l){const u=x(h,c,b,r,l);return a.set(r,u),u}function j(h,c,b,r,l=null){if(Array.isArray(h)){h.forEach((L,o)=>j(L,c+"/"+o,b,r+"["+o+"]",l));return}const u=typeof h=="string"?h:h?.var??(h?.type==="var"?h.name:null);if(typeof u=="string"){u==="time"&&!a.has(u)&&k("@time","Clock","time","time",null),m(l?.get(u)??a.get(u),b,r);return}if(!h||typeof h!="object")return;const y=h.expr??h.op;if(typeof y=="string"&&Array.isArray(h.args)){const L=!n.has(c),o=x(c,"Expression",y,y,h);L&&h.args.forEach((i,v)=>j(i,c+"/args/"+v,o,"args["+v+"]",l)),m(o,b,r)}else for(const[L,o]of te(h))j(o,c+"/"+K(L),b,r+"."+L,l)}for(const[h,c]of te(t.params))c?.value!==void 0&&k("/params/"+K(h),"Parameter",c.type??"scalar",h,c);if(s)for(const[h,c]of te(t.channels))k("/channels/"+K(h),"Channel",Array.isArray(c)?"vector":"scalar",h,c);const M=t.rig??{};for(const[h,c]of te(M.derived))k("/rig/derived/"+K(h),"Rig","derive",h,c);for(const[h,c]of te(M.derived)){const b=a.get(h);typeof c?.expr=="string"&&Array.isArray(c.args)?(b.op=c.expr,c.args.forEach((r,l)=>j(r,b.id+"/args/"+l,b,"args["+l+"]"))):c?.expr?j(c.expr,b.id+"/expr",b,"expr"):c?.value!==void 0&&j(c.value,b.id+"/value",b,"value")}for(const h of["animation","phase"])for(const[c,b]of te(M[h])){const r="/rig/"+h+"/"+K(c),l=x(r,"Rig",h,c,b);j(b.driver,r+"/driver",l,"driver");const u=b.followers?"followers":"coupling";for(const[y,L]of te(b[u])){const o=k(r+"/"+u+"/"+K(y),"Rig",L.waveform??"sin",c+"_"+y,L);m(l,o,"phase driver");for(const i of["phase","amplitude","offset"])j(L[i],o.id+"/"+i,o,i)}}for(const[h,c]of te(M.chains))for(const[b,r]of(c.joints??[]).entries()){const l=k("/rig/chains/"+K(h)+"/joints/"+b,"Rig","joint",h+"_joint"+b,r);j(c.bend,"/rig/chains/"+K(h)+"/bend",l,"bend")}for(const h of["bounds","constraints","conserved"])for(const[c,b]of te(M[h])){const r=x("/rig/"+h+"/"+K(c),"Constraint",b.type??h,c,b);if(b.type==="coupled")m(a.get(b.driver),r,"driver"),m(r,a.get(b.follower),"limit","constraint");else if(h==="conserved"){for(const l of b.params??[])m(a.get(l),r,l);m(r,a.get(b.adjust),"adjust","constraint")}else m(a.get(c),r,"value")}const A=t.physics;function S(h,c,b){const r=k(h,"Physics","body","phys_"+b,c);g.set(b,r);for(const[l,u]of te(t.params))u?.physics?.body===b&&u.physics.property==="position"&&m(r,a.get(l),"position","simulation");return m(a.get("restitution"),r,"restitution"),r}if(A?.enabled){for(const[h,c]of(A.bodies??[]).entries())S("/physics/bodies/"+h,c,c.name??"body_"+h);for(const h of["position","distance"]){const c=h+"Constraints";for(const[b,r]of(A[c]??[]).entries()){const l=x("/physics/"+c+"/"+b,"Constraint",h,h==="position"?r.body+" · "+(r.axis??"y"):r.bodyA+" ↔ "+r.bodyB,r);if(h==="position")m(a.get(r.rigTarget),l,"rigTarget"),m(l,g.get(r.body),"target","constraint");else for(const u of["bodyA","bodyB"]){const y=g.get(r[u]);m(y,l,u,"simulation"),m(l,y,"distance","constraint")}}}}const C=[],R=new Map;function B(h,c){if(!(!h||typeof h!="object")){if(h.type==="ref"&&h.params&&typeof h.id=="string"){R.has(h.id)||R.set(h.id,new Map);const b=R.get(h.id);for(const r of Object.keys(h.params)){const l=x("@input/"+K(h.id)+"/"+K(r),"Binding","input",h.id+"."+r,s?{definition:h.id,argument:r}:null);b.has(r)||m(a.get(r),l,"default"),b.set(r,l);const u=x("@argument"+c+"/"+K(r),"Binding","argument",r,h.params[r]);m(u,l,c,"binding")}}Array.isArray(h.children)&&h.children.forEach((b,r)=>B(b,c+"/children/"+r));for(const b of["child","a","b"])h[b]&&B(h[b],c+"/"+b)}}B(t.root,"/root");for(const[h,c]of te(t.defs))B(c,"/defs/"+K(h));function z(h,c,b=new Map,r){if(!h?.type||typeof h.type!="string")throw Error("Expected a Lucid field at "+c);const l=x(c,r?"Definition":"Field",h.type,r??(h.type==="ref"?"ref · "+h.id:h.id??h.type),h);if(h.type==="ref"&&C.push(l),A?.enabled&&!A.bodies&&h.physics){const u=S(c+"/physics",h.physics,h.id??"body_"+g.size);j(h.params?.r,c+"/params/r",u,"radius",b)}for(const[u,y]of te(h).sort(([L],[o])=>L.localeCompare(o))){const L=c+"/"+K(u);if(u==="children")y.forEach((o,i)=>m(z(o,L+"/"+i,b),l,"children["+i+"]","field"));else if(u==="child"||h.type==="select"&&(u==="a"||u==="b")){let o=b;h.type==="repeat"&&h.exposeId&&(o=new Map(b),o.set(h.exposeId,x(c+"/exposeId","Binding","cell",h.exposeId,h.exposeId))),m(z(y,L,o),l,u,"field")}else if(u==="params"&&h.type==="ref")for(const[o,i]of te(y)){const v=n.get("@argument"+c+"/"+K(o));v&&(j(i,L+"/"+K(o),v,"value",b),m(v,l,"params."+o,"binding"))}else if(s&&u==="material"&&y&&typeof y=="object")for(const[o,i]of te(y))o!=="finish"&&j(i,L+"/"+K(o),l,"material."+o,b);else["type","id","axis","comment","notes","glsl","physics","exposeId","noiseType"].includes(u)||j(y,L,l,u,b)}return(h.animate===!0||h.type==="customExpr"&&/\bu_time\b/.test(atob(h.glsl)))&&j("time",c,l,"time"),l}const D=z(t.root,"/root");for(const[h,c]of te(t.defs)){const b=R.get(h)??new Map,r=z(c,"/defs/"+K(h),b,h);if(!s)for(const[l,u]of b)c.params&&Object.hasOwn(c.params,l)&&m(u,r,"params."+l,"binding")}for(const h of C)m(n.get("/defs/"+K(h.data.id)),h,"definition","definition");return{document:t,root:D.id,nodes:n,edges:f}}const X=(e,t=-1/0,s=1/0)=>{if(!Number.isFinite(e)||e<t||e>s)throw Error("Invalid Lucid physics value");return e};function qe(e){if(!Array.isArray(e)||e.length!==3||!e.every(Number.isFinite))throw Error("Expected a Lucid physics vector");return e}const Ke=(e,t)=>Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2]);function bs(e,t){const s=[];function n(a){return Array.isArray(a)?a.map(n):a?.var?t[a.var]:a}function f(a,g){if(!(!a||typeof a!="object")){if(g>128)throw Error("Lucid physics tree too deep");a.physics&&s.push({name:a.id||"body_"+s.length,pos:n(a.transform?.translate),radius:n(a.params?.r)??.5,radiusVar:a.params?.r?.var,mass:a.physics.type==="static"?0:a.physics.mass,restitution:a.physics.restitution}),a.child&&f(a.child,g+1);for(const x of a.children??[])f(x,g+1)}}return f(e,0),s}function vs(e,t){const s=e.physics,n=X(s.dt??1/60,.001,1),f=X(s.iterations??4,1,100);if(!Number.isInteger(f))throw Error("Expected whole Lucid iteration count");const a=X(s.damping??.99,0,1),g=qe(s.gravity??[0,-9.8,0]),x=s.bounds??{},m=[x.minX??-1/0,X(s.groundY??-2),x.minZ??-1/0],k=[x.maxX??1/0,1/0,x.maxZ??1/0];for(const i of[0,2])m[i]!==-1/0&&X(m[i]),k[i]!==1/0&&X(k[i],m[i]);const j=new Map,M=new Map,A=s.bodies??bs(e.root,t);if(!Array.isArray(A)||A.length>128)throw Error("Invalid Lucid body count");const S=A.map((i,v)=>{const d=i.name??"body_"+v;if(typeof d!="string"||j.has(d))throw Error("Invalid or duplicate Lucid body "+d);const p=X(i.mass??1,0),O={point:qe(i.pos??[0,0,0]).slice(),correction:[0,0,0],velocity:qe(i.velocity??[0,0,0]).slice(),name:d,w:p===0?0:X(1/p),radius:X(i.radius??.3,0),radiusVar:i.radiusVar,bounce:X(i.restitution??.7,0,1)};return j.set(d,O),O}),C=S.map(i=>i.bounce),R=C.reduce((i,v)=>i+v,0)/Math.max(1,S.length);function B(i){X(i,0,1);for(const[v,d]of S.entries()){const p=C[v];i<R?d.bounce=p*i/R:i>R?d.bounce=p+(1-p)*(i-R)/(1-R):d.bounce=p}}t.restitution!==void 0&&B(t.restitution);function z(i){if(!j.has(i))throw Error("Unknown Lucid physics body "+i);return j.get(i)}for(const[i,v]of Object.entries(e.params??{})){if(v?.physics?.property!=="position")continue;const d=z(v.physics.body);M.set(i,d),d.point.splice(0,3,...qe(t[i]))}const D=i=>X(i,0)/(n*n),h=(s.distanceConstraints??[]).map(i=>{const v=z(i.bodyA),d=z(i.bodyB);return{a:v,b:d,length:X(i.length??Ke(v.point,d.point),0),alpha:D(i.compliance??0)}}),c=(s.positionConstraints??[]).map(i=>{const v=z(i.body),d=["x","y","z"].indexOf(i.axis??"y");if(d<0)throw Error("Invalid Lucid target axis");const p=X([i.baseX,i.baseY,i.baseZ][d]??v.point[d]);return{body:v,axis:d,base:p,driver:i.rigTarget,alpha:D(i.compliance??.01)}});if(h.length+c.length>1024)throw Error("Too many Lucid constraints");const b=new Map;for(const i of c){if(!i.driver||i.axis===1)continue;const v=i.driver+":"+i.axis;let d=b.get(v);d||b.set(v,d={min:-1/0,max:1/0}),d.min=Math.max(d.min,m[i.axis]+i.body.radius-i.base),d.max=Math.min(d.max,k[i.axis]-i.body.radius-i.base),i.range=d}const r=S.filter(i=>c.some(v=>v.body===i&&v.axis===1&&v.driver));for(const i of r)i.pin=[0,2].filter(v=>!c.some(d=>d.body===i&&d.axis===v)),i.origin=i.point.slice();function l(i,v){const d=i.w+v.w;if(!d)return;const p=Ke(i.point,v.point),w=i.radius+v.radius-p;if(w<=0)return;let O=0;for(let q=0;q<3;q++){const $=p?(v.point[q]-i.point[q])/p:+(q===0);O+=$*(i.velocity[q]-v.velocity[q])}const T=Math.max(0,O)*(1+Math.min(i.bounce,v.bounce))/d;for(let q=0;q<3;q++){const $=p?(v.point[q]-i.point[q])/p:+(q===0);i.point[q]-=$*w*(i.w/d),v.point[q]+=$*w*(v.w/d),i.velocity[q]-=$*T*i.w,v.velocity[q]+=$*T*v.w}}function u(i){const v=Array.isArray(t.gravity)?t.gravity:g;for(const d of S)if(d.w)for(let p=0;p<3;p++)d.correction[p]=0,d.velocity[p]+=v[p]*n,d.point[p]+=d.velocity[p]*n,d.velocity[p]*=a;for(const d of c){d.lambda=0;let p=d.driver?X(i[d.driver]):0;d.range&&(p=Math.min(d.range.max,Math.max(d.range.min,p))),d.target=d.base+p}for(const d of h)d.lambda=0;for(let d=0;d<f;d++){for(const p of c){const{body:w,axis:O,target:T,alpha:q}=p;if(!w.w)continue;const $=(T-w.point[O]-q*p.lambda)/(w.w+q);p.lambda+=$,w.correction[O]+=$*w.w,w.point[O]+=$*w.w}for(const p of h){const{a:w,b:O,length:T,alpha:q}=p,$=Ke(w.point,O.point);if($<1e-6||!(w.w+O.w))continue;const I=($-T-q*p.lambda)/(w.w+O.w+q);p.lambda+=I;const _=I/$;for(let P=0;P<3;P++){const V=(O.point[P]-w.point[P])*_;w.correction[P]+=w.w*V,O.correction[P]-=O.w*V,w.point[P]+=w.w*V,O.point[P]-=O.w*V}}for(const p of r)for(const w of p.pin)p.point[w]=p.origin[w],p.velocity[w]=0,p.correction[w]=0;for(const p of S)if(p.w)for(let w=0;w<3;w++){const O=m[w]+p.radius,T=k[w]-p.radius;p.point[w]<O?(p.point[w]=O,p.velocity[w]<0&&(p.velocity[w]*=-p.bounce),w===1&&Math.abs(p.velocity[w])<.1&&(p.velocity[w]=0)):p.point[w]>T&&(p.point[w]=T,p.velocity[w]>0&&(p.velocity[w]*=-p.bounce))}for(let p=0;p<S.length;p++)for(let w=p+1;w<S.length;w++)l(S[p],S[w])}for(const d of S)for(let p=0;p<3;p++)d.velocity[p]+=d.correction[p]/n}function y(i,v){const d=M.get(i);d&&(d.point.splice(0,3,...qe(v)),d.velocity.fill(0));for(const p of S)p.radiusVar===i&&(p.radius=X(v,0));i==="restitution"&&B(v)}function L(i){for(const v of S)i["phys_"+v.name]=v.point;for(const[v,d]of M)i[v]=d.point}function o(i,v){const d=z(i);qe(v);for(let p=0;p<3;p++)d.velocity[p]+=v[p]*d.w}return{dt:n,advance:u,publish:L,edit:y,impulse:o}}const Ut=2*Math.PI,He=e=>e-Math.floor(e),Ne=(e,t,s)=>e+(t-e)*s,We=(e,t=0,s=1)=>Math.max(t,Math.min(e,s)),Ht=(e,t)=>+(t>=e);function Pe(e,t,s){if(e===t)return Ht(e,s);const n=We((s-e)/(t-e));return n*n*(3-2*n)}const ut=e=>He(Math.sin(e)*43758.5453123);function Wt(e,t=0,s=0){const n=Math.floor(e)+57*Math.floor(t)+113*Math.floor(s),[f,a,g]=[e,t,s].map(k=>Pe(0,1,He(k))),x=k=>Ne(ut(k),ut(k+1),f),m=k=>Ne(x(k),x(k+57),a);return Ne(m(n),m(n+113),g)}function Ot(e,t,s=0,n=0,f=4){let a=0;for(let g=0;g<We(Math.floor(f),0,6);g++){const x=2**g,m=Wt(t*x,s*x,n*x);a+=(e?Math.abs(m*2-1):m)*.5/x}return a}const Ue={add:(...e)=>e.reduce((t,s)=>t+s,0),sub:(e,t=0)=>e-t,mul:(...e)=>e.reduce((t,s)=>t*s,1),div:(e,t)=>t===0?0:e/t,mod:(e,t)=>t===0?0:e-t*Math.floor(e/t),neg:e=>-e,atan:(e,t)=>t===void 0?Math.atan(e):Math.atan2(e,t),sqrt:e=>Math.sqrt(Math.max(0,e)),step:Ht,smoothstep:Pe,fract:He,mix:Ne,lerp:Ne,hash:ut,noise:Wt,clamp:We,fbm:(...e)=>Ot(!1,...e),turbulence:(...e)=>Ot(!0,...e)};for(const e of["min","max","abs","sin","cos","tan","asin","acos","log","exp","pow","floor","ceil","round"])Ue[e]=Math[e];function ge(e,t){if(!Number.isFinite(e))throw Error("Invalid Lucid scalar "+t);return e}function Qe(e,t){return Array.isArray(e)&&e.length===3?e.map(s=>ge(s,t)):ge(e,t)}function ve(e,t,s,n=0){if(n>64)throw Error("Lucid expression too deep");if(typeof e=="number")return()=>e;const f=typeof e=="string"?e:e?.var??(e?.type==="var"?e.name:null);if(f)return s?.(f),()=>ge(t[f],f);if(e&&typeof e.expr=="object")return ve(e.expr,t,s,n+1);if(e?.value!==void 0)return ve(e.value,t,s,n+1);const a=e?.expr??e?.op;if(!Object.hasOwn(Ue,a)||!Array.isArray(e.args)||e.args.length>128)throw Error("Invalid Lucid rig operator "+a);const g=e.args.map(x=>ve(x,t,s,n+1));return()=>ge(Ue[a](...g.map(x=>x())),a)}function ws(e,t,s){const n=He(t/Ut);switch(e){case"step":return Pe(0,.3,n)-Pe(.5,.8,n);case"linear":return s;case"triangle":return 1-4*Math.abs(n-.5);case"cos":return Math.cos(t);case"sin":return Math.sin(t);default:throw Error("Unsupported Lucid waveform "+e)}}function xs(e){const t=/^when (\w+) > ([\d.]+), (\w+)\.max = ([\d.]+) - \((\w+) - ([\d.]+)\) \* ([\d.]+)$/.exec(e.rule);if(!t||t[1]!==e.driver||t[5]!==e.driver||t[3]!==e.follower)return;const[s,n,f,a]=[t[2],t[4],t[6],t[7]].map(g=>ge(Number(g),"coupling"));return g=>{const x=ge(g[e.driver],e.driver);x>s&&(g[e.follower]=Math.min(g[e.follower],n-(x-f)*a))}}function ks(e,t,s){const n=[],f=[],a=new Set,g=new Set;function x(m){if(g.has(m)||!Object.hasOwn(e.derived??{},m))return;if(a.has(m)||a.size>=128)throw Error("Cyclic or too deep Lucid derivation "+m);a.add(m);const k=ve(e.derived[m],t,x);a.delete(m),g.add(m),n.push(()=>{t[m]=k()})}for(const[m,k]of Object.entries({...e.bounds,...e.constraints}))if(k.type==="coupled"){const j=xs(k);j&&n.push(()=>j(t))}else f.push(()=>{const j=t[m];(j<k.min||j>k.max)&&s.push({param:m,value:j,severity:k.severity??"warning",reason:k.reason})});for(const m of Object.keys(e.derived??{}))x(m);for(const[m,k]of Object.entries({...e.animation,...e.phase})){const j=ve(k.driver,t),M=Object.entries(k.followers??k.coupling??{}).map(([A,S])=>{const C=ve(S.phase??0,t),R=ve(S.amplitude??1,t),B=ve(S.offset??0,t);return z=>{t[m+"_"+A]=ge(B()+R()*ws(S.waveform??"sin",z+Ut*C(),z),A)}});n.push(()=>{const A=j();for(const S of M)S(A)})}for(const[m,k]of Object.entries(e.chains??{})){const{maxBend:j=1/0,taper:M=1}=k.constraints??{},A=k.bend===void 0?null:ve(k.bend,t);for(const[S]of(k.joints??[]).entries()){const C=m+"_joint"+S;n.push(()=>{const R=ge((A?A():t[C]??0)*M**S,C);t[C]=We(R,-j,j),R!==t[C]&&s.push({param:C,value:R,severity:"clamped"})})}}for(const[m,k]of Object.entries(e.conserved??{})){const j=k.params??[],M=k.target??1;j.length<2||n.push(()=>{const A=j.includes(k.adjust)?k.adjust:null,S=j.reduce((C,R)=>R===A?C:C*ge(t[R],R),1);A&&S!==0?t[A]=ge(M/S,m):k.warn&&Math.abs(S-M)>(k.tolerance??0)*(Math.abs(M)||1)&&s.push({param:m,value:S,severity:"warning"})})}return()=>{s.length=0;for(const m of n)m();for(const m of f)m()}}function js(e){const t=e.rig??{},s=new Map(Object.entries(t.derived??{}));for(const[a,g]of Object.entries({...t.animation,...t.phase}))for(const[x,m]of Object.entries(g.followers??g.coupling??{}))s.set(a+"_"+x,[g.driver,m.phase,m.amplitude,m.offset]);for(const[a,g]of Object.entries(t.chains??{}))if(g.bend!==void 0)for(const[x]of(g.joints??[]).entries())s.set(a+"_joint"+x,g.bend);const n=new Set;function f(a,g=0){if(g>256)throw Error("Lucid tree too deep");return typeof a=="string"?a==="time"?!0:s.has(a)&&f(s.get(a),g+1):!a||typeof a!="object"||n.has(a)?!1:(n.add(a),a.animate===!0||a.type==="customExpr"||a.type==="ref"&&Object.hasOwn(e.defs??{},a.id)&&f(e.defs[a.id],g+1)?!0:Object.values(a).some(x=>f(x,g+1)))}return f(e.root)}function Os(e,t={}){const s=Object.create(null),n=Object.create(null),f=[],a=Object.create(null);for(const[z,D]of Object.entries(e.params??{}))D?.value!==void 0&&(a[z]=Qe(D.value,z));function g(z,D){if(!Object.hasOwn(a,z)||Array.isArray(a[z])!==Array.isArray(D))throw Error("Invalid Lucid parameter "+z);return Qe(D,z)}for(const[z,D]of Object.entries(t))a[z]=g(z,D);const x=ks(e.rig??{},s,f),m=!!e.physics?.enabled||js(e);let k,j,M;function A(z){Object.assign(s,n),s.time=z,k?.publish(s),x()}function S(){j=M=0;for(const[z,D]of Object.entries(a))n[z]=Qe(D,z);return k=e.physics?.enabled?vs(e,n):null,A(0),s}function C(z,D){const h=g(z,D);return k?.edit(z,h),n[z]=h,A(j),s}function R(z){if(!Number.isFinite(z)||z<0)throw Error("Invalid Lucid timestep");if(j+=z,k){const D=k.dt;for(M+=Math.min(256*D,z);M+1e-10>=D;)M-=D,A(j-M),k.advance(s)}return A(j),s}function B(z,D){if(!k)throw Error("No Lucid physics scene");k.impulse(z,D)}return S(),{params:n,values:s,violations:f,step:R,set:C,reset:S,impulse:B,animated:m}}const ft=Object.freeze(Ue);function Le(e,t){let s;for(const n of t)n?.sources&&(s?s!==n.sources&&(s=[...new Set([...s,...n.sources])]):s=n.sources);return s&&(e.sources=s),e}function Ls(e,t){if(Array.isArray(t)){if(e.length===t.length&&Object.is(e.value[0],t[0])&&Object.is(e.value[1],t[1])&&Object.is(e.value[2],t[2]))return!1;if(e.length=t.length,t.length===3){const s=e.vector??=[0,0,0];s[0]=t[0],s[1]=t[1],s[2]=t[2],e.value=s}else e.value=t}else{if(e.length===-1&&Object.is(e.value,t))return!1;e.length=-1,e.value=t}return!0}function Ss(e){const t=new Map,s=[],n=[];let f=0,a=!0;function g(k){let j=t.get(k);if(!j){const M={name:k,stamp:0,length:-2,value:0,vector:null};s.push(M),j=()=>M.value,j.sources=[M],t.set(k,j)}return j}function x(k,j,M){const A=Le({run:j,stamp:0},k);if(!A.sources){j();return}n.push(A),M&&(M.sources=[A])}function m(){const k=a;f++;let j=k;for(const M of s)Ls(M,e[M.name])&&(M.stamp=f,j=!0);if(!j)return!1;a=!0;for(const M of n){if(!k){const A=M.sources;let S=0;for(;S<A.length&&A[S].stamp!==f;)S++;if(S===A.length)continue}M.run(),M.stamp=f}return a=!1,!0}return{channel:g,schedule:x,update:m}}const As=new Ve,De=new U,Ye=new U,Lt=new U;function qs(e,t,s,n){let f=Math.sqrt(Math.max(0,1-t*t));return f>1e-4?De.set((1-t*t)/f,-t*s/f,-t*n/f):(f=Math.sqrt(Math.max(1e-12,1-n*n)),De.set(-n*t/f,-n*s/f,(1-n*n)/f)),Ye.set(t,s,n),Lt.crossVectors(De,Ye),e.setFromRotationMatrix(As.makeBasis(De,Ye,Lt))}const mt=e=>e.type==="ellipsoid"||e.type==="taper"||e.type==="box"||e.type==="torus"||e.type==="cone"||e.type==="bell",Jt=new xe,Ms=new U;function zs(e){for(const t of e)for(const s of t.shapes){const n=s.rest??=new Float32Array(8),f=mt(s);(f?s.center:Ms).toArray(n,0),n[3]=s.soft?0:1,(f?s.quat:Jt).toArray(n,4)}}const Ze=new xe,Xe=new xe,ye=new xe,Es=new U;function et(e,t,s,n){const f=e.rest;return Xe.fromArray(f,4),Ze.copy(mt(e)?e.quat:Jt),s.copy(t),mt(e)&&s.sub(e.center),s.applyQuaternion(ye.copy(Ze).invert()).applyQuaternion(Xe),s.x+=f[0],s.y+=f[1],s.z+=f[2],n.copy(Ze).multiply(Xe.invert())}const $s=.25,tt=new xe,Is=new xe;function tn(e,t,s,n,f=Es,a=null){const g=e.shapes;if(et(g[0],t,f,n),e.op==="smoothUnion"&&g.length>1){const m=e.k*$s;let k=0,j=!1;for(let M=0;M<g.length;M++){const A=g[M];if(!A.rest[3])continue;const S=Qt(A,t);if(!j){et(A,t,f,n),k=S,j=!0;continue}const C=k-S,R=m>0?Math.min(1,Math.max(0,.5+.5*C/Math.max(m,1e-12))):C>0?1:0;if(R>0){et(A,t,s,ye),f.lerp(s,R);const z=n.x*ye.x+n.y*ye.y+n.z*ye.z+n.w*ye.w<0?-1:1;n.set(n.x+(z*ye.x-n.x)*R,n.y+(z*ye.y-n.y)*R,n.z+(z*ye.z-n.z)*R,n.w+(z*ye.w-n.w)*R)}const B=Math.max(0,m-Math.abs(C));k=Math.min(k,S)-.25*B*B/Math.max(1e-12,m)}n.normalize()}a?.copy(n);const x=g[0].rest;tt.fromArray(x,4),s.set(f.x-x[0],f.y-x[1],f.z-x[2]).applyQuaternion(Is.copy(tt).invert()),n.multiply(tt)}const Ts=Math.PI/180,St=new U(0,1,0),H=e=>{if(!Number.isFinite(e)||Math.abs(e)>1e9)throw Error("Expected a finite field value");return e},ne=e=>Math.max(1e-5,Math.abs(H(e))),W=(e,t)=>Array.isArray(t)&&t.length===3?e.set(H(t[0]),H(t[1]),H(t[2])):e.setScalar(H(t));function At(e){const t=()=>e;return t.constant=!0,t}const _e=(e,t)=>Array.isArray(e)?e[t]:e,Cs=(e,t)=>0+e+t,Ns=(e,t)=>e*t;function st(e,t,s){const n=[0,0,0];return()=>{const f=t(),a=s();if(!Array.isArray(f)&&!Array.isArray(a))return H(e(f,a));for(let g=0;g<3;g++)n[g]=H(e(_e(f,g),_e(a,g)));return n}}function _s(e,t,s){const n=ft.mix,f=[0,0,0];return()=>{const a=e(),g=t(),x=s();if(!Array.isArray(a)&&!Array.isArray(g)&&!Array.isArray(x))return H(n(a,g,x));for(let m=0;m<3;m++)f[m]=H(n(_e(a,m),_e(g,m),_e(x,m)));return f}}const Rs=new Set(["sphere","box","ellipsoid","taper","capsule","torus","roundCone","cone","cylinder","membrane","sweep","bell"]),nt=new Set(["smoothUnion","subtract","smoothSubtract","intersect","smoothIntersect"]),Fs=Object.freeze(Vt("character")),Bs=Object.freeze(Vt("hard")),sn=Object.freeze([...Fs,...Bs]),qt=ms;function Mt(e,t=[]){const s=new pt;return{op:e,shapes:t,k:0,bounds:s,min:s.min,max:s.max,margin:0,boundsVersion:0,offset:0,version:0,dirty:!1}}const Ds=new pt,zt=new U;function Et(e){const t=e.bounds.makeEmpty();e.boundsVersion++;const s=e.op==="smoothUnion"?e.k*Yt(e.shapes.length):0;e.margin=.002+s;let n=!0;const f=e.op==="subtract"||e.op==="smoothSubtract";for(const a of e.shapes){if(s>0&&a.type==="ellipsoid"){const{size:g,bounds:x}=a,m=Math.min(g.x,g.y,g.z);x.getSize(zt).multiplyScalar(.5/m).subScalar(1).clampScalar(0,1/0).multiplyScalar(s),t.union(Ds.copy(x).expandByVector(zt))}else(!f||a===e.shapes[0])&&t.union(a.bounds);a.a||(n=!1)}e.strokeSlack=n?0:null,t.expandByScalar(e.margin)}function Vs(e){const t={id:"",children:[]},s=new Map;let n=null;function f(m,k){const j=m+"/"+String(k).replaceAll("~","~0").replaceAll("/","~1");if(!s.has(j)){const M=m===""?t:s.get(m),A={id:j,name:k,children:[],visible:!0,effectiveVisible:!0,cutterOnly:!0};s.set(j,A),M.children.push(A)}return j}function a(m){for(;m&&s.get(m).cutterOnly;)s.get(m).cutterOnly=!1,m=m.slice(0,m.lastIndexOf("/"))}function g(){const m=new Set;function k(j,M,A){const S=M&&j.visible,C=A||j.id===n;j.effectiveVisible=S&&(C||n.startsWith(j.id+"/")),S&&C&&m.add(j.id);for(const R of j.children)k(R,S,C)}n===null&&m.add(t.id);for(const j of t.children)k(j,!0,n===null);return e?.(j=>m.has(j)),!0}function x(m){let k=!1;for(const[j,M]of m){const A=s.get(j);!A||A.visible===!!M||(A.visible=!!M,k=!0)}return k&&g()}return{ref:f,solid:a,layerTree:t.children,setLayerVisibility:x,setLayerVisible(m,k){return x([[m,k]])},get soloLayer(){return n},setLayerSolo(m){return m===n||m!==null&&s.get(m)?.cutterOnly!==!1?!1:(n=m,g())}}}function Gs(e,{samples:t,onLayerChange:s}={}){if(Pt(e),e.fieldVersion!==1)throw Error("Expected Lucid fieldVersion 1");e.materials&&ps(e.materials);const n={...Os(e).values,...e.channels},f=Object.assign(Object.create(null),n),a=[],g=[],x=new Set,{channel:m,schedule:k,update:j}=Ss(f),M=Vs(y);function A(o){o.dirty||(o.dirty=!0,g.push(o))}let S=0,C=19e4;const R=(o=1)=>{if(C-=o,C<0)throw Error("Field expansion budget exceeded")};function B(o,i){if(R(),typeof o=="number")return At(H(o));if(Array.isArray(o)){if(o.length!==3)throw Error("Field vectors have three components");if(o.every(_=>typeof _=="number"))return R(3),At(o.map(H));const $=o.map(_=>B(_,i)),I=[0,0,0];return Le(()=>{for(let _=0;_<3;_++)I[_]=H($[_]());return I},$)}const v=typeof o=="string"?o:o?.var??(o?.type==="var"?o.name:null);if(v){if(i.has(v))return i.get(v);if(!Object.hasOwn(f,v))throw Error("Unknown field variable "+v);return m(v)}const d=o?.expr??o?.op;if(!Object.hasOwn(ft,d)||!Array.isArray(o.args)||!o.args.length||o.args.length>32)throw Error("Invalid field expression "+d);const p=ft[d],w=o.args.map($=>B($,i));if(w.length===2){if(d==="add")return Le(st(Cs,w[0],w[1]),w);if(d==="mul")return Le(st(Ns,w[0],w[1]),w);if(d==="sub")return Le(st(p,w[0],w[1]),w)}if(w.length===3&&(d==="mix"||d==="lerp"))return Le(_s(w[0],w[1],w[2]),w);const O=[],T=[],q=[0,0,0];return Le(()=>{let $=!1;for(let I=0;I<w.length;I++){const _=O[I]=w[I]();Array.isArray(_)&&($=!0)}if(!$)return H(p(...O));for(let I=0;I<3;I++){for(let _=0;_<w.length;_++)T[_]=Array.isArray(O[_])?O[_][I]:O[_];q[I]=H(p(...T))}return q},w)}function z(o,i,v,d){if(!i&&!d)return o;if(i?.rotateAxis||i?.rotateQ||i?.mat4)throw Error("Bounded fields use Euler rotation in degrees");const p=B(i?.translate??0,v),w=B(i?.rotate??0,v),O=B(i?.scale??1,v),T=new Ve,q=new U,$=new U,I=new U,_=new xe,P=new Xt;function V(){if(W(q,p()),W($,w()).multiplyScalar(Ts),W(I,O()),d&&I.multiply(d),Math.abs(I.x*I.y*I.z)<1e-15)throw Error("Degenerate field transform");return _.setFromEuler(P.set($.x,$.y,$.z,"YXZ")),T.compose(q,_,I)}if(p.constant&&w.constant&&O.constant){const N=V().clone();k([o],()=>T.multiplyMatrices(o,N),T)}else k([o,p,w,O],()=>V().premultiply(o),T);return T}function D(o,i){const v=typeof o.finish=="string"&&qt(o.finish)>=0,d=o.finish!=null&&!v&&typeof o.finish!="string"?B(o.finish,i):null,p=d?0:qt(o.finish??"plain");if(p<0)throw Error("Unknown surface finish "+o.finish);return{finish:p,pick:d,tip:o.endColor==null?null:B(o.endColor,i),tint:B(o.color??[.55,.65,.77],i),emit:B(o.emit??o.emission??0,i)}}function h(o,i,v){const d=Mt(o);return d.offset=S,a.push(d),i&&k([v,i],()=>{d.k=Math.max(0,H(i()))*v.getMaxScaleOnAxis(),A(d)}),d}function c(o,i,v,d,p,w){const O=o.type,T=o.params??{};if(++S>8192)throw Error("Too many field instances");if(p.shapes.length>=24)throw Error("A blended or cut region supports up to 24 primitives");const{finish:q,pick:$,tint:I,emit:_,tip:P}=d??D({...T,...o.material},i),V=new U,N=new U,be=new xe,$e=new U,de=new pt,F={type:O,center:V,size:N,quat:be,color:$e,finish:q,emit:0,bounds:de,layerId:w,id:o.id??null,version:0};(!p.shapes.length||p.op!=="subtract"&&p.op!=="smoothSubtract")&&M.solid(w),p.shapes.push(F);const bt=[v],G=(ee,ae)=>{const oe=B(T[ee]??ae,i);return bt.push(oe),oe},Q=new U,Z=new U,me=new U,ue=new U,Y=new U;let Se;if(O==="sweep"){F.a=Q,F.b=Z,F.c=me,P&&(F.endColor=new U);const ee=G("start"),ae=G("control"),oe=G("end"),pe=G("radii",[.25,.14,.02]);Se=()=>{W(Q,ee()).applyMatrix4(v),W(Z,ae()).applyMatrix4(v),W(me,oe()).applyMatrix4(v),W(N,pe()).multiplyScalar(v.getMaxScaleOnAxis()),N.set(ne(N.x),ne(N.y),ne(N.z)),Zt(de,Q,Z,me,N),V.copy(Q).addScaledVector(Z,2).add(me).multiplyScalar(.25)}}else if(O==="bell"){const ee=G("apex"),ae=G("b"),oe=G("c"),pe=G("d"),he=G("radii",[.08,.05,.015]),re=G("bulge",1.1);F.profile=new U;const le=new U,J=new U;Se=()=>{W(V,ee()).applyMatrix4(v),W(Q,ae()).applyMatrix4(v),W(Z,oe()).applyMatrix4(v),W(me,pe()).applyMatrix4(v),le.addVectors(Q,me).multiplyScalar(.5),Y.subVectors(V,le);const ce=Y.length();ce>1e-8?Y.multiplyScalar(1/ce):Y.copy(St),J.subVectors(Z,le);const Ae=.5*(.5*Q.distanceTo(me)+J.addScaledVector(Y,-J.dot(Y)).length());be.setFromUnitVectors(St,Y);const Ie=v.getMaxScaleOnAxis();W(F.profile,he()).multiplyScalar(Ie),F.profile.set(ne(F.profile.x),ne(F.profile.y),ne(F.profile.z)),N.set(Ae,ce,Math.max(0,H(re())));const Kt=Ae*Math.max(1,N.z)+Math.max(F.profile.x,F.profile.y,F.profile.z),vt=Math.hypot(Kt,.5*ce+F.profile.x);J.copy(V).addScaledVector(Y,-.5*ce),de.min.copy(J).addScalar(-vt),de.max.copy(J).addScalar(vt)}}else if(O==="membrane"){F.a=Q,F.b=Z,F.c=me;const ee=G("a"),ae=G("b"),oe=G("c"),pe=G("thickness",.035),he=T.ruffle!=null?G("ruffle"):null,re=T.ruffle!=null?G("folds",3):null;Se=()=>{W(Q,ee()).applyMatrix4(v),W(Z,ae()).applyMatrix4(v),W(me,oe()).applyMatrix4(v);const le=v.getMaxScaleOnAxis();F.thickness=ne(pe())*le,F.ruffle=he?H(he())*le:0,F.folds=re?Math.max(1,Math.round(H(re()))):0,N.setScalar(F.thickness+Math.abs(F.ruffle)),de.makeEmpty().expandByPoint(Q).expandByPoint(Z).expandByPoint(me).expandByScalar(N.x),de.getCenter(V)}}else if(["taper","capsule","roundCone","cone","cylinder"].includes(O)){const ee=O==="cone"||O==="cylinder";F.type=ee?"cone":"taper",F.a=Q,F.b=Z;const ae=G("h",1),oe=G("r1",T.r??.25),pe=O==="cylinder"?oe:G("r2",T.r??.25),he=O==="taper"||ee,re=he?G("start"):null,le=he?G("end"):null;Se=()=>{re?(W(Q,re()),W(Z,le())):(Q.set(0,O==="capsule"?-ae():0,0),Z.set(0,ae(),0)),Q.applyMatrix4(v),Z.applyMatrix4(v),V.lerpVectors(Q,Z,.5),Y.subVectors(Z,Q);const J=Y.length(),ce=v.getMaxScaleOnAxis();N.set(ne(oe())*ce,J*.5,ne(pe())*ce),J<1e-8?be.identity():qs(be,Y.x/J,Y.y/J,Y.z/J),de.min.copy(Q).addScalar(-N.x).min(Y.copy(Z).addScalar(-N.z)),de.max.copy(Q).addScalar(N.x).max(Y.copy(Z).addScalar(N.z))}}else{O==="sphere"&&(F.type="ellipsoid");const ee=O==="sphere"?G("r",1):O==="box"?G("size",[1,1,1]):G("radii",[1,.5,.5]),ae=G("major",1),oe=G("minor",.3),pe=O==="box"?G("round",0):null,he=new Ve,re=new U;Se=()=>{v.decompose(V,be,ue),ue.set(Math.abs(ue.x),Math.abs(ue.y),Math.abs(ue.z)),O==="torus"?(N.set(ne(ae())*ue.x,ne(oe())*ue.x,0),re.set(N.x+N.y,N.y,N.x+N.y)):(W(N,ee()).multiply(ue),N.set(ne(N.x),ne(N.y),ne(N.z)),re.copy(N),pe&&(F.round=Math.min(Math.max(0,H(pe()))*Math.min(ue.x,ue.y,ue.z),N.x,N.y,N.z))),he.makeRotationFromQuaternion(be);const le=he.elements;for(let J=0;J<3;J++){const ce=le[J]*re.x,Ae=le[J+4]*re.y,Ie=le[J+8]*re.z;Y.setComponent(J,F.type==="ellipsoid"?Math.sqrt(ce*ce+Ae*Ae+Ie*Ie):Math.abs(ce)+Math.abs(Ae)+Math.abs(Ie))}de.min.subVectors(V,Y),de.max.addVectors(V,Y)}}k([I,_,F.endColor&&P,$],()=>{W($e,I()),F.endColor&&W(F.endColor,P()),F.emit=H(_()),$&&(F.finish=Math.max(0,Math.round(H($())))),F.version++,p.version++});const Je=T.reach!=null?G("reach"):null;F.soft=Je!=null,k(bt,()=>{if(Se(),Je){const ee=H(Je());ee>0&&de.expandByScalar(ee)}H(V.lengthSq()**.5),F.version++,p.version++,A(p)})}function b(o,i,v,d,p,w,O){if(R(),!o||w>96)throw Error("Invalid or excessively deep field");const T=z(v,o.transform,i),q=(I,_={})=>b(I,_.scope??i,_.frame??T,_.paint??d,_.group??p,w+1,_.layer??O),$=o.type;if(Rs.has($))c(o,i,T,d,p??h("union"),O);else if($==="ref"){const I=o.id;if(!Object.hasOwn(e.defs??{},I))throw Error("Missing field definition "+I);if(x.has(I))throw Error("Cycle in field definitions at "+I);const _=new Map(i);for(const[P,V]of Object.entries(o.params??{})){const N=B(V,i);if(N.constant){_.set(P,N);continue}let be;const $e=()=>be;k([N],()=>{be=N()},$e),_.set(P,$e)}t&&!t.has(I)&&t.set(I,()=>Object.fromEntries(Object.keys(o.params??{}).map(P=>{const V=_.get(P)();return[P,Array.isArray(V)?V.slice():V]}))),x.add(I),q(e.defs[I],{scope:_,layer:M.ref(O,I)}),x.delete(I)}else if($==="mirror"){const I=o.axis??"x";if(!/^[xyz]{1,3}$/.test(I))throw Error("Invalid mirror axis");let _=[new U(1,1,1)];for(const P of new Set(I))_=_.concat(_.map(V=>{const N=V.clone();return N[P]=-1,N}));for(const P of _){const V=new Map(i);for(const N of new Set(I))V.set("side"+N.toUpperCase(),()=>P[N]);q(o.child,{frame:z(T,null,i,P),scope:V})}}else if($==="material")q(o.child,{paint:d??D(o.params??{},i)});else if($==="transform")q(o.child);else if($==="union"||$==="group"||nt.has($)){if(!o.children?.length)throw Error("Empty "+$);if(p&&(nt.has($)||p.op!=="smoothUnion"))throw Error("Blended and cut regions require primitive operands");const I=nt.has($)?h($,B(o.k??o.params?.k??.1,i),T):null;for(const _ of o.children)q(_,{group:I})}else throw Error("Unsupported bounded field "+$)}b(e.root,new Map,new Ve,null,null,0,"");const r=a.slice(),l=[];function u(){for(const{source:o,view:i}of l)i.version=o.version,i.boundsVersion!==o.boundsVersion&&(i.k=o.k,Et(i),i.boundsVersion=o.boundsVersion)}function y(o){r.length=0,l.length=0;const i=v=>o(v.layerId);for(const v of a){const{op:d,shapes:p}=v;if((d==="subtract"||d==="smoothSubtract")&&!i(p[0]))continue;if(p.every(i)){r.push(v);continue}const w=p.filter(i);if(!w.length)continue;const O=Mt(d,w);O.offset=v.offset,l.push({source:v,view:O}),r.push(O)}u(),s?.()}const L=Object.assign(M,{groups:a,visibleGroups:r,minPixels:Math.max(0,Number(e.lod?.minPixels)||0),count:S,signals:f,update(o={}){if(Object.assign(f,o),j()){for(const i of g)Et(i),i.dirty=!1;g.length=0,u()}return L}});return L.update(),zs(a),L}function nn(e){const t=gs(e);t?t.validate(e):Gs(e)}export{Ws as a,Os as b,en as c,gs as d,sn as e,ms as f,Pt as g,tn as h,Gs as i,Ks as j,Qs as k,Fs as l,Ys as m,Vs as n,Xs as r,Js as s,nn as v,Zs as w};
