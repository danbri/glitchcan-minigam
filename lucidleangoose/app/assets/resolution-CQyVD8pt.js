import{j as Ms,s as Ps,w as Ss,a as oa,m as Ts,i as As,k as la,e as _s}from"./field-program-CirZij7n.js";import"./three.module-B_kofrnT.js";import{D as Ut,d as Ie,a as or,r as lr,F as Jr,N as qs}from"./depth-BBJ8Gq3n.js";import{V as xe,a as Ee,B as Wa,F as zr,C as dt,x as jr,v as ca,W as Ht,y as Es,z as Ha,f as Rs,A as ar,u as Et,g as Ya,D as Us,E as Cs,L as Ds,J as Gs,K as Vt,T as Nt,Q as fa,X as ua,i as tt,R as Ls,w as Bs}from"./three.core-D198Xm33.js";import{s as lt,i as xt,c as Fs,a as Os}from"./gpu-lucid-B4qYY5ST.js";import{b as js,p as Xa,s as Za}from"./governor-CuwHxYLv.js";import{r as dr}from"./ab-toggles-CkDpG-It.js";import{r as Ns,l as Is,s as kr,b as Ot}from"./rook-flight-DpIVVRm6.js";import{e as Vs,E as Ws,w as da,a as _r}from"./emissive-CshOxSaQ.js";import{g as Hs,f as Ys,c as Xs}from"./gpu-facade-_DJ84jsO.js";import{w as Zs}from"./night-windows-BvaJx4Dz.js";import{D as Ks,a as $s}from"./drift-cells-CL-5i7N-.js";import{c as Qs,a as Nr,g as ha,m as Js}from"./mirror-portal-tLS5sLoI.js";import{b as ei,c as ti}from"./field-sample-DDuuYsxO.js";import{r as ea}from"./nature-uY2sBdKR.js";import{S as ri}from"./SimplexNoise-CP3rPkJS.js";import{c as ai}from"./field-character-iOzhfqBT.js";import{f as si,F as qr,p as pa,a as ii}from"./field-fleet-8E3vkoV-.js";import{l as ni}from"./sun-sky-Bu9EHR3N.js";import{t as oi,c as li}from"./draw-count-dc8FI4_C.js";import{c as ci,s as fi}from"./scalar-scrub-B3OguQgs.js";const qt={draws:120,trianglesPerEye:75e4,textureMB:256,targetHz:90},Ka=e=>new URLSearchParams(e??""),ll=1100;function cl(e,t,r){const a=Ka(r).get("xrhz");if(a==="native"||a==="off")return null;const i=Array.from(e??[]).filter(Number.isFinite);if(!i.length)return null;const s=a==null||a===""?qt.targetHz:Number(a);return!Number.isFinite(s)||!i.includes(s)||s===t?null:s}function fl(e,t){const r=Ka(e).get("xrfov");if(r==="off")return 0;if(r!=null&&r!==""){const a=Number(r);if(Number.isFinite(a))return Math.min(1,Math.max(0,a))}return t?.4:null}function ui(e=globalThis){return!!e.navigator?.xr&&typeof e.XRGPUBinding=="function"}function ul({hasXR:e,hasBinding:t,xrCompatible:r,failed:a=""}){return e?t?r?a?{path:"copy",why:"the WebGPU layer failed earlier in this tab: "+a}:{path:"gpu",why:"XRGPUBinding detected"}:{path:"copy",why:"the WebGPU adapter is not xrCompatible"}:{path:"copy",why:"no XRGPUBinding in this browser"}:{path:"copy",why:"no navigator.xr"}}function dl(e){const t=e?.enabledFeatures;return t==null?null:Array.from(t).includes("webgpu")}function hl(e){const t=new Float32Array(e);for(let r=2;r<16;r+=4)t[r]=2*e[r]-e[r+1];return t}const Ir=e=>e>=1e6?(e/1e6).toFixed(2)+"M":e>=1e3?Math.round(e/1e3)+"k":String(Math.round(e));function di({draws:e,triangles:t,textureMB:r}={}){const a=[];return e>qt.draws&&a.push("draws "+Math.round(e)+" > "+qt.draws),t>qt.trianglesPerEye&&a.push("triangles/eye "+Ir(t)+" > "+Ir(qt.trianglesPerEye)),r>qt.textureMB&&a.push("textures "+Math.round(r)+" MB > "+qt.textureMB+" MB"),a}const xr=Ir,Vr=new Set(["__proto__","prototype","constructor"]),Wr=/^[A-Za-z_][A-Za-z0-9_.-]*$/,Hr=8192,$a=96,ma=2**21,ga=e=>e===null?"null":typeof e,Qa=e=>e!=="field"&&Wr.test(e);function hi(e){return e.includes("'")?e.includes('"')?"concat('"+e.split("'").join(`',"'",'`)+"')":'"'+e+'"':"'"+e+"'"}function va(e,t){return t?"/item["+(Number(e)+1)+"]":Qa(e)?"/"+e:"/field[@name="+hi(e)+"]"}function pi(e){if(typeof e!="string"||!e||e.length>Hr)throw new TypeError("Expected a non-empty XPath within the length limit");const t=/\s*(\/\/?|\*|@name|[A-Za-z_][\w.-]*|\d+|'[^']*'|"[^"]*"|[(),=\[\]])/y;let r=0;function a(){throw new SyntaxError("Unsupported Lucid XPath at character "+(r+1))}function i(){if(r===e.length)return"";t.lastIndex=r;const o=t.exec(e);return o||a(),r=t.lastIndex,o[1]}function s(o){i()!==o&&a()}function n(o){return o[0]!=="'"&&o[0]!=='"'&&a(),o.slice(1,-1)}function u(){const o=i();if(o!=="concat")return n(o);s("(");let v=n(i());s(","),v+=n(i());let f;for(;(f=i())===",";)v+=n(i());return f!==")"&&a(),v}const c=[];let d=i(),h=256;for(;d;){d!=="/"&&d!=="//"&&a();const o=d,v=i();v!=="*"&&(!Wr.test(v)||Vr.has(v))&&a();const f=[];let M=0;for(;(d=i())==="[";){--h<0&&a();const x=i();/^[1-9]\d*$/.test(x)?((M||v!=="item"||f.length||!Number.isSafeInteger(+x))&&a(),M=+x):(x!=="@name"&&(!Wr.test(x)||Vr.has(x))&&a(),s("="),f.push([x,u()])),s("]")}c.push({descendant:o==="//",tag:v,filters:f,index:M}),c.length>$a+1&&a()}return c}function mi(e,t,r,a,i){if(e.tag!=="*"&&e.tag!==t||e.index&&e.index!==a)return!1;for(const[s,n]of e.filters)if(s==="@name"){if(a||r!==n)return!1}else{if(!i||typeof i!="object"||Array.isArray(i)||!Object.hasOwn(i,s))return!1;const u=i[s];if(u!==null&&typeof u=="object"||String(u)!==n)return!1}return!0}function Yr(e){const t=[],r=new Map;let a=e?.fieldVersion===1?24e4:6e4,i=ma,s=ma*16;function n(h,o,v,f){if(--a<0||f>$a||o.length>Hr)throw new RangeError("Lucid slot complexity limit exceeded");if(h===null||typeof h!="object"){const p=ga(h);if(p!=="string"&&p!=="boolean"&&p!=="null"&&!Number.isFinite(h))throw new TypeError("Expected a finite Lucid scalar at "+o);if((s-=o.length+v.length)<0||p==="string"&&(i-=h.length)<0)throw new RangeError("Lucid slot size limit exceeded");const y=Object.freeze({path:o,pointer:v,type:p,value:h});return t.push(y),r.set(o,y),h}const M=Array.isArray(h);if(!M&&![Object.prototype,null].includes(Object.getPrototypeOf(h)))throw new TypeError("Expected plain records in Lucid scene");const x=M?[]:{},l=Object.keys(h);if(M&&l.length!==h.length)throw new TypeError("Expected a dense Lucid array");for(const p of l){if(Vr.has(p)||M&&p!==String(x.length))throw new TypeError("Invalid Lucid key");if((i-=p.length)<0||p.length>Hr)throw new RangeError("Lucid key limit exceeded");const y=Object.getOwnPropertyDescriptor(h,p);if(!Object.hasOwn(y,"value"))throw new TypeError("Expected Lucid data properties");const w=v+"/"+p.replaceAll("~","~0").replaceAll("/","~1");x[p]=n(y.value,o+va(p,M),w,f+1)}return x}const u=n(e,"/scene","",0);if(typeof u?.root?.type!="string"||!u.root.type)throw new TypeError("Expected a Lucid scene with a root node");Object.freeze(t);function c(h){if(h===void 0||h==="//*"||h==="/scene//*")return t;const o=r.get(h);if(o)return[o];const v=pi(h),f=[];function M(x,l,p,y,w){const S=p?"item":Qa(l)?l:"field",P=x===null||typeof x!="object",_=new Set;for(const g of w){const z=v[g];z.descendant&&_.add(g),mi(z,S,l,p,x)&&(g+1<v.length?_.add(g+1):P&&f.push(r.get(y)))}if(P||!_.size)return;const A=Array.isArray(x);for(const g of Object.keys(x))M(x[g],g,A?+g+1:0,y+va(g,A),_)}return M(u,"scene",0,"/scene",[0]),f}function d(h){if(!Array.isArray(h)||!h.length)throw new TypeError("Expected an array of one or more scalar changes");const o=new Map;let v=i;for(const M of h){const x=M?.path,l=r.get(x);if(!l)throw new RangeError("Expected an exact canonical Lucid scalar path");if(o.has(l))throw new TypeError("Duplicate Lucid slot "+x);const p=M.value;if(ga(p)!==l.type||l.type==="number"&&!Number.isFinite(p))throw new TypeError("Expected "+(l.type==="number"?"finite number":l.type)+" at "+x);l.type==="string"&&(v+=l.value.length-p.length),o.set(l,p)}if(v<0)throw new RangeError("Lucid slot size limit exceeded");const f=structuredClone(u);for(const[{pointer:M},x]of o){const l=M.slice(1).split("/").map(w=>w.replaceAll("~1","/").replaceAll("~0","~")),p=l.pop();let y=f;for(const w of l)y=y[w];y[p]=x}return f}return{slots:t,select:c,patch:d}}const gi=e=>e.replaceAll("~1","/").replaceAll("~0","~"),vi=/^\/params\/([^/]+)\/value(?:\/(\d+))?$/,Mr=(e,t)=>Array.isArray(e)?e[t]:e;function sr(e,t){const[,r,a]=vi.exec(e.pointer)??[];if(!r)return{...e,...e.pointer.startsWith("/channels/")?{driven:!0}:{}};const i=gi(r),s=t.params[i],n={...e,parameter:i};for(const c of["min","max"]){const d=Mr(s[c],a);Number.isFinite(d)&&(n[c]=d)}const u=Mr(s.step,a);return Number.isFinite(u)&&u>0&&(n.step=u),typeof s.description=="string"&&(n.description=s.description),(s.physics||t.meridianWorld==="dragon"&&i.startsWith("sense"))&&(n.driven=!0),n}function yi(e,t,r){const a=Ms(e);t??=a.doc,r??=Yr(t);const i=new Map;for(const n of r.slots)n.type==="number"&&i.set(n.pointer,n);const s=[];for(const{start:n,end:u,value:c,pointer:d}of a.tokens){const h=i.get(d);h&&Object.is(h.value,c)&&s.push(Object.freeze({start:n,end:u,slot:Object.freeze(sr(h,t))}))}return Object.freeze(s)}function xi(e){for(const[t,r]of Object.entries(e.params??{})){if(r?.value===void 0)continue;const a=Array.isArray(r.value)?r.value:[r.value];for(let i=0;i<a.length;i++){const s=a[i],n=Mr(r.min,i),u=Mr(r.max,i);if(Number.isFinite(s)&&(Number.isFinite(n)&&s<n||Number.isFinite(u)&&s>u))throw Error("Parameter "+t+" must be in range "+(n??"−∞")+" … "+(u??"∞"))}}}function ya(e,t,r,a){const{offset:i=0,limit:s=a}=e;if(!Number.isSafeInteger(i)||i<0||!Number.isSafeInteger(s)||s<1||s>r)throw Error("Expected a nonnegative offset and a limit between 1 and "+r);return{offset:i,limit:s,total:t,next:i+s<t?i+s:null}}function pl({read:e,apply:t,models:r=[],open:a,blocked:i=()=>null,prepare:s=null}){let n,u=0,c,d,h,o,v,f=!1;const M=[],x=[],l=new Set;function p(U,O){throw Object.assign(new Error(O),{status:U,revision:u})}function y(U){return f?"Opening model":v&&v!==U?"Adjusting a value in Live edit":i()}function w(){return{id:n?.id??null,name:n?.name??"No model",editable:!!n?.document,blocked:y(),revision:u,canUndo:!!M.length,canRedo:!!x.length}}function S(){const U=Object.freeze(w());for(const O of l)try{O(U)}catch(D){console.error(D)}}function P(){const U=e();U?.key===n?.key&&U?.version===n?.version&&U?.id===n?.id||(n=U,v=void 0,c=d=h=o=void 0,M.length=x.length=0,u++,S())}function _(){return n?.document||p(404,"No active Lucid model. Open a model from GET /models."),c??=Ss(n.document())}const A=()=>d??=Yr(_()),g=()=>h??=oa(_());function z(){return P(),o??=yi(g(),_(),A())}function m(U){(typeof U!="string"||!U)&&p(400,"Expected one exact scalar path");const O=A().select(U);return(O.length!==1||O[0].path!==U)&&p(404,"Use an exact scalar path from GET /slots"),O[0]}function k(U,O){(U.meridianWorld!==O.meridianWorld||U.fieldVersion!==O.fieldVersion)&&p(422,"Keep the current model binding and fieldVersion"),xi(U)}function q(U,O,D,B){try{t(U,O,D,B)}finally{n=e()}}function E(U,O,D){const B=_();k(U,B);const F=oa(U);if(F===g())return v?.cancel(),w();const I=Yr(U),Z={doc:B,source:g()};return q(U,B,D),v=void 0,O==="undo"?(M.pop(),x.push(Z)):(O==="redo"?x.pop():x.length=0,M.push(Z),M.length>24&&M.shift()),c=U,d=I,h=F,o=void 0,u++,S(),w()}function R(U,O){Number.isSafeInteger(U)||p(428,"Include revision from GET /model"),(U!==u||O&&O!==v)&&p(409,"The model changed. Read its current revision before editing.");const D=y(O);D&&p(423,D)}function L(U,O){P(),R(O);const D=_(),B=sr(m(U),D);B.type!=="number"&&p(422,"Expected a numeric slot");let F=D;const I={preview(H){P(),R(O,I);const Y=A().patch([{path:U,value:H}]);k(Y,D),q(Y,F,[{...B,value:H}],"preview"),F=Y},commit(H){P();try{if(R(O,I),H===B.value)return I.cancel();const Y=A().patch([{path:U,value:H}]);return E(Y,"edit",[{...B,value:H}])}catch(Y){throw v===I&&Z(),Y}},cancel(){P(),v===I&&Z()}};function Z(){v=void 0,F!==D&&q(D,F,[B],"cancel")}return v=I,I}async function C(U,O,D={}){try{s&&O!=="/models"&&await s(U!=="GET"&&O!=="/models/open"&&D?.revision===u),P(),(!D||typeof D!="object"||Array.isArray(D))&&p(400,"Expected a request object");const B=U+" "+O;switch(B){case"GET /models":return{revision:u,models:structuredClone(r)};case"GET /model":return w();case"GET /source":{const H=g(),Y=ya(D,H.length,2**21,16e3);return{revision:u,...Y,source:H.slice(Y.offset,Y.offset+Y.limit)}}case"GET /slots":{let H=A().select(D.xpath);if(D.search!==void 0){(typeof D.search!="string"||D.search.length>1024)&&p(400,"Expected a short search string");const J=D.search.trim().toLowerCase();H=H.filter(Q=>Q.path.toLowerCase().includes(J)||String(Q.value).toLowerCase().includes(J))}const Y=ya(D,H.length,500,40);return{revision:u,...Y,slots:H.slice(Y.offset,Y.offset+Y.limit).map(J=>sr(J,_()))}}case"GET /slot":return{revision:u,...sr(m(D.path),_())};case"PUT /slot":case"PATCH /slots":case"POST /undo":case"POST /redo":case"PUT /source":case"POST /models/open":break;default:p(404,"Unknown live edit endpoint")}if(R(D.revision),B==="POST /models/open"){(!a||!r.some(H=>H.id===D.id))&&p(404,"Unknown model ID. See GET /models."),f=!0;try{await a(D.id)}finally{f=!1,P()}return w()}if(B==="POST /undo"||B==="POST /redo"){const H=(B==="POST /undo"?M:x).at(-1);return H||p(409,"No edit to "+O.slice(1)),E(H.doc,O.slice(1))}if(B==="PUT /source")return E(Ps(D.source),"source");const F=B==="PUT /slot"?[D]:D.changes;(!Array.isArray(F)||!F.length||F.length>512)&&p(400,"Provide 1 to 512 scalar changes");const I=A().patch(F),Z=F.map(({path:H,value:Y})=>({...sr(m(H),_()),value:Y}));return{...E(I,"edit",Z),changes:Z.map(({path:H,value:Y})=>({path:H,value:Y}))}}catch(B){if(B.status)throw B;p(422,B.message)}}return{request:C,refresh:P,beginScrub:L,sourceNumbers:z,subscribe(U){return l.add(U),()=>l.delete(U)},get:U=>C("GET","/slot",{path:U}),put:(U,O,D)=>C("PUT","/slot",{path:U,value:O,revision:D}),patch:(U,O)=>C("PATCH","/slots",{changes:U,revision:O}),select:(U,O)=>C("GET","/slots",{...O,xpath:U})}}const ml=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];const gl=[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"}],["path",{d:"m3.3 7 8.7 5 8.7-5"}],["path",{d:"M12 22V12"}]];const vl=[["path",{d:"m6 9 6 6 6-6"}]];const yl=[["path",{d:"m15 18-6-6 6-6"}]];const xl=[["path",{d:"m18 15-6-6-6 6"}]];const wl=[["path",{d:"m7 20 5-5 5 5"}],["path",{d:"m7 4 5 5 5-5"}]];const bl=[["path",{d:"M8 3H5a2 2 0 0 0-2 2v3"}],["path",{d:"M21 8V5a2 2 0 0 0-2-2h-3"}],["path",{d:"M3 16v3a2 2 0 0 0 2 2h3"}],["path",{d:"M16 21h3a2 2 0 0 0 2-2v-3"}]];const zl=[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"}],["path",{d:"M12 12V8"}]];const kl=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];const Ml=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];const Pl=[["rect",{width:"8",height:"8",x:"3",y:"3",rx:"2"}],["path",{d:"M7 11v4a2 2 0 0 0 2 2h4"}],["rect",{width:"8",height:"8",x:"13",y:"13",rx:"2"}]],wi=/;[^\n]*|[:$]?"(?:[^"\\]|\\.)*"|[()[\]]|[^\s()[\]";]+/gu,er=e=>e.startsWith('"')?JSON.parse(e):e,Xr={params:"Parameters",defs:"Definitions",root:"Output",camera:"Camera",physics:"Physics",rig:"Rig",channels:"Channels"};function*bi(e,t){const r=[],a=new Map;let i=0;for(const{0:s,index:n}of e.matchAll(wi)){const u={start:n,end:n+s.length},c=r.at(-1);if(s==="("||s==="["){r.push({name:s==="("?null:"[",keyOrigin:c?.key}),c&&(c.key=null);continue}if(s===")"||s==="]"){r.pop();continue}if(s[0]===";")u.kind="comment";else if(c?.name===null){const d=c.name=er(s),h=r.at(-2)?.name;u.kind="operator",r.length===1?u.anchor=["Scene","scene"]:r.length===2&&!c.keyOrigin&&Object.hasOwn(Xr,d)?u.anchor=["Scene",d]:r.length===3&&(h==="params"||h==="defs")&&(u.kind="name",u.anchor=[Xr[h],d])}else if(s[0]===":"){const d=er(s.slice(1));u.kind="keyword",c&&(c.key=d),r.length===1&&d==="channels"?u.anchor=["Scene","channels"]:r.length===2&&c?.name==="map"&&c?.keyOrigin==="channels"&&(u.anchor=["Channels",d])}else{if(t[i]?.start===n&&t[i].end===u.end)u.kind="number",u.literal=i++;else if(s[0]==="$")u.kind="variable",u.target=["Parameters",er(s.slice(1))];else if(c?.name==="ref"&&(!c.hasArg&&!c.key||c.key==="id")){u.kind="variable";const d=er(s);u.target=["Definitions",d];const h=(a.get(d)??0)+1;a.set(d,h),u.anchor=["Instances",d+" · "+h];const o=r.at(-2)?.comment?.split(/ [–—-] /)[0].trim();o&&(u.caption=o.slice(0,48)+" · "+d)}else u.kind=s[0]==='"'?"string":"atom";c&&(c.key==="comment"&&s.startsWith('"')&&(c.comment=er(s)),c.hasArg=!0,c.key=null)}yield u}}function Sl({code:e,jump:t,back:r,bindNumber:a}){e.classList.add("sx-code");const i=[];let s,n,u,c;const d=([l,p])=>l+"/"+p;function h(l){n?.classList.remove("sx-current"),n=u.get(l),n?.classList.add("sx-current"),c=n?l:"",t.value=c}function o(l){const p=e.getBoundingClientRect(),y=l.getBoundingClientRect();e.scrollTop+=y.top-p.top-Math.max(12,e.clientHeight*.27),e.scrollLeft+=y.left-p.left-Math.min(e.clientWidth*.25,62)}function v(l){u.has(l)&&(i.push([c,e.scrollLeft,e.scrollTop]),i.length>64&&i.shift(),r.disabled=!1,h(l),o(n))}t.onchange=()=>v(t.value),r.onclick=()=>{if(!i.length)return;const[l,p,y]=i.pop();r.disabled=i.length===0,h(l),e.scrollTo(p,y)},e.addEventListener("click",l=>{const p=l.target.closest("[data-jump]");p&&v(p.dataset.jump)}),e.addEventListener("keydown",l=>{l.key==="Enter"&&l.target.dataset.jump&&(l.preventDefault(),v(l.target.dataset.jump))}),e.addEventListener("pointerdown",l=>{const p=l.target.closest("[data-literal]");p&&!p.hasAttribute("data-scrub")&&a(p,s[p.dataset.literal].slot)},!0);function f(l,p){s=p;const y=document.createDocumentFragment(),w=new Map;u=new Map;const S=[];let P=0;for(const A of bi(l,s)){const g=document.createElement("span");if(g.className="sx-"+A.kind,g.textContent=l.slice(A.start,A.end),A.start>P&&y.append(l.slice(P,A.start)),y.append(g),P=A.end,A.literal!=null){const z=s[A.literal].slot;z.pointer==="/fieldVersion"||z.pointer==="/meridianLayout/version"?g.title="Format version (read-only)":(g.dataset.literal=A.literal,g.dataset.path=z.path)}if(A.anchor){const[z,m]=A.anchor,k=d(A.anchor);if(u.set(k,g),!w.has(z)){const E=document.createElement("optgroup");E.label=z,w.set(z,E)}const q=z==="Scene"?m==="scene"?"Top":Xr[m]||m:m;w.get(z).append(new Option(A.caption??q,k))}A.target&&S.push([g,A.target])}for(const[A,[g,z]]of S){let m=d([g,z]);g==="Parameters"&&!u.has(m)&&(m=d(["Channels",z])),u.has(m)&&(A.dataset.jump=m,A.title="Jump to "+z,A.setAttribute("role","link"),A.tabIndex=0)}P<l.length&&y.append(l.slice(P));const _=new Option("Jump to…","");_.disabled=!0,t.replaceChildren(_,...["Scene","Parameters","Definitions","Channels","Instances"].map(A=>w.get(A)).filter(Boolean)),e.replaceChildren(y),h(c)}function M(l,p,y=!0){for(const A of e.querySelectorAll("mark")){const g=A.parentNode;A.replaceWith(A.textContent),g.normalize()}if(l<0||p<=l)return;const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),S=[];let P=0;for(;P<p&&w.nextNode();){const A=w.currentNode,g=P+A.length;g>l&&S.push([A,Math.max(l-P,0),Math.min(p-P,A.length)]),P=g}for(const[A,g,z]of S){const m=document.createRange();m.setStart(A,g),m.setEnd(A,z),m.surroundContents(document.createElement("mark"))}const _=e.querySelector("mark");y&&_&&o(_)}function x(){s=u=n=c=null,i.length=0,r.disabled=!0,e.replaceChildren(),t.replaceChildren(),e.scrollTo(0,0)}return x(),{render:f,mark:M,reset:x}}const xa=524288;function zi(e,t){let r=Math.max(1,Math.ceil(Math.sqrt(e*t/xa)));const a=()=>Math.ceil(e/r)*Math.ceil(t/r);for(;a()>xa;)r++;const i=a();return{stride:r,count:i,bytes:i*16+128}}function wa(e,t){const r=e.clone();return r.setPosition(new xe().setFromMatrixPosition(r).sub(t))}const Ja=`
struct View{
 matrix:mat4x4f,
 lens:vec4f,
 info:vec4f,
 eye:vec4f,
 size:vec4f
}
struct Hit{p:vec3f,c:u32}
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var surface:texture_depth_2d;
@group(0) @binding(2) var<uniform> view:View;
@group(0) @binding(3) var<storage,read_write> points:array<Hit>;
@compute @workgroup_size(64) fn capture(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&points)){return;}
 let stride=u32(view.info.z);
 let columns=(u32(view.size.x)+stride-1u)/stride;
 let pixel=vec2i(vec2u(id.x%columns,id.x/columns)*stride);
 let d=textureLoad(surface,pixel,0);
 let ndc=((vec2f(pixel)+.5)/view.size.xy-.5)*vec2f(2.,-2.);
 let ray=vec3f((ndc-view.lens.zw)/view.lens.xy,-1.);
 let rgb=textureLoad(colour,pixel,0).rgb;
 // A zero-depth background is a direction. Translation must not move it.
 if(!(d>0. && d>view.info.x)){
   points[id.x]=Hit((view.matrix*vec4f(ray,0.)).xyz,pack4x8unorm(vec4f(rgb,0.)));
   return;
 }
 let forward=view.info.y/(d-view.info.x);
 let p=view.matrix*vec4f(ray*forward,1.);
 points[id.x]=Hit(p.xyz,pack4x8unorm(vec4f(rgb,1.)));
}
@group(0) @binding(4) var<storage,read> cloud:array<Hit>;`,ki=Ja+`
struct Disc{
 @builtin(position) pos:vec4f,
 @location(0) rgb:vec3f,
 @location(1) q:vec2f
}
// A single contiguous vertex stream per slot avoids one tiny instance per hit.
@vertex fn project(@builtin(vertex_index) vertex:u32)->Disc{
 let hit=cloud[vertex/6u];
 let i=array<u32,6>(0,1,2,2,1,3)[vertex%6u];
 let sky=(hit.c>>24u)==0u;
 var centre=view.matrix*vec4f(hit.p,select(1.,0.,sky));
 if(sky){centre.z=1e-25*centre.w;}
 let q=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
 if(centre.w<=0.){
    return Disc(vec4f(0.,0.,-1.,1.),vec3f(0.),q);
 }
 let depth=select(dot(hit.p-view.eye.xyz,view.lens.xyz),1.,sky);
 let radius=clamp(depth/centre.w*view.size.z,.5,5.)*view.info.z*1.62;
 let clip=vec4f(centre.xy+q*radius*centre.w/view.size.xy,centre.zw);
 return Disc(clip,unpack4x8unorm(hit.c).rgb,q);
}
@fragment fn splat(d:Disc)->@location(0) vec4f{
 if(dot(d.q,d.q)>1.){discard;}
 return vec4f(d.rgb,1.);
}`;function Mi(e,t,r){const a=GPUBufferUsage,i=[];let s,n,u,c=0;function d(){const l=e.createShaderModule({label:"Atlas · world samples",code:ki});s=e.createComputePipeline({layout:"auto",compute:{module:l,entryPoint:"capture"}}),n=e.createRenderPipeline({layout:"auto",vertex:{module:l,entryPoint:"project"},fragment:{module:l,entryPoint:"splat",targets:[{format:t}]},primitive:{topology:"triangle-list"},depthStencil:{format:Ut,depthWriteEnabled:!0,depthCompare:Ie("less")}})}function h(){r.slots=i.length,r.worldSamples=i.reduce((l,p)=>l+p.count,0),r.worldBytes=i.reduce((l,p)=>l+p.bytes,0)}function o(){for(const l of i)l.buffer.destroy(),l.uniform.destroy();i.length=c=0,u=null,h()}function v(l,p){const y=zi(l,p);return y.buffer=e.createBuffer({label:"World XYZ · RGBA8",size:y.count*16,usage:a.STORAGE}),y.uniform=e.createBuffer({size:128,usage:a.UNIFORM|a.COPY_DST}),y.group=e.createBindGroup({layout:n.getBindGroupLayout(0),entries:[{binding:2,resource:{buffer:y.uniform}},{binding:4,resource:{buffer:y.buffer}}]}),y}function f(l,p,y,w){e.queue.writeBuffer(l.uniform,0,new Float32Array([...p.elements,...y,l.lens[4],l.lens[5],l.stride,0,...l.eye,0,l.width,l.height,w,0]))}function M(l,p,y,w,S){const{width:P,height:_}=p,{matrix:A,lens:g}=w;u??=new xe().setFromMatrixPosition(A);const z=wa(A,u),m=new xe().setFromMatrixPosition(z),k=new xe().setFromMatrixColumn(z,2).negate(),q=new xe().setFromMatrixColumn(z,1);if(i.some(C=>m.distanceTo(C.eye)<.18*S&&k.dot(C.forward)>.996&&q.dot(C.up)>.996&&g.every((U,O)=>Math.abs(U-C.lens[O])<.001)))return;n||d();const E=c++%3,R=i[E]??=v(P,_);Object.assign(R,{width:P,height:_,eye:m,forward:k,up:q,lens:g}),f(R,z,g.slice(0,4),1);const L=l.beginComputePass();L.setPipeline(s),L.setBindGroup(0,e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:p.createView()},{binding:1,resource:y.createView()},{binding:2,resource:{buffer:R.uniform}},{binding:3,resource:{buffer:R.buffer}}]})),L.dispatchWorkgroups(Math.ceil(R.count/64)),L.end(),h()}function x(l,p,y){const w=y.clone().multiply(wa(p.matrixWorld,u).invert());l.setPipeline(n);for(const S of i)f(S,w,[...S.forward,0],y.elements[5]/S.lens[1]),l.setBindGroup(0,S.group),l.draw(6*S.count)}return h(),{record:M,draw:x,reset:o}}const es=2**21,Pi=Ja+`
@group(0) @binding(5) var<storage,read_write> bins:array<atomic<u32>>;
@group(0) @binding(6) var<storage,read> winners:array<u32>;

fn local(hit:Hit)->vec3f{
 return (view.matrix*vec4f(hit.p,select(0.,1.,(hit.c>>24u)!=0u))).xyz;
}
fn depthOf(hit:Hit,q:vec3f)->f32{
 return select(0.,view.info.x+view.info.y/q.z,(hit.c>>24u)!=0u);
}
@compute @workgroup_size(64) fn scatter(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&cloud)){return;}
 let hit=cloud[id.x];
 let q=local(hit);
 if(!(q.z>0.)){return;}
 let ndc=q.xy*view.lens.xy/q.z+view.lens.zw;
 let p=(ndc*vec2f(.5,-.5)+.5)*view.size.xy;
 if(any(p<vec2f(0.))||any(p>=view.size.xy)){return;}
 var rank=1u; // zero is empty, one is sky
 if((hit.c>>24u)!=0u){
   let d=depthOf(hit,q);
   if(!(d>0. && d<=1.)){return;}
   rank=2u+u32(clamp(2045.+log2(d)*64.,0.,2045.));
 }
 let pixel=u32(p.y)*u32(view.size.x)+u32(p.x);
 atomicMax(&bins[pixel],(rank<<21u)|id.x);
}

@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(vec2f(f32(i&1u),f32(i>>1u))*4.-1.,0.,1.);
}
struct Surface{ @location(0) color:vec4f, @builtin(frag_depth) depth:f32 }
fn nearestBackground(p:vec2i,best:u32)->u32{
 if(any(p<vec2i(0))||any(p>=vec2i(view.size.xy))){return best;}
 let v=winners[u32(p.y)*u32(view.size.x)+u32(p.x)];
 return select(best,v,v!=0u && (best==0u||v<best));
}
@fragment fn resolve(@builtin(position) pos:vec4f)->Surface{
 let w=u32(view.size.x);
 let p=vec2i(pos.xy);
 var key=winners[u32(p.y)*w+u32(p.x)];
 let covered=key!=0u;
 // Newly exposed strips take colour from behind the silhouette, never
 // invented depth that could hide a live hand, animal or wave.
 if(!covered){
   for(var r=1;r<=32;r*=2){
     key=nearestBackground(p+vec2i(r,0),key);
     key=nearestBackground(p-vec2i(r,0),key);
     key=nearestBackground(p+vec2i(0,r),key);
     key=nearestBackground(p-vec2i(0,r),key);
     if(key!=0u){break;}
   }
   if(key==0u){return Surface(textureLoad(colour,p,0),0.);}
 }
 let i=key&0x1fffffu;
 let c=textureLoad(colour,vec2i(vec2u(i%w,i/w)),0);
 if(!covered){return Surface(c,0.);}
 let hit=cloud[i];
 return Surface(c,depthOf(hit,local(hit)));
}`,ba=new WeakMap;function Si(e,t){let r=ba.get(e);if(r||ba.set(e,r=new Map),r.has(t))return r.get(t);const a=e.createShaderModule({label:"Atlas · live world hits",code:Pi}),i=u=>e.createComputePipeline({layout:"auto",compute:{module:a,entryPoint:u}}),s=e.createRenderPipeline({layout:"auto",vertex:{module:a,entryPoint:"screen"},fragment:{module:a,entryPoint:"resolve",targets:[{format:t}]},depthStencil:{format:Ut,depthWriteEnabled:!0,depthCompare:"always"}}),n={capture:i("capture"),scatter:i("scatter"),resolve:s};return r.set(t,n),n}function Ti(e,t){const{rt:r,up:a,fw:i,eye:s}=e;if(!t)return[...r,0,...a,0,...i.map(c=>-c),0,0,0,0,1];const n=s.map((c,d)=>t[d]-c),u=c=>c.reduce((d,h,o)=>d+h*n[o],0);return[r[0],a[0],i[0],0,r[1],a[1],i[1],0,r[2],a[2],i[2],0,u(r),u(a),u(i),1]}function Ai(e,t,r){const{width:a,height:i,format:s}=t,n=a*i;if(!n||n>es)throw new RangeError("Atlas live sample capacity");const{capture:u,scatter:c,resolve:d}=Si(e,s),h=GPUBufferUsage,o=(g,z)=>e.createBuffer({size:g,usage:z}),v=o(n*16,h.STORAGE),f=o(n*4,h.STORAGE|h.COPY_DST),M=o(128,h.UNIFORM|h.COPY_DST),x=o(128,h.UNIFORM|h.COPY_DST),l=t.createView(),p=(g,z)=>e.createBindGroup({layout:g.getBindGroupLayout(0),entries:Object.entries(z).map(([m,k])=>({binding:Number(m),resource:k}))}),y=p(u,{0:l,1:r.createView(),2:{buffer:M},3:{buffer:v}}),w={2:{buffer:x},4:{buffer:v}},S=p(c,{...w,5:{buffer:f}}),P=p(d,{0:l,...w,6:{buffer:f}});function _(g,z,m){e.queue.writeBuffer(g,0,new Float32Array([...Ti(z,m),...z.lens,...z.depth,1,0,0,0,0,0,a,i,1,0]))}function A(g,z,m){const k=g.beginComputePass();k.setPipeline(z),k.setBindGroup(0,m),k.dispatchWorkgroups(Math.ceil(n/64)),k.end()}return{bytes:20*n+256,record(g,z){_(M,z),A(g,u,y)},draw(g,z,m,k,q){_(x,z,m),g.clearBuffer(f),A(g,c,S);const E=g.beginRenderPass({colorAttachments:[{view:k.createView(),loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:q.createView(),depthLoadOp:"clear",depthClearValue:0,depthStoreOp:"store"}});E.setPipeline(d),E.setBindGroup(0,P),E.draw(3),E.end()},release(){for(const g of[v,f,M,x])g.destroy()}}}const za=["live","points","depth","source","survey","trail"];function ts(e){const t=e.elements;return[t[0],t[5],-t[8],-t[9],-t[10],t[14]]}function _i(e,t){if(t==null)return lr(e.projectionMatrix.clone());const r=1/t;return new Ee().set(r/e.aspect,0,0,0,0,r,0,0,0,0,0,.018,0,0,-1,0)}const qi=`
struct Camera {
  relative:mat4x4f, // projection(new) * view(new) * world(old)
  lens:vec4f, // x/y scale, off-axis centre
  z:vec4f, // A, B, mode, stride
}
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var surface:texture_depth_2d;
@group(0) @binding(2) var<uniform> C:Camera;
fn forward(d:f32)->f32{return C.z.y/max(1e-20,d-C.z.x);}
fn hit(pixel:vec2i,d:f32)->vec3f{
 let uv=(vec2f(pixel)+.5)/vec2f(textureDimensions(surface));
 let ndc=(uv-.5)*vec2f(2.,-2.);
 return vec3f((ndc-C.lens.zw)/C.lens.xy,-1.)*forward(d);
}
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
}
@fragment fn light(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let p=vec2i(pos.xy);
 let c=textureLoad(colour,p,0);
 let d=textureLoad(surface,p,0);
 if(C.z.z==3.){return c;}
 if(C.z.z==2.){
   if(d<=0.){return vec4f(.016,.03,.065,1.);}
   let level=log2(1.+forward(d));
   let band=.65+.35*cos(level*12.);
   return vec4f(mix(vec3f(.97,.74,.32),vec3f(.09,.6,.77),smoothstep(0.,6.,level))*band,1.);
 }
 if(d<=0.){return c;}
 // Local contact from pairs of opposing depth samples. Compare with
 // the tangent at the pixel. A planar slope cancels in reciprocal depth.
 let edge=vec2i(textureDimensions(surface))-1;
 let r=clamp(i32(round(f32(edge.y)*.005)),1,6);
 let slope=d-C.z.x;
 var cavity=0.;
 for(var i=0;i<4;i++){
   let dir=array<vec2i,4>(vec2i(1,0),vec2i(0,1),vec2i(1,1),vec2i(1,-1))[i]*r;
   if(any(p<abs(dir))||any(p+abs(dir)>edge)){continue;}
   let a=textureLoad(surface,p+dir,0);
   let b=textureLoad(surface,p-dir,0);
   let gap=(a+b-2.*d)/slope;
   let jump=max(abs(a-d),abs(b-d))/slope;
   cavity+=smoothstep(.001,.026,gap)*(1.-smoothstep(.055,.14,jump));
 }
 return vec4f(c.rgb*(1.-.033*cavity),c.a);
}
struct Disc {
 @builtin(position) clip:vec4f,
 @location(0) rgb:vec3f,
 @location(1) local:vec2f
}
@vertex fn surfel(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Disc{
 let size=textureDimensions(surface);
 let stride=u32(C.z.w);
 let width=(size.x+stride-1u)/stride;
 let p=vec2i(vec2u(id%width,id/width)*stride);
 let d=textureLoad(surface,p,0);
 let q=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
 if(d<=0.){return Disc(vec4f(0.,0.,-1.,1.),vec3f(0.),q);}
 let h=hit(p,d);
 let centre=C.relative*vec4f(h,1.);
 let radius=clamp(-h.z/max(.0001,centre.w),.5,5.)*C.z.w*1.7;
 let clip=vec4f(centre.xy+q*radius*centre.w/vec2f(size),centre.zw);
 return Disc(clip,textureLoad(colour,p,0).rgb,q);
}
@fragment fn splat(s:Disc)->@location(0) vec4f{
 if(dot(s.local,s.local)>1.){discard;}
 return vec4f(s.rgb,1.);
}
@group(0) @binding(3) var<storage,read_write> samplePoint:vec4f;
@compute @workgroup_size(1) fn query(){
 let p=vec2i(samplePoint.xy);
 let d=textureLoad(surface,p,0);
 samplePoint=select(vec4f(0.),vec4f(hit(p,d),d),d>0.);
}`;function Ei(e,t){const r=GPUTextureUsage,a=GPUBufferUsage,i=e.createShaderModule({label:"Atlas · retained surface",code:qi}),s={frames:0,captures:0,reused:0,samples:0,mode:"live"},n=Mi(e,t,s),u=e.createBuffer({size:96,usage:a.UNIFORM|a.COPY_DST}),c=(g,z,m=!1)=>e.createRenderPipeline({layout:"auto",label:"Atlas "+z,vertex:{module:i,entryPoint:g},fragment:{module:i,entryPoint:z,targets:[{format:t}]},...m?{primitive:{topology:"triangle-strip"},depthStencil:{format:Ut,depthWriteEnabled:!0,depthCompare:Ie("less")}}:{}}),d=c("screen","light"),h=c("surfel","splat",!0),o=e.createComputePipeline({layout:"auto",compute:{module:i,entryPoint:"query"}});let v,f,M,x,l="live",p,y;function w(){n.reset(),x=p=y=f=null,M?.destroy(),M=null}function S(g,z){return(v?.width!==g||v.height!==z)&&(w(),v?.destroy(),v=e.createTexture({label:"Atlas · colour",size:[g,z],format:t,usage:r.RENDER_ATTACHMENT|r.TEXTURE_BINDING|r.COPY_SRC|r.COPY_DST})),v}const P=()=>[{binding:1,resource:f.createView()},{binding:2,resource:{buffer:u}}];function _(g,z,m,k,q,E=1){const R=_i(k,q),L=l==="points"||l==="trail"?h:d;m?(f!==m&&(p=null),f=m,x={matrix:k.matrixWorld.clone(),lens:ts(R)},l==="survey"&&n.record(g,v,f,x,E),s.captures++):s.reused++;const{width:C,height:U}=v,O=L===h?Math.max(1,Math.ceil(Math.sqrt(C*U/53e4))):1,D=Math.ceil(C/O)*Math.ceil(U/O),B=R.clone().multiply(k.matrixWorldInverse.clone().multiply(x.matrix));e.queue.writeBuffer(u,0,new Float32Array([...B.elements,...x.lens,za.indexOf(l),O])),(!p||y!==L)&&(p=e.createBindGroup({layout:L.getBindGroupLayout(0),entries:[{binding:0,resource:v.createView()},...P()]}),y=L);const F={colorAttachments:[{view:z.createView(),loadOp:"clear",storeOp:"store",clearValue:[.012,.024,.042,1]}]};L===h&&(M??=e.createTexture({size:[C,U],format:Ut,usage:r.RENDER_ATTACHMENT}),F.depthStencilAttachment={view:M.createView(),depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:or});const I=g.beginRenderPass(F),Z=l==="trail"&&s.slots>0;Z?n.draw(I,k,R):(I.setPipeline(L),I.setBindGroup(0,p),L===h?I.draw(4,D):I.draw(3)),I.end(),s.frames++,s.samples=Z?s.worldSamples:D,s.mode=l}async function A(g=.5,z=.5){if(!x||!(g>=0&&g<1&&z>=0&&z<1))return null;const m=x,k=e.createBuffer({size:16,usage:a.STORAGE|a.COPY_SRC|a.COPY_DST}),q=e.createBuffer({size:16,usage:a.MAP_READ|a.COPY_DST});try{e.queue.writeBuffer(k,0,new Float32Array([Math.floor(v.width*g),Math.floor(v.height*z),0,0]));const E=e.createCommandEncoder(),R=E.beginComputePass();R.setPipeline(o),R.setBindGroup(0,e.createBindGroup({layout:o.getBindGroupLayout(0),entries:[...P(),{binding:3,resource:{buffer:k}}]})),R.dispatchWorkgroups(1),R.end(),E.copyBufferToBuffer(k,0,q,0,16),e.queue.submit([E.finish()]),await q.mapAsync(GPUMapMode.READ);const[L,C,U,O]=new Float32Array(q.getMappedRange());if(!O)return null;const D=m.matrix.elements;return{point:[0,1,2].map(B=>D[B]*L+D[B+4]*C+D[B+8]*U+D[B+12]),range:Math.hypot(L,C,U),depth:O}}finally{q.destroy(),k.destroy()}}return{target:S,resolve:_,probe:A,stats:s,reset:w,get mode(){return l},set mode(g){!za.includes(g)||g===l||((g==="live"||g==="survey"||g==="source"||g==="depth")&&n.reset(),l=g)},get held(){return(l==="points"||l==="trail")&&!!x},dispose(){w(),v?.destroy(),u.destroy()}}}function Ri(e,t,r){const a=(i,s)=>Math.hypot(...i.map((n,u)=>n-s[u]));return a(e.eye,t.eye)<=r&&["rt","up","fw"].every(i=>a(e[i],t[i])<=.025)}function Ui(e,t,{maxShift:r=0}={}){let a,i,s,n,u,c;const d=GPUTextureUsage,h=d.COPY_DST|d.COPY_SRC|d.TEXTURE_BINDING,o={hits:0,builds:0,bytes:0,splats:0,records:0,replays:0,worldBytes:0,pending:!1};function v(){s=c=null,u=o.pending=!1,o.splats=0}function f(){v(),n?.release(),i?.destroy(),a?.destroy(),n=a=i=null,o.bytes=o.worldBytes=0}function M(x,l,p,y,w){const S=[l.width,l.height];x.copyTextureToTexture({texture:l},{texture:y},S),x.copyTextureToTexture({texture:p},{texture:w},S)}return{stats:o,release:f,invalidate:v,draw(x,l,p,y,w,S,P=!0){const{width:_,height:A}=p,{eye:g,rt:z,up:m,fw:k,f:q,lens:E=[A/(_*q),1/q,0,0],depth:R=[0,.018]}=l,L=[_,A,...E,...R,w].join("/"),C=[...g,...z,...m,...k].join("/"),U=C===c;if(c=C,o.pending=!1,L===s?.id){if(C===s.key){M(x,a,i,p,y),o.hits++;return}if(P&&!U&&r>0&&s.age<8&&o.splats&&Ri(s,l,r)){n??=Ai(e,a,i),o.worldBytes=n.bytes,u||(n.record(x,s),o.records++,u=!0),n.draw(x,{...l,lens:E,depth:R},s.eye,p,y),s.age++,o.replays++,o.pending=!0;return}}if(S(),_!==a?.width||A!==a?.height){f();const O=_*A*(t==="rgba16float"?12:8);if(O>32*1024*1024)return;const D=[_,A];a=e.createTexture({size:D,format:t,usage:h}),i=e.createTexture({size:D,format:"depth32float",usage:h}),o.bytes=O}M(x,p,y,a,i),s={id:L,key:C,age:0,eye:[...g],rt:[...z],up:[...m],fw:[...k],lens:[...E],depth:[...R]},u=!1,o.splats=r>0&&_*A<=es?_*A:0,o.builds++}}}const ka=Object.freeze({desktop:{under:28,steps:12,near:4,far:8},mac:{under:28,steps:12,near:4,far:8},"desktop-low":{under:28,steps:12,near:4,far:8},"ios-tablet":{under:14,steps:6,near:0,far:0},"ios-phone":{under:14,steps:6,near:0,far:0},phone:{under:14,steps:6,near:0,far:0},"phone-low":{under:14,steps:6,near:0,far:0},quest:{under:14,steps:6,near:0,far:0}}),Er=64,Ci=`
fn grainOf(d:vec3f,n:vec3f,g:f32)->vec3f{ return (d + (((4. * min(max(g, 0.), (1. / 4.))) * (d * (1. - d))) * n)); }
fn softOf(c:vec3f,l:vec3f,r:vec3f,u:vec3f,b:vec3f,w:f32)->vec3f{ return (c + (min(max(w, 0.), (1. / 4.)) * (((l + r) + (u + b)) - (4. * c)))); }
`,Di=Object.freeze({grain:.034,soft:.11,halo:.1,fade:.014}),Tl=Object.freeze({grain:1,soft:1,halo:1,fade:1}),Gi=e=>ka[e]??ka.desktop;function Li(e,{height:t,time:r=0,still:a=!1,tier:i="desktop"}){if(!e)return{film:[0,0,0,1],lens:[0,0,0,0]};const{near:s,far:n}=Gi(i),u=c=>Math.max(0,Number(e[c])||0)*Di[c];return{film:[u("grain"),u("fade"),a?0:Math.floor(r*12)%4096,Math.max(1,Math.round(t/1100))],lens:[u("soft"),u("halo"),u("soft")>0?s:0,u("halo")>0?n:0]}}const Bi=`
fn faded(d:vec3f,fade:f32)->vec3f{ return fade*vec3f(1.,.94,.88)+d*(1.-fade); }
`,Fi=Ci+Bi+`
// Four random bytes make three differences; the other half of a tile has the same bytes the other way round, so one number for each point is enough.
fn filmNoise(p:vec2u,turn:u32)->vec3f{ var v=(p.x&${Er-1}u)|((p.y&${2*Er-1}u)<<7u)|(turn<<14u); v=v*747796405u+2891336453u; v=((v>>((v>>28u)+4u))^v)*277803737u; v=(v>>22u)^v; let q=unpack4x8unorm(v); return (q.xyz-q.yzw)*select(1.,-1.,(p.x&${Er}u)!=0u); }
fn grained(d:vec3f,at:vec2f,film:vec4f)->vec3f{
 if(film.x+film.y<=0.){return d;} let b=faded(d,film.y); if(film.x<=0.){return b;} let n=filmNoise(vec2u(at/film.w),u32(film.z));
 return grainOf(b,mix(vec3f(n.x),n,.30),film.x); }
`,Oi=`
fn lensed(c:vec3f,p:vec2i,height:f32,lens:vec4f)->vec3f{
 var o=c; if(lens.z>0.){ let r=max(1,i32(round(height/1300.))); o=softOf(c,at(p-vec2i(r,0)),at(p+vec2i(r,0)),at(p-vec2i(0,r)),at(p+vec2i(0,r)),lens.x); }
 // Red light goes farthest in film: a warm, weak ring round points that are nearly white.
 let n=i32(lens.w); if(n>0){ var s=vec3f(0.); for(var i=0;i<n;i++){ let a=f32(i)*2.39996+.6; let r=height*.0145*sqrt((f32(i)+.5)/f32(n)); let q=at(p+vec2i(round(r*vec2f(cos(a),sin(a))))); s+=min(max(q-vec3f(.72),vec3f(0.)),vec3f(2.)); } o+=s/f32(n)*lens.y*vec3f(1.6,.62,.26); }
 return o; }
`,ji=Fi+Oi+`
struct F {
  res: vec4f,       // width, height, 1 / width, 1 / height
  cam: vec4f,       // near, far, metres a world unit, input is linear (1) or display (0)
  tone: vec4f,      // exposure, curve (0 neutral, 1 aces, 2 agx, 3 drift, 4 person), S curve, saturation
  gain: vec4f,      // white balance (linear), time s
  shadowMul: vec4f, // split toning: shadows multiply, amount
  shadowAdd: vec4f, // shadows add; w: a second curve (the Earth -1 glitch easing out, looks.js blendFinish)
  highMul: vec4f,   // highlights multiply; w: how much of the second curve
  fade: vec4f,      // faded blacks: add rgb, multiply
  haze: vec4f,      // haze colour (display), strength
  fx: vec4f,        // contact shade, its radius (px), vignette, depth of field (0 or 1)
  glowTint: vec4f,  // glow tint, gain
  glowSel: vec4f,   // threshold (linear luminance), knee (x threshold), spread, glow on (0 or 1)
  glitch: vec4f,    // hue turn (turns), colour split (px), band (0 off .. 1 full), band period s
  water: vec4f,     // under water: the water's colour (linear light, lit), on (0 or 1)
  waterSigma: vec4f, // its extinction per metre (rgb)
  grain: vec4f,     // film.js: grain, blacks, turn of the noise, points for each grain
  lens: vec4f,      // softness, ring, near and far reads
}
@group(0) @binding(0) var image: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var glowTex: texture_2d<f32>;
@group(0) @binding(3) var<uniform> P: F;
@group(0) @binding(4) var depthTex: texture_depth_2d;
@group(0) @binding(5) var softTex: texture_2d<f32>;

struct Screen { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn tri(@builtin(vertex_index) i: u32) -> Screen {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Screen(vec4f(p * 2.0 - 1.0, 0.0, 1.0), vec2f(p.x, 1.0 - p.y));
}

fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
fn decode(x: vec3f) -> vec3f {
  let c = max(x, vec3f(0.0));
  return select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045));
}
fn encode(x: vec3f) -> vec3f {
  let c = clamp(x, vec3f(0.0), vec3f(1.0));
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}
// The input as linear light (an 8-bit scene target holds display levels).
fn lin(c: vec3f) -> vec3f { return select(decode(c), c, P.cam.w > 0.5); }
fn at(p: vec2i) -> vec3f { return lin(textureLoad(image, clamp(p, vec2i(0), vec2i(P.res.xy) - 1), 0).rgb); }
fn sceneAt(uv: vec2f) -> vec3f { return lin(textureSampleLevel(image, smp, uv, 0.0).rgb); }

// ---- glow: the bright light, at a quarter of the size (4 filtered taps, a sixteenth of the pixels)
// The quarter-size pass: the glow's bright light (location 0) and a soft copy of the scene for the depth of field
// (location 1), from the same four filtered taps (each the mean of 2 x 2 pixels: a 4 x 4 box).
struct Quarter { @location(0) glow: vec4f, @location(1) soft: vec4f }
fn hotOf(c: vec3f) -> vec3f { return min(c, vec3f(40.0)) * smoothstep(P.glowSel.x, P.glowSel.x * P.glowSel.y, luma(c)); }
@fragment fn pickGlow(in: Screen) -> Quarter {
  let d = 1.0 / vec2f(textureDimensions(image));
  let q = vec2f(d.x, -d.y);
  let a = sceneAt(in.uv + d);
  let b = sceneAt(in.uv - d);
  let e = sceneAt(in.uv + q);
  let f = sceneAt(in.uv - q);
  return Quarter(vec4f(0.25 * (hotOf(a) + hotOf(b) + hotOf(e) + hotOf(f)), 1.0), vec4f(0.25 * (a + b + e + f), 1.0));
}
fn spread(uv: vec2f) -> vec3f { return textureSampleLevel(glowTex, smp, uv, 0.0).rgb; }
fn glowAt(uv: vec2f) -> vec3f {
  let d = 1.0 / vec2f(textureDimensions(image));
  let r = d * clamp(0.0055 / d.y, 3.5, 8.0) * max(P.glowSel.z, 1.0);
  let a = vec2f(r.x, 0.0);
  let b = vec2f(0.0, r.y);
  let a2 = a * 2.2;
  let b2 = b * 2.2;
  return 0.2 * spread(uv) + 0.1 * (spread(uv + a) + spread(uv - a) + spread(uv + b) + spread(uv - b)) +
    0.05 * (spread(uv + a + b) + spread(uv - a - b) + spread(uv + a - b) + spread(uv - a + b)) +
    0.05 * (spread(uv + a2) + spread(uv - a2) + spread(uv + b2) + spread(uv - b2));
}

// ---- depth (reversed Z, depth.js: 1 near, 0 far, sky 0): view distance in world units
fn viewZ(px: vec2i) -> f32 {
  let s = vec2i(textureDimensions(depthTex)) - 1;
  let z = textureLoad(depthTex, clamp(px, vec2i(0), s), 0);
  return P.cam.x * P.cam.y / max(z * (P.cam.y - P.cam.x) + P.cam.x, 1e-9);
}
fn isSky(px: vec2i) -> bool {
  let s = vec2i(textureDimensions(depthTex)) - 1;
  return textureLoad(depthTex, clamp(px, vec2i(0), s), 0) <= 0.0;
}

// ---- tone curves: linear light in, display-referred linear (0..1) out
fn neutralCurve(c: vec3f) -> vec3f {
  let start = 0.76;
  let peak = max(c.r, max(c.g, c.b));
  if (peak < start) { return c; }
  let d = 1.0 - start;
  let newPeak = 1.0 - d * d / (peak + d - start);
  let g = 1.0 - 1.0 / (0.15 * (peak - newPeak) + 1.0);
  return mix(c * (newPeak / peak), vec3f(newPeak), g);
}
fn acesCurve(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}
fn agxContrast(x: vec3f) -> vec3f {
  let x2 = x * x;
  let x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
fn agxCurve(c0: vec3f) -> vec3f {
  let toRec2020 = mat3x3f(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  let fromRec2020 = mat3x3f(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  let inset = mat3x3f(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  let outset = mat3x3f(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  let minEv = -12.47393;
  let maxEv = 4.026069;
  var c = inset * (toRec2020 * c0);
  c = clamp((log2(max(c, vec3f(1e-10))) - minEv) / (maxEv - minEv), vec3f(0.0), vec3f(1.0));
  c = agxContrast(c);
  c = outset * c;
  c = pow(max(vec3f(0.0), c), vec3f(2.2));
  return clamp(fromRec2020 * c, vec3f(0.0), vec3f(1.0));
}
// Linear light to display levels with the look's curve (and a second curve mixed in while a look eases out).
fn toneMap(c: vec3f) -> vec3f {
  let d = curveOf(c, i32(P.tone.y + 0.5));
  if (P.highMul.w > 0.0) { return mix(d, curveOf(c, i32(P.shadowAdd.w + 0.5)), P.highMul.w); }
  return d;
}
fn curveOf(c: vec3f, k: i32) -> vec3f {
  if (k == 1) { return encode(acesCurve(c)); }
  if (k == 2) { return encode(agxCurve(c)); }
  // Drift City: ACES of 1.05 x, then a 2.2 gamma (post.wgsl comp)
  if (k == 3) { return pow(acesCurve(c * 1.05), vec3f(1.0 / 2.2)); }
  // the neutral curve with its toe
  if (k == 4) { let x = min(c.r, min(c.g, c.b)); return encode(neutralCurve(max(c - select(0.04, x - 6.25 * x * x, x < 0.08), vec3f(0.0)))); }
  return encode(neutralCurve(c));
}

// Turn the hue about the grey axis (YIQ), by a share of a full turn.
fn hueTurn(c: vec3f, turns: f32) -> vec3f {
  let y = dot(c, vec3f(0.299, 0.587, 0.114));
  let i = dot(c, vec3f(0.596, -0.274, -0.322));
  let q = dot(c, vec3f(0.211, -0.523, 0.312));
  let a = turns * 6.2831853;
  let i2 = i * cos(a) - q * sin(a);
  let q2 = i * sin(a) + q * cos(a);
  return max(vec3f(y + 0.956 * i2 + 0.621 * q2, y - 0.272 * i2 - 0.647 * q2, y - 1.106 * i2 + 1.703 * q2), vec3f(0.0));
}

const RING = array<vec2f, 8>(vec2f(1.0, 0.0), vec2f(0.7071, 0.7071), vec2f(0.0, 1.0), vec2f(-0.7071, 0.7071),
  vec2f(-1.0, 0.0), vec2f(-0.7071, -0.7071), vec2f(0.0, -1.0), vec2f(0.7071, -0.7071));

@fragment fn finish(in: Screen) -> @location(0) vec4f {
  var uv = in.uv;
  let px = vec2i(in.pos.xy);
  // Earth -1: one band slides down the view, a few pixels sideways (smooth, no flicker; the same frame for both eyes)
  if (P.glitch.z > 0.0) {
    let y = fract(P.gain.w / max(P.glitch.w, 1.0));
    let band = smoothstep(0.0, 0.02, uv.y - y) * (1.0 - smoothstep(0.03, 0.05, uv.y - y));
    uv.x += band * 6.0 * P.glitch.z * P.res.z;
  }
  var c = sceneAt(uv);
  if (P.glitch.y > 0.0) {
    let o = vec2f(P.glitch.y * P.res.z, 0.0);
    c = vec3f(sceneAt(uv + o).r, c.g, sceneAt(uv - o).b);
  }
  if (P.lens.z + P.lens.w > 0.0) { c = lensed(c, px, P.res.y, P.lens); }
  let open = isSky(px);
  var dep = 1e9;
  if (!open && (P.fx.x > 0.0 || P.haze.w > 0.0 || P.fx.w > 0.5 || P.water.w > 0.5)) { dep = viewZ(px); }
  // depth of field (Drift's focus and circle of confusion, post.wgsl comp: focus on the nearest of four taps round
  // the middle, 3 to 900 m; depths in metres, P.cam.z a world unit). The blur is Drift's own (below); the soft
  // quarter-size copy blurred 2 to 4 render pixels whatever the render scale, several times Drift's disc on a phone.
  if (P.fx.w > 0.5) {
    let size = vec2f(textureDimensions(depthTex));
    let mid = vec2i(size * 0.5);
    let o = vec2i(size * vec2f(0.04, 0.05));
    let m = P.cam.z;
    let fd = clamp(min(min(viewZ(mid), viewZ(mid - vec2i(o.x, 0))), min(viewZ(mid + vec2i(o.x, 0)), viewZ(mid + vec2i(0, o.y)))) * m, 3.0, 900.0);
    let d = select(min(dep * m, 1200.0), 1200.0, open);
    let coc = clamp(abs(1.0 / max(d, 0.3) - 1.0 / fd) * fd * 0.75 - 0.12, 0.0, 1.0);
    // Drift's blur: 8 taps in a disc of coc x 3.2 / 720 of the picture's height (the same share at any render
    // scale), a tap nearer than 0.7 of this pixel's distance weighted 0.15 (no sharp foreground over a soft back)
    if (coc > 0.02) {
      let rad = coc * 3.2 / 720.0 * vec2f(P.res.y * P.res.z, 1.0);
      var acc = c;
      var wsum = 1.0;
      for (var k = 0; k < 8; k++) {
        let a = f32(k) * 2.3998 + 0.5;
        let tuv = uv + vec2f(cos(a), sin(a)) * sqrt((f32(k) + 0.5) / 8.0) * rad;
        let w = select(1.0, 0.15, viewZ(vec2i(tuv * size)) < dep * 0.7);
        acc += sceneAt(tuv) * w;
        wsum += w;
      }
      c = mix(c, acc / wsum, smoothstep(0.0, 0.6, coc));
    }
  }
  if (!open) {
    // contact shade: nearer by 0.4 % to 12 % of the distance in an 8-tap ring (no noise)
    if (P.fx.x > 0.0) {
      var occ = 0.0;
      var ring = RING;
      for (var i = 0; i < 8; i++) {
        let r = ring[i] * P.fx.y * select(1.0, 0.5, (i & 1) == 1);
        let zi = viewZ(px + vec2i(r));
        let dd = (dep - zi) / dep;
        occ += smoothstep(0.004, 0.02, dd) * (1.0 - smoothstep(0.06, 0.12, dd));
      }
      c *= 1.0 - P.fx.x * 0.55 * clamp(occ / 5.0, 0.0, 1.0);
    }
    // aerial haze past 800 m, thin (the worlds have fog of their own)
    if (P.haze.w > 0.0) {
      let metres = dep * P.cam.z;
      let f = (1.0 - exp(-max(metres - 800.0, 0.0) / 9000.0)) * P.haze.w;
      c = mix(c, decode(P.haze.rgb), clamp(f, 0.0, 0.6));
    }
  }
  // under water: the light from each pixel crosses the water to the eye (Beer-Lambert per channel) and the water
  // adds its own lit colour; the sky (no depth) is all water. The surface seen from below wrote its depth, so the
  // sky through Snell's window takes the water up to the surface.
  if (P.water.w > 0.5) {
    let tw = exp(-P.waterSigma.rgb * select(dep * P.cam.z, 1e4, open));
    c = c * tw + P.water.rgb * (1.0 - tw);
  }
  if (P.glowSel.w > 0.5) { c += glowAt(uv) * P.glowTint.rgb * P.glowTint.w; }
  c *= P.tone.x * P.gain.rgb;
  // to display levels: the curve (a float input) or the levels as they are (an 8-bit input, already clipped)
  var d = select(encode(c), toneMap(c), P.cam.w > 0.5);
  // the grade, in display levels
  d = mix(d, d * d * (3.0 - 2.0 * d), P.tone.z);
  d = max(mix(vec3f(luma(d)), d, P.tone.w), vec3f(0.0));
  if (P.shadowMul.w > 0.0) {
    let l = luma(d);
    d = mix(d, d * P.shadowMul.rgb + P.shadowAdd.rgb, (1.0 - smoothstep(0.0, 0.45, l)) * P.shadowMul.w);
    d = mix(d, d * P.highMul.rgb, smoothstep(0.45, 1.0, l) * P.shadowMul.w);
  }
  d = d * P.fade.w + P.fade.rgb;
  if (P.glitch.x != 0.0) { d = hueTurn(d, P.glitch.x); }
  // Drift's vignette: 1 - v + v (16 x y (1 - x) (1 - y))^0.2
  let q = in.uv;
  d *= 1.0 - P.fx.z + P.fx.z * pow(max(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.0), 0.2);
  d = grained(clamp(d, vec3f(0.0), vec3f(1.0)), in.pos.xy, P.grain);
  // a fixed dither (interleaved gradient noise on the pixel grid: it does not move) against banding in 8 bits
  let n = fract(52.9829189 * fract(dot(in.pos.xy, vec2f(0.06711056, 0.00583715))));
  d += (n - 0.5) / 255.0;
  return vec4f(clamp(d, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;function Ni(e,{width:t,height:r,near:a=.1,far:i=1e3,metres:s=1,linearInput:n=!0,time:u=0,dpr:c=1,tier:d="desktop",still:h=!1},o=new Float32Array(68)){const v=Li(e.film,{height:r,time:u,tier:d,still:h}),f=e.split,M=e.fade??{mul:1,add:[0,0,0]},x=e.glow&&!n?{...e.glow,threshold:Math.min(e.glow.threshold,.55),knee:1/Math.min(e.glow.threshold,.55)}:e.glow,l=e.glitch;return o.set([t,r,1/t,1/r,a,i,s,n?1:0,e.exposure,e.curve,e.scurve,e.sat,...e.gain,u,...f?f.shadowMul:[1,1,1],f?f.amount:0,...f?f.shadowAdd:[0,0,0],e.curve2??e.curve,...f?f.highMul:[1,1,1],e.curveMix??0,...M.add,M.mul,...e.hazeColor,e.haze,e.ao,6*c,e.vignette,e.focus?1:0,...x?x.tint:[0,0,0],x?x.gain:0,x?x.threshold:1,x?x.knee:2,x?x.spread:1,x?1:0,l?l.hue:0,l?l.chroma*c:0,l?Math.max(0,Math.min(1,Number(l.band)||0)):0,l?l.period:14,...e.water?e.water.color:[0,0,0],e.water?1:0,...e.water?e.water.sigma:[0,0,0],0,...v.film,...v.lens]),o}function Ma(e,{sceneFormat:t,displayFormat:r}){const a=e.createShaderModule({label:"Compositor finish",code:ji}),i=/float/.test(t),s=i?t:"rgba16float",n=e.createBindGroupLayout({label:"Compositor finish",entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"depth"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]}),u=e.createPipelineLayout({bindGroupLayouts:[n]}),c=(m,...k)=>e.createRenderPipeline({label:"Compositor finish · "+m,layout:u,vertex:{module:a,entryPoint:"tri"},fragment:{module:a,entryPoint:m,targets:k.map(q=>({format:q}))}}),d=c("pickGlow",s,s),h=new Map,o=m=>h.get(m)??h.set(m,c("finish",m)).get(m),v=e.createSampler({minFilter:"linear",magFilter:"linear"}),f=e.createBuffer({label:"Compositor finish",size:272,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),M=new Float32Array(68),x=e.createTexture({size:[1,1],format:s,usage:GPUTextureUsage.TEXTURE_BINDING}),l=e.createTexture({size:[1,1],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING});let p=null,y=null,w=null,S=new Map,P=0,_=0;function A(){p?.destroy(),y?.destroy(),w?.destroy(),p=y=w=null,S=new Map}function g(m,k){const q=(m?"depth":"none")+"|"+k,E=S.get(q);if(E&&E.depth===m)return E.group;const R=e.createBindGroup({layout:n,entries:[{binding:0,resource:p.createView()},{binding:1,resource:v},{binding:2,resource:(k?y:x).createView()},{binding:3,resource:{buffer:f}},{binding:4,resource:(m??l).createView()},{binding:5,resource:(k?w:x).createView()}]});return S.set(q,{depth:m,group:R}),R}function z(m,k,q,E,R){const L=[E].flat().map(U=>({view:U.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]})),C=m.beginRenderPass({label:R,colorAttachments:L});C.setPipeline(k),C.setBindGroup(0,q),C.draw(3),C.end()}return{linearInput:i,target(m,k){return(!p||p.width!==m||p.height!==k)&&(A(),p=e.createTexture({label:"Scene colour ("+t+") "+ ++P,size:[m,k],format:t,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC|GPUTextureUsage.COPY_DST}),y=e.createTexture({label:"Finish glow",size:[Math.ceil(m/4),Math.ceil(k/4)],format:s,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),w=e.createTexture({label:"Finish soft copy",size:[Math.ceil(m/4),Math.ceil(k/4)],format:s,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})),p},needsDepth:m=>!!m&&(m.ao>0||m.haze>0||m.focus||!!m.water),resolve(m,k,q,{depth:E=null,camera:R=null,metres:L=1,dpr:C=1,time:U=0}={}){_++;const O=E?q:{...q,ao:0,haze:0,focus:!1};Ni(O,{width:p.width,height:p.height,near:R?.near??.1,far:R?.far??1e3,metres:L,linearInput:i,time:U,dpr:C,tier:O.tier,still:!!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches},M),e.queue.writeBuffer(f,0,M);const D=!!O.glow;D&&z(m,d,g(null,!1),[y,w],"Compositor finish · quarter"),z(m,o(k.format),g(E,D),k,"Compositor finish")},stats:()=>({frames:_,size:p?[p.width,p.height]:null,format:t}),release:A,dispose(){A(),x.destroy(),l.destroy(),f.destroy()}}}const He=e=>Object.freeze({exposure:1,gain:[1,1,1],scurve:0,sat:1,split:null,fade:null,haze:{color:[.72,.78,.86],share:1},glow:null,vignette:.2,focus:!1,glitch:null,...e}),Rr={scurve:.28,sat:1.2,split:{shadowMul:[.82,.95,1.08],shadowAdd:[.015,.03,.045],highMul:[1.08,.98,.86],amount:1},fade:{mul:.93,add:[.035,.03,.045]}},Ur={threshold:1.3,knee:3.1,gain:1,tint:[.36,.3,.24],spread:2},Pa=Object.freeze({neutral:He({label:"Neutral",curve:"neutral",vignette:0}),day:He({label:"Day",curve:"aces",exposure:.9,scurve:.06,sat:1.06,glow:{threshold:1.4,knee:3,gain:.25,tint:[1,.97,.92],spread:1},vignette:.18}),plain:He({label:"Plain (the world’s own tone)",curve:"neutral",haze:{color:[.72,.78,.86],share:0},vignette:0}),portrait:He({label:"Portrait",curve:"person",exposure:.95,gain:[.922,1.018,1.13],scurve:.17,sat:.97,haze:{color:[.72,.78,.86],share:0},vignette:.32}),"portrait-dusk":He({label:"Portrait, dusk",curve:"person",exposure:.74,gain:[1.05,.98,.93],scurve:.08,sat:.96,split:{shadowMul:[.9,.97,1.08],shadowAdd:[.004,.008,.02],highMul:[1.03,.99,.94],amount:.8},haze:{color:[.86,.68,.6],share:0},glow:{threshold:.8,knee:3,gain:.18,tint:[1,.85,.7],spread:1.8},vignette:.35}),dusk:He({label:"Dusk",curve:"aces",exposure:1.15,gain:[1.06,.98,.9],scurve:.12,sat:1.1,haze:{color:[.86,.68,.6],share:1},glow:{threshold:1,knee:3,gain:.5,tint:[1,.85,.65],spread:1.4},vignette:.25}),night:He({label:"Night",curve:"aces",exposure:1.3,gain:[.94,.98,1.08],scurve:.1,sat:1.05,haze:{color:[.1,.12,.18],share:1},glow:{threshold:.8,knee:3,gain:.8,tint:[1,.9,.75],spread:1.4},vignette:.25}),"london-dusk":He({label:"London dusk",curve:"agx",exposure:1.6,gain:[1.2,.98,.8],scurve:.3,sat:1.45,split:{shadowMul:[.8,.94,1.16],shadowAdd:[.01,.02,.045],highMul:[1.12,.97,.8],amount:1},fade:{mul:.95,add:[.02,.016,.032]},haze:{color:[.95,.62,.46],share:1.3},glow:{threshold:.6,knee:2.2,gain:1.1,tint:[1,.74,.48],spread:1.8},vignette:.36}),"london-night":He({label:"London night",curve:"agx",exposure:1.7,gain:[.95,.98,1.06],scurve:.18,sat:1.25,split:{shadowMul:[.88,.95,1.12],shadowAdd:[.006,.01,.026],highMul:[1.08,.98,.86],amount:1},haze:{color:[.1,.12,.2],share:1},glow:{threshold:.7,knee:3,gain:.9,tint:[1,.82,.6],spread:1.6},vignette:.3}),"greenwich-morning":He({label:"Greenwich morning",curve:"neutral",exposure:1.05,gain:[1.04,1,.93],scurve:.1,sat:1.08,split:{shadowMul:[.93,.98,1.07],shadowAdd:[.006,.01,.018],highMul:[1.05,1,.92],amount:.7},fade:{mul:.96,add:[.022,.022,.026]},haze:{color:[.9,.88,.84],share:1.4},glow:{threshold:1.2,knee:3,gain:.35,tint:[1,.9,.74],spread:1.4},vignette:.2}),"titan-day":He({label:"Titan, amber day",curve:"drift",...Rr,haze:{color:[.52,.36,.2],share:0},glow:{...Ur,threshold:1.1},vignette:.26,focus:!0}),"titan-dusk":He({label:"Titan, dusk",curve:"drift",...Rr,haze:{color:[.42,.24,.16],share:0},glow:{...Ur,threshold:.8,knee:3},vignette:.26,focus:!0}),"titan-night":He({label:"Titan, night market",curve:"drift",...Rr,haze:{color:[.1,.09,.14],share:0},glow:{...Ur,threshold:.6,knee:3},vignette:.26,focus:!0}),"earth-1-glitch":He({label:"Earth -1, glitch",curve:"agx",exposure:1.05,scurve:.28,sat:1.35,split:{shadowMul:[1.08,.86,1.12],shadowAdd:[.02,0,.03],highMul:[.9,1.04,1.1],amount:1},haze:{color:[.62,.42,.8],share:.5},glow:{threshold:1,knee:3,gain:.5,tint:[.85,.6,1],spread:1.4},vignette:.3,glitch:{hue:.42,chroma:1.5,band:1,period:14}})}),Ii=Object.freeze([{look:"earth-1-glitch",when:{body:"earth-1",unless:"earth1_clear"}},{look:"titan-night",when:{body:"titan",time:"night"}},{look:"titan-dusk",when:{body:"titan",time:"dusk"}},{look:"titan-day",when:{body:"titan"}},{look:"greenwich-morning",when:{world:["moglob","london"],near:{lat:51.4806,lon:-.0055,km:2.2},time:"morning"}},{look:"london-night",when:{world:["moglob","london"],time:"night"}},{look:"london-dusk",when:{world:["moglob","london"],time:"dusk"}},{look:"night",when:{time:"night"}},{look:"dusk",when:{time:"dusk"}},{look:"day",when:{}}]),Vi=(e,t)=>{const r=Math.PI/180,a=(t.lon-e.lon)*r*Math.cos((e.lat+t.lat)/2*r),i=(t.lat-e.lat)*r;return 6371*Math.hypot(a,i)};function rs(e,t){if(e.body&&t.body!==e.body||e.unless&&t.vars?.[e.unless]===!0||e.world&&!e.world.includes(t.world))return!1;if(e.time){const r=t.time??"day";if(!(r===e.time||e.time==="day"&&r==="morning"))return!1}return!(e.near&&(!Number.isFinite(t.lat)||!Number.isFinite(t.lon)||Vi(t,e.near)>e.near.km))}function Al(e={}){return Ii.find(t=>rs(t.when,e))?.look??"day"}function _l({look:e=null,sunUp:t=null,solarHour:r=null}={}){if(e==="snow")return"day";if(e==="day"||e==="dusk"||e==="night")return e==="day"&&r!=null&&r<11?"morning":e;if(t==null)return"day";const a=Math.asin(Math.max(-1,Math.min(1,t)))*180/Math.PI;return a<-5?"night":a<8?r!=null&&r<12?"morning":"dusk":r!=null&&r<11?"morning":"day"}const Sa=Object.freeze({desktop:{glow:1,ao:1,haze:1,focus:1,vignette:1,glitch:1},mac:{glow:1,ao:1,haze:1,focus:1,vignette:1,glitch:1},"desktop-low":{glow:1,ao:1,haze:1,focus:1,vignette:1,glitch:1},"ios-tablet":{glow:1,ao:0,haze:1,focus:1,vignette:1,glitch:1},"ios-phone":{glow:1,ao:0,haze:1,focus:1,vignette:1,glitch:1},phone:{glow:1,ao:0,haze:1,focus:1,vignette:1,glitch:1},"phone-low":{glow:0,ao:0,haze:0,focus:0,vignette:0,glitch:0},quest:{glow:1,ao:0,haze:1,focus:0,vignette:0,glitch:0},xr:{glow:0,ao:0,haze:1,focus:0,vignette:0,glitch:0}}),Wi={neutral:0,aces:1,agx:2,drift:3,person:4};function Hi(e,t,r="desktop"){const a=Pa[t]??Pa.neutral,i=Sa[r]??Sa.desktop;if(!e)return{look:"neutral",curve:0,exposure:1,gain:[1,1,1],scurve:0,sat:1,split:null,fade:null,haze:0,hazeColor:a.haze.color,ao:0,glow:null,focus:!1,vignette:0,glitch:null};const s=a.glow&&i.glow>0&&e.glow>0;return{look:t,curve:Wi[a.curve]??0,exposure:a.exposure*e.exposure,gain:a.gain,scurve:a.scurve,sat:a.sat,split:a.split,fade:a.fade,haze:e.haze*a.haze.share*i.haze,hazeColor:a.haze.color,ao:e.ao*i.ao,glow:s?{...a.glow,gain:a.glow.gain*e.glow}:null,focus:i.focus>0&&(e.focus==="on"||e.focus==="auto"&&!!a.focus),vignette:a.vignette*e.vignette*i.vignette,glitch:a.glitch&&i.glitch>0?a.glitch:a.glitch?{...a.glitch,chroma:0,band:0}:null}}const Ke=(e,t,r)=>t+(e-t)*r,At=(e,t,r)=>e.map((a,i)=>Ke(a,t[i],r)),Ta={shadowMul:[1,1,1],shadowAdd:[0,0,0],highMul:[1,1,1],amount:0},Aa={mul:1,add:[0,0,0]};function ql(e,t,r,{still:a=!1}={}){const i=f=>a&&f.glitch?{...f,glitch:{...f.glitch,chroma:0,band:0}}:f;if(r>=1)return i(e);if(r<=0)return t;const s=e.split??Ta,n=t.split??Ta,u=e.fade??Aa,c=t.fade??Aa,d=e.glow,h=t.glow,o=d||h?{threshold:Ke((d??h).threshold,(h??d).threshold,r),knee:Ke((d??h).knee,(h??d).knee,r),gain:Ke(d?.gain??0,h?.gain??0,r),tint:At((d??h).tint,(h??d).tint,r),spread:Ke((d??h).spread,(h??d).spread,r)}:null,v=e.glitch;return{...t,look:t.look,curve:t.curve,curve2:e.curve,curveMix:e.curve===t.curve?0:r,exposure:Ke(e.exposure,t.exposure,r),gain:At(e.gain,t.gain,r),scurve:Ke(e.scurve,t.scurve,r),sat:Ke(e.sat,t.sat,r),split:e.split||t.split?{shadowMul:At(s.shadowMul,n.shadowMul,r),shadowAdd:At(s.shadowAdd,n.shadowAdd,r),highMul:At(s.highMul,n.highMul,r),amount:Ke(s.amount,n.amount,r)}:null,fade:e.fade||t.fade?{mul:Ke(u.mul,c.mul,r),add:At(u.add,c.add,r)}:null,haze:Ke(e.haze,t.haze,r),hazeColor:At(e.hazeColor,t.hazeColor,r),ao:Ke(e.ao,t.ao,r),glow:o,vignette:Ke(e.vignette,t.vignette,r),glitch:v?{...v,hue:v.hue*r,chroma:a?0:v.chroma*r,band:a?0:(v.band??0)*r}:null}}const wr=Object.freeze({dock:Object.freeze({label:"Dock water",visibility:4,absorb:[1.15,.85,1],color:[.035,.06,.045],caustics:.6}),river:Object.freeze({label:"Tidal river",visibility:.8,absorb:[1.05,.95,1],color:[.06,.065,.045],caustics:.1}),sea:Object.freeze({label:"Coastal sea",visibility:12,absorb:[1.45,.8,.75],color:[.012,.05,.07],caustics:1})}),El=Object.freeze(["auto",...Object.keys(wr)]),Yi=Object.freeze([{water:"dock",when:{world:["moglob","london"],near:{lat:51.4955,lon:-.0385,km:.9}}},{water:"river",when:{world:["moglob","london"]}},{water:"sea",when:{}}]);function Rl(e={}){return Yi.find(t=>rs(t.when,e))?.water??"sea"}function Xi(e,t="day"){const r=wr[e]??wr.sea,a=t==="night"?.03:t==="dusk"?.35:1;return{id:wr[e]?e:"sea",sigma:r.absorb.map(i=>3/r.visibility*i),color:r.color.map(i=>i*a),caustics:r.caustics*(t==="night"?0:1),light:a}}const Zi=Object.freeze(["#0f1218","#262b38","#3d4456","#5b6478","#858c9c","#b4b8c2","#e4e2da","#fffbea","#5a3a2e","#8a4b34","#b8653e","#d99a5e","#e8c98f","#6e5a48","#2f4a2c","#4f7a3a","#86a94f","#c3d57a","#163a52","#24607e","#3f8fb0","#7cc3d6","#a9d8e6","#3a5f8f","#6b8cc9","#2e5a5e","#4f8a8a","#ffd36b","#ff9e3d","#c8402e","#8c4fa0","#1d1f3a"]),Ki=e=>[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255).toFixed(4)),$i=Zi.map(e=>"vec3f("+Ki(e).join(", ")+")").join(`,
  `),Qi=`
struct U {
  res: vec4f,   // width, height, 1 / width, 1 / height
  cam: vec4f,   // near, far, time s, flicker
  a: vec4f,     // style parameters (see each entry point)
  b: vec4f,
  dab: vec4f,   // dab pass width, height, scale, dpr
}
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var depthTex: texture_depth_2d;
@group(0) @binding(2) var aux: texture_2d<f32>;
@group(0) @binding(3) var<uniform> u: U;
@group(0) @binding(4) var smp: sampler;

const PALETTE = array<vec3f, 32>(
  ${$i}
);

@vertex fn tri(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

fn clampXY(p: vec2f) -> vec2i {
  return vec2i(clamp(p, vec2f(0.0), u.res.xy - 1.0));
}
fn col(p: vec2f) -> vec3f { return textureLoad(src, clampXY(p), 0).rgb; }
fn lum(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }
// Reversed Z (depth.js): 1 at the near plane, 0 at the far plane. View distance in world units.
fn viewZ(p: vec2f) -> f32 {
  let d = textureLoad(depthTex, clampXY(p), 0);
  let n = u.cam.x; let f = u.cam.y;
  return n * f / max(d * (f - n) + n, 1e-6);
}
// 1 / z is linear in screen space on a plane: its second difference marks creases.
fn invZ(p: vec2f) -> f32 { return 1.0 / viewZ(p); }
fn sky(p: vec2f) -> bool { return textureLoad(depthTex, clampXY(p), 0) <= 0.0; }

fn hash4(p: vec2f) -> vec4f {
  var q = fract(vec4f(p.x, p.y, p.x, p.y) * vec4f(0.1031, 0.1030, 0.0973, 0.1099));
  q = q + dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}

// ---------- pixel art. a.x art pixel (device px), a.y outline threshold
@fragment fn pixel(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let px = max(1.0, u.a.x);
  let cell = floor(pos.xy / px);
  let c0 = (cell + 0.5) * px;
  let q = px * 0.25;
  let c = (col(c0 + vec2f(-q, -q)) + col(c0 + vec2f(q, -q)) + col(c0 + vec2f(-q, q)) + col(c0 + vec2f(q, q))) * 0.25;
  let r = col(c0 + vec2f(px, 0.0));
  let up = col(c0 - vec2f(0.0, px));
  let e = max(abs(lum(c) - lum(r)), abs(lum(c) - lum(up)));
  let z = viewZ(c0); let zr = viewZ(c0 + vec2f(px, 0.0)); let zu = viewZ(c0 - vec2f(0.0, px));
  let dstep = max(abs(z - zr), abs(z - zu)) / min(z, min(zr, zu));
  var k = c;
  if (e > u.a.y || dstep > 0.08) { k = c * 0.55; }
  var pal = PALETTE;
  var best = pal[0];
  var bd = 1e9;
  for (var i = 0; i < 32; i++) {
    let d = k - pal[i];
    let w = dot(d * d, vec3f(0.3, 0.59, 0.11));
    if (w < bd) { bd = w; best = pal[i]; }
  }
  return vec4f(best, 1.0);
}

// Edge strength from depth steps, creases (second difference of 1 / z) and colour steps; w = pen width.
fn edges(p: vec2f, w: f32, colourWeight: f32) -> f32 {
  let iz = invZ(p);
  let l = invZ(p - vec2f(w, 0.0)); let r = invZ(p + vec2f(w, 0.0));
  let t = invZ(p - vec2f(0.0, w)); let b = invZ(p + vec2f(0.0, w));
  let stepD = max(abs(l - r), abs(t - b)) / max(iz, 1e-9);
  let crease = (abs(l + r - 2.0 * iz) + abs(t + b - 2.0 * iz)) / max(iz, 1e-9);
  let c = col(p);
  let ce = max(abs(lum(c) - lum(col(p + vec2f(w, 0.0)))), abs(lum(c) - lum(col(p + vec2f(0.0, w)))));
  let e = max(smoothstep(0.06, 0.16, stepD), smoothstep(0.012, 0.035, crease));
  return clamp(max(e, smoothstep(0.18, 0.4, ce) * colourWeight), 0.0, 1.0);
}

// ---------- line drawing. a.x pen width (px), a.y colour wash
@fragment fn lines(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let paper = vec3f(0.953, 0.933, 0.886);
  let c = col(pos.xy);
  let e = edges(pos.xy, max(0.5, u.a.x), 0.7);
  let wash = mix(paper, paper * mix(vec3f(1.0), c / max(max(c.r, max(c.g, c.b)), 0.05), 0.5), u.a.y * 2.0);
  let ink = mix(vec3f(0.09, 0.1, 0.12), c * 0.35, 0.35);
  let grain = (hash4(floor(pos.xy)).x - 0.5) * 0.025;
  var outc = mix(wash, ink, e) + grain;
  if (sky(pos.xy)) { outc = paper + grain; }
  return vec4f(outc, 1.0);
}

// ---------- vector CRT. a.x overlay (0 or 1), a.y glow, a.z afterglow (persistence); aux: the last frame
@fragment fn vectrex(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let phosphor = vec3f(0.72, 0.86, 1.0);
  let line = edges(pos.xy, 1.0, 0.45);
  var glow = 0.0;
  for (var i = 0; i < 4; i++) {
    let a = f32(i) * 1.5708 + 0.785;
    glow += edges(pos.xy + vec2f(cos(a), sin(a)) * 2.5, 1.0, 0.45);
  }
  var c = phosphor * (line + glow * 0.18 * u.a.y) * u.cam.w;
  c += col(pos.xy) * 0.5 * u.a.x;
  let last = textureLoad(aux, clampXY(pos.xy), 0).rgb;
  c = max(c, last * u.a.z);
  return vec4f(c, 1.0);
}

@fragment fn blit(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  return vec4f(col(pos.xy), 1.0);
}

// ---------- painted, pass 1: the dabs at dab.z of the output's resolution. a.x dab (CSS px), a.w moving (0 or 1)
fn low(p: vec2f, r: f32) -> vec3f {
  return (col(p) * 2.0 + col(p + vec2f(r, 0.0)) + col(p - vec2f(r, 0.0)) + col(p + vec2f(0.0, r)) + col(p - vec2f(0.0, r))) / 6.0;
}
fn same(a: f32, b: f32) -> f32 { return clamp((min(a, b) / max(max(a, b), 1e-6) - 0.6) * 5.0, 0.0, 1.0); }
@fragment fn paintDabs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let pp = pos.xy / u.dab.z;            // device px of the output
  let dpr = max(1.0, u.dab.w);
  let base = max(3.0, u.a.x) * dpr;
  let z0 = viewZ(pp);
  let far = clamp(log2(max(z0, 1.0) / 40.0) / log2(1500.0 / 40.0), 0.0, 1.0);
  let gx = lum(low(pp + vec2f(base * 0.5, 0.0), 2.0)) - lum(low(pp - vec2f(base * 0.5, 0.0), 2.0));
  let gy = lum(low(pp + vec2f(0.0, base * 0.5), 2.0)) - lum(low(pp - vec2f(0.0, base * 0.5), 2.0));
  let gm = sqrt(gx * gx + gy * gy);
  let edge = clamp((gm / (lum(col(pp)) + 0.04) - 0.06) * 4.0, 0.0, 1.0);
  let noise = hash4(floor(pp / (22.0 * dpr))).x;
  let lvl = clamp(floor(far * 1.6 - edge * 1.4 + noise + u.a.w), 0.0, 3.0);
  let cell = base * pow(1.4, lvl);
  let ci = floor(pp / cell);
  var tg = vec2f(-gy, gx) / max(gm, 1e-6);
  if (tg.x < 0.0) { tg = -tg; }
  let tw = clamp((gm / (lum(col(pp)) + 0.04) - 0.08) * 4.0, 0.0, 1.0);
  var sumC = vec3f(0.0); var sumW = 0.0; var minE = 99.0;
  for (var oy = -1; oy <= 1; oy++) {
    for (var ox = -1; ox <= 1; ox++) {
      let id = ci + vec2f(f32(ox), f32(oy));
      let h = hash4(id + lvl * 97.31);
      let k = fract(h * 7.13 + h.yzwx * 3.71);
      let ctr = (id + 0.5 + (h.xy - 0.5) * 0.85) * cell;
      let c = low(ctr, cell * 0.3);
      let gate = same(viewZ(ctr), z0);
      let b0 = normalize(vec2f(1.0, (k.x - 0.5) * 0.7));
      let dir = normalize(mix(b0, tg, tw) + vec2f(-b0.y, b0.x) * (k.y - 0.5) * 0.5);
      let q = pp - ctr;
      let ra = sqrt(2.5);
      let uu = dot(q, dir) / (cell * 0.72 * ra);
      let vv = dot(q, vec2f(-dir.y, dir.x)) / (cell * 0.72 / ra);
      let e = uu * uu + vv * vv;
      let w = exp(h.z * 8.0 - e * 6.0) * gate;
      let jit = c * (1.0 + (h.w - 0.5) * 0.3 + sin(vv * 4.2 + k.z * 6.28) * 0.1);
      sumC += max(jit, vec3f(0.0)) * w;
      sumW += w;
      minE = min(minE, e + (1.0 - gate) * 10.0);
    }
  }
  let cover = clamp((3.5 - minE * 6.0) / 1.9, 0.0, 1.0);
  let under = low(pp, 2.0 * dpr);
  let dabs = mix(under, sumC / max(sumW, 1e-8), cover);
  return vec4f(dabs, edge);
}

// ---------- painted, pass 2: the dabs (aux) at the output's resolution, a share b.x of the sharp scene on strong edges, grain
@fragment fn paintCompose(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = pos.xy * u.res.zw;
  let P = textureSampleLevel(aux, smp, uv, 0.0);
  var c = mix(P.rgb, col(pos.xy), P.a * u.b.x * (1.0 - u.a.w));
  let cp = pos.xy / max(1.0, u.dab.w);
  let weave = sin(cp.x * 2.2) * sin(cp.y * 2.2);
  let gr = hash4(floor(cp) + 7.7).x - 0.5;
  c = c * (1.0 + (weave * 0.5 + gr) * 0.035);
  return vec4f(c, 1.0);
}
`;function Ji(e,t){const r=e.createShaderModule({label:"Compositor styles",code:Qi}),a=e.createBindGroupLayout({label:"Compositor styles",entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}}]}),i=e.createPipelineLayout({bindGroupLayouts:[a]}),s=new Map,n=z=>(s.has(z)||s.set(z,e.createRenderPipeline({label:"Compositor "+z,layout:i,vertex:{module:r,entryPoint:"tri"},fragment:{module:r,entryPoint:z,targets:[{format:t}]}})),s.get(z)),u=e.createSampler({minFilter:"linear",magFilter:"linear"}),c=[0,1,2].map(()=>e.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));let d=c[0];const h=new Float32Array(20),o=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING;let v=null,f=[],M=0,x=null,l=new Map,p=0;const y=(z,m,k)=>e.createTexture({label:k,size:[z,m],format:t,usage:o});function w(){v?.destroy();for(const z of f)z.destroy();x?.destroy(),A?.destroy(),v=x=A=null,f=[],l=new Map}function S(z,m,k){const q=z.label+"|"+k.label+"|"+c.indexOf(d);let E=l.get(q);return E&&E.depth===m||(E={depth:m,group:e.createBindGroup({layout:a,entries:[{binding:0,resource:z.createView()},{binding:1,resource:m.createView()},{binding:2,resource:k.createView()},{binding:3,resource:{buffer:d}},{binding:4,resource:u}]})},l.set(q,E)),E.group}function P(z,m,k,q){const E=z.beginRenderPass({label:"Compositor "+m,colorAttachments:[{view:q.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]}]});E.setPipeline(n(m)),E.setBindGroup(0,k),E.draw(3),E.end()}let _=0,A=null;function g(z,m,k,q,E,R,{moving:L,dpr:C,paintScale:U,metres:O}){const D=v.width,B=v.height,F=performance.now()/1e3,I=.955+.03*Math.sin(F*61)*Math.sin(F*19.5);h.fill(0),h.set([D,B,1/D,1/B,R.near,R.far,F,I],0);const Z=q.type;if(Z==="pixel"?h.set([q.px*C,q.edge],8):Z==="lines"?h.set([q.width*C,q.wash],8):Z==="vectrex"?h.set([q.overlay?1:0,q.glow,q.persistence],8):Z==="paint"&&(h.set([q.dab,0,0,L?1:0],8),h.set([L?0:q.fidelity],12)),Z==="vectrex"){f.length||(f=[y(D,B,"style-hist-a"),y(D,B,"style-hist-b")]);const H=f[M],Y=f[1-M];M=1-M,e.queue.writeBuffer(d,0,h),P(z,"vectrex",S(m,E,H),Y),P(z,"blit",S(Y,E,m),k);return}if(Z==="paint"){const H=Math.min(Number(q.scale)||.5,U)*(L?.7:1),Y=Math.max(1,Math.round(D*H)),J=Math.max(1,Math.round(B*H));(!x||x.width!==Y||x.height!==J)&&(x?.destroy(),x=y(Y,J,"style-dabs-"+ ++_)),h.set([Y,J,Y/D,C],16),e.queue.writeBuffer(d,0,h),P(z,"paintDabs",S(m,E,m),x),P(z,"paintCompose",S(m,E,x),k);return}e.queue.writeBuffer(d,0,h),P(z,Z,S(m,E,m),k)}return{target(z,m){return(!v||v.width!==z||v.height!==m)&&(w(),v=y(z,m,"style-in-"+ ++_)),v},resolve(z,m,k,q,E,{moving:R=!1,dpr:L=1,paintScale:C=.5,metres:U=1}={}){const O=k.passes??[k],D=v.width,B=v.height;p++;let F=v;for(let I=0;I<O.length;I++){const Z=I===O.length-1;let H=m;Z||((!A||A.width!==D||A.height!==B)&&(A?.destroy(),A=y(D,B,"style-mid-"+ ++_)),H=A),d=c[Math.min(I,c.length-1)],g(z,F,H,O[I],q,E,{moving:R,dpr:L,paintScale:C,metres:U}),F=H}},stats:()=>({frames:p,size:v?[v.width,v.height]:null,dabs:x?[x.width,x.height]:null}),release:w}}const{cos:Cr,sin:Dr,PI:_a}=Math;function qa(e,t){const r=[],a=[],i=[],s=Dr(t),n=Cr(t),u=.5*(1-n)*n*n,c=-.014*s;function d(p,y,w,S){return r.push(p,y+c,w),a.push(S*.56,S*.74,S),r.length/3-1}function h(p,y,w){i.push(p,y,w)}function o(p,y,w,S){h(p,y,w),h(p,w,S)}const v=[[.115,1.15*s-.47*u],[.224,1.05*s-.2*u],[.322,.88*s+.29*u],[.5,.71*s+.95*u-.23*s*n]];function f(p){function y(P,_,A,g){let z=0,m=0,k=0;for(const[L,C]of v){const U=Math.min(P,L)-k;if(z+=U*Cr(C),m+=U*Dr(C),P<=L)break;k=L}const q=Math.max(0,(P-.224)/.276),E=.108*u*q,R=_*(.19*n+.14*s)*P*2;return d(p*(z-.022*u*q),m+A+R,_-E,g)}const w=i.length,S=y(.5,-.037,.001,.032);if(e===0){const P=y(0,.103,.005,.034),_=y(.224,.127,.024,.022),A=y(0,-.147,-.005,.01);h(P,_,A),h(_,S,A)}else if(e===1){let P=y(.014,.091,.008,.029),_=y(.014,-.081,-.006,.012);for(const[m,k,q]of[[.115,.115,-.082],[.224,.127,-.071],[.322,.096,-.079]]){const E=y(m,k,.022,.052),R=y(m,q,-.002,.01);o(P,E,R,_),P=E,_=R}const A=y(.44,.061,.005,.027),g=y(.462,-.093,-.008,.013),z=y(.392,-.049,-.006,.021);h(P,A,S),h(P,S,z),h(P,z,_),h(z,g,_)}else{let P;for(const[A,g,z,m]of[[.018,.076,-.078,.025],[.08,.089,-.086,.027],[.145,.107,-.079,.031],[.224,.127,-.073,.027],[.286,.113,-.064,.02],[.342,.082,-.055,.014]]){const k=[y(A,g,m*.34,.022),y(A,g-.016,m*.72,A===.224?.135:.072),y(A,g*.34,m,.032),y(A,z*.45,m*.55,.018),y(A,z,-.003,.009)];if(P){for(let q=0;q<4;q++)o(P[q],k[q],k[q+1],P[q+1]);h(P[4],k[4],y(A-.019,z-.016,-.007,.014))}P=k}const _=[[.442,.077],[.48,.029],[.5,-.037],[.48,-.086],[.447,-.103],[.408,-.106],[.368,-.1]];for(const[A,[g,z]]of _.entries()){const m=.293-A*.004,k=.11-A*.022,q=y(m,k,.008,.026),E=y(m-.015,k-.048,-.005,.009),R=A===2?S:y(g,z,-A*.002,.021),L=y(g-.043,z+.027,.003,.054),C=y(g-.037,z-.017,-.005,.012);h(q,L,E),h(E,L,C),h(L,R,C)}}if(p<0)for(let P=w;P<i.length;P+=3){const _=i[P];i[P]=i[P+1],i[P+1]=_}}f(1),f(-1);const M=d(0,.007,.235,.014),x=d(0,.007-.014*n,-.251,.011);if(e===0)h(M,d(-.052,0,-.2,.01),d(.052,0,-.2,.018)),h(x,d(0,.056,.153,.032),d(0,-.057,.14,.007));else if(e===1){const p=d(0,.002,-.153,.016),y=[d(.048,0,.043,.016),d(0,.055,.043,.047),d(-.048,0,.043,.016),d(0,-.054,.043,.009)];for(let w=0;w<4;w++){const S=y[w],P=y[(w+1)%4];h(S,P,M),h(P,S,p)}for(const w of[-1,1])h(y[3],x,d(w*.069,.004-.018*n,-.216,.024))}else{let p;for(const[w,S,P,_]of[[-.147,.001,.018,.013],[-.055,.002,.044,.035],[.044,-.004,.047,.046],[.104,.001,.034,.034],[.14,.016,.036,.036],[.17,.016,.026,.024],[.193,.019,.015,.013],[.225,.015,.005,.005]]){const g=Array.from({length:6},(z,m)=>{const k=2*_a*m/6+_a*.5,q=m===0?w>.17?.11:.058:m===3?.009:m===1||m===5?.022:.011;return d(P*Cr(k),S+_*Dr(k),w,q)});for(let z=0;z<6;z++){const m=(z+1)%6;p?o(p[z],p[m],g[m],g[z]):z>0&&m>0&&h(g[0],g[m],g[z])}p=g}for(let w=0;w<6;w++)h(p[w],p[(w+1)%6],M);const y=d(0,-.013,-.085,.036);for(const w of[1,-1]){let S=x;for(let A=1;A<=5;A++){const g=.014*A,z=d(w*g,.009-.013*n-A*.002,-.251+.0017*A*A,.01),m=d(w*(g-.006),.014-.013*n-A*.002,-.245+.0017*A*A,.048);h(y,S,m),h(y,m,z),S=z}const P=d(w*.032,.025,.154,.009),_=d(w*.03,.031,.145,.19);o(P,_,d(w*.033,.026,.139,.007),d(w*.034,.019,.147,.006))}}const l=new Wa;return l.setAttribute("position",new zr(r,3)),l.setAttribute("color",new zr(a,3)),l.setIndex(i),l.computeVertexNormals(),l.computeBoundingSphere(),l}const jt=kr*Ot*2,Bt=48,Rt=12,ta=`
struct Frame {
 vp:mat4x4f, eyeTime:vec4f, pixels:vec4f, first:vec4f, second:vec4f, rival:vec4f, head:vec4f, storm:array<vec4f,2>, screen:vec4f,
}
@group(0) @binding(0) var<uniform> frame:Frame;
`,en=ta+`
struct Guide { point:vec4f, drift:vec4f }
struct Rook { p:vec4f, v:vec4f }
struct Feather { p:vec4f, v:vec4f, shade:vec4f }
struct Args { count:u32, instances:atomic<u32>, start:u32, base:i32, offset:u32 }
@group(0) @binding(1) var<storage,read> guides:array<Guide>;
@group(0) @binding(2) var<storage,read_write> state:array<Rook>;
@group(0) @binding(3) var<storage,read_write> visible:array<Feather>;
@group(0) @binding(4) var<storage,read_write> commands:array<Args>;
struct Spark { clip:vec4f, trail:vec4f, tint:vec4f }
@group(0) @binding(5) var<storage,read_write> lights:array<Spark>;
var<workgroup> neighbours:array<Rook,${Ot}>;
fn random01(x:u32)->f32{
 var z=x*747796405u+2891336453u;
 z=((z>>((z>>28u)+4u))^z)*277803737u;
 return f32((z>>22u)^z)*2.32830643e-10;
}
@compute @workgroup_size(${Ot})
fn flock(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) n:u32){
 let side=group.y;
 let storm=frame.storm[side]; // luminosity, throb phase, orbit blend, accumulated angle
 let knot=storm.z;
 let index=group.x+${kr}u*side;
 let id=index*${Ot}u+n;
 let guide=guides[index];
 let go=guide.point.xyz;
 let now=frame.eyeTime.w;
 let lite=frame.pixels.z>.5;
 let elapsed=frame.pixels.y;
 let w=random01(id*5u);
 let r=vec3f(random01(id*5u+1u),random01(id*5u+2u),random01(id*5u+3u));
 let z=random01(id*5u+4u);
 let seed=(r-.5)*vec3f(.87,.71,.9);
 var p=state[id].p.xyz;
 var v=state[id].v.xyz;
 let init=state[id].p.w<.5 || frame.pixels.w>.5;
 if(init){
   p=go+seed*guide.point.w;
   v=guide.drift.xyz+vec3f(.2,.05,0.);
 }
 neighbours[n]=Rook(vec4f(p,1.),vec4f(v,1.));
 workgroupBarrier();
 // Bound neighbourhood cost. Close contacts dominate the steering, while
 // the moving guide keeps each wave coherent as it traverses the chasm.
 var separation=vec3f(0.);
 var centroid=vec3f(0.);
 var alignment=vec3f(0.);
 var count=0.;
 if(elapsed>0.){
   let stepN=select(1u,2u,lite);
   for(var i=0u;i<${Ot}u;i+=stepN){
     let other=neighbours[(i+n)%${Ot}u];
     let delta=p-other.p.xyz;
     let d2=dot(delta,delta);
     let influence=max(0.,1.-d2*4.);
     separation+=delta*max(0.,1.-d2*24.)/(d2+.002);
     centroid-=delta*influence;
     alignment+=(other.v.xyz-v)*influence;
     count+=influence;
   }
   let wind=sin(now*(1.42+w)+6.28*r);
   // Split long frames while reusing the one neighbourhood scan. Walk the
   // guide forward across those intervals instead of chasing its endpoint.
   let steer=(centroid*6.+alignment*2.1)/max(1.,count)+separation*mix(1.04,.24,knot);
   let steps=max(1u,u32(ceil(elapsed*(15.+knot*20.))));
   let dt=elapsed/f32(steps);
   for(var s=0u;s<steps;s++){
     let goal=go-guide.drift.xyz*(elapsed-f32(s+1u)*dt);
     let off=goal-p+(seed+.127*wind)*guide.point.w;
     // Tighten tracking in fast turns so neighbouring knots keep their
     // own angular momentum. Soft flocking still happens inside each knot.
     let a=off*mix(36.,96.,knot)+(guide.drift.xyz-v)*mix(8.6,16.,knot)+steer;
     v+=a*dt;
     v*=min(1.,max(5.6,1.5*length(guide.drift.xyz)+1.8)/max(length(v),.001));
     p+=v*dt;
     // Stay above the parapets and split around the two figures.
     var floorY=min(frame.first.y,frame.second.y)+.15;
     for(var j=0u;j<2u;j++){
       let home=select(frame.first,frame.second,j==1u);
       var gap=p-home.xyz;
       floorY=max(floorY,home.y+.15-max(0.,length(gap.xz)-.8)*1.5);
       gap.y-=clamp(gap.y,.1,frame.rival.w);
       let d=max(.0001,length(gap));
       let norm=gap/d;
       if(d<.53){
         v+=norm*(.53-d)*dt*45.;
         p+=norm*max(0.,.33-d);
       }
     }
     if(p.y<floorY){p.y=floorY; v.y=abs(v.y)*.74;}
   }
 }
 state[id]=Rook(vec4f(p,1.),vec4f(v,0.));
 // Keep cohorts simulated when a layer is hidden or the eye looks away.
 if(select(frame.first.w,frame.second.w,side==1u)<.5){return;}
 let h=frame.vp*vec4f(p,1.);
 // Use a common centre for both eyes. Thin the flock softly in the
 // controller's reach, with a clear sight line to the rival while aiming.
 var detail=1.;
 if(frame.head.w>0.){
    let q=(p-frame.head.xyz)/frame.rival.w;
    let d=max(.001,length(q));
    if(d<.49){return;}
    let sight=normalize(frame.second.xyz+vec3f(0.,.72*frame.rival.w,0.)-frame.head.xyz);
    let centre=smoothstep(.945,.992,dot(q/d,sight))*(1.-smoothstep(1.52,2.6,d));
    let density=mix(.32,1.,smoothstep(.68,2.26,d))*(1.-.99*centre);
    detail=smoothstep(-.068,.05,density-random01(id+5423u))*mix(.5,1.,smoothstep(.48,2.18,d));
    if(detail<.04){return;}
 }
 let span=(.104+.078*z)*select(1.,1.24,lite)*sqrt(frame.rival.w)*detail;
 let margin=vec2f(abs(frame.vp[0].x)+abs(frame.vp[2].x),abs(frame.vp[1].y)+abs(frame.vp[2].y)) * span;
 if(h.w<.12 || any(abs(h.xy)>vec2f(h.w)+margin) || h.z>h.w){return;}
 let px=span*frame.pixels.x/h.w;
 if(px<.66 || px<1.75*w){return;}
 // Stagger detail transitions across the flock without per-frame noise.
 let cost=px*(.87+.26*r.x)*select(1.,.64,lite);
 let tier=select(select(0u,1u,cost>9.5),2u,cost>38.);
 let k=tier*${jt}u+atomicAdd(&commands[tier].instances,1u);
 let pace=now*(2.48+1.7*w)+storm.w*.20;
 let glide=smoothstep(.66,.94,sin(now*2.+r.x*30.));
 let phase=fract(pace+z+.11*sin(pace*2.))*${Rt}.;
 let dir=normalize(v+vec3f(.008,.007,-.006));
 let bank=clamp((guide.drift.x*dir.z-guide.drift.z*dir.x)*.46+.32*sin(now*3.+6.28*w),-1.1,1.1);
 let rim=select(vec3f(.18,.71,1.),frame.rival.xyz,side==1u);
 let ember=smoothstep(.82,1.,r.y);
 let shine=(.097+.18*guide.drift.w)*(.16+.84*ember);
 var shade=mix(vec3f(.005,.007,.014),rim,shine+ember*(.32+guide.drift.w*.4));
 if(storm.x>.003){
   // Crest travels from knot to knot. Stable per-bird phase and selection
   // keep lights attached to each body through LOD and stereo transitions.
   let pulse=.5+.5*sin(storm.y+f32(group.x%3u)*2.0944);
   let wave=.5+.5*sin(storm.y*.74-f32(group.x)*2.4+1.25*r.z);
   let glitter=.5+.5*sin(now*(4.2+w*5.5)+17.*r.x+storm.y*.52);
   let hot=storm.x*(.47+.35*pulse+.52*wave*wave)*(.51+.49*glitter);
   let tail=random01(id+17591u);
   let neon=select(mix(vec3f(.03,.56,1.),vec3f(.25,1.,.69),r.z),mix(frame.rival.xyz,vec3f(1.,.78,.37),r.z*.52),side==1u);
   shade+=neon*hot*(.042+.19*ember);
   let density=select(.151,.32,lite)*mix(.48,1.,min(1.,storm.x));
   if(tail<density){
      let energy=hot*smoothstep(0.,.24,1.-tail/density)*detail;
      let d=frame.vp*vec4f(dir,0.);
      let projected=(d.xy-d.w*h.xy/h.w)*frame.screen.xy;
      let tangent=projected/max(.0001,length(projected));
      let radius=clamp(px*(.98+.16*hot),3.4,select(27.,18.,lite));
      let path=radius*clamp(.12*length(v)/frame.rival.w,.22,1.76);
      let at=atomicAdd(&commands[3].instances,1u);
      lights[at]=Spark(h,vec4f(tangent,path,radius),vec4f(neon,energy));
      shade+=neon*energy*.9;
   }
 }
 // Store glide weight in the length of the direction, leaving the
 // compact instance record at three vec4s.
 visible[k]=Feather(vec4f(p,span),vec4f(dir*(1.-.5*glide),bank),vec4f(shade,phase));
}
`,tn=ta+`
@group(0) @binding(1) var<storage,read> poses:array<vec4f>;
struct Vary {@builtin(position) clip:vec4f,@location(0) tint:vec3f}
@vertex fn wing(@builtin(vertex_index) index:u32,
 @location(0) p:vec4f,@location(1) v:vec4f,@location(2) shade:vec4f)->Vary{
 let glide=saturate(2.-2.*length(v.xyz));
 let forward=normalize(v.xyz);
 let phase=shade.w;
 let j=index*${Rt}u;
 let a=u32(phase);
 let stroke=mix(poses[j+a],poses[j+(a+1u)%${Rt}u],fract(phase));
 let pose=mix(stroke,poses[j],glide);
 let side=normalize(vec3f(v.z+.00001,0.,-v.x));
 let rise=cross(forward,side);
 let across=side*cos(v.w)+rise*sin(v.w);
 let up=cross(forward,across);
 let pt=p.xyz+p.w*(pose.x*across+pose.y*up+pose.z*forward);
 var o:Vary;
 o.clip=frame.vp*vec4f(pt,1.);
 let edge=smoothstep(.11,.53,abs(pose.x));
 let tone=clamp(pose.w*18.+edge*.37,0.,1.4);
 let pearl=shade.rgb*(.22+tone)+pose.w*vec3f(.17,.22,.31);
 o.tint=pow(max(vec3f(.0001),pearl),vec3f(.46));
 return o;
}
@fragment fn plumage(i:Vary)->@location(0) vec4f{return vec4f(sceneOut(i.tint),1.);}
`,rn=ta+` 
struct Glow {
 @builtin(position) clip:vec4f,
 @location(0) offset:vec2f,
 @location(1) tint:vec4f,
 @location(2) extent:f32
}
@vertex fn streak(@builtin(vertex_index) index:u32, @location(0) h:vec4f,
 @location(1) trail:vec4f,@location(2) tint:vec4f)->Glow{
 let quad=vec2f(f32(index&1u),f32(index>>1u))*2.-1.;
 let extent=trail.z/trail.w;
 let offset=vec2f(quad.x+min(quad.x,0.)*extent,quad.y);
 let pixel=(offset.x*trail.xy+offset.y*vec2f(-trail.y,trail.x))*trail.w;
 var o:Glow;
 // A small bias toward the eye (reversed Z: toward 1; depth.js).
 o.clip=h+vec4f(pixel*h.w/frame.screen.xy,.00012,0.);
 o.offset=offset;o.extent=extent;o.tint=tint;
 return o;
}
@fragment fn glow(i:Glow)->@location(0) vec4f{
 let p=i.offset;
 let r2=dot(p,p);
 let core=exp(-r2*119.);
 let aura=exp(-r2*5.8);
 let wick=p.x-clamp(p.x,-i.extent,0.);
 let filament=exp(-(wick*wick+p.y*p.y)*121.)*smoothstep(-i.extent,.02,p.x);
 let rgb=i.tint.rgb*(.29*aura+.61*filament)+core*vec3f(.78,1.,.92);
 return vec4f(sceneOut(rgb*i.tint.w),0.);
}
`;function an(e){const t=qa(e,0),r=t.attributes.position.count,a=new Float32Array(r*Rt*4);for(let i=0;i<Rt;i++){const s=i?qa(e,i*Math.PI*2/Rt):t,{position:n,color:u}=s.attributes;for(let c=0;c<r;c++){const d=(c*Rt+i)*4;a[d]=n.getX(c),a[d+1]=n.getY(c),a[d+2]=n.getZ(c),a[d+3]=u.getZ(c)}s.dispose()}return{data:a,index:new Uint16Array(t.index.array)}}function sn(e,t,r){const a=GPUBufferUsage,i=[],s=(q,E,R)=>{const L=e.createBuffer({label:"Rookstorm · "+q,usage:E|a.COPY_DST,size:R.byteLength??R});return R.byteLength&&e.queue.writeBuffer(L,0,R),i.push(L),L},n=e.createComputePipeline({layout:"auto",compute:{module:e.createShaderModule({label:"Rookstorm · flocking and LOD",code:en}),entryPoint:"flock"}}),u=e.createShaderModule({label:"Rookstorm · wingbeats",code:tn+lt(xt(t))}),c=[0,1,2].map(q=>({shaderLocation:q,offset:q*16,format:"float32x4"})),d=e.createShaderModule({label:"Rookstorm · glow and slipstream",code:rn+lt(xt(t))}),h=e.createRenderPipeline({layout:"auto",vertex:{module:d,entryPoint:"streak",buffers:[{arrayStride:Bt,stepMode:"instance",attributes:c}]},fragment:{module:d,entryPoint:"glow",targets:[{format:t,blend:{color:{operation:"add",srcFactor:"one",dstFactor:"one"},alpha:{operation:"add",srcFactor:"zero",dstFactor:"one"}}}]},primitive:{topology:"triangle-strip"},depthStencil:{format:r,depthCompare:Ie("less-equal"),depthWriteEnabled:!1}}),o=e.createRenderPipeline({layout:"auto",vertex:{module:u,entryPoint:"wing",buffers:[{arrayStride:Bt,stepMode:"instance",attributes:c}]},fragment:{module:u,entryPoint:"plumage",targets:[{format:t}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r,depthCompare:Ie("less"),depthWriteEnabled:!0}});function v(q,...E){return e.createBindGroup({layout:q.getBindGroupLayout(0),entries:E.map((R,L)=>({binding:L,resource:{buffer:R}}))})}const f=new Float32Array(52),M=s("frame",a.UNIFORM,f),x=s("paths",a.STORAGE,kr*2*32),l=s("birds",a.STORAGE,jt*32),p=s("visible",a.STORAGE|a.VERTEX,jt*Bt*3),y=s("fireflies",a.STORAGE|a.VERTEX,jt*Bt),w=v(h,M),S=new Uint32Array(20);S[15]=4;let P=!1;const _=[0,1,2].map(q=>{const{data:E,index:R}=an(q);return S[5*q]=R.length,{group:v(o,M,s("poses",a.STORAGE,E)),index:s("triangles",a.INDEX,R)}}),A=s("bins",a.STORAGE|a.INDIRECT|a.COPY_SRC,S),g=v(n,M,x,l,p,A,y);let z=-1,m,k=null;return{prepare(q,E){const{vp:R,camera:L,world:C,height:U,eye:O,economy:D}=E,{flight:B,layers:F}=C.rooks,I=B.time-z;R.toArray(f),O.toArray(f,16),f[19]=B.time,f[20]=.5*U*L.projectionMatrix.elements[5],f[21]=I>.35?0:Math.max(I,0),f[22]=+!!D,f[23]=Number(z<0||I>.35||I<0||!D&&k||m!==B.epoch),m=B.epoch,f.set(C.rooks.rim??[1,.411,.082],32),f[35]=B.scale??1,f[39]=Number(C.rooks.immersive),C.rooks.head?.toArray(f,36),f[48]=E.width*.5,f[49]=E.height*.5,P=!1;for(let H=0;H<2;H++){const Y=B.clouds[H],J=40+4*H;f[J]=Y.light??0,f[J+1]=Y.chargePhase??0,f[J+2]=(Y.gather??0)*(Y.travel>=0?Math.max(0,1-3*Y.travel):1),f[J+3]=Y.spin??0,F[H].visible&&f[J]>.003&&(P=!0),(B.roosts??Ns)[H].toArray(f,24+4*H),f[27+H*4]=+F[H].visible}e.queue.writeBuffer(M,0,f),e.queue.writeBuffer(x,0,B.guides),e.queue.writeBuffer(A,0,S);const Z=q.beginComputePass();Z.setPipeline(n),Z.setBindGroup(0,g),Z.dispatchWorkgroups(D?Is:kr,2),Z.end(),z=B.time,k=D},draw(q){q.setPipeline(o);for(const[E,R]of _.entries())q.setBindGroup(0,R.group),q.setVertexBuffer(0,p,E*jt*Bt,jt*Bt),q.setIndexBuffer(R.index,"uint16"),q.drawIndexedIndirect(A,E*20);P&&(q.setPipeline(h),q.setBindGroup(0,w),q.setVertexBuffer(0,y),q.drawIndirect(A,60))},dispose(){for(const q of i)q.destroy()}}}const nn=Object.freeze({threshold:1024,cell:512,vertical:!1});function on(e={}){const{threshold:t,cell:r,vertical:a}={...nn,...e},i=a?t*2/Math.sqrt(3):t*Math.SQRT2;if(!(t>0)||!(r>0)||r>=i)throw new RangeError("floatingOrigin: need 0 < cell < threshold * "+(a?"2 / sqrt 3":"sqrt 2"));const s=new xe;let n=0;const u=c=>Math.round(c/r)*r;return{origin:s,threshold:t,cell:r,vertical:a,get recentres(){return n},offset(c){const d=c.x-s.x,h=c.z-s.z,o=a?c.y-s.y:0;return Math.hypot(d,o,h)},update(c){return this.offset(c)<=t?!1:(s.set(u(c.x),a?u(c.y):0,u(c.z)),n++,!0)},reset(){s.set(0,0,0)}}}function as(e,t,r=new Ee){const a=e.elements,i=r.elements;if(r!==e)for(let s=0;s<12;s++)i[s]=a[s];for(let s=0;s<4;s++)i[12+s]=a[s]*t.x+a[4+s]*t.y+a[8+s]*t.z+a[12+s];return r}function ln(e,t,r=new Ee){const a=e.elements,i=r.elements,s=t.x,n=t.y,u=t.z;for(let c=0;c<16;c+=4){const d=a[c+3];i[c]=a[c]-s*d,i[c+1]=a[c+1]-n*d,i[c+2]=a[c+2]-u*d,i[c+3]=d}return r}function cn(e){return e.floatingOrigin??=on(e.originOptions)}function fn(e,t,r,a=new Float64Array(8)){if(!e)return a.set([0,-r.y,0,0,0,1,0,0]),a;const i=e.scale,s=e.geodetic([t.x/i,t.y/i,t.z/i]),{up:n}=e.tangentAt(s.lon,s.lat),{radius:u}=e.osculating([t.x/i,t.y/i,t.z/i]),c=e.point(s.lon,s.lat,0);return a[0]=c[0]*i-r.x,a[1]=c[1]*i-r.y,a[2]=c[2]*i-r.z,a[3]=u*i,a[4]=n[0],a[5]=n[1],a[6]=n[2],a[7]=0,a}const un=Math.sin(8*Math.PI/180),dn=`
struct Draw {
  vp:mat4x4f, model:mat4x4f,
  eyeTime:vec4f, sunNear:vec4f, fogFar:vec4f, tint:vec4f,
  emissionKind:vec4f, params:vec4f, mask:vec4f, key:vec4f, up:vec4f, down:vec4f,
  haze:vec4f, glow:vec4f,
  origin:vec4f, body:vec4f, bodyUp:vec4f, smog:vec4f,
  lampC:vec4f, lampX:vec4f, lampZ:vec4f, lampP:vec4f, lampK:vec4f, lampA:vec4f,
  high:vec4f, frond:vec4f
}
@group(0) @binding(0) var<uniform> draw:Draw;
@group(0) @binding(1) var<storage,read> bones:array<mat4x4f>;
@group(0) @binding(2) var albedo:texture_2d<f32>;
@group(0) @binding(3) var albedoSampler:sampler;
@group(0) @binding(4) var citySky:texture_cube<f32>;
@group(0) @binding(5) var aerial:texture_2d<f32>;
// Sun shadow map (gpu-shadow.js): the light's view-projection relative to the
// origin; params: on, normal offset (world units), depth bias, texel (uv);
// more: taps (1 or 4), fade start (0..1 of the box), instant mode (1), -.
struct Shadow { vp:mat4x4f, params:vec4f, more:vec4f }
@group(1) @binding(0) var<uniform> shadow:Shadow;
@group(1) @binding(1) var shadowMap:texture_depth_2d;
@group(1) @binding(2) var shadowSampler:sampler_comparison;
struct Vertex {
  @location(0) pos:vec3f, @location(1) normal:vec3f, @location(2) color:vec4f, @location(3) uv:vec2f,
  @location(4) wall:vec4f, @location(5) panel:vec4f, @location(6) joints:vec4f, @location(7) weights:vec4f,
}
struct Instance {
  @location(8) a:vec4f, @location(9) b:vec4f, @location(10) c:vec4f, @location(11) d:vec4f,
  @location(12) instanceColor:vec4f
}
struct Vary {
  @builtin(position) pos:vec4f, @location(0) wp:vec3f, @location(1) local:vec3f, @location(2) n:vec3f,
  @location(3) tint:vec4f, @location(4) uv:vec2f, @location(5) wall:vec4f, @location(6) panel:vec4f,
  @location(7) bodyY:vec3f
}
// People (kind 29): a colour in the low 16 bits of an exact f32 (5-6-5), a byte above them.
fn crowd565(x:f32)->vec3f{let v=u32(x)&65535u; return vec3f(f32(v>>11u)/31.,f32((v>>5u)&63u)/63.,f32(v&31u)/31.);}
fn crowdByte(x:f32)->f32{return f32((u32(x)>>16u)&255u);}
// Static batches and skeletons use different entry points. Share one storage
// binding so the common path needs neither a dummy table nor an extra read.
@group(0) @binding(1) var<storage,read> rows:array<Instance>;
@vertex fn vs(i:Vertex, row:Instance)->Vary {
  var m=draw.model*mat4x4f(row.a,row.b,row.c,row.d);
  if(draw.params.z>0.){
    let j=vec4u(i.joints); let w=i.weights;
    m=m*(bones[j.x]*w.x+bones[j.y]*w.y+bones[j.z]*w.z+bones[j.w]*w.w);
  }
  return surface(i,row,m);
}
@vertex fn vsRows(i:Vertex, @location(8) id:u32)->Vary {
  let row=rows[id];
  return surface(i,row,draw.model*mat4x4f(row.a,row.b,row.c,row.d));
}
fn surface(i:Vertex, row:Instance, model:mat4x4f)->Vary {
  var m=model;
  var pos=i.pos;
  if(u32(draw.emissionKind.w)==28u && draw.glow.x>0.){
    // Wind in a tree (moglob-trees.js): the crown sways about the trunk's foot
    // (form metres), each tree on its own phase, the leaves flutter on top.
    let t=draw.eyeTime.w;
    let ph=dot(row.d.xz,vec2f(.0131,.0173))*6.283;
    let h=max(0.,pos.y-1.6);
    let sway=draw.glow.x*h*h*(sin(t*1.1+ph)+.35*sin(t*2.7+ph*1.7));
    let flutter=draw.glow.x*h*.9*sin(t*5.3+dot(pos,vec3f(3.1,2.3,2.7)));
    pos+=vec3f(.8*sway+flutter,0.,.45*sway-.7*flutter);
  }
  var nrm=i.normal;
  var crowdTint=vec4f(0.);
  var crowdFade=0.;
  if(u32(draw.emissionKind.w)==29u){
    // People drawn far (characters/body.js): a mesh baked from the person's SDF (person-field.js), posed here
    // from the gait phase. The instance's bottom row and colour carry the palette (5-6-5 bits) and a byte each:
    // phase, walk, feature flags, fade, lope. wall: the part's pivot and part; panel: colour slot, feature.
    m=draw.model*mat4x4f(vec4f(row.a.xyz,0.),vec4f(row.b.xyz,0.),vec4f(row.c.xyz,0.),vec4f(row.d.xyz,1.));
    let ic=row.instanceColor;
    let phase=crowdByte(ic.x)/255.;
    let walk=crowdByte(ic.y)/255.;
    // feature flags: the low byte with the lower colour, the next two with the coat and hat colours
    let flags=u32(crowdByte(ic.z))|(u32(crowdByte(row.b.w))<<8u)|(u32(crowdByte(row.c.w))<<16u);
    crowdFade=crowdByte(ic.w);
    let lope=crowdByte(row.a.w)/255.;
    let part=u32(i.wall.w+.5);
    let pv=i.wall.xyz;
    let feature=u32(i.panel.y+.5);
    if(feature!=0u && (flags&feature)==0u){pos=pv;}
    else{
      let s=sin(6.2831853*phase);
      // the knee (panel z, w: its height and depth in the bake): the shin bends back about it, about 9 degrees
      // in stance and 60 early in the swing; without it the far legs swung as stilts (owner: "knees look locked")
      if((part==1u || part==2u) && i.panel.z>0.){
        let sw=sin(6.2831853*(phase-select(.25,.75,part==2u)));
        let flex=walk*(.15+.9*pow(max(0.,sw),1.5))*smoothstep(i.panel.z+.03,i.panel.z-.03,pos.y);
        let co=cos(flex); let sn=sin(flex); let d=pos-vec3f(pos.x,i.panel.z,i.panel.w);
        pos=vec3f(pos.x,i.panel.z+d.y*co-d.z*sn,i.panel.w+d.y*sn+d.z*co);
        nrm=vec3f(nrm.x,nrm.y*co-nrm.z*sn,nrm.y*sn+nrm.z*co);
      }
      var ang=0.;
      if(part==1u){ang=.42*walk*s;}else if(part==2u){ang=-.42*walk*s;}
      else if(part==3u){ang=-.3*walk*s;}else if(part==4u){ang=.3*walk*s;}
      if(ang!=0.){
        let co=cos(ang); let sn=sin(ang); let d=pos-pv;
        pos=pv+vec3f(d.x,d.y*co-d.z*sn,d.y*sn+d.z*co);
        nrm=vec3f(nrm.x,nrm.y*co-nrm.z*sn,nrm.y*sn+nrm.z*co);
      }
      // the bob, twice a cycle; a lope (low gravity) floats once a step
      pos.y+=walk*(.016*(1.-abs(cos(6.2831853*phase)))+lope*.06*max(0.,sin(12.566371*phase)));
    }
    let slot=u32(i.panel.x+.5);
    var rgb=vec3f(.55,.4,.24);
    if(slot==0u){rgb=crowd565(ic.x);}else if(slot==1u){rgb=crowd565(ic.y);}else if(slot==2u){rgb=crowd565(ic.z);}
    else if(slot==3u){rgb=crowd565(ic.w);}else if(slot==4u){rgb=crowd565(row.a.w);}else if(slot==5u){rgb=crowd565(row.b.w);}
    else if(slot==6u || slot==9u){rgb=crowd565(row.c.w);}else if(slot==7u){rgb=vec3f(.05,.08,.1);}
    else if(slot==10u){rgb=vec3f(.6,.62,.58);}
    crowdTint=vec4f(rgb,1.);
  }
  var o:Vary;
  let a=m[0].xyz; let b=m[1].xyz; let c=m[2].xyz;
  // the cofactor matrix is det(m)·m^-T: a mirrored model (det<0, Earth -1) would turn every normal inward
  o.n=mat3x3f(cross(b,c),cross(c,a),cross(a,b))*nrm*select(1.,-1.,dot(a,cross(b,c))<0.);
  o.wp=(m*vec4f(pos,1.)).xyz;
  o.pos=draw.vp*vec4f(o.wp,1.);
  o.local=i.pos;
  o.tint=draw.tint*row.instanceColor*select(vec4f(1.),i.color,draw.mask.x>0.);
  o.uv=vec2f(i.uv.x,select(i.uv.y,1.-i.uv.y,(u32(draw.mask.y)&1u)!=0u));
  o.wall=i.wall;
  o.panel=i.panel;
  o.bodyY=b;
  if(u32(draw.emissionKind.w)==29u){o.tint=crowdTint;o.wall=vec4f(crowdFade,0.,0.,0.);}
  if(u32(draw.emissionKind.w)==27u && draw.glow.x>0.){
    // a blinking emitter (userData.blink: Drift's mast lights): the instance's centre, for its phase
    o.wall=vec4f(m[3].xyz+draw.origin.xyz,1.);
  }
  if(u32(draw.emissionKind.w)==7u){
    // Drift's organic tower (gpu-facade.js ldnDriftOrganic): the life code, its centre, metres a local unit
    let ctr=m[3].xyz+draw.origin.xyz;
    o.wall=vec4f(row.instanceColor.w,ctr.x,ctr.z,length(b)*10.);
    o.tint.w=draw.tint.w;
  }
  if(u32(draw.emissionKind.w)==5u){
    // Drift's facade (gpu-facade.js ldnDrift): the tower's Life board (titan-city-plan.js lifeCode, the instance
    // colour's fourth component; 1 none), its centre (world x, z) and a round board's row height (metres: the
    // rounded rectangle's perimeter over 32 columns, scene.wgsl cellHL)
    let wx=length(a)*5.; let wz=length(c)*5.;
    let ctr=m[3].xyz+draw.origin.xyz;
    o.wall=vec4f(row.instanceColor.w,ctr.x,ctr.z,max(.8,(4.*(wx+wz)-1.717*.85*min(wx,wz))/32.));
    o.tint.w=draw.tint.w;
  }
  // Night windows from data (kind 0 with a gain; fragment buildingNight): wall gets
  // metres about the building's foot, panel the building's record (night-windows.js
  // nightRecord: floors, floor height cm, (base + 100 m) dm, use code + 32 seed).
  if(u32(draw.emissionKind.w)==0u && draw.haze.w>0.){
    let hgt=length(row.b.xyz);
    if(i.panel.x>0.){
      o.wall=vec4f(i.pos.x,i.pos.y-(.1*i.panel.z-100.),i.pos.z,1.);
    }else if(abs(hgt-1.)>1e-4 || dot(row.d.xyz,row.d.xyz)>0.){
      // Moglob compact boxes (moglob-compact.js): a unit box per building from its
      // foot (ground - drop_m 3) up; height and place from the instance. Floors of
      // the cells' storey_m (3 m): the cells' heights from building:levels or
      // Overture num_floors are floors x 3 m, so these give their floor count.
      let H=max(hgt-3.,1.);
      let fl=max(1.,round(H/3.));
      o.panel=vec4f(fl,100.*H/fl,1000.,32.*floor(1024.*ldnHash(floor(row.d.xz*.5)+vec2f(.37,.71))));
      o.wall=vec4f(i.pos.x*length(row.a.xyz),i.pos.y*hgt-3.,i.pos.z*length(row.c.xyz),1.);
    }else{
      o.wall=vec4f(i.pos,0.);
    }
  }
  return o;
}

${Hs}

// Height above the body (floating-origin.js bodyUniform) of an
// origin-relative position: the origin may move vertically (a globe), so no
// shader takes wp.y for a height. Flat worlds: wp.y + origin.y.
fn heightOf(wp:vec3f)->f32{
  let d=wp-draw.body.xyz; let u=draw.bodyUp.xyz; let k=dot(d,u); let R=draw.body.w;
  if(R<=0.){return k;}
  return (dot(d,d)+2.*R*k)/(length(d+u*R)+R);
}

// Wet humpback skin. Keep the noise, throat and rake marks fixed to rest coordinates.
fn bell(x:f32)->f32{return exp(-x*x);}
fn sampleNoise(pos:vec3f)->vec4f{
  // Two oblique projections avoid streaks wrapping around the flanks.
  var a=textureSample(albedo,albedoSampler,(pos.xy+pos.z*vec2f(.377,-.827))/256.);
  var b=textureSample(albedo,albedoSampler,(pos.xz+pos.y*vec2f(-.43,.81))/256.);
  return clamp((a+b-.24)*.658,vec4f(0.),vec4f(1.));
}
fn skinColor(p:vec3f,wp:vec3f,worldN:vec3f,info:vec4f,bodyY:vec3f,sunlight:vec3f)->vec3f{
  var v=normalize(draw.eyeTime.xyz-wp);
  var n=normalize(worldN);
  var l=sunlight;
  var coarse=sampleNoise(p*2.8);
  var pebbles=sampleNoise(p*11.7+coarse.rgb*.63);
  var fine=sampleNoise(p*38.4);
  var micro=sampleNoise(p*140.);
  var shade=.44*coarse.x+.26*pebbles.x+.18*fine.x+.12*micro.x;
  var edge=.55*coarse.y+.28*pebbles.y+.17*fine.y-.5;
  var id=floor(info.x+.5);
  var pigment=0.f;
  var relief=1.f;
  var cavity=1.f;
  var seam=0.f;
  let groove=(info.w*15.5+.074*sin(p.x*2.+info.y*2.4))*6.283185;
  let fade=1.-smoothstep(1.45,4.65,fwidth(groove));
  if (id<.5){
    var x=p.x; var a=info.y; var d=info.z;
    var flank=mix(2.32,2.77,smoothstep(-4.6,-1.,x))+.09*cos(2.7*x);
    var border=mix(a-flank,.84-info.w,smoothstep(-.3,3.9,x));
    var frost=smoothstep(-.12,.12,border+edge*.73+.035*sin(x*8.+p.z*8.));
    var lightSpot=smoothstep(.53,.71,shade)*smoothstep(1.81,2.54,a);
    pigment=(.87*frost+.26*lightSpot)*(.67+.33*smoothstep(-4.,.5,x));
    pigment*=1.-.76*smoothstep(6.16,7.1,x);

    // 30 throat pleats widen to accommodate the distensible pouch.
    // Fade them out below a pixel to keep their silhouette stable.

    var extent=smoothstep(-1.4,.4,x)*(1.-smoothstep(5.8,6.88,x));
    var coverage=extent*(1.-smoothstep(.89,1.03,info.w));
    var valley=pow(clamp(.5+.5*cos(groove),0.,1.),4.);
    relief=1.-coverage*mix(.19,.66*valley,fade);
    var axis=normalize(bodyY);
    var t=axis-dot(axis,n)*n;
    var bump=sin(groove)*(.18+.95*valley);
    n=normalize(n-t*(coverage*fade*bump));
    // The corner of the mouth sits just behind the lower lip.
    seam=smoothstep(3.07,3.31,x)*(1.-smoothstep(6.9,7.1,x));
    var cleft=(1.-smoothstep(.019,.052,abs(d)))*seam;
    pigment=max(pigment,.34*bell((d-.083)*17.)*seam);
    cavity*=1.-.96*cleft;
    cavity*=1.-.58*bell((x-3.11)*3.04)*bell((a-1.76)*5.);
    cavity*=1.-.71*bell((x-1.51)*.89)*bell((a-2.05)*2.24);
    cavity*=1.-.34*bell((x-3.54)*3.4)*bell(a*7.);
  } else if (id<1.5){
    var u=info.y;
    pigment=smoothstep(.08,.39,u)*smoothstep(-.13,.17,.15+info.z*.65-info.w*.41+edge+.17*sin(13.*u));
    pigment=max(pigment,smoothstep(.65,.9,u+edge*.22));
    cavity*=.45+.55*smoothstep(.02,.45,u);
  } else if(id<2.5){
    pigment=(1.-smoothstep(-.48,.22,info.w))*
      smoothstep(.07,.46,info.y)*smoothstep(-.06,.23,info.z*.38+edge+.23);
    pigment+=.21*(1.-smoothstep(-1.,-.72,info.z));
  }
  var slate=mix(vec3f(.006,.011,.017),vec3f(.041,.064,.088),smoothstep(.07,.88,shade));
  var ivory=mix(vec3f(.26,.31,.32),vec3f(.76,.827,.779),shade);
  var base=mix(slate,ivory,clamp(pigment,0.,1.));
  // Broken pale speckles, tiny abrasions and thin healed rake marks.
  var freckle=smoothstep(.80,.91,pebbles.g*.25+fine.b*.55+micro.x*.2);
  base+=vec3f(.21,.208,.185)*freckle;
  var line=p.y-.12*p.z+.23*p.x+.02*pebbles.z;
  var scar=bell((line+.09)*78.)+.72*bell((line+.165)*113.)+.61*bell((line+.25)*110.);
  base+=vec3f(.19,.20,.21)*scar*bell((p.x-1.6)*2.1)*smoothstep(.14,.8,shade);
  if(id==4.){base=vec3f(.008,.014,.018);}
  if(id==5.){base=vec3f(.068,.045,.018);}
  if(id==6.){base=vec3f(.002);}
  if(id==7.){base=vec3f(1.8);}
  if(id==8.){base*=.73;}
  if(id==9.){base=vec3f(.46,.412,.312)*(.4+shade);}
  var perturb=(micro.xyz-.5)*.119+(fine.xyz-.5)*.055+(pebbles.xyz-.5)*.027;
  if(id>=4.&&id<=7.){perturb*=.08;}
  n=normalize(n+perturb-n*dot(n,perturb));

  // Wet surfaces pick up skylight at grazing angles, a broad overcast
  // reflection on the shoulders and a much sharper solar highlight.
  var nv=clamp(dot(n,v),0.,1.);
  var nl=max(dot(n,l),0.);
  var h=normalize(v+l);
  var nh=clamp(dot(n,h),0.,1.);
  var fresnel=.024+.58*pow(1.-nv,4.);
  var r=reflect(-v,n);
  var bounce=mix(vec3f(.028,.093,.144),vec3f(.38,.635,.86),smoothstep(-.85,.8,r.y));

  var ambient=mix(vec3f(.116,.212,.267),vec3f(.65,.81,.94),clamp(.52+.49*n.y,0.,1.));
  var diffuse=base*relief*(ambient+vec3f(1.19,1.,.78)*nl);
  var spec=.88*pow(nh,50.)+4.7*pow(nh,360.);
  var sheen=vec3f(.45,.69,.99)*pow(max(dot(n,normalize(vec3f(-.44,.84,.59))),0.),21.)*.112;
  var reflection=bounce*fresnel+sheen+vec3f(1.,.78,.54)*spec*smoothstep(0.,.36,nl);
  var wetLine=.68+.32*smoothstep(-.04,.59,heightOf(wp));
  var rgb=(diffuse+reflection)*cavity*wetLine;
  return rgb;
}

// Haze over the baked terrain mesh.
fn mountainColor(wp:vec3f,vColor:vec3f,light:vec3f,haze:vec3f,glow:vec3f)->vec3f {
  var ray=wp-draw.eyeTime.xyz;
  var s=max(dot(normalize(ray),light),0.);
  var d=length(ray);
  var mist=1.-exp(-.0043*d*(.48+.69*exp(-.045*max(0.,heightOf(wp)))));
  var rgb=mix(vColor,haze*(.31+.27*pow(s,5.)),mist*mist);
  rgb+=glow*(.45*pow(s,45.)+1.2*pow(s,290.))*mist;
  return rgb;
}

fn outputRGB(x:vec3f)->vec3f {
  let c=max(x,vec3f(0.));
  return select(pow(c,vec3f(1./2.4))*1.055-.055,c*12.92,c<=vec3f(.0031308));
}

// The body's up at an origin-relative position: the normal of the sphere
// that osculates the body under the eye (bodyUniform). Flat worlds: bodyUp (+y).
fn upAt(wp:vec3f)->vec3f{
  let u=draw.bodyUp.xyz; let R=draw.body.w;
  if(R<=0.){return u;}
  return normalize(wp-draw.body.xyz+u*R);
}

// Sun shadow at an origin-relative position: x the lit share (1 lit, 0 in
// shadow), y the weight of the map there (0 outside it, and off; 1 inside;
// at an instant also 1 outside, so baked shadows for another sun stay out).
fn sunShadow(wp:vec3f,n:vec3f,sun:vec3f)->vec2f{
  if(shadow.params.x<.5){return vec2f(1.,0.);}
  let out=vec2f(1.,shadow.more.z);
  let p=wp+(n*sign(dot(n,sun)+1e-4)+sun)*shadow.params.y;
  let c=shadow.vp*vec4f(p,1.);
  let edge=max(abs(c.x),abs(c.y));
  if(edge>=1. || c.z<=0. || c.z>=1.){return out;}
  let uv=c.xy*vec2f(.5,-.5)+.5;
  let r=c.z-shadow.params.z;
  let t=shadow.params.w;
  var s=0.;
  if(shadow.more.x>1.5){
    // Four taps of the filtered compare (2 x 2 texels each): soft edges about 3 texels wide.
    s=.25*(textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(-.6,-1.4)*t,r)
          +textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(1.4,-.6)*t,r)
          +textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(.6,1.4)*t,r)
          +textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(-1.4,.6)*t,r));
  }else{
    s=textureSampleCompareLevel(shadowMap,shadowSampler,uv,r);
  }
  let fade=smoothstep(shadow.more.y,1.,edge);
  return vec2f(mix(s,1.,fade),mix(1.,out.y,fade));
}

fn litMesh(base:vec3f,n:vec3f,v:vec3f,sun:vec3f,wp:vec3f,lit:f32)->vec3f {
  let metal=draw.params.y;
  let rough=max(.07,draw.params.x);
  let h=normalize(sun+v);
  let nl=max(0.,dot(n,sun));
  let nh=max(0.,dot(n,h));
  let gloss=2./(rough*rough);
  // Hemisphere ambient about the local up (on a globe the up under the point, not world y).
  let up=upAt(wp);
  var hemi=mix(draw.down.rgb,draw.up.rgb,.5+.5*dot(n,up));
  var key=draw.key.rgb*lit;
  if(draw.bodyUp.w>.5){
    // A globe world at an instant: light from the sun's elevation at this
    // point (sun-sky.js sunLight), so the terminator is right on the whole body.
    let s=dot(sun,up);
    key*=smoothstep(-.035,.07,s)*mix(vec3f(1.,.52,.26),vec3f(1.),smoothstep(0.,.26,s));
    hemi*=.048+.952*smoothstep(-.21,.05,s);
  }
  let f0=mix(vec3f(.04),base,metal);
  let diffuse=base*(1.-metal)*(hemi+key*nl);
  let spec=f0*(hemi*.33+nl*key*(gloss+2.)*.125*pow(nh,gloss));
  return draw.emissionKind.rgb+(diffuse+spec)*.3183099;
}

// A grid of point lamps (a world's lampGrid: a market's stall lamps, titan-market.js MARKET_LAMPS): lampC the
// grid's centre (xyz) and the lamp's radiance x r^2 (w; 0 off), lampX and lampZ its axes in frame units per metre
// and the column pitch and row offset (w), lampP the lamp's side offset, height, the awnings' height and this
// draw's translucency (thin cloth lit from behind), lampK the light's colour and the columns each side, lampA the
// awning: the lamps' inset from its front edge, its slope (down toward the front) and half depth. Each pixel takes
// the nearest column's two lamps in both rows: Lambert from a sphere of radius r (irradiance pi L r^2 cos/d^2, so
// radiance x r^2 cos/d^2 after litMesh's 1/pi), none above a stall's awning. Returns the light on a white.
fn lampGrid(wp:vec3f,n:vec3f)->vec3f{
  let k=draw.lampC.w;
  if(k<=0.){return vec3f(0.);}
  let ax=draw.lampX.xyz; let az=draw.lampZ.xyz;
  let s2=dot(ax,ax); let s=sqrt(s2);
  let up=upAt(wp);
  let d=wp-draw.lampC.xyz;
  let lx=dot(d,ax)/s2; let lz=dot(d,az)/s2; let ly=dot(d,up)/s;
  let pitch=draw.lampX.w; let rz=draw.lampZ.w; let half=draw.lampK.w;
  if(abs(lx)>pitch*(half+1.) || abs(lz)>rz+5. || ly>draw.lampP.z+2.){return vec3f(0.);}
  let col=clamp(round(lx/pitch),-half,half);
  var e=0.;
  for(var r=0;r<2;r++){
    let z=select(-rz,rz,r==1);
    // above this row's awning (its surface y = awningY - slope qz, qz from the stall's centre toward the aisle) the
    // cloth stops the lamps' light; its top is lit through it (translucency) only
    let qz=draw.lampA.x+(lz-z)*select(1.,-1.,z>0.);
    if(ly>draw.lampP.z-draw.lampA.y*qz+.05 && abs(qz)<draw.lampA.z+.05 && abs(lx-col*pitch)<1.5){continue;}
    for(var side=-1.;side<2.;side+=2.){
      let q=vec3f(col*pitch+side*draw.lampP.x-lx,draw.lampP.y-ly,z-lz);
      let dd=max(dot(q,q),.03);
      let c=dot(n,normalize(ax*q.x+up*(s*q.y)+az*q.z));
      e+=max(c,-draw.lampP.w*c)/dd;
    }
  }
  return draw.lampK.rgb*(k*e);
}

// Lit share of a use at the world's instant (night-windows.js windowClock:
// glow = homes, offices, hotels, shops; haze.xy = civic, industrial). Car parks
// and hospitals are steady; unknown uses mix homes and offices by height.
fn useShare(u:u32,H:f32)->f32{
  let A=draw.glow;
  switch(u){
    case 1u:{return A.x;}
    case 2u:{return A.y;}
    case 3u:{return A.z;}
    case 4u:{return draw.haze.z;}
    case 5u:{return .85;}
    case 6u:{return draw.haze.y;}
    case 7u:{return draw.haze.x;}
    case 8u:{return .62;}
    case 9u:{return 0.;}
    default:{return mix(A.x,A.y,smoothstep(30.,60.,H));}
  }
}

// Night windows of a building from data (night-windows.js; docs/night-windows-data-20261215.md):
// floor bands at the building's own floor height, lit by the share of its usage at
// the instant. m: metres about the foot (vertex shader; m.w 0: no foot known, the
// frame's metres), rec: the record (floors, floor height cm, base, code + 32 seed;
// rec.x 0: none, then 3.75 m floors and an unknown usage). Offices light whole floors
// in zones (a few rooms on dark floors: cleaners, late work), homes and hotels light
// flats of 2 to 4 bays; the top floor of a block over 45 m and a plant floor every
// 14 to 23 floors over 100 m stay dark; a lobby and a shop ground floor are lit.
// Level of detail as Moglob's nightNew: where a pixel spans more than a bay a floor
// shows its mean (lit floors stay bands), past a floor the building's mean.
// It follows the sun at the point (sun-sky.js nightGlow): 0 by day, full from -6 degrees.
fn buildingNight(m:vec4f,rec:vec4f,base:vec3f,wp:vec3f,sun:vec3f,gain:f32)->vec3f{
  let ln=cross(dpdy(m.xyz),dpdx(m.xyz));
  let has=rec.x>0.;
  let w=u32(rec.w);
  let usage=select(0u,w&15u,has);
  let fh=select(3.75,max(rec.y*.01,1.),has);
  let office=usage==2u||usage==4u||usage==6u||usage==7u;
  let bay=select(select(2.6,1.5,office),3.6,usage==3u||usage==5u);
  let g=vec2f(select(m.x,m.z,abs(ln.x)>abs(ln.z)),m.y)/vec2f(bay,fh);
  let fw=fwidth(g);
  let night=1.-smoothstep(-.1,.05,dot(sun,upAt(wp)));
  // By day: nothing more (after the derivatives, which need uniform control flow).
  if(night<=0.){return vec3f(0.);}
  let sd=select(ldnHash(floor(m.xz*.02)+vec2f(1.7,3.9))*1024.,f32(w>>5u),has);
  let N=select(1e4,rec.x,has);
  let H=select(m.y,N*fh,has);
  let wall=1.-smoothstep(.5,.8,abs(ln.y)/max(length(ln),1e-20));
  let cell=floor(g);
  let f=fract(g);
  let fl=cell.y;
  let p=useShare(usage,H);
  // floors with no lit rooms: above the roof, the top of a block over 45 m, plant floors over 100 m
  let plantN=floor(ldnHash(vec2f(sd,5.9))*10.)+14.;
  let plant=(fl>=N) || (fl<0.) || (H>45. && fl>=N-1.) || (H>100. && fl>3. && fract(fl/plantN)<.5/plantN);
  let live=select(1.,0.,plant);
  let lf=step(ldnHash(vec2f(fl,sd*.13)),p)*live;
  // offices: whole floors in zones; a few rooms on a dark floor
  let zone=floor(cell.x/(6.+floor(ldnHash(vec2f(sd,1.3))*6.)));
  let zh=ldnHash(vec2f(zone,fl)+sd*.05);
  let litO=(lf*step(.18,zh)+(1.-lf)*step(1.-p*.12,zh))*live;
  // homes and hotels: flats of 2 to 4 bays, the same split on every floor; most rooms of a lit flat
  let nF=select(floor(ldnHash(vec2f(sd,1.7))*3.)+2.,1.,usage==3u);
  let fid=floor((cell.x+floor(ldnHash(vec2f(sd,2.3))*nF))/nF);
  let flat=step(ldnHash(vec2f(fid,fl)+sd*.031),p);
  let rh=ldnHash(cell+vec2f(sd*.07,7.));
  let litH=(flat*step(.32,rh)+(1.-flat)*step(1.-p*.05,rh))*live;
  var lit=select(litH,litO,office);
  if(usage==5u){lit=live;}
  // the window in its cell: offices floor-to-ceiling glass, rooms a punched window
  let half=select(vec2f(.26,.29),vec2f(.46,.4),office||usage==5u);
  let pane=saturate((half.x-abs(f.x-.5))/max(fw.x,1e-4))*saturate((half.y-abs(f.y-.52))/max(fw.y,1e-4));
  let cov=4.*half.x*half.y;
  // far: the floor's mean (lit office floors stay bands), then the building's
  let floorMean=select(p,lf*.85+(1.-lf)*p*.12,office)*live;
  var L=mix(lit*pane,floorMean*cov,smoothstep(.3,.8,fw.x));
  L=mix(L,p*cov*.8,smoothstep(.45,1.1,fw.y));
  // colour: offices 3700 to 5200 K by building, homes mostly warm (u squared), hotels warmer, car parks green-white and dim
  let u=ldnHash(vec2f(fid,fl)+vec2f(3.1,sd*.011));
  var tint=mix(vec3f(1.,.6,.3),vec3f(.92,.95,1.),u*u*select(1.,.55,usage==3u));
  if(office || usage==8u){tint=mix(vec3f(1.,.86,.68),vec3f(.9,.94,1.),.45+.35*ldnHash(vec2f(sd,3.1)));}
  if(usage==5u){tint=vec3f(.55,.66,.58);}
  // the ground floor: a lit lobby (offices, hotels, blocks over 20 m), or a shop by the hour
  let ground=fl==0. && has;
  let podium=ground && (w&16u)!=0u;
  let lobby=ground && H>20. && usage!=5u && usage!=9u && ldnHash(vec2f(sd,9.2))<select(.65,1.,office||usage==3u);
  if(lobby){L=mix(cov,.5*cov,smoothstep(.3,.8,fw.x));tint=vec3f(1.,.86,.66);}
  if(podium){
    let shop=step(ldnHash(vec2f(floor(cell.x/3.),sd)),draw.haze.z*.85+.05);
    L=mix(shop*saturate((.45-abs(f.x-.5))/max(fw.x,1e-4)),draw.haze.z*.8,smoothstep(.3,.8,fw.x));
    tint=mix(vec3f(1.,.74,.46),vec3f(1.,.86,.68),ldnHash(vec2f(sd,4.4)));
  }
  return night*gain*(.62*L*tint*wall+.05*base);
}

// A clear coat (car paint, glass; vehicles.js userData.coat in draw.glow.w): the
// sky cube reflected by Fresnel's law (Schlick), and a sharp sun glint.
fn coatOver(rgb:vec3f,n:vec3f,v:vec3f,sun:vec3f,wp:vec3f,k:f32)->vec4f{
  let nv=clamp(dot(n,v),0.,1.);
  let f=k*(.04+.96*pow(1.-nv,5.));
  let env=textureSampleLevel(citySky,albedoSampler,reflect(-v,n),0.).rgb;
  var key=draw.key.rgb;
  if(draw.bodyUp.w>.5){key*=smoothstep(-.035,.07,dot(sun,upAt(wp)));}
  let glint=key*k*.18*pow(max(dot(n,normalize(sun+v)),0.),900.)*step(0.,dot(n,sun));
  return vec4f(mix(rgb,env,f)+glint,f);
}

// Damp stone. Intersect the reflected ray with the plane of the stall
// lamps and choose the column at that intercept. Lamp axes are relative
// to the floating origin. The wear stays on the lot as the camera moves.
fn marketSheen(rgb:vec3f,wp:vec3f,n:vec3f,v:vec3f,sun:vec3f,uv:vec2f)->vec3f{
  let up=upAt(wp);
  let ax=draw.lampX.xyz;
  let az=draw.lampZ.xyz;
  let scale=length(ax);
  let delta=(wp-draw.lampC.xyz)/scale;
  let p=vec2f(dot(delta,ax),dot(delta,az))/scale;
  let slab=floor(uv*4.);
  let wear=leafNoise(vec3f(p.x*2.1,1.,p.y*3.6));
  let grain=leafNoise(vec3f(p.y*13.,4.,p.x*24.));
  let damp=smoothstep(.16,.76,wear*.52+grain*.13+ldnHash(slab)*.35);
  let N=normalize(n+(ax*(grain-.5)+az*(wear-.5))*(.063/scale));
  let coat=.21+.52*damp;
  let stone=coatOver(rgb*(1.-.24*damp),N,v,sun,wp,coat).rgb;
  let bounce=reflect(-v,N);
  let c=dot(bounce,up);
  if(c<.095){return stone;}
  let t=(draw.lampP.y-dot(delta,up))/c;
  let q=p+vec2f(dot(bounce,ax),dot(bounce,az))*(t/scale);
  let pitch=draw.lampX.w;
  let x=clamp(round(q.x/pitch),-draw.lampK.w,draw.lampK.w)*pitch;
  let miss=vec2f(abs(q.x-x)-draw.lampP.x,abs(q.y)-draw.lampZ.w);
  let spread=.025+(.012-.008*damp)*t*t;
  let fresnel=.04+.96*pow(1.-clamp(dot(v,N),0.,1.),5.);
  let glint=exp(-dot(miss,miss)/spread)/spread;
  return stone+draw.lampK.rgb*(draw.lampC.w*glint*fresnel*coat);
}

// A tree's crown (kind 28, moglob-trees.js): leaf clumps in the normal and
// the shade (form metres, so they stay on the tree as it sways), fading with
// the pixel's footprint; light through the leaves when the eye faces the sun.
fn leafNoise(p:vec3f)->f32{
  return .5+.25*(sin(p.x*2.1+sin(p.y*2.7+p.z*1.3))+sin(p.z*2.3+sin(p.x*1.9-p.y*2.2)));
}
// Drift's frond glow (scene.wgsl material 4, titan-wild.js): sparse bioluminescent tips on a crown after dark, the
// glow stalks' bulbs lit whole. frond: x the radiance of one Drift emission unit (the window emitter over 0.9 W),
// y Drift's W, z the kind (Drift's sp), w 1. The tip noise is leafNoise on the form's own metres (Drift: vnoise 131).
fn driftHue(h:f32)->vec3f{return clamp(abs(fract(vec3f(h)+vec3f(0.,.667,.333))*6.-3.)-1.,vec3f(0.),vec3f(1.));}
fn frondGlow(local:vec3f,world:vec3f)->vec3f{
  let sp=i32(draw.frond.z+.5);
  let W=draw.frond.y;
  let c=floor(world.xz/6.5);
  let hc=fract(sin(dot(c,vec2f(12.9898,78.233)))*43758.5453);
  let glowHue=select(select(select(.47,.55,sp==1),.12,sp==3),.9,sp==5)+hc*.1;
  // leafNoise has a period of about 3 units: times 7.8 gives the spots of vnoise at 2.6 a metre (cells of 0.38 m)
  let q=vec3f(local.x*7.8+local.y*9.3,local.y*8.7,local.z*7.8);
  let tip=step(.84,leafNoise(q)*.6+leafNoise(q*2.3+vec3f(3.,1.,7.))*.4)*(.65+.35*sin(draw.eyeTime.w*.9+hc*25.));
  let bulb=select(0.,1.,sp==3);
  let k=select(select(1.,.3,sp==0),.6,sp==1);
  return driftHue(glowHue)*(tip*.7+bulb*.6+.01)*(.02+1.2*W*W)*k*draw.frond.x;
}
fn foliage(base:vec3f,local:vec3f,n0:vec3f,v:vec3f,sun:vec3f,wp:vec3f,lit:f32)->vec3f{
  let leaf=smoothstep(.0,.05,base.g-base.r*1.04);
  let fw=length(fwidth(local));
  let near=leaf*(1.-smoothstep(.25,1.1,fw));
  let q=local*1.9;
  let c1=leafNoise(q);
  let c2=leafNoise(q*2.7+vec3f(7.,3.,1.));
  let bump=vec3f(c1-.5,c2-.5,leafNoise(q.zxy*1.4)-.5);
  let n=normalize(n0+near*1.6*(bump-n0*dot(bump,n0)));
  // Gaps between clumps are darker; a few clumps catch more light.
  let clump=mix(1.,.5+.8*c1*(.55+.45*c2),near*.9+leaf*.1);
  var rgb=litMesh(base*clump,n,v,sun,wp,lit);
  let back=pow(saturate(dot(-v,sun)),4.)*leaf*lit;
  rgb+=draw.key.rgb*base*vec3f(.8,1.05,.45)*back*.1;
  return rgb;
}

// AlphaFormat is backed by r8unorm. Reconstruct the same black texel for
// visible surfaces and the shadow pass, keeping ordinary red maps unchanged.
fn sampleAlbedo(uv:vec2f)->vec4f {
  let t=textureSample(albedo,albedoSampler,uv);
  return select(t,vec4f(0.,0.,0.,t.r),draw.mask.y>=2.);
}

// Alpha-tested casters (leaf sprays): the cut-out, no colour.
@fragment fn casterCut(i:Vary) {
  let a=sampleAlbedo(i.uv).w*i.tint.w;
  if(a<draw.mask.w){discard;}
}

@fragment fn fs(i:Vary)->@location(0) vec4f {
  let face=cross(dpdy(i.wp),dpdx(i.wp));
  let v=normalize(draw.eyeTime.xyz-i.wp);
  let sun=draw.sunNear.xyz;
  let n=normalize(select(face,i.n,dot(i.n,i.n)>1e-16));
  let kind=u32(draw.emissionKind.w);
  var rgb=i.tint.rgb;
  var alpha=i.tint.w;
  // the grain of a person's cross-fade: about a pixel of the mesh's own metres (derivatives in uniform flow)
  let grain=fwidth(i.local);
  if(kind==29u && i.wall.x>0.){
    // a person's level change (characters/body.js): a dithered cross-fade by a hash of the mesh point, the same
    // in both eyes; 1..127 the incoming share, 128..255 the outgoing level's share already gone. Cells of about a
    // pixel (a power of two, 2 mm at least), as the live levels (field-shader.js ditherCut)
    let out=i.wall.x>=128.;
    let share=select(i.wall.x,i.wall.x-128.,out)/127.;
    let cell=exp2(ceil(log2(max(.002,1.5*max(grain.x,max(grain.y,grain.z))))));
    let h=fract(sin(dot(floor(i.local/cell),vec3f(12.9898,78.233,37.719)))*43758.5453);
    if(select(h>=share,h<share,out)){discard;}
  }
  if(kind>0u && kind<=20u){
    var sh=vec2f(1.,0.);
    if(kind==1u || kind==3u){sh=sunShadow(i.wp,n,sun);}
    rgb=facade(kind,i.wp+draw.origin.xyz,i.local,n,rgb,i.uv,i.wall,i.panel,v,sun,sh);
    // Walls toward the sun in the shadow of another building.
    if(kind==1u){rgb*=1.-.4*(1.-sh.x)*sh.y*smoothstep(0.,.12,dot(n,sun));}
  }else if(kind==21u){
    rgb=mountainColor(i.wp,rgb,sun,draw.haze.rgb,draw.glow.rgb);
  }else if(kind==23u){
    rgb=skinColor(i.local,i.wp,n,i.wall,i.bodyY,sun);
  }else if(kind==25u){
    let x=abs(i.uv.x-.5); let y=i.uv.y;
    let wave=sin(103.*y+cos(x*102.+y*13.)-draw.eyeTime.w*6.);
    let d=(x-.09-.34*y)*34.+wave*.6;
    alpha=(.64*exp(-d*d)+.3*exp(-x*x*40.)*smoothstep(.1,.3,y))*(1.-y)*(.84+.16*wave);
    rgb=vec3f(.587,.748,.933);
  }else if(kind==26u){
    rgb=vec3f(.001,.002,.004);
    alpha=.94*(1.-smoothstep(.045,.49,length(i.uv-.5)));
  }else{
    let texel=sampleAlbedo(i.uv);
    rgb*=texel.rgb;
    alpha*=texel.w;
    // An emitter (userData.emitter, emissive.js): its colour times the kind's radiance this frame (emissionKind.r,
    // linear light: over 1 where it is brighter than a sunlit white).
    if(kind==27u){
      rgb*=draw.emissionKind.r;
      if(draw.glow.x>0.){
        // Drift's mast light (scene.wgsl material 10): 0.4 + 5 b, b a short flash at 0.6 Hz on each mast's own phase,
        // or for two masts in five the city's Morse key (glow.y); glow.x is one Drift unit of this emitter
        let c=floor(i.wall.xz*.5);
        let ph=fract(sin(dot(c,vec2f(12.9898,78.233)))*43758.5453);
        var b=smoothstep(.75,.8,fract(draw.eyeTime.w*.6+ph*8.19));
        if(fract(ph*7.31)<.4){b=draw.glow.y;}
        rgb*=draw.glow.x*(.4+5.*b);
      }
    }
    if(kind==0u || kind==29u){
      let base=rgb;
      let sh=sunShadow(i.wp,n,sun);
      let lit=mix(1.,sh.x,sh.y);
      rgb=litMesh(base,n,v,sun,i.wp,lit)+base*(1.-draw.params.y)*lampGrid(i.wp,n);
      if(draw.lampA.w>0. && draw.lampC.w>0.){rgb=marketSheen(rgb,i.wp,n,v,sun,i.uv);}
      // a person's lit parts (characters/body.js, slot 9: suit lights, android rings, knee lamps): Drift's glow,
      // 0.6 by day to 2 at night (scene.wgsl case 24, part 8)
      if(kind==29u && abs(i.panel.x-9.)<.5){rgb+=base*mix(.6,2.,smoothstep(.05,-.15,dot(sun,upAt(i.wp))));}
      if(draw.lampP.w>0.){
        // thin cloth (an awning): Drift's translucency (scene.wgsl lightSurf: wrapped light and the key seen through
        // it, trans x key x (-v.sun)^3 x 0.8), over pi as the engine's key is pi times Drift's
        let tr=draw.lampP.w;
        let nl=dot(n,sun);
        let wrap=clamp((nl+.45)/1.45,0.,1.)-max(nl,0.);
        let back=pow(clamp(dot(-v,sun),0.,1.),3.);
        rgb+=base*draw.key.rgb*.3183099*tr*(wrap+.8*back*(.3+.7*lit));
      }
      if(draw.haze.w>0.){rgb+=buildingNight(i.wall,i.panel,base,i.wp,sun,draw.haze.w);}
      if(draw.frond.x>0.){rgb+=frondGlow(i.local,i.wp+draw.origin.xyz);}
      if(draw.glow.w>0.){
        // the coat over a surface that lets light through (glass, alpha < 1): its own colour keeps alpha (1 - f) of the
        // pixel and the reflection f, so a clear sheet (alpha near 0) shows the sky by Fresnel's law and little else
        let c=coatOver(rgb,n,v,sun,i.wp,draw.glow.w);
        let a=mix(alpha,1.,c.w);
        rgb=(c.rgb-rgb*(1.-c.w)*(1.-alpha))/max(a,1e-4);
        alpha=a;
      }
    }else if(kind==28u){
      let sh=sunShadow(i.wp,n,sun);
      rgb=foliage(rgb,i.local,n,v,sun,i.wp,mix(1.,sh.x,sh.y));
    }
  }
  if(i.wp.y+draw.origin.y<draw.mask.z || alpha<draw.mask.w){discard;}
  let night=draw.up.w>.5 && sun.y<0.;
  if(kind==24u){
    // Unlit materials (road ribbons, place-layer posts): dark at night. A globe
    // world at an instant follows the sun at the point (as litMesh's sky light).
    let s=dot(sun,upAt(i.wp));
    // In the sun's shadow (road ribbons over shaded ground, the inner leaves of a crown).
    let sh=sunShadow(i.wp,n,sun);
    rgb*=1.-.5*(1.-sh.x)*sh.y*smoothstep(-.02,.05,s);
    if(draw.bodyUp.w>.5){rgb*=mix(vec3f(.026,.03,.037),vec3f(1.),smoothstep(-.21,.05,s));}
    else if(draw.up.w>.5 && s<0.){rgb*=vec3f(.026,.03,.037);}
  }
  if(shadow.more.w>.5){
    // ?shadowdebug: red where the map says shadow, blue outside the map.
    let d=sunShadow(i.wp,n,sun);
    rgb=mix(rgb,mix(vec3f(.1,.2,1.),vec3f(1.,.05,.02),1.-d.x),.6*max(1.-d.x,1.-d.y));
  }
  rgb=outputRGB(rgb);
  if(draw.params.w>0.){
    if(draw.up.w>.5){
      // Aerial perspective must meet the actual sky colour in each
      // direction. A single fog tint leaves a visible line at the map edge.
      let air=outputRGB(textureSampleLevel(citySky,albedoSampler,-v,0.).rgb);
      let d=length(i.wp-draw.eyeTime.xyz);
      let far=smoothstep(135.,456.,d);
      let mist=clamp(.048*(1.-exp(-.027*d))+.73*far+.31*smoothstep(319.,490.,d),0.,1.);
      let haze=mix(vec3f(.651,.73,.802),air,far);
      if(night){
        let darkAir=.026*(1.-exp(-.018*d))+.97*smoothstep(170.,472.,d);
        rgb=mix(rgb,air,darkAir);
        if(draw.up.w>1.5){
          // Windblown haze behind the near roof pair. Keep the distant
          // windows visible, but pull them back from the flight corridor.
          let bank=.38*smoothstep(10.,31.,d)+.27*smoothstep(28.,125.,d);
          let mistTint=mix(vec3f(.16,.22,.343),air,.42);
          rgb=mix(rgb,mistTint,bank*(1.-darkAir));
        }
      }else{
        rgb=mix(rgb,haze,mist);
      }
    }else if(draw.origin.w>0.){
      // Height haze (preset.haze; Drift's fogParts): extinction origin.w * exp(-key.w * height),
      // integrated along the ray in closed form, clear for the first down.w, compressed far out.
      let d=max(length(i.wp-draw.eyeTime.xyz),1e-4);
      let c=draw.down.w;
      let tt=max(d-c,0.)/(1.+max(d-57.*c,0.)/(257.*c));
      let b=draw.key.w;
      let h0=max(heightOf(draw.eyeTime.xyz),0.);
      let dh=(heightOf(i.wp)-h0)*tt/d;
      let e0=exp(-b*h0);
      var od=e0*tt;
      if(abs(b*dh)>1e-4){od=(e0-exp(-b*(h0+dh)))*tt/(b*dh);}
      let amt=clamp(1.-exp(-draw.origin.w*od),0.,1.);
      // Drift's street sheen (scene.wgsl road: reflection 0.05 + 0.55 Fresnel): the city floor (facing up, under
      // 2 m) reflects the air at a grazing look, which fills a street with Drift's amber by day
      let floorK=smoothstep(.8,.95,dot(n,upAt(i.wp)))*(1.-smoothstep(.5,2.,heightOf(i.wp)));
      if(draw.smog.w>0. && floorK>0.){
        let r=reflect(-v,n);
        let sky=mix(draw.fogFar.rgb,draw.fogFar.rgb*.6+draw.key.rgb*.22,pow(max(dot(r,sun),0.),8.));
        rgb=mix(rgb,outputRGB(sky),floorK*(.05+.55*pow(1.-max(dot(n,v),0.),4.)));
      }
      let fc=mix(draw.fogFar.rgb,draw.fogFar.rgb*.6+draw.key.rgb*.22,pow(max(dot(-v,sun),0.),8.));
      rgb=mix(rgb,outputRGB(fc),amt);
      // The haze aloft (preset.haze.high: two layers, extinction at height 0 and falloff, world units; Titan's from
      // Drift's space view): over the whole path, no clear distance; what hides the ground from high up
      if(draw.high.x>0.){
        var odH=0.;
        for(var k=0;k<2;k++){
          let dk=select(draw.high.x,draw.high.z,k==1);
          let bk=select(draw.high.y,draw.high.w,k==1);
          let ek=exp(-bk*h0);
          let dhk=heightOf(i.wp)-h0;
          var o2=ek*d;
          if(abs(bk*dhk)>1e-4){o2=(ek-exp(-bk*(h0+dhk)))*d/(bk*dhk);}
          odH+=dk*o2;
        }
        rgb=mix(rgb,outputRGB(fc),clamp(1.-exp(-odH),0.,1.));
      }
      // Drift's street smog (fogParts' second term): density smog.w, falloff 3.75 times the haze's, up to 0.7,
      // in-scattered light preset.haze.smog.color (display levels); no extra pass
      if(draw.smog.w>0.){
        let b2=3.75*b;
        let e2=exp(-b2*h0);
        var od2=e2*tt;
        if(abs(b2*dh)>1e-4){od2=(e2-exp(-b2*(h0+dh)))*tt/(b2*dh);}
        // what is bright (lit windows, lamps: well over 1 in Drift's HDR, where they show through) keeps more of itself
        let keep=1.-.6*smoothstep(.55,1.,max(rgb.r,max(rgb.g,rgb.b)));
        rgb=mix(rgb,draw.smog.rgb,clamp(1.-exp(-draw.smog.w*od2),0.,.7)*keep);
      }
    }else{
      rgb=mix(rgb,outputRGB(draw.fogFar.rgb),smoothstep(draw.sunNear.w,draw.fogFar.w,1./i.pos.w));
    }
  }
  return vec4f(sceneOut(rgb),alpha);
}
`;function Ea(e,t,r="vertex"){let a=0;const i=e.map((s,n)=>{const u={shaderLocation:t+n,format:"float32x"+s,offset:a};return a+=4*s,u});return{arrayStride:a,stepMode:r,attributes:i}}const br=[3,3,4,2,4,4,4,4],ir=[Ea(br,0),Ea([4,4,4,4,4],8,"instance")],hn={arrayStride:4,stepMode:"instance",attributes:[{shaderLocation:8,format:"uint32",offset:0}]},pn=[ir[0],hn],hr=new Ee,mn=new dt(1,1,1);function ss(e,t){if(t.userData?.crowd)return 29;if(t.userData?.emitter||t.userData?.nightLit)return 27;if(t.userData?.foliage)return 28;if(t.isMeshBasicMaterial||t.isSpriteMaterial)return 24;if(!t.isShaderMaterial)return 0;const r=t.uniforms;return Xs(e,t)||(r.pores?23:r.haze?21:r.time?25:26)}function Ra(e,t,r){const a=e.createShaderModule({label:"Meridian • surface materials",code:dn+lt(xt(t))}),i=new Map,s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,n=e.createBindGroupLayout({entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{}},{binding:4,visibility:GPUShaderStage.FRAGMENT,texture:{viewDimension:"cube"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{}}]}),u=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"comparison"}}]}),c=e.createPipelineLayout({bindGroupLayouts:[n,u]}),d=[],h=b=>b?{module:a,entryPoint:"vsRows",buffers:pn}:{module:a,entryPoint:"vs",buffers:ir};function o(b,T){return d[(b?1:0)+(T?2:0)]??=e.createRenderPipeline({label:"Meridian • sun shadow casters"+(b?", cut out":""),layout:e.createPipelineLayout({bindGroupLayouts:[n]}),vertex:h(T),...b&&{fragment:{module:a,entryPoint:"casterCut",targets:[]}},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:Ie("less"),depthBias:-2,depthBiasSlopeScale:-1.5}})}function v(b,T){const G=b.blending===ar?"add":b.transparent?"alpha":"solid",V=(T?16:0)+(G==="add"?8:G==="alpha"?4:0)+(b.depthWrite?2:0)+(b.depthTest?1:0);if(!i.has(V)){const W=G+b.depthWrite+b.depthTest+(T?" rows":""),j=G==="solid"?void 0:{color:{srcFactor:"src-alpha",dstFactor:G==="add"?"one":"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};i.set(V,e.createRenderPipeline({label:"Meridian • "+W,layout:c,vertex:h(T),fragment:{module:a,entryPoint:"fs",targets:[{format:t,blend:j}]},primitive:{topology:"triangle-list"},depthStencil:{format:r,depthWriteEnabled:b.depthWrite,depthCompare:b.depthTest?Ie("less-equal"):"always"}}))}return i.get(V)}const f=new Map;function M(b){let T=f.get(b);if(!T){let G=function(){b.removeEventListener?.("dispose",G);for(const V of T.objects)V.destroy();f.delete(b)};T={objects:new Set,release:G,draws:new Map},f.set(b,T),b.addEventListener?.("dispose",G)}return T}function x(b,T,G,V,W=G.length,j=G.byteLength){const ae=e.createBuffer({label:V,size:j,usage:T|GPUBufferUsage.COPY_DST});return b.objects.add(ae),W&&e.queue.writeBuffer(ae,0,G,0,W),ae}const l=M(hr),p=e.createTexture({size:[1,1,6],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING});l.objects.add(p);const y=p.createView({dimension:"cube"}),w=e.createTexture({size:[1,1],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING});l.objects.add(w);const S=x(l,GPUBufferUsage.UNIFORM,new Float32Array(24)),P=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:w.createView()},{binding:2,resource:e.createSampler({compare:Ie("less")})}]}),_=x(l,GPUBufferUsage.STORAGE,new Float32Array(hr.elements)),A=x(l,GPUBufferUsage.VERTEX,new Float32Array([...hr.elements,1,1,1,1])),g=["clamp-to-edge","repeat"].map(b=>e.createSampler({addressModeU:b,addressModeV:b,minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"}));function z(b){const T=M(b||hr);if(T.view&&T.version===b?.version)return T.view;const G=b?.image??{width:1,height:1,data:new Uint8Array([255,255,255,255])},{width:V,height:W}=G;let j=G.data;if(!j){let pe=G.getContext?.("2d");if(!pe){const le=document.createElement("canvas");le.width=V,le.height=W,pe=le.getContext("2d"),pe.drawImage(G,0,0)}j=pe.getImageData(0,0,V,W).data}const ae=j.length===V*W,te=(b?.isDataTexture||b?.userData?.aerial)&&b.generateMipmaps?1+Math.floor(Math.log2(Math.min(V,W))):1;T.texture||(T.texture=e.createTexture({size:[V,W],mipLevelCount:te,format:ae?"r8unorm":b?.colorSpace===Rs?"rgba8unorm-srgb":"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),T.objects.add(T.texture),T.view=T.texture.createView());const $=ae?1:4;let ne=V,we=W;for(let pe=0;pe<te&&(e.queue.writeTexture({texture:T.texture,mipLevel:pe},j,{bytesPerRow:ne*$},[ne,we]),pe+1!==te);pe++){const le=ne*$,ee=new Uint8Array((ne>>1)*(we>>1)*$);let de=0;for(let me=0;me+1<we;me+=2)for(let ye=0;ye+1<ne;ye+=2)for(let be=0;be<$;be++){const Ce=me*le+ye*$+be;ee[de++]=j[Ce]+j[Ce+$]+j[Ce+le]+j[Ce+$+le]+2>>2}j=ee,ne>>=1,we>>=1}return T.version=b?.version,T.view}function m(b,T,G,V,W,j="",ae=V.length,te=V.byteLength){let $=b[T];if($&&$.size===te)e.queue.writeBuffer($,0,V,0,ae);else{$&&(b.objects.delete($),$.destroy());const ne=W.name||W.parent?.name||W.geometry?.name||W.geometry?.type||W.type;b[T]=x(b,G,V,"Mesh "+T+j+" · "+ne,ae,te)}return b[T]}let k=new Float32Array(0);function q(b,T,G,V){const W=ir[0].arrayStride/4,j=V*W;let ae;j>1<<22?ae=new Float32Array(j):(k.length<j&&(k=new Float32Array(Math.min(1<<22,Math.max(j,k.length*1.5))|0)),ae=k.subarray(0,j).fill(0));let te=0;for(let $=0;$<b.length;$++){const ne=b[$];if(ne&&!ne.isInterleavedBufferAttribute&&!ne.normalized&&ne.array instanceof Float32Array){const we=Math.min(ne.itemSize,br[$]),pe=ne.array,le=ne.itemSize;for(let ee=0,de=te,me=G*le;ee<V;ee++,de+=W,me+=le)for(let ye=0;ye<we;ye++)ae[de+ye]=pe[me+ye]}else if(ne){const we=Math.min(ne.itemSize,br[$]);for(let pe=G,le=te;pe<G+V;pe++,le+=W)ae[le]=ne.getX(pe),we>1&&(ae[le+1]=ne.getY(pe)),we>2&&(ae[le+2]=ne.getZ(pe)),we>3&&(ae[le+3]=ne.getW(pe))}te+=br[$]}for(let $=6;$<ae.length;$+=W)T.color||(ae[$]=ae[$+1]=ae[$+2]=1),T.color?.itemSize!==4&&(ae[$+3]=1);return ae}const E=[null,null,null,null,null,null,null,null];function R(b){return E[0]=b.position,E[1]=b.normal,E[2]=b.color,E[3]=b.uv,E[4]=b.wall??b.paving??b.trait,E[5]=b.panel,E[6]=b.skinIndex,E[7]=b.skinWeight,E}const L=b=>b?.data?.version??b?.version;function C(b,T){if(!b.fields)return!1;for(let G=0;G<8;G++)if(b.fields[G]!==T[G]||b.version[G]!==L(T[G]))return!1;return!0}function U(b,T,G,V){if(!b.vertex||b.vertex.size>=V||b.partialBase!==G.base||b.partialVersion<G.floor||!b.partialCount||!C(b,b.fields))return 0;for(let j=0;j<T.length;j++)if(T[j]?.itemSize!==b.fields[j]?.itemSize||L(T[j]))return 0;let W=Math.min(b.partialCount,G.vertexCount);for(const j of G.log)j.v>b.partialVersion&&(W=Math.min(W,j.start));return W}let O=null;const D=[];function B(b,T){const G=M(b),V=b.attributes,W=R(V),j=b.userData.partial;if(j&&G.vertex&&G.partialBase===j.base&&G.partialVersion>=j.floor&&C(G,W)){if(G.partialVersion!==j.version){const ae=ir[0].arrayStride;for(const te of j.log)te.v>G.partialVersion&&e.queue.writeBuffer(G.vertex,te.start*ae,q(W,V,te.start,te.count));G.partialVersion=j.version}}else if(!G.vertex||j||!C(G,W)){const ae=ir[0].arrayStride,te=V.position.count*ae,$=j?U(G,W,j,te):0,ne=q(W,V,$,(j?.vertexCount??V.position.count)-$),we=j?GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_SRC:GPUBufferUsage.VERTEX;if($){const pe=G.vertex,le=$*ae;G.vertex=x(G,we,ne,pe.label,0,te),O??=e.createCommandEncoder({label:"Mesh growth"}),O.copyBufferToBuffer(pe,0,G.vertex,0,le),ne.length&&e.queue.writeBuffer(G.vertex,le,ne),G.objects.delete(pe),D.push(pe)}else m(G,"vertex",we,ne,T,"",ne.length,te);G.fields=W.slice(),G.version=W.map(L),G.partialBase=j?.base,G.partialVersion=j?.version}return j&&(G.partialCount=j.vertexCount),b.index&&(b.index!==G.indices||G.indexVersion!==b.index.version)&&(j&&b.index===G.indices&&G.index?.size===b.index.array.byteLength?j.indexCount&&e.queue.writeBuffer(G.index,0,b.index.array,0,j.indexCount):j&&b.index.array instanceof Uint32Array?m(G,"index",GPUBufferUsage.INDEX,b.index.array,T,"",j.indexCount):m(G,"index",GPUBufferUsage.INDEX,new Uint32Array(b.index.array),T),G.indices=b.index,G.indexVersion=b.index.version),G}const F=new Ee,I=new jr;function Z(b,T){const G=b[T],V=b[T+1],W=b[T+2],j=b[T+3];if(!(j>0))return!1;const ae=I.planes;for(let te=0;te<6;te++){const $=ae[te],ne=$.normal;if(ne.x*G+ne.y*V+ne.z*W+$.constant<-j)return!1}return!0}function H(b,T,G){const{data:V,slot:W,bounds:j}=b;let ae=b.visibleCount;if(!b.denseReady){b.dense?.length!==T.count&&(b.dense=new Uint32Array(T.count));for(let le=0;le<G;le++)W[le]&&(b.dense[(W[le]-1)/20]=le);b.denseReady=!0}const te=b.dense,$=b.edits??=new Uint32Array(8);let ne=0,we=V.length,pe=0;for(let le=0;le<G;le++){const ee=W[le];let de,me;if(Z(j,le*4)){if(ee)continue;de=ae++,me=le}else{if(!ee||(W[le]=0,de=(ee-1)/20,ae--,de===ae))continue;me=te[ae]}te[de]=me;const ye=de*20;W[me]=ye+1;for(let be=0;be<16;be++)V[ye+be]=T.array[me*16+be];V.fill(1,ye+16,ye+20),we=Math.min(we,ye),pe=Math.max(pe,ye+20),ne<$.length&&($[ne]=ye),ne++}if(b.visibleCount=ae,!ne||we>=ae*20)return b.instance;if(pe=Math.min(pe,ae*20),ne>$.length||pe-we<=1024)e.queue.writeBuffer(b.instance,we*4,V,we,pe-we);else{$.fill(V.length,ne),$.sort();let le=we,ee=we+20;for(let de=1;de<ne&&$[de]<pe;de++)$[de]-ee>=1024&&(e.queue.writeBuffer(b.instance,le*4,V,le,ee-le),le=$[de]),ee=$[de]+20;e.queue.writeBuffer(b.instance,le*4,V,le,ee-le)}return b.instance}function Y(b,T,G,V,W){for(let j=0;j<16;j++)b[T++]=G.array[16*W+j];return b[T++]=V?V.getX(W):1,b[T++]=V?V.getY(W):1,b[T++]=V?V.getZ(W):1,b[T++]=V&&V.itemSize>3?V.getW(W):1,T}function J(b,T){const G=b.instanceMatrix,V=b.instanceColor;if(T.rowMatrix!==G||T.matrixVersion!==G.version||T.rowColor!==V||T.colorVersion!==V?.version){const W=new Float32Array(G.count*20);for(let j=0;j<G.count;j++)Y(W,j*20,G,V,j);m(T,"rows",GPUBufferUsage.STORAGE,W,b),T.rowMatrix=G,T.rowColor=V,T.matrixVersion=G.version,T.colorVersion=V?.version}return T.rows}function Q(b,T,G,V){const W=V*4,j=16*V,ae=G.center.x,te=G.center.y,$=G.center.z,ne=b.bounds;b.slot[V]=0,ne[W]=T[j]*ae+T[j+4]*te+T[j+8]*$+T[j+12],ne[W+1]=T[j+1]*ae+T[j+5]*te+T[j+9]*$+T[j+13],ne[W+2]=T[j+2]*ae+T[j+6]*te+T[j+10]*$+T[j+14];const we=T[j]*T[j]+T[j+1]*T[j+1]+T[j+2]*T[j+2],pe=T[j+4]*T[j+4]+T[j+5]*T[j+5]+T[j+6]*T[j+6],le=T[j+8]*T[j+8]+T[j+9]*T[j+9]+T[j+10]*T[j+10];ne[W+3]=G.radius*Math.sqrt(Math.max(we,pe,le))}function K(b,T,G){if(!b.isInstancedMesh)return A;const V=b.instanceMatrix,W=b.instanceColor,j=G.shadowCaster?1/0:b.userData.maxDistance?.()??1/0,ae=(G.economy===!0||b.userData.cullInstances===!0)&&b.count>=128,te=G.shadowCaster||b.userData.cullInstances==="always"?b.count>=16:b.frustumCulled&&(j<1/0||ae);te&&F.multiplyMatrices(G.cullVP??G.vp,b.matrixWorld);const $=te&&b.userData.staticInstances===!0&&!b.isSkinnedMesh&&!b.userData.partial&&V.count*80<=e.limits.maxStorageBufferBindingSize,ne=!$&&te&&!W&&j===1/0&&b.geometry.userData.unorderedInstances===!0&&!b.material.transparent&&b.material.depthTest&&b.material.depthWrite,we=T.matrix===V&&T.matrixVersion===V.version,pe=T.color===W&&T.colorVersion===W?.version;if(T.instance&&we&&pe&&T.cull===te&&T.sourceCount===b.count&&T.unordered===ne&&T.indexed===$&&(!te||T.vp.equals(F)&&T.maxDistance===j&&(j===1/0||T.eye.equals(G.eye))))return T.instance;te&&(b.geometry.boundingSphere||b.geometry.computeBoundingSphere(),I.setFromProjectionMatrix(F,Ht),(T.vp??=new Ee).copy(F),j<1/0&&(T.eye??=new xe).copy(G.eye),T.maxDistance=j,T.slot?.length!==V.count&&(T.slot=new Uint32Array(V.count)));const le=$?1:20;(T.indexed!==$||T.data?.length!==V.count*le)&&(T.indexed=$,T.data=$?new Uint32Array(V.count):new Float32Array(V.count*le),T.slot?.fill(0));const ee=T.data;let de=0;const me=Math.min(b.count,V.count);if(ne&&T.unordered&&we&&pe&&T.sourceCount===me)return H(T,V,me);T.unordered=ne,T.denseReady=!1;let ye=te&&(!T.cull||!we||T.sourceCount!==me);const be=V.array,Ce=b.geometry.boundingSphere,Le=b.userData.partial;if(ye&&Le&&T.cull&&T.matrix===V&&T.color===W&&T.boundsBase===Le.base&&T.boundsVersion>=Le.floor&&T.bounds?.length===V.count*4){for(const Be of Le.log)if(Be.v>T.boundsVersion)for(let Ze=Be.start;Ze<Be.start+Be.count;Ze++)Q(T,be,Ce,Ze);ye=!1}te&&(T.boundsBase=Le?.base,T.boundsVersion=Le?.version),ye&&T.bounds?.length!==V.count*4&&(T.bounds=new Float32Array(V.count*4)),te&&!pe&&(!Le||we)&&T.slot.fill(0);let Ae=ee.length,it=0,Pt=0,St=0;const Ne=b.matrixWorld.elements,_e=G.eye?.x??0,Se=G.eye?.y??0,fr=G.eye?.z??0,ur=j<1/0?b.matrixWorld.getMaxScaleOnAxis():1;for(let Be=0;Be<me;Be++){if(te){const Ze=Be*4;ye&&Q(T,be,Ce,Be);let nt=Z(T.bounds,Ze);if(nt&&j<1/0){const Tt=T.bounds,Oe=Tt[Ze],$t=Tt[Ze+1],pt=Tt[Ze+2],Lt=Ne[0]*Oe+Ne[4]*$t+Ne[8]*pt+Ne[12]-_e,Ve=Ne[1]*Oe+Ne[5]*$t+Ne[9]*pt+Ne[13]-Se,mt=Ne[2]*Oe+Ne[6]*$t+Ne[10]*pt+Ne[14]-fr;nt=Math.sqrt(Lt*Lt+Ve*Ve+mt*mt)<=j+Tt[Ze+3]*ur}if(!nt){T.slot[Be]=0;continue}if(T.slot[Be]===de+1){de+=le;continue}T.slot[Be]=de+1}de<Ae?Ae=de:de-it>St-Pt&&(Pt=it,St=de),it=de+le,$?ee[de++]=Be:de=Y(ee,de,V,W,Be)}return T.cull=te,T.sourceCount=b.count,T.visibleCount=de/le,T.matrix=V,T.color=W,T.matrixVersion=V.version,T.colorVersion=W?.version,!T.instance||T.instance.size!==ee.byteLength?m(T,"instance",GPUBufferUsage.VERTEX,ee,b,G.shadowCaster?" shadow":G.mirrored?" mirror":"",de):(St-Pt>=1024&&(e.queue.writeBuffer(T.instance,Ae*4,ee,Ae,Pt-Ae),Ae=St),it>Ae&&e.queue.writeBuffer(T.instance,Ae*4,ee,Ae,it-Ae),T.instance)}const re=new Ee;function ce(b,T){if(!b.isSkinnedMesh)return _;const G=b.skeleton;G.update();const V=T.boneData??=new Float32Array(G.bones.length*16);for(let W=0;W<V.length;W+=16)re.fromArray(G.boneMatrices,W).premultiply(b.bindMatrixInverse).multiply(b.bindMatrix).toArray(V,W);return m(T,"bones",GPUBufferUsage.STORAGE,V,b)}const ue=new jr,fe=new ca,ge=new ca;function ke(b){return b.boundingSphere!==void 0?(b.boundingSphere===null&&b.computeBoundingSphere(),ge.copy(b.boundingSphere).applyMatrix4(b.matrixWorld)):(b.geometry.boundingSphere===null&&b.geometry.computeBoundingSphere(),ge.copy(b.geometry.boundingSphere).applyMatrix4(b.matrixWorld))}const Te=4,ze=new xe,X=new xe,se=new xe,oe=new dt,he=new dt,Re=new dt,ve=new dt,Pe=new dt(0),N=new Float32Array(128),ie=new Float64Array(8),Ue=new xe,Me=new Ee,wt=new xe,Yt=new Ee,at=[],Ct=[];let ht=0,De=null,ct,$e=!1,Xt=null,st=null,bt=null,zt=null,kt=0,Je=!1,Dt=!1;function Gt(b,T,G,V,W,j){const ae=Ct[ht]??={mesh:null,m:null,g:null,first:0,count:0,distance:0};ae.mesh=b,ae.m=T,ae.g=G,ae.first=V,ae.count=W,ae.distance=j,at[ht++]=ae}function Zt(b,T){const G=zt;if(!b?.visible||ct&&ct==="transparent"!==b.transparent||$e&&!yn(bt,b))return;if(!T&&G.userData.ranges&&G.index)return Kt(b);const V=G.drawRange,W=Math.max(V.start,T?.start??0),j=Math.min(V.start+V.count,T?T.start+T.count:1/0,G.index?.count??G.attributes.position.count);j>W&&Gt(bt,b,G,W,j-W,kt)}const Xe=[],Fe=[];function Kt(b){const T=zt,G=bt,V=De;let W=0;const j=T.userData.minorDistance?.(!!V.mirrored)??1/0;for(const te of T.userData.ranges)te.count&&(fe.copy(te.sphere).applyMatrix4(G.matrixWorld),!(G.frustumCulled&&!ue.intersectsSphere(fe))&&(V.portal&&G.frustumCulled&&!V.portal.visible(fe)||te.minor&&j<1/0&&fe.center.distanceTo(V.eye)-fe.radius>j||(W&&Fe[W-1]===te.start?Fe[W-1]=te.start+te.count:(Xe[W]=te.start,Fe[W++]=te.start+te.count))));const ae=V.mirrored?1:T.userData.maxRuns??Te;for(;W>ae;){let te=1;for(let $=2;$<W;$++)Xe[$]-Fe[$-1]<Xe[te]-Fe[te-1]&&(te=$);Fe[te-1]=Fe[te];for(let $=te;$+1<W;$++)Xe[$]=Xe[$+1],Fe[$]=Fe[$+1];W--}for(let te=0;te<W;te++)Gt(G,b,T,Xe[te],Fe[te]-Xe[te],kt)}function je(b){if(b.isHemisphereLight||b.isAmbientLight){Je=!0,he.add(ve.copy(b.color).multiplyScalar(b.intensity)),Re.add(ve.copy(b.groundColor??b.color).multiplyScalar(b.intensity));return}if(b.isDirectionalLight){Dt=!0,se.copy(b.position).sub(b.target.position).normalize(),oe.add(ve.copy(b.color).multiplyScalar(b.intensity));return}if(!b.isMesh&&!b.isSprite||b===st||b.isReflector||b.splatCount!=null||b.distanceLocal||b.toGraph||b.lucidState||b.program||b.lucidDocument||b.material?.isShaderMaterial&&!b.material.depthTest&&!b.material.depthWrite)return;const T=b.geometry;if(!T?.attributes?.position?.count||b.count===0||Xt?.layers&&!b.layers.test(Xt.layers)||$e&&(b.isSprite||!vn(b))||b.frustumCulled&&!b.isSprite&&!b.isSkinnedMesh&&!ue.intersectsObject(b))return;const G=De;if(!(G.portal&&b.frustumCulled&&!b.isSprite&&!b.isSkinnedMesh&&!G.portal.visible(ke(b)))&&!(G.mirrored&&b.userData.reflect===!1))if(bt=b,zt=T,kt=ze.setFromMatrixPosition(b.matrixWorld).distanceToSquared(G.eye),Array.isArray(b.material))for(const V of T.groups)Zt(b.material[V.materialIndex],V);else Zt(b.material)}function Mt(b,T,G){const{scene:V,preset:W={},vp:j,eye:ae,camera:te,mirrored:$}=T,ne=G==="shadow";T.matricesFresh||V.updateMatrixWorld(!0),ue.setFromProjectionMatrix(T.cullVP??j,Ht);const we=V.fog,pe=T.world?.globe?T.world.sky:null;pe?.sun?se.fromArray(pe.sun).normalize():W.sun?se.fromArray(W.sun).normalize():se.set(1,1,1).normalize(),oe.set(0),he.set(0),Re.set(0),ht=0,De=T,ct=G,$e=ne,Xt=te,st=T.world?.objects?.get("water"),Je=Dt=!1,V.traverseVisible(je);const le=Je,ee=Dt;at.length=ht;const de=Zs(T.world),me=pe?.mode==="instant"?Math.min(pe.sunUp,pe.targetSunUp)<un:!!W.night,ye=pe?.ambient??W.ambient??1.5;le||(he.set(12771327).multiplyScalar(ye),Re.set(7888498).multiplyScalar(ye)),ee||oe.set(16766379).multiplyScalar(pe?.light??W.light??3.1);const be=Vs(T.world,oe,he,Re,pe,se.y);at.sort(gn);const Ce=T.origin??Ue;as(j,Ce,Me).toArray(N),wt.subVectors(ae,Ce).toArray(N,32),se.toArray(N,36),N[39]=we?.near??W.fog?.[1]??1e6,(we?.color??ve.set(W.fog?.[0]??0)).toArray(N,40),N[43]=we?.far??W.fog?.[2]??2e6,N[58]=$?Number(W.surface)||0:-1e30,N[80]=Ce.x,N[81]=Ce.y,N[82]=Ce.z,N.set(fn(T.world?.globe,ae,Ce,ie),84),N[91]=pe?.mode==="instant"?1:0,oe.toArray(N,60),he.toArray(N,64),N[67]=W.moonrise?2:W.river?1:0,Re.toArray(N,68),N[83]=W.haze?.density??0,N[63]=W.haze?.falloff??0,N[71]=W.haze?.clear??0;const Le=W.haze?.smog;N[92]=Le?.color?.[0]??0,N[93]=Le?.color?.[1]??0,N[94]=Le?.color?.[2]??0,N[95]=Le?.density??0;const Ae=T.world?.lampGrid;Ae?.strength>0?(N[96]=Ae.centre[0]-Ce.x,N[97]=Ae.centre[1]-Ce.y,N[98]=Ae.centre[2]-Ce.z,N[99]=Ae.strength,N.set(Ae.ax,100),N[103]=Ae.pitch,N.set(Ae.az,104),N[107]=Ae.rowZ,N[108]=Ae.side,N[109]=Ae.y,N[110]=Ae.awningY,N.set(Ae.colour,112),N[115]=Ae.half,N[116]=Ae.inset,N[117]=Ae.slope,N[118]=Ae.depth):N[99]=0;const it=W.haze?.high;N[120]=it?.[0]?.density??0,N[121]=it?.[0]?.falloff??0,N[122]=it?.[1]?.density??0,N[123]=it?.[1]?.falloff??0;let Pt,St=0,Ne=0;ne||b.setBindGroup(1,T.shadowGroup??P);for(const{mesh:_e,m:Se,g:fr,first:ur,count:Be}of at){const Ze=B(fr,_e),nt=_e.isInstancedMesh?M(_e):Ze,Tt=ne?nt.shadowDraws??=new Map:$?nt.mirrorDraws??=new Map:nt.draws;let Oe=Tt.get(_e);Oe||(Oe={objects:nt.objects,groups:new Map},Tt.set(_e,Oe));const $t=K(_e,Oe,T),pt=_e.isInstancedMesh?Oe.cull?Oe.visibleCount:_e.count:1;if(!pt)continue;const Lt=Oe.indexed?J(_e,nt):ce(_e,Oe),Ve=ss(_e,Se),mt=Se.uniforms,sa=Ys(_e,Se)??mt?.pores?.value??mt?.grain?.value,Qt=sa??Se.map,Pr=z(Qt),ia=Se.id*4+($?1:0)+(ne?2:0);let et=Oe.groups.get(ia);if(_e.isSprite?(ze.setFromMatrixPosition(_e.matrixWorld),X.setFromMatrixScale(_e.matrixWorld),re.extractRotation(te.matrixWorld).scale(X).setPosition(ze.sub(Ce)).toArray(N,16)):ln(_e.matrixWorld,Ce,Yt).toArray(N,16),N[35]=mt?.time?.value??T.time??0,(Se.color??mn).toArray(N,44),N[47]=Se.opacity,ve.copy(Se.emissive??Pe).multiplyScalar(Se.emissiveIntensity??1).toArray(N,48),Ve===27){N[48]=Se.userData.emitter?be[Se.userData.emitter]??1:1;const Jt=Se.userData.blink&&Ws[Se.userData.emitter]?.drift;N[76]=Jt?1/(Jt[0]+Jt[1]*da(_r.sunUp)):0,N[77]=Se.userData.morse??0}N[51]=Ve,N[52]=Se.roughness??.55,N[53]=Se.metalness??0,N[54]=_e.isSkinnedMesh?1:0,N[55]=Se.fog?1:0,N[56]=Se.vertexColors?1:0;const zs=Qt?.format===Es||Qt?.userData?.coverage;if(N[57]=(!sa&&Qt?.flipY?1:0)+(zs?2:0),N[59]=Se.alphaTest||0,Ve===21&&(mt.haze.value.toArray(N,72),mt.glow.value.toArray(N,76)),Ve<=1){N[75]=Ve===0&&me?(Se.userData?.nightWindows??0)*be.window/.62:0;const We=de.gpu;N[76]=We[0],N[77]=We[1],N[78]=We[2],N[72]=We[3],N[73]=We[4],N[74]=We[5]}else Ve>=4&&Ve<=7?(N[72]=_r.sunUp,N[75]=be.window):Ve!==21&&(N[75]=0);N[79]=Ve===0?Se.userData?.coat??0:0,N[111]=Se.userData?.translucent??0,N[119]=Se.userData?.marketStone?1:0;const na=Ve===0?Se.userData?.frond:void 0;if(na!==void 0){const We=da(_r.sunUp);N[124]=(be.window??0)/(.9*We),N[125]=We,N[126]=na,N[127]=1}else N[124]=0;Ve===28&&(N[76]=Se.userData.sway??0);const Sr=T.panorama??y,Tr=z(T.world?.aerial);if(!et||et.sampled!==Pr||et.bones!==Lt||et.skyView!==Sr||et.ground!==Tr){const We=et?.uniform??x(nt,GPUBufferUsage.UNIFORM,N,"Mesh uniforms");et&&e.queue.writeBuffer(We,0,N);const Jt=g[Qt?.wrapS===Ha?1:0],ks=e.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:We}},{binding:1,resource:{buffer:Lt}},{binding:2,resource:Pr},{binding:3,resource:Jt},{binding:4,resource:Sr},{binding:5,resource:Tr}]});et={sampled:Pr,bones:Lt,group:ks,uniform:We,skyView:Sr,ground:Tr},Oe.groups.set(ia,et)}else e.queue.writeBuffer(et.uniform,0,N);const Ar=ne?o(Se.alphaTest>0,Oe.indexed):v(Se,Oe.indexed);Pt!==Ar&&b.setPipeline(Ar),Pt=Ar,T.world?.drawLog?.(_e,$,ne),b.setBindGroup(0,et.group),b.setVertexBuffer(0,Ze.vertex),b.setVertexBuffer(1,$t),fr.index?(b.setIndexBuffer(Ze.index,"uint32"),b.drawIndexed(Be,pt,ur)):b.draw(Be,pt,ur),St++,Ne+=Be/3*pt}if(O){e.queue.submit([O.finish()]),O=null;for(const _e of D)_e.destroy();D.length=0}for(let _e=0;_e<ht;_e++)at[_e].mesh=at[_e].m=at[_e].g=null;return{draws:St,triangles:Ne}}function cr(){for(const b of f.values())b.release();i.clear()}return{draw:Mt,dispose:cr,shadowLayout:u}}function gn(e,t){return Number(e.m.transparent)-Number(t.m.transparent)||e.mesh.renderOrder-t.mesh.renderOrder||(e.m.transparent?t.distance-e.distance:e.m.id-t.m.id)}function vn(e){for(let t=e;t;t=t.parent)if(t.userData.castShadow===!1)return!1;return!0}function yn(e,t){if(t.transparent||t.opacity<1)return!1;const r=ss(e,t);return r===24?t.alphaTest>0:r===0||r===1||r===2||r===23||r===27||r===28||r===29}const xn=`
struct Cell { typ: i32, roof: i32, fl: i32, treeTop: f32, h: f32, top: f32, w: vec2f, off: vec2f, v: f32, s: f32, seed: i32, egg: i32 };

fn hsh(x: i32, y: i32, k: i32) -> f32 {
  var h: u32 = bitcast<u32>(x) * 374761393u + bitcast<u32>(y) * 668265263u + bitcast<u32>(k) * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xffffffu) / 16777216.0;
}

fn rot2(v: vec2f, a: f32) -> vec2f {
  let c = cos(a);
  let s = sin(a);
  return vec2f(c * v.x - s * v.y, s * v.x + c * v.y);
}

fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

fn sdBox(p: vec3f, b: vec3f) -> f32 {
  let q = abs(p) - b;
  return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sdRoundRect(p: vec2f, b: vec2f, r: f32) -> f32 {
  let q = abs(p) - b + r;
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn sdCrystal(p: vec3f, r: f32, h: f32) -> f32 {
  let q = abs(p.xz);
  let hr = max(q.x * 0.866025 + q.y * 0.5, q.y);
  let k = 1.9;
  let tip = ((p.y - h) + k * hr) / sqrt(1.0 + k * k);
  return max(max(hr - r, tip), -p.y - 1.0);
}

fn sdSeg(p: vec3f, a: vec3f, b: vec3f) -> f32 {
  let pa = p - a;
  let ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

fn sdEll(q: vec3f, r: vec3f) -> f32 { return (length(q / r) - 1.0) * min(min(r.x, r.y), r.z); }
fn sdCyl(q: vec3f, r: f32, y0: f32, y1: f32) -> f32 { return max(length(q.xz) - r, max(y0 - q.y, q.y - y1)); }
fn sdCone(q: vec3f, r0: f32, y0: f32, y1: f32) -> f32 {
  let t = clamp((q.y - y0) / (y1 - y0), 0.0, 1.0);
  return max((length(q.xz) - r0 * (1.0 - t)) * 0.8, max(y0 - q.y, q.y - y1));
}
fn rotY(q: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); }

fn modern(p: vec3f, c: Cell) -> vec2f {
  let h = c.h;
  let w = c.w;
  var d = 0.0;
  var m = 1.0;
  if (c.v < 0.4) {
    let d1 = sdBox(p - vec3f(0.0, h * 0.3, 0.0), vec3f(w.x, h * 0.3, w.y));
    let d2 = sdBox(p - vec3f(0.0, h * 0.5, 0.0), vec3f(w.x * 0.74, h * 0.5, w.y * 0.74));
    let d3 = sdBox(p - vec3f(0.0, h * 0.53, 0.0), vec3f(w.x * 0.5, h * 0.53, w.y * 0.5));
    d = min(min(d1, d2), d3) - 0.2;
  } else if (c.v < 0.72) {
    let rr = min(w.x, w.y) * 0.85;
    d = max(sdRoundRect(p.xz, w, rr), abs(p.y - h * 0.5) - h * 0.5);
    let sy = p.y - 4.0 * round(p.y / 4.0);
    let slab = max(max(sdRoundRect(p.xz, w + 0.45, rr + 0.45), abs(sy) - 0.22), p.y - h);
    if (slab < d) { m = 10.0; }
    d = min(d, slab);
  } else {
    var ww = min(w, vec2f(6.2));
    ww *= min(1.0, (9.1 - length(c.off)) / length(ww));
    let a = p.y * 0.011 * select(-1.0, 1.0, c.s > 0.5);
    let qz = rot2(p.xz, a);
    d = (sdBox(vec3f(qz.x, p.y - h * 0.5, qz.y), vec3f(ww.x, h * 0.5, ww.y)) - 0.3) * 0.85;
  }
  if (h > 80.0) {
    let ant = max(length(p.xz) - 0.35, abs(p.y - (h + 7.0)) - 8.0);
    if (ant < d) { m = 10.0; }
    d = min(d, ant);
  }
  return vec2f(d, m);
}

// The harbour arm mostly emits modern blocks and port infrastructure.
// Keep three historic silhouettes for the approach from the civic centre.
fn historic(p: vec3f, c: Cell) -> vec2f {
  let h = c.h;
  let w = c.w;
  var d = 0.0;
  var m = 2.0;
  if (c.v < 0.45) {
    d = sdBox(p - vec3f(0.0, h * 0.5, 0.0), vec3f(w.x, h * 0.5, w.y));
    d = min(d, sdBox(p - vec3f(0.0, h - 0.4, 0.0), vec3f(w.x + 0.35, 0.4, w.y + 0.35)));
    let r = min(w.x, w.y) * 0.62;
    d = min(d, max(length(p.xz) - r, abs(p.y - (h + 2.0)) - 2.0));
    let dome = max(length(p - vec3f(0.0, h + 4.0, 0.0)) - r, h + 4.0 - p.y);
    let lan = max(length(p.xz) - r * 0.16, abs(p.y - (h + 4.0 + r + 1.0)) - 1.6);
    let dd = min(dome, lan);
    if (dd < d) { m = 7.0; }
    d = min(d, dd);
  } else if (c.v < 0.78) {
    let hb = h * 0.75;
    d = sdBox(p - vec3f(0.0, hb * 0.5, 0.0), vec3f(w.x, hb * 0.5, w.y));
    let rh = w.y * 0.7;
    let kk = rh / w.y;
    let pl = ((p.y - hb - rh) + kk * abs(p.z)) / sqrt(1.0 + kk * kk);
    let roofd = max(max(pl, hb - 0.05 - p.y), abs(p.x) - w.x);
    if (roofd < d) { m = 11.0; }
    d = min(d, roofd);
    let tw = min(w.x, w.y) * 0.42;
    let tp = p - vec3f(w.x - tw, 0.0, 0.0);
    let th = h * 1.4;
    let tower = sdBox(tp - vec3f(0.0, th * 0.5, 0.0), vec3f(tw, th * 0.5, tw));
    if (tower < d) { m = 2.0; }
    d = min(d, tower);
    let sh = h * 0.8;
    let yy = tp.y - th;
    let sp = (max(abs(tp.x), abs(tp.z)) - tw * (1.0 - yy / sh)) * sh / sqrt(sh * sh + tw * tw);
    let spire = max(max(sp, -yy), yy - sh);
    if (spire < d) { m = 7.0; }
    d = min(d, spire);
  } else {
    d = sdBox(p - vec3f(0.0, h * 0.5, -1.2), vec3f(w.x, h * 0.5, w.y - 1.2));
    d = min(d, sdBox(p - vec3f(0.0, 0.3, 0.0), vec3f(w.x + 0.4, 0.3, w.y + 0.3)));
    let cx = p.x - 2.2 * round(p.x / 2.2);
    let col = max(length(vec2f(cx, p.z - (w.y - 1.0))) - 0.42, max(abs(p.x) - (w.x - 0.3), abs(p.y - h * 0.5) - h * 0.5));
    d = min(d, col);
    let ph = w.x * 0.32;
    let kk = ph / w.x;
    let pl = ((p.y - h - ph) + kk * abs(p.x)) / sqrt(1.0 + kk * kk);
    let ped = max(max(pl, h - p.y), abs(p.z) - w.y);
    d = min(d, ped);
  }
  return vec2f(d, m);
}

fn ruin(p: vec3f, c: Cell) -> vec2f {
  let w = c.w * 0.7;
  let h = c.h;
  let top = h + 3.0 * sin(p.x * 1.1 + c.s * 9.0) + 2.5 * sin(p.z * 1.4 + c.v * 5.0);
  var d = sdBox(p - vec3f(0.0, h * 0.5 + 2.0, 0.0), vec3f(w.x, h * 0.5 + 2.0, w.y));
  d = max(d, (p.y - top) * 0.3);
  d = max(d, -sdBox(p - vec3f(0.0, h * 0.5 + 4.0, 0.0), vec3f(w.x - 0.9, h * 0.5 + 4.0, w.y - 0.9)));
  let wy = p.y - 5.0 * round(p.y / 5.0);
  let slot = max(abs(wy) - 1.3, min(abs(p.x), abs(p.z)) - 0.9);
  d = max(d, -slot);
  return vec2f(d, 8.0);
}

fn organic(p: vec3f, c: Cell) -> vec2f {
  let h = c.h;
  let ph = c.s * 6.2831;
  let amp = (1.0 + 1.0 * c.v) * smoothstep(0.0, 30.0, p.y);
  let q = p.xz - vec2f(sin(p.y * 0.045 + ph), cos(p.y * 0.038 + ph * 1.3)) * amp;
  let r0 = 3.8 + 1.4 * c.v;
  let R = r0 * (1.0 - 0.3 * clamp(p.y / h, 0.0, 1.0)) * (1.0 + 0.07 * sin(p.y * 0.19 + ph));
  let rq = length(q);
  var d = max(rq - R, p.y - h) * 0.8;
  let cap = (length(vec3f(q.x, (p.y - h) * 1.5, q.y)) - r0 * 0.7) / 1.5;
  d = smin(d, cap, 1.5);
  var m = 15.0;
  let sy = p.y - 4.2 * round(p.y / 4.2);
  let slab = max(max((rq - R - 0.85) * 0.8, abs(sy) - 0.22), max(p.y - (h - 0.5), 1.0 - p.y));
  if (slab < d) { m = 13.0; d = slab; }
  return vec2f(d, m);
}

fn industrialSDF(q: vec3f, cell: Cell) -> vec2f {
  let v = cell.v;
  let h = cell.h;
  var d = 1e5;
  var m = 36.0;
  if (v < 0.22) {
    // boiler house with twin banded smokestacks
    d = sdBox(q - vec3f(0.0, 4.0, 0.0), vec3f(8.5, 4.0, 5.5));
    let radial = length(vec2f(abs(q.x) - 4.0, q.z));
    d = min(d, max(radial - mix(1.9, 1.25, clamp(q.y / h, 0.0, 1.0)), max(-q.y, q.y - h)) * 0.95);
  } else if (v < 0.4) {
    // refinery: flare stack, tanks, a pipe run and a burning flare
    d = max(length(q.xz) - 0.9, max(-q.y, q.y - h));
    d = min(d, sdCyl(q - vec3f(5.5, 0.0, 4.0), 2.6, 0.0, 9.0));
    d = min(d, sdCyl(q - vec3f(-5.0, 0.0, -4.5), 3.0, 0.0, 12.0));
    d = min(d, max(length(vec2f(q.y - 3.0, q.z + 4.5)) - 0.5, abs(q.x) - 8.0));
    let fk = 0.85 + 0.15 * sin(driftSeconds() * 11.0 + q.y * 0.9);
    let flame = sdEll(q - vec3f(sin(driftSeconds() * 3.0) * 0.3, h + 0.6 + 2.6 * fk, 0.0), vec3f(0.8, 3.0 * fk, 0.8));
    if (flame < d) { d = flame; m = 37.0; }
  } else if (v < 0.55) {
    // cooling tower: a hyperboloid shell
    let k = (q.y - 0.72 * h) / (0.4 * h);
    d = max(abs(length(q.xz) - 4.0 * sqrt(1.0 + k * k)) - 0.45, max(-q.y, q.y - h)) * 0.8;
  } else if (v < 0.75) {
    // domed storage tanks
    // Three tanks share a profile. Only the closest axis can win.
    let r = rot2(q.xz, -0.5);
    let radius = min(length(r - vec2f(5.0, 0.0)), length(vec2f(r.x + 2.5, abs(r.y) - 4.330127)));
    d = min(max(radius - 3.6, max(-q.y, q.y - (h - 1.8))),
            length(vec2f(radius * 0.5, q.y - (h - 1.8))) - 1.8);
  } else {
    // factory shed with a sawtooth roof
    d = max(sdBox(q - vec3f(0.0, h * 0.5 + 1.0, 0.0), vec3f(9.0, h * 0.5 + 1.0, 8.5)), q.y - (h + 2.2 * fract(q.x / 4.5))) * 0.85;
  }
  return vec2f(d, m);
}

fn spaceportSDF(q: vec3f, cell: Cell) -> vec2f {
  let v = cell.v;
  let h = cell.h;
  var d = sdBox(q - vec3f(0.0, 0.25, 0.0), vec3f(9.4, 0.25, 9.4));
  var m = 40.0;
  if (v < 0.28) {
    // rocket on its pad beside a service tower
    let rq = q - vec3f(-1.5, 0.5, 0.0);
    let bt = h * 0.8;
    var rk = min(sdCyl(rq, 1.7, 0.0, bt), sdCone(rq, 1.7, bt, h));
    // Fold symmetrical pairs once per sample.
    let bq = vec3f(rq.x, rq.y, abs(rq.z) - 2.6);
    rk = min(rk, min(sdCyl(bq, 0.85, 0.0, h * 0.42), sdCone(bq, 0.85, h * 0.42, h * 0.5)));
    let f = abs(rot2(rq.xz, 0.78539816));
    rk = min(rk, sdBox(vec3f(max(f.x, f.y) - 2.3, rq.y - 2.2, min(f.x, f.y)), vec3f(0.9, 2.0, 0.1)));
    let gq = q - vec3f(5.8, 0.0, 0.0);
    let tower = max(sdBox(gq - vec3f(0.0, h * 0.45, 0.0), vec3f(1.6, h * 0.45, 1.6)), 1.25 - max(abs(gq.x), abs(gq.z)));
    d = min(d, min(tower, sdBox(q - vec3f(2.9, h * 0.62, 0.0), vec3f(1.6, 0.3, 0.5))));
    if (rk < d) { d = rk; m = 39.0; }
  } else if (v < 0.43) {
    // empty pad with a flame trench and two light masts (launches rise from here)
    d = max(d, -sdBox(q - vec3f(0.0, 0.5, 0.0), vec3f(2.2, 0.6, 7.0)));
    d = min(d, min(sdCyl(q - vec3f(7.5, 0.0, 7.5), 0.3, 0.0, 12.0), sdCyl(q - vec3f(-7.5, 0.0, -7.5), 0.3, 0.0, 12.0)));
  } else if (v < 0.63) {
    // landed freighter: slab hull, bridge block, cargo pods, engines and landing legs
    let sq = q - vec3f(0.0, 9.5, 0.0);
    var hull = sdBox(sq, vec3f(8.2, 3.0, 4.4)) - 0.6;
    hull = min(hull, sdBox(sq - vec3f(5.4, 2.4, 0.0), vec3f(2.6, 2.2, 3.0)) - 0.4);
    hull = min(hull, sdBox(sq - vec3f(-2.5, -2.6, 0.0), vec3f(4.6, 1.8, 5.4)) - 0.3);
    for (var i = 0; i < 3; i++) {
      let eq = sq - vec3f(-9.0, select(0.0, select(-1.6, 1.6, i == 2), i > 0), select(0.0, select(-2.4, 2.4, i == 2), i > 0));
      hull = min(hull, max(length(eq.yz) - 1.2, abs(eq.x) - 1.2));
    }
    hull = min(hull, sdSeg(vec3f(abs(q.x), q.y, abs(q.z)), vec3f(5.5, 7.0, 3.8), vec3f(6.325, 0.5, 4.75)) - 0.35);
    if (hull < d) { d = hull; m = 39.0; }
  } else if (v < 0.78) {
    // hangar vault
    let arch = max(max(length(q.yz) - 8.4, abs(q.x) - 9.0), -q.y);
    if (arch < d) { d = arch; m = 36.0; }
  } else if (v < 0.9) {
    // radar dish sweeping slowly
    d = min(d, sdCyl(q, 1.2, 0.0, 11.0));
    let dq = rotY(q - vec3f(0.0, 13.0, 0.0), driftSeconds() * 0.25);
    let tq = vec3f(dq.x * 0.82 - dq.y * 0.57, dq.x * 0.57 + dq.y * 0.82, dq.z);
    let dish = max(abs(length(tq - vec3f(0.0, 9.0, 0.0)) - 10.5) - 0.2, tq.y - 1.5);
    d = min(d, max(dish, length(tq.xz) - 7.5));
    m = 36.0;
  } else {
    // control tower
    d = min(d, sdCyl(q, 2.2, 0.0, 31.0));
    let cab = sdCyl(q, 4.4 - max(q.y - 33.0, 0.0) * 0.4, 30.0, 35.0);
    if (cab < d) { d = cab; m = 39.0; }
    d = min(d, sdCyl(q, 0.12, 35.0, 41.0));
  }
  return vec2f(d, m);
}

fn pyramidSDF(q: vec3f, h: f32) -> vec2f {
  let d = max((max(abs(q.x), abs(q.z)) - 9.3 * (1.0 - q.y / h)) * 0.7, max(-q.y, q.y - h));
  return vec2f(d, 41.0);
}

fn cellSDF(q: vec3f, cell: Cell) -> vec2f {
  let p = q - vec3f(cell.off.x, 0.0, cell.off.y);
  var r: vec2f;
  switch cell.typ {
    case 1: { r = modern(p, cell); }
    case 2: { r = historic(p, cell); }
    case 3: {
      // Retain the central crystal and blended base. The satellite
      // clusters in Drift's gardens are outside this district.
      let xz = rot2(p.xz, p.y * (cell.v - 0.5) * 0.02);
      let radius = (3.4 + 2.0 * cell.s) * (1.0 + 0.03 * sin(p.y * 0.3 + f32(cell.seed & 7)));
      let tower = sdCrystal(vec3f(xz.x, p.y, xz.y), radius, cell.h) * 0.85;
      return vec2f(smin(tower, sdEll(p, vec3f(7.5, 4.0, 7.5)), 3.0), 3.0);
    }
    case 4: { return ruin(p, cell); }
    case 8: { return organic(p, cell); }
    case 9: { return industrialSDF(q, cell); }
    case 10: { return spaceportSDF(q, cell); }
    case 13: { return pyramidSDF(q, cell.h); }
    default: { return vec2f(1e5, -1.0); }
  }
  if (cell.roof == 1) {
    let base = select(0.0, cell.h * select(1.0, 1.06, cell.v < 0.4) - 2.0, cell.typ == 1);
    let height = select(1.1 * cell.h + 6.0, 5.0 + 0.12 * cell.h, cell.typ == 1);
    let y = p.y - base;
    let xz = rot2(p.xz, y * 0.01);
    let crown = sdCrystal(vec3f(xz.x, y, xz.y), 1.7, height) * 0.85;
    if (crown < r.x) { r = vec2f(crown, 3.0); }
  }
  return r;
}
`,yt=$s,wn=(e,t)=>((t&yt-1)*yt+(e&yt-1))*16;function bn(e,t=new Float32Array(yt*yt*16)){for(const r of e.values()){const a=wn(r.x,r.z);t[a]=r.h,t[a+1]=r.top,t[a+2]=r.wx,t[a+3]=r.wz,t[a+4]=r.offx,t[a+5]=r.offz,t[a+6]=r.v,t[a+7]=r.s,t[a+8]=r.typ,t[a+9]=r.roof,t[a+10]=r.fl,t[a+11]=r.egg,t[a+12]=r.x,t[a+13]=r.z,t[a+14]=r.wild?0:1,t[a+15]=r.editable?1:0}return t}const zn=`
struct Frame {
  eyeVP: mat4x4f, inv: mat4x4f,
  eyeTime: vec4f, sunLite: vec4f, selectPick: vec4f,
  fog: vec4f,
}
struct Lot { size:vec4f, shape:vec4f, kind:vec4f, tag:vec4f }
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> lots:array<Lot>;
@group(0) @binding(2) var<storage,read_write> picked:array<i32>;
@group(0) @binding(3) var sky:texture_cube<f32>;
@group(0) @binding(4) var samp:sampler;
const CS = ${Ks}.;
const MASK = ${yt-1};
const DECK = 2.35;
fn driftSeconds() -> f32 {return f.eyeTime.w;}
${xn}
fn lotAt(c:vec2i)->Lot {
  let i=c & vec2i(MASK);
  return lots[i.y*(MASK+1)+i.x];
}
fn cellAt(l:Lot, ij:vec2i)->Cell {
  return Cell(i32(l.kind.x),i32(l.kind.y),i32(l.kind.z),0.,l.size.x,l.size.y,l.size.zw,
              l.shape.xy,l.shape.z,l.shape.w,ij.x*7919+ij.y*104729,i32(l.kind.w));
}
struct Hit {t:f32, mat:f32, n:vec3f, ij:vec2i, q:vec3f}
fn nearMax(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}
fn farMin(v:vec3f)->f32{return min(v.x,min(v.y,v.z));}

// Adapted from Drift City traceCells and traceSeg. Intersect each interval
// with the occupied slab before marching. One call site serves both tracing
// and normal estimation to avoid five copies of the buildings after inlining.
fn traceCells(rd:vec3f)->Hit {
  let ro=f.eyeTime.xyz-vec3f(0.,DECK,0.);
  let inv=select(vec3f(1.),vec3f(-1.),rd<vec3f(0.))/max(abs(rd),vec3f(.000001));
  let stepI=select(vec2i(-1),vec2i(1),rd.xz>=vec2f(0.));
  var ij=vec2i(floor(ro.xz/CS));
  var next=((vec2f(ij)+.5+.5*vec2f(stepI))*CS-ro.xz)*inv.xz;
  let delta=CS*abs(inv.xz);
  var start=.21;
  var face=vec3f(0.,1.,0.);
  let lite=f.sunLite.w>.5;
  let mirror=f.sunLite.w>1.5;
  for(var j=0;j<27;j++) {
    let l=lotAt(ij);
    if (any(vec2i(l.tag.xy)!=ij) || start>415.) {break;}
    let stop=min(next.x,next.y);
    if(l.tag.z>.5){
      let offset=(vec2f(ij)+.5)*CS;
      let o=ro-vec3f(offset.x,0.,offset.y);
      let ceiling=l.size.y;
      if(ceiling>0. && max(o.y+start*rd.y,o.y+stop*rd.y)>0.){
        let cell=cellAt(l,ij);
        // Approximate only broad volumes. Keep the taper of the port
        // towers and thin stacks against the sky at both quality levels.
        let slim=(cell.typ==10 && (cell.v<.43 || cell.v>.78)) || (cell.typ==9 && cell.v<.55);
        let coarse=start>select(269.,185.,lite) && !slim && cell.h>5. && any(ij!=vec2i(f.selectPick.xy));
        let hw=select(vec2f(11.2),min(l.size.zw,vec2f(8.)),coarse);
        let off=select(vec2f(0.),l.shape.xy,coarse);
        let h=select(ceiling+.35,l.size.x,coarse);
        let a=(vec3f(off.x-hw.x,0.,off.y-hw.y)-o)*inv;
        let b=(vec3f(off.x+hw.x,h,off.y+hw.y)-o)*inv;
        let low=min(a,b);
        var t=max(start,nearMax(low));
        let end=min(stop,farMin(max(a,b)));
        if(t<end){
          if(coarse){
            let n=-sign(rd)*step(vec3f(nearMax(low)),low);
            return Hit(t,49.,n,ij,o+rd*t);
          }
          var k=0;
          var m=-1.;
          var normal=vec3f(0.);
          var jog=vec3f(0.);
          let cap=select(select(44,28,lite),18,t>262.);
          for(var s=0;s<cap+4;s++){
            let q=o+rd*t;
            let eps=.003+select(.00056,.0011,lite)*t;
            if(m>=0.){
              let a0=f32((k>>1)&1)*2.-1.;
              let a1=f32(k&1)*2.-1.;
              jog=vec3f(a0,a1,a0*a1);
            }
            let sample=cellSDF(q+jog*max(.024,eps*.55),cell);
            if(m>=0.){
              normal+=jog*sample.x;
              k++;
              if(k==4){
                let n=select(-rd,normalize(normal),dot(normal,normal)>.00000001);
                return Hit(t,m,n,ij,q);
              }
            }else if(sample.x<eps){
              m=sample.y;
            }else{
              t+=sample.x*.88;
              if(t>end || s>=cap-1){break;}
            }
          }
        }
      }
      if(!mirror){
        let y=ro.y+rd.y*start;
        if(y<=0. && y>=-DECK-.1){return Hit(start,51.,face,ij,o+rd*start);}
        let deck=-ro.y*inv.y;
        if(rd.y<0. && deck>=start && deck<=stop){return Hit(deck,50.,vec3f(0.,1.,0.),ij,o+rd*deck);}
      }
    }
    start=stop;
    if(rd.y>=0. && ro.y+start*rd.y>200.){break;}
    if(next.x<next.y){next.x+=delta.x; ij.x+=stepI.x; face=vec3f(-sign(rd.x),0.,0.);}
    else{next.y+=delta.y; ij.y+=stepI.y; face=vec3f(0.,0.,-sign(rd.z));}
  }
  return Hit(-1.,-1.,face,ij,vec3f(0.));
}

fn atmosphere(d:vec3f)->vec3f {
  let c=textureSampleLevel(sky,samp,d,0.).rgb;
  return select(c*12.92,1.055*pow(max(c,vec3f(0.)),vec3f(1./2.4))-vec3f(.055),c>vec3f(.0031308));
}
fn stripe(x:f32,r:f32,blur:f32)->f32 {
  return 1.-smoothstep(r,r+blur,abs(fract(x+.5)-.5));
}
fn shade(hit:Hit,rd:vec3f)->vec3f {
  let q=hit.q;
  let cell=cellAt(lotAt(hit.ij),hit.ij);
  let seed=cell.seed;
  let n=hit.n;
  let sun=normalize(f.sunLite.xyz);
  let reflected=reflect(rd,n);
  let gloss=atmosphere(reflected);
  let lateral=select(q.x,q.z,abs(n.x)>abs(n.z));
  let edge=max(abs(q.x),abs(q.z));
  let deck=hit.mat>=50.;
  let wall=abs(n.y)<.58;
  let fade=1.-smoothstep(100.,340.,hit.t);
  let jitter=hsh(i32(floor(lateral*4.)),i32(floor(q.y*2.)),seed);
  var base=mix(vec3f(.19,.255,.32),vec3f(.55,.39,.29),cell.s);
  var emit=vec3f(0.);
  var spec=.12;
  let ice=vec3f(.14,.85,1.);
  let amber=vec3f(1.25,.64,.21);
  let light=select(amber,ice,cell.v>.52);
  let w=clamp(hit.t*.00072,.03,.18);
  if(deck){
    base=vec3f(.14,.16,.21);
    let along=select(q.z,q.x,abs(q.z)>abs(q.x));
    let tile=max(stripe(q.x*.5,.014,.04),stripe(q.z*.5,.014,.04));
    base*=1.-tile*.23;
    if(wall){
      base+=.045*stripe(lateral*.25,.1,.07);
      emit=light*smoothstep(-.52,-.18,q.y)*(.25+.7*stripe(lateral*.21,.3,.03));
    }else{
      let rails=stripe((edge-10.5)*.18,.017,w*.26);
      let lamp=step(11.8,edge)*stripe(along*.17,.055,w);
      emit=light*(lamp*.58+rails*.24);
      base+=.17*rails;
    }
    spec=.24;
  }else{
    let u=lateral*.81+cell.v;
    let v=q.y*.25;
    let row=i32(floor(v));
    let col=i32(floor(u));
    let rowRand=hsh(row,seed,91);
    let pane=hsh(col,row,seed);
    let mullion=stripe(u,.043,w);
    let floorBand=stripe(v,.12,w*.6);
    let lit=step(.57,pane*.48+rowRand*.52);
    let floorY=fract(v);
    let blind=.80+.20*smoothstep(.18,.23,fract(v*8.+rowRand));
    let paneMask=(1.-floorBand)*(1.-mullion)*blind;
    if(cell.typ<4){
      spec=.47;
      base=vec3f(.11,.18,.265)*(.64+.46*cell.s);
      if(wall){
        base+=vec3f(.075,.068,.058)*max(mullion,floorBand);
        spec+=.17*paneMask;
        base+=vec3f(.085,.105,.135)*(.4*rowRand+pane*(1.-mullion));
        let trim=stripe(v-.23,.015,.027);
        base*=1.-trim*.51;
        if(abs(n.y)<.1 && cell.v<.72){
          let ribs=stripe(u*.25,.048,.019);
          spec*=1.-ribs*.65;
          base*=1.-.54*ribs;
        }
        let internal=step(.52,fract(3.*u+.18))*step(.64,pane)*step(.26,floorY);
        emit=mix(light,vec3f(1.,.82,.55),rowRand)*paneMask*lit*(.16+.50*pane)*(.56+.44*floorY)*(1.-.34*internal);
        emit+=ice*.36*trim*step(.69,rowRand);
        if(hit.mat==10.){base=vec3f(.19,.24,.27);spec=.18;emit=light*.11;}
      }
      if(hit.mat==3.){
        base=vec3f(.07,.19,.27); spec=.73;
        emit=ice*(.07+.39*stripe(q.y*.71,.07,w)+.36*(1.-abs(dot(n,rd))));
      }
    }else{
      if(cell.typ==10){base=mix(vec3f(.31,.37,.46),vec3f(.72,.69,.63),cell.v);}
      let panel=hsh(i32(floor(lateral*.48)),i32(floor(q.y*.42)),seed);
      base*=.83+.25*panel-.16*stripe(lateral*.48,.023,w*.45);
      if(wall){
        base*=1.-.28*stripe(q.y*.42,.037,w*.38);
        let bands=stripe(q.y*.11,.046,w*.48);
        base=mix(base,vec3f(.62,.18,.068),bands*.85);
        emit+=light*bands*(.16+.27*step(.46,panel));
        if(hit.mat==39.){emit+=light*.47*paneMask;}
        if(cell.typ==10 && cell.v<.28){
          // Two-tone launch hulls with dark collars, vertical markings and
          // service gantries with individual hazard lamps.
          let z=q.y/cell.h;
          let collar=1.-smoothstep(.017,.025,abs(z-.48));
          let seam=stripe(z*3.+cell.s,.022,.012);
          let spine=stripe(lateral*.57+cell.v,.045,.042);
          base=mix(vec3f(.68,.65,.6),vec3f(.26,.31,.39),cell.s);
          base*=1.-.62*collar-.19*seam-.16*spine;
          emit=vec3f(0.);
          if(hit.mat==40.){
            base=vec3f(.13,.17,.23)+vec3f(.17,.09,.06)*bands;
            emit=amber*bands*step(.33,panel)*.69;
          }else{
            spec=.28;
            if(z>.77){base*=vec3f(.72,.32,.18);}
            emit=ice*step(.91,panel)*stripe(z*5.,.052,.031)*.61;
          }
        }
        if(q.y>cell.h-1.1 && cell.h>14.){emit+=vec3f(1.,.16,.03)*.73;}
      }
      if(hit.mat==37.){emit=vec3f(1.8,.86,.25);}
    }
    if(!wall){base+=vec3f(.13,.115,.08)*stripe(q.x*.32,.04,.064);}
  }
  let sunward=max(0.,dot(n,sun));
  let rim=pow(max(0.,1.-abs(dot(rd,n))),3.);
  let skyLight=.48+.31*n.y;
  let ao=select(.67+.33*smoothstep(.0,10.,q.y),.76+.22*smoothstep(6.,11.,edge),deck);
  var col=base*(vec3f(.89,.95,1.15)*skyLight+vec3f(1.,.60,.28)*sunward*.94);
  col=mix(col,gloss*(.50+.45*max(0.,reflected.y)),spec*.63+rim*.29);
  col+=vec3f(1.,.59,.22)*pow(saturate(dot(reflected,sun)),64.)*spec*1.4;
  col=col*ao+emit+fade*.036*(jitter-.5);
  // Diagnose actual primary hits. Material 49 is reserved for the direct
  // slab intersection above, 50/51 for pavement and the seawall.
  if(f.fog.w>.5){
    let traceTint=select(select(vec3f(.11,.88,.81),vec3f(1.,.55,.14),hit.mat==49.),vec3f(.52,.57,.69),deck);
    let facing=abs(dot(rd,n));
    col=traceTint*(.50+.24*facing+.21*sunward+.18*n.y)*ao;
    if(all(hit.ij==vec2i(f.selectPick.xy)) && !deck){col+=vec3f(.32,.24,.2);}
    return mix(col,atmosphere(rd),smoothstep(322.,379.,hit.t));
  }
  if(all(hit.ij==vec2i(f.selectPick.xy)) && !deck){
    col=mix(col,vec3f(.19,.97,.87),.18+rim*.44);
    col+=vec3f(.18,.71,.65)*stripe((q.y-cell.h)*.12,.025,.065);
  }
  let haze=smoothstep(38.,375.,hit.t);
  let dust=mix(f.fog.rgb,atmosphere(rd),smoothstep(217.,377.,hit.t));
  return mix(col,dust,haze);
}
struct Vertex {@builtin(position) clip:vec4f,@location(0) dir:vec3f}
@vertex fn vert(@builtin(vertex_index) i:u32)->Vertex {
  let xy=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-vec2f(1.);
  return Vertex(vec4f(xy,.5,1.),(f.inv*vec4f(xy,.5,1.)).xyz);
}
struct Pixel {@location(0) color:vec4f,@builtin(frag_depth) depth:f32}
@fragment fn harbour(v:Vertex)->Pixel {
  let rd=normalize(v.dir);
  let hit=traceCells(rd);
  if(hit.t<0.){discard;}
  if(all(vec2i(v.clip.xy)==vec2i(f.selectPick.zw)) && hit.mat<50.){
    picked[0]=hit.ij.x; picked[1]=hit.ij.y;
  }
  // Hit distance along the ray is not z-buffer depth. The camera translation
  // has already been removed in double precision by the host.
  let clip=f.eyeVP*vec4f(rd*hit.t,1.);
  return Pixel(vec4f(sceneOut(shade(hit,rd)),1.),clip.z/clip.w);
}
`;function Ua(e,t,r){const a=e.createShaderModule({code:zn+lt(xt(t)),label:"Drift harbour · local cells"}),i=e.createRenderPipeline({layout:"auto",vertex:{module:a,entryPoint:"vert"},fragment:{module:a,entryPoint:"harbour",targets:[{format:t}]},depthStencil:{format:r,depthWriteEnabled:!0,depthCompare:Ie("less")}}),s=(p,y)=>e.createBuffer({size:p,usage:y|GPUBufferUsage.COPY_DST}),n=new Float32Array(yt*yt*16),u=s(n.byteLength,GPUBufferUsage.STORAGE),c=[0,1].map(()=>s(192,GPUBufferUsage.UNIFORM)),d=s(8,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),h=e.createSampler({minFilter:"linear",magFilter:"linear"}),o=new Ee,v=new Float32Array(48);let f=-1,M,x,l=!1;return{draw(p,y){const{world:w,vp:S,eye:P,mirrored:_,economy:A,time:g,width:z,height:m}=y,k=w.drift;if(!k.layer.visible)return;f!==k.cells.revision&&(e.queue.writeBuffer(u,0,bn(k.cells.cells,n)),f=k.cells.revision),M!==y.panorama&&(M=y.panorama,x=c.map(L=>e.createBindGroup({layout:i.getBindGroupLayout(0),entries:[{buffer:L},{buffer:u},{buffer:d},M,h].map((C,U)=>({resource:C,binding:U}))})));const q=Number(_);o.makeTranslation(P.x,P.y,P.z).premultiply(S).toArray(v),o.invert().toArray(v,16),P.toArray(v,32),v[35]=g,v.set(y.preset.sun,36),v[39]=_?2:A?1:0;const E=k.editing&&!_?k.selected:null;v[40]=E?.x??-999,v[41]=E?.z??-999;const R=_?null:k.pickRequest;v[42]=R?Math.floor(z*R.x):-1,v[43]=R?Math.floor(m*R.y):-1,v.set([.75,.47,.4,k.trace&&k.editing&&!_?1:0],44),e.queue.writeBuffer(c[q],0,v),R&&(k.pickRequest=null,e.queue.writeBuffer(d,0,new Int32Array([-999,-999]))),p.setPipeline(i),p.setBindGroup(0,x[q]),p.draw(3),R&&(y.readDriftPick=L=>{const C=s(8,GPUBufferUsage.MAP_READ);L.copyBufferToBuffer(d,0,C,0,8),queueMicrotask(async()=>{try{await C.mapAsync(GPUMapMode.READ);const[U,O]=new Int32Array(C.getMappedRange());l||k.select(U,O,R)}catch(U){l||console.warn("Drift pick failed",U)}finally{C.destroy()}})})},dispose(){l=!0;for(const p of[u,d,...c])p.destroy()}}}const is=`
@group(0) @binding(1) var noiseMap: texture_2d<f32>;
@group(0) @binding(2) var repeatSampler: sampler;
fn noise(p: vec2f) -> f32 {
  let z = fract(p);
  let uv = (floor(p) + z*z*(vec2f(3.)-2.*z) + vec2f(.5)) / 256.;
  return textureSampleLevel(noiseMap, repeatSampler, uv, 0.).r;
}
`,kn=`
${is}
struct Weather {
  sunCloud: vec4f, planet: vec4f, zenithStars: vec4f,
  middle: vec4f, horizon: vec4f, halo: vec4f,
  // the planet's ring normal (xyz) and the sun on it (as seen from here; preset.planetAxis, planetLight), and up to
  // two glowing moons (direction, angular radius; w 0 none) with their colours (preset.moons)
  ringAxis: vec4f, planetLight: vec4f,
  moonA: vec4f, moonB: vec4f, moonColA: vec4f, moonColB: vec4f,
}
@group(0) @binding(0) var<uniform> sky: Weather;
@group(0) @binding(3) var result: texture_storage_2d_array<rgba16float,write>;

fn fbm(p: vec2f) -> f32 {
  var uv = p;
  var n = 0.;
  var w = .52;
  for (var i = 0; i < 7; i++) {
    n += w * noise(uv);
    uv = mat2x2f(1.6,1.2,-1.2,1.6) * uv + vec2f(14.7);
    w *= .49;
  }
  return n;
}

fn saturn(rd: vec3f, bg: vec3f) -> vec3f {
  let center = normalize(sky.planet.xyz);
  let radius = sky.planet.w;
  let axis = normalize(sky.ringAxis.xyz);
  let light = normalize(sky.planetLight.xyz);
  let b = dot(rd,center);
  let d = length(b*rd-center);
  var hit = 5.;
  var c = bg;
  let h = smoothstep(-.04,.45,rd.y);
  if (b > 0. && d < radius) {
    hit = b - sqrt(max(0., radius*radius - d*d));
    let n = (rd*hit-center)/radius;
    let u = dot(n,axis) + .008*fbm(n.xy*10.);
    let bands = .47+.26*noise(vec2f(u*23.,1.))+.15*noise(vec2f(u*130.,4.))
                    +.11*cos(28.*u)+.06*noise(vec2f(900.*u,3.));
    let l = smoothstep(-.27,1.,dot(n,light));
    let rim = pow(1.-saturate(dot(n,-rd)),3.);
    let tint = mix(vec3f(.825,.44,.265),vec3f(1.4,1.18,.85),bands);
    let surface = vec3f(.072,.112,.199)*bands+tint*(pow(l,.6)*.84+.32*rim*(.25+l));
    c = mix(bg,surface,(.47+.44*h)*smoothstep(0.,.003,radius-d));
  }
  if (abs(dot(center,axis)) < .03) {
    // Seen from inside the ring plane (Titan orbits in it): the rings are a line through the disc, a texel or two
    // wide, and their shadow a dark band across the globe on the side away from the sun (Drift City's skyExtras)
    let tc = dot(center,rd);
    let pc = rd*tc-center;
    let yoff = dot(pc,axis);
    let rr = length(pc-axis*yoff)/radius;
    let wy = abs(yoff)/(tc*2./f32(textureDimensions(result).x));
    var tau = 0.;
    if (rr>1.239 && rr<2.27) { tau = select(select(.55,1.8,rr<1.951),.08,rr<1.527); if (rr>1.951 && rr<2.025) { tau = .08; } }
    if (hit<5.) {
      let n = (rd*hit-center)/radius;
      c *= 1.-.6*(1.-smoothstep(.03,.09,abs(dot(n,axis)+sign(dot(light,axis))*.28)));
    }
    // over the disc only the near half of the line (its points nearer than the planet's centre)
    if (hit>=5. || dot(pc,center)<0.) {
      c = mix(c,vec3f(.9,.82,.66)*(.35+.65*smoothstep(-.2,.3,sky.sunCloud.y+.3)),(1.-exp(-tau*3.))*(1.-smoothstep(0.,1.5,wy))*.8);
    }
    return c;
  }
  let denom = dot(rd,axis);
  if (abs(denom) < 1e-6) { return c; }
  let t = dot(center,axis)/denom;
  if (t>0. && t<hit) {
    let q = (rd*t-center)/radius;
    let f = length(q);
    if (f>1.21 && f<2.35) {
      let shade = select(1.,smoothstep(.985,1.01,length(cross(q,light))),dot(q,light)<0.);
      var a = smoothstep(1.21,1.59,f)*(.48+.34*noise(vec2f(28.*f,5.))+.15*sin(167.*f));
      a *= 1.-.93*smoothstep(1.88,1.93,f)*(1.-smoothstep(1.97,2.01,f));
      a *= 1.-.5*smoothstep(2.,2.05,f);
      a += .4*(1.-smoothstep(.002,.008,abs(f-2.29)));
      c = mix(c,mix(vec3f(.19,.16,.26),vec3f(1.,.815,.64),shade),
              a*(.52+.48*h)*smoothstep(0.,.045,2.35-f));
    }
  }
  return c;
}

fn skyColor(r: vec3f) -> vec3f {
  let y = max(0.,r.y);
  let d = length(r-sky.sunCloud.xyz);
  let halo = sky.halo.xyz;
  var base = mix(sky.horizon.xyz,sky.middle.xyz,1.-exp(-y*5.));
  base = mix(base,sky.zenithStars.xyz,1.-exp(-y*y*5.8));
  if (sky.middle.w > .5) {
    // A break in the storm over Bank Street. Bake this once into the
    // same cube the glass and river sample. No sky work per bird.
    if(sky.horizon.w>.5) {
      let p=r.xz/(.21+max(-.09,r.y));
      let a=fbm(p*1.94+vec2f(2.8,1.1));
      let veil=fbm(p*vec2f(3.2,5.5)+a*1.42);
      let smoke=smoothstep(.34,.7,.54*a+.46*veil);
      let dist=length(r-normalize(sky.planet.xyz));
      let haloLight=exp(-3.8*dist);
      let west=pow(saturate(dot(r,normalize(vec3f(-.92,.01,-.43)))),4.);
      let sunset=vec3f(.69,.33,.19)*exp(-y*5.)*west;
      let clouds=mix(vec3f(.048,.082,.163),base,.39+.25*veil);
      var skyLight=mix(base,clouds,smoke*.73)+sunset*(1.-.77*smoke);
      skyLight+=vec3f(.67,.84,1.)*(.82*haloLight+.34*exp(-20.*dist))*(1.-.88*smoke);
      let craters=fbm((r.xy+r.zz*.31)*82.+vec2f(5.95));
      let moon=(1.-smoothstep(.045,.049,dist));
      skyLight=mix(skyLight,vec3f(1.,.98,.88)*(.9+.36*craters),moon*(1.-.55*smoke));
      skyLight+=.09*(veil-.46);
      skyLight=mix(vec3f(.19,.22,.29),skyLight,smoothstep(-.085,.035,r.y));
      return pow(max(vec3f(.015),skyLight),vec3f(2.2));
    }
    // Low cloud catches the glow of the district above the Thames.
    // Use a broad, quiet overcast, with the same exposure on glass and sky.
    if(sky.sunCloud.y<0.){
      let p=r.xz/(.23+y);
      let gauze=fbm(p*1.3+vec2f(4.1,1.6));
      let veil=fbm(p*vec2f(3.,5.4)+gauze*1.65);
      let glow=pow(max(.0,dot(r,normalize(vec3f(.48,.13,-.84)))),8.);
      let haze=base+vec3f(.037,.033,.029)*glow+.046*(gauze-.48)+.025*(veil-.5);
      return pow(max(vec3f(.024),haze),vec3f(2.2));
    }
    // London. A low bank of water vapour, scattered cumulus over it
    // and a stretched high cirrus layer. All three share the sky cube
    // with river reflections and every glazed facade.
    let uv=r.xz/(y+.12);
    let overhead=sky.sunCloud.xyz;
    let thin=fbm(uv*vec2f(1.24,5.7)+vec2f(7.2,-2.1));
    let a=fbm(uv*1.7+vec2f(thin*.7));
    let b=fbm(uv*vec2f(4.,6.)+a*2.3);
    let cloud=.82*a+.18*b;
    let cover=smoothstep(.514,.606,cloud)*smoothstep(.005,.155,y)*sky.sunCloud.w;
    let towardSun=fbm((uv+.11*overhead.xz)*1.7+vec2f(thin*.7));
    let light=smoothstep(-.07,.14,a-towardSun+.06);
    let rim=1.-smoothstep(.525,.632,cloud);
    let glow=exp(-d*3.7);
    var c=mix(base,vec3f(.925,.935,.983),smoothstep(.47,.78,thin)*.39*smoothstep(.005,.15,y));
    let grey=mix(vec3f(.658,.732,.788),vec3f(1.02,1.00,.992),.83*light+.17*rim);
    c=mix(c,grey+vec3f(.15,.12,.08)*glow,cover);
    c+=vec3f(.35,.247,.134)*glow;
    c+=vec3f(1.,.885,.66)*(1.-.85*cover)*(.4*exp(-16.*d)+1.7*exp(-115.*d));
    c+=vec3f(1.7)*(1.-smoothstep(.0046,.0067,d));
    return pow(c,vec3f(2.2));
  }
  var c = base;
  if (y>.17 && sky.zenithStars.w>0.) {
    let s = r.xz/(1.0001+r.y)*1200.;
    let spark = textureSampleLevel(noiseMap,repeatSampler,(floor(s)+vec2f(.5))/256.,0.).r;
    c += vec3f(sky.zenithStars.w*smoothstep(.17,.61,y)*step(.997,spark)
            *max(0.,1.-length(fract(s)-vec2f(.5))*2.)*(.5+.5*noise(s*.03)));
  }
  if (sky.planet.w>0.) { c = saturn(r,c); }
  if (y>0. && sky.sunCloud.w>0.) {
    let uv = r.xz/(.09+y);
    let a = fbm(uv*1.8+vec2f(fbm(uv*1.2)*1.4));
    let b = fbm(uv*vec2f(2.3,8.)+vec2f(a*3.));
    let clouds = smoothstep(.41,.73,.7*a+.3*b)*sky.sunCloud.w;
    let grey = mix(vec3f(.36,.299,.395),vec3f(.07,.13,.23),smoothstep(0.,.45,y));
    let edge = mix(halo,base*1.3,smoothstep(.09,.43,y));
    c = mix(c,mix(edge,grey,smoothstep(.46,.77,a)),clouds*.84*smoothstep(.0,.11,y));
  }
  c += halo*exp(-d*4.9)*vec3f(.68,.38,.195);
  c += halo*exp(-d*12.)*vec3f(.74,.47,.23);
  c += vec3f(.78,.71,.62)*exp(-34.*d);
  c += vec3f(1.8,1.9,1.75)*(1.-smoothstep(.016,.019,d));
  return pow(max(c,vec3f(0.)),vec3f(2.2));
}

// A moon lit from within (Drift City's two terraformed moons, skyExtras): a glow through the haze and a mottled
// disc, linear light, added over the sky. m: direction and angular radius (w 0: none).
fn moonGlow(rd: vec3f, m: vec4f, col: vec3f) -> vec3f {
  if (m.w <= 0.) { return vec3f(0.); }
  let dm = dot(rd,normalize(m.xyz));
  if (dm < .85) { return vec3f(0.); }
  let ang = acos(min(dm,1.));
  var c = col*(.06*exp(-ang*10.)+.3*exp(-ang*55.))*(.55+.45*sky.zenithStars.w);
  let px = 2./f32(textureDimensions(result).x);
  let r = max(m.w,px);
  if (ang < r) {
    let e1 = normalize(cross(m.xyz,vec3f(0.,1.,0.)));
    let q = vec2f(dot(rd,e1),dot(rd,cross(e1,normalize(m.xyz))))/r;
    let pat = .6*noise(q*3.+vec2f(7.))+.4*noise(q*9.);
    c += col*(1.2+1.3*pat)*(.7+.3*sqrt(1.-min(dot(q,q),1.)))*(m.w/r)*(m.w/r);
  }
  return c;
}

@compute @workgroup_size(8,8)
fn bake(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(result);
  if (any(id.xy >= dims)) { return; }
  let uv = (vec2f(id.xy)+vec2f(.5))*2./vec2f(dims)-vec2f(1.);
  let u = uv.x;
  let v = uv.y;
  let dirs = array<vec3f,6>(
    vec3f(1.,-v,-u),vec3f(-1.,-v,u),vec3f(u,1.,v),
    vec3f(u,-1.,-v),vec3f(u,-v,1.),vec3f(-u,-v,-1.));
  let r = normalize(dirs[id.z]);
  textureStore(result,vec2i(id.xy),i32(id.z),vec4f(skyColor(r)+moonGlow(r,sky.moonA,sky.moonColA.xyz)+moonGlow(r,sky.moonB,sky.moonColB.xyz),1.));
}
`,Mn=`
${is}
struct View {
  vp: mat4x4f,
  invVP: mat4x4f,
  reflectionVP: mat4x4f,
  eyeTime: vec4f,
  sunWave: vec4f,
  deepRiver: vec4f,
  animal: vec4f,
  ages: vec4f, // launch, impact, unused, mirrored texture available
  size: vec4f,
  swim: vec4f, // forward XZ, waterline activity, swimming pass
  fluke: vec4f, // final kick XZ, seconds since submerging, body pitch sine
  globe: vec4f, // sea radius (world units, 0: flat water), limb scale height (share of R), limb colour (0 blue, 1 orange), space (0 in the air, 1 in orbit)
  skyX: vec4f, skyY: vec4f, skyZ: vec4f, // world direction -> the sky cube's frame at the eye (rows)
  sunSky: vec4f, // the sun (world direction), analytic sky (1) or the baked cube (0); sun-sky.js
  eyeUp: vec4f, // the up under the eye, the eye's altitude (world units)
  dayTop: vec4f, dayMiddle: vec4f, dayHorizon: vec4f,
  nightTop: vec4f, nightMiddle: vec4f, nightHorizon: vec4f,
  starX: vec4f, starY: vec4f, starZ: vec4f, // world direction -> celestial axes (rows; sun-sky.js starBasis), w of starX: 1 with stars
  cloud: vec4f, // cloud layer of the analytic sky: coverage threshold, world units per metre, on (1), layer height (m)
  whaleAt: vec4f, // the whale's water frame (any placed whale, worlds/placed.js): origin XZ (world units), its +x (world XZ)
  whaleAxes: vec4f, // its +z (world XZ), metres per world unit, 1 when a whale is in the water
}
@group(0) @binding(0) var<uniform> frame: View;
@group(0) @binding(3) var panorama: texture_cube<f32>;
@group(0) @binding(4) var linearSampler: sampler;
@group(0) @binding(5) var mirrorTex: texture_2d<f32>;

fn encode(x: vec3f) -> vec4f {
  return vec4f(select(x*12.92,1.055*pow(max(x,vec3f(0.)),vec3f(1./2.4))-vec3f(.055),
                      x>vec3f(.0031308)),1.);
}
fn decode(x: vec3f) -> vec3f {
  return select(x/12.92,pow((x+vec3f(.055))/1.055,vec3f(2.4)),x>vec3f(.04045));
}
struct SkyVertex { @builtin(position) clip: vec4f, @location(0) dir: vec3f }
@vertex fn skyVert(@builtin(vertex_index) i: u32) -> SkyVertex {
  let xy = vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-vec2f(1.);
  let p = frame.invVP*vec4f(xy,.5,1.);
  return SkyVertex(vec4f(xy,${Jr},1.),p.xyz);
}
// The sky of a globe world at an instant (docs/sun-sky-20261214.md): the
// baked gradient's form (skyColor), its colours blended from day to night by
// the sun's elevation under the eye, a twilight band toward the sun, the sun's
// glow and disc. No clouds, no texture reads. Linear light out.
fn analyticSky(d: vec3f) -> vec3f {
  let u = frame.eyeUp.xyz;
  let s = frame.sunSky.xyz;
  let mu = dot(d,u);
  let ms = dot(s,u);
  let y = max(0.,mu);
  let day = smoothstep(-.1,.1,ms);
  let top = mix(frame.nightTop.xyz,frame.dayTop.xyz,day);
  let mid = mix(frame.nightMiddle.xyz,frame.dayMiddle.xyz,day);
  let hor = mix(frame.nightHorizon.xyz,frame.dayHorizon.xyz,day);
  var c = mix(hor,mid,1.-exp(-y*5.));
  c = mix(c,top,1.-exp(-y*y*5.8));
  // Past nautical twilight the night goes darker still (to -18 degrees).
  c *= 1.-.7*smoothstep(-.1,-.31,ms);
  // Twilight: warm light low in the sky toward the sun, from 6 degrees above the horizon to 12 below.
  let toward = .5+.5*dot(normalize(d-u*mu+vec3f(1e-6)),normalize(s-u*ms+vec3f(1e-6)));
  let band = exp(-y*6.)*smoothstep(-.21,-.02,ms)*(1.-smoothstep(.02,.21,ms));
  c += vec3f(.9,.4,.16)*band*(.15+.85*toward*toward*toward);
  // Glow round the sun while it is up, wider and warmer near the horizon; the disc (about 1 degree).
  let dd = length(d-s);
  let up = smoothstep(-.05,.05,ms);
  let low = 1.-smoothstep(.02,.3,ms);
  c += up*(vec3f(.68,.38,.195)*exp(-dd*4.9)*(1.+1.2*low)+vec3f(.74,.47,.23)*exp(-dd*12.)+vec3f(.78,.71,.62)*exp(-34.*dd));
  c += smoothstep(-.012,.004,ms)*mix(vec3f(1.9,1.05,.5),vec3f(1.9,1.8,1.6),smoothstep(.03,.3,ms))*(1.-smoothstep(.0075,.0105,dd));
  c = clouds(d,c);
  return pow(max(c,vec3f(0.)),vec3f(2.2));
}
// Clouds of the analytic sky (docs/beauty-20261215.md): one layer at
// cloud.w metres over the ground, a 4-octave value noise of the shared 256
// texture (no new texture), drifting with a light wind; lit edges toward the
// sun from one more 3-octave read offset toward it; white by day, gold and
// pink at a low sun, grey-blue after it; faded with distance. Seen from below
// and from above (the eye over the layer), gone in space. 7 texture reads a
// sky pixel at most. sky: the gradient (before the 2.2 power).
fn cloudNoise(q0: vec2f, octaves: i32) -> f32 {
  var q = q0;
  var n = 0.;
  var w = .5;
  for (var i = 0; i < octaves; i++) {
    n += w*noise(q);
    q = mat2x2f(1.6,1.2,-1.2,1.6)*q + vec2f(5.3,1.7);
    w *= .5;
  }
  return n/(1.-w);
}
fn clouds(d: vec3f, sky: vec3f) -> vec3f {
  if (frame.cloud.z < .5) { return sky; }
  let u = frame.eyeUp.xyz;
  let mu = dot(d,u);
  let k = frame.cloud.y;
  let h = frame.eyeUp.w;
  let H = frame.cloud.w*k;
  var t = -1.;
  if (h < H) { if (mu > .012) { t = (H-h)/mu; } }
  else if (mu < -.012) { t = (h-H)/(-mu); }
  if (t <= 0.) { return sky; }
  let metres = t/k;
  let p = (frame.eyeTime.xyz + d*t).xz/k + vec2f(5.5,2.2)*frame.eyeTime.w;
  let q = p/2400.;
  let n = cloudNoise(q,4);
  let c0 = frame.cloud.x;
  let cover = smoothstep(c0,c0+.15,n);
  if (cover <= 0.) { return sky; }
  let s = frame.sunSky.xyz;
  let ms = dot(s,u);
  let toward = normalize(s.xz + vec2f(1e-5));
  let n2 = cloudNoise(q + toward*.075,3);
  let edge = saturate(.5 + (n - n2)*5.);
  let day = smoothstep(-.12,.08,ms);
  let gold = mix(vec3f(1.,.46,.24),vec3f(1.,.97,.93),smoothstep(.03,.4,ms))*smoothstep(-.16,-.01,ms);
  let base = mix(vec3f(.012,.014,.022),mix(sky*.85,vec3f(.5,.53,.58),.55),day);
  // Thick middles are darker underneath; seen from above, the tops are lit.
  let thick = smoothstep(.15,.5,n-c0);
  let below = select(.45,1.,h > H);
  var col = base*(1.-.38*thick*below) + gold*(.25+.95*edge)*mix(1.,.55,thick*below)*.9;
  // Toward the sun, the edges glow (forward scattering through thin cloud).
  col += gold*pow(saturate(dot(d,s)),6.)*(1.-cover)*1.6;
  let fade = exp(-metres/26000.)*smoothstep(.0,.06,abs(mu));
  return mix(sky,col,cover*fade*.95);
}
// A thin limb of air round the body, lit where the sun is up, seen from above the air.
fn limb(d: vec3f) -> vec3f {
  let R = frame.globe.x;
  let E = frame.eyeUp.xyz*(R+frame.eyeUp.w);
  let b = dot(E,d);
  if (b >= 0.) { return vec3f(0.); }
  let p = sqrt(max(0.,dot(E,E)-b*b));
  // scale height and colour from the body (globeData): Earth's thin blue air, Titan's broad orange haze
  let x = (p-R)/(select(.012,frame.globe.y,frame.globe.y>0.)*R);
  if (x <= 0.) { return vec3f(0.); }
  let lit = smoothstep(-.2,.3,dot((E-d*b)/p,frame.sunSky.xyz));
  return mix(vec3f(.16,.36,1.),vec3f(1.,.46,.12),frame.globe.z)*.9*exp(-x)*lit;
}
// Stars without a texture (docs/sun-sky-20261214.md, section 6): a cube-face
// grid of 6 x 160 x 160 cells in celestial axes, a star in one cell of ten at a
// hashed place, a heavy-tailed brightness (most faint, a few bright) and a
// colour from orange to blue-white. Each star is about a pixel wide; where a
// pixel covers more than a cell the grid fades to its mean glow. Linear out.
fn starHash(c: vec3u) -> vec4f {
  var x = c.x*1664525u + c.y*1013904223u + c.z*2654435769u + 374761393u;
  x = (x ^ (x >> 16u))*2246822507u;
  x = (x ^ (x >> 13u))*3266489909u;
  let y = (x ^ (x >> 16u))*747796405u + 2891336453u;
  return vec4f(f32(x & 0xffffu), f32(x >> 16u), f32(y & 0xffffu), f32(y >> 16u))/65535.;
}
fn stars(w: vec3f) -> vec3f {
  let d = vec3f(dot(frame.starX.xyz,w),dot(frame.starY.xyz,w),dot(frame.starZ.xyz,w));
  let a = abs(d);
  let xMax = a.x >= a.y && a.x >= a.z;
  let yMax = !xMax && a.y >= a.z;
  let uv = select(select(d.xy/a.z,d.xz/a.y,yMax),d.yz/a.x,xMax);
  let face = select(select(4u,2u,yMax),0u,xMax) + select(0u,1u,select(select(d.z,d.y,yMax),d.x,xMax) < 0.);
  let g = (uv*.5+.5)*160.;
  let fw = max(fwidth(g).x,fwidth(g).y);
  let cell = floor(g);
  let h = starHash(vec3u(vec2u(cell),face));
  let r = length(g-cell-.2-.6*h.xy);
  let size = max(fw,.04);
  // A star in one cell of ten (about 15,000 on the sky), most faint, a few bright.
  let b = max(0.,h.z-.9)*10.;
  let bright = step(.9,h.z)*(.015+2.4*b*b*b*b);
  let tint = mix(vec3f(1.,.78,.58),vec3f(.75,.85,1.),h.w);
  let point = bright*exp(-r*r/(size*size*.5))*min(1.,(.06/size)*(.06/size)*4.);
  return tint*mix(point,.004,smoothstep(.6,1.4,fw));
}
@fragment fn skyFrag(in: SkyVertex) -> @location(0) vec4f {
  let w = normalize(in.dir);
  var air: vec3f;
  if (frame.sunSky.w > .5) {
    air = analyticSky(w);
  } else {
    // The cube was baked y-up; on a globe its up is the up under the eye.
    let d = vec3f(dot(frame.skyX.xyz,in.dir),dot(frame.skyY.xyz,in.dir),dot(frame.skyZ.xyz,in.dir));
    air = textureSampleLevel(panorama,linearSampler,d,0.).rgb;
  }
  // Above the air the sky goes to black space (docs/globe-frame-20261214.md).
  var c = mix(air,vec3f(.0004,.0006,.0012),frame.globe.w);
  if (frame.globe.w > 0.) {
    c += limb(w)*frame.globe.w;
    // In space the sun's disc stays (the body in front of it is drawn over the sky).
    let dd = length(w-frame.sunSky.xyz);
    c += frame.globe.w*vec3f(1.8,1.9,1.75)*(1.-smoothstep(.016,.019,dd));
  }
  // Stars: in space (both modes), and in the analytic sky after dusk (sun under
  // the eye below about -2 degrees, full at -12); the baked cube has its own.
  let dusk = frame.sunSky.w*(1.-smoothstep(-.2,-.03,dot(frame.sunSky.xyz,frame.eyeUp.xyz)));
  let shown = frame.starX.w*max(frame.globe.w,dusk);
  if (shown > 0.) {
    // Fainter toward the horizon in the air (extinction); all of them in space.
    let low = mix(smoothstep(-.02,.25,dot(w,frame.eyeUp.xyz)),1.,frame.globe.w);
    c += stars(w)*shown*low;
  }
  return vec4f(sceneOutLinear(c),1.);
}

// Same displacement model used for buoyancy in worlds/breach.js (the whale's frame, metres).
fn waveDistance(p: vec2f) -> vec2f {
  let chop = .23*sin(1.6*p.x+p.y)*cos(1.26*p.y)+.24*cos(.61*p.x-1.16*p.y);
  return vec2f(chop)+vec2f(length(p-vec2f(-5.,.5)),length(vec2f(max(0.,abs(p.x-2.9)-3.5),p.y+.72)));
}
fn front(d: vec2f) -> vec2f {
  return d-vec2f(1.4)-frame.ages.xy*5.5;
}
fn elevation(p: vec2f) -> f32 {
  let t = frame.eyeTime.w;
  let ages = frame.ages.xy;
  let delta = front(waveDistance(p));
  let amplitude = smoothstep(vec2f(0.),vec2f(.19),ages)*(vec2f(1.)-smoothstep(vec2f(1.9),vec2f(3.55),ages));
  let swell = amplitude*exp(-.72*ages-.22*delta*delta)*cos(2.35*delta);
  return (.065*sin(dot(p,vec2f(1.04,.75))-2.*t)
         +.035*cos(dot(p,vec2f(-.35,2.36))-2.61*t)
         +.024*sin(dot(p,vec2f(3.2,-1.4))+3.21*t)
         +frame.animal.w*dot(swell,vec2f(.36,.69))) * (1.-smoothstep(17.,29.,length(p)));
}

struct WaterVertex {
  @builtin(position) clip: vec4f,
  @location(0) wp: vec3f,
  @location(1) proj: vec4f,
}
@vertex fn waterVert(@builtin(vertex_index) i: u32) -> WaterVertex {
  let extent = frame.size.x;
  var p: vec2f;
  var y = 0.;
  if (frame.globe.x>0.) {
    // A curved sea: the sphere of radius globe.x tangent to y = 0 at the
    // frame origin (geo-frame.js seaSurfaceY), on a 125 x 125 grid.
    p = (vec2f(f32(i%125u),f32(i/125u))/62.-vec2f(1.))*extent;
    let R = frame.globe.x;
    let d2 = dot(p,p);
    y = -d2/(R+sqrt(max(0.,R*R-d2)));
  } else {
    let quad = array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),
                              vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.));
    p = quad[i]*extent;
  }
  let wp = vec3f(p.x,y,p.y);
  return WaterVertex(frame.vp*vec4f(wp,1.),wp,frame.reflectionVP*vec4f(p.x,0.,p.y,1.));
}
fn waves(q0: vec2f, t0: f32) -> vec2f {
  var q = q0;
  var t = t0;
  var n = vec2f(0.);
  var a = .46;
  let coarse = frame.size.y > 0.;
  let octaves = select(5i,3i,coarse);
  for(var i=0; i<octaves; i++) {
    n += a*vec2f(noise(q+vec2f(t,0.)),noise(q*1.07-vec2f(0.,t)));
    q = q*2.08+vec2f(1.3);
    t *= 1.51;
    a *= .55;
  }
  // Replace the two fine octaves with their mean, preserving wave tilt.
  return n-vec2f(select(.48,.42069,coarse));
}
fn whaleSpace(offset: vec2f) -> vec2f {
  let nose = frame.swim.xy;
  return vec2f(dot(offset,nose),abs(dot(offset,vec2f(-nose.y,nose.x))));
}
// Approximate the spine and paddle-shaped pectorals below the waterline.
// Shade only transmitted light, leaving both real and sky reflections intact.
fn submerged(p: vec2f, ray: vec3f, normal: vec3f, water: vec3f) -> vec3f {
  let offset = p-frame.animal.xz;
  if (dot(offset,offset)>196. || frame.animal.y < -7.) { return water; }
  let bent = refract(-ray,normal,.75);
  let pitch = frame.fluke.w;
  let depth = max(.0,-frame.animal.y-.65-dot(offset,frame.swim.xy)*pitch);
  let body = whaleSpace(offset+bent.xz*(depth/max(.55,-bent.y)));
  let x = body.x/max(.38,sqrt(max(0.,1.-pitch*pitch)));
  let y = body.y;
  let u = (x-1.7)/5.55;
  let width = max(.26+.54*smoothstep(-5.,-2.,x),1.62*sqrt(max(0.,1.-u*u))*smoothstep(-5.,.4,x));
  let blur = .24+.15*depth;
  let trunk = (1.-smoothstep(-blur,blur,y-width))*(1.-smoothstep(6.,7.24,abs(x)));
  let flukes = (1.-smoothstep(.32,.94+blur,abs(x+6.68+.17*y*y)))*(1.-smoothstep(1.8,2.78,y));
  // The white pectorals sit deeper than the back. Refract their outline
  // separately, tapering and sweeping each one like the skinned foil.
  let side = dot(offset,vec2f(-frame.swim.y,frame.swim.x));
  let finDepth = max(.1,depth+1.47-side*frame.size.z);
  let paddle = whaleSpace(offset+bent.xz*(finDepth/max(.55,-bent.y))+.23*normal.xz);
  let span = saturate((paddle.y-1.085)*.246);
  let span2 = span*span;
  let centre = 1.91-3.25*span*(.58+.42*span);
  let widthFin = (.64+.38*span-.56*span2)*sqrt(max(.0,1.-span2*span2));
  let scatter = .16+.057*finDepth;
  let fin = (1.-smoothstep(-scatter,scatter,abs(paddle.x-centre)-widthFin)) *
            smoothstep(.96,1.54,paddle.y)*(1.-smoothstep(4.72,5.22,paddle.y));
  let fade = (.12+.88*smoothstep(.02,.62,ray.y))*(1.-smoothstep(.4,5.7,depth));
  let base = mix(water,vec3f(.001,.012,.021),max(trunk,flukes)*fade);
  let light = (.58+.3*normal.x+.17*normal.z)*(1.-smoothstep(.3,5.8,finDepth));
  return mix(base,vec3f(.052,.27,.32),fin*fade*light*(1.-.65*trunk));
}
fn wake(p: vec2f, n: vec2f, color: vec3f, slick: vec2f) -> vec3f {
  let t = frame.eyeTime.w;
  let d = waveDistance(p);
  let ages = frame.ages.xy;
  let turb = noise(1.27*p+vec2f(.13*t,-t*.18));
  let flow = p+1.07*n+vec2f(turb*.54,.17*t);
  let fizz = noise(flow*5.)*.33+noise(flow*11.)*.2+.33*turb+.14*noise(flow*26.);
  let decay = smoothstep(vec2f(0.),vec2f(.12),ages)*(vec2f(1.)-smoothstep(vec2f(.5),vec2f(3.6),ages));
  let surge = exp(-abs(front(d)+vec2f((turb-.5)*1.65))*1.35);
  let pool = vec2f(1.)-smoothstep(vec2f(1.3),vec2f(4.8),d-ages*.73+vec2f(turb*1.6));
  let volume = (pool*.8+surge*(.33+turb*.92))*decay;
  var churn = frame.animal.w*min(1.,dot(volume,vec2f(1.,1.24)));
  let delta = (p-frame.animal.xz)*vec2f(.2,.47);
  var shadow = exp(-dot(delta,delta))*smoothstep(-4.,-.5,frame.animal.y);
  if(frame.swim.w>.5) {
    let q = whaleSpace(p-frame.animal.xz+.36*n);
    shadow = .38*exp(-dot(q*q,vec2f(.043,.34)))*smoothstep(-4.,-.5,frame.animal.y);
    // The crease parts at the rostrum, then opens into two broken ribbons.
    let rostrum = 6.34-5.2*smoothstep(.15,1.93,-frame.animal.y-4.4*frame.fluke.w);
    let behind = rostrum-q.x+.39*(turb-.5);
    let edge = .65*sqrt(max(0.,behind))+.092*behind;
    let crossTrack = q.y-edge+.44*(turb-.5);
    let band = .15+.029*max(0.,behind);
    let crease = 1.-smoothstep(.0,1.86,abs(crossTrack)/band);
    let bubbles = smoothstep(-.28,.41,behind)*(1.-smoothstep(3.,17.,behind));
    let trail = (1.-smoothstep(.4,2.4,q.y))*smoothstep(8.,12.,behind)*(1.-smoothstep(12.,21.,behind));
    let wash = (crease*bubbles*(.56+.62*turb)+.34*trail)*frame.swim.z;
    churn = saturate(churn+frame.animal.w*(wash+.24*slick.y));
  }
  let base = color*(1.-.69*shadow);
  let water = mix(base,vec3f(.032,.24,.31),(.19+turb*.24)*churn);
  let foam = smoothstep(.79,1.12,fizz+.54*churn)*min(1.,churn*5.);
  return mix(water,mix(vec3f(.32,.58,.69),vec3f(.94,1.,1.),turb),foam);
}

// World XZ to the whale's frame (metres, its circuit's origin), and a world direction to that frame.
fn whaleLocal(p: vec2f) -> vec2f {
  let d = p-frame.whaleAt.xy;
  return vec2f(dot(d,frame.whaleAt.zw),dot(d,frame.whaleAxes.xy))*frame.whaleAxes.z;
}
fn whaleDir(v: vec3f) -> vec3f {
  return vec3f(dot(v.xz,frame.whaleAt.zw),v.y,dot(v.xz,frame.whaleAxes.xy));
}
@fragment fn waterFrag(in: WaterVertex) -> @location(0) vec4f {
  let eye = frame.eyeTime.xyz;
  let whale = frame.whaleAxes.w>0.;
  let lp = select(in.wp.xz,whaleLocal(in.wp.xz),whale);
  let dir = normalize(eye-in.wp);
  let dist = distance(eye,in.wp);
  let river = frame.deepRiver.w>0.;
  let q = in.wp.xz*select(vec2f(.35,1.21),vec2f(1.13,.33),river)/frame.sunWave.w;
  var n = waves(q+vec2f(.88*noise(q*.16)),frame.eyeTime.w*.47);
  let ripple = .62+.38*min(1.,90.*frame.sunWave.w/dist);
  if (whale) {
    // A placed whale on the globe's sea: the grid is far too coarse to move (tens of metres a cell), so the breach
    // rings and the swell tilt the normal only, from the same elevation (central differences, 15 cm, its frame).
    // (The old Whale Sound scene displaced a dense grid round its origin: last in d7e645f7.)
    let e = .15;
    let g = vec2f(elevation(lp+vec2f(e,0.))-elevation(lp-vec2f(e,0.)),elevation(lp+vec2f(0.,e))-elevation(lp-vec2f(0.,e)))/(2.*e);
    let back = g.x*frame.whaleAt.zw+g.y*frame.whaleAxes.xy;
    n -= back*1.42;
  }
  // A final downstroke leaves an expanding patch of smoother water.
  // Anchor this to the dive site, independent of the moving animal.
  var slick = vec2f(0.);
  if(frame.swim.w>.5 && frame.fluke.z>=0. && frame.fluke.z<9. && frame.animal.w>0.){
    let a = frame.fluke.z;
    let weight = smoothstep(0.,.52,a)*(1.-smoothstep(2.,9.,a));
    let drift = lp-frame.fluke.xy+.43*n;
    let edge = length(drift)-1.5-.36*a;
    slick = weight*(vec2f(1.)-smoothstep(vec2f(-.7,.0),vec2f(.32,.6),vec2f(edge,abs(edge))));
    n = n*(1.-.72*slick.x)+.26*slick.y*drift/max(1.,length(drift));
  }
  let normal = normalize(vec3f(n.x*.26,1.,n.y*.36));
  // Under the water: the eye under the sea surface below it (the curved sea's height at the eye, as the vertex
  // shader makes it), not under this fragment, which on the curved sea can lie higher than a low eye.
  var seaAtEye = 0.;
  if (frame.globe.x>0.) {
    let R = frame.globe.x;
    let e2 = dot(eye.xz,eye.xz);
    seaAtEye = -e2/(R+sqrt(max(0.,R*R-e2)));
  }
  if (eye.y < seaAtEye) {
    // The underside, from an eye under the water: Snell's window (the sky through the waves inside 48.6 degrees of
    // the vertical), total internal reflection of the dark water outside it. The finish's underwater fog then
    // takes the water between the eye and this surface (gpu-finish.js), so the window dims with depth.
    let out = refract(-dir,-normal,1.33);
    var under = frame.deepRiver.xyz*.35;
    if (dot(out,out)>0.) {
      var sky: vec3f;
      if (frame.sunSky.w > .5) { sky = analyticSky(normalize(vec3f(out.x,max(out.y,.004),out.z))); }
      else { sky = textureSampleLevel(panorama,linearSampler,out,0.).rgb; }
      under = mix(under,sky,smoothstep(0.,.3,out.y)*.92);
    }
    return vec4f(sceneOutLinear(under),1.);
  }
  let f = .26+.64*pow(1.-saturate(dot(dir,normal)),4.);
  let r = reflect(-dir,normal);
  let s = saturate(dot(r,frame.sunWave.xyz));
  var uv = in.proj.xy/in.proj.w*vec2f(.5,-.5)+vec2f(.5)
         + n*select(vec2f(.038,-.125),vec2f(.013,-.059),river)*ripple;
  // At an instant (a globe world) the water reflects the analytic sky with its
  // clouds and sunset, as the sky behind it; else the baked cube.
  let analytic = frame.sunSky.w > .5;
  var refl: vec3f;
  if (analytic) { refl = analyticSky(normalize(vec3f(r.x,max(r.y,.004),r.z))); }
  else { refl = textureSampleLevel(panorama,linearSampler,r,0.).rgb; }
  let night=river && frame.sunWave.y<0.;
  if(night){
    // Keep reflections geographically registered. Wind breaks them into
    // short, predominantly vertical bands of light on the moving Thames.
    uv = in.proj.xy/in.proj.w*vec2f(.5,-.5)+vec2f(.5)
         +vec2f(.019*n.x,.24*n.y+.071*n.x)*ripple;
  }
  if (frame.ages.w>0. && in.proj.w>0.) {
    let mirror = sceneLinear(textureSampleLevel(mirrorTex,linearSampler,uv,0.).rgb);
    let edge = max(abs(uv.x-.5),abs(uv.y-.5));
    refl = mix(mirror,refl,smoothstep(.495,.54,edge));
  }
  var transmitted = frame.deepRiver.xyz;
  if (frame.swim.w>.5) { transmitted = submerged(lp,whaleDir(dir),whaleDir(normal),transmitted); }
  var col = mix(transmitted,refl*vec3f(.83,.88,1.),f);
  // The sun's glints: white high, warm low, a broad gold path at a low sun.
  let sunUp = select(frame.sunWave.y,dot(frame.sunSky.xyz,frame.eyeUp.xyz),analytic);
  let warm = mix(vec3f(1.,.42,.13),vec3f(1.,.9,.72),smoothstep(.04,.4,sunUp))*smoothstep(-.03,.01,sunUp);
  col += mix(vec3f(1.,.58,.21),warm,select(0.,1.,analytic))*(pow(s,2200.)*2.+.12*pow(s,110.));
  if (analytic) {
    col += warm*(1.-smoothstep(.06,.35,sunUp))*(.35*pow(s,36.)+.08*pow(s,9.))*(.6+.8*saturate(n.x+.5));
  }
  if(night){
    let wind = noise(q*.29+vec2f(.08,-.18)*frame.eyeTime.w);
    let glints = smoothstep(.16,.92,wind+.48*n.x);
    col = mix(frame.deepRiver.xyz,refl*vec3f(.82,.79,.76),(.23+.56*f)*(.28+.94*glints));
    col += vec3f(.0024,.0027,.0036)*(.55+wind+n.y);
    // Shore lamps are depth-tested sprites outside the planar mesh pass.
    // Project a broken line of amber glints onto the water. On Lite this
    // also supplies the distant lit shoreline without redrawing the city.
    let along=dot(normalize(dir.xz+vec2f(.00001)),vec2f(.84,.54));
    let bank=along*147.+1.86*n.x+.28*wind;
    let lane=noise(vec2f(bank,17.4));
    let bright=smoothstep(.63,.94,lane)*smoothstep(.37,.8,wind+.76*n.y);
    let stretch=.24+.76*smoothstep(.19,.64,1.-abs(dir.y)*10.);
    col+=vec3f(.215,.134,.063)*bright*stretch*select(1.,.34,frame.ages.w>0.);
  }else if (river) {
    // Diffuse sediment and fine silvery wind streaks on the Thames.
    let reach=noise(in.wp.xz*vec2f(.085,.40)+frame.eyeTime.w*.017);
    let glitter=pow(max(0.,dot(r,frame.sunWave.xyz)),375.);
    col=mix(col,vec3f(.079,.105,.093)*(.68+.65*reach),.42*(1.-f));
    col+=vec3f(1.,.95,.86)*.24*glitter;
    let horizon = vec3f(in.wp.x-eye.x,.00001,in.wp.z-eye.z);
    var far = textureSampleLevel(panorama,linearSampler,horizon,0.).rgb;
    if (analytic) { far = analyticSky(normalize(vec3f(horizon.x,.004*length(horizon),horizon.z))); }
    col = mix(col,far,smoothstep(213.,460.,length(horizon)));
  }
  if (whale) { col = wake(lp,n,col,slick); }
  // A bounded district and the surrounding sea must converge to the same
  // radiance before the last visible lot, including on steep aerial views.
  if (frame.size.w>1. && frame.swim.w<.5) {
    let fog=smoothstep(.51*frame.size.w,frame.size.w,dist);
    col=mix(col,textureSampleLevel(panorama,linearSampler,-dir,0.).rgb,fog);
  }
  return vec4f(sceneOutLinear(col),1.);
}
`;function Pn(e,t){if(t.fill(0,144,152),!e)return t;e.updateWorldMatrix(!0,!1);const r=e.matrixWorld.elements,a=Math.hypot(r[0],r[2])||1,i=Math.hypot(r[8],r[10])||1,s=Math.hypot(r[0],r[1],r[2])||1;return t.set([r[12],r[14],r[0]/a,r[2]/a,r[8]/i,r[10]/i,1/s,1],144),t}function Sn(e,t,r,a=[1,0,0,0,0,1,0,0,0,0,1,0],i=null){if(!e)return r.fill(0,80,84),r.set([1,0,0,0,0,1,0,0,0,0,1,0],84),r.length>=128&&(r.fill(0,96),r[101]=1),r;const s=e.scale,n=[t.x/s,t.y/s,t.z/s],u=e.tangent(n),c=u.h-(e.frame.origin.h??0),d=e.body?.sky??{space_from_m:2e4,space_to_m:15e4,limb_height:.012,limb:"blue"},h=(Math.min(d.space_to_m,Math.max(d.space_from_m,c))-d.space_from_m)/(d.space_to_m-d.space_from_m);r[80]=e.radius*s,r[81]=d.limb_height,r[82]=d.limb==="orange"?1:0,r[83]=h*h*(3-2*h);const[o,v,f]=u.up,M=v,x=1/(1+M),l=f,p=-o,y=[[1-x*p*p,-p,x*l*p],[p,1-x*(l*l+p*p),-l],[x*l*p,l,1-x*l*l]];if(M>-.999999)for(let w=0;w<3;w++)for(let S=0;S<3;S++)a[w*4+S]=y[S][w];else a.splice(0,12,1,0,0,0,0,-1,0,0,0,0,-1,0);if(r.set(a,84),r.length<128)return r;if(i?.sun?r.set(i.sun,96):r.fill(0,96,99),r[99]=i?.mode==="instant"?1:0,r.set(u.up,100),r[103]=c*s,i?.sky){const[w,S]=[i.sky.day,i.sky.night];for(let P=0;P<3;P++)r.set(w[P],104+4*P),r.set(S[P],116+4*P)}if(r.length<140)return r;if(i?.stars){for(let w=0;w<3;w++)r.set(i.stars[w],128+4*w);r[131]=1}else r.fill(0,128,140);return r}function Tn(e,t,r=Ut){const a=e.createComputePipeline({label:"Bake atmosphere",layout:"auto",compute:{module:e.createShaderModule({code:kn}),entryPoint:"bake"}}),i=e.createShaderModule({label:"Sea and sky",code:Mn+lt(xt(t))});function s(D){return e.createRenderPipeline({label:D,layout:"auto",vertex:{module:i,entryPoint:D+"Vert"},fragment:{module:i,entryPoint:D+"Frag",targets:[{format:t}]},depthStencil:{format:r,depthWriteEnabled:D==="water",depthCompare:Ie("less-equal")}})}const n=s("sky"),u=s("water");function c(D,B){return e.createBindGroup({layout:D.getBindGroupLayout(0),entries:B.flatMap((F,I)=>F?[{resource:F,binding:I}]:[])})}function d(D){return e.createBuffer({size:D,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}const h=d(192),o=new Float32Array(152),v=[1,0,0,0,0,1,0,0,0,0,1,0],f=Array.from({length:3},()=>d(o.byteLength)),M=[],x={magFilter:"linear",minFilter:"linear"},l=e.createSampler(x),p=e.createSampler({...x,addressModeU:"repeat",addressModeV:"repeat"}),y=e.createTexture({size:[256,256],format:"r8unorm",usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING}),w=y.createView();let S=87954;const P=Uint8Array.from({length:256*256},()=>(S=Math.imul(1664525,S)+1013904223)>>>24);e.queue.writeTexture({texture:y},P,{bytesPerRow:256},[256,256]);const _=e.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING}),A=new Uint16Array(15376*6);for(let D=0;D<124;D++)for(let B=0;B<124;B++){const F=D*125+B;A.set([F,F+125,F+1,F+1,F+125,F+126],(D*124+B)*6)}const g=e.createBuffer({size:A.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(g,0,A);const z=new Ee,m=new Ee,k=new xe,q=new dt;let E,R,L,C;function U(D,B){const{planet:F=[.235,.214,-1],planetRadius:I=0,top:Z=[.035,.089,.19],middle:H=[.36,.42,.58],horizon:Y=[1,.644,.378],halo:J=[1,.85,.62],cloud:Q=1,stars:K=1,skySize:re=864,planetAxis:ce=[-.36,.86,.366],planetLight:ue=[-1,-.28,-.32],moons:fe=[]}=D,ge=Math.min(re,B?384:e.adapterInfo?.isFallbackAdapter?512:1024);k.fromArray(D.sun).normalize();const ke=[...k,Q,...F,I,...Z,K,...H,D.river?1:0,...Y,D.moonrise?1:0,...J,0,...ce,0,...ue,0,...[0,1].flatMap(oe=>fe[oe]?[...fe[oe].dir,fe[oe].r]:[0,1,0,0]),...[0,1].flatMap(oe=>fe[oe]?[...fe[oe].color,0]:[0,0,0,0])],Te=ge+" "+ke.join(" ");if(Te===E)return;(!R||R.width!==ge)&&(R?.destroy(),R=e.createTexture({label:"Atmosphere",size:[ge,ge,6],format:"rgba16float",usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING}),L=R.createView({dimension:"cube"}),M.length=0);const ze=R.createView({dimension:"2d-array"});e.queue.writeBuffer(h,0,new Float32Array(ke));const X=e.createCommandEncoder(),se=X.beginComputePass();se.setPipeline(a),se.setBindGroup(0,c(a,[{buffer:h},w,p,ze])),se.dispatchWorkgroups(Math.ceil(ge/8),Math.ceil(ge/8),6),se.end(),e.queue.submit([X.finish()]),E=Te}function O(D,B){const{preset:F,vp:I,eye:Z,time:H=0,world:Y,reflection:J,reflectionVP:Q}=D,K=Y?.globe?Y.sky:null;if(U(K?.cube?{...F,...K.cube}:F,D.economy===!0),D.panorama=L,I.toArray(o),Z.toArray(o,48),o[51]=H,Sn(Y?.globe,Z,o,v,K),o[140]=Y?.cloudCover??.47,o[141]=Y?.globe?.scale??1,o[142]=Y?.clouds!==!1&&K?.mode==="instant"?1:0,o[143]=1600,B===2){const re=!!(J&&Q),ce=re?J:_;(!M[2]||ce!==C)&&(M[2]=c(u,[{buffer:f[2]},w,p,L,l,ce.createView()]),C=ce),(re?Q:I).toArray(o,32),k.toArray(o,52),o[55]=F.wave??1,q.set(F.deep??"#072436").toArray(o,56),o[59]=F.river?1:0;const ue=Y?.waterWhale,fe=ue?.whale,ge=ue?.spray,ke=ue?.run,Te=!!fe?.visible;Te?fe.position.toArray(o,60):o[61]=-100,o[63]=Te&&ge?.visible?1:0;const ze=Qs(ke?.time??H);o[64]=Nr(ze,-.89),o[65]=Nr(ze,.605),o[66]=0,o[67]=re?1:0,o[68]=(F.size??1300)*.5,o[69]=D.economy===!0?1:0,o[71]=F.waterFade??0,o[75]=Te&&ke?.swimming?1:0,o[75]&&(o[70]=fe.matrix.elements[9],o[72]=Math.cos(ke.heading),o[73]=Math.sin(ke.heading),o[74]=ke.wake,o[76]=ke.flukePoint?.x??0,o[77]=ke.flukePoint?.z??0,o[78]=ke.flukeAge??20,o[79]=fe.matrix.elements[1]),Pn(Te?ue.group:null,o)}else m.makeTranslation(-Z.x,-Z.y,-Z.z),z.copy(I).invert().premultiply(m).toArray(o,16),M[B]??=c(n,[{buffer:f[B]},w,p,L,l]);return e.queue.writeBuffer(f[B],0,o),M[B]}return{sky(D,B){B.preset.customSky||(D.setPipeline(n),D.setBindGroup(0,O(B,B.mirrored?1:0)),D.draw(3))},water(D,B){B.preset.water!==!1&&(D.setPipeline(u),D.setBindGroup(0,O(B,2)),B.world?.globe?(D.setIndexBuffer(g,"uint16"),D.drawIndexed(A.length)):D.draw(6))},dispose(){for(const D of[y,R,_,h,g,...f])D?.destroy();M.length=0,C=L=void 0}}}const nr=32,gt=16384,Zr=e=>e<16384?0:Math.ceil(e/nr);function Gr(e){return e=(e|e<<16)&50331903,e=(e|e<<8)&50393103,e=(e|e<<4)&51130563,(e|e<<2)&153391689}function*An(e,t){let r=1/0,a=1/0,i=1/0,s=-1/0,n=-1/0,u=-1/0;for(let y=0,w=0;y<t;y++,w+=16)r=Math.min(r,e[w]),a=Math.min(a,e[w+1]),i=Math.min(i,e[w+2]),s=Math.max(s,e[w]),n=Math.max(n,e[w+1]),u=Math.max(u,e[w+2]),y%gt===gt-1&&(yield);const c=1023/(s-r||1),d=1023/(n-a||1),h=1023/(u-i||1),o=new Uint32Array(t);let v=new Uint32Array(t),f=new Uint32Array(t);for(let y=0,w=0;y<t;y++,w+=16)o[y]=Gr((e[w]-r)*c)|Gr((e[w+1]-a)*d)<<1|Gr((e[w+2]-i)*h)<<2,v[y]=y,y%gt===gt-1&&(yield);const M=new Uint32Array(1024);for(let y=0;y<30;y+=10){M.fill(0);for(let S=0;S<t;S++)M[o[S]>>>y&1023]++,S%gt===gt-1&&(yield);for(let S=0,P=0;S<1024;S++){const _=M[S];M[S]=P,P+=_}for(let S=0;S<t;S++){const P=v[S];f[M[o[P]>>>y&1023]++]=P,S%gt===gt-1&&(yield)}const w=v;v=f,f=w}const x=Zr(t),l=new Float32Array(x*16),p=new Float64Array(x*4);for(let y=0;y<x;y++){const w=y*nr,S=Math.min(w+nr,t);let P=0,_=0,A=0,g=0,z=0,m=0,k=0,q=1;for(let O=w;O<S;O++){const D=v[O]*16,B=Math.max(0,Math.min(1,e[D+15]));P+=e[D]*B,_+=e[D+1]*B,A+=e[D+2]*B,g+=e[D+12]*B,z+=e[D+13]*B,m+=e[D+14]*B,k+=B,q*=1-B}if(!k){y%128===127&&(yield);continue}P/=k,_/=k,A/=k;let E=0,R=0,L=0,C=0;for(let O=w;O<S;O++){const D=v[O]*16,B=Math.max(0,Math.min(1,e[D+15]));if(!B)continue;const F=e[D]-P,I=e[D+1]-_,Z=e[D+2]-A,H=e[D+8],Y=e[D+9],J=e[D+10];E=Math.max(E,Math.sqrt(F*F+I*I+Z*Z)+3*Math.max(H,Y,J));const Q=(H*H+Y*Y+J*J)/3;R+=B*(F*F+Q),L+=B*(I*I+Q),C+=B*(Z*Z+Q)}const U=y*16;p[y*4]=l[U]=P,p[y*4+1]=l[U+1]=_,p[y*4+2]=l[U+2]=A,p[y*4+3]=E,l[U+7]=1,l[U+8]=Math.sqrt(R/k),l[U+9]=Math.sqrt(L/k),l[U+10]=Math.sqrt(C/k),l[U+11]=Math.log1p(.65*Math.max(0,k-1)),l[U+12]=g/k,l[U+13]=z/k,l[U+14]=m/k,l[U+15]=1-q,y%128===127&&(yield)}return new _n(t,v,l,p)}class _n{constructor(t,r,a,i){this.count=t,this.order=r,this.proxies=a,this.bounds=i,this.states=new Uint8Array(a.length/16),this.mask=new Uint32Array(Math.ceil((t+this.states.length)/32))}select(t,r,a,i,s=!0){const n=Math.hypot(t[3],t[7],t[11]),u=Math.hypot(t[0],t[4],t[8])+n,c=Math.hypot(t[1],t[5],t[9])+n,d=Math.hypot(t[2],t[6],t[10]),h=Math.hypot(t[3]-t[2],t[7]-t[6],t[11]-t[10]),o=.5*Math.max(r*u,a*c),v=1+4/r,f=1+4/a,M=i?1.4:.8,{states:x,bounds:l,proxies:p}=this;let y=!1,w=0,S=0;for(let P=0,_=0;P<x.length;P++,_+=4){const A=l[_],g=l[_+1],z=l[_+2],m=l[_+3],k=t[3]*A+t[7]*g+t[11]*z+t[15],q=k-m*n,E=t[2]*A+t[6]*g+t[10]*z+t[14];let R=1;!p[P*16+15]||k+m*n<=0||E+m*d<0||E-k>m*h||k>3*m*n&&(Math.abs(t[0]*A+t[4]*g+t[8]*z+t[12])>k*v+2*m*u||Math.abs(t[1]*A+t[5]*g+t[9]*z+t[13])>k*f+2*m*c)?(R=0,S++):s&&E>m*d&&k-E>m*h&&m*o<q*M*(x[P]===2?1.15:1)&&(R=2,w++),y||=x[P]!==R,x[P]=R}return this.merged=w,this.culled=S,this.full=w+S===0,y}visibleMask(){const{order:t,count:r,mask:a,states:i}=this;a.fill(0);for(let s=0;s<i.length;s++)if(i[s])if(i[s]===2){const n=r+s;a[n>>>5]|=1<<(n&31)}else{const n=Math.min(r,(s+1)*nr);for(let u=s*nr;u<n;u++){const c=t[u];a[c>>>5]|=1<<(c&31)}}return a}}function qn(e,t){const r=An(e,t);return function(i=1.5){const s=performance.now()+i;do{const n=r.next();if(n.done)return n.value}while(performance.now()<s);return null}}const En=`
struct Record {
  center: vec4f,
  rotation: vec4f,
  sigma: vec4f,
  paint: vec4f,
}
struct Cloud {
  mvp: mat4x4f,
  viewport: vec4f, // width, height, opacity, additive
  haze: vec4f, // sRGB, density
  range: vec4f, // fog near/far, enabled, point mode
}
@group(0) @binding(0) var<storage,read> rows: array<Record>;
@group(0) @binding(1) var<storage,read> clouds: array<Cloud>;

struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) color: vec4f,
  @location(2) @interpolate(flat) style: vec2f,
}

fn rotate(q: vec4f, axis: vec3f) -> vec3f {
  return axis + 2. * cross(q.xyz, cross(q.xyz,axis) + q.w * axis);
}

fn project(m: mat4x4f, clip: vec4f, axis: vec3f, size: vec2f) -> vec2f {
  let d = m * vec4f(axis, 0.);
  // At the eye plane a lateral, entirely off-screen tower can otherwise
  // produce an enormous Jacobian and cover the entire image. Linearize
  // within a small guard band of this eye's own (possibly skewed) frustum.
  let ndc = clamp(clip.xy / clip.w,vec2f(-1.3),vec2f(1.3));
  return (d.xy - d.w * ndc) * (.5 * size / clip.w);
}

@vertex fn quad(@builtin(vertex_index) i:u32, @location(0) key:vec2u) -> Vertex {
  let row = rows[key.x];
  let cloud = clouds[key.y];
  let m = cloud.mvp;
  let clip = m * vec4f(row.center.xyz, 1.);
  var v: Vertex;
  if (clip.w <= 0. || clip.z < 0. || clip.z > clip.w || row.paint.w <= 0.) {
    v.position = vec4f(0.,0.,2.,1.);
    return v;
  }
  let corner = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  let size = cloud.viewport.xy;
  let mode = cloud.range.w;
  var offset: vec2f;
  v.color = row.paint;
  v.color.a *= cloud.viewport.z;
  v.style = vec2f(mode, cloud.viewport.w);
  if (mode == 0.) {
    var q = row.rotation;
    if (dot(q,q) > 1e-12) { q = normalize(q); }
    else { q = vec4f(0.,0.,0.,1.); }
    let x = project(m,clip,rotate(q,vec3f(row.sigma.x,0.,0.)),size);
    let y = project(m,clip,rotate(q,vec3f(0.,row.sigma.y,0.)),size);
    let z = project(m,clip,rotate(q,vec3f(0.,0.,row.sigma.z)),size);
    // Cholesky factor of J R diag(sigma^2) R^T J^T plus subpixel filtering.
    let u = vec3f(x.x,y.x,z.x);
    let w = vec3f(x.y,y.y,z.y);
    let filterVariance = .13 * (1. + row.sigma.w);
    let a = sqrt(dot(u,u) + filterVariance);
    let b = dot(u,w) / a;
    let c = sqrt(max(.001, dot(w,w) + filterVariance - b*b));
    // Avoid shading imperceptible tails of large, very diffuse mist.
    // Keep the full 3-sigma support for bright or opaque records.
    var support = 3.;
    if (v.color.a < .088) {
      support = sqrt(2.*log(max(1.,1024.*v.color.a)));
    }
    v.local = corner * support;
    offset = mat2x2f(a,b,0.,c) * v.local;
  } else {
    // Point sprites use the same depth order and premultiplied blend as clouds.
    v.local = corner;
    offset = .5 * row.sigma.x * corner;
    if (mode == 1.) {
      let axis = row.rotation.xy;
      v.local = vec2f(dot(corner,axis),1.95*dot(corner,vec2f(-axis.y,axis.x)));
    }
  }
  if (cloud.range.z > 0.) {
    let d = cloud.haze.w * clip.w;
    let f = select(smoothstep(cloud.range.x,cloud.range.y,clip.w),1.-exp(-d*d),cloud.haze.w > 0.);
    v.color = vec4f(mix(v.color.rgb,cloud.haze.rgb,f),v.color.a);
  }
  v.position = clip + vec4f(2. * offset * clip.w / size,0.,0.);
  return v;
}

@fragment fn paint(v:Vertex) -> @location(0) vec4f {
  let r2 = dot(v.local,v.local);
  var alpha = v.color.a;
  if (v.style.x == 0.) {
    if (r2 > 9.) { discard; }
    alpha *= exp(-.5*r2);
  } else if (v.style.x == 1.) {
    alpha *= 1. - smoothstep(.12,1.,sqrt(r2));
  } else if (v.style.x == 2. || v.style.x==4.) {
    alpha *= exp(-26.*r2) + .12*exp(-4.*r2);
  }
  var rgb = v.color.rgb;
  if(v.style.x==4.){
    rgb+=vec3f(.77,1.14,.96)*exp(-134.*r2);
  }
  if (SRGB_TARGET) {
    rgb = select(rgb/12.92, pow((rgb+.055)/1.055,vec3f(2.4)),rgb>vec3f(.04045));
  }
  // Zero destination attenuation for additive lights, normal over for clouds.
  return vec4f(rgb * alpha, select(alpha,0.,v.style.y > 0.));
}`;function Rn(e,t,r,a,i){const{geometry:s,material:n}=t,{position:u,color:c,velocity:d,traits:h}=s.attributes,{clamp:o,smoothstep:v}=Et,f=new dt,M=r.camera.projectionMatrix.elements[5]*r.height*.5,x=a.elements;for(let l=0,p=0;l<u.count;l++,p+=16){let y=u.getX(l),w=u.getY(l),S=u.getZ(l),P=0;if(e[p+15]=0,i===1){if(P=Nr(n.uniforms.tau.value,h.getX(l)),w+=(d.getY(l)-.5*ha*P)*P,P>=2.37||w<=-.08)continue;y+=d.getX(l)*P,S+=d.getZ(l)*P}const _=-(x[2]*y+x[6]*w+x[10]*S+x[14]);if(_<=0)continue;e[p]=y,e[p+1]=w,e[p+2]=S;let A=1;if(i===1){const g=M*h.getY(l)/Math.max(.5,_),z=d.getX(l),m=d.getY(l)-ha*P,k=d.getZ(l),q=x[0]*z+x[4]*m+x[8]*k+.001,E=x[1]*z+x[5]*m+x[9]*k-.001,R=Math.sqrt(q*q+E*E)||1;e[p+4]=q/R,e[p+5]=E/R,e[p+8]=o(1.45*g,1.14,26);const L=h.getZ(l);A=v(w,-.08,.12)*(.18+.66*Math.min(g,1))*(1-v(P,1.64,2.37)),f.setRGB((.55+1.11*L)*L,(.82+.83*L)*L,(1+.41*L)*L).convertLinearToSRGB()}else if(n.color?f.copy(n.color):f.setRGB(1,1,1),c&&n.vertexColors&&(f.r*=c.getX(l),f.g*=c.getY(l),f.b*=c.getZ(l),c.itemSize===4&&(A=c.getW(l))),(i===2||i===4)&&r.preset?.night){const g=t.userData.quay,z=t.userData.nightLights,m=f.r>f.g*5,k=o(150/_,.54,2.1);e[p+8]=o(r.height*(g?.0085:z?.022:.017)*k,g?2.4:4.2,35),A*=1-v(_,191,325),t.userData.runningLights?e[p+8]=o(r.height*.011*k,3,16):g?(f.setRGB(1.44,.88,.44),A*=.52+.42*Math.sin(l*149.2)**2):m&&(f.setRGB(1.5,.034,.021),A*=z?1.1:.87)}else i===2?(e[p+8]=o(470/Math.max(1,_),2,18),A*=v(-_,-190,-60)):(e[p+8]=(n.size??1)*(n.sizeAttenuation===!1?1:r.height*.5/_),f.convertLinearToSRGB());f.toArray(e,p+12),e[p+15]=A}}function Un(e,t,r,a,i){a.fill(0);for(let s=0;s<i;s++){const n=r[e[s]];a[n&2047]++,a[2048+(n>>>11&2047)]++,a[4096+(n>>>22)]++}for(let s=2047,n=0,u=0,c=0;s>=0;s--){const d=a[s],h=a[2048+s],o=a[4096+s];a[s]=n,a[2048+s]=u,a[4096+s]=c,n+=d,u+=h,c+=o}for(let s=0;s<i;s++){const n=e[s];t[a[r[n]&2047]++]=n}for(let s=0;s<i;s++){const n=t[s];e[a[2048+(r[n]>>>11&2047)]++]=n}for(let s=0;s<i;s++){const n=e[s];t[a[4096+(r[n]>>>22)]++]=n}}function Cn(e,t,r){const a=e.createShaderModule({label:"Gaussian projection",code:En.replace("SRGB_TARGET",String(t.endsWith("-srgb")||xt(t)))}),i={srcFactor:"one",dstFactor:"one-minus-src-alpha"},s=e.createRenderPipeline({label:"Ordered Gaussian clouds and particles",layout:"auto",vertex:{module:a,entryPoint:"quad",buffers:[{arrayStride:8,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"uint32x2"}]}]},fragment:{module:a,entryPoint:"paint",targets:[{format:t,blend:{color:i,alpha:i}}]},primitive:{topology:"triangle-strip"},depthStencil:{format:r,depthWriteEnabled:!1,depthCompare:Ie("less-equal")}}),n=(R,L,C=GPUBufferUsage.STORAGE)=>e.createBuffer({label:R,size:L,usage:C|GPUBufferUsage.COPY_DST}),u=Math.floor(e.limits.maxStorageBufferBindingSize/64),c=new Uint32Array(3*2048),d=new Ee,h=new Ee,o=new dt,v=[],f=[],M={input:0,visible:0,mergedTiles:0,culledTiles:0,sorted:!1,bytes:0};let x=[],l=0,p,y,w,S,P,_,A,g,z;function m(){for(const R of v)R.buffer.destroy();v.length=0,p?.destroy(),y?.destroy(),x=[],l=0}function k(R,L){if(!(R<=l&&L*28<=w.length)){m(),l=R<16384?2**Math.ceil(Math.log2(R)):Math.ceil(R/4096)*4096,w=new Float32Array(Math.max(L,16)*28),y=n("Cloud matrices",w.byteLength),S=new Uint32Array(l),P=new Uint32Array(l),_=new Uint32Array(l),A=new Float32Array(l),g=new Uint32Array(A.buffer),z=new Uint32Array(l*2),p=n("Sorted Gaussian IDs",z.byteLength,GPUBufferUsage.VERTEX);for(let C=0;C<l;C+=u){const U=n("Gaussian records",Math.min(u,l-C)*64),O=e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:y}}]});v.push({buffer:U,group:O})}}}function q(R,L,C){M.bytes+=C*64;for(let U=0;U<C;){const O=L+U,D=O%u,B=Math.min(C-U,u-D);e.queue.writeBuffer(v[Math.floor(O/u)].buffer,D*64,R,U*16,B*16),U+=B}}function E(R,L){M.input=M.mergedTiles=M.culledTiles=M.bytes=0,M.sorted=!1;const{scene:C,camera:U,vp:O,width:D,height:B}=L;if(!C)return;L.world?.splatTiles?.update(L);const F=[];let I=0;if(C.traverseVisible(Q=>{if(!(Q.splatCount||Q.isPoints)||!Q.material.visible||!U.layers.test(Q.layers)||Q.userData.runningLights&&!L.preset?.night||Q.isPoints&&Q.geometry.attributes.seed&&Q.material.uniforms?.power)return;const K=Q.splatCount||Q.geometry.attributes.position?.count;K&&(F.push(Q),M.input+=K,I+=K+(Q.splatCount?Zr(K):0))}),!I){M.visible=0,x=[];return}k(I,F.length);let Z=x.length!==F.length;x.length=F.length;const H=C.fog;H&&o.copy(H.color).convertLinearToSRGB();let Y=0,J=!1;for(let Q=0;Q<F.length;Q++){const K=F[Q],{material:re,geometry:ce}=K,ue=re.uniforms?.gaussians?.value,fe=K.splatCount||ce.attributes.position.count,ge=x[Q],ke=!ue||ge?.texture!==ue||ge.version!==ue.version||ge.start!==Y,Te=ue?0:L.preset?.night&&!K.userData.quay&&re.isShaderMaterial&&re.blending===ar?4:ce.attributes.traits&&ce.attributes.velocity?1:re.isShaderMaterial&&re.blending===ar?2:3;K.updateWorldMatrix(!0,!1),h.multiplyMatrices(O,K.matrixWorld);const ze=Q*28;h.toArray(w,ze),w.set([D,B,re.opacity,+(re.blending===ar)],ze+16),o.toArray(w,ze+20),w.set([H?.density??0,H?.near??0,H?.far??1,Number(!!H&&re.fog),Te],ze+23);const X=ue?.image.data??(ge?.points?.length===fe*16?ge.points:new Float32Array(fe*16));ue||Rn(X,K,L,d.multiplyMatrices(U.matrixWorldInverse,K.matrixWorld),Te);const se=ue?Zr(fe):0;let oe=!ke&&ge.lod;if(ke){const N=ue?.updateRanges;if(ge&&ge.texture===ue&&ge.start===Y&&N?.length)for(const ie of N){const Ue=Math.floor(ie.start/16),Me=Math.min(fe,Math.ceil((ie.start+ie.count)/16));Me>Ue&&q(X.subarray(Ue*16),Y+Ue,Me-Ue)}else q(X,Y,fe),_.fill(Q,Y,Y+fe+se);ue?.clearUpdateRanges?.()}if(se&&(oe||(oe={seen:ge?.texture===ue?-12:0}),!oe.tiles&&++oe.seen>=3&&!J&&(oe.advance??=qn(X,fe),oe.tiles=oe.advance(),J=!0,oe.tiles&&(oe.advance=null,q(oe.tiles.proxies,Y+fe,se),Z=!0)),oe.tiles)){const N=oe.tiles.select(h.elements,D,B,L.economy,re.opacity===1&&re.blending!==ar);Z||=N,M.mergedTiles+=oe.tiles.merged,M.culledTiles+=oe.tiles.culled}const[he,Re,ve,Pe]=[w[ze+3],w[ze+7],w[ze+11],w[ze+15]];Z||=ke||ge.x!==he||ge.y!==Re||ge.z!==ve||ge.w!==Pe,x[Q]={lod:oe,texture:ue,version:ue?.version,points:ue?null:X,rows:X,start:Y,count:fe,x:he,y:Re,z:ve,w:Pe},Y+=fe+se}if(e.queue.writeBuffer(y,0,w,0,F.length*28),Z){M.sorted=!0;let Q=0;for(const{rows:K,start:re,count:ce,x:ue,y:fe,z:ge,w:ke,lod:Te}of x){const ze=Te?.tiles;if(ze&&!ze.full){const X=ze.visibleMask();for(let se=0;se<X.length;se++)for(let oe=X[se];oe;oe&=oe-1){const he=se*32+31-Math.clz32(oe&-oe),Re=he<ce?K:ze.proxies,ve=(he<ce?he:he-ce)*16;if(Re[ve+15]<=0)continue;const Pe=ue*Re[ve]+fe*Re[ve+1]+ge*Re[ve+2]+ke;if(Pe<=0)continue;const N=re+he;A[N]=Pe,S[Q++]=N}continue}for(let X=0,se=0;X<ce;X++,se+=16){if(K[se+15]<=0)continue;const oe=ue*K[se]+fe*K[se+1]+ge*K[se+2]+ke;if(oe<=0)continue;const he=re+X;A[he]=oe,S[Q++]=he}}if(M.visible=Q,M.bytes+=Q*8,Un(S,P,g,c,Q),f.length=0,v.length===1&&Q){f.push({page:0,first:0,count:Q});for(let K=0;K<Q;K++){const re=P[K];z[2*K]=re,z[2*K+1]=_[re]}}else{let K;for(let re=0;re<Q;re++){const ce=P[re],ue=Math.floor(ce/u);K?.page!==ue&&(K={page:ue,first:re,count:0},f.push(K)),K.count++,z[2*re]=ce%u,z[2*re+1]=_[ce]}}Q&&e.queue.writeBuffer(p,0,z,0,Q*2)}if(f.length){R.setPipeline(s),R.setVertexBuffer(0,p);for(const{page:Q,first:K,count:re}of f)R.setBindGroup(0,v[Q].group),R.draw(4,re,0,K)}}return{draw:E,dispose:m,stats:M}}function ns(e=globalThis.location?.search??"",t=globalThis.location?.hash??"",r=""){const a=new URLSearchParams(e),i=new URLSearchParams(t.split("?")[1]??""),s=u=>a.get(u)??i.get(u),n=/quest|phone/.test(r??"");return{on:!0,size:Number(s("shadowsize"))||(n?1024:2048),half:n?45:110,reach:Number(s("shadowfar"))||(n?700:2400),taps:n?1:4,debug:s("shadowdebug")!=null}}const Ca=512;function Dn({sun:e,up:t,eye:r,forward:a,half:i,reach:s,size:n,step:u=64,behind:c=null}){const d=C=>Array.isArray(C)?C:[C.x,C.y,C.z],h=(C,U)=>C[0]*U[0]+C[1]*U[1]+C[2]*U[2],o=C=>{const U=Math.hypot(C[0],C[1],C[2])||1;return[C[0]/U,C[1]/U,C[2]/U]},v=(C,U)=>[C[1]*U[2]-C[2]*U[1],C[2]*U[0]-C[0]*U[2],C[0]*U[1]-C[1]*U[0]];let f=o(d(e).map(C=>Math.round(C*Ca)/Ca));const M=o(d(t));if(h(f,M)<.012)return null;const x=Math.abs(h(f,[0,0,1]))<.9?[0,0,1]:[1,0,0],l=o(v(x,f)),p=v(f,l),y=d(r),w=d(a),S=w.map((C,U)=>C-M[U]*h(w,M)),P=Math.hypot(...S)||1,_=y.map((C,U)=>C+S[U]/P*i*.55),A=2*i/n,g=A*u,z=Math.round(h(_,l)/g)*g,m=Math.round(h(_,p)/g)*g,k=Math.round(h(_,f)/g)*g,q=k+s,E=k-(c??i*1.5),R=q-E;return{matrix:new Ee().set(l[0]/i,l[1]/i,l[2]/i,-z/i,p[0]/i,p[1]/i,p[2]/i,-m/i,-f[0]/R,-f[1]/R,-f[2]/R,q/R,0,0,0,1),texel:A,depthRange:R,key:[z,m,k,i,...f].map(C=>C.toFixed(5)).join(",")}}function Gn(e,t,r=ns()){const a=r.size,i=e.createTexture({label:"Sun shadow map",size:[a,a],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),s=i.createView(),n=e.createSampler({compare:Ie("less"),magFilter:"linear",minFilter:"linear"}),u=e.createBuffer({size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),c=e.createBindGroup({layout:t.shadowLayout,entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:s},{binding:2,resource:n}]}),d=new Float32Array(24),h=new Ee,o=new Ee,v=new xe;let f="",M=-1,x=0;const l={renders:0,frames:0,on:!1,half_m:0,texel_m:0,draws:0,triangles:0};function p(w){f="",d.fill(0),e.queue.writeBuffer(u,0,d),w.shadowGroup=c,l.on=!1}function y(w,S){const{world:P,camera:_,eye:A}=S,g=P?.sky,z=P?.globe;if(l.frames++,!r.on||P.shadows===!1||!z||!g?.sun||S.mirrored)return p(S);const m=z.scale,k=Math.max(0,z.tangent([A.x/m,A.y/m,A.z/m]).h-(z.frame.origin.h??0));if(k>2500)return p(S);const q=Math.min(1e3,Math.max(r.half,k*1.4))*m;_.getWorldDirection(v);const E=Dn({sun:g.sun,up:g.up??[0,1,0],eye:A,forward:v,half:q,reach:r.reach*m,size:a});if(!E)return p(S);if(lr(h.copy(E.matrix)),x++,E.key!==f||P.revision!==M&&x>=20||x>240){f=E.key,M=P.revision,x=0,l.renders++;const L=w.beginRenderPass({label:"Sun shadow map",colorAttachments:[],depthStencilAttachment:{view:s,depthClearValue:or,depthLoadOp:"clear",depthStoreOp:"store"}}),C=t.draw(L,{...S,vp:h,mirrored:!1,shadowCaster:!0},"shadow");l.draws=C.draws,l.triangles=Math.round(C.triangles),L.end()}as(h,S.origin??{x:0,y:0,z:0},o).toArray(d),d[16]=1,d[17]=E.texel*1.2,d[18]=(.06*m/E.depthRange+15e-6)*-1,d[19]=1/a,d[20]=r.taps,d[21]=.82,d[22]=g.mode==="instant"?1:0,d[23]=r.debug?1:0,e.queue.writeBuffer(u,0,d),S.shadowGroup=c,Object.assign(l,{on:!0,half_m:Math.round(q/m),texel_m:+(E.texel/m).toFixed(3)})}return{prepare:y,stats:()=>({...l,size:a,taps:r.taps}),redraw(){f=""},dispose(){i.destroy(),u.destroy()}}}function Ln({device:e,format:t,software:r},a){const i=m=>m(e,t,a);let s,n,u,c,d,h,o,v,f;const M=new Ya,x=new xe,l=new Ee;let p="",y=-1,w=0;const S={passes:0,skipped:0,empty:0,portal:null,mode:"portal"};function P(m,k){const{preset:q,world:E,camera:R,vp:L,width:C,height:U}=k;if(E.rooks?.prepare(R,k.economy,U),k.scene.updateMatrixWorld(!0),k.matricesFresh=!0,k.reflection=k.reflectionVP=null,k.drawWater=!1,!q||q.customSky)return;if(E.rooks&&(s??=i(sn)).prepare(m,k),u??=i(Tn),c??=i(Ra),E.globe&&(f||E.sky?.sun)&&(f??=Gn(e,c,ns(void 0,void 0,E.moglob?.governor?.tier)),f.prepare(m,k),E.shadowStats??=()=>f?.stats(),E.shadowRedraw??=()=>f?.redraw()),k.drawWater=q.water!==!1&&!!E.objects.get("water")?.visible,E.mirrorStats=S,k.economy===!0){o?.destroy(),v?.destroy(),o=v=null;return}if(!k.drawWater||q.skyReflection||S.mode==="off"||!js(Xa()?.tier).planarMirror){S.skipped++;return}const O=r?240:q.resolution??640,D=Math.min(.75,O/Math.max(C,U)),B=Math.max(1,Math.round(C*D)),F=Math.max(1,Math.round(U*D));(!o||o.width!==B||o.height!==F)&&(o?.destroy(),v?.destroy(),o=e.createTexture({size:[B,F],format:t,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),v=e.createTexture({size:[B,F],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),p=""),k.reflection=o,k.reflectionVP=l;const I=L.elements.join(","),Z=r?5:3;if(p===I&&y===E.revision&&++w<Z)return;p=I,y=E.revision,w=0,M.copy(R),R.getWorldDirection(x).add(R.position),x.y=2*q.surface-x.y,M.position.y=2*q.surface-R.position.y,M.up.set(0,-1,0),M.lookAt(x),M.updateMatrixWorld(),l.multiplyMatrices(lr(l.copy(M.projectionMatrix)),M.matrixWorldInverse);const H=S.mode==="full"?null:E.waterAreas?.(k.eye??R.position),Y=H?Js(H,Number(q.surface)||0,L,l,{out:S}):null;if(S.portal=Y?.box??(Y?.empty?"empty":null),Y?.empty){S.empty++;return}S.passes++;const J={...k,width:B,height:F,vp:l,camera:M,eye:M.position,mirrored:!0,cullVP:Y?.vp??null,portal:Y?.visible?Y:null},Q=m.beginRenderPass({colorAttachments:[{view:o.createView(),loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:v.createView(),depthLoadOp:"clear",depthClearValue:or,depthStoreOp:"discard"}});u.sky(Q,J),E.drift&&(n??=i(Ua)).draw(Q,J),c.draw(Q,J),Q.end()}function _(m,k,q=!1){const{world:E,preset:R}=k;R&&!R.customSky&&u.sky(m,k),E.drift&&(n??=i(Ua)).draw(m,k),!E.studio&&k.environment!=="studio"&&(c??=i(Ra),c.draw(m,k,"opaque")),E.rooks&&s?.draw(m),q||A(m,k)}function A(m,k){k.drawWater&&u.water(m,k),d??=i(Fs),d.draw(m,k.world,k)}function g(m,k){c?.draw(m,k,"transparent"),k.environment!=="studio"&&(h??=i(Cn),h.draw(m,k))}function z(){for(const m of[c,d,u,h,n,s,f])m?.dispose();v?.destroy(),o?.destroy()}return{prepare:P,draw:_,drawFields:A,finish:g,dispose:z,mirrorStats:S}}const os="vp:mat4x4f, eye:vec4f, flame:vec4f, beacon:vec4f, accent:vec4f, control:vec4f,",Bn=`
@group(0) @binding(6) var sceneDepth:texture_depth_2d;
fn sceneStop(frag:vec4f,vp:mat4x4f,ro:vec3f,rd:vec3f)->f32{
 let s=textureLoad(sceneDepth,vec2i(frag.xy),0);
 if(s<=0.){return 3.e38;}
 let a=vp*vec4f(ro,1);
 let b=vp*vec4f(rd,0);
 // Reversed Z: depth(t)=(a.z+b.z t)/(a.w+b.w t) meets the stored depth s at t.
 let den=b.z-s*b.w;
 if(abs(den)<1.e-30){return 3.e38;}
 let t=(s*a.w-a.z)/den;
 // A small margin: a hit at the stored depth fails the depth test anyway.
 return select(3.e38,t*1.0002+.00002,t>0.);
}
`,Fn=`
@group(0) @binding(7) var<storage,read_write> tally:array<atomic<u32>>;
var<private> marchSteps:u32;
var<private> tallyAt:u32;
`,ls=(e,t,r)=>`
 let stop=sceneStop(input.clip,vp,${t},${r});
 ${e?"tallyAt=id*8u; atomicAdd(&tally[tallyAt],1u); marchSteps=0u;":""}
 if(start>stop){
   ${e?"atomicAdd(&tally[tallyAt+1u],1u);":""}
   discard;return Fragment();
 }
 end=min(end,stop);`,cs=`
 atomicAdd(&tally[tallyAt+4u],marchSteps);
 if(t<0.){atomicAdd(&tally[tallyAt+2u],1u);}
 else{
   atomicAdd(&tally[tallyAt+3u],1u);
   if(t<stop){atomicAdd(&tally[tallyAt+5u],1u);}
 }`,fs=(e,t=!1)=>`
struct Shape {
  origin:vec4f, rotation:vec4f, dim:vec4f, paint:vec4f, profile:vec4f, tip:vec4f
}
struct Range {
  lower:vec4f, upper:vec4f, info:vec4f, ${e?"basis:mat3x3f, low:vec4f, high:vec4f,":""}
}
@group(0) @binding(0) var<uniform> camera:View;
@group(0) @binding(1) var<storage,read> fields:array<Shape>;
@group(0) @binding(2) var<storage,read> regions:array<Range>;
// Per primitive slot, its rest pose relative to its region's first primitive (field-rest.js recordRest): b, A.
@group(0) @binding(8) var<storage,read> rests:array<vec4f>;
// Instancing (field-fleet.js): one program, many transforms in one draw. Each
// instance has its own actor-space view (vp, eye), its rotation to the
// world (turn, a quaternion) and its light (light.x: the lamps' level). The
// entry points proxyMany/marchMany and quadMany/traceMany read fleet.list;
// draw instance k is region k % lot.x of instance k / lot.x.
struct Pose { vp:mat4x4f, eye:vec4f, turn:vec4f, light:vec4f, ${e?"rays:mat4x4f,":""} }
struct Fleet { lot:vec4u, list:array<Pose> }
@group(0) @binding(5) var<storage,read> fleet:Fleet;
var<private> pose:Pose;
fn spin(q:vec4f,v:vec3f)->vec3f {
  return v + 2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
}
fn unit(p:vec3f)->vec3f {return p*inverseSqrt(max(1e-18,dot(p,p)));}
// A dithered cross-fade of a region (Range lower.w; characters/body.js): w > 0 keeps the share w of the surface
// points, w < 0 the rest after the share -w. The hash is of the point in the actor's frame, so both eyes of a
// headset keep the same points (a screen pattern would differ between the eyes). The cells are about a pixel
// (the footprint at p, rounded up to a power of two so both eyes round alike; 2 mm at least): a fine grain that
// reads as a blend, not the 2 cm blocks of a fixed cell, which showed as speckle on a near person.
fn ditherCut(w:f32,p:vec3f,eye:vec3f)->bool{
 if(w==0. || w>=2.){return false;}
 let cell=exp2(ceil(log2(max(.002,1.5*length(p-eye)*camera.control.y))));
 let h=fract(sin(dot(floor(p/cell),vec3f(12.9898,78.233,37.719)))*43758.5453);
 return select(h>=w,h<-w,w<0.);
}
// The x-ray skin (the anatomy panel, docs/anatomy-panel-20261215.md): a region whose lower.w is 2 + a base
// opacity is drawn as a ghost. A screen-door cut keeps a share of its pixels that grows toward the silhouette
// (fresnel), so the inner parts show through, depth-correct, with no blending pass.
fn ghostCut(w:f32,n:vec3f,v:vec3f,frag:vec2f)->bool{
 if(w<2.){return false;}
 let rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
 let keep=clamp(w-2.+.9*rim,0.,1.);
 // interleaved gradient noise: an even, stable spread of kept pixels on screen
 return fract(52.9829189*fract(dot(frag,vec2f(.06711056,.00583715))))>=keep;
}
fn ghostTint(w:f32,c:vec3f,n:vec3f,v:vec3f)->vec3f{
 if(w<2.){return c;}
 let rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);
 return c*.3+vec3f(.3,.5,.8)*(.3+.7*rim);
}
fn sq(p:vec2f)->f32{return dot(p,p);}
fn edgeOffset(p:vec2f,d:vec2f)->vec2f {
 return p-d*clamp(dot(p,d)/max(dot(d,d),1e-12),0.,1.);
}
fn edge2(p:vec2f,d:vec2f)->f32{return sq(edgeOffset(p,d));}
fn wedge(a:vec2f,b:vec2f)->f32{return a.x*b.y-a.y*b.x;}
fn insidePanel(p:vec2f,b:vec2f,c:vec2f)->bool {
 return p.y>=0. && wedge(c-b,p-b)>=0. && wedge(p,c)>=0. && c.y>.00001;
}
fn sdPanel(p:vec3f,d:vec4f)->f32 {
 let b=vec2f(d.x,0);
 let c=d.yz;
 if(insidePanel(p.xy,b,c)){return abs(p.z)-d.w;}
 let near=min(edge2(p.xy,b),min(edge2(p.xy-b,c-b),edge2(p.xy,c)));
 return sqrt(p.z*p.z+near)-d.w;
}
// Exact capped cone (flat caps) in its axial half-plane: q=(radial,along), half length h, radius ra at -h,
// rb at +h. Returns the signed distance and its gradient in (radial, along): the nearest profile edge.
fn cone2(q:vec2f,h:f32,ra:f32,rb:f32)->vec3f {
 let s=vec2f(rb-ra,2.*h);
 let w=q-vec2f(ra,-h);
 var e=q-vec2f(clamp(q.x,0.,ra),-h);
 let e2=w-s*clamp(dot(w,s)/max(dot(s,s),1e-12),0.,1.);
 let e3=q-vec2f(clamp(q.x,0.,rb),h);
 if(dot(e2,e2)<dot(e,e)){e=e2;}
 if(dot(e3,e3)<dot(e,e)){e=e3;}
 let sg=select(1.,-1.,abs(q.y)<h && wedge(s,w)>0.);
 let l=length(e);
 return vec3f(sg*l,sg*e/max(l,1e-12));
}
fn sd(p:vec3f,m:vec4f,kind:i32)->f32{
 let r=m.xyz;
 if(kind==0){
   let v=p/r;
   let k=length(v);
   return select(-min(r.x,min(r.y,r.z)),k*(k-1.)/max(length(v/r),1e-12),k>.0000001);
 }
 if(kind==3){
  // m.w: the edge radius of a rounded box (profile.x of its record)
  let box=abs(p)-r+vec3f(m.w);
  return length(max(box,vec3f(0)))+min(max(box.x,max(box.y,box.z)),0.)-m.w;
 }
 return length(vec2f(length(p.xz)-r.x,p.y))-r.y;
}
fn curveDistance(f:Shape,p:vec3f)->vec2f {
 let a=vec4f(f.origin.xyz-p,f.profile.x);
 let b=2.*(vec4f(f.rotation.xyz-p,f.profile.y)-a);
 let end=vec4f(f.dim.xyz-p,f.profile.z);
 let c=end-a-b;
 let axis=end.xyz-a.xyz;
 let chord=dot(axis,axis);
 var t=.5;
 if(chord>1e-12){t=clamp(-dot(a.xyz,axis)/chord,0.,1.);}
 else if(dot(b.xyz,b.xyz)<=1e-12 && c.w<0.){t=clamp(-.5*b.w/c.w,0.,1.);}
 var best=vec2f(length(a.xyz)-a.w,0.);
 let last=length(end.xyz)-end.w;
 if(last<best.x){best=vec2f(last,1.);}
 for(var i=0u;i<4u;i++){
   let q=a+t*(b+t*c);
   let v=b+(2.*t)*c;
   let r=length(q.xyz);
   let along=dot(q.xyz,v.xyz);
   if(r-q.w<best.x){best=vec2f(r-q.w,t);}
   let slope=along-r*v.w;
   let curvature=dot(v.xyz,v.xyz)+2.*(dot(q.xyz,c.xyz)-r*c.w)-v.w*along/max(r,1.e-7);
   t=clamp(t-slope/max(curvature,1.e-9),0.,1.);
 }
 return best;
}
// A bell (kind 7, field-program.js): a thin shell of revolution. Its profile, in the axial half-plane
// (radial, along the axis from the apex), is the quadratic from the apex (0,0) through (bulge x margin radius, 0)
// to the margin (margin radius, -apex height), thick by profile.xyz at apex, middle and margin. For a surface of
// revolution the half-plane distance is the 3D distance, so this is the sweep's distance (curveDistance).
fn bellShape(f:Shape)->Shape{
 return Shape(vec4f(0,0,0,5),vec4f(f.dim.z*f.dim.x,0,0,0),vec4f(f.dim.x,-f.dim.y,0,0),f.paint,f.profile,f.tip);
}
fn bellLocal(f:Shape,p:vec3f)->vec3f{return spin(vec4f(-f.rotation.xyz,f.rotation.w),p-f.origin.xyz);}
// A ruffled membrane (a frill: the jellyfish's oral arms, docs/gpu-soft-physics-20261215.md section 13). In the
// panel's frame q (x along a->b, y toward c, z its normal) the slab moves along z by
// D = |A| w sin(pi n x / |b-a|), w the share of the way from the a-b edge to c (A = profile.w > 0) or back
// (A < 0), n = tip.w folds. Returns (D, dD/dx, dD/dy). D is 0 at every corner (x = 0 or |b-a|, or w = 0), so
// panels that share an edge of a strip meet. The local derivative is for shading only.
fn ruffleOf(f:Shape,q:vec3f)->vec3f{
 let A=f.profile.w;
 let n=f.tip.w;
 let L=max(f.dim.x,1e-6);
 let cy=max(f.dim.z,1e-6);
 let u=clamp(q.y/cy,0.,1.);
 let inside=select(0.,1.,q.y>0. && q.y<cy);
 let w=select(1.-u,u,A>0.);
 let dw=select(-1.,1.,A>0.)*inside/cy;
 let k=3.14159265*n/L;
 let s=sin(k*clamp(q.x,0.,L));
 let ds=select(0.,k*cos(k*q.x),q.x>0. && q.x<L);
 let a=abs(A);
 return vec3f(a*w*s,a*w*ds,a*dw*s);
}
// The largest gradient over the whole fold is bounded by |A| max(k,1/cy)
// since sin²+cos²=1. Inverse spectral norm of a shear with that slope.
fn foldScale(f:Shape)->f32{
 let g=abs(f.profile.w)*max(3.14159265*f.tip.w/f.dim.x,1./f.dim.z);
 return 2./(sqrt(4.+g*g)+g);
}
fn sampleShape(f:Shape,p:vec3f)->f32{
 if(f.origin.w==5.){return curveDistance(f,p).x;}
 if(f.origin.w==7.){
   let v=bellLocal(f,p);
   return curveDistance(bellShape(f),vec3f(length(v.xz),v.y,0.)).x;
 }
 let v=p-f.origin.xyz;
 if(f.origin.w==1.){
   // The tangent point on a round cone selects one of its interpolated
   // spheres. Clamp that point to include the two spherical end caps.
   let axis=f.profile.xyz;
   let height=dot(axis,v);
   let radius=length(v-height*axis);
   let u=clamp(height-radius*f.tip.x,f.tip.y,f.tip.z);
   return length(v-u*axis)-(f.tip.w-u*f.profile.w);
 }
 if(f.origin.w==6.){
   let y=dot(f.profile.xyz,v);
   return cone2(vec2f(length(v-y*f.profile.xyz),y),f.dim.y,f.dim.x,f.dim.z).x;
 }
 if(f.origin.w==2.){
   let q=vec3f(dot(v,f.profile.xyz),dot(v,f.rotation.xyz),dot(v,f.tip.xyz));
   if(f.profile.w==0.){return sdPanel(q,vec4f(f.dim.xyz,f.rotation.w));}
   // The enclosing slab is only a lower bound. Its boundary isn't a hit.
   let outer=sdPanel(q,vec4f(f.dim.xyz,f.rotation.w+abs(f.profile.w)));
   let r=ruffleOf(f,q);
   let displaced=sdPanel(vec3f(q.xy,q.z-r.x),vec4f(f.dim.xyz,f.rotation.w));
   return max(outer,displaced*foldScale(f));
 }
 return sd(spin(vec4f(-f.rotation.xyz,f.rotation.w),v),vec4f(f.dim.xyz,f.profile.x),i32(f.origin.w));
}
// Keep the inner ray loop scalar. A smooth union is a negated smooth
// maximum of negated inputs. Subtraction negates only the cutters.
fn regionDistance(info:vec4f,p:vec3f)->f32{
 let first=u32(info.x);
 let isUnion=info.z==1.;
 var d=-1.e30;
 let k=info.w;
 let soften=.25/max(1.e-12,k);
 for(var j=0u;j<u32(info.y);j++){
   let signField=select(1.,-1.,isUnion || (info.z==2. && j>0u));
   let other=sampleShape(fields[first+j],p)*signField;
   let h=max(0.,k-abs(d-other));
   d=max(d,other)+soften*h*h;
 }
 return select(d,-d,isUnion);
}
// Air before the surface (docs/squibb-chamber-20261215.md, section 2): in a cut region (info.z 2) every point
// inside a cutter is air, because the region's distance is at least minus that cutter's (regionDistance: each cut
// is a max, and the smooth blend only adds). So a ray that starts inside a convex cutter (an ellipsoid, or a box
// with sharp edges) can start its march where it leaves it, and again from there while it is inside another one
// (a chamber, then the shaft over it). Exact exits, no surface skipped: the march then finds the wall in a few steps
// in place of creeping along it from the eye. Rounded boxes and other kinds are left to the march.
fn airExit(info:vec4f,ro:vec3f,rd:vec3f,start:f32,limit:f32)->f32{
 if(info.z!=2.){return start;}
 var t=start;
 for(var hop=0u;hop<4u;hop++){
   let p=ro+rd*t;
   var next=t;
   for(var j=1u;j<u32(info.y);j++){
     let f=fields[u32(info.x)+j];
     let kind=f.origin.w;
     if(kind!=0. && !(kind==3. && f.profile.x==0.)){continue;}
     let turn=vec4f(-f.rotation.xyz,f.rotation.w);
     let o=spin(turn,p-f.origin.xyz);
     let d=spin(turn,rd);
     var leave=-1.;
     if(kind==0.){
       let oq=o/f.dim.xyz;
       let dq=d/f.dim.xyz;
       let a=dot(dq,dq);
       let b=dot(oq,dq);
       let c=dot(oq,oq)-1.;
       if(c<0. && a>0.){leave=(-b+sqrt(max(0.,b*b-a*c)))/a;}
     }else if(all(abs(o)<f.dim.xyz)){
       let inv=1./select(d,vec3f(1.e-10),abs(d)<vec3f(1.e-10));
       let far=max((-f.dim.xyz-o)*inv,(f.dim.xyz-o)*inv);
       leave=min(far.x,min(far.y,far.z));
     }
     next=max(next,t+.9995*leave);
   }
   if(next<=t+.0001*(1.+t)){break;}
   t=next;
   if(t>limit){break;}
 }
 return t;
}
fn slab(origin:vec3f,ray:vec3f,low:vec3f,high:vec3f)->vec2f {
 let inv=1./select(ray,vec3f(1.e-10),abs(ray)<vec3f(1.e-10));
 let a=(low-origin)*inv;
 let b=(high-origin)*inv;
 let near=min(a,b);
 let far=max(a,b);
 return vec2f(max(near.x,max(near.y,near.z)),min(far.x,min(far.y,far.z)));
}
${Bn}
${t?Fn:""}
// Character hair displacement (env 4, finish 9 'hair'; docs/crumble-c-anatomy-20261215.md). The hair's
// pattern functions (m_turing, m_locks, m_hairWarp) and its look are in the material library (materials.js).
// The pattern lives in the rest frame of the region's first primitive (skinFrame: each part's point carried
// back to the rest pose), so it moves with the skin of every limb segment. Turing pattern: near the
// onset of a Turing instability the pattern is dominated by modes on the
// critical wavenumber k_c (amplitude equations), so a sum of plane waves with
// |k| = k_c in fixed directions makes labyrinth stripes; k_c = 7 rad/m (stripe
// period .9 m) is a Gray-Scott run's dominant wavenumber, rescaled
// (scripts/fields/turing-kc.mjs). A value-noise
// warp swirls it (value noise, slope <= 1.5 per cell and axis at .3 cells/m:
// Jacobian norm <= 1.35); Perlin gradient noise turns the hair's direction
// (shading only). Displacement, inward only, near the eye only:
// h = HAIR_DEPTH*(.5-.5*T), T = clamp(1.6*mean of 6 cosines), so
// |grad T| <= 1.6*k_c*(1+1.35) = 26.3/m, so |grad h_T| <= .035*.5*26.3 = .461;
// the locks (value noise stretched along the bone, about .14 m across and .7 m along:
// |grad| <= 1.5*sqrt(2*7^2+1.4^2) = 15.0/m) at LOCK_DEPTH .04 add .6;
// with the locks the bound is 1 + 1.061 <= 2.07, and the step
// (d+h)/2.07 cannot cross the surface (the argument of step_keeps_sign in
// lean/March.lean with L = 2.07; an argument, not a Lean proof). Outside
// the shell (d >= HAIR_SHELL) the plain d is a safe step. A change to m_turing, m_locks or
// these depths in the material library changes this bound: check it.
var<private> regionInfo:vec4f;
const HAIR_SHELL=.12;
const HAIR_L=2.07;
// The surface finishes and their lighting, compiled from the material library (materials.js, material-ir.js;
// docs/sdf-materials-20261215.md): the same source is compiled to GLSL for the WebGL2 stage.
${Ts("wgsl")}
// The material library's extern: 1 minus the field's occlusion along n (two probes of the region's distance).
fn m_occlusion(p:vec3f,n:vec3f)->f32{
 var cavity=1.;
 for(var k=0u;k<2u;k++){
   let reach=.7+1.1*f32(k);
   cavity-=.42*max(0.,reach-regionDistance(regionInfo,p+n*reach))/reach;
 }
 return cavity;
}
// The library's extern thickness(p, d): the path from p along d inside the region until it leaves (at most .6):
// steps of the region's distance, at least 6 mm, at most 10. Gel finishes take their opacity from it.
fn m_thickness(p:vec3f,d:vec3f)->f32{
 var s=.004;
 for(var k=0u;k<10u;k++){
   let e=regionDistance(regionInfo,p+d*s);
   if(e>=0.){break;}
   s+=max(-e,.006);
   if(s>.6){break;}
 }
 return min(s,.6);
}
// A first primitive with a frame: an ellipsoid, taper, box, torus, capped cone or bell (rotations are
// isometries, so the hair bound below does not change).
fn framed(f:Shape)->bool{return f.origin.w==0. || f.origin.w==1. || f.origin.w==3. || f.origin.w==4. || f.origin.w==6. || f.origin.w==7.;}
fn qmul(a:vec4f,b:vec4f)->vec4f{return vec4f(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
// The pattern's frame at p (docs/sdf-materials-20261215.md section 8; field-rest.js, the WebGL2 twin). Each
// rigid part carries p back to the rest pose (the document's channels): r = Rr (conj(R) (p - o)) + or, R and o
// its frame now, Rr and or at rest (rests: or and a carrier flag, Rr); turn R conj(Rr) from the rest pose to now.
// A smooth union mixes the parts' with a quarter of their join (FRAME_K, in surfaceAt's loop); soft parts (flag 0: muscle bellies, fat)
// lag their bones and do not carry the frame. rest: r (the actor's rest pose); q: r in the rest frame of the
// region's first primitive (a one-primitive region: its own frame, as before); turn: from q's frame to now;
// bend: from the rest pose to now (a direction fixed to the body).
struct Frame { rest:vec3f, q:vec3f, turn:vec4f, bend:vec4f }
fn primFrame(slot:u32,p:vec3f)->Frame{
 let f=fields[slot];
 let on=framed(f);
 let R=select(vec4f(0,0,0,1),f.rotation,on);
 let o=select(vec3f(0),f.origin.xyz,on);
 let Rr=rests[2u*slot+1u];
 let bend=qmul(R,vec4f(-Rr.xyz,Rr.w));
 return Frame(spin(Rr,spin(vec4f(-R.xyz,R.w),p-o))+rests[2u*slot].xyz,vec3f(0),bend,bend);
}
// One part's turn in the smooth-union mix of the frame: a running smooth minimum a over the carriers (the join
// weight of surfaceAt); returns the new a. fr holds the mix so far.
fn mixFrame(fr:ptr<function,Frame>,a:f32,b:f32,slot:u32,p:vec3f,k:f32)->f32{
 let delta=a-b;
 let w=select(select(0.,1.,delta>0.),clamp(.5+.5*delta/max(k,1.e-12),0.,1.),k>0.);
 if(w>0.){
   let o=primFrame(slot,p);
   (*fr).rest=mix((*fr).rest,o.rest,w);
   (*fr).turn=mix((*fr).turn,select(o.turn,-o.turn,dot((*fr).turn,o.turn)<0.),w);
 }
 let h=max(0.,k-abs(delta));
 return min(a,b)-.25*h*h/max(1.e-12,k);
}
// From the mixed rest point and turn to q (the first primitive's rest frame), turn and bend.
fn finishFrame(first:u32,f:Frame)->Frame{
 var fr=f;
 fr.turn=normalize(fr.turn);
 let R0=rests[2u*first+1u];
 fr.q=spin(vec4f(-R0.xyz,R0.w),fr.rest-rests[2u*first].xyz);
 fr.bend=fr.turn;
 fr.turn=qmul(fr.turn,R0);
 return fr;
}
// The pattern's frame at the shaded point, mixed in surfaceAt's loop from the distances it has already (no second
// pass over the parts; field-rest.js hairFrameAt is the WebGL2 twin); shade reads it.
var<private> skinFrame:Frame;
// The frame mixes over a quarter of the geometric join (field-rest.js FRAME_K): fewer parts to carry per pixel.
const FRAME_K=.25;
// The hair's relief at q (the point in the pattern's frame): the distance d made deeper by the pattern, divided by
// the bound. The body's height scales the pattern (the hair finish's k = 12.7 m / height): depth x 1/k, frequency
// x k, so the slope and the bound HAIR_L do not change.
fn hairRelief(d:f32,q:vec3f,fur:f32,size:f32)->f32{
 let t=clamp(m_turing(q/size).w,-1.,1.);
 return (d+fur*size*(m_HAIR_DEPTH*(.5-.5*t)+m_LOCK_DEPTH*(1.-m_locks(q/size))))/HAIR_L;
}
// In unit-sphere space, the two roots straddle the closest point on the
// line. Rebase at the clipped entry to keep the dot products local. Unlike
// a discriminant at the eye this doesn't subtract squared camera distances.
fn ellipsoidHit(f:Shape,origin:vec3f,ray:vec3f,start:f32,limit:f32)->f32{
 let turn=vec4f(-f.rotation.xyz,f.rotation.w);
 let p=spin(turn,(origin-f.origin.xyz)+ray*start)/f.dim.xyz;
 let d=spin(turn,ray)/f.dim.xyz;
 let a=dot(d,d);
 let t=-dot(p,d)/a;
 let closest=p+t*d;
 let h2=1.-dot(closest,closest);
 if(h2<0.){return -1.;}
 let h=sqrt(h2/a);
 let hit=select(t+h,t-h,t>=h);
 return select(-1.,start+hit,hit>=0. && hit<=limit-start);
}
// Negative distance signals a miss. Return before running surface and
// lighting code, including on implementations that demote a discard to
// a helper invocation. Preserve each pass's existing step budget.
fn traceInterval(info:vec4f,origin:vec3f,ray:vec3f,start:f32,limit:f32)->f32{
 if(start>limit){return -1.;}
 let eps=clamp(start*camera.control.y,.00021,select(.004,.009,camera.eye.w>0.));
 var t=start;
 let fur=select(0.,camera.beacon.w,camera.control.x==4.);
 let size=select(1.,camera.control.w/12.7,camera.control.w>0.);
 let first=u32(info.x);
 if(info.y==1. && fur==0. && fields[first].origin.w==0.){
   return ellipsoidHit(fields[first],origin,ray,start,limit);
 }
 let R0=rests[2u*first+1u];
 for(var step=0u;step<${e?76:78}u;step++){
   ${t?"marchSteps+=1u;":""}
   let p=origin+ray*t;
   var d=regionDistance(info,p);
   // The relief's pattern point: the first part's own rest frame (one primitive, no mix; a rotation, so the bound
   // HAIR_L holds). The mixed frame of the shading (skinFrame) cost 14% of the fields pass here (SwiftShader,
   // docs/sdf-materials-20261215.md section 8); the relief only moves the hit point by a few millimetres to 7 cm.
   if(fur>0. && d<HAIR_SHELL*size){
     d=hairRelief(d,spin(vec4f(-R0.xyz,R0.w),primFrame(first,p).rest-rests[2u*first].xyz),fur,size);
   }
   d=abs(d);
   if(d<=eps){return t;}
   t+=.96*d;
   if(t>limit+.001){break;}
 }
 return -1.;
}
// Surface work only. A stamp carries its distance, analytic derivative
// and pigment in one traversal. A smooth join mixes both derivatives and
// pigments with the same polynomial weight. Carry the winning material ID
// and evaluate paint once, including each Bezier ramp.
struct Stamp { grad:vec3f, distance:f32, paint:vec4f, finish:f32, along:f32 }
fn panelOffset(p:vec3f,d:vec3f)->vec3f {
 let b=vec2f(d.x,0);
 let c=d.yz;
 if(insidePanel(p.xy,b,c)){return vec3f(0,0,p.z);}
 let ab=edgeOffset(p.xy,b);
 let bc=edgeOffset(p.xy-b,c-b);
 let ac=edgeOffset(p.xy,c);
 let side=select(ab,bc,sq(ab)>sq(bc));
 return vec3f(select(side,ac,sq(side)>sq(ac)),p.z);
}
fn stamp(f:Shape,p:vec3f)->Stamp {
 let v=p-f.origin.xyz;
 let kind=i32(f.origin.w);
 if(kind==7){
   // the bell: the normal in the half-plane (from the profile's nearest point), turned round the axis
   let l=bellLocal(f,p);
   let r=length(l.xz);
   let q=vec3f(r,l.y,0.);
   let s=bellShape(f);
   let hit=curveDistance(s,q);
   let on=mix(mix(s.origin.xyz,s.rotation.xyz,hit.y),mix(s.rotation.xyz,s.dim.xyz,hit.y),hit.y);
   let n2=unit(q-on);
   let around=select(vec2f(1.,0.),l.xz/max(r,1e-9),r>1e-9);
   return Stamp(spin(f.rotation,vec3f(n2.x*around.x,n2.y,n2.x*around.y)),hit.x,f.paint,f.dim.w,hit.y);
 }
 if(kind==5){
   // At the minimizing station the envelope normal is radial.
   let hit=curveDistance(f,p);
   let ab=mix(f.origin.xyz,f.rotation.xyz,hit.y);
   let bc=mix(f.rotation.xyz,f.dim.xyz,hit.y);
   let color=mix(f.paint.rgb,f.tip.rgb,hit.y);
   return Stamp(unit(p-mix(ab,bc,hit.y)),hit.x,vec4f(color,f.paint.w),f.dim.w,hit.y);
 }
 if(kind==2){
   let axes=mat3x3f(f.profile.xyz,f.rotation.xyz,f.tip.xyz);
   let dims=f.dim.xyz;
   let q=v*axes;
   if(f.profile.w==0.){
     let r=panelOffset(q,dims);
     return Stamp(axes*unit(r),length(r)-f.rotation.w,f.paint,f.dim.w,0.);
   }
   // a ruffle: the slab's normal at the displaced point, through the displacement's Jacobian
   let D=ruffleOf(f,q);
   let r=panelOffset(vec3f(q.xy,q.z-D.x),dims);
   let g=unit(r);
   let scale=foldScale(f);
   let displaced=(length(r)-f.rotation.w)*scale;
   let base=panelOffset(q,dims);
   let outer=length(base)-f.rotation.w-abs(f.profile.w);
   if(outer>displaced){return Stamp(axes*unit(base),outer,f.paint,f.dim.w,0.);}
   let grad=vec3f(g.x-g.z*D.y,g.y-g.z*D.z,g.z)*scale;
   return Stamp(axes*grad,displaced,f.paint,f.dim.w,0.);
 }
 if(kind==6){
   let axis=f.profile.xyz;
   let y=dot(axis,v);
   let radial=v-y*axis;
   let x=length(radial);
   let c=cone2(vec2f(x,y),f.dim.y,f.dim.x,f.dim.z);
   // on the axis any perpendicular will do: the radial gradient is zero there or the caps decide
   let out=select(spin(f.rotation,vec3f(1.,0.,0.)),radial/max(x,1e-12),x>1e-9);
   return Stamp(unit(c.y*out+c.z*axis),c.x,f.paint,f.dim.w,0.);
 }
 if(kind==1){
   let axis=f.profile.xyz;
   let h=dot(axis,v);
   let u=clamp(h-length(v-h*axis)*f.tip.x,f.tip.y,f.tip.z);
   let radius=f.tip.w-u*f.profile.w;
   let toSkin=v-u*axis;
   return Stamp(unit(toSkin),length(toSkin)-radius,f.paint,f.dim.w,0.);
 }
 let q=spin(vec4f(-f.rotation.xyz,f.rotation.w),v);
 let dim=f.dim.xyz;
 var grad=vec3f(0.);
 var d=0.;
 if(kind==0) {
   // Differentiate the ellipsoid estimator away from the zero set too.
   let t=q/dim;
   let k=length(t);
   let h=t/dim;
   let mag=max(length(h),1.e-12);
   d=select(-min(dim.x,min(dim.y,dim.z)),k*(k-1.)/mag,k>.0000001);
   grad=h*((2.-1./max(k,1.e-7))/mag)-d*h/(mag*mag*dim*dim);
 }else if(kind==3){
   let a=abs(q)-dim+vec3f(f.profile.x);
   let outer=max(a,vec3f(0));
   let inner=max(a.x,max(a.y,a.z));
   grad=sign(q)*select(vec3f(a==vec3f(inner)),unit(outer),inner>0.);
   d=length(outer)+min(0.,inner)-f.profile.x;
 }else{
   let radial=q.xz*(1.-dim.x/max(length(q.xz),1.e-8));
   let tube=vec3f(radial.x,q.y,radial.y);
   d=length(tube)-dim.y;
   grad=unit(tube);
 }
 return Stamp(spin(f.rotation,grad),d,f.paint,f.dim.w,0.);
}
fn surfaceAt(info:vec4f,p:vec3f)->Stamp {
 let first=u32(info.x);
 var result=Stamp();
 var fr=primFrame(first,p);
 var fa=0.;
 var have=false;
 let mixing=info.y>1. && info.z==1.;
 for(var j=0u;j<u32(info.y);j++){
   let other=stamp(fields[first+j],p);
   if(mixing && rests[2u*(first+j)].w>=.5){
     if(!have){fr=primFrame(first+j,p);fa=other.distance;have=true;}
     else{fa=mixFrame(&fr,fa,other.distance,first+j,p,FRAME_K*info.w);}
   }
   if(j==0u){result=other;continue;}
   let isUnion=info.z==1.;
   let a=result.distance;
   let b=select(other.distance,-other.distance,info.z==2.);
   let delta=select(b-a,a-b,isUnion);
   let k=info.w;
   let w=select(select(0.,1.,delta>0.),clamp(.5+.5*delta/max(k,1.e-12),0.,1.),k>0.);
   result.grad=mix(result.grad,select(other.grad,-other.grad,info.z==2.),w);
   if(isUnion){
     result.finish=select(result.finish,other.finish,b<a);
     result.paint=mix(result.paint,other.paint,w);
     result.along=mix(result.along,other.along,w);
   }
   let h=max(0.,k-abs(delta));
   let blend=.25*h*h/max(1.e-12,k);
   result.distance=select(max(a,b)+blend,min(a,b)-blend,isUnion);
 }
 skinFrame=finishFrame(first,fr);
 return result;
}
// A surface point to its colour: the finish and the lighting model come from the material library
// (m_surfaceColor); this adapter only gathers what the field knows (Ctx) and the view's light (Light).
// Env 5 (hard surfaces, field-fleet.js) shades in the world frame: normals and the view turn by pose.turn.
// t is the hit distance along this actor's unit ray. A fleet stores its eyes
// in individual poses. The shared camera.eye.xyz may belong to another actor.
fn shade(f:Stamp,p:vec3f,loc:vec3f,normal:vec3f,view:vec3f,t:f32)->vec4f{
 let env=camera.control.x;
 let hard=env==5.;
 let ng=select(normal,spin(pose.turn,normal),hard);
 let v=select(view,spin(pose.turn,view),hard);
 let fr=skinFrame;
 let c=Ctx(p,loc,fr.q,fr.turn,v,ng,unit(camera.beacon.xyz),
   select(0.,camera.beacon.w,env==4.),t*camera.control.y,camera.control.w,pose.light.y,env,f.along,fr.rest,fr.bend);
 return m_surfaceColor(c,f.paint,f.finish,Light(camera.flame,camera.beacon,camera.accent,camera.control,pose.light.x));
}
// The fragment of a surface: the material's premultiplied colour (field pipelines blend one, one minus source
// alpha: an opaque finish replaces). Env 7, a body in water (field-water.js: camera.flame is the water's
// extinction per metre and its surface's height in the actor's frame): seen from above the water, the light
// from a point under the surface crosses lw metres of water, so colour and opacity fall by exp(-sigma lw) and
// the water drawn before the fields shows in their place. Such a fragment's depth is moved to just in front of
// the water's surface (the water wrote its depth), ordered by lw, so parts under water still hide each other.
// The water is drawn before the fields and after the depth copy their march stops at (gpu-world.js drawFields).
fn surfaceFragment(color:vec4f,p:vec3f,ro:vec3f,rd:vec3f,t:f32,vp:mat4x4f)->Fragment{
 let clip=vp*vec4f(p,1);
 var depth=clip.z/clip.w;
 var rgb=sceneOut(color.rgb);
 var a=color.a;
 let surf=camera.flame.w;
 if(camera.control.x==7. && ro.y>surf && p.y<surf && rd.y<0.){
   let ts=(surf-ro.y)/rd.y;
   let lw=max(0.,t-ts);
   // and only the share the surface lets through (Schlick, water 0.02 at normal incidence): at a grazing look the
   // reflection the water drew keeps most of the pixel
   let through=1.-(.02+.98*pow(1.-min(1.,-rd.y/length(rd)),5.));
   let tw=exp(-camera.flame.xyz*lw)*through;
   rgb*=tw;
   a*=dot(tw,vec3f(1./3.));
   let tq=max(.001,ts-(.02+.002*ts)-(.01+.001*ts)/(1.+lw));
   let cq=vp*vec4f(ro+rd*tq,1);
   depth=cq.z/cq.w;
 }
 // seen from under the water, a part above the surface: just in front of the surface's underside (the finish's
 // underwater fog takes the water between; the surface's own refraction is left out)
 if(camera.control.x==7. && ro.y<surf && p.y>surf && rd.y>0.){
   let ts=(surf-ro.y)/rd.y;
   let tq=max(.001,ts-(.02+.002*ts)-(.01+.001*ts)/(1.+t-ts));
   let cq=vp*vec4f(ro+rd*tq,1);
   depth=cq.z/cq.w;
 }
 if(a<.004){discard;}
 return Fragment(vec4f(rgb,a),depth);
}
struct Fragment {
 @location(0) color:vec4f,
 @builtin(frag_depth) depth:f32,
}
`,us=(e=!1,t=!1)=>lt(t)+`
struct View { ${os} }
${fs(!1,e)}
struct Box {
  frame:mat4x4f, low:vec4f, high:vec4f
}
@group(0) @binding(3) var<storage,read> boxes:array<Box>;
@group(0) @binding(4) var<storage,read_write> generated:array<Box>;

fn area(size:vec3f)->f32 {return dot(size,size.yzx);}
// The hull of the endpoint balls contains a taper, membrane or quadratic
// sweep. Bound these hulls in the first stroke's frame once per changed
// region. Use the aligned box whenever its mean projection is smaller.
fn strokeBounds(info:vec4f,basis:mat3x3f)->mat2x3f {
 var low=vec3f(1.e30);
 var high=-low;
 var expansion=0.;
 for(var j=0u;j<u32(info.y);j++){
   let f=fields[u32(info.x)+j];
   let kind=i32(f.origin.w);
   if(kind==1 || kind==6){
     let center=f.origin.xyz*basis;
     let axis=(f.profile.xyz*f.dim.y)*basis;
     let a=center-axis;
     let b=center+axis;
     low=min(low,min(a-f.dim.x,b-f.dim.z));
     high=max(high,max(a+f.dim.x,b+f.dim.z));
   }else if(kind==2 || kind==5){
     let r=select(vec3f(f.rotation.w+abs(f.profile.w)),f.profile.xyz,kind==5);
     let a=f.origin.xyz*basis;
     var b=f.rotation.xyz*basis;
     var c=f.dim.xyz*basis;
     if(kind==2){
       b=a+(f.profile.xyz*f.dim.x)*basis;
       c=a+(f.profile.xyz*f.dim.y+f.rotation.xyz*f.dim.z)*basis;
     }
     low=min(low,min(a-r.x,min(b-r.y,c-r.z)));
     high=max(high,max(a+r.x,max(b+r.y,c+r.z)));
   }else{
     // No endpoint hull available. Keep the actor-aligned bounds.
     return mat2x3f(vec3f(0),vec3f(0));
   }
   if(j>0u){expansion+=.25*(1.-expansion)*(1.-expansion);}
 }
 // Match groupBounds, plus the maximum ray tolerance, including Lite.
 let margin=.011+expansion*info.w;
 return mat2x3f(low-margin,high+margin);
}
@compute @workgroup_size(64)
fn prepare(@builtin(global_invocation_id) thread:vec3u){
 let id=thread.x;
 if(id>=arrayLength(&regions)){return;}
 let range=regions[id];
 let f=fields[u32(range.info.x)];
 let kind=i32(f.origin.w);
 let d=f.dim.xyz;
 var x=vec3f(1,0,0);
 var y=vec3f(0,1,0);
 var z=vec3f(0,0,1);
 var center=vec3f(0);
 var low=range.lower.xyz;
 var high=range.upper.xyz;
 if(range.info.y==1. && kind!=5){
   center=f.origin.xyz;
   if(kind==2){
     x=f.profile.xyz;
     y=f.rotation.xyz;
     z=f.tip.xyz;
     let radius=f.rotation.w+abs(f.profile.w);
     low=vec3f(min(0.,d.y),0.,0.)-vec3f(radius+.001);
     high=vec3f(max(d.x,d.y),d.z,0.)+vec3f(radius+.001);
   } else {
     x=spin(f.rotation,x);y=spin(f.rotation,y);z=spin(f.rotation,z);
     var halfSize=d;
     if(kind==1 || kind==6){let r=max(d.x,d.z);halfSize=vec3f(r,d.y+r,r);}
     if(kind==4){halfSize=vec3f(d.x+d.y,d.y,d.x+d.y);}
     high=halfSize+vec3f(.001);
     low=-high;
     if(kind==7){
       // a bell: from the apex down to the margin, as wide as its bulge
       let rr=max(f.profile.x,max(f.profile.y,f.profile.z));
       let wide=d.x*max(1.,d.z)+rr+.001;
       high=vec3f(wide,rr+.001,wide);
       low=vec3f(-wide,-d.y-rr-.001,-wide);
     }
   }
 }else if(kind==1 || kind==2 || kind==6){
   var basis=mat3x3f();
   if(kind!=2){basis=mat3x3f(spin(f.rotation,x),spin(f.rotation,y),spin(f.rotation,z));}
   else{basis=mat3x3f(f.profile.xyz,f.rotation.xyz,f.tip.xyz);}
   let span=strokeBounds(range.info,basis);
   let projectedArea=area(span[1]-span[0]);
   if(projectedArea>0. && projectedArea<area(high-low)){
     low=span[0];high=span[1];
     x=basis[0];y=basis[1];z=basis[2];
   }
 }
 generated[id]=Box(mat4x4f(vec4f(x,0),vec4f(y,0),vec4f(z,0),vec4f(center,1)),vec4f(low,0),vec4f(high,0));
}
struct Raster {
 @builtin(position) clip:vec4f, @location(0) surface:vec3f,
 @location(1) @interpolate(flat) eye:vec3f,
 @location(2) @interpolate(flat) id:u32,
}
const corners=array<u32,36>(
 0,2,3,0,3,1, 4,5,7,4,7,6, 0,1,5,0,5,4,
 2,6,7,2,7,3, 0,4,6,0,6,2, 1,3,7,1,7,5);
// vp, ro: the actor's view and eye (the camera's, or one fleet instance's).
fn proxyAt(vi:u32,id:u32,slot:u32,vp:mat4x4f,ro:vec3f)->Raster{
 let b=boxes[id];
 let j=corners[vi];
 let p=mix(b.low.xyz,b.high.xyz,vec3f(f32(j&1u),f32((j>>1u)&1u),f32(j>>2u)));
 let eye=transpose(mat3x3f(b.frame[0].xyz,b.frame[1].xyz,b.frame[2].xyz))*(ro-b.frame[3].xyz);
 return Raster(vp*b.frame*vec4f(p,1),p,eye,slot);
}
@vertex fn proxy(@builtin(vertex_index) vi:u32,@builtin(instance_index) id:u32)->Raster{
 return proxyAt(vi,id,id,camera.vp,camera.eye.xyz);
}
@vertex fn proxyMany(@builtin(vertex_index) vi:u32,@builtin(instance_index) k:u32)->Raster{
 let one=fleet.list[k/fleet.lot.x];
 return proxyAt(vi,k%fleet.lot.x,k,one.vp,one.eye.xyz);
}
@fragment fn march(input:Raster)->Fragment{
 return marchAt(input,input.id,camera.vp,camera.eye.xyz);
}
@fragment fn marchMany(input:Raster)->Fragment{
 pose=fleet.list[input.id/fleet.lot.x];
 return marchAt(input,input.id%fleet.lot.x,pose.vp,pose.eye.xyz);
}
fn marchAt(input:Raster,id:u32,vp:mat4x4f,ro:vec3f)->Fragment{
 let box=boxes[id];
 let range=regions[id];
 let info=range.info;
 let origin=input.eye;
 let ray=input.surface-origin;
 var end=length(ray);
 let localRay=ray/end;
 let inv=1./select(localRay,vec3f(1.e-10),abs(localRay)<vec3f(1.e-10));
 let near=min((box.low.xyz-origin)*inv,(box.high.xyz-origin)*inv);
 var start=max(.001,max(near.x,max(near.y,near.z)));
 // Transform the ray once. A compound may project a narrower interval
 // in either frame, so clip against both before entering the loop.
 let rd=(box.frame*vec4f(localRay,0)).xyz;
 if(info.y>1.){
   let bounds=slab(ro,rd,range.lower.xyz,range.upper.xyz);
   start=max(start,bounds.x);
   end=min(end,bounds.y);
 }
 ${ls(e,"ro","rd")}
 start=airExit(info,ro,rd,start,end);
 let t=traceInterval(info,ro,rd,start,end);
 ${e?cs:""}
 if(t<0.){discard;return Fragment();}
 let p=ro+t*rd;
 let clip=vp*vec4f(p,1);
 if(clip.z<=0. || clip.z>clip.w || ditherCut(range.lower.w,p,ro)){discard;return Fragment();}
 let skin=surfaceAt(info,p);
 regionInfo=info;
 let n=unit(skin.grad);
 let eye=-rd;
 let nor=select(-n,n,dot(n,eye)>0.);
 if(ghostCut(range.lower.w,nor,eye,input.clip.xy)){discard;return Fragment();}
 let shaded=shade(skin,p,select(p,origin+localRay*t,info.y==1.),nor,eye,t);
 return surfaceFragment(vec4f(ghostTint(range.lower.w,shaded.rgb,nor,eye),shaded.a),p,ro,rd,t,vp);
}
`,ds=(e=!1,t=!1)=>lt(t)+`
struct View { ${os} rays:mat4x4f, }
${fs(!0,e)}
struct Tile {
 @builtin(position) clip:vec4f,
 @location(0) ray:vec3f,
 @location(1) @interpolate(flat) id:u32,
}
fn projected(origin:vec4f,size:vec4f)->vec4f {
 // Conservative projected interval, including bounds spanning the eye.
 // The ray/box intersection below rejects any extra fragments.
 let w0=max(1.e-7,origin.w-size.w);
 let w1=max(w0,origin.w+size.w);
 let a=origin.xy-size.xy;
 let b=origin.xy+size.xy;
 let lo=max(vec2f(-1),min(a/w0,a/w1));
 let hi=min(vec2f(1),max(b/w0,b/w1));
 return vec4f(lo,hi);
}
// vp, rays: the actor's view and its ray matrix (the camera's, or one fleet instance's).
fn quadAt(vi:u32,id:u32,slot:u32,vp:mat4x4f,rays:mat4x4f)->Tile {
 let r=regions[id];
 let m=vp;
 let origin=m*vec4f(r.basis*(.5*(r.lower.xyz+r.upper.xyz)),1);
 let extent=.5*(r.upper.xyz-r.lower.xyz);
 let size=abs(m*vec4f(r.basis[0],0))*extent.x
         +abs(m*vec4f(r.basis[1],0))*extent.y
         +abs(m*vec4f(r.basis[2],0))*extent.z;
 // A rotated box can project wider than the original on an oblique
 // view. Clip to both bounds so no angle launches extra rays.
 let rotated=projected(origin,size);
 let halfSize=.5*(r.high.xyz-r.low.xyz);
 let bounds=projected(m*vec4f(.5*(r.high.xyz+r.low.xyz),1),
     abs(m[0])*halfSize.x+abs(m[1])*halfSize.y+abs(m[2])*halfSize.z);
 let lo=max(rotated.xy,bounds.xy);
 let hi=max(lo,min(rotated.zw,bounds.zw));
 let ndc=mix(lo,hi,vec2f(f32(vi&1u),f32(vi>>1u)));
 // Rays start on the near plane (NEAR_Z, depth.js); frag_depth sets the depth.
 return Tile(vec4f(ndc,0,1),(rays*vec4f(ndc,${qs},1)).xyz,slot);
}
@vertex fn quad(@builtin(vertex_index) vi:u32,@builtin(instance_index) id:u32)->Tile {
 return quadAt(vi,id,id,camera.vp,camera.rays);
}
@vertex fn quadMany(@builtin(vertex_index) vi:u32,@builtin(instance_index) k:u32)->Tile {
 let one=fleet.list[k/fleet.lot.x];
 return quadAt(vi,k%fleet.lot.x,k,one.vp,one.rays);
}
@fragment fn trace(input:Tile)->Fragment {
 return traceAt(input,input.id,camera.vp,camera.eye.xyz);
}
@fragment fn traceMany(input:Tile)->Fragment {
 pose=fleet.list[input.id/fleet.lot.x];
 return traceAt(input,input.id%fleet.lot.x,pose.vp,pose.eye.xyz);
}
fn traceAt(input:Tile,id:u32,vp:mat4x4f,origin:vec3f)->Fragment {
 let block=regions[id];
 let info=block.info;
 let ray=unit(input.ray);
 let rotated=slab(origin*block.basis,ray*block.basis,block.lower.xyz,block.upper.xyz);
 let bounds=slab(origin,ray,block.low.xyz,block.high.xyz);
 var start=max(.00001,max(rotated.x,bounds.x));
 var end=min(rotated.y,bounds.y);
 ${ls(e,"origin","ray")}
 start=airExit(info,origin,ray,start,end);
 let t=traceInterval(info,origin,ray,start,end);
 ${e?cs:""}
 if(t<0.){discard;return Fragment();}
 let p=origin+ray*t;
 let clip=vp*vec4f(p,1);
 if(clip.z<=0. || clip.z>clip.w || ditherCut(block.lower.w,p,origin)){discard;return Fragment();}
 let skin=surfaceAt(info,p);
 regionInfo=info;
 let normal=unit(skin.grad);
 let facing=select(normal,-normal,dot(normal,ray)>0.);
 if(ghostCut(block.lower.w,facing,-ray,input.clip.xy)){discard;return Fragment();}
 var local=p;
 let f=fields[u32(info.x)];
 if(info.y==1. && f.origin.w!=5.){
   local=spin(vec4f(-f.rotation.xyz,f.rotation.w),p-f.origin.xyz);
   if(f.origin.w==2.){
     let delta=p-f.origin.xyz;
     local=vec3f(dot(delta,f.profile.xyz),dot(delta,f.rotation.xyz),dot(delta,f.tip.xyz));
   }
 }
 let shaded=shade(skin,p,local,facing,-ray,t);
 return surfaceFragment(vec4f(ghostTint(block.lower.w,shaded.rgb,facing,-ray),shaded.a),p,origin,ray,t,vp);
}
`;us();ds();function Da(e,t,r=4){const a=new Array(e),i=new Float64Array(e),s=new Float32Array(e*t),{mark:n,flush:u}=hs(s,t,r);function c(d,h,o,v=!1){if(!v&&a[d]===h&&i[d]===o)return!1;const f=d*t;return a[d]&&a[d]!==h&&s.fill(0,f,f+t),a[d]=h,i[d]=o,n(f),!0}return{data:s,needsPack:c,flush:u}}function hs(e,t,r=4){const a=new Uint32Array(r),i=new Uint32Array(r);let s=-1;function n(c){if(s<0)a[++s]=c;else if(c-i[s]>128){if(s===r-1){let d=c-i[s],h=-1;for(let o=0;o<s;o++){const v=a[o+1]-i[o];v<d&&(d=v,h=o)}if(h<0){i[s]=c+t;return}a.copyWithin(h+1,h+2),i.copyWithin(h,h+1),s--}a[++s]=c}i[s]=c+t}function u(c,d){if(s<0)return!1;for(let h=0;h<=s;h++)c.writeBuffer(d,a[h]*4,e,a[h],i[h]-a[h]);return s=-1,!0}return{mark:n,flush:u}}function On(e,t={},r=""){const a=new URLSearchParams(r).get("fields"),i=a==="portable"||a==="standard",s=/Oculus|Meta[ -]?Quest|\bQuest\b/i.test(e),n=/qualcomm|adreno/i.test([t.vendor,t.architecture,t.description].join(" "));return{preferred:i?a:s||n?"portable":"standard",check:i||s||n||/Android/i.test(e),forced:i}}async function jn(e,t,r){const{preferred:a,forced:i}=e,s=[];let n;for(const u of[a,a==="portable"?"standard":"portable"]){let c;try{if(c=await t(u),n??=c,!e.check&&!s.length)return{...c,fieldTest:"not requested"};const d=await r(c);if(s.push(u+" "+d.summary),d.ok)return{...c,fieldTest:s.join(" · ")}}catch(d){s.push(u+" "+String(d?.message??d).slice(0,140))}if(i)break}if(!n)throw Error("Cannot create SDF renderer. "+s.join(" · "));return{...n,fieldTest:s.join(" · "),fieldWarning:!0}}function Nn(e){const t=ea(555),r=512,a=new Uint8Array(r*r*4);for(let n=0;n<a.length;n+=4)a[n]=t()*256;function i(n,u,c){const d=n*c/r,h=u*c/r,o=Math.floor(d),v=Math.floor(h),f=Et.smootherstep(d-o,0,1),M=Et.smootherstep(h-v,0,1),x=o*4,l=(o+1)%c*4,p=v*r*4,y=(v+1)%c*r*4;return((1-f)*a[p+x]+f*a[p+l])*(1-M)+((1-f)*a[y+x]+f*a[y+l])*M}for(let n=0;n<r;n++)for(let u=0;u<r;u++){const c=(u+n*r)*4,d=i(n,u,128)*.48+i(u,n,256)*.32+a[c]*.2;a[c+1]=i(u,n,8)*.47+i(n,u,16)*.25+i(u,n,32)*.15+i(n,u,64)*.08+d*.05,a[c+2]=d,a[c+3]=i(u,n,64)*.4+i(n,u,32)*.6}for(let n=0;n<a.length;n+=4)a[n]=255;for(const[n,u,c,d]of e){const h=(n/40+.5)*r,o=(u/40+.5)*r,v=c*r/40,f=d*r/40*1.6;for(let M=Math.floor(h-v*2);M<h+v*2+.6*f;M++)for(let x=Math.floor(o-v*2);x<o+v*2+f;x++){if(M<0||x<0||M>=r||x>=r)continue;const l=Et.clamp(((M-h)*.6+x-o)/1.36,0,f),p=Math.hypot(M-h-.6*l,x-o-l)/v,y=4*(M+x*r),w=.75*Et.smoothstep(1.86-p,0,1.2)*(1-.8*l/f);a[y]=Math.min(a[y],255*(1-w))}}const s=new Us(a,r,r);return s.wrapS=s.wrapT=Ha,s.generateMipmaps=!0,s.minFilter=Cs,s.magFilter=Ds,s.needsUpdate=!0,s}function In(e,t,r){const a=[],i=[],s=new ri({random:e}),n=new Map,u=[],c=[],d=[],h=[];let o=u;function v(g){let z=n.get(g);return z===void 0&&(z=a.length/3,n.set(g,z),a.push(g[0],g[1],g[2]),i.push(g[3]??1,g[4]??0,g[5]??0)),z}function f(g,z,m){o.push(v(g),v(z),v(m))}function M(g,z,m,k){f(g,z,k),f(z,m,k)}function x(g,z){for(let m=0;m<g.length;m++){const k=(m+1)%g.length;M(g[m],z[m],z[k],g[k])}}for(const[g,z,m]of[[158,54,r?180:540],[77,23,r?160:460]]){let k;for(let q=0;q<7;q+=r?3:1){const E=[];for(let R=0;R<m;R++){const L=R*Math.PI*2/m,C=Math.sin(L),U=-Math.cos(L),D=1-.79*Math.max(0,-.4*C-.916*U)**27,B=s.noise(C*5,U*5+g)*.16+s.noise(C*12,U*12)*.12,F=g*(.64+.06*q+.065*s.noise(C*4,U*4));let I=.45+B;for(let H=1;H<=16;H*=2)I+=.18/H*(.65-Math.abs(s.noise((C*F+g)*H*.065,U*F*H*.065)));const Z=z*D*I*(q/6)**1.3-3;E.push([C*F,Z,U*F,.56+q*.065])}k&&x(k,E),k=E}}o=c;function l(g,z,m,k,q,E,R,L=1,C=!1){const U=[],O=[],D=[],B=e()*3,F=.68+e()*.49;for(let I=0;I<E;I++){const Z=I*Math.PI*2/E+B,H=k*(.7+.45*e()),Y=Math.cos(Z)*H,J=Math.sin(Z)*H*L,Q=m+q*(.71+.33*e());U.push([g+Y*1.32,m,z+J*1.32,.32]),O.push([g+Y+R,Q-q*(.05+.31*e()),z+J,F*.88]);const K=.47+.44*e();D.push([g+Y*K+R,Q,z+J*K,F])}if(r){if(C||k<.115||m<-1&&q<1.45)return;x(U,D)}else x(U,O),x(O,D);for(let I=2;I<E;I++)f(D[0],D[I-1],D[I])}for(let g=0;g<52;g++){const z=(g+.6*e())*Math.PI*2/52,m=33+16*e(),k=Math.sin(z)*m,q=-Math.cos(z)*m,E=Math.max(0,(-.4*k-.916*q)/m),R=2+(3+15*e()**2)*(1-E**14),L=(e()-.5)*.27;for(let C=0;C<10;C++){const U=e()*Math.PI*2,O=e()*6,D=R*(1.16-O*.115)*(.6+.53*e());l(k+Math.sin(U)*O,q+Math.cos(U)*O,-2,.78+e()*1.4,D,6,L*D,1,O>2.7)}}function p(g,z,m,k,q,E){const R=Math.cos(m)*k,L=Math.sin(m)*k;function C(U,O,D=!1){const B=Z=>U.map(([H,Y])=>[g+H*R-Z*L,Y*k,z+H*L+Z*R,.78+e()*.16]),F=B(-O),I=B(O);r&&D||(x(F,I),M(...F),M(...I))}for(const U of[-1,1]){const D=(U===1?E:q)===0?4:10;for(let F=-3;F<D;F++){const I=U*3.54+.075*e(),Z=F*.76,H=(F<2?.98:F===2||F===9?.84:.68)+.04*e();if(C([[I-H,Z],[I+H,Z],[I+H,Z+.76],[I-H,Z+.76]],H+.36),F>=2){for(const Y of[-.48,.48]){const J=I+Y;C([[J-.09,Z],[J+.09,Z],[J+.09,Z+.76],[J-.09,Z+.76]],H+.52,!0)}(F===2||F===9)&&C([[I-1,Z],[I+1,Z],[I+1,Z+.17],[I-1,Z+.17]],H+.52,!0)}}const B=U===1?E:q;for(let F=0;F<B;F++){const I=(Y,J)=>{const Q=Y*Math.PI/20;return[U*Math.cos(Q)*J,7.6+Math.sin(Q)*J]},Z=F+1,H=4.09+.42*e();if(C([I(F,2.9),I(Z,2.9),I(Z,H),I(F,H)],.96+.12*e()),C([I(F,3.95),I(Z,3.95),I(Z,4.15),I(F,4.15)],1.14,!0),F>3&&F<B-1&&B>10){const Y=4.17+.65*e();C([I(F,4.04),I(Z,4.04),I(Z,Y+.3*e()),I(F,Y)],.86,!0)}C([I(F,3.05),I(Z,3.05),I(Z,3.25),I(F,3.25)],1.12,!0)}}}p(-26,-15,-.75,1.18,9,3),p(6,-30,.35,1.05,2,16),p(16,-28,.1,.98,5,0),p(31,9,1.92,1.09,10,10),p(-16,28,.6,1.17,0,7),o=d;const y=[];for(let g=-10;g<=10;g++)for(let z=-10;z<=10;z++)y.push([(g+e())*1.66,(z+e())*1.48]);for(const[g,z]of y){const m=Math.hypot(g,z);if(m>14)continue;let k=[[-3,-3],[3,-3],[3,3],[-3,3]];for(const[B,F]of y){const I=B-g,Z=F-z,H=(I*I+Z*Z)*.5;if(H===0||H>11)continue;const Y=[];let J=k.at(-1),Q=J[0]*I+J[1]*Z-H;for(const K of k){const re=K[0]*I+K[1]*Z-H;if(re>0!=Q>0){const ce=Q/(Q-re);Y.push([J[0]+(K[0]-J[0])*ce,J[1]+(K[1]-J[1])*ce])}re<=0&&Y.push(K),J=K,Q=re}k=Y}const q=Et.smoothstep(m,8,13),E=(e()-.5)*.015+q*(e()*.32-.14),R=[],L=[],C=[],U=.76+e()*.38,O=.009+e()**3*.068+q*.06;for(let B=0;B<k.length;B++){const F=k[B],I=k[(B+1)%k.length],Z=Math.ceil(Math.hypot(F[0]-I[0],F[1]-I[1])/.355);for(let H=0;H<Z;H++){const Y=e(),J=e(),Q=e();if(r&&H>0)continue;const K=g+F[0]+(I[0]-F[0])*H/Z,re=z+F[1]+(I[1]-F[1])*H/Z,ce=K-g+.071*s.noise(K*2,re*2),ue=re-z+.071*s.noise(re*2,K*2),fe=(ge,ke,Te,ze)=>[g+ce*ge,ke,z+ue*ge,Te*U,ze];R.push(fe(1-O,E-.22,.18,1)),L.push(fe(.98-O,E-.019-Y*.038,.48,.78)),C.push(fe(.91-O-J*.073,E+Q*.009,1,.25))}}r?x(R,C):(x(R,L),x(L,C));const D=[g,E,z,U];for(let B=0;B<C.length;B++)f(C[B],C[(B+1)%C.length],D)}for(let g=0;g<305;g++){const z=e()*6.283,m=3.1+e()*11,k=(m<9.2?.16:.7)*(.13+e()**2),q=m*Math.cos(z),E=m*Math.sin(z),R=k*(.27+1.14*e());t.push([q,E,k,R]),l(q,E,-.04,k,R,5,k*.45,.43+e()*.74)}for(let g=0;g<122;g++){const z=e()*6.283,m=12+e()*22,k=1.12+e()**3*(m<23?2.6:6);l(m*Math.cos(z),m*Math.sin(z),-2,.7+e()*2.3,k,6,0)}o=h;const w=[],S=[],P=[0,-.069,0,1,0,1];for(let g=0;g<120;g++){const z=g*2*Math.PI/120,m=Math.sin(z),k=Math.cos(z),q=11.6+1.6*s.noise(3*m,3*k);w.push([m*q,-.069,k*q,1,0,1]),S.push([m*(q+4),-1.26,k*(q+4),1,0,1])}x(w,S);for(let g=0;g<w.length;g++)f(P,w[g],w[(g+1)%w.length]);function _(g,z){const m=(k,q)=>[k*g,z,q*g,1,0,1];M(m(-1,-1),m(1,-1),m(1,1),m(-1,1))}_(120,-1.18);const A=new Wa;return A.setAttribute("position",new zr(a,3)),A.setAttribute("info",new zr(i,3)),A.setIndex(d.concat(c,u,h)),A}const Vn=`
struct Frame {
  vp: mat4x4f,
  inverseVP: mat4x4f,
  eyeTime: vec4f,
  spine: array<vec4f, 8>,
}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var strata: texture_2d<f32>;
@group(0) @binding(2) var strataSampler: sampler;

fn strataAt(uv: vec2f) -> vec4f {
  return textureSample(strata, strataSampler, uv);
}

fn horizon(s: f32) -> vec3f {
  return mix(vec3f(.32,.445,.59), vec3f(1.,.615,.365), exp(-s*s*4.8));
}

// Match the original colour treatment, which encoded artistic display RGB
// with a gamma 2.2 curve before Three applied its sRGB transfer function.
fn outputColor(color: vec3f) -> vec4f {
  let linearRGB = pow(max(color, vec3f(0.)), vec3f(2.2));
  let srgb = select(1.055 * pow(linearRGB, vec3f(1./2.4)) - vec3f(.055),
                    12.92 * linearRGB, linearRGB <= vec3f(.0031308));
  return vec4f(sceneOut(srgb), 1.);
}

struct SkyRay {
  @builtin(position) position: vec4f,
  @location(0) direction: vec3f,
}

@vertex fn skyVertex(@builtin(vertex_index) index: u32) -> SkyRay {
  let xy = vec2f(f32((index << 1u) & 2u), f32(index & 2u)) * 2. - vec2f(1.);
  let point = frame.inverseVP * vec4f(xy, .5, 1.);
  return SkyRay(vec4f(xy, ${Jr}, 1.), point.xyz - frame.eyeTime.xyz * point.w);
}

@fragment fn skyColor(input: SkyRay) -> @location(0) vec4f {
  let sun = normalize(vec3f(-.729,.183,-1.));
  let time = frame.eyeTime.w;
  let r = normalize(input.direction);
  let h = max(r.y,.001);
  let d = length(r-sun);
  let glare = exp(-d*d*16.);
  let zenith = vec3f(.028,.1,.19);
  var c = mix(horizon(d), zenith, 1.-exp(-3.9*h));
  c += vec3f(.63,.41,.2)*glare;
  var uv = r.xz/(.16+h)*.145 + vec2f(.0009*time, 0.);
  let front = strataAt(uv*.65);
  uv += front.ga*.035;
  let upper = strataAt(uv);
  let lower = strataAt(uv*2.4 + vec2f(time*.0007, .31));
  let curl = strataAt(uv*5. + lower.ga*.052);
  var density = upper.g*.58 + lower.g*.24 + upper.b*.07 + .10*curl.g + .045*front.a - .075*glare;
  density += .23*smoothstep(.15,.41,h)-.022;
  let storm = smoothstep(.14,.42,d)*smoothstep(0.,.25,h);
  density += .095*storm;
  c = mix(c,vec3f(.105,.21,.337),storm*.69);
  c = mix(c,zenith,.51*smoothstep(.14,.42,h));
  let rim = smoothstep(.39,.52,density)-smoothstep(.48,.65,density);
  var ash = mix(vec3f(.028,.056,.104),vec3f(.209,.309,.422),lower.g);
  ash += vec3f(.157,.03,.015)*glare;
  let coal = mix(ash,vec3f(.78,.295,.087),rim*glare);
  c = mix(c,coal,smoothstep(.415,.625,density)*smoothstep(.012,.18,h));
  c += vec3f(1.,.72,.39)*(exp(-9.*d)*.53+exp(-42.*d)*1.15);
  c += vec3f(.9,.79,.55)*(1.-smoothstep(.026,.028,d));
  return outputColor(c);
}

struct Rock {
  @builtin(position) position: vec4f,
  @location(0) world: vec3f,
  @location(1) surface: vec3f,
}

@vertex fn rockVertex(@location(0) world: vec3f, @location(1) surface: vec3f) -> Rock {
  return Rock(frame.vp * vec4f(world, 1.), world, surface);
}

// An eight-point projection follows the moving tail. Elevated sections
// of the chain cast broader, less opaque shadows than the grounded tip.
fn contact(p: vec2f) -> f32 {
  if (frame.spine[0].w == 0.) { return 1.; }
  let f = vec2f(abs(p.x), p.y);
  let belly = length(f*vec2f(.355,.222));
  let paw = select(vec2f(1.63,-2.36),vec2f(1.81,2.28),f.y>0.);
  let foot = length((f-paw)*vec2f(1.46,.91));
  var occlusion = .68*(1.-smoothstep(.15,1.13,belly));
  occlusion = max(occlusion,.83*(1.-smoothstep(.62,1.62,foot)));
  if (p.y < -.5 && frame.spine[0].y>0.) {
    for (var i=0u; i<7u; i++) {
      let a = frame.spine[i].xyz;
      let v = frame.spine[i+1u].xyz - a;
      let t = clamp(dot(p-a.xz,v.xz)/max(.001,dot(v.xz,v.xz)),0.,1.);
      let q = a+t*v;
      let radius = 1.-.12*(f32(i)+t);
      let dist = length(p-q.xz);
      let shade = 1.-smoothstep(radius*.21,radius+.58*q.y,dist);
      occlusion = max(occlusion,shade*(.79-.18*q.y)*smoothstep(.5,2.,-p.y));
    }
  }
  return 1.-occlusion;
}

@fragment fn rockColor(input: Rock) -> @location(0) vec4f {
  let time = frame.eyeTime.w;
  let sun = normalize(vec3f(-.729,.183,-1.));
  let world = input.world;
  let surface = input.surface;
  let ray = world-frame.eyeTime.xyz;
  let r = normalize(ray);
  let dist = length(ray);
  let s = length(r-sun);
  let radial = length(world.xz);
  // Screen Y increases downwards in WebGPU.
  let n = normalize(cross(dpdy(world), dpdx(world)));
  let q = select(vec2f(world.x+.73*world.z, world.y*1.5),world.xz,abs(n.y)>.62);
  let grit = strataAt(q*.19);
  let seam = strataAt(q*.041+vec2f(grit.a*.004));
  let dust = strataAt(q*.74);
  let shadowTexel = strataAt(world.xz/40.+vec2f(.5)).r;
  let drift = strataAt(world.xz*.012+vec2f(.0008*time,0.)).g;
  let grain = .55*grit.a+.27*grit.b+.18*dust.b;
  let oxide = seam.g*.6 + grit.g*.4;
  let l = max(0.,dot(n,sun));
  let fill = max(0.,dot(n,vec3f(.78,.48,-.39)));
  let glint = max(0.,dot(reflect(r,n),sun));
  let up = max(n.y,.0);
  let slate = mix(vec3f(.07,.095,.14),vec3f(.21,.201,.216),oxide);
  var c = slate*(.56+.47*up+.6*fill);
  c += vec3f(.54,.278,.124)*(l*l*.87 + pow(glint,14.)*.24);
  let rough = grain*1.12+.67*oxide+.15;
  let shadow = select(shadowTexel,1., radial>19. || world.y>.05);
  let ash = abs(seam.g-.5+.34*(grit.g-.5)+.21*(grit.b-.5));
  let fault = 1.-smoothstep(.003,.027,ash);
  c *= surface.x*rough*shadow*(1.-.37*fault);
  c += vec3f(.3,.166,.102)*pow(glint,15.)*up*smoothstep(.51,.78,grain)*shadow;

  // Melt runs in the cracks between stones. Surface.y also carries a
  // progressively smaller amount of red bounce up the bevelled edges.
  let floorGlow = smoothstep(1.7,3.95,radial);
  let vein = seam.g+.36*(grit.g-.5)+.14*(grit.b-.5)+.055*sin(1.7*time+world.x);
  let heat = smoothstep(.29,.56,vein);
  let crust = smoothstep(.035,.185,abs(vein-.46));
  let pulse = .92+.08*sin(2.6*time+world.z*1.4);
  let molten = surface.z*mix(.15,1.,heat)*(1.-.91*crust);
  var lava = mix(vec3f(.15,.014,.012),vec3f(1.15,.22,.015),smoothstep(.01,.58,molten*floorGlow));
  lava += vec3f(.9,.52,.14)*smoothstep(.48,.84,molten*floorGlow);
  let depth = clamp(-world.y*.85,0.,1.);
  let spill = surface.y*heat*floorGlow*pulse;
  c += vec3f(.76,.129,.017)*(spill*spill*.99+depth*.47);
  if (surface.z>.5) { c = lava*pulse*(.6+.4*shadow)+vec3f(.22,.026,.008); }
  c += vec3f(.12,.013,.002)*fault*smoothstep(.34,.76,spill);
  if (radial<12. && world.y<.5 && surface.z<.5) { c *= contact(world.xz); }

  let groundMist = exp(-.19*max(.0,world.y+drift*5.-3.));
  let thickness = max(0.,dist-17.)*(.009+.020*groundMist);
  let fog = (1.-exp(-thickness))*smoothstep(7.,25.,radial);
  let gold = exp(-s*s*9.5);
  var haze = mix(vec3f(.26,.35,.464),vec3f(1.,.48,.239),gold);
  haze += .28*groundMist*mix(vec3f(.54,.61,.7),vec3f(.99,.47,.22),gold)*(drift+.37);
  c = mix(c,haze,fog);
  c += vec3f(.96,.53,.28)*exp(-s*6.)*smoothstep(14.,85.,dist);
  return outputColor(c);
}
`;function Wn(e,t){const{width:r,height:a}=t,i=1+Math.floor(Math.log2(r)),s=e.createTexture({label:"Caldera noise and occlusion",size:[r,a],format:"rgba8unorm",mipLevelCount:i,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});let n=t.data;for(let u=0,c=r;u<i&&(e.queue.writeTexture({texture:s,mipLevel:u},n,{bytesPerRow:c*4},[c,c]),c!==1);u++,c/=2){const d=new Uint8Array(c*c);for(let h=0;h<c/2;h++)for(let o=0;o<c*2;o++){const v=h*c*8+(o>>2)*8+(o&3),f=v+c*4;d[h*c*2+o]=n[v]+n[v+4]+n[f]+n[f+4]+2>>2}n=d}return s}function Hn(e,t,r,a=!1){function i(P,_,A){const g=e.createBuffer({label:P,size:_.byteLength,usage:A,mappedAtCreation:!0});return new _.constructor(g.getMappedRange()).set(_),g.unmap(),g}const s=new Map;function n(P,_){if(s.has(P))return s.get(P);const A=In(ea(229),_??[],P),g={positions:i("Caldera positions",A.attributes.position.array,GPUBufferUsage.VERTEX),surface:i("Caldera surfaces",A.attributes.info.array,GPUBufferUsage.VERTEX),indices:i("Caldera indices",new Uint32Array(A.index.array),GPUBufferUsage.INDEX),count:A.index.count};return A.dispose(),s.set(P,g),g}const u=[];n(a,u);const c=Nn(u),d=Wn(e,c.image);c.dispose();const h=new Float32Array(68),o=e.createBuffer({label:"Caldera frame",size:h.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=e.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),f=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]}),M=e.createBindGroup({label:"Caldera resources",layout:f,entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:d.createView()},{binding:2,resource:v}]}),x=e.createShaderModule({label:"Caldera",code:Vn+lt(xt(t))}),l=e.createPipelineLayout({bindGroupLayouts:[f]});function p(P,_){return e.createRenderPipeline({label:"Caldera "+P,layout:l,vertex:{module:x,entryPoint:P+"Vertex",buffers:_?[0,1].map(A=>({arrayStride:12,attributes:[{format:"float32x3",offset:0,shaderLocation:A}]})):[]},fragment:{module:x,entryPoint:P+"Color",targets:[{format:t}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r,depthWriteEnabled:_,depthCompare:Ie("less-equal")}})}const y=p("rock",!0),w=p("sky",!1),S=new Ee;return{draw(P,{vp:_,eye:A,time:g,pose:z,shadow:m,economy:k=!1}){const{positions:q,surface:E,indices:R,count:L}=n(k);_.toArray(h,0),S.copy(_).invert().toArray(h,16),A.toArray(h,32),h[35]=g;const C=z?.tail;if(C?.length)for(let U=0;U<8;U++)C[Math.round(U*(C.length-1)/7)].toArray(h,36+4*U);else h[37]=0;h[39]=m?1:0,e.queue.writeBuffer(o,0,h),P.setPipeline(y),P.setBindGroup(0,M),P.setVertexBuffer(0,q),P.setVertexBuffer(1,E),P.setIndexBuffer(R,"uint32"),P.drawIndexed(L),P.setPipeline(w),P.draw(3)},dispose(){for(const P of s.values())P.positions.destroy(),P.surface.destroy(),P.indices.destroy();s.clear(),o.destroy(),d.destroy()}}}const Yn=`
struct Frame {
  vp: mat4x4f,
  eyeTime: vec4f,
  startPower: vec4f,
  forwardLength: vec4f,
  rightWidth: vec4f,
  upJaw: vec4f,
  mouthVisible: vec4f,
  impact: vec4f, // xyz is the impact point, w selects lower-cost integration
  lureGlow: vec4f,
  crystal: vec4f,
  scorch: vec4f,
  light: vec4f, // x: the ember emitter's radiance (engine/emissive.js; 1 without a table)
}
@group(0) @binding(0) var<uniform> u: Frame;
@group(0) @binding(1) var density: texture_3d<f32>;
@group(0) @binding(2) var smoothRepeat: sampler;

fn quad(i:u32) -> vec2f {
  let corners = array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),
                              vec2f(-1,1),vec2f(1,-1),vec2f(1,1));
  return corners[i % 6u];
}

fn srgb(c: vec3f) -> vec3f {
  let x = max(c, vec3f(0));
  return select(12.92*x, 1.055*pow(x,vec3f(1./2.4)) - vec3f(.055), x>vec3f(.0031308));
}

fn basis() -> mat3x3f {
  return mat3x3f(u.rightWidth.xyz, u.upJaw.xyz, u.forwardLength.xyz);
}
fn halfSize() -> vec3f {
  return vec3f(u.rightWidth.w, u.rightWidth.w, u.forwardLength.w)*.5;
}
fn center() -> vec3f {
  return u.startPower.xyz + u.forwardLength.xyz*(u.forwardLength.w*.5-.18);
}
struct JetVertex {
  @builtin(position) clip: vec4f,
  @location(0) local: vec3f,
}
@vertex fn box(@builtin(vertex_index) i:u32) -> JetVertex {
  let uv = quad(i);
  let axis = i/12u;
  let signFace = select(-1.,1.,(i/6u)%2u==1u);
  let h = halfSize();
  var p = vec3f(uv,signFace);
  if (axis==0u) { p=vec3f(signFace,uv); }
  if (axis==1u) { p=vec3f(uv.x,signFace,uv.y); }
  let eye = transpose(basis())*(u.eyeTime.xyz-center());
  let inside = all(abs(eye)<=h);
  let front = eye[axis]*signFace > h[axis];
  // Outside the box march from the front faces. When the eye moves inside
  // the box, rasterize the exit faces and start at the camera instead.
  var vert:JetVertex;
  vert.local = p*h;
  vert.clip = u.vp*vec4f(center()+basis()*vert.local,1);
  if (front==inside) { vert.clip=vec4f(-3,-3,0,1); }
  return vert;
}

fn plume(p:vec3f) -> f32 {
  let t = u.eyeTime.w;
  let z = p.z-t*6.;
  let uv = p.xy*(1.58/48.)+.008*vec2f(cos(z*3.),sin(z*4.));
  let q = vec3f(uv,z/48.);
  let flow = vec3f(.017,-.037,-.091)*t;
  let body = .53*textureSampleLevel(density,smoothRepeat,q*1.5,0.).r
           + .28*textureSampleLevel(density,smoothRepeat,q*3.4+flow,0.).r;
  // Preserve mean heat as unresolved high frequencies drop out.
  if(u.impact.w>0.){return body+.095;}
  return body + .13*textureSampleLevel(density,smoothRepeat,q*8.-flow,0.).r
       + .06*textureSampleLevel(density,smoothRepeat,q*14.,0.).r;
}

struct JetPixel {
  @location(0) color:vec4f,
  @builtin(frag_depth) z:f32,
}
@fragment fn jet(v:JetVertex) -> JetPixel {
  let h = halfSize();
  let eye = transpose(basis())*(u.eyeTime.xyz-center());
  let ray = normalize(v.local-eye);
  let origin = select(v.local,eye,all(abs(eye)<=h));
  let invRay = select(vec3f(-1.),vec3f(1.),ray>=vec3f(0))/max(abs(ray),vec3f(.000001));
  let farT = (sign(invRay)*h-origin)*invRay;
  let steps = select(28u,14u,u.impact.w>0.);
  let ds = max(0.,min(farT.x,min(farT.y,farT.z)))/f32(steps);
  let jitter = fract(52.982*fract(dot(v.clip.xy,vec2f(.06711,.00584))));
  let power = min(1.,u.startPower.w);
  var p = origin + vec3f(0,0,h.z)+ray*ds*jitter;
  var sum = vec4f(0);
  var surface = origin;
  for (var i=0u;i<steps;i++) {
    let s = p.z/u.forwardLength.w;
    let radius = (.16+min(1.38,p.z*.245))*(.48+.52*power);
    let d = length(p.xy)/max(.001,radius);
    if (d<1.8) {
      var heat = 1.28-d*1.03+(plume(p)-.5)*2.82-s*s*.43;
      heat -= smoothstep(.76,1.,s)*1.1+.63*(1.-smoothstep(0.,.08,s));
      let fog = max(0.,heat+.21);
      let alpha = (1.-exp(-fog*fog*ds*6.))*power;
      var fireColor = mix(vec3f(.28,.008,.001),vec3f(1.7,.093,.001),smoothstep(0.,.41,heat));
      fireColor = mix(fireColor,vec3f(2.,.87,.07),smoothstep(.27,.84,heat));
      fireColor = mix(fireColor,vec3f(2.4,1.88,.98),smoothstep(.78,1.42,heat));
      if(sum.a<.025){surface=p-vec3f(0,0,h.z);}
      sum += (1.-sum.a)*vec4f(fireColor,1)*alpha;
      if(sum.a>.985){break;}
    }
    p+=ray*ds;
  }
  if(sum.a<.003){discard;}
  // Test against the opaque SDF at the first hot gas along the ray, rather
  // than at the face of the box, which can be well in front of the snout.
  let clip = u.vp*vec4f(center()+basis()*surface,1);
  var pixel:JetPixel;
  pixel.z = clamp(clip.z/clip.w,0.,1.);
  pixel.color = vec4f(sceneOut(srgb(sum.rgb/sum.a)),sum.a);
  return pixel;
}

fn seed(k:u32) -> f32 {
  var n = k*747796405u + 2891336453u;
  n = ((n >> ((n >> 28u)+4u)) ^ n) * 277803737u;
  return f32((n >> 22u) ^ n) * (1./4294967296.);
}
struct Particle {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) light:vec4f,
  @location(2) @interpolate(flat) kind:u32,
}
@vertex fn sprites(@builtin(vertex_index) i:u32, @builtin(instance_index) k:u32) -> Particle {
  let uv = quad(i);
  let power = u.startPower.w;
  let t = u.eyeTime.w;
  let right = normalize(vec3f(u.vp[0].x,u.vp[1].x,u.vp[2].x));
  let up = normalize(vec3f(u.vp[0].y,u.vp[1].y,u.vp[2].y));
  var p:vec3f;
  var radius:f32;
  var glow:vec4f;
  if(k==0u) {
    p = u.mouthVisible.xyz;
    radius = .95+power*.925;
    glow = vec4f(1.,.325,.028,u.mouthVisible.w*(.17+u.upJaw.w*.15+power*.82));
  } else if(k==1u) {
    p=u.impact.xyz;
    radius=1.65+power;
    glow=vec4f(1.,.275,.02,power*.96);
  } else if(k==2u) {
    p=u.lureGlow.xyz;
    radius=.87+.5*u.crystal.w;
    glow=vec4f(srgb(u.crystal.xyz),u.lureGlow.w);
  } else if(k==3u) {
    p=u.scorch.xyz+vec3f(uv.x,0.,uv.y)*2.;
    radius=0.;
    glow=vec4f(1.,.13,.017,u.scorch.w);
  } else {
    let a = seed(4u*k);
    let b = seed(4u*k+1u);
    let c = seed(4u*k+2u);
    let w = seed(4u*k+3u);
    let angle = a*6.283185;
    let dir = vec3f(sin(angle),c*1.3,cos(angle));
    radius=.006+w*w*.026;
    var strength:f32;
    if(w<.61){
      let age=fract(b+t*(1.+c));
      if(w<.29){
        p=u.impact.xyz+dir*age*3.3-vec3f(0.,age*age*3.,0.);
      } else {
        p=mix(u.mouthVisible.xyz,u.impact.xyz,age)+dir*(age*.77+.08);
      }
      strength=power*1.5*(1.-age)*smoothstep(-.1,.1,p.y);
      radius+=.009;
    } else {
      let height=fract(b+t*(.045+.077*c));
      let r=5.+c*10.;
      p=vec3f(dir.x*r+1.4*sin(height*8.+b*29.+t*.42),height*11.-.35,dir.z*r);
      strength=smoothstep(0.,.08,height)*(1.-height)*(.65+.28*sin(6.*t+38.*c));
    }
    let z=max(0.,(u.vp*vec4f(p,1)).w);
    radius=clamp(radius,z*.0017,z*.016);
    glow=vec4f(1.,.23,.044,strength*smoothstep(.7,3.,z));
  }
  var out:Particle;
  out.clip=u.vp*vec4f(p+radius*(right*uv.x+up*uv.y),1);
  if(glow.w<.003) {out.clip=vec4f(-3,-3,0,1);}
  out.light=glow;
  out.uv=uv;
  out.kind=k;
  return out;
}
@fragment fn light(v:Particle) -> @location(0) vec4f {
  let r2=dot(v.uv,v.uv);
  let r=sqrt(r2);
  var tint=v.light.rgb;
  var intensity:f32;
  if(v.kind<3u){
    intensity=.43*exp(-4.1*r2)+.48*exp(-19.*r2)+.34*exp(-90.*r2);
  } else if(v.kind==3u){
    let st=v.uv*22.;
    let n=sin(st.x+sin(st.y*.6))*.09+sin(st.y+sin(st.x*1.32))*.044;
    tint.g+=.31*exp(-5.*r);
    intensity=max(0.,1.-r+n)*(1.-smoothstep(.7,1.,r));
  } else {
    tint.g+=.6*exp(-r2*4.5);
    intensity=1.-smoothstep(.1,1.,r);
  }
  return vec4f(sceneOutLinear(sceneDecode(tint)*u.light.x),v.light.w*intensity);
}`;function Ga(e,t,r){const a=e.createShaderModule({label:"Squibb · breath and embers",code:Yn+lt(xt(t))}),i=new Float32Array(60),s=e.createBuffer({size:i.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),n=e.createTexture({size:[48,48,48],dimension:"3d",format:"r8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),u=ea(7709);e.queue.writeTexture({texture:n},Uint8Array.from({length:48**3},()=>u()*256),{bytesPerRow:48,rowsPerImage:48},[48,48,48]);const c=e.createSampler({addressModeU:"repeat",addressModeV:"repeat",addressModeW:"repeat",minFilter:"linear",magFilter:"linear"}),d=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{viewDimension:"3d"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]}),h=e.createBindGroup({layout:d,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:n.createView()},{binding:2,resource:c}]}),o=e.createPipelineLayout({bindGroupLayouts:[d]});function v(g,z,m){return e.createRenderPipeline({label:"Squibb · "+z,layout:o,vertex:{module:a,entryPoint:g},fragment:{module:a,entryPoint:z,targets:[{format:t,blend:{color:{srcFactor:"src-alpha",dstFactor:m?"one":"one-minus-src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}}}]},primitive:{topology:"triangle-list"},depthStencil:{format:r,depthWriteEnabled:!1,depthCompare:Ie("less-equal")}})}const f=v("box","jet",!1),M=v("sprites","light",!0),x=new xe,l=new xe,p=new xe,y=new xe,w=new xe,S=new xe;let P=0,_=0;function A(g,{vp:z,eye:m,time:k,pose:q,mouth:E,lure:R,crystal:L,economy:C=!1,shadow:U=!0,showLure:O=!0,world:D=null,ground:B=!0}){const F=U?q.fire:0;x.lerpVectors(q.head,E,.58),l.copy(q.aim);const I=E.distanceTo(l);I>9&&l.lerp(E,1-9/I),m.distanceTo(l)<1.7&&l.lerp(E,.48),p.subVectors(l,x);const Z=Math.min(11,p.length()+1.1)*(.44+.56*Math.min(F*2,1));p.lengthSq()<1e-8&&p.set(0,0,1),p.normalize(),Math.abs(p.y)>.98?w.set(1,0,0):w.set(0,1,0),y.crossVectors(w,p).normalize(),w.crossVectors(p,y),_=k<P?0:_*Math.exp((P-k)*1.05),P=k,B&&F>.1&&l.y<.88&&(S.set(l.x,.135,l.z),_=Math.max(_,F*.97)),z.toArray(i),m.toArray(i,16),i[19]=k,x.toArray(i,20),i[23]=F,p.toArray(i,24),i[27]=Z,y.toArray(i,28),i[31]=Math.min(4.75,.95+Z*.68),w.toArray(i,32),i[35]=q.jaw,x.lerpVectors(q.head,E,.76).toArray(i,36),i[39]=Number(U),l.toArray(i,40),i[43]=Number(C),R.pos.toArray(i,44),i[47]=O&&R.visible?.8:0,i.set(L??[.035,.76,1],48),i[51]=R.impulse,S.toArray(i,52),i[55]=_,i[56]=D?.emitters?.ember??1,e.queue.writeBuffer(s,0,i),g.setBindGroup(0,h),F>.02&&(g.setPipeline(f),g.draw(36)),g.setPipeline(M),g.draw(6,C?204:684)}return{draw:A,dispose(){n.destroy(),s.destroy()}}}const Xn=300,Zn=6,vt=0,tr=8,ps=2,Kr=4,$r=6;function Qe(e=Xn){const t=new Float64Array(e);let r=0,a=0,i=0,s=0,n=0;return{add(u){!Number.isFinite(u)||u<0||(t[a]=u,a=(a+1)%e,r=Math.min(e,r+1),i++,u>11.1&&s++,u>13.9&&n++)},summary(){if(!r)return null;const u=Array.from(t.subarray(0,r)).sort((d,h)=>d-h),c=d=>u[Math.min(r-1,Math.floor(d*(r-1)+.5))];return{n:r,total:i,median:c(.5),p95:c(.95),max:u[r-1],over11:s,over14:n}},reset(){r=a=i=s=n=0}}}const ut=e=>e>=10?e.toFixed(1):e.toFixed(2);function La(e,t){return t?e+" · median "+xr(t.median)+" · p95 "+xr(t.p95)+" · max "+xr(t.max)+" (last "+t.n+")":null}function Ba(e){return e?di({draws:e.draws.summary()?.p95,triangles:e.triangles.summary()?.p95}):[]}function ot(e,t,r=!1){return t?e+" · median "+ut(t.median)+" · p95 "+ut(t.p95)+" · max "+ut(t.max)+" ms (last "+t.n+")"+(r?" · over 11.1 ms: "+t.over11+"/"+t.total+" · over 13.9 ms: "+t.over14+"/"+t.total:""):null}function Kn(e,{split:t=!1}={}){const r=!!e.features?.has?.("timestamp-query"),a=new Map;function i(y){let w=a.get(y);return w||a.set(y,w={submit:Qe(),scene:Qe(),fields:Qe(),after:Qe(),pair:Qe(),encode:Qe(),queue:Qe(),upload:Qe(),uploadPair:Qe(),readback:Qe(),draws:Qe(),triangles:Qe(),indirect:0,note:""}),w}const s=[];if(r)for(let y=0;y<Zn;y++)s.push({set:e.createQuerySet({type:"timestamp",count:tr,label:"Frame timing"}),resolve:e.createBuffer({size:tr*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),read:e.createBuffer({size:tr*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),busy:!1});let n=null,u=!1,c=0;function d(y){n={name:y,open:!0,pending:0,first:1/0,last:-1/0}}function h(y){!y.open&&!y.pending&&y.last>y.first&&i(y.name).pair.add(y.last-y.first)}function o(){n&&(n.open=!1,h(n),n=null)}function v(y,w){if(!r||u)return null;const S=s.find(_=>!_.busy);if(!S)return c++,null;S.busy=!0,S.used=0,w.beginComputePass({timestampWrites:{querySet:S.set,beginningOfPassWriteIndex:vt}}).end();const P={name:y,slot:S,group:n,writes(_){return S.used|=3<<_,{querySet:S.set,beginningOfPassWriteIndex:_,endOfPassWriteIndex:_+1}}};return n&&n.pending++,P}function f(y,w){if(!y)return;const{slot:S}=y;w.beginComputePass({timestampWrites:{querySet:S.set,endOfPassWriteIndex:vt+1}}).end(),w.resolveQuerySet(S.set,0,tr,S.resolve,0),w.copyBufferToBuffer(S.resolve,0,S.read,0,tr*8)}function M(y){if(!y)return;const{slot:w,name:S,group:P}=y;w.read.mapAsync(GPUMapMode.READ).then(()=>{if(u)return;const _=new BigInt64Array(w.read.getMappedRange().slice(0));w.read.unmap();const A=m=>Number(_[m+1]-_[m])/1e6,g=i(S),z=_[vt+1]>=_[vt]&&_[vt]>0n;z&&g.submit.add(A(vt));for(const[m,k]of[[ps,g.scene],[Kr,g.fields],[$r,g.after]])w.used&1<<m&&_[m+1]>=_[m]&&k.add(A(m));P&&(z&&(P.first=Math.min(P.first,Number(_[vt])/1e6),P.last=Math.max(P.last,Number(_[vt+1])/1e6)),P.pending--,h(P))}).catch(()=>{P&&(P.pending--,h(P))}).finally(()=>{w.busy=!1,u&&w.read.destroy()})}function x(){const y=["Frame timing · "+(r?"GPU timestamps on"+(t?" · passes split (?gputime=split)":p.apart?" · SDF fields in their own half-resolution pass":""):"GPU timestamps not available on this adapter; CPU numbers only")];for(const[w,S]of a){const P=w==="headset"?"Headset":"Page";for(const A of[ot(P+" GPU submission",S.submit.summary(),!0),ot(P+" GPU frame, all eyes",S.pair.summary(),!0),ot(P+(t||p.apart?" GPU pass before fields":" GPU scene pass"),S.scene.summary()),ot(P+" GPU SDF fields pass",S.fields.summary()),ot(P+" GPU after fields",S.after.summary()),ot(P+" CPU encode and submit",S.encode.summary()),ot(P+" CPU submit to GPU done",S.queue.summary(),!0),ot(P+" CPU eye upload (texSubImage2D)",S.upload.summary()),ot(P+" CPU pair upload",S.uploadPair.summary()),ot(P+" CPU buffer map wait",S.readback.summary()),La(P+(w==="headset"?" draw calls per eye":" draw calls per frame"),S.draws.summary()),La(P+(w==="headset"?" triangles per eye":" triangles per frame")+(S.indirect?" (direct draws only; "+S.indirect+" indirect)":""),S.triangles.summary())])A&&y.push(A);const _=Ba(S);_.length&&y.push(P+" over the Quest guide (p95; Meta IWSDK skill, performance-tips.md): "+_.join(" · "))}return c&&y.push("GPU timing skipped "+c+" frames (all query slots busy)"),y}function l(y="headset"){const w=a.get(y);if(!w)return"";const S=E=>E?.summary(),P=S(w.pair)??S(w.submit),_=[];P&&_.push("GPU "+ut(P.median)+" / p95 "+ut(P.p95)+" ms");const A=S(w.fields);A&&_.push("SDF "+ut(A.median));const g=S(w.uploadPair)??S(w.upload);g&&_.push("upload "+ut(g.median));const z=S(w.queue);!P&&z&&_.push("submit→done "+ut(z.median)+" / p95 "+ut(z.p95)+" ms");const m=S(w.draws),k=S(w.triangles);m&&_.push(Math.round(m.median)+" draws"),k&&_.push(xr(k.median)+" tris/eye");const q=Ba(w);return q.length&&_.push("OVER "+q.join(", ")),_.join(" · ")}const p={gpu:r,split:r&&t,apart:!1,channel:i,begin:v,finish:f,collect:M,beginGroup:d,endGroup:o,lines:x,brief:l,reset(y){y?a.delete(y):a.clear()},dispose(){u=!0;for(const y of s)y.set.destroy(),y.resolve.destroy(),y.busy||y.read.destroy()}};return p}function ms(e=globalThis.location?.search??""){const t=new URLSearchParams(e).get("gputime");return{request:t!=="off",split:t==="split"}}const $n=[.86,.78,.64],Qn=[.05,.065,.1],pr=new xe,mr=new xe,gr=new xe,Lr=new Ee,Jn=Xi("dock","day");function eo(e,t,{world:r,water:a,matrix:i}){e.set(t);const s=r.water??Jn;Lr.copy(i).invert();const n=Math.hypot(i.elements[0],i.elements[1],i.elements[2])||1,u=r.globe?.scale?1/r.globe.scale:1,c=n*u;for(let f=0;f<3;f++)e[20+f]=s.sigma[f]*c;mr.setFromMatrixPosition(i),a.group.updateWorldMatrix(!0,!1),gr.set(0,a.surface??0,0).applyMatrix4(a.group.matrixWorld),gr.x=mr.x,gr.z=mr.z,e[23]=gr.applyMatrix4(Lr).y;const d=r.globe?ni(r.globe,r.sky,mr):null,h=r.preset??{};let o=1,v=.62;d?(pr.fromArray(d.sun),o=d.key,v=.1+.52*d.ambient):(pr.fromArray(h.sun??[.62,.55,.56]),h.night&&(o=0,v=.16)),pr.transformDirection(Lr),pr.toArray(e,24),e[27]=performance.now()/1e3%1e3;for(let f=0;f<3;f++)e[28+f]=$n[f]*o+Qn[f]*(1-o);return e[31]=v,e[32]=7,e[34]=0,e[35]=1-Math.min(1,o*4),e}const to=new xe;function ro(e){const t=new Set(e.programs),r=[],a=e.camera.projectionMatrix.elements,i=a[0]*a[5]<0;e.scene.traverse(s=>{const n=s.program;if(!n?.groups||(t.delete(n),!e.camera.layers.test(s.layers)))return;let u=null,c=null;for(let M=s;M;M=M.parent){if(!M.visible)return;u??=M.userData.fieldLight??null,!c&&M.userData.fieldWater&&(c={group:M,surface:M.userData.fieldWater.surface??0})}const d=s.fieldFleet;if(d){s.updateWorldMatrix(!0,!1),d.count&&r.push({program:n,fleet:d,object:s,flipped:s.matrixWorld.determinant()<0!==i});return}s.updateWorldMatrix(!0,!1);const h=s.matrixWorld,o=s.lucidDocument?.meridianWorld,v=o==="fox"?1:o==="gull"?2:o==="brambleStreet"&&e.world.bramble?3:0;if(v&&e.world.wildlife&&e.eye.distanceToSquared(s.getWorldPosition(to))>144)return;const f=h.determinant();f!==0&&r.push({program:n,matrix:h,animal:v,light:u,water:c,object:s,flipped:f<0!==i})});for(const s of t){const n=s===e.lureProgram?e.actor?.matrixWorld:void 0;r.push({program:s,matrix:n,flipped:i})}return r.filter(({program:s})=>(s.visibleGroups??s.groups).length>0)}function ao(e,t,r,a){const i=t.world,s=t.environment==="caldera",n=t.environment==="docklands";return e.fill(0),(s||n)&&(t.mouth.toArray(e,20),e[23]=t.shadow?.19+t.pose.fire*6.2:0,t.lure.pos.toArray(e,24),e[27]=t.showLure&&t.lure.visible?1:0,e.set(t.crystal??[.04,.77,1],28),e[32]=n?2:1,e[34]=i.patrol?.yaw??0),i.crumble&&(e[32]=2,e[34]=i.crumble.yaw),e[19]=r?1:0,e[33]=Math.max(45e-6,(r?.255:.115)/a),e}function Fa(e,t,r,{world:a,eye:i,camera:s,height:n}){const{program:u,matrix:c,fleet:d,animal:h}=r;if(d)return si(e,t,d.light);if(h)return e.set(t),e.fill(0,20,32),e[32]=a.sparring?3:2,e[34]=c?Math.atan2(c.elements[8],c.elements[10]):0,e[35]=h,e;if(r.light&&c)return so(e,t,r.light(i),c);if(r.water&&c)return eo(e,t,{world:a,water:r.water,matrix:c});const o=a.crumble?.fieldProgram&&u===a.crumble.fieldProgram?a.crumble:r.object?.userData.fieldCharacter;return o?(e.set(t),ai(e,{world:a,actor:o,matrix:c,eye:i,camera:s,height:n})):t}const _t=new xe,Ft=new Ee;function so(e,t,r,a){e.set(t),Ft.copy(a).invert();const i=Math.abs(Ft.determinant())**(1/3);_t.copy(r.flame.position).applyMatrix4(Ft).toArray(e,20),e[23]=r.flame.power*i*i,_t.copy(r.beacon.position).applyMatrix4(Ft).toArray(e,24),e[27]=r.beacon.power*i*i,_t.copy(r.opening.position).applyMatrix4(Ft).toArray(e,28),e[31]=r.opening.radius*i,_t.copy(r.sun).transformDirection(Ft),e[32]=6;const s=n=>n?Math.round(15*Math.min(1,n[0]))*256+Math.round(15*Math.min(1,n[1]))*16+Math.round(15*Math.min(1,n[2])):0;return e[33]=s(r.beacon.color)*4096+s(r.flame.color),e[34]=Math.atan2(_t.x,_t.z),e[35]=_t.y,e}const io=["quest","phone","phone-low","ios-phone"];function no(e){return io.includes(e)?.5:1}function gs(e,t){return[Math.max(1,Math.ceil(e/2)),Math.max(1,Math.ceil(t/2))]}const vs=`
@vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let uv=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return vec4f(uv*2.-1.,0.,1.);
}`,oo=`
@group(0) @binding(0) var full:texture_depth_2d;
${vs}
struct Down { @builtin(frag_depth) depth:f32 }
// Reversed Z: the smallest of the four is the farthest mesh of the block.
@fragment fn down(@builtin(position) p:vec4f)->Down{
 let last=vec2i(textureDimensions(full))-1;
 let base=vec2i(p.xy)*2;
 var d=textureLoad(full,min(base,last),0);
 d=min(d,textureLoad(full,min(base+vec2i(1,0),last),0));
 d=min(d,textureLoad(full,min(base+vec2i(0,1),last),0));
 d=min(d,textureLoad(full,min(base+vec2i(1,1),last),0));
 return Down(d);
}`,lo=.95,co=.5,fo=`
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var fieldDepth:texture_depth_2d;
@group(0) @binding(2) var meshDepth:texture_depth_2d;
${vs}
struct Up { @location(0) colour:vec4f, @builtin(frag_depth) depth:f32 }
@fragment fn up(@builtin(position) p:vec4f)->Up{
 let last=vec2i(textureDimensions(fieldDepth))-1;
 let q=p.xy*.5-.5;
 let f=q-floor(q);
 let i0=vec2i(floor(q));
 var d:array<f32,4>;
 var w:array<f32,4>;
 var at:array<vec2i,4>;
 var near=0.;
 var cover=0.;
 for(var k=0;k<4;k++){
   let o=vec2i(k&1,k>>1);
   at[k]=clamp(i0+o,vec2i(0),last);
   w[k]=select(1.-f.x,f.x,o.x==1)*select(1.-f.y,f.y,o.y==1);
   let fd=textureLoad(fieldDepth,at[k],0);
   // a hit: the field pass wrote a nearer depth than the block's mesh (reversed Z: larger is nearer)
   d[k]=select(-1.,fd,fd>textureLoad(meshDepth,at[k],0));
   if(d[k]>=0.){cover+=w[k];near=max(near,d[k]);}
 }
 if(cover<${co}){discard;}
 var c=vec4f(0.);
 var z=0.;
 var sum=0.;
 for(var k=0;k<4;k++){
   if(d[k]>=0. && d[k]>=near*${lo}){
     let wk=max(w[k],1e-4);
     c+=wk*textureLoad(colour,at[k],0);
     z+=wk*d[k];
     sum+=wk;
   }
 }
 return Up(c/sum,z/sum);
}`;function uo(e,t,r=Ut){const a=e.createShaderModule({code:oo,label:"Lucid fields: depth to half resolution"}),i=e.createShaderModule({code:fo,label:"Lucid fields: depth-aware upsample"}),s=e.createRenderPipeline({label:"Lucid fields: farthest depth of each 2 x 2 block",layout:"auto",vertex:{module:a,entryPoint:"vert"},fragment:{module:a,entryPoint:"down",targets:[]},depthStencil:{format:r,depthWriteEnabled:!0,depthCompare:"always"}}),n={srcFactor:"one",dstFactor:"one-minus-src-alpha"},u=e.createRenderPipeline({label:"Lucid fields: upsample into the scene",layout:"auto",vertex:{module:i,entryPoint:"vert"},fragment:{module:i,entryPoint:"up",targets:[{format:t,blend:{color:n,alpha:n}}]},depthStencil:{format:r,depthWriteEnabled:!0,depthCompare:Ie("less")}});let c=null;function d(o,v,f){const[M,x]=gs(v,f);if(c&&c.width===M&&c.height===x&&c.fullDepth===o)return c;h();const l=GPUTextureUsage,p=e.createTexture({label:"Lucid fields, half resolution",size:[M,x],format:t,usage:l.RENDER_ATTACHMENT|l.TEXTURE_BINDING}),y=e.createTexture({label:"Lucid fields depth, half resolution",size:[M,x],format:r,usage:l.RENDER_ATTACHMENT|l.TEXTURE_BINDING|l.COPY_SRC}),w=e.createTexture({label:"Mesh depth, half resolution (farthest of 2 x 2)",size:[M,x],format:r,usage:l.COPY_DST|l.TEXTURE_BINDING}),S=p.createView(),P=y.createView(),_=w.createView();return c={width:M,height:x,fullDepth:o,colour:p,depth:y,mesh:w,colourView:S,depthView:P,meshView:_,downGroup:e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:o.createView()}]}),upGroup:e.createBindGroup({layout:u.getBindGroupLayout(0),entries:[{binding:0,resource:S},{binding:1,resource:P},{binding:2,resource:_}]})},c}function h(){c&&(c.colour.destroy(),c.depth.destroy(),c.mesh.destroy(),c=null)}return{prepare(o,v,f,M){const x=d(v,f,M),l=o.beginRenderPass({label:"Lucid fields: depth to half resolution",colorAttachments:[],depthStencilAttachment:{view:x.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"store"}});return l.setPipeline(s),l.setBindGroup(0,x.downGroup),l.draw(3),l.end(),o.copyTextureToTexture({texture:x.depth},{texture:x.mesh},[x.width,x.height]),x},fieldPass(o,v){return{label:"Lucid fields, half resolution",colorAttachments:[{view:o.colourView,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:o.depthView,depthLoadOp:"load",depthStoreOp:"store"},...v&&{timestampWrites:v}}},composite(o,v){o.setPipeline(u),o.setBindGroup(0,v.upGroup),o.draw(3)},release:h,dispose:h}}const ho=`
struct Varying{@builtin(position) position:vec4f, @location(0) uv:vec2f}
@vertex fn vert(@builtin(vertex_index) idx:u32)->Varying {
 let uv=vec2f(f32(idx&1u),f32(idx>>1u))*2.;
 return Varying(vec4f(uv*2.-1.,${Jr},1),uv);
}
@fragment fn frag(v:Varying)->@location(0) vec4f{ return vec4f(sceneOut(studio(v)),1.); }
fn studio(v:Varying)->vec3f{
 let p=(v.uv-vec2f(.43,.62))*vec2f(1.4,1.);
 let haze=exp(-dot(p,p)*3.2);
 let sun=exp(-dot(v.uv-vec2f(.19,.72),v.uv-vec2f(.19,.72))*9.);
 var c=mix(vec3f(.034,.073,.12),vec3f(.206,.45,.48),haze);
 c+=sun*vec3f(.28,.194,.112)+.016*sin(p.x*4.+p.y*6.);
 return c;
}`;let Qr;const Br=Hi(null,"neutral"),rt=Ut;async function po(){if(!navigator.gpu)throw Error("This scene requires WebGPU. Open Lucid Goose in a WebGPU browser over HTTPS or localhost.");const e=ui()?await navigator.gpu.requestAdapter({powerPreference:"high-performance",xrCompatible:!0}).catch(()=>null):null,t=e??await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!t)throw Error("No WebGPU adapter available. Enable hardware acceleration or try an updated browser.");const r=ms().request&&t.features?.has("timestamp-query"),a=t.features?.has("rg11b10ufloat-renderable"),i=[...r?["timestamp-query"]:[],...a?["rg11b10ufloat-renderable"]:[]],s=await t.requestDevice(i.length?{requiredFeatures:i}:void 0);oi(s),s.lost.then(()=>{Qr=null});const n=t.info?.isFallbackAdapter&&new URLSearchParams(location.search).has("offscreen"),u=n?"rgba8unorm":navigator.gpu.getPreferredCanvasFormat(),c=Os({tier:Za().stats().tier,displayFormat:u,features:s.features}),d=c.format,h=s.createShaderModule({code:ho+lt(c.hdr)}),[o,v]=await Promise.all([jn(On(navigator.userAgent,t.info,location.search),f=>go(s,d,f),xo),s.createRenderPipelineAsync({layout:"auto",vertex:{module:h,entryPoint:"vert"},fragment:{module:h,entryPoint:"frag",targets:[{format:d}]},depthStencil:{depthWriteEnabled:!1,depthCompare:"always",format:rt}})]);return{...o,displayFormat:u,scene:c,software:!!t.info?.isFallbackAdapter,xrCompatible:!!e,adapter:[t.info?.vendor,t.info?.architecture].filter(Boolean).join(" "),readback:n,studio:v}}const Oa={color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function mo(e,t,r,a,i){const s=new Uint8ClampedArray(4*t*r);for(let n=0;n<r;n++)s.set(e.subarray(n*a,n*a+4*t),4*t*n);for(let n=0;n<s.length;n+=4)i&&([s[n],s[n+2]]=[s[n+2],s[n]]),s[n+3]=255;return s}async function go(e,t,r){const a=r==="portable",i=new Map;function s(o={}){const v=(o.profile?"profile":"")+" materials "+la();let f=i.get(v);if(f)return f;for(const l of i.keys())l.endsWith(" materials "+la())||i.delete(l);const M=e.createShaderModule({code:(a?ds:us)(!!o.profile,/float/.test(t)),label:"Lucid bounded fields · "+r+(v?" · "+v:"")}),x={label:"Lucid raymarch · "+r+(v?" · "+v:""),layout:"auto",vertex:{module:M,entryPoint:a?"quad":"proxy"},fragment:{module:M,entryPoint:a?"trace":"march",targets:[{format:t,blend:Oa}]},primitive:a?{topology:"triangle-strip",cullMode:"none"}:{cullMode:"front"},depthStencil:{depthWriteEnabled:!0,depthCompare:Ie("less"),format:rt}};return f={module:M,base:x,draw:null,reflected:null,many:null},i.set(v,f),f}const n=s(),[u,c]=await Promise.all([a?null:e.createComputePipelineAsync({layout:"auto",compute:{module:n.module,entryPoint:"prepare"}}),e.createRenderPipelineAsync(n.base)]);n.draw=c;function d(o,v){const f=s(v);return f.draw??=e.createRenderPipeline(f.base),a||!o?f.draw:f.reflected??=e.createRenderPipeline({...f.base,primitive:{cullMode:"front",frontFace:"cw"}})}function h(o,v=!1){const f=s(o),M={...f.base,label:f.base.label+" · instanced",vertex:{module:f.module,entryPoint:a?"quadMany":"proxyMany"},fragment:{module:f.module,entryPoint:a?"traceMany":"marchMany",targets:[{format:t,blend:Oa}]}};return a||!v?f.many??=e.createRenderPipeline(M):f.manyReflected??=e.createRenderPipeline({...M,primitive:{cullMode:"front",frontFace:"cw"}})}return{device:e,format:t,fieldMode:r,compute:u,fieldDraw:d,fieldDrawMany:h}}const vr=new xe;function vo(e,t,r,a){e.getCenter(vr);const i=.5*e.min.distanceTo(e.max),s=Math.hypot(t[16]-vr.x,t[17]-vr.y,t[18]-vr.z);return s>i&&2*i/s*r<a}const yo={ellipsoid:0,taper:1,membrane:2,box:3,torus:4,sweep:5,cone:6,bell:7};function ys(e,t,r,a=0){const{device:i,compute:s}=e,n=e.fieldMode==="portable",u=n?new Float32Array(52):null,c=n?new Ee:null,d=n?new Ee:null,h=i.createBuffer({label:"Field actor camera",size:n?208:144,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=n?32:12,v=Da(t.count,24,t.count>=256?12:4),f=Da(t.groups.length,o),M=v.data,x=f.data,l=new Array(t.count),p=new Float64Array(t.count),y=(K,re)=>i.createBuffer({size:K,label:re,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),w=y(M.byteLength,"Lucid field parameters"),S=new Float32Array(t.count*8),P=y(S.byteLength,"Field rest frames"),_=new Array(t.count),A=hs(S,8),g=y(x.byteLength,"Local Boolean operations"),z=96,m=n?null:y(t.groups.length*z,"Computed ray intervals"),k=(K,re)=>i.createBindGroup({layout:K.getBindGroupLayout(0),entries:re.map(([ce,ue,fe=0])=>({binding:ce,resource:{buffer:ue,offset:fe}}))}),q=[];function E(K){return q[K]??=k(s,[[1,w],[2,g,K*64*o*4],[4,m,K*64*z]])}const R=a?new Float32Array(qr+a*pa(n)):null,L=R?new Uint32Array(R.buffer,0,qr):null,C=R?y(R.byteLength,"Field fleet poses"):null,U=new Map;let O=null,D=null,B=!1;const F=t.groups.length*8;function I(K,re){const ce=K.profile?"profile":"",ue=U.get(ce),fe=a?e.fieldDrawMany(K,r):e.fieldDraw(r,K);if(ue&&ue.depthView===re&&ue.pipe===fe)return ue;K.profile&&!O&&(O=i.createBuffer({label:"Field profile counters",size:F*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),D=i.createBuffer({size:F*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}));const ge=[[0,h],[1,w],[2,g],[8,P],...n?[]:[[3,m]],...C?[[5,C]]:[]].map(([Te,ze])=>({binding:Te,resource:{buffer:ze}}));ge.push({binding:6,resource:re}),K.profile&&ge.push({binding:7,resource:{buffer:O}});const ke={pipe:fe,group:i.createBindGroup({layout:fe.getBindGroupLayout(0),entries:ge}),depthView:re};return U.set(ce,ke),ke}const Z={frames:0,regions:null},H=new jr,Y=K=>H.intersectsBox(K.bounds);let J=0,Q=1;return{program:t,flipped:r,capacity:a,encode(K,re,ce,ue=null,fe=0,ge=!0){ce&&H.setFromProjectionMatrix(ce,Ht),J=0;const ke=t.visibleGroups??t.groups;if(ce&&!ge&&!t.gpuSkin&&!ke.some(Y))return;let Te=1/0,ze=0;const X=fe>0?t.minPixels??0:0;for(const ve of ke){if(ce&&ge&&!Y(ve)||X&&vo(ve.bounds,re,fe,X))continue;let Pe=ve.offset;const N=l[Pe]!==ve;if(f.needsPack(J,ve,ve.boundsVersion,N)){Te=Math.min(Te,J),ze=J+1;const ie=J*o;n?(ei(ve,x,ie),ve.min.toArray(x,ie+24),ve.max.toArray(x,ie+28)):(ve.min.toArray(x,ie),ve.max.toArray(x,ie+4)),x[ie+3]=ve.fade??0,x[ie+8]=ve.offset,x[ie+9]=ve.shapes.length,x[ie+10]=ve.op==="smoothUnion"?1:ve.op.endsWith("ubtract")?2:3,x[ie+11]=ve.op.startsWith("smooth")?ve.k:0}if(J++,!(!N&&p[Pe]===ve.version)){l[Pe]=ve,p[Pe]=ve.version;for(const ie of ve.shapes){const Ue=Pe*24;ie.rest&&_[Pe]!==ie&&(_[Pe]=ie,S.set(ie.rest,Pe*8),A.mark(Pe*8)),v.needsPack(Pe++,ie,ie.version)&&(ie.type==="taper"||ie.type==="cone"||ie.type==="membrane"||ie.type==="bell"?ti(ie,M,Ue):ie.type==="sweep"?(ie.a.toArray(M,Ue),ie.b.toArray(M,Ue+4),M[Ue+7]=ie.size.x,ie.size.toArray(M,Ue+16),ie.c.toArray(M,Ue+8)):(ie.center.toArray(M,Ue),ie.quat.toArray(M,Ue+4),ie.size.toArray(M,Ue+8),M[Ue+16]=ie.round??0),M[Ue+3]=yo[ie.type],M[Ue+11]=ie.finish,ie.color.toArray(M,Ue+12),M[Ue+15]=ie.emit,ie.type==="sweep"&&(ie.endColor??ie.color).toArray(M,Ue+20))}}}if(ue&&(Q=ii(R,ue,n),L[0]=J,L[1]=Q,J&&Q&&i.queue.writeBuffer(C,0,R,0,qr+Q*pa(n))),!J)return;n&&ce?(u.set(re),c.copy(ce).invert(),d.makeTranslation(-re[16],-re[17],-re[18]).multiply(c).toArray(u,36)):n&&u.set(re),i.queue.writeBuffer(h,0,u??re),v.flush(i.queue,w),A.flush(i.queue,P);const se=f.flush(i.queue,g),oe=t.gpuSkin?.encode(K,w,i)??!1;if(oe&&(Te=0,ze=J),n||!se&&!oe)return;const he=K.beginComputePass();he.setPipeline(s);const Re=Math.floor(Te/64);he.setBindGroup(0,E(Re)),he.dispatchWorkgroups(Math.ceil(ze/64)-Re),he.end()},draw(K,re={},ce=null){if(!(J&&Q))return!1;const ue=re,{pipe:fe,group:ge}=I(ue,ce);return K.setPipeline(fe),K.setBindGroup(0,ge),J&&Q&&K.draw(n?4:36,J*(a?Q:1)),!!ue.profile&&J>0&&Q>0},get portableInputs(){if(!n)throw Error("Expected portable field records");return{shapes:w,ranges:g,rests:P}},get count(){return J},get instances(){return a?Q:1},clearTally(K){O&&K.clearBuffer(O)},copyTally(K){return!O||B?!1:(K.copyBufferToBuffer(O,0,D,0,F*4),!0)},readTally(){if(!D||B)return;B=!0;const K=J;D.mapAsync(GPUMapMode.READ).then(()=>{const re=new Uint32Array(D.getMappedRange().slice(0));D.unmap();const ce=["invoked","hidden","missed","hit","steps","kept"],ue=t.visibleGroups??t.groups;Z.regions=[];for(let fe=0;fe<K;fe++){const ge={region:fe,shapes:ue[fe]?.shapes.length??0,op:ue[fe]?.op??""};ce.forEach((ke,Te)=>ge[ke]=re[fe*8+Te]),Z.regions.push(ge)}Z.frames++}).catch(()=>{}).finally(()=>B=!1)},profile:Z,dispose(){O?.destroy(),D?.destroy(),C?.destroy(),h.destroy(),w.destroy(),g.destroy(),m?.destroy()}}}async function Ul(e,t=console.error,{onLost:r,atlas:a=!1}={}){const i=await(Qr??=po().catch(X=>{throw Qr=null,X})),{device:s,readback:n,displayFormat:u}=i,c=u,d=a?Ei(s,c):null,h=a?Ui(s,i.format,{maxShift:.03}):null;d&&(d.stats.galleryLayer=h.stats);const o=e.getContext(n?"2d":"webgpu");if(!o)throw Error("Unable to create a WebGPU presentation surface");n||o.configure({device:s,format:c,alphaMode:"opaque"});const v=new Float32Array(36),f=new Float32Array(36),M=new Ee,x=new Ee,l=new Ee,p=new xe,y=new xe,w=new Ee,S=[],P=Kn(s,ms()),_={profile:!1};let A=null,g=null,z,m,k,q,E,R=0,L=0,C=0,U=0,O=!1,D=0;function B(){h?.release(),A?.destroy(),A=g=null,z?.destroy(),m?.destroy(),k?.destroy(),k=null}function F(X,se){B(),R=X,L=se;const oe=[R,L];z=s.createTexture({size:oe,format:rt,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC|(a?GPUTextureUsage.COPY_DST:0)}),n&&(m=s.createTexture({size:oe,format:c,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),k=s.createBuffer({size:Math.ceil(R/64)*256*L,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}))}let I=!1;function Z(X){if(!O){if(!r)return t(X);setTimeout(()=>{!O&&!I&&t(X)},250)}}s.lost.then(X=>{I=!0,!O&&(r?r(X):Z(Error("WebGPU device lost. Reload to resume. "+X.message)))});let H,Y,J,Q,K;const re=no(Za().stats().tier)<1,ce={finish:!0,glow:!0,focus:!0,half:null},ue=()=>ce.half??re,fe=[dr("finish",{about:"The compositor's finish (A: the bare tone transform, B: the look)",get:()=>ce.finish,set:X=>ce.finish=!!X}),dr("glow",{about:"The finish's glow (A: none, B: as the look sets it)",get:()=>ce.glow,set:X=>ce.glow=!!X}),dr("focus",{about:"The finish's depth of field (A: none, B: as the look and tier set it)",get:()=>ce.focus,set:X=>ce.focus=!!X}),dr("halffield",{about:"The SDF fields at half resolution with a depth-aware upsample (A: full resolution, B: half)",get:ue,set:X=>ce.half=!!X})],ge=X=>Z(X.error);s.addEventListener("uncapturederror",ge);function ke(X,se,oe=!1,he=null){const Re=performance.now();H!==X&&(d?.reset(),h&&X.replaceLucid&&X.cleanup(h.release),Y?.dispose(),H=X,Y=X.atlas||X.character&&!X.preset?null:Ln(i,rt));const ve=he?.width??e.width,Pe=he?.height??e.height;(ve!==R||Pe!==L)&&F(ve,Pe),se.coordinateSystem!==Ht&&(se.coordinateSystem=Ht,se.updateProjectionMatrix()),se.updateWorldMatrix(!0,!1);const N=he?null:d,ie=N?.target(R,L);if(N?.held||X.atlas){const ee=he?.texture??(n?m:o.getCurrentTexture()),de=!N?.held&&(!he||he.still)&&i.scene.hdr&&X.atlas.finishes&&ce.finish?se.userData?.comp?.finish:null,me=de&&!de.untouched?de:null;if(me&&(J??=Ma(s,{sceneFormat:i.format,displayFormat:c})),X.atlas?.finishes){const Le=se.userData?.comp?.finish;X.atlas.plain=!!Le?.plain,X.atlas.simple=!!Le?.simple,X.atlas.film=Le?.film,me&&(me.film??=X.atlas.ownFilm)}const ye=N?.held?null:X.atlas.draw(se,ie??ee,me&&J.target(R,L)),be=s.createCommandEncoder();me&&X.atlas.lit&&J.resolve(be,ie??ee,me,{depth:ye,camera:X.atlas.finishes,time:performance.now()/1e3}),N&&N.resolve(be,ee,ye,se,X.atlas?.lens,X.unitsPerMetre);const Ce=Math.ceil(R/64)*256;n&&!he&&be.copyTextureToBuffer({texture:m},{buffer:k,bytesPerRow:Ce},[R,L]),s.queue.submit([be.finish()]),X.renderedBy="webgpu",Te(he,Re,P.channel(he?"headset":"page"),Ce);return}p.setFromMatrixPosition(se.matrixWorld),lr(w.copy(se.projectionMatrix)),M.multiplyMatrices(w,se.matrixWorldInverse);const Ue=cn(X);Ue.update(p);const Me={vp:M,eye:p,origin:Ue.origin,camera:se,world:X,scene:X.scene,width:R,height:L,mirrored:!1,economy:oe,preset:X.preset,time:X.time,programs:[],...X.fieldView?.()},wt=Me.environment==="caldera",Yt=Me.environment==="docklands";wt&&(q??=Hn(s,i.format,rt,Me.economy)),(wt||Yt)&&(E??=Ga(s,i.format,rt));const at=!he?.still&&ue(),Ct=at?gs(R,L)[1]:L;ao(f,Me,oe,Ct);const ht=he?"headset":"page",De=s.createCommandEncoder(),ct=li(De),$e=P.begin(ht,De);Y?.prepare(De,Me);const Xt=ct.triangles;X.crumble?.level?.(p,se,L);for(const ee of X.fieldCharacters??[])ee.level?.(p,se,L);const st=ro(Me);for(;S.length>st.length;)S.pop().dispose();X.renderedBy="webgpu";for(let ee=0;ee<st.length;ee++){const{program:de,matrix:me,flipped:ye,fleet:be}=st[ee],Ce=be?.capacity??0;if((S[ee]?.program!==de||S[ee].flipped!==ye||S[ee].capacity!==Ce)&&(S[ee]?.dispose(),S[ee]=ys(i,de,ye,Ce)),S[ee].name=de.name??st[ee].object?.name??null,be){be.view(M,p),S[ee].encode(De,Fa(v,f,st[ee],{world:X,eye:p,camera:se,height:Ct}),null,be);continue}me?(x.multiplyMatrices(M,me).toArray(f),y.copy(p).applyMatrix4(l.copy(me).invert()).toArray(f,16)):(M.toArray(f),p.toArray(f,16));const Le=oe||i.fieldMode==="portable";S[ee].encode(De,Fa(v,f,st[ee],{world:X,eye:p,camera:se,height:Ct}),me?x:M,null,.5*Ct*w.elements[5],Le)}const bt=he?.texture??(n?m:o.getCurrentTexture()),zt=ie??bt,kt=!he||he.still,Je=kt?se.userData?.comp:null,Dt=i.scene.hdr,Gt=kt&&X.water&&X.underwater?.(p)?X.water:null,Zt=kt?Je?.finish??(Gt?Br:null):Dt?ze.xrFinish??null:null,Xe=Dt||!!Zt;Xe?J??=Ma(s,{sceneFormat:i.format,displayFormat:c}):J?.release(),Je?.style?Q??=Ji(s,c):Q?.release();const Fe=Je?.style?Q.target(R,L):null,Kt=Xe?J.target(R,L):Fe??zt;let je=Xe?Zt??Br:null;je&&!ce.finish?je=Br:je?.glow&&!ce.glow&&(je={...je,glow:null}),je?.focus&&!ce.focus&&(je={...je,focus:!1}),je&&Gt&&(je={...je,water:Gt});const Mt=!!$e&&P.split,cr=!!N||Xe&&J.needsDepth(je)||!!Fe,b=Kt.createView(),T=z.createView();function G(ee,de,me){return De.beginRenderPass({colorAttachments:[{view:b,loadOp:de?"clear":"load",storeOp:"store",clearValue:[.04,.065,.12,1]}],depthStencilAttachment:{view:T,depthClearValue:or,depthLoadOp:de?"clear":"load",depthStoreOp:me&&!cr?"discard":"store"},...$e&&ee>=0&&{timestampWrites:$e.writes(ee)}})}const V=S.some(ee=>ee.count>0&&ee.instances>0),W=V&&at,j=Mt||W&&!!$e,ae=[];function te(){let ee=G(ps,!0,!Mt&&!V);wt?Me.landscape&&q.draw(ee,Me):(!Me.preset||Me.preset.customSky)&&(ee.setPipeline(i.studio),ee.draw(3));let de=null;if(W){Y?.draw(ee,Me,!0),ee.end(),K??=uo(s,i.format,rt);const me=K.prepare(De,z,R,L);if(_.profile)for(const be of S)be.clearTally(De);const ye=De.beginRenderPass(K.fieldPass(me,$e?.writes(Kr)));Y?.drawFields(ye,Me);for(const be of S)be.draw(ye,_,me.meshView)&&ae.push(be);ye.end(),ee=G(j?$r:-1,!1,!0),K.composite(ee,me)}else{if(Mt||V){if(Y?.draw(ee,Me,!0),ee.end(),V&&(A??=s.createTexture({label:"Scene depth for the SDF fields",size:[R,L],format:rt,usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING}),g??=A.createView(),De.copyTextureToTexture({texture:z},{texture:A},[R,L]),de=g,_.profile))for(const me of S)me.clearTally(De);ee=Mt?G(Kr,!1,!1):G(-1,!1,!0),Y?.drawFields(ee,Me)}else Y?.draw(ee,Me);for(const me of S)me.draw(ee,_,de)&&ae.push(me);Mt&&(ee.end(),ee=G($r,!1,!0))}if($e&&(P.apart=j),Y?.finish(ee,Me),wt&&Me.effects&&E.draw(ee,Me),Yt&&Me.effects&&(Me.pose.fire>.001||Me.lure.visible)){const me=Me.actor.matrixWorld;E.draw(ee,{...Me,vp:x.multiplyMatrices(M,me),eye:y.copy(p).applyMatrix4(l.copy(me).invert())})}if(!Yt&&!wt&&X.fires?.size)for(const me of X.fires){const ye=me();if(!(ye.pose.fire>.001))continue;E??=Ga(s,i.format,rt);const be=ye.actor.matrixWorld;E.draw(ee,{...Me,...ye,vp:x.multiplyMatrices(M,be),eye:y.copy(p).applyMatrix4(l.copy(be).invert())});break}ee.end()}const $=N&&X.replaceLucid&&X.objects.get("sdf");if($?.lucidField&&!$.lucidAnimated&&$.visible&&$.material.visible&&Me.environment==="studio"&&!Me.preset&&!X.globe&&!Me.scene.fog&&X.objects.size===1&&!st.length&&!X.fires?.size&&se.isPerspectiveCamera&&Kt!==Fe){const ee=se.matrixWorld.elements,de=ts(w),me={eye:p.toArray(),rt:ee.slice(0,3),up:ee.slice(4,7),fw:ee.slice(8,11).map(be=>-be),lens:de.slice(0,4),depth:de.slice(4)},ye=[X.revision,$.id,$.editRevision,$.material.version,...$.matrixWorld.elements].join("/");h.draw(De,me,Kt,z,ye,te,N.mode==="live")}else h?.stats.bytes&&h.release(),te();const ne=ae.filter(ee=>ee.copyTally(De));Me.readDriftPick?.(De),Xe&&J.resolve(De,Fe??zt,je,{depth:cr?z:null,camera:se,metres:Je?.styleFrame?.metres??1,dpr:Je?.styleFrame?.dpr??1,time:performance.now()/1e3}),Fe&&Q.resolve(De,zt,Je.style,z,se,Je.styleFrame),N?.resolve(De,bt,z,se,null,X.unitsPerMetre);const we=Math.ceil(R/64)*256;n&&!he&&De.copyTextureToBuffer({texture:m},{buffer:k,bytesPerRow:we},[R,L]),P.finish($e,De);const pe=performance.now();s.queue.submit([De.finish()]),P.collect($e);for(const ee of ne)ee.readTally();const le=P.channel(ht);le.encode.add(performance.now()-Re),le.draws.add(ct.draws),le.triangles.add(ct.triangles),le.indirect=ct.indirect,ze.panel||Xa()?.drawn(ct.triangles-Xt),Te(he,pe,le,we)}function Te(X,se,oe,he){if(C++,!n||X){s.queue.onSubmittedWorkDone().catch(Z).finally(()=>{C--;const Pe=performance.now(),N=Pe-se;oe.queue.add(N),C===0&&(U=N>30?Pe+Math.min(12,N*.18):0)});return}const Re=k,ve=++D;Re.mapAsync(GPUMapMode.READ).then(()=>{if(O||ve!==D)return;const Pe=new Uint8ClampedArray(Re.getMappedRange()),N=new ImageData(R,L);for(let ie=0;ie<L;ie++)N.data.set(Pe.subarray(ie*he,ie*he+R*4),ie*R*4);Re.unmap(),o.putImageData(N,0,0)}).catch(Z).finally(()=>C--)}const ze={device:s,format:c,atlas:d,galleryLayer:h,scene:i.scene,xrFinish:null,software:i.software,xrCompatible:i.xrCompatible,adapter:i.adapter,fieldMode:i.fieldMode,fieldTest:i.fieldTest,fieldWarning:i.fieldWarning,readback:n,render:ke,async still(X,se,oe,he){const Re=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC,ve=s.createTexture({label:"Still",size:[oe,he],format:c,usage:Re}),Pe=Math.ceil(oe/64)*256,N=s.createBuffer({label:"Still",size:Pe*he,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{ke(X,se,!1,{still:!0,texture:ve,width:oe,height:he});const ie=s.createCommandEncoder({label:"Still"});return ie.copyTextureToBuffer({texture:ve},{buffer:N,bytesPerRow:Pe},[oe,he]),s.queue.submit([ie.finish()]),await N.mapAsync(GPUMapMode.READ),new ImageData(mo(new Uint8Array(N.getMappedRange()),oe,he,Pe,/^bgra/.test(c)),oe,he)}finally{ve.destroy(),N.destroy()}},timing:P,fieldOptions:_,get halfFields(){return ue()},fieldProfile(){return S.map((X,se)=>({batch:se,name:X.name,primitives:X.program.count,active:X.count,instances:X.instances,regions:X.count?X.profile.regions:[],frames:X.profile.frames}))},get headsetBusy(){return C>0||performance.now()<U},get pending(){return C},get busy(){return C>=(i.software?1:2)},dispose(){O=!0,d?.dispose(),s.removeEventListener("uncapturederror",ge),Y?.dispose();for(const X of S)X.dispose();B(),q?.dispose(),E?.dispose(),J?.dispose(),K?.dispose();for(const X of fe)X();Q?.release(),P.dispose(),n||o.unconfigure()}};return ze}async function xo(e){const t=p=>({type:"sphere",params:{r:.44},transform:{translate:[p,0,0]},material:{color:[.8,.5,.2]}}),r=As({fieldVersion:1,root:{type:"union",children:[t(-.76),{type:"smoothUnion",k:.09,children:[t(.65),t(.87)]}]}}),{device:a,format:i}=e,s=new Ya(50,2,.1,10);s.coordinateSystem=Ht,s.position.z=3,s.updateProjectionMatrix(),s.updateMatrixWorld();const n=lr(s.projectionMatrix.clone()),u=new Ee().multiplyMatrices(n,s.matrixWorldInverse),c=new Float32Array(36);u.toArray(c),s.position.toArray(c,16),c[33]=5e-4;const d=ys(e,r,!1),h=[48,24],o=a.createTexture({format:i,size:h,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),v=a.createTexture({format:rt,size:h,usage:GPUTextureUsage.RENDER_ATTACHMENT}),f=a.createTexture({format:rt,size:h,usage:GPUTextureUsage.TEXTURE_BINDING}),M=/16float/.test(i)?8:4,x=512,l=a.createBuffer({size:h[1]*x,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{const p=a.createCommandEncoder();d.encode(p,c,u);const y=p.beginRenderPass({colorAttachments:[{view:o.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:v.createView(),depthClearValue:or,depthLoadOp:"clear",depthStoreOp:"discard"}});d.draw(y,{},f.createView()),y.end(),p.copyTextureToBuffer({texture:o},{buffer:l,bytesPerRow:x},h),a.queue.submit([p.finish()]),await l.mapAsync(GPUMapMode.READ);const w=new Uint8Array(l.getMappedRange()),S=[0,0];for(let _=0;_<h[1];_++)for(let A=0;A<h[0];A++){const g=x*_+M*A;(M===4&&!/float/.test(i)?w[g+3]&&w[g+1]>4:w.subarray(g,g+M).some(m=>m))&&S[+(A>=24)]++}const P=S.every(_=>_>=20&&_<=130);return{ok:P,summary:(P?"pass ":"failed ")+S.join("/")+" pixels"}}finally{d.dispose(),o.destroy(),v.destroy(),f.destroy(),l.destroy()}}function Wt(e,t,r){const a=document.createElement(e);return t&&(a.className=t),r!=null&&(a.textContent=r),a}const wo=(e,t)=>Wt("div",e,t),bo=e=>ci(e,{"aria-hidden":!0});function Cl(e,t,r,a,i){const s=Wt("button");return s.type="button",s.title=e,s.setAttribute("aria-label",e),i&&(s.id="node-"+i),t&&s.append(bo(t)),a&&s.append(Wt("span","",a)),s.onclick=r,s}const Dl={field:"#80ead4",scalar:"#c2acff",vector:"#76bfef",color:"#ffb178",boolean:"#f595bc",text:"#f1d486"},Gl=e=>e[0]?.toUpperCase()+e.slice(1),zo=e=>Array.isArray(e)?e.join(", "):typeof e=="object"?JSON.stringify(e):String(e??"");function ko(e){return e.data.step>0?e.data.step:e.data.units==="count"||/(?:count|octaves)$/i.test(e.name)?1:"any"}function Fr(e){if(!Number.isFinite(e))return e;const t=Number(e.toPrecision(4));return String(t).length>5&&Math.abs(t)<1e3?Number(e.toPrecision(3)):Math.abs(e)>=1e3?Math.round(e):t}function Ll(e,t,r,a,i=e.name+" · "+t.name){const s=wo("ne-values"),{value:n,type:u}=t;if(!t.editable){const f=zo(n);return s.textContent=f,s.title=f,s}function c(f,M=""){const x=Wt("input");return x.type=f,x.setAttribute("aria-label",i+M),x.title=i+M,x.onkeydown=l=>{l.key==="Enter"&&x.blur(),l.key==="Escape"&&(l.preventDefault(),v(),x.blur())},s.append(x),x}let d=n,h=e.data;function o(f){r(f)?d=f:a(),v()}let v;if(u==="boolean"){const f=c("checkbox");f.onchange=()=>o(f.checked),v=()=>f.checked=!!d}else if(t.name==="material.finish"||e.op==="mirror"&&t.name==="axis"){const f=Wt("select");f.setAttribute("aria-label",i);const M=t.name==="material.finish"?[..._s]:["x","y","z","xy","xz","yz","xyz"];M.includes(d)||M.unshift(d);for(const x of M)f.append(Wt("option","",x));f.onchange=()=>o(f.value),s.append(f),v=()=>f.value=d}else if(u==="text"){const f=c("text");f.onchange=()=>o(f.value),v=()=>f.value=d??""}else{const f=Array.isArray(n),M=u==="color"&&f&&n.length===3?c("color"):null,x=e.kind==="Parameter"&&t.name==="value",l=["count","octaves"].includes(t.name);M&&(M.onchange=()=>o([1,3,5].map(w=>parseInt(M.value.slice(w,w+2),16)/255)));const p=w=>f?d[w]:d,y=(f?n:[n]).map((w,S)=>{const P=f?" "+((u==="color"?"RGBA":"XYZW")[S]??String(S+1)):"",_=c("number",P);_.step="any",_.addEventListener("focus",()=>{Number(_.value)===Fr(p(S))&&(_.value=p(S)??"",_.select())}),_.addEventListener("blur",()=>{Number(_.value)===p(S)&&(_.value=Fr(p(S)))});function A(g){if(!f)return g;const z=d.slice();return z[S]=g,z}return _.onchange=()=>Number.isFinite(_.valueAsNumber)?o(A(_.valueAsNumber)):v(),fi(_,{value:()=>p(S),min:l?1:void 0,step:x?ko(e):l?1:"any",interval:90,preview:g=>a(A(g)),commit:g=>o(A(g)),cancel(){v(),a()}}),_.addEventListener("keydown",g=>{if(!["ArrowUp","ArrowDown"].includes(g.key))return;g.preventDefault();const z=(g.key==="ArrowUp"?1:-1)*(g.shiftKey?1:g.altKey?.01:.1);_.value=Number((Number(_.value)+z).toFixed(8)),_.onchange()}),_});v=()=>{y.forEach((w,S)=>{if(w.value=(w===document.activeElement?p(S):Fr(p(S)))??"",x)for(const P of["min","max"]){const _=Array.isArray(h[P])?h[P][S]:h[P];w[P]=Number.isFinite(_)?_:""}}),M&&(M.value="#"+d.map(w=>Math.round(Math.min(1,Math.max(0,w))*255).toString(16).padStart(2,"0")).join(""))}}return s.updateValue=(f,M=h)=>{h=M,d=f,v()},v(),s}const Mo=232,ra=32,xs=46,Po=xs+ra/2,Bl=e=>Po+ra*(e+1),rr=e=>xs+(e.ports.length+1)*ra+8;function Fl({nodes:e,root:t}){const r=new Set,a=new Set,i=[],s=new Map;function n(o){if(r.has(o)||!e.has(o))return;r.add(o),a.add(o);const v=e.get(o).inputs.map(f=>f.from).filter(f=>!a.has(f));s.set(o,v),v.forEach(n),a.delete(o),i.push(o)}n(t);for(const o of e.values())o.outputs.length||n(o.id);e.forEach(o=>n(o.id));const u=new Map,c=[];for(const o of i.reverse()){const v=u.get(o)??0;(c[v]??=[]).unshift(e.get(o));for(const f of s.get(o))u.set(f,Math.max(v+1,u.get(f)??0))}const d=new Map;c.forEach((o,v)=>{let M=-(o.reduce((x,l)=>x+rr(l)+38,0)-38)/2;for(const x of o)d.set(x.id,{x:-v*(Mo+90),y:M}),M+=rr(x)+38});function h(o,v){const f=o.map(l=>{const y=(v?l.inputs:l.outputs).map(w=>{const S=e.get(v?w.from:w.to);return d.get(S.id).y+rr(S)/2});return{n:l,y:y.length?y.reduce((w,S)=>w+S)/y.length-rr(l)/2:d.get(l.id).y}});let M=-1/0,x=0;for(const{n:l,y:p}of f){const y=Math.max(p,M);x+=y-p,d.get(l.id).y=y,M=y+rr(l)+38}for(const l of o)d.get(l.id).y=Math.round(d.get(l.id).y-x/o.length)}for(let o=c.length-2;o>=0;o--)h(c[o],!0);for(let o=1;o<c.length;o++)h(c[o],!1);return d}const ws=(e,t)=>Math.max(48,Math.abs(e.x-t.x)*.46);function Ol(e,t){const r=Math.atan2(t.y-e.y,t.x-e.x-ws(e,t))*180/Math.PI;return`translate(${(e.x+t.x)/2} ${(e.y+t.y)/2}) rotate(${r})`}function jl(e,t){const r=ws(e,t);return"M "+e.x+" "+e.y+" C "+(e.x+r)+" "+e.y+" "+(t.x-r)+" "+t.y+" "+t.x+" "+t.y}const So=["/params/senseHeat","/params/senseImpact","/rig/derived/stimulus","/params/temper","/rig/derived/fury","/params/wings","/rig/derived/display","/params/intensity","/rig/derived/flame"];function Nl(e,t,r,a,i){const s=e.get(t);if(!s)return{ids:new Set,page:0,pages:1};const n=new Set([t]),u=[...new Set(s.inputs.map(v=>v.from))],c=[...new Set(s.outputs.map(v=>v.to))],d=u.concat(c),h=64,o=i?1:Math.max(1,Math.ceil(d.length/h));if(r=Math.max(0,Math.min(r,o-1)),i){for(const v of So)e.has(v)&&n.add(v);for(const v of n)for(const{from:f}of e.get(v).inputs){const M=e.get(f);M&&M.output!=="field"&&n.add(f)}}else{for(const v of d.slice(r*h,r*h+h))n.add(v);if(d.length<=24)for(const v of u){const f=e.get(v).inputs.find(M=>M.kind==="definition");f&&n.add(f.from)}}for(const v of a)e.has(v)&&n.add(v);return{ids:n,page:r,pages:o}}const ja={type:"change"},aa={type:"start"},bs={type:"end"},yr=new Ls,Na=new Bs,To=Math.cos(70*Et.DEG2RAD),Ge=new xe,Ye=2*Math.PI,qe={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Or=1e-6;class Il extends Gs{constructor(t,r=null){super(t,r),this.state=qe.NONE,this.target=new xe,this.cursor=new xe,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Vt.ROTATE,MIDDLE:Vt.DOLLY,RIGHT:Vt.PAN},this.touches={ONE:Nt.ROTATE,TWO:Nt.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new xe,this._lastQuaternion=new fa,this._lastTargetPosition=new xe,this._quat=new fa().setFromUnitVectors(t.up,new xe(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new ua,this._sphericalDelta=new ua,this._scale=1,this._panOffset=new xe,this._rotateStart=new tt,this._rotateEnd=new tt,this._rotateDelta=new tt,this._panStart=new tt,this._panEnd=new tt,this._panDelta=new tt,this._dollyStart=new tt,this._dollyEnd=new tt,this._dollyDelta=new tt,this._dollyDirection=new xe,this._mouse=new tt,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=_o.bind(this),this._onPointerDown=Ao.bind(this),this._onPointerUp=qo.bind(this),this._onContextMenu=Lo.bind(this),this._onMouseWheel=Uo.bind(this),this._onKeyDown=Co.bind(this),this._onTouchStart=Do.bind(this),this._onTouchMove=Go.bind(this),this._onMouseDown=Eo.bind(this),this._onMouseMove=Ro.bind(this),this._interceptControlDown=Bo.bind(this),this._interceptControlUp=Fo.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}connect(t){super.connect(t),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(ja),this.update(),this.state=qe.NONE}update(t=null){const r=this.object.position;Ge.copy(r).sub(this.target),Ge.applyQuaternion(this._quat),this._spherical.setFromVector3(Ge),this.autoRotate&&this.state===qe.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let a=this.minAzimuthAngle,i=this.maxAzimuthAngle;isFinite(a)&&isFinite(i)&&(a<-Math.PI?a+=Ye:a>Math.PI&&(a-=Ye),i<-Math.PI?i+=Ye:i>Math.PI&&(i-=Ye),a<=i?this._spherical.theta=Math.max(a,Math.min(i,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(a+i)/2?Math.max(a,this._spherical.theta):Math.min(i,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let s=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const n=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),s=n!=this._spherical.radius}if(Ge.setFromSpherical(this._spherical),Ge.applyQuaternion(this._quatInverse),r.copy(this.target).add(Ge),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let n=null;if(this.object.isPerspectiveCamera){const u=Ge.length();n=this._clampDistance(u*this._scale);const c=u-n;this.object.position.addScaledVector(this._dollyDirection,c),this.object.updateMatrixWorld(),s=!!c}else if(this.object.isOrthographicCamera){const u=new xe(this._mouse.x,this._mouse.y,0);u.unproject(this.object);const c=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),s=c!==this.object.zoom;const d=new xe(this._mouse.x,this._mouse.y,0);d.unproject(this.object),this.object.position.sub(d).add(u),this.object.updateMatrixWorld(),n=Ge.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;n!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(n).add(this.object.position):(yr.origin.copy(this.object.position),yr.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(yr.direction))<To?this.object.lookAt(this.target):(Na.setFromNormalAndCoplanarPoint(this.object.up,this.target),yr.intersectPlane(Na,this.target))))}else if(this.object.isOrthographicCamera){const n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),n!==this.object.zoom&&(this.object.updateProjectionMatrix(),s=!0)}return this._scale=1,this._performCursorZoom=!1,s||this._lastPosition.distanceToSquared(this.object.position)>Or||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Or||this._lastTargetPosition.distanceToSquared(this.target)>Or?(this.dispatchEvent(ja),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?Ye/60*this.autoRotateSpeed*t:Ye/60/60*this.autoRotateSpeed}_getZoomScale(t){const r=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*r)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,r){Ge.setFromMatrixColumn(r,0),Ge.multiplyScalar(-t),this._panOffset.add(Ge)}_panUp(t,r){this.screenSpacePanning===!0?Ge.setFromMatrixColumn(r,1):(Ge.setFromMatrixColumn(r,0),Ge.crossVectors(this.object.up,Ge)),Ge.multiplyScalar(t),this._panOffset.add(Ge)}_pan(t,r){const a=this.domElement;if(this.object.isPerspectiveCamera){const i=this.object.position;Ge.copy(i).sub(this.target);let s=Ge.length();s*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*s/a.clientHeight,this.object.matrix),this._panUp(2*r*s/a.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/a.clientWidth,this.object.matrix),this._panUp(r*(this.object.top-this.object.bottom)/this.object.zoom/a.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,r){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const a=this.domElement.getBoundingClientRect(),i=t-a.left,s=r-a.top,n=a.width,u=a.height;this._mouse.x=i/n*2-1,this._mouse.y=-(s/u)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientX),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const r=this.domElement;this._rotateLeft(Ye*this._rotateDelta.x/r.clientHeight),this._rotateUp(Ye*this._rotateDelta.y/r.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let r=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(Ye*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),r=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(-Ye*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),r=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(Ye*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),r=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(-Ye*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),r=!0;break}r&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{const r=this._getSecondPointerPosition(t),a=.5*(t.pageX+r.x),i=.5*(t.pageY+r.y);this._rotateStart.set(a,i)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{const r=this._getSecondPointerPosition(t),a=.5*(t.pageX+r.x),i=.5*(t.pageY+r.y);this._panStart.set(a,i)}}_handleTouchStartDolly(t){const r=this._getSecondPointerPosition(t),a=t.pageX-r.x,i=t.pageY-r.y,s=Math.sqrt(a*a+i*i);this._dollyStart.set(0,s)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{const a=this._getSecondPointerPosition(t),i=.5*(t.pageX+a.x),s=.5*(t.pageY+a.y);this._rotateEnd.set(i,s)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const r=this.domElement;this._rotateLeft(Ye*this._rotateDelta.x/r.clientHeight),this._rotateUp(Ye*this._rotateDelta.y/r.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{const r=this._getSecondPointerPosition(t),a=.5*(t.pageX+r.x),i=.5*(t.pageY+r.y);this._panEnd.set(a,i)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){const r=this._getSecondPointerPosition(t),a=t.pageX-r.x,i=t.pageY-r.y,s=Math.sqrt(a*a+i*i);this._dollyEnd.set(0,s),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const n=(t.pageX+r.x)*.5,u=(t.pageY+r.y)*.5;this._updateZoomParameters(n,u)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let r=0;r<this._pointers.length;r++)if(this._pointers[r]==t.pointerId){this._pointers.splice(r,1);return}}_isTrackingPointer(t){for(let r=0;r<this._pointers.length;r++)if(this._pointers[r]==t.pointerId)return!0;return!1}_trackPointer(t){let r=this._pointerPositions[t.pointerId];r===void 0&&(r=new tt,this._pointerPositions[t.pointerId]=r),r.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){const r=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[r]}_customWheelEvent(t){const r=t.deltaMode,a={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(r){case 1:a.deltaY*=16;break;case 2:a.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(a.deltaY*=10),a}}function Ao(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType==="touch"?this._onTouchStart(e):this._onMouseDown(e)))}function _o(e){this.enabled!==!1&&(e.pointerType==="touch"?this._onTouchMove(e):this._onMouseMove(e))}function qo(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(bs),this.state=qe.NONE;break;case 1:const t=this._pointers[0],r=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:r.x,pageY:r.y});break}}function Eo(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Vt.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=qe.DOLLY;break;case Vt.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=qe.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=qe.ROTATE}break;case Vt.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=qe.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=qe.PAN}break;default:this.state=qe.NONE}this.state!==qe.NONE&&this.dispatchEvent(aa)}function Ro(e){switch(this.state){case qe.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case qe.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case qe.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e);break}}function Uo(e){this.enabled===!1||this.enableZoom===!1||this.state!==qe.NONE||(e.preventDefault(),this.dispatchEvent(aa),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(bs))}function Co(e){this.enabled!==!1&&this._handleKeyDown(e)}function Do(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case Nt.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=qe.TOUCH_ROTATE;break;case Nt.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=qe.TOUCH_PAN;break;default:this.state=qe.NONE}break;case 2:switch(this.touches.TWO){case Nt.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=qe.TOUCH_DOLLY_PAN;break;case Nt.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=qe.TOUCH_DOLLY_ROTATE;break;default:this.state=qe.NONE}break;default:this.state=qe.NONE}this.state!==qe.NONE&&this.dispatchEvent(aa)}function Go(e){switch(this._trackPointer(e),this.state){case qe.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case qe.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case qe.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case qe.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=qe.NONE}}function Lo(e){this.enabled!==!1&&e.preventDefault()}function Bo(e){e.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function Fo(e){e.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}const It=[1e3,900,810,729,656,590,531,478,430,387,348,313,278].map(e=>e/1e3),ft=7,Ia=e=>({k:e,good:e,trial:0,wait:0,tries:0,bad:0});function Oo({k:e,good:t,trial:r,wait:a,tries:i,bad:s},n){return{k:0<n?0<r?t:Math.min(12,e+n):0<a?e:0<e?Math.max(0,e-(0<i?1:2)):0,good:0<n?(0<r,t):0<a?t:0<e?e:t,trial:0<n?(0<r,0):0<a?Math.max(0,r-1):0<e?8:Math.max(0,r-1),wait:0<n?0<r?4*2**Math.min(i,4):3:0<a?Math.max(0,a-1):0<e?1:0,tries:0<n?0<r?i+1:i:0<a?i:0<e?s<e?i:0:i,bad:0<n?0<r?e:s:(0<a||0<e,s)}}const Va=e=>{const t=It.findIndex(r=>r<=e+1e-6);return t<0?It.length-1:t};class Vl{constructor(t=60,{headset:r=/Oculus|Meta[ -]?Quest|\bQuest\b/i.test(globalThis.navigator?.userAgent)}={}){this.target=t,this.headset=r,this.forced=!1,this.economy=!1,this.rest=this.skip=0,this.begin()}begin(t=1){this.headset&&!this.forced?(this.economy=!1,this.scale=Math.min(t,.75)):(this.plan=Ia(this.forced?ft-1:this.economy?ft:Va(t)),this.scale=It[this.plan.k]),this.capped||(this.goal=this.target),this.held=this.from=0,this.reset()}setLite(t){this.forced=this.economy=t,this.begin()}reset(){this.window=this.frames=this.slow=this.fast=this.steady=0,this.longest=this.trial=this.cooldown=this.short=0}sample(t){if(!Number.isFinite(t)||t<=0||t>2)return;if(!this.headset&&this.rest>0)return void(this.rest-=t);if(this.skip>0)return void this.skip--;if(this.window+=t,this.frames++,this.longest=Math.max(this.longest,t),this.headset&&!this.forced){if(this.window<.85||this.frames<5)return;const n=this.frames/this.window,u=this.longest>this.window/2;this.window=this.frames=this.longest=0,u||this.sampleHeadset(n);return}if(this.goal>this.target&&(this.goal=this.target),t<.75/this.goal&&this.short++,!(this.plan.trial===8&&this.frames>=6&&this.window>1.5*this.frames/this.goal)&&(this.window<.6||this.frames<5))return;const a=this.frames/this.window,i=this.longest>this.window/2,s=this.short>this.frames/5;this.window=this.frames=this.longest=this.short=0,!i&&(s&&(this.capped=!1),this.pace(a))}pace(t){this.scale!==It[this.plan.k]&&(this.plan=Ia(Va(this.scale))),t>1.15*this.goal&&(this.goal=Math.min(this.target,t));const{k:r,trial:a}=this.plan,i=Math.min(20,.79*this.goal),s=t<(r<ft-1?.9*this.goal:i);let n=0;s&&a&&t>.9*this.held?this.cap(t):s?(a||(this.from||=t),n=Math.max(1,Math.round(.5*Math.log(t/this.goal)/Math.log(.81))),t>=i?n=Math.min(n,ft-1-r):t<12&&(n=Math.max(n,ft+1-r)),a||(this.held=0)):(r===ft-1&&this.from&&t<.9*this.goal&&t<1.2*this.from&&this.cap(t),r<=ft-1&&(this.from=0),this.held=Math.max(this.held,t)),this.plan=Oo(this.plan,n),this.plan.k!==r&&(this.skip=2),this.scale=It[this.plan.k],this.economy=this.forced||this.plan.k>=ft}cap(t){this.goal=Math.min(this.goal,t),this.capped=!0}sampleHeadset(t){const r=Math.min(this.target,30);this.slow=t<r*.74?this.slow+1:0,this.steady=t>=r*.78?this.steady+1:0,this.fast=t>=r*.95?this.fast+1:0,this.trial&&this.trial--,this.cooldown&&this.cooldown--;const a=t<r*.5;if(a||this.slow>=2)this.trial&&(this.cooldown=18),(this.economy||a)&&(this.scale=Math.max(.5,this.scale-(a?.25:.125))),this.economy=!0;else if(!this.cooldown){const i=this.fast>=3?1:this.steady>=3?.75:0;if(this.scale<i)this.scale=Math.min(i,this.scale+.125);else if(this.scale===1&&this.economy&&this.fast>=6)this.economy=!1;else return;this.trial=4,this.fast=this.steady=0}}ratio({width:t,height:r,dpr:a,manual:i,full:s,software:n,character:u,minScale:c=0}){const d=Math.min(a,1.5);if(i!=null)return d*i;const h=t*r,o=this.scale;let v=d*(s?1:Math.max(c,o));if(this.headset&&!this.forced&&!s){const f=Math.min(d,Math.sqrt(921600/h)),M=Math.min(d,Math.sqrt(640*360/h));v=Math.max(M,f*Math.max(c,this.scale))}else if(this.economy&&(!s||this.forced)){const f=Math.min(a,1.1,Math.sqrt(48e4/h));v=this.forced?f*(s?1:o):Math.min(d*o,f*o/It[ft])}return n&&(v=Math.min(v,Math.sqrt((s?48e4:u?92e3:175e3)/h))),v}}export{Bl as $,jl as A,ao as B,yl as C,ro as D,ll as E,Fa as F,ml as G,yi as H,vl as I,xl as J,gl as K,Pa as L,bl as M,zl as N,Il as O,Fl as P,rr as Q,Vl as R,kl as S,So as T,ko as U,Ll as V,El as W,Nl as X,Dl as Y,Gl as Z,Ol as _,fl as a,Po as a0,Ui as a1,ds as a2,ys as a3,Li as a4,Gi as a5,Oi as a6,Fi as a7,Bi as a8,Tl as a9,Sl as b,ul as c,pl as d,wl as e,cl as f,hl as g,Ul as h,on as i,Xi as j,Rl as k,Al as l,ql as m,Hi as n,Wt as o,wo as p,Cl as q,Pl as r,dl as s,_l as t,Ml as u,bo as v,ui as w,Mo as x,ra as y,xs as z};
