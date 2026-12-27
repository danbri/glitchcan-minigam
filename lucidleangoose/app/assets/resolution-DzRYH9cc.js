import{i as zs,s as ks,w as Ms,a as na,m as Ps,g as Ss,j as oa,d as Ts}from"./field-program-BwrRTR9X.js";import"./three.module-CwhKuCZI.js";import{D as Ct,d as je,a as nr,r as or,F as Qr,N as As}from"./depth-BBJ8Gq3n.js";import{V as ye,a as _e,B as Ia,F as br,C as dt,x as Or,v as la,W as Ht,y as _s,z as Va,f as qs,A as rr,u as Rt,g as Wa,D as Es,E as Rs,L as Us,J as Cs,K as Vt,T as Nt,Q as ca,X as fa,i as tt,R as Ds,w as Gs}from"./three.core-_ihabr3U.js";import{s as lt,i as wt,c as Bs,a as Ls}from"./gpu-lucid-UoHnXixw.js";import{b as Fs,p as Ha,s as Ya}from"./governor-CuwHxYLv.js";import{r as ur}from"./ab-toggles-CkDpG-It.js";import{r as Os,l as js,s as zr,b as Ot}from"./rook-flight-BDUXPV9q.js";import{e as Ns,E as Is,w as ua,a as _r}from"./emissive-CshOxSaQ.js";import{g as Vs,f as Ws,c as Hs}from"./gpu-facade-_DJ84jsO.js";import{w as Ys}from"./night-windows-BvaJx4Dz.js";import{D as Xs,a as Zs}from"./drift-cells-CL-5i7N-.js";import{c as Ks,a as jr,g as da,m as $s}from"./mirror-portal-PZDzZ7El.js";import{b as Qs,c as Js}from"./field-sample-C3xP6CMh.js";import{r as Jr}from"./nature-CLR9ak_1.js";import{S as ei}from"./SimplexNoise-CP3rPkJS.js";import{c as ti}from"./field-character-CpPUswUn.js";import{f as ri,F as qr,p as ha,a as ai}from"./field-fleet-Br_6wBe_.js";import{l as si}from"./sun-sky-Bu9EHR3N.js";import{t as ii,c as ni}from"./draw-count-dc8FI4_C.js";import{c as oi,s as li}from"./scalar-scrub-B3OguQgs.js";const Et={draws:120,trianglesPerEye:75e4,textureMB:256,targetHz:90},Xa=e=>new URLSearchParams(e??""),Qo=1100;function Jo(e,t,r){const a=Xa(r).get("xrhz");if(a==="native"||a==="off")return null;const i=Array.from(e??[]).filter(Number.isFinite);if(!i.length)return null;const s=a==null||a===""?Et.targetHz:Number(a);return!Number.isFinite(s)||!i.includes(s)||s===t?null:s}function el(e,t){const r=Xa(e).get("xrfov");if(r==="off")return 0;if(r!=null&&r!==""){const a=Number(r);if(Number.isFinite(a))return Math.min(1,Math.max(0,a))}return t?.4:null}function ci(e=globalThis){return!!e.navigator?.xr&&typeof e.XRGPUBinding=="function"}function tl({hasXR:e,hasBinding:t,xrCompatible:r,failed:a=""}){return e?t?r?a?{path:"copy",why:"the WebGPU layer failed earlier in this tab: "+a}:{path:"gpu",why:"XRGPUBinding detected"}:{path:"copy",why:"the WebGPU adapter is not xrCompatible"}:{path:"copy",why:"no XRGPUBinding in this browser"}:{path:"copy",why:"no navigator.xr"}}function rl(e){const t=e?.enabledFeatures;return t==null?null:Array.from(t).includes("webgpu")}function al(e){const t=new Float32Array(e);for(let r=2;r<16;r+=4)t[r]=2*e[r]-e[r+1];return t}const Nr=e=>e>=1e6?(e/1e6).toFixed(2)+"M":e>=1e3?Math.round(e/1e3)+"k":String(Math.round(e));function fi({draws:e,triangles:t,textureMB:r}={}){const a=[];return e>Et.draws&&a.push("draws "+Math.round(e)+" > "+Et.draws),t>Et.trianglesPerEye&&a.push("triangles/eye "+Nr(t)+" > "+Nr(Et.trianglesPerEye)),r>Et.textureMB&&a.push("textures "+Math.round(r)+" MB > "+Et.textureMB+" MB"),a}const yr=Nr,Ir=new Set(["__proto__","prototype","constructor"]),Vr=/^[A-Za-z_][A-Za-z0-9_.-]*$/,Wr=8192,Za=96,pa=2**21,ma=e=>e===null?"null":typeof e,Ka=e=>e!=="field"&&Vr.test(e);function ui(e){return e.includes("'")?e.includes('"')?"concat('"+e.split("'").join(`',"'",'`)+"')":'"'+e+'"':"'"+e+"'"}function ga(e,t){return t?"/item["+(Number(e)+1)+"]":Ka(e)?"/"+e:"/field[@name="+ui(e)+"]"}function di(e){if(typeof e!="string"||!e||e.length>Wr)throw new TypeError("Expected a non-empty XPath within the length limit");const t=/\s*(\/\/?|\*|@name|[A-Za-z_][\w.-]*|\d+|'[^']*'|"[^"]*"|[(),=\[\]])/y;let r=0;function a(){throw new SyntaxError("Unsupported Lucid XPath at character "+(r+1))}function i(){if(r===e.length)return"";t.lastIndex=r;const o=t.exec(e);return o||a(),r=t.lastIndex,o[1]}function s(o){i()!==o&&a()}function n(o){return o[0]!=="'"&&o[0]!=='"'&&a(),o.slice(1,-1)}function h(){const o=i();if(o!=="concat")return n(o);s("(");let m=n(i());s(","),m+=n(i());let c;for(;(c=i())===",";)m+=n(i());return c!==")"&&a(),m}const f=[];let d=i(),u=256;for(;d;){d!=="/"&&d!=="//"&&a();const o=d,m=i();m!=="*"&&(!Vr.test(m)||Ir.has(m))&&a();const c=[];let S=0;for(;(d=i())==="[";){--u<0&&a();const M=i();/^[1-9]\d*$/.test(M)?((S||m!=="item"||c.length||!Number.isSafeInteger(+M))&&a(),S=+M):(M!=="@name"&&(!Vr.test(M)||Ir.has(M))&&a(),s("="),c.push([M,h()])),s("]")}f.push({descendant:o==="//",tag:m,filters:c,index:S}),f.length>Za+1&&a()}return f}function hi(e,t,r,a,i){if(e.tag!=="*"&&e.tag!==t||e.index&&e.index!==a)return!1;for(const[s,n]of e.filters)if(s==="@name"){if(a||r!==n)return!1}else{if(!i||typeof i!="object"||Array.isArray(i)||!Object.hasOwn(i,s))return!1;const h=i[s];if(h!==null&&typeof h=="object"||String(h)!==n)return!1}return!0}function Hr(e){const t=[],r=new Map;let a=e?.fieldVersion===1?24e4:6e4,i=pa,s=pa*16;function n(u,o,m,c){if(--a<0||c>Za||o.length>Wr)throw new RangeError("Lucid slot complexity limit exceeded");if(u===null||typeof u!="object"){const y=ma(u);if(y!=="string"&&y!=="boolean"&&y!=="null"&&!Number.isFinite(u))throw new TypeError("Expected a finite Lucid scalar at "+o);if((s-=o.length+m.length)<0||y==="string"&&(i-=u.length)<0)throw new RangeError("Lucid slot size limit exceeded");const v=Object.freeze({path:o,pointer:m,type:y,value:u});return t.push(v),r.set(o,v),u}const S=Array.isArray(u);if(!S&&![Object.prototype,null].includes(Object.getPrototypeOf(u)))throw new TypeError("Expected plain records in Lucid scene");const M=S?[]:{},l=Object.keys(u);if(S&&l.length!==u.length)throw new TypeError("Expected a dense Lucid array");for(const y of l){if(Ir.has(y)||S&&y!==String(M.length))throw new TypeError("Invalid Lucid key");if((i-=y.length)<0||y.length>Wr)throw new RangeError("Lucid key limit exceeded");const v=Object.getOwnPropertyDescriptor(u,y);if(!Object.hasOwn(v,"value"))throw new TypeError("Expected Lucid data properties");const x=m+"/"+y.replaceAll("~","~0").replaceAll("/","~1");M[y]=n(v.value,o+ga(y,S),x,c+1)}return M}const h=n(e,"/scene","",0);if(typeof h?.root?.type!="string"||!h.root.type)throw new TypeError("Expected a Lucid scene with a root node");Object.freeze(t);function f(u){if(u===void 0||u==="//*"||u==="/scene//*")return t;const o=r.get(u);if(o)return[o];const m=di(u),c=[];function S(M,l,y,v,x){const k=y?"item":Ka(l)?l:"field",P=M===null||typeof M!="object",q=new Set;for(const g of x){const w=m[g];w.descendant&&q.add(g),hi(w,k,l,y,M)&&(g+1<m.length?q.add(g+1):P&&c.push(r.get(v)))}if(P||!q.size)return;const _=Array.isArray(M);for(const g of Object.keys(M))S(M[g],g,_?+g+1:0,v+ga(g,_),q)}return S(h,"scene",0,"/scene",[0]),c}function d(u){if(!Array.isArray(u)||!u.length)throw new TypeError("Expected an array of one or more scalar changes");const o=new Map;let m=i;for(const S of u){const M=S?.path,l=r.get(M);if(!l)throw new RangeError("Expected an exact canonical Lucid scalar path");if(o.has(l))throw new TypeError("Duplicate Lucid slot "+M);const y=S.value;if(ma(y)!==l.type||l.type==="number"&&!Number.isFinite(y))throw new TypeError("Expected "+(l.type==="number"?"finite number":l.type)+" at "+M);l.type==="string"&&(m+=l.value.length-y.length),o.set(l,y)}if(m<0)throw new RangeError("Lucid slot size limit exceeded");const c=structuredClone(h);for(const[{pointer:S},M]of o){const l=S.slice(1).split("/").map(x=>x.replaceAll("~1","/").replaceAll("~0","~")),y=l.pop();let v=c;for(const x of l)v=v[x];v[y]=M}return c}return{slots:t,select:f,patch:d}}const pi=e=>e.replaceAll("~1","/").replaceAll("~0","~"),mi=/^\/params\/([^/]+)\/value(?:\/(\d+))?$/,kr=(e,t)=>Array.isArray(e)?e[t]:e;function ar(e,t){const[,r,a]=mi.exec(e.pointer)??[];if(!r)return{...e,...e.pointer.startsWith("/channels/")?{driven:!0}:{}};const i=pi(r),s=t.params[i],n={...e,parameter:i};for(const f of["min","max"]){const d=kr(s[f],a);Number.isFinite(d)&&(n[f]=d)}const h=kr(s.step,a);return Number.isFinite(h)&&h>0&&(n.step=h),typeof s.description=="string"&&(n.description=s.description),(s.physics||t.meridianWorld==="dragon"&&i.startsWith("sense"))&&(n.driven=!0),n}function gi(e,t,r){const a=zs(e);t??=a.doc,r??=Hr(t);const i=new Map;for(const n of r.slots)n.type==="number"&&i.set(n.pointer,n);const s=[];for(const{start:n,end:h,value:f,pointer:d}of a.tokens){const u=i.get(d);u&&Object.is(u.value,f)&&s.push(Object.freeze({start:n,end:h,slot:Object.freeze(ar(u,t))}))}return Object.freeze(s)}function vi(e){for(const[t,r]of Object.entries(e.params??{})){if(r?.value===void 0)continue;const a=Array.isArray(r.value)?r.value:[r.value];for(let i=0;i<a.length;i++){const s=a[i],n=kr(r.min,i),h=kr(r.max,i);if(Number.isFinite(s)&&(Number.isFinite(n)&&s<n||Number.isFinite(h)&&s>h))throw Error("Parameter "+t+" must be in range "+(n??"−∞")+" … "+(h??"∞"))}}}function va(e,t,r,a){const{offset:i=0,limit:s=a}=e;if(!Number.isSafeInteger(i)||i<0||!Number.isSafeInteger(s)||s<1||s>r)throw Error("Expected a nonnegative offset and a limit between 1 and "+r);return{offset:i,limit:s,total:t,next:i+s<t?i+s:null}}function sl({read:e,apply:t,models:r=[],open:a,blocked:i=()=>null}){let s,n=0,h,f,d,u,o,m=!1;const c=[],S=[],M=new Set;function l(A,C){throw Object.assign(new Error(C),{status:A,revision:n})}function y(A){return m?"Opening model":o&&o!==A?"Adjusting a value in Live edit":i()}function v(){return{id:s?.id??null,name:s?.name??"No model",editable:!!s?.document,blocked:y(),revision:n,canUndo:!!c.length,canRedo:!!S.length}}function x(){const A=Object.freeze(v());for(const C of M)try{C(A)}catch(j){console.error(j)}}function k(){const A=e();A?.key===s?.key&&A?.version===s?.version&&A?.id===s?.id||(s=A,o=void 0,h=f=d=u=void 0,c.length=S.length=0,n++,x())}function P(){return s?.document||l(404,"No active Lucid model. Open a model from GET /models."),h??=Ms(s.document())}const q=()=>f??=Hr(P()),_=()=>d??=na(P());function g(){return k(),u??=gi(_(),P(),q())}function w(A){(typeof A!="string"||!A)&&l(400,"Expected one exact scalar path");const C=q().select(A);return(C.length!==1||C[0].path!==A)&&l(404,"Use an exact scalar path from GET /slots"),C[0]}function p(A,C){(A.meridianWorld!==C.meridianWorld||A.fieldVersion!==C.fieldVersion)&&l(422,"Keep the current model binding and fieldVersion"),vi(A)}function z(A,C,j,D){try{t(A,C,j,D)}finally{s=e()}}function E(A,C,j){const D=P();p(A,D);const F=na(A);if(F===_())return o?.cancel(),v();const L=Hr(A),V={doc:D,source:_()};return z(A,D,j),o=void 0,C==="undo"?(c.pop(),S.push(V)):(C==="redo"?S.pop():S.length=0,c.push(V),c.length>24&&c.shift()),h=A,f=L,d=F,u=void 0,n++,x(),v()}function R(A,C){Number.isSafeInteger(A)||l(428,"Include revision from GET /model"),(A!==n||C&&C!==o)&&l(409,"The model changed. Read its current revision before editing.");const j=y(C);j&&l(423,j)}function U(A,C){k(),R(C);const j=P(),D=ar(w(A),j);D.type!=="number"&&l(422,"Expected a numeric slot");let F=j;const L={preview(N){k(),R(C,L);const X=q().patch([{path:A,value:N}]);p(X,j),z(X,F,[{...D,value:N}],"preview"),F=X},commit(N){k();try{if(R(C,L),N===D.value)return L.cancel();const X=q().patch([{path:A,value:N}]);return E(X,"edit",[{...D,value:N}])}catch(X){throw o===L&&V(),X}},cancel(){k(),o===L&&V()}};function V(){o=void 0,F!==j&&z(j,F,[D],"cancel")}return o=L,L}async function G(A,C,j={}){try{k(),(!j||typeof j!="object"||Array.isArray(j))&&l(400,"Expected a request object");const D=A+" "+C;switch(D){case"GET /models":return{revision:n,models:structuredClone(r)};case"GET /model":return v();case"GET /source":{const N=_(),X=va(j,N.length,2**21,16e3);return{revision:n,...X,source:N.slice(X.offset,X.offset+X.limit)}}case"GET /slots":{let N=q().select(j.xpath);if(j.search!==void 0){(typeof j.search!="string"||j.search.length>1024)&&l(400,"Expected a short search string");const $=j.search.trim().toLowerCase();N=N.filter(J=>J.path.toLowerCase().includes($)||String(J.value).toLowerCase().includes($))}const X=va(j,N.length,500,40);return{revision:n,...X,slots:N.slice(X.offset,X.offset+X.limit).map($=>ar($,P()))}}case"GET /slot":return{revision:n,...ar(w(j.path),P())};case"PUT /slot":case"PATCH /slots":case"POST /undo":case"POST /redo":case"PUT /source":case"POST /models/open":break;default:l(404,"Unknown live edit endpoint")}if(R(j.revision),D==="POST /models/open"){(!a||!r.some(N=>N.id===j.id))&&l(404,"Unknown model ID. See GET /models."),m=!0;try{await a(j.id)}finally{m=!1,k()}return v()}if(D==="POST /undo"||D==="POST /redo"){const N=(D==="POST /undo"?c:S).at(-1);return N||l(409,"No edit to "+C.slice(1)),E(N.doc,C.slice(1))}if(D==="PUT /source")return E(ks(j.source),"source");const F=D==="PUT /slot"?[j]:j.changes;(!Array.isArray(F)||!F.length||F.length>512)&&l(400,"Provide 1 to 512 scalar changes");const L=q().patch(F),V=F.map(({path:N,value:X})=>({...ar(w(N),P()),value:X}));return{...E(L,"edit",V),changes:V.map(({path:N,value:X})=>({path:N,value:X}))}}catch(D){if(D.status)throw D;l(422,D.message)}}return{request:G,refresh:k,beginScrub:U,sourceNumbers:g,subscribe(A){return M.add(A),()=>M.delete(A)},get:A=>G("GET","/slot",{path:A}),put:(A,C,j)=>G("PUT","/slot",{path:A,value:C,revision:j}),patch:(A,C)=>G("PATCH","/slots",{changes:A,revision:C}),select:(A,C)=>G("GET","/slots",{...C,xpath:A})}}const il=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];const nl=[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"}],["path",{d:"m3.3 7 8.7 5 8.7-5"}],["path",{d:"M12 22V12"}]];const ol=[["path",{d:"m6 9 6 6 6-6"}]];const ll=[["path",{d:"m15 18-6-6 6-6"}]];const cl=[["path",{d:"m18 15-6-6-6 6"}]];const fl=[["path",{d:"m7 20 5-5 5 5"}],["path",{d:"m7 4 5 5 5-5"}]];const ul=[["path",{d:"M8 3H5a2 2 0 0 0-2 2v3"}],["path",{d:"M21 8V5a2 2 0 0 0-2-2h-3"}],["path",{d:"M3 16v3a2 2 0 0 0 2 2h3"}],["path",{d:"M16 21h3a2 2 0 0 0 2-2v-3"}]];const dl=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];const hl=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];const pl=[["rect",{width:"8",height:"8",x:"3",y:"3",rx:"2"}],["path",{d:"M7 11v4a2 2 0 0 0 2 2h4"}],["rect",{width:"8",height:"8",x:"13",y:"13",rx:"2"}]],yi=/;[^\n]*|[:$]?"(?:[^"\\]|\\.)*"|[()[\]]|[^\s()[\]";]+/gu,Jt=e=>e.startsWith('"')?JSON.parse(e):e,Yr={params:"Parameters",defs:"Definitions",root:"Output",camera:"Camera",physics:"Physics",rig:"Rig",channels:"Channels"};function*xi(e,t){const r=[],a=new Map;let i=0;for(const{0:s,index:n}of e.matchAll(yi)){const h={start:n,end:n+s.length},f=r.at(-1);if(s==="("||s==="["){r.push({name:s==="("?null:"[",keyOrigin:f?.key}),f&&(f.key=null);continue}if(s===")"||s==="]"){r.pop();continue}if(s[0]===";")h.kind="comment";else if(f?.name===null){const d=f.name=Jt(s),u=r.at(-2)?.name;h.kind="operator",r.length===1?h.anchor=["Scene","scene"]:r.length===2&&!f.keyOrigin&&Object.hasOwn(Yr,d)?h.anchor=["Scene",d]:r.length===3&&(u==="params"||u==="defs")&&(h.kind="name",h.anchor=[Yr[u],d])}else if(s[0]===":"){const d=Jt(s.slice(1));h.kind="keyword",f&&(f.key=d),r.length===1&&d==="channels"?h.anchor=["Scene","channels"]:r.length===2&&f?.name==="map"&&f?.keyOrigin==="channels"&&(h.anchor=["Channels",d])}else{if(t[i]?.start===n&&t[i].end===h.end)h.kind="number",h.literal=i++;else if(s[0]==="$")h.kind="variable",h.target=["Parameters",Jt(s.slice(1))];else if(f?.name==="ref"&&(!f.hasArg&&!f.key||f.key==="id")){h.kind="variable";const d=Jt(s);h.target=["Definitions",d];const u=(a.get(d)??0)+1;a.set(d,u),h.anchor=["Instances",d+" · "+u];const o=r.at(-2)?.comment?.split(/ [–—-] /)[0].trim();o&&(h.caption=o.slice(0,48)+" · "+d)}else h.kind=s[0]==='"'?"string":"atom";f&&(f.key==="comment"&&s.startsWith('"')&&(f.comment=Jt(s)),f.hasArg=!0,f.key=null)}yield h}}function ml({code:e,jump:t,back:r,bindNumber:a}){e.classList.add("sx-code");const i=[];let s,n,h,f;const d=([l,y])=>l+"/"+y;function u(l){n?.classList.remove("sx-current"),n=h.get(l),n?.classList.add("sx-current"),f=n?l:"",t.value=f}function o(l){const y=e.getBoundingClientRect(),v=l.getBoundingClientRect();e.scrollTop+=v.top-y.top-Math.max(12,e.clientHeight*.27),e.scrollLeft+=v.left-y.left-Math.min(e.clientWidth*.25,62)}function m(l){h.has(l)&&(i.push([f,e.scrollLeft,e.scrollTop]),i.length>64&&i.shift(),r.disabled=!1,u(l),o(n))}t.onchange=()=>m(t.value),r.onclick=()=>{if(!i.length)return;const[l,y,v]=i.pop();r.disabled=i.length===0,u(l),e.scrollTo(y,v)},e.addEventListener("click",l=>{const y=l.target.closest("[data-jump]");y&&m(y.dataset.jump)}),e.addEventListener("keydown",l=>{l.key==="Enter"&&l.target.dataset.jump&&(l.preventDefault(),m(l.target.dataset.jump))}),e.addEventListener("pointerdown",l=>{const y=l.target.closest("[data-literal]");y&&!y.hasAttribute("data-scrub")&&a(y,s[y.dataset.literal].slot)},!0);function c(l,y){s=y;const v=document.createDocumentFragment(),x=new Map;h=new Map;const k=[];let P=0;for(const _ of xi(l,s)){const g=document.createElement("span");if(g.className="sx-"+_.kind,g.textContent=l.slice(_.start,_.end),_.start>P&&v.append(l.slice(P,_.start)),v.append(g),P=_.end,_.literal!=null){const w=s[_.literal].slot;w.pointer==="/fieldVersion"||w.pointer==="/meridianLayout/version"?g.title="Format version (read-only)":(g.dataset.literal=_.literal,g.dataset.path=w.path)}if(_.anchor){const[w,p]=_.anchor,z=d(_.anchor);if(h.set(z,g),!x.has(w)){const R=document.createElement("optgroup");R.label=w,x.set(w,R)}const E=w==="Scene"?p==="scene"?"Top":Yr[p]||p:p;x.get(w).append(new Option(_.caption??E,z))}_.target&&k.push([g,_.target])}for(const[_,[g,w]]of k){let p=d([g,w]);g==="Parameters"&&!h.has(p)&&(p=d(["Channels",w])),h.has(p)&&(_.dataset.jump=p,_.title="Jump to "+w,_.setAttribute("role","link"),_.tabIndex=0)}P<l.length&&v.append(l.slice(P));const q=new Option("Jump to…","");q.disabled=!0,t.replaceChildren(q,...["Scene","Parameters","Definitions","Channels","Instances"].map(_=>x.get(_)).filter(Boolean)),e.replaceChildren(v),u(f)}function S(l,y,v=!0){for(const _ of e.querySelectorAll("mark")){const g=_.parentNode;_.replaceWith(_.textContent),g.normalize()}if(l<0||y<=l)return;const x=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),k=[];let P=0;for(;P<y&&x.nextNode();){const _=x.currentNode,g=P+_.length;g>l&&k.push([_,Math.max(l-P,0),Math.min(y-P,_.length)]),P=g}for(const[_,g,w]of k){const p=document.createRange();p.setStart(_,g),p.setEnd(_,w),p.surroundContents(document.createElement("mark"))}const q=e.querySelector("mark");v&&q&&o(q)}function M(){s=h=n=f=null,i.length=0,r.disabled=!0,e.replaceChildren(),t.replaceChildren(),e.scrollTo(0,0)}return M(),{render:c,mark:S,reset:M}}const ya=524288;function wi(e,t){let r=Math.max(1,Math.ceil(Math.sqrt(e*t/ya)));const a=()=>Math.ceil(e/r)*Math.ceil(t/r);for(;a()>ya;)r++;const i=a();return{stride:r,count:i,bytes:i*16+128}}function xa(e,t){const r=e.clone();return r.setPosition(new ye().setFromMatrixPosition(r).sub(t))}const $a=`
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
@group(0) @binding(4) var<storage,read> cloud:array<Hit>;`,bi=$a+`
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
}`;function zi(e,t,r){const a=GPUBufferUsage,i=[];let s,n,h,f=0;function d(){const l=e.createShaderModule({label:"Atlas · world samples",code:bi});s=e.createComputePipeline({layout:"auto",compute:{module:l,entryPoint:"capture"}}),n=e.createRenderPipeline({layout:"auto",vertex:{module:l,entryPoint:"project"},fragment:{module:l,entryPoint:"splat",targets:[{format:t}]},primitive:{topology:"triangle-list"},depthStencil:{format:Ct,depthWriteEnabled:!0,depthCompare:je("less")}})}function u(){r.slots=i.length,r.worldSamples=i.reduce((l,y)=>l+y.count,0),r.worldBytes=i.reduce((l,y)=>l+y.bytes,0)}function o(){for(const l of i)l.buffer.destroy(),l.uniform.destroy();i.length=f=0,h=null,u()}function m(l,y){const v=wi(l,y);return v.buffer=e.createBuffer({label:"World XYZ · RGBA8",size:v.count*16,usage:a.STORAGE}),v.uniform=e.createBuffer({size:128,usage:a.UNIFORM|a.COPY_DST}),v.group=e.createBindGroup({layout:n.getBindGroupLayout(0),entries:[{binding:2,resource:{buffer:v.uniform}},{binding:4,resource:{buffer:v.buffer}}]}),v}function c(l,y,v,x){e.queue.writeBuffer(l.uniform,0,new Float32Array([...y.elements,...v,l.lens[4],l.lens[5],l.stride,0,...l.eye,0,l.width,l.height,x,0]))}function S(l,y,v,x,k){const{width:P,height:q}=y,{matrix:_,lens:g}=x;h??=new ye().setFromMatrixPosition(_);const w=xa(_,h),p=new ye().setFromMatrixPosition(w),z=new ye().setFromMatrixColumn(w,2).negate(),E=new ye().setFromMatrixColumn(w,1);if(i.some(A=>p.distanceTo(A.eye)<.18*k&&z.dot(A.forward)>.996&&E.dot(A.up)>.996&&g.every((C,j)=>Math.abs(C-A.lens[j])<.001)))return;n||d();const R=f++%3,U=i[R]??=m(P,q);Object.assign(U,{width:P,height:q,eye:p,forward:z,up:E,lens:g}),c(U,w,g.slice(0,4),1);const G=l.beginComputePass();G.setPipeline(s),G.setBindGroup(0,e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:y.createView()},{binding:1,resource:v.createView()},{binding:2,resource:{buffer:U.uniform}},{binding:3,resource:{buffer:U.buffer}}]})),G.dispatchWorkgroups(Math.ceil(U.count/64)),G.end(),u()}function M(l,y,v){const x=v.clone().multiply(xa(y.matrixWorld,h).invert());l.setPipeline(n);for(const k of i)c(k,x,[...k.forward,0],v.elements[5]/k.lens[1]),l.setBindGroup(0,k.group),l.draw(6*k.count)}return u(),{record:S,draw:M,reset:o}}const Qa=2**21,ki=$a+`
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
}`,wa=new WeakMap;function Mi(e,t){let r=wa.get(e);if(r||wa.set(e,r=new Map),r.has(t))return r.get(t);const a=e.createShaderModule({label:"Atlas · live world hits",code:ki}),i=h=>e.createComputePipeline({layout:"auto",compute:{module:a,entryPoint:h}}),s=e.createRenderPipeline({layout:"auto",vertex:{module:a,entryPoint:"screen"},fragment:{module:a,entryPoint:"resolve",targets:[{format:t}]},depthStencil:{format:Ct,depthWriteEnabled:!0,depthCompare:"always"}}),n={capture:i("capture"),scatter:i("scatter"),resolve:s};return r.set(t,n),n}function Pi(e,t){const{rt:r,up:a,fw:i,eye:s}=e;if(!t)return[...r,0,...a,0,...i.map(f=>-f),0,0,0,0,1];const n=s.map((f,d)=>t[d]-f),h=f=>f.reduce((d,u,o)=>d+u*n[o],0);return[r[0],a[0],i[0],0,r[1],a[1],i[1],0,r[2],a[2],i[2],0,h(r),h(a),h(i),1]}function Si(e,t,r){const{width:a,height:i,format:s}=t,n=a*i;if(!n||n>Qa)throw new RangeError("Atlas live sample capacity");const{capture:h,scatter:f,resolve:d}=Mi(e,s),u=GPUBufferUsage,o=(g,w)=>e.createBuffer({size:g,usage:w}),m=o(n*16,u.STORAGE),c=o(n*4,u.STORAGE|u.COPY_DST),S=o(128,u.UNIFORM|u.COPY_DST),M=o(128,u.UNIFORM|u.COPY_DST),l=t.createView(),y=(g,w)=>e.createBindGroup({layout:g.getBindGroupLayout(0),entries:Object.entries(w).map(([p,z])=>({binding:Number(p),resource:z}))}),v=y(h,{0:l,1:r.createView(),2:{buffer:S},3:{buffer:m}}),x={2:{buffer:M},4:{buffer:m}},k=y(f,{...x,5:{buffer:c}}),P=y(d,{0:l,...x,6:{buffer:c}});function q(g,w,p){e.queue.writeBuffer(g,0,new Float32Array([...Pi(w,p),...w.lens,...w.depth,1,0,0,0,0,0,a,i,1,0]))}function _(g,w,p){const z=g.beginComputePass();z.setPipeline(w),z.setBindGroup(0,p),z.dispatchWorkgroups(Math.ceil(n/64)),z.end()}return{bytes:20*n+256,record(g,w){q(S,w),_(g,h,v)},draw(g,w,p,z,E){q(M,w,p),g.clearBuffer(c),_(g,f,k);const R=g.beginRenderPass({colorAttachments:[{view:z.createView(),loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:E.createView(),depthLoadOp:"clear",depthClearValue:0,depthStoreOp:"store"}});R.setPipeline(d),R.setBindGroup(0,P),R.draw(3),R.end()},release(){for(const g of[m,c,S,M])g.destroy()}}}const ba=["live","points","depth","source","survey","trail"];function Ja(e){const t=e.elements;return[t[0],t[5],-t[8],-t[9],-t[10],t[14]]}function Ti(e,t){if(t==null)return or(e.projectionMatrix.clone());const r=1/t;return new _e().set(r/e.aspect,0,0,0,0,r,0,0,0,0,0,.018,0,0,-1,0)}const Ai=`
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
}`;function _i(e,t){const r=GPUTextureUsage,a=GPUBufferUsage,i=e.createShaderModule({label:"Atlas · retained surface",code:Ai}),s={frames:0,captures:0,reused:0,samples:0,mode:"live"},n=zi(e,t,s),h=e.createBuffer({size:96,usage:a.UNIFORM|a.COPY_DST}),f=(g,w,p=!1)=>e.createRenderPipeline({layout:"auto",label:"Atlas "+w,vertex:{module:i,entryPoint:g},fragment:{module:i,entryPoint:w,targets:[{format:t}]},...p?{primitive:{topology:"triangle-strip"},depthStencil:{format:Ct,depthWriteEnabled:!0,depthCompare:je("less")}}:{}}),d=f("screen","light"),u=f("surfel","splat",!0),o=e.createComputePipeline({layout:"auto",compute:{module:i,entryPoint:"query"}});let m,c,S,M,l="live",y,v;function x(){n.reset(),M=y=v=c=null,S?.destroy(),S=null}function k(g,w){return(m?.width!==g||m.height!==w)&&(x(),m?.destroy(),m=e.createTexture({label:"Atlas · colour",size:[g,w],format:t,usage:r.RENDER_ATTACHMENT|r.TEXTURE_BINDING|r.COPY_SRC|r.COPY_DST})),m}const P=()=>[{binding:1,resource:c.createView()},{binding:2,resource:{buffer:h}}];function q(g,w,p,z,E,R=1){const U=Ti(z,E),G=l==="points"||l==="trail"?u:d;p?(c!==p&&(y=null),c=p,M={matrix:z.matrixWorld.clone(),lens:Ja(U)},l==="survey"&&n.record(g,m,c,M,R),s.captures++):s.reused++;const{width:A,height:C}=m,j=G===u?Math.max(1,Math.ceil(Math.sqrt(A*C/53e4))):1,D=Math.ceil(A/j)*Math.ceil(C/j),F=U.clone().multiply(z.matrixWorldInverse.clone().multiply(M.matrix));e.queue.writeBuffer(h,0,new Float32Array([...F.elements,...M.lens,ba.indexOf(l),j])),(!y||v!==G)&&(y=e.createBindGroup({layout:G.getBindGroupLayout(0),entries:[{binding:0,resource:m.createView()},...P()]}),v=G);const L={colorAttachments:[{view:w.createView(),loadOp:"clear",storeOp:"store",clearValue:[.012,.024,.042,1]}]};G===u&&(S??=e.createTexture({size:[A,C],format:Ct,usage:r.RENDER_ATTACHMENT}),L.depthStencilAttachment={view:S.createView(),depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:nr});const V=g.beginRenderPass(L),N=l==="trail"&&s.slots>0;N?n.draw(V,z,U):(V.setPipeline(G),V.setBindGroup(0,y),G===u?V.draw(4,D):V.draw(3)),V.end(),s.frames++,s.samples=N?s.worldSamples:D,s.mode=l}async function _(g=.5,w=.5){if(!M||!(g>=0&&g<1&&w>=0&&w<1))return null;const p=M,z=e.createBuffer({size:16,usage:a.STORAGE|a.COPY_SRC|a.COPY_DST}),E=e.createBuffer({size:16,usage:a.MAP_READ|a.COPY_DST});try{e.queue.writeBuffer(z,0,new Float32Array([Math.floor(m.width*g),Math.floor(m.height*w),0,0]));const R=e.createCommandEncoder(),U=R.beginComputePass();U.setPipeline(o),U.setBindGroup(0,e.createBindGroup({layout:o.getBindGroupLayout(0),entries:[...P(),{binding:3,resource:{buffer:z}}]})),U.dispatchWorkgroups(1),U.end(),R.copyBufferToBuffer(z,0,E,0,16),e.queue.submit([R.finish()]),await E.mapAsync(GPUMapMode.READ);const[G,A,C,j]=new Float32Array(E.getMappedRange());if(!j)return null;const D=p.matrix.elements;return{point:[0,1,2].map(F=>D[F]*G+D[F+4]*A+D[F+8]*C+D[F+12]),range:Math.hypot(G,A,C),depth:j}}finally{E.destroy(),z.destroy()}}return{target:k,resolve:q,probe:_,stats:s,reset:x,get mode(){return l},set mode(g){!ba.includes(g)||g===l||((g==="live"||g==="survey"||g==="source"||g==="depth")&&n.reset(),l=g)},get held(){return(l==="points"||l==="trail")&&!!M},dispose(){x(),m?.destroy(),h.destroy()}}}function qi(e,t,r){const a=(i,s)=>Math.hypot(...i.map((n,h)=>n-s[h]));return a(e.eye,t.eye)<=r&&["rt","up","fw"].every(i=>a(e[i],t[i])<=.025)}function Ei(e,t,{maxShift:r=0}={}){let a,i,s,n,h,f;const d=GPUTextureUsage,u=d.COPY_DST|d.COPY_SRC|d.TEXTURE_BINDING,o={hits:0,builds:0,bytes:0,splats:0,records:0,replays:0,worldBytes:0,pending:!1};function m(){s=f=null,h=o.pending=!1,o.splats=0}function c(){m(),n?.release(),i?.destroy(),a?.destroy(),n=a=i=null,o.bytes=o.worldBytes=0}function S(M,l,y,v,x){const k=[l.width,l.height];M.copyTextureToTexture({texture:l},{texture:v},k),M.copyTextureToTexture({texture:y},{texture:x},k)}return{stats:o,release:c,invalidate:m,draw(M,l,y,v,x,k,P=!0){const{width:q,height:_}=y,{eye:g,rt:w,up:p,fw:z,f:E,lens:R=[_/(q*E),1/E,0,0],depth:U=[0,.018]}=l,G=[q,_,...R,...U,x].join("/"),A=[...g,...w,...p,...z].join("/"),C=A===f;if(f=A,o.pending=!1,G===s?.id){if(A===s.key){S(M,a,i,y,v),o.hits++;return}if(P&&!C&&r>0&&s.age<8&&o.splats&&qi(s,l,r)){n??=Si(e,a,i),o.worldBytes=n.bytes,h||(n.record(M,s),o.records++,h=!0),n.draw(M,{...l,lens:R,depth:U},s.eye,y,v),s.age++,o.replays++,o.pending=!0;return}}if(k(),q!==a?.width||_!==a?.height){c();const j=q*_*(t==="rgba16float"?12:8);if(j>32*1024*1024)return;const D=[q,_];a=e.createTexture({size:D,format:t,usage:u}),i=e.createTexture({size:D,format:"depth32float",usage:u}),o.bytes=j}S(M,y,v,a,i),s={id:G,key:A,age:0,eye:[...g],rt:[...w],up:[...p],fw:[...z],lens:[...R],depth:[...U]},h=!1,o.splats=r>0&&q*_<=Qa?q*_:0,o.builds++}}}const Ri=`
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
  // a fixed dither (interleaved gradient noise on the pixel grid: it does not move) against banding in 8 bits
  let n = fract(52.9829189 * fract(dot(in.pos.xy, vec2f(0.06711056, 0.00583715))));
  d += (n - 0.5) / 255.0;
  return vec4f(clamp(d, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;function Ui(e,{width:t,height:r,near:a=.1,far:i=1e3,metres:s=1,linearInput:n=!0,time:h=0,dpr:f=1},d=new Float32Array(60)){const u=e.split,o=e.fade??{mul:1,add:[0,0,0]},m=e.glow&&!n?{...e.glow,threshold:Math.min(e.glow.threshold,.55),knee:1/Math.min(e.glow.threshold,.55)}:e.glow,c=e.glitch;return d.set([t,r,1/t,1/r,a,i,s,n?1:0,e.exposure,e.curve,e.scurve,e.sat,...e.gain,h,...u?u.shadowMul:[1,1,1],u?u.amount:0,...u?u.shadowAdd:[0,0,0],e.curve2??e.curve,...u?u.highMul:[1,1,1],e.curveMix??0,...o.add,o.mul,...e.hazeColor,e.haze,e.ao,6*f,e.vignette,e.focus?1:0,...m?m.tint:[0,0,0],m?m.gain:0,m?m.threshold:1,m?m.knee:2,m?m.spread:1,m?1:0,c?c.hue:0,c?c.chroma*f:0,c?Math.max(0,Math.min(1,Number(c.band)||0)):0,c?c.period:14,...e.water?e.water.color:[0,0,0],e.water?1:0,...e.water?e.water.sigma:[0,0,0],0]),d}function za(e,{sceneFormat:t,displayFormat:r}){const a=e.createShaderModule({label:"Compositor finish",code:Ri}),i=/float/.test(t),s=i?t:"rgba16float",n=e.createBindGroupLayout({label:"Compositor finish",entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"depth"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]}),h=e.createPipelineLayout({bindGroupLayouts:[n]}),f=(p,...z)=>e.createRenderPipeline({label:"Compositor finish · "+p,layout:h,vertex:{module:a,entryPoint:"tri"},fragment:{module:a,entryPoint:p,targets:z.map(E=>({format:E}))}}),d=f("pickGlow",s,s),u=new Map,o=p=>u.get(p)??u.set(p,f("finish",p)).get(p),m=e.createSampler({minFilter:"linear",magFilter:"linear"}),c=e.createBuffer({label:"Compositor finish",size:240,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),S=new Float32Array(60),M=e.createTexture({size:[1,1],format:s,usage:GPUTextureUsage.TEXTURE_BINDING}),l=e.createTexture({size:[1,1],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING});let y=null,v=null,x=null,k=new Map,P=0,q=0;function _(){y?.destroy(),v?.destroy(),x?.destroy(),y=v=x=null,k=new Map}function g(p,z){const E=(p?"depth":"none")+"|"+z,R=k.get(E);if(R&&R.depth===p)return R.group;const U=e.createBindGroup({layout:n,entries:[{binding:0,resource:y.createView()},{binding:1,resource:m},{binding:2,resource:(z?v:M).createView()},{binding:3,resource:{buffer:c}},{binding:4,resource:(p??l).createView()},{binding:5,resource:(z?x:M).createView()}]});return k.set(E,{depth:p,group:U}),U}function w(p,z,E,R,U){const G=[R].flat().map(C=>({view:C.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]})),A=p.beginRenderPass({label:U,colorAttachments:G});A.setPipeline(z),A.setBindGroup(0,E),A.draw(3),A.end()}return{linearInput:i,target(p,z){return(!y||y.width!==p||y.height!==z)&&(_(),y=e.createTexture({label:"Scene colour ("+t+") "+ ++P,size:[p,z],format:t,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC|GPUTextureUsage.COPY_DST}),v=e.createTexture({label:"Finish glow",size:[Math.ceil(p/4),Math.ceil(z/4)],format:s,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),x=e.createTexture({label:"Finish soft copy",size:[Math.ceil(p/4),Math.ceil(z/4)],format:s,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})),y},needsDepth:p=>!!p&&(p.ao>0||p.haze>0||p.focus||!!p.water),resolve(p,z,E,{depth:R=null,camera:U=null,metres:G=1,dpr:A=1,time:C=0}={}){q++;const j=R?E:{...E,ao:0,haze:0,focus:!1};Ui(j,{width:y.width,height:y.height,near:U?.near??.1,far:U?.far??1e3,metres:G,linearInput:i,time:C,dpr:A},S),e.queue.writeBuffer(c,0,S);const D=!!j.glow;D&&w(p,d,g(null,!1),[v,x],"Compositor finish · quarter"),w(p,o(z.format),g(R,D),z,"Compositor finish")},stats:()=>({frames:q,size:y?[y.width,y.height]:null,format:t}),release:_,dispose(){_(),M.destroy(),l.destroy(),c.destroy()}}}const We=e=>Object.freeze({exposure:1,gain:[1,1,1],scurve:0,sat:1,split:null,fade:null,haze:{color:[.72,.78,.86],share:1},glow:null,vignette:.2,focus:!1,glitch:null,...e}),Er={scurve:.28,sat:1.2,split:{shadowMul:[.82,.95,1.08],shadowAdd:[.015,.03,.045],highMul:[1.08,.98,.86],amount:1},fade:{mul:.93,add:[.035,.03,.045]}},Rr={threshold:1.3,knee:3.1,gain:1,tint:[.36,.3,.24],spread:2},ka=Object.freeze({neutral:We({label:"Neutral",curve:"neutral",vignette:0}),day:We({label:"Day",curve:"aces",exposure:.9,scurve:.06,sat:1.06,glow:{threshold:1.4,knee:3,gain:.25,tint:[1,.97,.92],spread:1},vignette:.18}),plain:We({label:"Plain (the world’s own tone)",curve:"neutral",haze:{color:[.72,.78,.86],share:0},vignette:0}),portrait:We({label:"Portrait",curve:"person",exposure:.94,gain:[.906,1.023,1.161],scurve:.05,sat:.97,haze:{color:[.72,.78,.86],share:0},vignette:.25}),"portrait-dusk":We({label:"Portrait, dusk",curve:"person",exposure:.74,gain:[1.05,.98,.93],scurve:.08,sat:.96,split:{shadowMul:[.9,.97,1.08],shadowAdd:[.004,.008,.02],highMul:[1.03,.99,.94],amount:.8},haze:{color:[.86,.68,.6],share:0},glow:{threshold:.8,knee:3,gain:.18,tint:[1,.85,.7],spread:1.8},vignette:.35}),dusk:We({label:"Dusk",curve:"aces",exposure:1.15,gain:[1.06,.98,.9],scurve:.12,sat:1.1,haze:{color:[.86,.68,.6],share:1},glow:{threshold:1,knee:3,gain:.5,tint:[1,.85,.65],spread:1.4},vignette:.25}),night:We({label:"Night",curve:"aces",exposure:1.3,gain:[.94,.98,1.08],scurve:.1,sat:1.05,haze:{color:[.1,.12,.18],share:1},glow:{threshold:.8,knee:3,gain:.8,tint:[1,.9,.75],spread:1.4},vignette:.25}),"london-dusk":We({label:"London dusk",curve:"agx",exposure:1.6,gain:[1.2,.98,.8],scurve:.3,sat:1.45,split:{shadowMul:[.8,.94,1.16],shadowAdd:[.01,.02,.045],highMul:[1.12,.97,.8],amount:1},fade:{mul:.95,add:[.02,.016,.032]},haze:{color:[.95,.62,.46],share:1.3},glow:{threshold:.6,knee:2.2,gain:1.1,tint:[1,.74,.48],spread:1.8},vignette:.36}),"london-night":We({label:"London night",curve:"agx",exposure:1.7,gain:[.95,.98,1.06],scurve:.18,sat:1.25,split:{shadowMul:[.88,.95,1.12],shadowAdd:[.006,.01,.026],highMul:[1.08,.98,.86],amount:1},haze:{color:[.1,.12,.2],share:1},glow:{threshold:.7,knee:3,gain:.9,tint:[1,.82,.6],spread:1.6},vignette:.3}),"greenwich-morning":We({label:"Greenwich morning",curve:"neutral",exposure:1.05,gain:[1.04,1,.93],scurve:.1,sat:1.08,split:{shadowMul:[.93,.98,1.07],shadowAdd:[.006,.01,.018],highMul:[1.05,1,.92],amount:.7},fade:{mul:.96,add:[.022,.022,.026]},haze:{color:[.9,.88,.84],share:1.4},glow:{threshold:1.2,knee:3,gain:.35,tint:[1,.9,.74],spread:1.4},vignette:.2}),"titan-day":We({label:"Titan, amber day",curve:"drift",...Er,haze:{color:[.52,.36,.2],share:0},glow:{...Rr,threshold:1.1},vignette:.26,focus:!0}),"titan-dusk":We({label:"Titan, dusk",curve:"drift",...Er,haze:{color:[.42,.24,.16],share:0},glow:{...Rr,threshold:.8,knee:3},vignette:.26,focus:!0}),"titan-night":We({label:"Titan, night market",curve:"drift",...Er,haze:{color:[.1,.09,.14],share:0},glow:{...Rr,threshold:.6,knee:3},vignette:.26,focus:!0}),"earth-1-glitch":We({label:"Earth -1, glitch",curve:"agx",exposure:1.05,scurve:.28,sat:1.35,split:{shadowMul:[1.08,.86,1.12],shadowAdd:[.02,0,.03],highMul:[.9,1.04,1.1],amount:1},haze:{color:[.62,.42,.8],share:.5},glow:{threshold:1,knee:3,gain:.5,tint:[.85,.6,1],spread:1.4},vignette:.3,glitch:{hue:.42,chroma:1.5,band:1,period:14}})}),Ci=Object.freeze([{look:"earth-1-glitch",when:{body:"earth-1",unless:"earth1_clear"}},{look:"titan-night",when:{body:"titan",time:"night"}},{look:"titan-dusk",when:{body:"titan",time:"dusk"}},{look:"titan-day",when:{body:"titan"}},{look:"greenwich-morning",when:{world:["moglob","london"],near:{lat:51.4806,lon:-.0055,km:2.2},time:"morning"}},{look:"london-night",when:{world:["moglob","london"],time:"night"}},{look:"london-dusk",when:{world:["moglob","london"],time:"dusk"}},{look:"night",when:{time:"night"}},{look:"dusk",when:{time:"dusk"}},{look:"day",when:{}}]),Di=(e,t)=>{const r=Math.PI/180,a=(t.lon-e.lon)*r*Math.cos((e.lat+t.lat)/2*r),i=(t.lat-e.lat)*r;return 6371*Math.hypot(a,i)};function es(e,t){if(e.body&&t.body!==e.body||e.unless&&t.vars?.[e.unless]===!0||e.world&&!e.world.includes(t.world))return!1;if(e.time){const r=t.time??"day";if(!(r===e.time||e.time==="day"&&r==="morning"))return!1}return!(e.near&&(!Number.isFinite(t.lat)||!Number.isFinite(t.lon)||Di(t,e.near)>e.near.km))}function gl(e={}){return Ci.find(t=>es(t.when,e))?.look??"day"}function vl({look:e=null,sunUp:t=null,solarHour:r=null}={}){if(e==="snow")return"day";if(e==="day"||e==="dusk"||e==="night")return e==="day"&&r!=null&&r<11?"morning":e;if(t==null)return"day";const a=Math.asin(Math.max(-1,Math.min(1,t)))*180/Math.PI;return a<-5?"night":a<8?r!=null&&r<12?"morning":"dusk":r!=null&&r<11?"morning":"day"}const Ma=Object.freeze({desktop:{glow:1,ao:1,haze:1,focus:1,vignette:1,glitch:1},mac:{glow:1,ao:1,haze:1,focus:1,vignette:1,glitch:1},"desktop-low":{glow:1,ao:1,haze:1,focus:1,vignette:1,glitch:1},"ios-tablet":{glow:1,ao:0,haze:1,focus:1,vignette:1,glitch:1},"ios-phone":{glow:1,ao:0,haze:1,focus:1,vignette:1,glitch:1},phone:{glow:1,ao:0,haze:1,focus:1,vignette:1,glitch:1},"phone-low":{glow:0,ao:0,haze:0,focus:0,vignette:0,glitch:0},quest:{glow:1,ao:0,haze:1,focus:0,vignette:0,glitch:0},xr:{glow:0,ao:0,haze:1,focus:0,vignette:0,glitch:0}}),Gi={neutral:0,aces:1,agx:2,drift:3,person:4};function Bi(e,t,r="desktop"){const a=ka[t]??ka.neutral,i=Ma[r]??Ma.desktop;if(!e)return{look:"neutral",curve:0,exposure:1,gain:[1,1,1],scurve:0,sat:1,split:null,fade:null,haze:0,hazeColor:a.haze.color,ao:0,glow:null,focus:!1,vignette:0,glitch:null};const s=a.glow&&i.glow>0&&e.glow>0;return{look:t,curve:Gi[a.curve]??0,exposure:a.exposure*e.exposure,gain:a.gain,scurve:a.scurve,sat:a.sat,split:a.split,fade:a.fade,haze:e.haze*a.haze.share*i.haze,hazeColor:a.haze.color,ao:e.ao*i.ao,glow:s?{...a.glow,gain:a.glow.gain*e.glow}:null,focus:i.focus>0&&(e.focus==="on"||e.focus==="auto"&&!!a.focus),vignette:a.vignette*e.vignette*i.vignette,glitch:a.glitch&&i.glitch>0?a.glitch:a.glitch?{...a.glitch,chroma:0,band:0}:null}}const Ze=(e,t,r)=>t+(e-t)*r,_t=(e,t,r)=>e.map((a,i)=>Ze(a,t[i],r)),Pa={shadowMul:[1,1,1],shadowAdd:[0,0,0],highMul:[1,1,1],amount:0},Sa={mul:1,add:[0,0,0]};function yl(e,t,r,{still:a=!1}={}){const i=c=>a&&c.glitch?{...c,glitch:{...c.glitch,chroma:0,band:0}}:c;if(r>=1)return i(e);if(r<=0)return t;const s=e.split??Pa,n=t.split??Pa,h=e.fade??Sa,f=t.fade??Sa,d=e.glow,u=t.glow,o=d||u?{threshold:Ze((d??u).threshold,(u??d).threshold,r),knee:Ze((d??u).knee,(u??d).knee,r),gain:Ze(d?.gain??0,u?.gain??0,r),tint:_t((d??u).tint,(u??d).tint,r),spread:Ze((d??u).spread,(u??d).spread,r)}:null,m=e.glitch;return{...t,look:t.look,curve:t.curve,curve2:e.curve,curveMix:e.curve===t.curve?0:r,exposure:Ze(e.exposure,t.exposure,r),gain:_t(e.gain,t.gain,r),scurve:Ze(e.scurve,t.scurve,r),sat:Ze(e.sat,t.sat,r),split:e.split||t.split?{shadowMul:_t(s.shadowMul,n.shadowMul,r),shadowAdd:_t(s.shadowAdd,n.shadowAdd,r),highMul:_t(s.highMul,n.highMul,r),amount:Ze(s.amount,n.amount,r)}:null,fade:e.fade||t.fade?{mul:Ze(h.mul,f.mul,r),add:_t(h.add,f.add,r)}:null,haze:Ze(e.haze,t.haze,r),hazeColor:_t(e.hazeColor,t.hazeColor,r),ao:Ze(e.ao,t.ao,r),glow:o,vignette:Ze(e.vignette,t.vignette,r),glitch:m?{...m,hue:m.hue*r,chroma:a?0:m.chroma*r,band:a?0:(m.band??0)*r}:null}}const xr=Object.freeze({dock:Object.freeze({label:"Dock water",visibility:4,absorb:[1.15,.85,1],color:[.035,.06,.045],caustics:.6}),river:Object.freeze({label:"Tidal river",visibility:.8,absorb:[1.05,.95,1],color:[.06,.065,.045],caustics:.1}),sea:Object.freeze({label:"Coastal sea",visibility:12,absorb:[1.45,.8,.75],color:[.012,.05,.07],caustics:1})}),xl=Object.freeze(["auto",...Object.keys(xr)]),Li=Object.freeze([{water:"dock",when:{world:["moglob","london"],near:{lat:51.4955,lon:-.0385,km:.9}}},{water:"river",when:{world:["moglob","london"]}},{water:"sea",when:{}}]);function wl(e={}){return Li.find(t=>es(t.when,e))?.water??"sea"}function Fi(e,t="day"){const r=xr[e]??xr.sea,a=t==="night"?.03:t==="dusk"?.35:1;return{id:xr[e]?e:"sea",sigma:r.absorb.map(i=>3/r.visibility*i),color:r.color.map(i=>i*a),caustics:r.caustics*(t==="night"?0:1),light:a}}const Oi=Object.freeze(["#0f1218","#262b38","#3d4456","#5b6478","#858c9c","#b4b8c2","#e4e2da","#fffbea","#5a3a2e","#8a4b34","#b8653e","#d99a5e","#e8c98f","#6e5a48","#2f4a2c","#4f7a3a","#86a94f","#c3d57a","#163a52","#24607e","#3f8fb0","#7cc3d6","#a9d8e6","#3a5f8f","#6b8cc9","#2e5a5e","#4f8a8a","#ffd36b","#ff9e3d","#c8402e","#8c4fa0","#1d1f3a"]),ji=e=>[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255).toFixed(4)),Ni=Oi.map(e=>"vec3f("+ji(e).join(", ")+")").join(`,
  `),Ii=`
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
  ${Ni}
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
`;function Vi(e,t){const r=e.createShaderModule({label:"Compositor styles",code:Ii}),a=e.createBindGroupLayout({label:"Compositor styles",entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}}]}),i=e.createPipelineLayout({bindGroupLayouts:[a]}),s=new Map,n=w=>(s.has(w)||s.set(w,e.createRenderPipeline({label:"Compositor "+w,layout:i,vertex:{module:r,entryPoint:"tri"},fragment:{module:r,entryPoint:w,targets:[{format:t}]}})),s.get(w)),h=e.createSampler({minFilter:"linear",magFilter:"linear"}),f=[0,1,2].map(()=>e.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));let d=f[0];const u=new Float32Array(20),o=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING;let m=null,c=[],S=0,M=null,l=new Map,y=0;const v=(w,p,z)=>e.createTexture({label:z,size:[w,p],format:t,usage:o});function x(){m?.destroy();for(const w of c)w.destroy();M?.destroy(),_?.destroy(),m=M=_=null,c=[],l=new Map}function k(w,p,z){const E=w.label+"|"+z.label+"|"+f.indexOf(d);let R=l.get(E);return R&&R.depth===p||(R={depth:p,group:e.createBindGroup({layout:a,entries:[{binding:0,resource:w.createView()},{binding:1,resource:p.createView()},{binding:2,resource:z.createView()},{binding:3,resource:{buffer:d}},{binding:4,resource:h}]})},l.set(E,R)),R.group}function P(w,p,z,E){const R=w.beginRenderPass({label:"Compositor "+p,colorAttachments:[{view:E.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]}]});R.setPipeline(n(p)),R.setBindGroup(0,z),R.draw(3),R.end()}let q=0,_=null;function g(w,p,z,E,R,U,{moving:G,dpr:A,paintScale:C,metres:j}){const D=m.width,F=m.height,L=performance.now()/1e3,V=.955+.03*Math.sin(L*61)*Math.sin(L*19.5);u.fill(0),u.set([D,F,1/D,1/F,U.near,U.far,L,V],0);const N=E.type;if(N==="pixel"?u.set([E.px*A,E.edge],8):N==="lines"?u.set([E.width*A,E.wash],8):N==="vectrex"?u.set([E.overlay?1:0,E.glow,E.persistence],8):N==="paint"&&(u.set([E.dab,0,0,G?1:0],8),u.set([G?0:E.fidelity],12)),N==="vectrex"){c.length||(c=[v(D,F,"style-hist-a"),v(D,F,"style-hist-b")]);const X=c[S],$=c[1-S];S=1-S,e.queue.writeBuffer(d,0,u),P(w,"vectrex",k(p,R,X),$),P(w,"blit",k($,R,p),z);return}if(N==="paint"){const X=Math.min(Number(E.scale)||.5,C)*(G?.7:1),$=Math.max(1,Math.round(D*X)),J=Math.max(1,Math.round(F*X));(!M||M.width!==$||M.height!==J)&&(M?.destroy(),M=v($,J,"style-dabs-"+ ++q)),u.set([$,J,$/D,A],16),e.queue.writeBuffer(d,0,u),P(w,"paintDabs",k(p,R,p),M),P(w,"paintCompose",k(p,R,M),z);return}e.queue.writeBuffer(d,0,u),P(w,N,k(p,R,p),z)}return{target(w,p){return(!m||m.width!==w||m.height!==p)&&(x(),m=v(w,p,"style-in-"+ ++q)),m},resolve(w,p,z,E,R,{moving:U=!1,dpr:G=1,paintScale:A=.5,metres:C=1}={}){const j=z.passes??[z],D=m.width,F=m.height;y++;let L=m;for(let V=0;V<j.length;V++){const N=V===j.length-1;let X=p;N||((!_||_.width!==D||_.height!==F)&&(_?.destroy(),_=v(D,F,"style-mid-"+ ++q)),X=_),d=f[Math.min(V,f.length-1)],g(w,L,X,j[V],E,R,{moving:U,dpr:G,paintScale:A,metres:C}),L=X}},stats:()=>({frames:y,size:m?[m.width,m.height]:null,dabs:M?[M.width,M.height]:null}),release:x}}const{cos:Ur,sin:Cr,PI:Ta}=Math;function Aa(e,t){const r=[],a=[],i=[],s=Cr(t),n=Ur(t),h=.5*(1-n)*n*n,f=-.014*s;function d(y,v,x,k){return r.push(y,v+f,x),a.push(k*.56,k*.74,k),r.length/3-1}function u(y,v,x){i.push(y,v,x)}function o(y,v,x,k){u(y,v,x),u(y,x,k)}const m=[[.115,1.15*s-.47*h],[.224,1.05*s-.2*h],[.322,.88*s+.29*h],[.5,.71*s+.95*h-.23*s*n]];function c(y){function v(P,q,_,g){let w=0,p=0,z=0;for(const[G,A]of m){const C=Math.min(P,G)-z;if(w+=C*Ur(A),p+=C*Cr(A),P<=G)break;z=G}const E=Math.max(0,(P-.224)/.276),R=.108*h*E,U=q*(.19*n+.14*s)*P*2;return d(y*(w-.022*h*E),p+_+U,q-R,g)}const x=i.length,k=v(.5,-.037,.001,.032);if(e===0){const P=v(0,.103,.005,.034),q=v(.224,.127,.024,.022),_=v(0,-.147,-.005,.01);u(P,q,_),u(q,k,_)}else if(e===1){let P=v(.014,.091,.008,.029),q=v(.014,-.081,-.006,.012);for(const[p,z,E]of[[.115,.115,-.082],[.224,.127,-.071],[.322,.096,-.079]]){const R=v(p,z,.022,.052),U=v(p,E,-.002,.01);o(P,R,U,q),P=R,q=U}const _=v(.44,.061,.005,.027),g=v(.462,-.093,-.008,.013),w=v(.392,-.049,-.006,.021);u(P,_,k),u(P,k,w),u(P,w,q),u(w,g,q)}else{let P;for(const[_,g,w,p]of[[.018,.076,-.078,.025],[.08,.089,-.086,.027],[.145,.107,-.079,.031],[.224,.127,-.073,.027],[.286,.113,-.064,.02],[.342,.082,-.055,.014]]){const z=[v(_,g,p*.34,.022),v(_,g-.016,p*.72,_===.224?.135:.072),v(_,g*.34,p,.032),v(_,w*.45,p*.55,.018),v(_,w,-.003,.009)];if(P){for(let E=0;E<4;E++)o(P[E],z[E],z[E+1],P[E+1]);u(P[4],z[4],v(_-.019,w-.016,-.007,.014))}P=z}const q=[[.442,.077],[.48,.029],[.5,-.037],[.48,-.086],[.447,-.103],[.408,-.106],[.368,-.1]];for(const[_,[g,w]]of q.entries()){const p=.293-_*.004,z=.11-_*.022,E=v(p,z,.008,.026),R=v(p-.015,z-.048,-.005,.009),U=_===2?k:v(g,w,-_*.002,.021),G=v(g-.043,w+.027,.003,.054),A=v(g-.037,w-.017,-.005,.012);u(E,G,R),u(R,G,A),u(G,U,A)}}if(y<0)for(let P=x;P<i.length;P+=3){const q=i[P];i[P]=i[P+1],i[P+1]=q}}c(1),c(-1);const S=d(0,.007,.235,.014),M=d(0,.007-.014*n,-.251,.011);if(e===0)u(S,d(-.052,0,-.2,.01),d(.052,0,-.2,.018)),u(M,d(0,.056,.153,.032),d(0,-.057,.14,.007));else if(e===1){const y=d(0,.002,-.153,.016),v=[d(.048,0,.043,.016),d(0,.055,.043,.047),d(-.048,0,.043,.016),d(0,-.054,.043,.009)];for(let x=0;x<4;x++){const k=v[x],P=v[(x+1)%4];u(k,P,S),u(P,k,y)}for(const x of[-1,1])u(v[3],M,d(x*.069,.004-.018*n,-.216,.024))}else{let y;for(const[x,k,P,q]of[[-.147,.001,.018,.013],[-.055,.002,.044,.035],[.044,-.004,.047,.046],[.104,.001,.034,.034],[.14,.016,.036,.036],[.17,.016,.026,.024],[.193,.019,.015,.013],[.225,.015,.005,.005]]){const g=Array.from({length:6},(w,p)=>{const z=2*Ta*p/6+Ta*.5,E=p===0?x>.17?.11:.058:p===3?.009:p===1||p===5?.022:.011;return d(P*Ur(z),k+q*Cr(z),x,E)});for(let w=0;w<6;w++){const p=(w+1)%6;y?o(y[w],y[p],g[p],g[w]):w>0&&p>0&&u(g[0],g[p],g[w])}y=g}for(let x=0;x<6;x++)u(y[x],y[(x+1)%6],S);const v=d(0,-.013,-.085,.036);for(const x of[1,-1]){let k=M;for(let _=1;_<=5;_++){const g=.014*_,w=d(x*g,.009-.013*n-_*.002,-.251+.0017*_*_,.01),p=d(x*(g-.006),.014-.013*n-_*.002,-.245+.0017*_*_,.048);u(v,k,p),u(v,p,w),k=w}const P=d(x*.032,.025,.154,.009),q=d(x*.03,.031,.145,.19);o(P,q,d(x*.033,.026,.139,.007),d(x*.034,.019,.147,.006))}}const l=new Ia;return l.setAttribute("position",new br(r,3)),l.setAttribute("color",new br(a,3)),l.setIndex(i),l.computeVertexNormals(),l.computeBoundingSphere(),l}const jt=zr*Ot*2,Lt=48,Ut=12,ea=`
struct Frame {
 vp:mat4x4f, eyeTime:vec4f, pixels:vec4f, first:vec4f, second:vec4f, rival:vec4f, head:vec4f, storm:array<vec4f,2>, screen:vec4f,
}
@group(0) @binding(0) var<uniform> frame:Frame;
`,Wi=ea+`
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
 let index=group.x+${zr}u*side;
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
 let phase=fract(pace+z+.11*sin(pace*2.))*${Ut}.;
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
`,Hi=ea+`
@group(0) @binding(1) var<storage,read> poses:array<vec4f>;
struct Vary {@builtin(position) clip:vec4f,@location(0) tint:vec3f}
@vertex fn wing(@builtin(vertex_index) index:u32,
 @location(0) p:vec4f,@location(1) v:vec4f,@location(2) shade:vec4f)->Vary{
 let glide=saturate(2.-2.*length(v.xyz));
 let forward=normalize(v.xyz);
 let phase=shade.w;
 let j=index*${Ut}u;
 let a=u32(phase);
 let stroke=mix(poses[j+a],poses[j+(a+1u)%${Ut}u],fract(phase));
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
`,Yi=ea+` 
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
`;function Xi(e){const t=Aa(e,0),r=t.attributes.position.count,a=new Float32Array(r*Ut*4);for(let i=0;i<Ut;i++){const s=i?Aa(e,i*Math.PI*2/Ut):t,{position:n,color:h}=s.attributes;for(let f=0;f<r;f++){const d=(f*Ut+i)*4;a[d]=n.getX(f),a[d+1]=n.getY(f),a[d+2]=n.getZ(f),a[d+3]=h.getZ(f)}s.dispose()}return{data:a,index:new Uint16Array(t.index.array)}}function Zi(e,t,r){const a=GPUBufferUsage,i=[],s=(E,R,U)=>{const G=e.createBuffer({label:"Rookstorm · "+E,usage:R|a.COPY_DST,size:U.byteLength??U});return U.byteLength&&e.queue.writeBuffer(G,0,U),i.push(G),G},n=e.createComputePipeline({layout:"auto",compute:{module:e.createShaderModule({label:"Rookstorm · flocking and LOD",code:Wi}),entryPoint:"flock"}}),h=e.createShaderModule({label:"Rookstorm · wingbeats",code:Hi+lt(wt(t))}),f=[0,1,2].map(E=>({shaderLocation:E,offset:E*16,format:"float32x4"})),d=e.createShaderModule({label:"Rookstorm · glow and slipstream",code:Yi+lt(wt(t))}),u=e.createRenderPipeline({layout:"auto",vertex:{module:d,entryPoint:"streak",buffers:[{arrayStride:Lt,stepMode:"instance",attributes:f}]},fragment:{module:d,entryPoint:"glow",targets:[{format:t,blend:{color:{operation:"add",srcFactor:"one",dstFactor:"one"},alpha:{operation:"add",srcFactor:"zero",dstFactor:"one"}}}]},primitive:{topology:"triangle-strip"},depthStencil:{format:r,depthCompare:je("less-equal"),depthWriteEnabled:!1}}),o=e.createRenderPipeline({layout:"auto",vertex:{module:h,entryPoint:"wing",buffers:[{arrayStride:Lt,stepMode:"instance",attributes:f}]},fragment:{module:h,entryPoint:"plumage",targets:[{format:t}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r,depthCompare:je("less"),depthWriteEnabled:!0}});function m(E,...R){return e.createBindGroup({layout:E.getBindGroupLayout(0),entries:R.map((U,G)=>({binding:G,resource:{buffer:U}}))})}const c=new Float32Array(52),S=s("frame",a.UNIFORM,c),M=s("paths",a.STORAGE,zr*2*32),l=s("birds",a.STORAGE,jt*32),y=s("visible",a.STORAGE|a.VERTEX,jt*Lt*3),v=s("fireflies",a.STORAGE|a.VERTEX,jt*Lt),x=m(u,S),k=new Uint32Array(20);k[15]=4;let P=!1;const q=[0,1,2].map(E=>{const{data:R,index:U}=Xi(E);return k[5*E]=U.length,{group:m(o,S,s("poses",a.STORAGE,R)),index:s("triangles",a.INDEX,U)}}),_=s("bins",a.STORAGE|a.INDIRECT|a.COPY_SRC,k),g=m(n,S,M,l,y,_,v);let w=-1,p,z=null;return{prepare(E,R){const{vp:U,camera:G,world:A,height:C,eye:j,economy:D}=R,{flight:F,layers:L}=A.rooks,V=F.time-w;U.toArray(c),j.toArray(c,16),c[19]=F.time,c[20]=.5*C*G.projectionMatrix.elements[5],c[21]=V>.35?0:Math.max(V,0),c[22]=+!!D,c[23]=Number(w<0||V>.35||V<0||!D&&z||p!==F.epoch),p=F.epoch,c.set(A.rooks.rim??[1,.411,.082],32),c[35]=F.scale??1,c[39]=Number(A.rooks.immersive),A.rooks.head?.toArray(c,36),c[48]=R.width*.5,c[49]=R.height*.5,P=!1;for(let X=0;X<2;X++){const $=F.clouds[X],J=40+4*X;c[J]=$.light??0,c[J+1]=$.chargePhase??0,c[J+2]=($.gather??0)*($.travel>=0?Math.max(0,1-3*$.travel):1),c[J+3]=$.spin??0,L[X].visible&&c[J]>.003&&(P=!0),(F.roosts??Os)[X].toArray(c,24+4*X),c[27+X*4]=+L[X].visible}e.queue.writeBuffer(S,0,c),e.queue.writeBuffer(M,0,F.guides),e.queue.writeBuffer(_,0,k);const N=E.beginComputePass();N.setPipeline(n),N.setBindGroup(0,g),N.dispatchWorkgroups(D?js:zr,2),N.end(),w=F.time,z=D},draw(E){E.setPipeline(o);for(const[R,U]of q.entries())E.setBindGroup(0,U.group),E.setVertexBuffer(0,y,R*jt*Lt,jt*Lt),E.setIndexBuffer(U.index,"uint16"),E.drawIndexedIndirect(_,R*20);P&&(E.setPipeline(u),E.setBindGroup(0,x),E.setVertexBuffer(0,v),E.drawIndirect(_,60))},dispose(){for(const E of i)E.destroy()}}}const Ki=Object.freeze({threshold:1024,cell:512,vertical:!1});function $i(e={}){const{threshold:t,cell:r,vertical:a}={...Ki,...e},i=a?t*2/Math.sqrt(3):t*Math.SQRT2;if(!(t>0)||!(r>0)||r>=i)throw new RangeError("floatingOrigin: need 0 < cell < threshold * "+(a?"2 / sqrt 3":"sqrt 2"));const s=new ye;let n=0;const h=f=>Math.round(f/r)*r;return{origin:s,threshold:t,cell:r,vertical:a,get recentres(){return n},offset(f){const d=f.x-s.x,u=f.z-s.z,o=a?f.y-s.y:0;return Math.hypot(d,o,u)},update(f){return this.offset(f)<=t?!1:(s.set(h(f.x),a?h(f.y):0,h(f.z)),n++,!0)},reset(){s.set(0,0,0)}}}function ts(e,t,r=new _e){const a=e.elements,i=r.elements;if(r!==e)for(let s=0;s<12;s++)i[s]=a[s];for(let s=0;s<4;s++)i[12+s]=a[s]*t.x+a[4+s]*t.y+a[8+s]*t.z+a[12+s];return r}function Qi(e,t,r=new _e){const a=e.elements,i=r.elements,s=t.x,n=t.y,h=t.z;for(let f=0;f<16;f+=4){const d=a[f+3];i[f]=a[f]-s*d,i[f+1]=a[f+1]-n*d,i[f+2]=a[f+2]-h*d,i[f+3]=d}return r}function Ji(e){return e.floatingOrigin??=$i(e.originOptions)}function en(e,t,r,a=new Float64Array(8)){if(!e)return a.set([0,-r.y,0,0,0,1,0,0]),a;const i=e.scale,s=e.geodetic([t.x/i,t.y/i,t.z/i]),{up:n}=e.tangentAt(s.lon,s.lat),{radius:h}=e.osculating([t.x/i,t.y/i,t.z/i]),f=e.point(s.lon,s.lat,0);return a[0]=f[0]*i-r.x,a[1]=f[1]*i-r.y,a[2]=f[2]*i-r.z,a[3]=h*i,a[4]=n[0],a[5]=n[1],a[6]=n[2],a[7]=0,a}const tn=Math.sin(8*Math.PI/180),rn=`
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

${Vs}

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
`;function _a(e,t,r="vertex"){let a=0;const i=e.map((s,n)=>{const h={shaderLocation:t+n,format:"float32x"+s,offset:a};return a+=4*s,h});return{arrayStride:a,stepMode:r,attributes:i}}const wr=[3,3,4,2,4,4,4,4],sr=[_a(wr,0),_a([4,4,4,4,4],8,"instance")],an={arrayStride:4,stepMode:"instance",attributes:[{shaderLocation:8,format:"uint32",offset:0}]},sn=[sr[0],an],dr=new _e,nn=new dt(1,1,1);function rs(e,t){if(t.userData?.crowd)return 29;if(t.userData?.emitter||t.userData?.nightLit)return 27;if(t.userData?.foliage)return 28;if(t.isMeshBasicMaterial||t.isSpriteMaterial)return 24;if(!t.isShaderMaterial)return 0;const r=t.uniforms;return Hs(e,t)||(r.pores?23:r.haze?21:r.time?25:26)}function qa(e,t,r){const a=e.createShaderModule({label:"Meridian • surface materials",code:rn+lt(wt(t))}),i=new Map,s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,n=e.createBindGroupLayout({entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{}},{binding:4,visibility:GPUShaderStage.FRAGMENT,texture:{viewDimension:"cube"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{}}]}),h=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"comparison"}}]}),f=e.createPipelineLayout({bindGroupLayouts:[n,h]}),d=[],u=b=>b?{module:a,entryPoint:"vsRows",buffers:sn}:{module:a,entryPoint:"vs",buffers:sr};function o(b,T){return d[(b?1:0)+(T?2:0)]??=e.createRenderPipeline({label:"Meridian • sun shadow casters"+(b?", cut out":""),layout:e.createPipelineLayout({bindGroupLayouts:[n]}),vertex:u(T),...b&&{fragment:{module:a,entryPoint:"casterCut",targets:[]}},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:je("less"),depthBias:-2,depthBiasSlopeScale:-1.5}})}function m(b,T){const B=b.blending===rr?"add":b.transparent?"alpha":"solid",W=(T?16:0)+(B==="add"?8:B==="alpha"?4:0)+(b.depthWrite?2:0)+(b.depthTest?1:0);if(!i.has(W)){const H=B+b.depthWrite+b.depthTest+(T?" rows":""),O=B==="solid"?void 0:{color:{srcFactor:"src-alpha",dstFactor:B==="add"?"one":"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};i.set(W,e.createRenderPipeline({label:"Meridian • "+H,layout:f,vertex:u(T),fragment:{module:a,entryPoint:"fs",targets:[{format:t,blend:O}]},primitive:{topology:"triangle-list"},depthStencil:{format:r,depthWriteEnabled:b.depthWrite,depthCompare:b.depthTest?je("less-equal"):"always"}}))}return i.get(W)}const c=new Map;function S(b){let T=c.get(b);if(!T){let B=function(){b.removeEventListener?.("dispose",B);for(const W of T.objects)W.destroy();c.delete(b)};T={objects:new Set,release:B,draws:new Map},c.set(b,T),b.addEventListener?.("dispose",B)}return T}function M(b,T,B,W,H=B.length,O=B.byteLength){const se=e.createBuffer({label:W,size:O,usage:T|GPUBufferUsage.COPY_DST});return b.objects.add(se),H&&e.queue.writeBuffer(se,0,B,0,H),se}const l=S(dr),y=e.createTexture({size:[1,1,6],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING});l.objects.add(y);const v=y.createView({dimension:"cube"}),x=e.createTexture({size:[1,1],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING});l.objects.add(x);const k=M(l,GPUBufferUsage.UNIFORM,new Float32Array(24)),P=e.createBindGroup({layout:h,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:x.createView()},{binding:2,resource:e.createSampler({compare:je("less")})}]}),q=M(l,GPUBufferUsage.STORAGE,new Float32Array(dr.elements)),_=M(l,GPUBufferUsage.VERTEX,new Float32Array([...dr.elements,1,1,1,1])),g=["clamp-to-edge","repeat"].map(b=>e.createSampler({addressModeU:b,addressModeV:b,minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"}));function w(b){const T=S(b||dr);if(T.view&&T.version===b?.version)return T.view;const B=b?.image??{width:1,height:1,data:new Uint8Array([255,255,255,255])},{width:W,height:H}=B;let O=B.data;if(!O){let ue=B.getContext?.("2d");if(!ue){const Y=document.createElement("canvas");Y.width=W,Y.height=H,ue=Y.getContext("2d"),ue.drawImage(B,0,0)}O=ue.getImageData(0,0,W,H).data}const se=O.length===W*H,te=(b?.isDataTexture||b?.userData?.aerial)&&b.generateMipmaps?1+Math.floor(Math.log2(Math.min(W,H))):1;T.texture||(T.texture=e.createTexture({size:[W,H],mipLevelCount:te,format:se?"r8unorm":b?.colorSpace===qs?"rgba8unorm-srgb":"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),T.objects.add(T.texture),T.view=T.texture.createView());const ee=se?1:4;let ie=W,xe=H;for(let ue=0;ue<te&&(e.queue.writeTexture({texture:T.texture,mipLevel:ue},O,{bytesPerRow:ie*ee},[ie,xe]),ue+1!==te);ue++){const Y=ie*ee,ve=new Uint8Array((ie>>1)*(xe>>1)*ee);let ae=0;for(let we=0;we+1<xe;we+=2)for(let pe=0;pe+1<ie;pe+=2)for(let De=0;De<ee;De++){const Ue=we*Y+pe*ee+De;ve[ae++]=O[Ue]+O[Ue+ee]+O[Ue+Y]+O[Ue+ee+Y]+2>>2}O=ve,ie>>=1,xe>>=1}return T.version=b?.version,T.view}function p(b,T,B,W,H,O="",se=W.length,te=W.byteLength){let ee=b[T];if(ee&&ee.size===te)e.queue.writeBuffer(ee,0,W,0,se);else{ee&&(b.objects.delete(ee),ee.destroy());const ie=H.name||H.parent?.name||H.geometry?.name||H.geometry?.type||H.type;b[T]=M(b,B,W,"Mesh "+T+O+" · "+ie,se,te)}return b[T]}let z=new Float32Array(0);function E(b,T,B,W){const H=sr[0].arrayStride/4,O=W*H;let se;O>1<<22?se=new Float32Array(O):(z.length<O&&(z=new Float32Array(Math.min(1<<22,Math.max(O,z.length*1.5))|0)),se=z.subarray(0,O).fill(0));let te=0;for(let ee=0;ee<b.length;ee++){const ie=b[ee];if(ie&&!ie.isInterleavedBufferAttribute&&!ie.normalized&&ie.array instanceof Float32Array){const xe=Math.min(ie.itemSize,wr[ee]),ue=ie.array,Y=ie.itemSize;for(let ve=0,ae=te,we=B*Y;ve<W;ve++,ae+=H,we+=Y)for(let pe=0;pe<xe;pe++)se[ae+pe]=ue[we+pe]}else if(ie){const xe=Math.min(ie.itemSize,wr[ee]);for(let ue=B,Y=te;ue<B+W;ue++,Y+=H)se[Y]=ie.getX(ue),xe>1&&(se[Y+1]=ie.getY(ue)),xe>2&&(se[Y+2]=ie.getZ(ue)),xe>3&&(se[Y+3]=ie.getW(ue))}te+=wr[ee]}for(let ee=6;ee<se.length;ee+=H)T.color||(se[ee]=se[ee+1]=se[ee+2]=1),T.color?.itemSize!==4&&(se[ee+3]=1);return se}const R=[null,null,null,null,null,null,null,null];function U(b){return R[0]=b.position,R[1]=b.normal,R[2]=b.color,R[3]=b.uv,R[4]=b.wall??b.paving??b.trait,R[5]=b.panel,R[6]=b.skinIndex,R[7]=b.skinWeight,R}const G=b=>b?.data?.version??b?.version;function A(b,T){if(!b.fields)return!1;for(let B=0;B<8;B++)if(b.fields[B]!==T[B]||b.version[B]!==G(T[B]))return!1;return!0}function C(b,T,B,W){if(!b.vertex||b.vertex.size>=W||b.partialBase!==B.base||b.partialVersion<B.floor||!b.partialCount||!A(b,b.fields))return 0;for(let O=0;O<T.length;O++)if(T[O]?.itemSize!==b.fields[O]?.itemSize||G(T[O]))return 0;let H=Math.min(b.partialCount,B.vertexCount);for(const O of B.log)O.v>b.partialVersion&&(H=Math.min(H,O.start));return H}let j=null;const D=[];function F(b,T){const B=S(b),W=b.attributes,H=U(W),O=b.userData.partial;if(O&&B.vertex&&B.partialBase===O.base&&B.partialVersion>=O.floor&&A(B,H)){if(B.partialVersion!==O.version){const se=sr[0].arrayStride;for(const te of O.log)te.v>B.partialVersion&&e.queue.writeBuffer(B.vertex,te.start*se,E(H,W,te.start,te.count));B.partialVersion=O.version}}else if(!B.vertex||O||!A(B,H)){const se=sr[0].arrayStride,te=W.position.count*se,ee=O?C(B,H,O,te):0,ie=E(H,W,ee,(O?.vertexCount??W.position.count)-ee),xe=O?GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_SRC:GPUBufferUsage.VERTEX;if(ee){const ue=B.vertex,Y=ee*se;B.vertex=M(B,xe,ie,ue.label,0,te),j??=e.createCommandEncoder({label:"Mesh growth"}),j.copyBufferToBuffer(ue,0,B.vertex,0,Y),ie.length&&e.queue.writeBuffer(B.vertex,Y,ie),B.objects.delete(ue),D.push(ue)}else p(B,"vertex",xe,ie,T,"",ie.length,te);B.fields=H.slice(),B.version=H.map(G),B.partialBase=O?.base,B.partialVersion=O?.version}return O&&(B.partialCount=O.vertexCount),b.index&&(b.index!==B.indices||B.indexVersion!==b.index.version)&&(O&&b.index===B.indices&&B.index?.size===b.index.array.byteLength?O.indexCount&&e.queue.writeBuffer(B.index,0,b.index.array,0,O.indexCount):O&&b.index.array instanceof Uint32Array?p(B,"index",GPUBufferUsage.INDEX,b.index.array,T,"",O.indexCount):p(B,"index",GPUBufferUsage.INDEX,new Uint32Array(b.index.array),T),B.indices=b.index,B.indexVersion=b.index.version),B}const L=new _e,V=new Or;function N(b,T){const B=b[T],W=b[T+1],H=b[T+2],O=b[T+3];if(!(O>0))return!1;const se=V.planes;for(let te=0;te<6;te++){const ee=se[te],ie=ee.normal;if(ie.x*B+ie.y*W+ie.z*H+ee.constant<-O)return!1}return!0}function X(b,T,B){const{data:W,slot:H,bounds:O}=b;let se=b.visibleCount;if(!b.denseReady){b.dense?.length!==T.count&&(b.dense=new Uint32Array(T.count));for(let Y=0;Y<B;Y++)H[Y]&&(b.dense[(H[Y]-1)/20]=Y);b.denseReady=!0}const te=b.dense,ee=b.edits??=new Uint32Array(8);let ie=0,xe=W.length,ue=0;for(let Y=0;Y<B;Y++){const ve=H[Y];let ae,we;if(N(O,Y*4)){if(ve)continue;ae=se++,we=Y}else{if(!ve||(H[Y]=0,ae=(ve-1)/20,se--,ae===se))continue;we=te[se]}te[ae]=we;const pe=ae*20;H[we]=pe+1;for(let De=0;De<16;De++)W[pe+De]=T.array[we*16+De];W.fill(1,pe+16,pe+20),xe=Math.min(xe,pe),ue=Math.max(ue,pe+20),ie<ee.length&&(ee[ie]=pe),ie++}if(b.visibleCount=se,!ie||xe>=se*20)return b.instance;if(ue=Math.min(ue,se*20),ie>ee.length||ue-xe<=1024)e.queue.writeBuffer(b.instance,xe*4,W,xe,ue-xe);else{ee.fill(W.length,ie),ee.sort();let Y=xe,ve=xe+20;for(let ae=1;ae<ie&&ee[ae]<ue;ae++)ee[ae]-ve>=1024&&(e.queue.writeBuffer(b.instance,Y*4,W,Y,ve-Y),Y=ee[ae]),ve=ee[ae]+20;e.queue.writeBuffer(b.instance,Y*4,W,Y,ve-Y)}return b.instance}function $(b,T,B,W,H){for(let O=0;O<16;O++)b[T++]=B.array[16*H+O];return b[T++]=W?W.getX(H):1,b[T++]=W?W.getY(H):1,b[T++]=W?W.getZ(H):1,b[T++]=W&&W.itemSize>3?W.getW(H):1,T}function J(b,T){const B=b.instanceMatrix,W=b.instanceColor;if(T.rowMatrix!==B||T.matrixVersion!==B.version||T.rowColor!==W||T.colorVersion!==W?.version){const H=new Float32Array(B.count*20);for(let O=0;O<B.count;O++)$(H,O*20,B,W,O);p(T,"rows",GPUBufferUsage.STORAGE,H,b),T.rowMatrix=B,T.rowColor=W,T.matrixVersion=B.version,T.colorVersion=W?.version}return T.rows}function Q(b,T,B,W){const H=W*4,O=16*W,se=B.center.x,te=B.center.y,ee=B.center.z,ie=b.bounds;b.slot[W]=0,ie[H]=T[O]*se+T[O+4]*te+T[O+8]*ee+T[O+12],ie[H+1]=T[O+1]*se+T[O+5]*te+T[O+9]*ee+T[O+13],ie[H+2]=T[O+2]*se+T[O+6]*te+T[O+10]*ee+T[O+14];const xe=T[O]*T[O]+T[O+1]*T[O+1]+T[O+2]*T[O+2],ue=T[O+4]*T[O+4]+T[O+5]*T[O+5]+T[O+6]*T[O+6],Y=T[O+8]*T[O+8]+T[O+9]*T[O+9]+T[O+10]*T[O+10];ie[H+3]=B.radius*Math.sqrt(Math.max(xe,ue,Y))}function K(b,T,B){if(!b.isInstancedMesh)return _;const W=b.instanceMatrix,H=b.instanceColor,O=B.shadowCaster?1/0:b.userData.maxDistance?.()??1/0,se=(B.economy===!0||b.userData.cullInstances===!0)&&b.count>=128,te=B.shadowCaster||b.userData.cullInstances==="always"?b.count>=16:b.frustumCulled&&(O<1/0||se);te&&L.multiplyMatrices(B.cullVP??B.vp,b.matrixWorld);const ee=te&&b.userData.staticInstances===!0&&!b.isSkinnedMesh&&!b.userData.partial&&W.count*80<=e.limits.maxStorageBufferBindingSize,ie=!ee&&te&&!H&&O===1/0&&b.geometry.userData.unorderedInstances===!0&&!b.material.transparent&&b.material.depthTest&&b.material.depthWrite,xe=T.matrix===W&&T.matrixVersion===W.version,ue=T.color===H&&T.colorVersion===H?.version;if(T.instance&&xe&&ue&&T.cull===te&&T.sourceCount===b.count&&T.unordered===ie&&T.indexed===ee&&(!te||T.vp.equals(L)&&T.maxDistance===O&&(O===1/0||T.eye.equals(B.eye))))return T.instance;te&&(b.geometry.boundingSphere||b.geometry.computeBoundingSphere(),V.setFromProjectionMatrix(L,Ht),(T.vp??=new _e).copy(L),O<1/0&&(T.eye??=new ye).copy(B.eye),T.maxDistance=O,T.slot?.length!==W.count&&(T.slot=new Uint32Array(W.count)));const Y=ee?1:20;(T.indexed!==ee||T.data?.length!==W.count*Y)&&(T.indexed=ee,T.data=ee?new Uint32Array(W.count):new Float32Array(W.count*Y),T.slot?.fill(0));const ve=T.data;let ae=0;const we=Math.min(b.count,W.count);if(ie&&T.unordered&&xe&&ue&&T.sourceCount===we)return X(T,W,we);T.unordered=ie,T.denseReady=!1;let pe=te&&(!T.cull||!xe||T.sourceCount!==we);const De=W.array,Ue=b.geometry.boundingSphere,$e=b.userData.partial;if(pe&&$e&&T.cull&&T.matrix===W&&T.color===H&&T.boundsBase===$e.base&&T.boundsVersion>=$e.floor&&T.bounds?.length===W.count*4){for(const Be of $e.log)if(Be.v>T.boundsVersion)for(let Xe=Be.start;Xe<Be.start+Be.count;Xe++)Q(T,De,Ue,Xe);pe=!1}te&&(T.boundsBase=$e?.base,T.boundsVersion=$e?.version),pe&&T.bounds?.length!==W.count*4&&(T.bounds=new Float32Array(W.count*4)),te&&!ue&&(!$e||xe)&&T.slot.fill(0);let Se=ve.length,it=0,St=0,Tt=0;const Oe=b.matrixWorld.elements,Te=B.eye?.x??0,Me=B.eye?.y??0,cr=B.eye?.z??0,fr=O<1/0?b.matrixWorld.getMaxScaleOnAxis():1;for(let Be=0;Be<we;Be++){if(te){const Xe=Be*4;pe&&Q(T,De,Ue,Be);let nt=N(T.bounds,Xe);if(nt&&O<1/0){const At=T.bounds,Le=At[Xe],Kt=At[Xe+1],mt=At[Xe+2],Bt=Oe[0]*Le+Oe[4]*Kt+Oe[8]*mt+Oe[12]-Te,Ie=Oe[1]*Le+Oe[5]*Kt+Oe[9]*mt+Oe[13]-Me,gt=Oe[2]*Le+Oe[6]*Kt+Oe[10]*mt+Oe[14]-cr;nt=Math.sqrt(Bt*Bt+Ie*Ie+gt*gt)<=O+At[Xe+3]*fr}if(!nt){T.slot[Be]=0;continue}if(T.slot[Be]===ae+1){ae+=Y;continue}T.slot[Be]=ae+1}ae<Se?Se=ae:ae-it>Tt-St&&(St=it,Tt=ae),it=ae+Y,ee?ve[ae++]=Be:ae=$(ve,ae,W,H,Be)}return T.cull=te,T.sourceCount=b.count,T.visibleCount=ae/Y,T.matrix=W,T.color=H,T.matrixVersion=W.version,T.colorVersion=H?.version,!T.instance||T.instance.size!==ve.byteLength?p(T,"instance",GPUBufferUsage.VERTEX,ve,b,B.shadowCaster?" shadow":B.mirrored?" mirror":"",ae):(Tt-St>=1024&&(e.queue.writeBuffer(T.instance,Se*4,ve,Se,St-Se),Se=Tt),it>Se&&e.queue.writeBuffer(T.instance,Se*4,ve,Se,it-Se),T.instance)}const re=new _e;function le(b,T){if(!b.isSkinnedMesh)return q;const B=b.skeleton;B.update();const W=T.boneData??=new Float32Array(B.bones.length*16);for(let H=0;H<W.length;H+=16)re.fromArray(B.boneMatrices,H).premultiply(b.bindMatrixInverse).multiply(b.bindMatrix).toArray(W,H);return p(T,"bones",GPUBufferUsage.STORAGE,W,b)}const fe=new Or,ce=new la,he=new la;function ke(b){return b.boundingSphere!==void 0?(b.boundingSphere===null&&b.computeBoundingSphere(),he.copy(b.boundingSphere).applyMatrix4(b.matrixWorld)):(b.geometry.boundingSphere===null&&b.geometry.computeBoundingSphere(),he.copy(b.geometry.boundingSphere).applyMatrix4(b.matrixWorld))}const Pe=4,be=new ye,Z=new ye,ne=new ye,de=new dt,me=new dt,Ce=new dt,ge=new dt,qe=new dt(0),I=new Float32Array(128),oe=new Float64Array(8),Ee=new ye,ze=new _e,bt=new ye,Yt=new _e,at=[],Dt=[];let ht=0,Re=null,ct,Ke=!1,Xt=null,st=null,zt=null,kt=null,Je=0,Gt=!1,Mt=!1;function Zt(b,T,B,W,H,O){const se=Dt[ht]??={mesh:null,m:null,g:null,first:0,count:0,distance:0};se.mesh=b,se.m=T,se.g=B,se.first=W,se.count=H,se.distance=O,at[ht++]=se}function pt(b,T){const B=kt;if(!b?.visible||ct&&ct==="transparent"!==b.transparent||Ke&&!cn(zt,b))return;if(!T&&B.userData.ranges&&B.index)return Fe(b);const W=B.drawRange,H=Math.max(W.start,T?.start??0),O=Math.min(W.start+W.count,T?T.start+T.count:1/0,B.index?.count??B.attributes.position.count);O>H&&Zt(zt,b,B,H,O-H,Je)}const Ye=[],Ne=[];function Fe(b){const T=kt,B=zt,W=Re;let H=0;const O=T.userData.minorDistance?.(!!W.mirrored)??1/0;for(const te of T.userData.ranges)te.count&&(ce.copy(te.sphere).applyMatrix4(B.matrixWorld),!(B.frustumCulled&&!fe.intersectsSphere(ce))&&(W.portal&&B.frustumCulled&&!W.portal.visible(ce)||te.minor&&O<1/0&&ce.center.distanceTo(W.eye)-ce.radius>O||(H&&Ne[H-1]===te.start?Ne[H-1]=te.start+te.count:(Ye[H]=te.start,Ne[H++]=te.start+te.count))));const se=W.mirrored?1:T.userData.maxRuns??Pe;for(;H>se;){let te=1;for(let ee=2;ee<H;ee++)Ye[ee]-Ne[ee-1]<Ye[te]-Ne[te-1]&&(te=ee);Ne[te-1]=Ne[te];for(let ee=te;ee+1<H;ee++)Ye[ee]=Ye[ee+1],Ne[ee]=Ne[ee+1];H--}for(let te=0;te<H;te++)Zt(B,b,T,Ye[te],Ne[te]-Ye[te],Je)}function Pt(b){if(b.isHemisphereLight||b.isAmbientLight){Gt=!0,me.add(ge.copy(b.color).multiplyScalar(b.intensity)),Ce.add(ge.copy(b.groundColor??b.color).multiplyScalar(b.intensity));return}if(b.isDirectionalLight){Mt=!0,ne.copy(b.position).sub(b.target.position).normalize(),de.add(ge.copy(b.color).multiplyScalar(b.intensity));return}if(!b.isMesh&&!b.isSprite||b===st||b.isReflector||b.splatCount!=null||b.distanceLocal||b.toGraph||b.lucidState||b.program||b.lucidDocument||b.material?.isShaderMaterial&&!b.material.depthTest&&!b.material.depthWrite)return;const T=b.geometry;if(!T?.attributes?.position?.count||b.count===0||Xt?.layers&&!b.layers.test(Xt.layers)||Ke&&(b.isSprite||!ln(b))||b.frustumCulled&&!b.isSprite&&!b.isSkinnedMesh&&!fe.intersectsObject(b))return;const B=Re;if(!(B.portal&&b.frustumCulled&&!b.isSprite&&!b.isSkinnedMesh&&!B.portal.visible(ke(b)))&&!(B.mirrored&&b.userData.reflect===!1))if(zt=b,kt=T,Je=be.setFromMatrixPosition(b.matrixWorld).distanceToSquared(B.eye),Array.isArray(b.material))for(const W of T.groups)pt(b.material[W.materialIndex],W);else pt(b.material)}function lr(b,T,B){const{scene:W,preset:H={},vp:O,eye:se,camera:te,mirrored:ee}=T,ie=B==="shadow";T.matricesFresh||W.updateMatrixWorld(!0),fe.setFromProjectionMatrix(T.cullVP??O,Ht);const xe=W.fog,ue=T.world?.globe?T.world.sky:null;ue?.sun?ne.fromArray(ue.sun).normalize():H.sun?ne.fromArray(H.sun).normalize():ne.set(1,1,1).normalize(),de.set(0),me.set(0),Ce.set(0),ht=0,Re=T,ct=B,Ke=ie,Xt=te,st=T.world?.objects?.get("water"),Gt=Mt=!1,W.traverseVisible(Pt);const Y=Gt,ve=Mt;at.length=ht;const ae=Ys(T.world),we=ue?.mode==="instant"?Math.min(ue.sunUp,ue.targetSunUp)<tn:!!H.night,pe=ue?.ambient??H.ambient??1.5;Y||(me.set(12771327).multiplyScalar(pe),Ce.set(7888498).multiplyScalar(pe)),ve||de.set(16766379).multiplyScalar(ue?.light??H.light??3.1);const De=Ns(T.world,de,me,Ce,ue,ne.y);at.sort(on);const Ue=T.origin??Ee;ts(O,Ue,ze).toArray(I),bt.subVectors(se,Ue).toArray(I,32),ne.toArray(I,36),I[39]=xe?.near??H.fog?.[1]??1e6,(xe?.color??ge.set(H.fog?.[0]??0)).toArray(I,40),I[43]=xe?.far??H.fog?.[2]??2e6,I[58]=ee?Number(H.surface)||0:-1e30,I[80]=Ue.x,I[81]=Ue.y,I[82]=Ue.z,I.set(en(T.world?.globe,se,Ue,oe),84),I[91]=ue?.mode==="instant"?1:0,de.toArray(I,60),me.toArray(I,64),I[67]=H.moonrise?2:H.river?1:0,Ce.toArray(I,68),I[83]=H.haze?.density??0,I[63]=H.haze?.falloff??0,I[71]=H.haze?.clear??0;const $e=H.haze?.smog;I[92]=$e?.color?.[0]??0,I[93]=$e?.color?.[1]??0,I[94]=$e?.color?.[2]??0,I[95]=$e?.density??0;const Se=T.world?.lampGrid;Se?.strength>0?(I[96]=Se.centre[0]-Ue.x,I[97]=Se.centre[1]-Ue.y,I[98]=Se.centre[2]-Ue.z,I[99]=Se.strength,I.set(Se.ax,100),I[103]=Se.pitch,I.set(Se.az,104),I[107]=Se.rowZ,I[108]=Se.side,I[109]=Se.y,I[110]=Se.awningY,I.set(Se.colour,112),I[115]=Se.half,I[116]=Se.inset,I[117]=Se.slope,I[118]=Se.depth):I[99]=0;const it=H.haze?.high;I[120]=it?.[0]?.density??0,I[121]=it?.[0]?.falloff??0,I[122]=it?.[1]?.density??0,I[123]=it?.[1]?.falloff??0;let St,Tt=0,Oe=0;ie||b.setBindGroup(1,T.shadowGroup??P);for(const{mesh:Te,m:Me,g:cr,first:fr,count:Be}of at){const Xe=F(cr,Te),nt=Te.isInstancedMesh?S(Te):Xe,At=ie?nt.shadowDraws??=new Map:ee?nt.mirrorDraws??=new Map:nt.draws;let Le=At.get(Te);Le||(Le={objects:nt.objects,groups:new Map},At.set(Te,Le));const Kt=K(Te,Le,T),mt=Te.isInstancedMesh?Le.cull?Le.visibleCount:Te.count:1;if(!mt)continue;const Bt=Le.indexed?J(Te,nt):le(Te,Le),Ie=rs(Te,Me),gt=Me.uniforms,aa=Ws(Te,Me)??gt?.pores?.value??gt?.grain?.value,$t=aa??Me.map,Pr=w($t),sa=Me.id*4+(ee?1:0)+(ie?2:0);let et=Le.groups.get(sa);if(Te.isSprite?(be.setFromMatrixPosition(Te.matrixWorld),Z.setFromMatrixScale(Te.matrixWorld),re.extractRotation(te.matrixWorld).scale(Z).setPosition(be.sub(Ue)).toArray(I,16)):Qi(Te.matrixWorld,Ue,Yt).toArray(I,16),I[35]=gt?.time?.value??T.time??0,(Me.color??nn).toArray(I,44),I[47]=Me.opacity,ge.copy(Me.emissive??qe).multiplyScalar(Me.emissiveIntensity??1).toArray(I,48),Ie===27){I[48]=Me.userData.emitter?De[Me.userData.emitter]??1:1;const Qt=Me.userData.blink&&Is[Me.userData.emitter]?.drift;I[76]=Qt?1/(Qt[0]+Qt[1]*ua(_r.sunUp)):0,I[77]=Me.userData.morse??0}I[51]=Ie,I[52]=Me.roughness??.55,I[53]=Me.metalness??0,I[54]=Te.isSkinnedMesh?1:0,I[55]=Me.fog?1:0,I[56]=Me.vertexColors?1:0;const ws=$t?.format===_s||$t?.userData?.coverage;if(I[57]=(!aa&&$t?.flipY?1:0)+(ws?2:0),I[59]=Me.alphaTest||0,Ie===21&&(gt.haze.value.toArray(I,72),gt.glow.value.toArray(I,76)),Ie<=1){I[75]=Ie===0&&we?(Me.userData?.nightWindows??0)*De.window/.62:0;const Ve=ae.gpu;I[76]=Ve[0],I[77]=Ve[1],I[78]=Ve[2],I[72]=Ve[3],I[73]=Ve[4],I[74]=Ve[5]}else Ie>=4&&Ie<=7?(I[72]=_r.sunUp,I[75]=De.window):Ie!==21&&(I[75]=0);I[79]=Ie===0?Me.userData?.coat??0:0,I[111]=Me.userData?.translucent??0,I[119]=Me.userData?.marketStone?1:0;const ia=Ie===0?Me.userData?.frond:void 0;if(ia!==void 0){const Ve=ua(_r.sunUp);I[124]=(De.window??0)/(.9*Ve),I[125]=Ve,I[126]=ia,I[127]=1}else I[124]=0;Ie===28&&(I[76]=Me.userData.sway??0);const Sr=T.panorama??v,Tr=w(T.world?.aerial);if(!et||et.sampled!==Pr||et.bones!==Bt||et.skyView!==Sr||et.ground!==Tr){const Ve=et?.uniform??M(nt,GPUBufferUsage.UNIFORM,I,"Mesh uniforms");et&&e.queue.writeBuffer(Ve,0,I);const Qt=g[$t?.wrapS===Va?1:0],bs=e.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:Ve}},{binding:1,resource:{buffer:Bt}},{binding:2,resource:Pr},{binding:3,resource:Qt},{binding:4,resource:Sr},{binding:5,resource:Tr}]});et={sampled:Pr,bones:Bt,group:bs,uniform:Ve,skyView:Sr,ground:Tr},Le.groups.set(sa,et)}else e.queue.writeBuffer(et.uniform,0,I);const Ar=ie?o(Me.alphaTest>0,Le.indexed):m(Me,Le.indexed);St!==Ar&&b.setPipeline(Ar),St=Ar,T.world?.drawLog?.(Te,ee,ie),b.setBindGroup(0,et.group),b.setVertexBuffer(0,Xe.vertex),b.setVertexBuffer(1,Kt),cr.index?(b.setIndexBuffer(Xe.index,"uint32"),b.drawIndexed(Be,mt,fr)):b.draw(Be,mt,fr),Tt++,Oe+=Be/3*mt}if(j){e.queue.submit([j.finish()]),j=null;for(const Te of D)Te.destroy();D.length=0}for(let Te=0;Te<ht;Te++)at[Te].mesh=at[Te].m=at[Te].g=null;return{draws:Tt,triangles:Oe}}function Mr(){for(const b of c.values())b.release();i.clear()}return{draw:lr,dispose:Mr,shadowLayout:h}}function on(e,t){return Number(e.m.transparent)-Number(t.m.transparent)||e.mesh.renderOrder-t.mesh.renderOrder||(e.m.transparent?t.distance-e.distance:e.m.id-t.m.id)}function ln(e){for(let t=e;t;t=t.parent)if(t.userData.castShadow===!1)return!1;return!0}function cn(e,t){if(t.transparent||t.opacity<1)return!1;const r=rs(e,t);return r===24?t.alphaTest>0:r===0||r===1||r===2||r===23||r===27||r===28||r===29}const fn=`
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
`,xt=Zs,un=(e,t)=>((t&xt-1)*xt+(e&xt-1))*16;function dn(e,t=new Float32Array(xt*xt*16)){for(const r of e.values()){const a=un(r.x,r.z);t[a]=r.h,t[a+1]=r.top,t[a+2]=r.wx,t[a+3]=r.wz,t[a+4]=r.offx,t[a+5]=r.offz,t[a+6]=r.v,t[a+7]=r.s,t[a+8]=r.typ,t[a+9]=r.roof,t[a+10]=r.fl,t[a+11]=r.egg,t[a+12]=r.x,t[a+13]=r.z,t[a+14]=r.wild?0:1,t[a+15]=r.editable?1:0}return t}const hn=`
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
const CS = ${Xs}.;
const MASK = ${xt-1};
const DECK = 2.35;
fn driftSeconds() -> f32 {return f.eyeTime.w;}
${fn}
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
`;function Ea(e,t,r){const a=e.createShaderModule({code:hn+lt(wt(t)),label:"Drift harbour · local cells"}),i=e.createRenderPipeline({layout:"auto",vertex:{module:a,entryPoint:"vert"},fragment:{module:a,entryPoint:"harbour",targets:[{format:t}]},depthStencil:{format:r,depthWriteEnabled:!0,depthCompare:je("less")}}),s=(y,v)=>e.createBuffer({size:y,usage:v|GPUBufferUsage.COPY_DST}),n=new Float32Array(xt*xt*16),h=s(n.byteLength,GPUBufferUsage.STORAGE),f=[0,1].map(()=>s(192,GPUBufferUsage.UNIFORM)),d=s(8,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),u=e.createSampler({minFilter:"linear",magFilter:"linear"}),o=new _e,m=new Float32Array(48);let c=-1,S,M,l=!1;return{draw(y,v){const{world:x,vp:k,eye:P,mirrored:q,economy:_,time:g,width:w,height:p}=v,z=x.drift;if(!z.layer.visible)return;c!==z.cells.revision&&(e.queue.writeBuffer(h,0,dn(z.cells.cells,n)),c=z.cells.revision),S!==v.panorama&&(S=v.panorama,M=f.map(G=>e.createBindGroup({layout:i.getBindGroupLayout(0),entries:[{buffer:G},{buffer:h},{buffer:d},S,u].map((A,C)=>({resource:A,binding:C}))})));const E=Number(q);o.makeTranslation(P.x,P.y,P.z).premultiply(k).toArray(m),o.invert().toArray(m,16),P.toArray(m,32),m[35]=g,m.set(v.preset.sun,36),m[39]=q?2:_?1:0;const R=z.editing&&!q?z.selected:null;m[40]=R?.x??-999,m[41]=R?.z??-999;const U=q?null:z.pickRequest;m[42]=U?Math.floor(w*U.x):-1,m[43]=U?Math.floor(p*U.y):-1,m.set([.75,.47,.4,z.trace&&z.editing&&!q?1:0],44),e.queue.writeBuffer(f[E],0,m),U&&(z.pickRequest=null,e.queue.writeBuffer(d,0,new Int32Array([-999,-999]))),y.setPipeline(i),y.setBindGroup(0,M[E]),y.draw(3),U&&(v.readDriftPick=G=>{const A=s(8,GPUBufferUsage.MAP_READ);G.copyBufferToBuffer(d,0,A,0,8),queueMicrotask(async()=>{try{await A.mapAsync(GPUMapMode.READ);const[C,j]=new Int32Array(A.getMappedRange());l||z.select(C,j,U)}catch(C){l||console.warn("Drift pick failed",C)}finally{A.destroy()}})})},dispose(){l=!0;for(const y of[h,d,...f])y.destroy()}}}const as=`
@group(0) @binding(1) var noiseMap: texture_2d<f32>;
@group(0) @binding(2) var repeatSampler: sampler;
fn noise(p: vec2f) -> f32 {
  let z = fract(p);
  let uv = (floor(p) + z*z*(vec2f(3.)-2.*z) + vec2f(.5)) / 256.;
  return textureSampleLevel(noiseMap, repeatSampler, uv, 0.).r;
}
`,pn=`
${as}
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
`,mn=`
${as}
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
  return SkyVertex(vec4f(xy,${Qr},1.),p.xyz);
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
`;function gn(e,t){if(t.fill(0,144,152),!e)return t;e.updateWorldMatrix(!0,!1);const r=e.matrixWorld.elements,a=Math.hypot(r[0],r[2])||1,i=Math.hypot(r[8],r[10])||1,s=Math.hypot(r[0],r[1],r[2])||1;return t.set([r[12],r[14],r[0]/a,r[2]/a,r[8]/i,r[10]/i,1/s,1],144),t}function vn(e,t,r,a=[1,0,0,0,0,1,0,0,0,0,1,0],i=null){if(!e)return r.fill(0,80,84),r.set([1,0,0,0,0,1,0,0,0,0,1,0],84),r.length>=128&&(r.fill(0,96),r[101]=1),r;const s=e.scale,n=[t.x/s,t.y/s,t.z/s],h=e.tangent(n),f=h.h-(e.frame.origin.h??0),d=e.body?.sky??{space_from_m:2e4,space_to_m:15e4,limb_height:.012,limb:"blue"},u=(Math.min(d.space_to_m,Math.max(d.space_from_m,f))-d.space_from_m)/(d.space_to_m-d.space_from_m);r[80]=e.radius*s,r[81]=d.limb_height,r[82]=d.limb==="orange"?1:0,r[83]=u*u*(3-2*u);const[o,m,c]=h.up,S=m,M=1/(1+S),l=c,y=-o,v=[[1-M*y*y,-y,M*l*y],[y,1-M*(l*l+y*y),-l],[M*l*y,l,1-M*l*l]];if(S>-.999999)for(let x=0;x<3;x++)for(let k=0;k<3;k++)a[x*4+k]=v[k][x];else a.splice(0,12,1,0,0,0,0,-1,0,0,0,0,-1,0);if(r.set(a,84),r.length<128)return r;if(i?.sun?r.set(i.sun,96):r.fill(0,96,99),r[99]=i?.mode==="instant"?1:0,r.set(h.up,100),r[103]=f*s,i?.sky){const[x,k]=[i.sky.day,i.sky.night];for(let P=0;P<3;P++)r.set(x[P],104+4*P),r.set(k[P],116+4*P)}if(r.length<140)return r;if(i?.stars){for(let x=0;x<3;x++)r.set(i.stars[x],128+4*x);r[131]=1}else r.fill(0,128,140);return r}function yn(e,t,r=Ct){const a=e.createComputePipeline({label:"Bake atmosphere",layout:"auto",compute:{module:e.createShaderModule({code:pn}),entryPoint:"bake"}}),i=e.createShaderModule({label:"Sea and sky",code:mn+lt(wt(t))});function s(D){return e.createRenderPipeline({label:D,layout:"auto",vertex:{module:i,entryPoint:D+"Vert"},fragment:{module:i,entryPoint:D+"Frag",targets:[{format:t}]},depthStencil:{format:r,depthWriteEnabled:D==="water",depthCompare:je("less-equal")}})}const n=s("sky"),h=s("water");function f(D,F){return e.createBindGroup({layout:D.getBindGroupLayout(0),entries:F.flatMap((L,V)=>L?[{resource:L,binding:V}]:[])})}function d(D){return e.createBuffer({size:D,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}const u=d(192),o=new Float32Array(152),m=[1,0,0,0,0,1,0,0,0,0,1,0],c=Array.from({length:3},()=>d(o.byteLength)),S=[],M={magFilter:"linear",minFilter:"linear"},l=e.createSampler(M),y=e.createSampler({...M,addressModeU:"repeat",addressModeV:"repeat"}),v=e.createTexture({size:[256,256],format:"r8unorm",usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING}),x=v.createView();let k=87954;const P=Uint8Array.from({length:256*256},()=>(k=Math.imul(1664525,k)+1013904223)>>>24);e.queue.writeTexture({texture:v},P,{bytesPerRow:256},[256,256]);const q=e.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING}),_=new Uint16Array(15376*6);for(let D=0;D<124;D++)for(let F=0;F<124;F++){const L=D*125+F;_.set([L,L+125,L+1,L+1,L+125,L+126],(D*124+F)*6)}const g=e.createBuffer({size:_.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(g,0,_);const w=new _e,p=new _e,z=new ye,E=new dt;let R,U,G,A;function C(D,F){const{planet:L=[.235,.214,-1],planetRadius:V=0,top:N=[.035,.089,.19],middle:X=[.36,.42,.58],horizon:$=[1,.644,.378],halo:J=[1,.85,.62],cloud:Q=1,stars:K=1,skySize:re=864,planetAxis:le=[-.36,.86,.366],planetLight:fe=[-1,-.28,-.32],moons:ce=[]}=D,he=Math.min(re,F?384:e.adapterInfo?.isFallbackAdapter?512:1024);z.fromArray(D.sun).normalize();const ke=[...z,Q,...L,V,...N,K,...X,D.river?1:0,...$,D.moonrise?1:0,...J,0,...le,0,...fe,0,...[0,1].flatMap(de=>ce[de]?[...ce[de].dir,ce[de].r]:[0,1,0,0]),...[0,1].flatMap(de=>ce[de]?[...ce[de].color,0]:[0,0,0,0])],Pe=he+" "+ke.join(" ");if(Pe===R)return;(!U||U.width!==he)&&(U?.destroy(),U=e.createTexture({label:"Atmosphere",size:[he,he,6],format:"rgba16float",usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING}),G=U.createView({dimension:"cube"}),S.length=0);const be=U.createView({dimension:"2d-array"});e.queue.writeBuffer(u,0,new Float32Array(ke));const Z=e.createCommandEncoder(),ne=Z.beginComputePass();ne.setPipeline(a),ne.setBindGroup(0,f(a,[{buffer:u},x,y,be])),ne.dispatchWorkgroups(Math.ceil(he/8),Math.ceil(he/8),6),ne.end(),e.queue.submit([Z.finish()]),R=Pe}function j(D,F){const{preset:L,vp:V,eye:N,time:X=0,world:$,reflection:J,reflectionVP:Q}=D,K=$?.globe?$.sky:null;if(C(K?.cube?{...L,...K.cube}:L,D.economy===!0),D.panorama=G,V.toArray(o),N.toArray(o,48),o[51]=X,vn($?.globe,N,o,m,K),o[140]=$?.cloudCover??.47,o[141]=$?.globe?.scale??1,o[142]=$?.clouds!==!1&&K?.mode==="instant"?1:0,o[143]=1600,F===2){const re=!!(J&&Q),le=re?J:q;(!S[2]||le!==A)&&(S[2]=f(h,[{buffer:c[2]},x,y,G,l,le.createView()]),A=le),(re?Q:V).toArray(o,32),z.toArray(o,52),o[55]=L.wave??1,E.set(L.deep??"#072436").toArray(o,56),o[59]=L.river?1:0;const fe=$?.waterWhale,ce=fe?.whale,he=fe?.spray,ke=fe?.run,Pe=!!ce?.visible;Pe?ce.position.toArray(o,60):o[61]=-100,o[63]=Pe&&he?.visible?1:0;const be=Ks(ke?.time??X);o[64]=jr(be,-.89),o[65]=jr(be,.605),o[66]=0,o[67]=re?1:0,o[68]=(L.size??1300)*.5,o[69]=D.economy===!0?1:0,o[71]=L.waterFade??0,o[75]=Pe&&ke?.swimming?1:0,o[75]&&(o[70]=ce.matrix.elements[9],o[72]=Math.cos(ke.heading),o[73]=Math.sin(ke.heading),o[74]=ke.wake,o[76]=ke.flukePoint?.x??0,o[77]=ke.flukePoint?.z??0,o[78]=ke.flukeAge??20,o[79]=ce.matrix.elements[1]),gn(Pe?fe.group:null,o)}else p.makeTranslation(-N.x,-N.y,-N.z),w.copy(V).invert().premultiply(p).toArray(o,16),S[F]??=f(n,[{buffer:c[F]},x,y,G,l]);return e.queue.writeBuffer(c[F],0,o),S[F]}return{sky(D,F){F.preset.customSky||(D.setPipeline(n),D.setBindGroup(0,j(F,F.mirrored?1:0)),D.draw(3))},water(D,F){F.preset.water!==!1&&(D.setPipeline(h),D.setBindGroup(0,j(F,2)),F.world?.globe?(D.setIndexBuffer(g,"uint16"),D.drawIndexed(_.length)):D.draw(6))},dispose(){for(const D of[v,U,q,u,g,...c])D?.destroy();S.length=0,A=G=void 0}}}const ir=32,vt=16384,Xr=e=>e<16384?0:Math.ceil(e/ir);function Dr(e){return e=(e|e<<16)&50331903,e=(e|e<<8)&50393103,e=(e|e<<4)&51130563,(e|e<<2)&153391689}function*xn(e,t){let r=1/0,a=1/0,i=1/0,s=-1/0,n=-1/0,h=-1/0;for(let v=0,x=0;v<t;v++,x+=16)r=Math.min(r,e[x]),a=Math.min(a,e[x+1]),i=Math.min(i,e[x+2]),s=Math.max(s,e[x]),n=Math.max(n,e[x+1]),h=Math.max(h,e[x+2]),v%vt===vt-1&&(yield);const f=1023/(s-r||1),d=1023/(n-a||1),u=1023/(h-i||1),o=new Uint32Array(t);let m=new Uint32Array(t),c=new Uint32Array(t);for(let v=0,x=0;v<t;v++,x+=16)o[v]=Dr((e[x]-r)*f)|Dr((e[x+1]-a)*d)<<1|Dr((e[x+2]-i)*u)<<2,m[v]=v,v%vt===vt-1&&(yield);const S=new Uint32Array(1024);for(let v=0;v<30;v+=10){S.fill(0);for(let k=0;k<t;k++)S[o[k]>>>v&1023]++,k%vt===vt-1&&(yield);for(let k=0,P=0;k<1024;k++){const q=S[k];S[k]=P,P+=q}for(let k=0;k<t;k++){const P=m[k];c[S[o[P]>>>v&1023]++]=P,k%vt===vt-1&&(yield)}const x=m;m=c,c=x}const M=Xr(t),l=new Float32Array(M*16),y=new Float64Array(M*4);for(let v=0;v<M;v++){const x=v*ir,k=Math.min(x+ir,t);let P=0,q=0,_=0,g=0,w=0,p=0,z=0,E=1;for(let j=x;j<k;j++){const D=m[j]*16,F=Math.max(0,Math.min(1,e[D+15]));P+=e[D]*F,q+=e[D+1]*F,_+=e[D+2]*F,g+=e[D+12]*F,w+=e[D+13]*F,p+=e[D+14]*F,z+=F,E*=1-F}if(!z){v%128===127&&(yield);continue}P/=z,q/=z,_/=z;let R=0,U=0,G=0,A=0;for(let j=x;j<k;j++){const D=m[j]*16,F=Math.max(0,Math.min(1,e[D+15]));if(!F)continue;const L=e[D]-P,V=e[D+1]-q,N=e[D+2]-_,X=e[D+8],$=e[D+9],J=e[D+10];R=Math.max(R,Math.sqrt(L*L+V*V+N*N)+3*Math.max(X,$,J));const Q=(X*X+$*$+J*J)/3;U+=F*(L*L+Q),G+=F*(V*V+Q),A+=F*(N*N+Q)}const C=v*16;y[v*4]=l[C]=P,y[v*4+1]=l[C+1]=q,y[v*4+2]=l[C+2]=_,y[v*4+3]=R,l[C+7]=1,l[C+8]=Math.sqrt(U/z),l[C+9]=Math.sqrt(G/z),l[C+10]=Math.sqrt(A/z),l[C+11]=Math.log1p(.65*Math.max(0,z-1)),l[C+12]=g/z,l[C+13]=w/z,l[C+14]=p/z,l[C+15]=1-E,v%128===127&&(yield)}return new wn(t,m,l,y)}class wn{constructor(t,r,a,i){this.count=t,this.order=r,this.proxies=a,this.bounds=i,this.states=new Uint8Array(a.length/16),this.mask=new Uint32Array(Math.ceil((t+this.states.length)/32))}select(t,r,a,i,s=!0){const n=Math.hypot(t[3],t[7],t[11]),h=Math.hypot(t[0],t[4],t[8])+n,f=Math.hypot(t[1],t[5],t[9])+n,d=Math.hypot(t[2],t[6],t[10]),u=Math.hypot(t[3]-t[2],t[7]-t[6],t[11]-t[10]),o=.5*Math.max(r*h,a*f),m=1+4/r,c=1+4/a,S=i?1.4:.8,{states:M,bounds:l,proxies:y}=this;let v=!1,x=0,k=0;for(let P=0,q=0;P<M.length;P++,q+=4){const _=l[q],g=l[q+1],w=l[q+2],p=l[q+3],z=t[3]*_+t[7]*g+t[11]*w+t[15],E=z-p*n,R=t[2]*_+t[6]*g+t[10]*w+t[14];let U=1;!y[P*16+15]||z+p*n<=0||R+p*d<0||R-z>p*u||z>3*p*n&&(Math.abs(t[0]*_+t[4]*g+t[8]*w+t[12])>z*m+2*p*h||Math.abs(t[1]*_+t[5]*g+t[9]*w+t[13])>z*c+2*p*f)?(U=0,k++):s&&R>p*d&&z-R>p*u&&p*o<E*S*(M[P]===2?1.15:1)&&(U=2,x++),v||=M[P]!==U,M[P]=U}return this.merged=x,this.culled=k,this.full=x+k===0,v}visibleMask(){const{order:t,count:r,mask:a,states:i}=this;a.fill(0);for(let s=0;s<i.length;s++)if(i[s])if(i[s]===2){const n=r+s;a[n>>>5]|=1<<(n&31)}else{const n=Math.min(r,(s+1)*ir);for(let h=s*ir;h<n;h++){const f=t[h];a[f>>>5]|=1<<(f&31)}}return a}}function bn(e,t){const r=xn(e,t);return function(i=1.5){const s=performance.now()+i;do{const n=r.next();if(n.done)return n.value}while(performance.now()<s);return null}}const zn=`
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
}`;function kn(e,t,r,a,i){const{geometry:s,material:n}=t,{position:h,color:f,velocity:d,traits:u}=s.attributes,{clamp:o,smoothstep:m}=Rt,c=new dt,S=r.camera.projectionMatrix.elements[5]*r.height*.5,M=a.elements;for(let l=0,y=0;l<h.count;l++,y+=16){let v=h.getX(l),x=h.getY(l),k=h.getZ(l),P=0;if(e[y+15]=0,i===1){if(P=jr(n.uniforms.tau.value,u.getX(l)),x+=(d.getY(l)-.5*da*P)*P,P>=2.37||x<=-.08)continue;v+=d.getX(l)*P,k+=d.getZ(l)*P}const q=-(M[2]*v+M[6]*x+M[10]*k+M[14]);if(q<=0)continue;e[y]=v,e[y+1]=x,e[y+2]=k;let _=1;if(i===1){const g=S*u.getY(l)/Math.max(.5,q),w=d.getX(l),p=d.getY(l)-da*P,z=d.getZ(l),E=M[0]*w+M[4]*p+M[8]*z+.001,R=M[1]*w+M[5]*p+M[9]*z-.001,U=Math.sqrt(E*E+R*R)||1;e[y+4]=E/U,e[y+5]=R/U,e[y+8]=o(1.45*g,1.14,26);const G=u.getZ(l);_=m(x,-.08,.12)*(.18+.66*Math.min(g,1))*(1-m(P,1.64,2.37)),c.setRGB((.55+1.11*G)*G,(.82+.83*G)*G,(1+.41*G)*G).convertLinearToSRGB()}else if(n.color?c.copy(n.color):c.setRGB(1,1,1),f&&n.vertexColors&&(c.r*=f.getX(l),c.g*=f.getY(l),c.b*=f.getZ(l),f.itemSize===4&&(_=f.getW(l))),(i===2||i===4)&&r.preset?.night){const g=t.userData.quay,w=t.userData.nightLights,p=c.r>c.g*5,z=o(150/q,.54,2.1);e[y+8]=o(r.height*(g?.0085:w?.022:.017)*z,g?2.4:4.2,35),_*=1-m(q,191,325),t.userData.runningLights?e[y+8]=o(r.height*.011*z,3,16):g?(c.setRGB(1.44,.88,.44),_*=.52+.42*Math.sin(l*149.2)**2):p&&(c.setRGB(1.5,.034,.021),_*=w?1.1:.87)}else i===2?(e[y+8]=o(470/Math.max(1,q),2,18),_*=m(-q,-190,-60)):(e[y+8]=(n.size??1)*(n.sizeAttenuation===!1?1:r.height*.5/q),c.convertLinearToSRGB());c.toArray(e,y+12),e[y+15]=_}}function Mn(e,t,r,a,i){a.fill(0);for(let s=0;s<i;s++){const n=r[e[s]];a[n&2047]++,a[2048+(n>>>11&2047)]++,a[4096+(n>>>22)]++}for(let s=2047,n=0,h=0,f=0;s>=0;s--){const d=a[s],u=a[2048+s],o=a[4096+s];a[s]=n,a[2048+s]=h,a[4096+s]=f,n+=d,h+=u,f+=o}for(let s=0;s<i;s++){const n=e[s];t[a[r[n]&2047]++]=n}for(let s=0;s<i;s++){const n=t[s];e[a[2048+(r[n]>>>11&2047)]++]=n}for(let s=0;s<i;s++){const n=e[s];t[a[4096+(r[n]>>>22)]++]=n}}function Pn(e,t,r){const a=e.createShaderModule({label:"Gaussian projection",code:zn.replace("SRGB_TARGET",String(t.endsWith("-srgb")||wt(t)))}),i={srcFactor:"one",dstFactor:"one-minus-src-alpha"},s=e.createRenderPipeline({label:"Ordered Gaussian clouds and particles",layout:"auto",vertex:{module:a,entryPoint:"quad",buffers:[{arrayStride:8,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"uint32x2"}]}]},fragment:{module:a,entryPoint:"paint",targets:[{format:t,blend:{color:i,alpha:i}}]},primitive:{topology:"triangle-strip"},depthStencil:{format:r,depthWriteEnabled:!1,depthCompare:je("less-equal")}}),n=(U,G,A=GPUBufferUsage.STORAGE)=>e.createBuffer({label:U,size:G,usage:A|GPUBufferUsage.COPY_DST}),h=Math.floor(e.limits.maxStorageBufferBindingSize/64),f=new Uint32Array(3*2048),d=new _e,u=new _e,o=new dt,m=[],c=[],S={input:0,visible:0,mergedTiles:0,culledTiles:0,sorted:!1,bytes:0};let M=[],l=0,y,v,x,k,P,q,_,g,w;function p(){for(const U of m)U.buffer.destroy();m.length=0,y?.destroy(),v?.destroy(),M=[],l=0}function z(U,G){if(!(U<=l&&G*28<=x.length)){p(),l=U<16384?2**Math.ceil(Math.log2(U)):Math.ceil(U/4096)*4096,x=new Float32Array(Math.max(G,16)*28),v=n("Cloud matrices",x.byteLength),k=new Uint32Array(l),P=new Uint32Array(l),q=new Uint32Array(l),_=new Float32Array(l),g=new Uint32Array(_.buffer),w=new Uint32Array(l*2),y=n("Sorted Gaussian IDs",w.byteLength,GPUBufferUsage.VERTEX);for(let A=0;A<l;A+=h){const C=n("Gaussian records",Math.min(h,l-A)*64),j=e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:C}},{binding:1,resource:{buffer:v}}]});m.push({buffer:C,group:j})}}}function E(U,G,A){S.bytes+=A*64;for(let C=0;C<A;){const j=G+C,D=j%h,F=Math.min(A-C,h-D);e.queue.writeBuffer(m[Math.floor(j/h)].buffer,D*64,U,C*16,F*16),C+=F}}function R(U,G){S.input=S.mergedTiles=S.culledTiles=S.bytes=0,S.sorted=!1;const{scene:A,camera:C,vp:j,width:D,height:F}=G;if(!A)return;G.world?.splatTiles?.update(G);const L=[];let V=0;if(A.traverseVisible(Q=>{if(!(Q.splatCount||Q.isPoints)||!Q.material.visible||!C.layers.test(Q.layers)||Q.userData.runningLights&&!G.preset?.night||Q.isPoints&&Q.geometry.attributes.seed&&Q.material.uniforms?.power)return;const K=Q.splatCount||Q.geometry.attributes.position?.count;K&&(L.push(Q),S.input+=K,V+=K+(Q.splatCount?Xr(K):0))}),!V){S.visible=0,M=[];return}z(V,L.length);let N=M.length!==L.length;M.length=L.length;const X=A.fog;X&&o.copy(X.color).convertLinearToSRGB();let $=0,J=!1;for(let Q=0;Q<L.length;Q++){const K=L[Q],{material:re,geometry:le}=K,fe=re.uniforms?.gaussians?.value,ce=K.splatCount||le.attributes.position.count,he=M[Q],ke=!fe||he?.texture!==fe||he.version!==fe.version||he.start!==$,Pe=fe?0:G.preset?.night&&!K.userData.quay&&re.isShaderMaterial&&re.blending===rr?4:le.attributes.traits&&le.attributes.velocity?1:re.isShaderMaterial&&re.blending===rr?2:3;K.updateWorldMatrix(!0,!1),u.multiplyMatrices(j,K.matrixWorld);const be=Q*28;u.toArray(x,be),x.set([D,F,re.opacity,+(re.blending===rr)],be+16),o.toArray(x,be+20),x.set([X?.density??0,X?.near??0,X?.far??1,Number(!!X&&re.fog),Pe],be+23);const Z=fe?.image.data??(he?.points?.length===ce*16?he.points:new Float32Array(ce*16));fe||kn(Z,K,G,d.multiplyMatrices(C.matrixWorldInverse,K.matrixWorld),Pe);const ne=fe?Xr(ce):0;let de=!ke&&he.lod;if(ke){const I=fe?.updateRanges;if(he&&he.texture===fe&&he.start===$&&I?.length)for(const oe of I){const Ee=Math.floor(oe.start/16),ze=Math.min(ce,Math.ceil((oe.start+oe.count)/16));ze>Ee&&E(Z.subarray(Ee*16),$+Ee,ze-Ee)}else E(Z,$,ce),q.fill(Q,$,$+ce+ne);fe?.clearUpdateRanges?.()}if(ne&&(de||(de={seen:he?.texture===fe?-12:0}),!de.tiles&&++de.seen>=3&&!J&&(de.advance??=bn(Z,ce),de.tiles=de.advance(),J=!0,de.tiles&&(de.advance=null,E(de.tiles.proxies,$+ce,ne),N=!0)),de.tiles)){const I=de.tiles.select(u.elements,D,F,G.economy,re.opacity===1&&re.blending!==rr);N||=I,S.mergedTiles+=de.tiles.merged,S.culledTiles+=de.tiles.culled}const[me,Ce,ge,qe]=[x[be+3],x[be+7],x[be+11],x[be+15]];N||=ke||he.x!==me||he.y!==Ce||he.z!==ge||he.w!==qe,M[Q]={lod:de,texture:fe,version:fe?.version,points:fe?null:Z,rows:Z,start:$,count:ce,x:me,y:Ce,z:ge,w:qe},$+=ce+ne}if(e.queue.writeBuffer(v,0,x,0,L.length*28),N){S.sorted=!0;let Q=0;for(const{rows:K,start:re,count:le,x:fe,y:ce,z:he,w:ke,lod:Pe}of M){const be=Pe?.tiles;if(be&&!be.full){const Z=be.visibleMask();for(let ne=0;ne<Z.length;ne++)for(let de=Z[ne];de;de&=de-1){const me=ne*32+31-Math.clz32(de&-de),Ce=me<le?K:be.proxies,ge=(me<le?me:me-le)*16;if(Ce[ge+15]<=0)continue;const qe=fe*Ce[ge]+ce*Ce[ge+1]+he*Ce[ge+2]+ke;if(qe<=0)continue;const I=re+me;_[I]=qe,k[Q++]=I}continue}for(let Z=0,ne=0;Z<le;Z++,ne+=16){if(K[ne+15]<=0)continue;const de=fe*K[ne]+ce*K[ne+1]+he*K[ne+2]+ke;if(de<=0)continue;const me=re+Z;_[me]=de,k[Q++]=me}}if(S.visible=Q,S.bytes+=Q*8,Mn(k,P,g,f,Q),c.length=0,m.length===1&&Q){c.push({page:0,first:0,count:Q});for(let K=0;K<Q;K++){const re=P[K];w[2*K]=re,w[2*K+1]=q[re]}}else{let K;for(let re=0;re<Q;re++){const le=P[re],fe=Math.floor(le/h);K?.page!==fe&&(K={page:fe,first:re,count:0},c.push(K)),K.count++,w[2*re]=le%h,w[2*re+1]=q[le]}}Q&&e.queue.writeBuffer(y,0,w,0,Q*2)}if(c.length){U.setPipeline(s),U.setVertexBuffer(0,y);for(const{page:Q,first:K,count:re}of c)U.setBindGroup(0,m[Q].group),U.draw(4,re,0,K)}}return{draw:R,dispose:p,stats:S}}function ss(e=globalThis.location?.search??"",t=globalThis.location?.hash??"",r=""){const a=new URLSearchParams(e),i=new URLSearchParams(t.split("?")[1]??""),s=h=>a.get(h)??i.get(h),n=/quest|phone/.test(r??"");return{on:!0,size:Number(s("shadowsize"))||(n?1024:2048),half:n?45:110,reach:Number(s("shadowfar"))||(n?700:2400),taps:n?1:4,debug:s("shadowdebug")!=null}}const Ra=512;function Sn({sun:e,up:t,eye:r,forward:a,half:i,reach:s,size:n,step:h=64,behind:f=null}){const d=A=>Array.isArray(A)?A:[A.x,A.y,A.z],u=(A,C)=>A[0]*C[0]+A[1]*C[1]+A[2]*C[2],o=A=>{const C=Math.hypot(A[0],A[1],A[2])||1;return[A[0]/C,A[1]/C,A[2]/C]},m=(A,C)=>[A[1]*C[2]-A[2]*C[1],A[2]*C[0]-A[0]*C[2],A[0]*C[1]-A[1]*C[0]];let c=o(d(e).map(A=>Math.round(A*Ra)/Ra));const S=o(d(t));if(u(c,S)<.012)return null;const M=Math.abs(u(c,[0,0,1]))<.9?[0,0,1]:[1,0,0],l=o(m(M,c)),y=m(c,l),v=d(r),x=d(a),k=x.map((A,C)=>A-S[C]*u(x,S)),P=Math.hypot(...k)||1,q=v.map((A,C)=>A+k[C]/P*i*.55),_=2*i/n,g=_*h,w=Math.round(u(q,l)/g)*g,p=Math.round(u(q,y)/g)*g,z=Math.round(u(q,c)/g)*g,E=z+s,R=z-(f??i*1.5),U=E-R;return{matrix:new _e().set(l[0]/i,l[1]/i,l[2]/i,-w/i,y[0]/i,y[1]/i,y[2]/i,-p/i,-c[0]/U,-c[1]/U,-c[2]/U,E/U,0,0,0,1),texel:_,depthRange:U,key:[w,p,z,i,...c].map(A=>A.toFixed(5)).join(",")}}function Tn(e,t,r=ss()){const a=r.size,i=e.createTexture({label:"Sun shadow map",size:[a,a],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),s=i.createView(),n=e.createSampler({compare:je("less"),magFilter:"linear",minFilter:"linear"}),h=e.createBuffer({size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f=e.createBindGroup({layout:t.shadowLayout,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:s},{binding:2,resource:n}]}),d=new Float32Array(24),u=new _e,o=new _e,m=new ye;let c="",S=-1,M=0;const l={renders:0,frames:0,on:!1,half_m:0,texel_m:0,draws:0,triangles:0};function y(x){c="",d.fill(0),e.queue.writeBuffer(h,0,d),x.shadowGroup=f,l.on=!1}function v(x,k){const{world:P,camera:q,eye:_}=k,g=P?.sky,w=P?.globe;if(l.frames++,!r.on||P.shadows===!1||!w||!g?.sun||k.mirrored)return y(k);const p=w.scale,z=Math.max(0,w.tangent([_.x/p,_.y/p,_.z/p]).h-(w.frame.origin.h??0));if(z>2500)return y(k);const E=Math.min(1e3,Math.max(r.half,z*1.4))*p;q.getWorldDirection(m);const R=Sn({sun:g.sun,up:g.up??[0,1,0],eye:_,forward:m,half:E,reach:r.reach*p,size:a});if(!R)return y(k);if(or(u.copy(R.matrix)),M++,R.key!==c||P.revision!==S&&M>=20||M>240){c=R.key,S=P.revision,M=0,l.renders++;const G=x.beginRenderPass({label:"Sun shadow map",colorAttachments:[],depthStencilAttachment:{view:s,depthClearValue:nr,depthLoadOp:"clear",depthStoreOp:"store"}}),A=t.draw(G,{...k,vp:u,mirrored:!1,shadowCaster:!0},"shadow");l.draws=A.draws,l.triangles=Math.round(A.triangles),G.end()}ts(u,k.origin??{x:0,y:0,z:0},o).toArray(d),d[16]=1,d[17]=R.texel*1.2,d[18]=(.06*p/R.depthRange+15e-6)*-1,d[19]=1/a,d[20]=r.taps,d[21]=.82,d[22]=g.mode==="instant"?1:0,d[23]=r.debug?1:0,e.queue.writeBuffer(h,0,d),k.shadowGroup=f,Object.assign(l,{on:!0,half_m:Math.round(E/p),texel_m:+(R.texel/p).toFixed(3)})}return{prepare:v,stats:()=>({...l,size:a,taps:r.taps}),redraw(){c=""},dispose(){i.destroy(),h.destroy()}}}function An({device:e,format:t,software:r},a){const i=p=>p(e,t,a);let s,n,h,f,d,u,o,m,c;const S=new Wa,M=new ye,l=new _e;let y="",v=-1,x=0;const k={passes:0,skipped:0,empty:0,portal:null,mode:"portal"};function P(p,z){const{preset:E,world:R,camera:U,vp:G,width:A,height:C}=z;if(R.rooks?.prepare(U,z.economy,C),z.scene.updateMatrixWorld(!0),z.matricesFresh=!0,z.reflection=z.reflectionVP=null,z.drawWater=!1,!E||E.customSky)return;if(R.rooks&&(s??=i(Zi)).prepare(p,z),h??=i(yn),f??=i(qa),R.globe&&(c||R.sky?.sun)&&(c??=Tn(e,f,ss(void 0,void 0,R.moglob?.governor?.tier)),c.prepare(p,z),R.shadowStats??=()=>c?.stats(),R.shadowRedraw??=()=>c?.redraw()),z.drawWater=E.water!==!1&&!!R.objects.get("water")?.visible,R.mirrorStats=k,z.economy===!0){o?.destroy(),m?.destroy(),o=m=null;return}if(!z.drawWater||E.skyReflection||k.mode==="off"||!Fs(Ha()?.tier).planarMirror){k.skipped++;return}const j=r?240:E.resolution??640,D=Math.min(.75,j/Math.max(A,C)),F=Math.max(1,Math.round(A*D)),L=Math.max(1,Math.round(C*D));(!o||o.width!==F||o.height!==L)&&(o?.destroy(),m?.destroy(),o=e.createTexture({size:[F,L],format:t,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),m=e.createTexture({size:[F,L],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),y=""),z.reflection=o,z.reflectionVP=l;const V=G.elements.join(","),N=r?5:3;if(y===V&&v===R.revision&&++x<N)return;y=V,v=R.revision,x=0,S.copy(U),U.getWorldDirection(M).add(U.position),M.y=2*E.surface-M.y,S.position.y=2*E.surface-U.position.y,S.up.set(0,-1,0),S.lookAt(M),S.updateMatrixWorld(),l.multiplyMatrices(or(l.copy(S.projectionMatrix)),S.matrixWorldInverse);const X=k.mode==="full"?null:R.waterAreas?.(z.eye??U.position),$=X?$s(X,Number(E.surface)||0,G,l,{out:k}):null;if(k.portal=$?.box??($?.empty?"empty":null),$?.empty){k.empty++;return}k.passes++;const J={...z,width:F,height:L,vp:l,camera:S,eye:S.position,mirrored:!0,cullVP:$?.vp??null,portal:$?.visible?$:null},Q=p.beginRenderPass({colorAttachments:[{view:o.createView(),loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:m.createView(),depthLoadOp:"clear",depthClearValue:nr,depthStoreOp:"discard"}});h.sky(Q,J),R.drift&&(n??=i(Ea)).draw(Q,J),f.draw(Q,J),Q.end()}function q(p,z,E=!1){const{world:R,preset:U}=z;U&&!U.customSky&&h.sky(p,z),R.drift&&(n??=i(Ea)).draw(p,z),!R.studio&&z.environment!=="studio"&&(f??=i(qa),f.draw(p,z,"opaque")),R.rooks&&s?.draw(p),E||_(p,z)}function _(p,z){z.drawWater&&h.water(p,z),d??=i(Bs),d.draw(p,z.world,z)}function g(p,z){f?.draw(p,z,"transparent"),z.environment!=="studio"&&(u??=i(Pn),u.draw(p,z))}function w(){for(const p of[f,d,h,u,n,s,c])p?.dispose();m?.destroy(),o?.destroy()}return{prepare:P,draw:q,drawFields:_,finish:g,dispose:w,mirrorStats:k}}const is="vp:mat4x4f, eye:vec4f, flame:vec4f, beacon:vec4f, accent:vec4f, control:vec4f,",_n=`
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
`,qn=`
@group(0) @binding(7) var<storage,read_write> tally:array<atomic<u32>>;
var<private> marchSteps:u32;
var<private> tallyAt:u32;
`,ns=(e,t,r)=>`
 let stop=sceneStop(input.clip,vp,${t},${r});
 ${e?"tallyAt=id*8u; atomicAdd(&tally[tallyAt],1u); marchSteps=0u;":""}
 if(start>stop){
   ${e?"atomicAdd(&tally[tallyAt+1u],1u);":""}
   discard;return Fragment();
 }
 end=min(end,stop);`,os=`
 atomicAdd(&tally[tallyAt+4u],marchSteps);
 if(t<0.){atomicAdd(&tally[tallyAt+2u],1u);}
 else{
   atomicAdd(&tally[tallyAt+3u],1u);
   if(t<stop){atomicAdd(&tally[tallyAt+5u],1u);}
 }`,ls=(e,t=!1)=>`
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
${_n}
${t?qn:""}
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
${Ps("wgsl")}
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
`,cs=(e=!1,t=!1)=>lt(t)+`
struct View { ${is} }
${ls(!1,e)}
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
 ${ns(e,"ro","rd")}
 start=airExit(info,ro,rd,start,end);
 let t=traceInterval(info,ro,rd,start,end);
 ${e?os:""}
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
`,fs=(e=!1,t=!1)=>lt(t)+`
struct View { ${is} rays:mat4x4f, }
${ls(!0,e)}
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
 return Tile(vec4f(ndc,0,1),(rays*vec4f(ndc,${As},1)).xyz,slot);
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
 ${ns(e,"origin","ray")}
 start=airExit(info,origin,ray,start,end);
 let t=traceInterval(info,origin,ray,start,end);
 ${e?os:""}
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
`;cs();fs();function Ua(e,t,r=4){const a=new Array(e),i=new Float64Array(e),s=new Float32Array(e*t),{mark:n,flush:h}=us(s,t,r);function f(d,u,o,m=!1){if(!m&&a[d]===u&&i[d]===o)return!1;const c=d*t;return a[d]&&a[d]!==u&&s.fill(0,c,c+t),a[d]=u,i[d]=o,n(c),!0}return{data:s,needsPack:f,flush:h}}function us(e,t,r=4){const a=new Uint32Array(r),i=new Uint32Array(r);let s=-1;function n(f){if(s<0)a[++s]=f;else if(f-i[s]>128){if(s===r-1){let d=f-i[s],u=-1;for(let o=0;o<s;o++){const m=a[o+1]-i[o];m<d&&(d=m,u=o)}if(u<0){i[s]=f+t;return}a.copyWithin(u+1,u+2),i.copyWithin(u,u+1),s--}a[++s]=f}i[s]=f+t}function h(f,d){if(s<0)return!1;for(let u=0;u<=s;u++)f.writeBuffer(d,a[u]*4,e,a[u],i[u]-a[u]);return s=-1,!0}return{mark:n,flush:h}}function En(e,t={},r=""){const a=new URLSearchParams(r).get("fields"),i=a==="portable"||a==="standard",s=/Oculus|Meta[ -]?Quest|\bQuest\b/i.test(e),n=/qualcomm|adreno/i.test([t.vendor,t.architecture,t.description].join(" "));return{preferred:i?a:s||n?"portable":"standard",check:i||s||n||/Android/i.test(e),forced:i}}async function Rn(e,t,r){const{preferred:a,forced:i}=e,s=[];let n;for(const h of[a,a==="portable"?"standard":"portable"]){let f;try{if(f=await t(h),n??=f,!e.check&&!s.length)return{...f,fieldTest:"not requested"};const d=await r(f);if(s.push(h+" "+d.summary),d.ok)return{...f,fieldTest:s.join(" · ")}}catch(d){s.push(h+" "+String(d?.message??d).slice(0,140))}if(i)break}if(!n)throw Error("Cannot create SDF renderer. "+s.join(" · "));return{...n,fieldTest:s.join(" · "),fieldWarning:!0}}function Un(e){const t=Jr(555),r=512,a=new Uint8Array(r*r*4);for(let n=0;n<a.length;n+=4)a[n]=t()*256;function i(n,h,f){const d=n*f/r,u=h*f/r,o=Math.floor(d),m=Math.floor(u),c=Rt.smootherstep(d-o,0,1),S=Rt.smootherstep(u-m,0,1),M=o*4,l=(o+1)%f*4,y=m*r*4,v=(m+1)%f*r*4;return((1-c)*a[y+M]+c*a[y+l])*(1-S)+((1-c)*a[v+M]+c*a[v+l])*S}for(let n=0;n<r;n++)for(let h=0;h<r;h++){const f=(h+n*r)*4,d=i(n,h,128)*.48+i(h,n,256)*.32+a[f]*.2;a[f+1]=i(h,n,8)*.47+i(n,h,16)*.25+i(h,n,32)*.15+i(n,h,64)*.08+d*.05,a[f+2]=d,a[f+3]=i(h,n,64)*.4+i(n,h,32)*.6}for(let n=0;n<a.length;n+=4)a[n]=255;for(const[n,h,f,d]of e){const u=(n/40+.5)*r,o=(h/40+.5)*r,m=f*r/40,c=d*r/40*1.6;for(let S=Math.floor(u-m*2);S<u+m*2+.6*c;S++)for(let M=Math.floor(o-m*2);M<o+m*2+c;M++){if(S<0||M<0||S>=r||M>=r)continue;const l=Rt.clamp(((S-u)*.6+M-o)/1.36,0,c),y=Math.hypot(S-u-.6*l,M-o-l)/m,v=4*(S+M*r),x=.75*Rt.smoothstep(1.86-y,0,1.2)*(1-.8*l/c);a[v]=Math.min(a[v],255*(1-x))}}const s=new Es(a,r,r);return s.wrapS=s.wrapT=Va,s.generateMipmaps=!0,s.minFilter=Rs,s.magFilter=Us,s.needsUpdate=!0,s}function Cn(e,t,r){const a=[],i=[],s=new ei({random:e}),n=new Map,h=[],f=[],d=[],u=[];let o=h;function m(g){let w=n.get(g);return w===void 0&&(w=a.length/3,n.set(g,w),a.push(g[0],g[1],g[2]),i.push(g[3]??1,g[4]??0,g[5]??0)),w}function c(g,w,p){o.push(m(g),m(w),m(p))}function S(g,w,p,z){c(g,w,z),c(w,p,z)}function M(g,w){for(let p=0;p<g.length;p++){const z=(p+1)%g.length;S(g[p],w[p],w[z],g[z])}}for(const[g,w,p]of[[158,54,r?180:540],[77,23,r?160:460]]){let z;for(let E=0;E<7;E+=r?3:1){const R=[];for(let U=0;U<p;U++){const G=U*Math.PI*2/p,A=Math.sin(G),C=-Math.cos(G),D=1-.79*Math.max(0,-.4*A-.916*C)**27,F=s.noise(A*5,C*5+g)*.16+s.noise(A*12,C*12)*.12,L=g*(.64+.06*E+.065*s.noise(A*4,C*4));let V=.45+F;for(let X=1;X<=16;X*=2)V+=.18/X*(.65-Math.abs(s.noise((A*L+g)*X*.065,C*L*X*.065)));const N=w*D*V*(E/6)**1.3-3;R.push([A*L,N,C*L,.56+E*.065])}z&&M(z,R),z=R}}o=f;function l(g,w,p,z,E,R,U,G=1,A=!1){const C=[],j=[],D=[],F=e()*3,L=.68+e()*.49;for(let V=0;V<R;V++){const N=V*Math.PI*2/R+F,X=z*(.7+.45*e()),$=Math.cos(N)*X,J=Math.sin(N)*X*G,Q=p+E*(.71+.33*e());C.push([g+$*1.32,p,w+J*1.32,.32]),j.push([g+$+U,Q-E*(.05+.31*e()),w+J,L*.88]);const K=.47+.44*e();D.push([g+$*K+U,Q,w+J*K,L])}if(r){if(A||z<.115||p<-1&&E<1.45)return;M(C,D)}else M(C,j),M(j,D);for(let V=2;V<R;V++)c(D[0],D[V-1],D[V])}for(let g=0;g<52;g++){const w=(g+.6*e())*Math.PI*2/52,p=33+16*e(),z=Math.sin(w)*p,E=-Math.cos(w)*p,R=Math.max(0,(-.4*z-.916*E)/p),U=2+(3+15*e()**2)*(1-R**14),G=(e()-.5)*.27;for(let A=0;A<10;A++){const C=e()*Math.PI*2,j=e()*6,D=U*(1.16-j*.115)*(.6+.53*e());l(z+Math.sin(C)*j,E+Math.cos(C)*j,-2,.78+e()*1.4,D,6,G*D,1,j>2.7)}}function y(g,w,p,z,E,R){const U=Math.cos(p)*z,G=Math.sin(p)*z;function A(C,j,D=!1){const F=N=>C.map(([X,$])=>[g+X*U-N*G,$*z,w+X*G+N*U,.78+e()*.16]),L=F(-j),V=F(j);r&&D||(M(L,V),S(...L),S(...V))}for(const C of[-1,1]){const D=(C===1?R:E)===0?4:10;for(let L=-3;L<D;L++){const V=C*3.54+.075*e(),N=L*.76,X=(L<2?.98:L===2||L===9?.84:.68)+.04*e();if(A([[V-X,N],[V+X,N],[V+X,N+.76],[V-X,N+.76]],X+.36),L>=2){for(const $ of[-.48,.48]){const J=V+$;A([[J-.09,N],[J+.09,N],[J+.09,N+.76],[J-.09,N+.76]],X+.52,!0)}(L===2||L===9)&&A([[V-1,N],[V+1,N],[V+1,N+.17],[V-1,N+.17]],X+.52,!0)}}const F=C===1?R:E;for(let L=0;L<F;L++){const V=($,J)=>{const Q=$*Math.PI/20;return[C*Math.cos(Q)*J,7.6+Math.sin(Q)*J]},N=L+1,X=4.09+.42*e();if(A([V(L,2.9),V(N,2.9),V(N,X),V(L,X)],.96+.12*e()),A([V(L,3.95),V(N,3.95),V(N,4.15),V(L,4.15)],1.14,!0),L>3&&L<F-1&&F>10){const $=4.17+.65*e();A([V(L,4.04),V(N,4.04),V(N,$+.3*e()),V(L,$)],.86,!0)}A([V(L,3.05),V(N,3.05),V(N,3.25),V(L,3.25)],1.12,!0)}}}y(-26,-15,-.75,1.18,9,3),y(6,-30,.35,1.05,2,16),y(16,-28,.1,.98,5,0),y(31,9,1.92,1.09,10,10),y(-16,28,.6,1.17,0,7),o=d;const v=[];for(let g=-10;g<=10;g++)for(let w=-10;w<=10;w++)v.push([(g+e())*1.66,(w+e())*1.48]);for(const[g,w]of v){const p=Math.hypot(g,w);if(p>14)continue;let z=[[-3,-3],[3,-3],[3,3],[-3,3]];for(const[F,L]of v){const V=F-g,N=L-w,X=(V*V+N*N)*.5;if(X===0||X>11)continue;const $=[];let J=z.at(-1),Q=J[0]*V+J[1]*N-X;for(const K of z){const re=K[0]*V+K[1]*N-X;if(re>0!=Q>0){const le=Q/(Q-re);$.push([J[0]+(K[0]-J[0])*le,J[1]+(K[1]-J[1])*le])}re<=0&&$.push(K),J=K,Q=re}z=$}const E=Rt.smoothstep(p,8,13),R=(e()-.5)*.015+E*(e()*.32-.14),U=[],G=[],A=[],C=.76+e()*.38,j=.009+e()**3*.068+E*.06;for(let F=0;F<z.length;F++){const L=z[F],V=z[(F+1)%z.length],N=Math.ceil(Math.hypot(L[0]-V[0],L[1]-V[1])/.355);for(let X=0;X<N;X++){const $=e(),J=e(),Q=e();if(r&&X>0)continue;const K=g+L[0]+(V[0]-L[0])*X/N,re=w+L[1]+(V[1]-L[1])*X/N,le=K-g+.071*s.noise(K*2,re*2),fe=re-w+.071*s.noise(re*2,K*2),ce=(he,ke,Pe,be)=>[g+le*he,ke,w+fe*he,Pe*C,be];U.push(ce(1-j,R-.22,.18,1)),G.push(ce(.98-j,R-.019-$*.038,.48,.78)),A.push(ce(.91-j-J*.073,R+Q*.009,1,.25))}}r?M(U,A):(M(U,G),M(G,A));const D=[g,R,w,C];for(let F=0;F<A.length;F++)c(A[F],A[(F+1)%A.length],D)}for(let g=0;g<305;g++){const w=e()*6.283,p=3.1+e()*11,z=(p<9.2?.16:.7)*(.13+e()**2),E=p*Math.cos(w),R=p*Math.sin(w),U=z*(.27+1.14*e());t.push([E,R,z,U]),l(E,R,-.04,z,U,5,z*.45,.43+e()*.74)}for(let g=0;g<122;g++){const w=e()*6.283,p=12+e()*22,z=1.12+e()**3*(p<23?2.6:6);l(p*Math.cos(w),p*Math.sin(w),-2,.7+e()*2.3,z,6,0)}o=u;const x=[],k=[],P=[0,-.069,0,1,0,1];for(let g=0;g<120;g++){const w=g*2*Math.PI/120,p=Math.sin(w),z=Math.cos(w),E=11.6+1.6*s.noise(3*p,3*z);x.push([p*E,-.069,z*E,1,0,1]),k.push([p*(E+4),-1.26,z*(E+4),1,0,1])}M(x,k);for(let g=0;g<x.length;g++)c(P,x[g],x[(g+1)%x.length]);function q(g,w){const p=(z,E)=>[z*g,w,E*g,1,0,1];S(p(-1,-1),p(1,-1),p(1,1),p(-1,1))}q(120,-1.18);const _=new Ia;return _.setAttribute("position",new br(a,3)),_.setAttribute("info",new br(i,3)),_.setIndex(d.concat(f,h,u)),_}const Dn=`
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
  return SkyRay(vec4f(xy, ${Qr}, 1.), point.xyz - frame.eyeTime.xyz * point.w);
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
`;function Gn(e,t){const{width:r,height:a}=t,i=1+Math.floor(Math.log2(r)),s=e.createTexture({label:"Caldera noise and occlusion",size:[r,a],format:"rgba8unorm",mipLevelCount:i,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});let n=t.data;for(let h=0,f=r;h<i&&(e.queue.writeTexture({texture:s,mipLevel:h},n,{bytesPerRow:f*4},[f,f]),f!==1);h++,f/=2){const d=new Uint8Array(f*f);for(let u=0;u<f/2;u++)for(let o=0;o<f*2;o++){const m=u*f*8+(o>>2)*8+(o&3),c=m+f*4;d[u*f*2+o]=n[m]+n[m+4]+n[c]+n[c+4]+2>>2}n=d}return s}function Bn(e,t,r,a=!1){function i(P,q,_){const g=e.createBuffer({label:P,size:q.byteLength,usage:_,mappedAtCreation:!0});return new q.constructor(g.getMappedRange()).set(q),g.unmap(),g}const s=new Map;function n(P,q){if(s.has(P))return s.get(P);const _=Cn(Jr(229),q??[],P),g={positions:i("Caldera positions",_.attributes.position.array,GPUBufferUsage.VERTEX),surface:i("Caldera surfaces",_.attributes.info.array,GPUBufferUsage.VERTEX),indices:i("Caldera indices",new Uint32Array(_.index.array),GPUBufferUsage.INDEX),count:_.index.count};return _.dispose(),s.set(P,g),g}const h=[];n(a,h);const f=Un(h),d=Gn(e,f.image);f.dispose();const u=new Float32Array(68),o=e.createBuffer({label:"Caldera frame",size:u.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),m=e.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]}),S=e.createBindGroup({label:"Caldera resources",layout:c,entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:d.createView()},{binding:2,resource:m}]}),M=e.createShaderModule({label:"Caldera",code:Dn+lt(wt(t))}),l=e.createPipelineLayout({bindGroupLayouts:[c]});function y(P,q){return e.createRenderPipeline({label:"Caldera "+P,layout:l,vertex:{module:M,entryPoint:P+"Vertex",buffers:q?[0,1].map(_=>({arrayStride:12,attributes:[{format:"float32x3",offset:0,shaderLocation:_}]})):[]},fragment:{module:M,entryPoint:P+"Color",targets:[{format:t}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r,depthWriteEnabled:q,depthCompare:je("less-equal")}})}const v=y("rock",!0),x=y("sky",!1),k=new _e;return{draw(P,{vp:q,eye:_,time:g,pose:w,shadow:p,economy:z=!1}){const{positions:E,surface:R,indices:U,count:G}=n(z);q.toArray(u,0),k.copy(q).invert().toArray(u,16),_.toArray(u,32),u[35]=g;const A=w?.tail;if(A?.length)for(let C=0;C<8;C++)A[Math.round(C*(A.length-1)/7)].toArray(u,36+4*C);else u[37]=0;u[39]=p?1:0,e.queue.writeBuffer(o,0,u),P.setPipeline(v),P.setBindGroup(0,S),P.setVertexBuffer(0,E),P.setVertexBuffer(1,R),P.setIndexBuffer(U,"uint32"),P.drawIndexed(G),P.setPipeline(x),P.draw(3)},dispose(){for(const P of s.values())P.positions.destroy(),P.surface.destroy(),P.indices.destroy();s.clear(),o.destroy(),d.destroy()}}}const Ln=`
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
}`;function Ca(e,t,r){const a=e.createShaderModule({label:"Squibb · breath and embers",code:Ln+lt(wt(t))}),i=new Float32Array(60),s=e.createBuffer({size:i.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),n=e.createTexture({size:[48,48,48],dimension:"3d",format:"r8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),h=Jr(7709);e.queue.writeTexture({texture:n},Uint8Array.from({length:48**3},()=>h()*256),{bytesPerRow:48,rowsPerImage:48},[48,48,48]);const f=e.createSampler({addressModeU:"repeat",addressModeV:"repeat",addressModeW:"repeat",minFilter:"linear",magFilter:"linear"}),d=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{viewDimension:"3d"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]}),u=e.createBindGroup({layout:d,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:n.createView()},{binding:2,resource:f}]}),o=e.createPipelineLayout({bindGroupLayouts:[d]});function m(g,w,p){return e.createRenderPipeline({label:"Squibb · "+w,layout:o,vertex:{module:a,entryPoint:g},fragment:{module:a,entryPoint:w,targets:[{format:t,blend:{color:{srcFactor:"src-alpha",dstFactor:p?"one":"one-minus-src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}}}]},primitive:{topology:"triangle-list"},depthStencil:{format:r,depthWriteEnabled:!1,depthCompare:je("less-equal")}})}const c=m("box","jet",!1),S=m("sprites","light",!0),M=new ye,l=new ye,y=new ye,v=new ye,x=new ye,k=new ye;let P=0,q=0;function _(g,{vp:w,eye:p,time:z,pose:E,mouth:R,lure:U,crystal:G,economy:A=!1,shadow:C=!0,showLure:j=!0,world:D=null,ground:F=!0}){const L=C?E.fire:0;M.lerpVectors(E.head,R,.58),l.copy(E.aim);const V=R.distanceTo(l);V>9&&l.lerp(R,1-9/V),p.distanceTo(l)<1.7&&l.lerp(R,.48),y.subVectors(l,M);const N=Math.min(11,y.length()+1.1)*(.44+.56*Math.min(L*2,1));y.lengthSq()<1e-8&&y.set(0,0,1),y.normalize(),Math.abs(y.y)>.98?x.set(1,0,0):x.set(0,1,0),v.crossVectors(x,y).normalize(),x.crossVectors(y,v),q=z<P?0:q*Math.exp((P-z)*1.05),P=z,F&&L>.1&&l.y<.88&&(k.set(l.x,.135,l.z),q=Math.max(q,L*.97)),w.toArray(i),p.toArray(i,16),i[19]=z,M.toArray(i,20),i[23]=L,y.toArray(i,24),i[27]=N,v.toArray(i,28),i[31]=Math.min(4.75,.95+N*.68),x.toArray(i,32),i[35]=E.jaw,M.lerpVectors(E.head,R,.76).toArray(i,36),i[39]=Number(C),l.toArray(i,40),i[43]=Number(A),U.pos.toArray(i,44),i[47]=j&&U.visible?.8:0,i.set(G??[.035,.76,1],48),i[51]=U.impulse,k.toArray(i,52),i[55]=q,i[56]=D?.emitters?.ember??1,e.queue.writeBuffer(s,0,i),g.setBindGroup(0,u),L>.02&&(g.setPipeline(c),g.draw(36)),g.setPipeline(S),g.draw(6,A?204:684)}return{draw:_,dispose(){n.destroy(),s.destroy()}}}const Fn=300,On=6,yt=0,er=8,ds=2,Zr=4,Kr=6;function Qe(e=Fn){const t=new Float64Array(e);let r=0,a=0,i=0,s=0,n=0;return{add(h){!Number.isFinite(h)||h<0||(t[a]=h,a=(a+1)%e,r=Math.min(e,r+1),i++,h>11.1&&s++,h>13.9&&n++)},summary(){if(!r)return null;const h=Array.from(t.subarray(0,r)).sort((d,u)=>d-u),f=d=>h[Math.min(r-1,Math.floor(d*(r-1)+.5))];return{n:r,total:i,median:f(.5),p95:f(.95),max:h[r-1],over11:s,over14:n}},reset(){r=a=i=s=n=0}}}const ut=e=>e>=10?e.toFixed(1):e.toFixed(2);function Da(e,t){return t?e+" · median "+yr(t.median)+" · p95 "+yr(t.p95)+" · max "+yr(t.max)+" (last "+t.n+")":null}function Ga(e){return e?fi({draws:e.draws.summary()?.p95,triangles:e.triangles.summary()?.p95}):[]}function ot(e,t,r=!1){return t?e+" · median "+ut(t.median)+" · p95 "+ut(t.p95)+" · max "+ut(t.max)+" ms (last "+t.n+")"+(r?" · over 11.1 ms: "+t.over11+"/"+t.total+" · over 13.9 ms: "+t.over14+"/"+t.total:""):null}function jn(e,{split:t=!1}={}){const r=!!e.features?.has?.("timestamp-query"),a=new Map;function i(v){let x=a.get(v);return x||a.set(v,x={submit:Qe(),scene:Qe(),fields:Qe(),after:Qe(),pair:Qe(),encode:Qe(),queue:Qe(),upload:Qe(),uploadPair:Qe(),readback:Qe(),draws:Qe(),triangles:Qe(),indirect:0,note:""}),x}const s=[];if(r)for(let v=0;v<On;v++)s.push({set:e.createQuerySet({type:"timestamp",count:er,label:"Frame timing"}),resolve:e.createBuffer({size:er*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),read:e.createBuffer({size:er*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),busy:!1});let n=null,h=!1,f=0;function d(v){n={name:v,open:!0,pending:0,first:1/0,last:-1/0}}function u(v){!v.open&&!v.pending&&v.last>v.first&&i(v.name).pair.add(v.last-v.first)}function o(){n&&(n.open=!1,u(n),n=null)}function m(v,x){if(!r||h)return null;const k=s.find(q=>!q.busy);if(!k)return f++,null;k.busy=!0,k.used=0,x.beginComputePass({timestampWrites:{querySet:k.set,beginningOfPassWriteIndex:yt}}).end();const P={name:v,slot:k,group:n,writes(q){return k.used|=3<<q,{querySet:k.set,beginningOfPassWriteIndex:q,endOfPassWriteIndex:q+1}}};return n&&n.pending++,P}function c(v,x){if(!v)return;const{slot:k}=v;x.beginComputePass({timestampWrites:{querySet:k.set,endOfPassWriteIndex:yt+1}}).end(),x.resolveQuerySet(k.set,0,er,k.resolve,0),x.copyBufferToBuffer(k.resolve,0,k.read,0,er*8)}function S(v){if(!v)return;const{slot:x,name:k,group:P}=v;x.read.mapAsync(GPUMapMode.READ).then(()=>{if(h)return;const q=new BigInt64Array(x.read.getMappedRange().slice(0));x.read.unmap();const _=p=>Number(q[p+1]-q[p])/1e6,g=i(k),w=q[yt+1]>=q[yt]&&q[yt]>0n;w&&g.submit.add(_(yt));for(const[p,z]of[[ds,g.scene],[Zr,g.fields],[Kr,g.after]])x.used&1<<p&&q[p+1]>=q[p]&&z.add(_(p));P&&(w&&(P.first=Math.min(P.first,Number(q[yt])/1e6),P.last=Math.max(P.last,Number(q[yt+1])/1e6)),P.pending--,u(P))}).catch(()=>{P&&(P.pending--,u(P))}).finally(()=>{x.busy=!1,h&&x.read.destroy()})}function M(){const v=["Frame timing · "+(r?"GPU timestamps on"+(t?" · passes split (?gputime=split)":y.apart?" · SDF fields in their own half-resolution pass":""):"GPU timestamps not available on this adapter; CPU numbers only")];for(const[x,k]of a){const P=x==="headset"?"Headset":"Page";for(const _ of[ot(P+" GPU submission",k.submit.summary(),!0),ot(P+" GPU frame, all eyes",k.pair.summary(),!0),ot(P+(t||y.apart?" GPU pass before fields":" GPU scene pass"),k.scene.summary()),ot(P+" GPU SDF fields pass",k.fields.summary()),ot(P+" GPU after fields",k.after.summary()),ot(P+" CPU encode and submit",k.encode.summary()),ot(P+" CPU submit to GPU done",k.queue.summary(),!0),ot(P+" CPU eye upload (texSubImage2D)",k.upload.summary()),ot(P+" CPU pair upload",k.uploadPair.summary()),ot(P+" CPU buffer map wait",k.readback.summary()),Da(P+(x==="headset"?" draw calls per eye":" draw calls per frame"),k.draws.summary()),Da(P+(x==="headset"?" triangles per eye":" triangles per frame")+(k.indirect?" (direct draws only; "+k.indirect+" indirect)":""),k.triangles.summary())])_&&v.push(_);const q=Ga(k);q.length&&v.push(P+" over the Quest guide (p95; Meta IWSDK skill, performance-tips.md): "+q.join(" · "))}return f&&v.push("GPU timing skipped "+f+" frames (all query slots busy)"),v}function l(v="headset"){const x=a.get(v);if(!x)return"";const k=R=>R?.summary(),P=k(x.pair)??k(x.submit),q=[];P&&q.push("GPU "+ut(P.median)+" / p95 "+ut(P.p95)+" ms");const _=k(x.fields);_&&q.push("SDF "+ut(_.median));const g=k(x.uploadPair)??k(x.upload);g&&q.push("upload "+ut(g.median));const w=k(x.queue);!P&&w&&q.push("submit→done "+ut(w.median)+" / p95 "+ut(w.p95)+" ms");const p=k(x.draws),z=k(x.triangles);p&&q.push(Math.round(p.median)+" draws"),z&&q.push(yr(z.median)+" tris/eye");const E=Ga(x);return E.length&&q.push("OVER "+E.join(", ")),q.join(" · ")}const y={gpu:r,split:r&&t,apart:!1,channel:i,begin:m,finish:c,collect:S,beginGroup:d,endGroup:o,lines:M,brief:l,reset(v){v?a.delete(v):a.clear()},dispose(){h=!0;for(const v of s)v.set.destroy(),v.resolve.destroy(),v.busy||v.read.destroy()}};return y}function hs(e=globalThis.location?.search??""){const t=new URLSearchParams(e).get("gputime");return{request:t!=="off",split:t==="split"}}const Nn=[.86,.78,.64],In=[.05,.065,.1],hr=new ye,pr=new ye,mr=new ye,Gr=new _e,Vn=Fi("dock","day");function Wn(e,t,{world:r,water:a,matrix:i}){e.set(t);const s=r.water??Vn;Gr.copy(i).invert();const n=Math.hypot(i.elements[0],i.elements[1],i.elements[2])||1,h=r.globe?.scale?1/r.globe.scale:1,f=n*h;for(let c=0;c<3;c++)e[20+c]=s.sigma[c]*f;pr.setFromMatrixPosition(i),a.group.updateWorldMatrix(!0,!1),mr.set(0,a.surface??0,0).applyMatrix4(a.group.matrixWorld),mr.x=pr.x,mr.z=pr.z,e[23]=mr.applyMatrix4(Gr).y;const d=r.globe?si(r.globe,r.sky,pr):null,u=r.preset??{};let o=1,m=.62;d?(hr.fromArray(d.sun),o=d.key,m=.1+.52*d.ambient):(hr.fromArray(u.sun??[.62,.55,.56]),u.night&&(o=0,m=.16)),hr.transformDirection(Gr),hr.toArray(e,24),e[27]=performance.now()/1e3%1e3;for(let c=0;c<3;c++)e[28+c]=Nn[c]*o+In[c]*(1-o);return e[31]=m,e[32]=7,e[34]=0,e[35]=1-Math.min(1,o*4),e}const Hn=new ye;function Yn(e){const t=new Set(e.programs),r=[],a=e.camera.projectionMatrix.elements,i=a[0]*a[5]<0;e.scene.traverse(s=>{const n=s.program;if(!n?.groups||(t.delete(n),!e.camera.layers.test(s.layers)))return;let h=null,f=null;for(let S=s;S;S=S.parent){if(!S.visible)return;h??=S.userData.fieldLight??null,!f&&S.userData.fieldWater&&(f={group:S,surface:S.userData.fieldWater.surface??0})}const d=s.fieldFleet;if(d){s.updateWorldMatrix(!0,!1),d.count&&r.push({program:n,fleet:d,object:s,flipped:s.matrixWorld.determinant()<0!==i});return}s.updateWorldMatrix(!0,!1);const u=s.matrixWorld,o=s.lucidDocument?.meridianWorld,m=o==="fox"?1:o==="gull"?2:o==="brambleStreet"&&e.world.bramble?3:0;if(m&&e.world.wildlife&&e.eye.distanceToSquared(s.getWorldPosition(Hn))>144)return;const c=u.determinant();c!==0&&r.push({program:n,matrix:u,animal:m,light:h,water:f,object:s,flipped:c<0!==i})});for(const s of t){const n=s===e.lureProgram?e.actor?.matrixWorld:void 0;r.push({program:s,matrix:n,flipped:i})}return r.filter(({program:s})=>(s.visibleGroups??s.groups).length>0)}function Xn(e,t,r,a){const i=t.world,s=t.environment==="caldera",n=t.environment==="docklands";return e.fill(0),(s||n)&&(t.mouth.toArray(e,20),e[23]=t.shadow?.19+t.pose.fire*6.2:0,t.lure.pos.toArray(e,24),e[27]=t.showLure&&t.lure.visible?1:0,e.set(t.crystal??[.04,.77,1],28),e[32]=n?2:1,e[34]=i.patrol?.yaw??0),i.crumble&&(e[32]=2,e[34]=i.crumble.yaw),e[19]=r?1:0,e[33]=Math.max(45e-6,(r?.255:.115)/a),e}function Ba(e,t,r,{world:a,eye:i,camera:s,height:n}){const{program:h,matrix:f,fleet:d,animal:u}=r;if(d)return ri(e,t,d.light);if(u)return e.set(t),e.fill(0,20,32),e[32]=a.sparring?3:2,e[34]=f?Math.atan2(f.elements[8],f.elements[10]):0,e[35]=u,e;if(r.light&&f)return Zn(e,t,r.light(i),f);if(r.water&&f)return Wn(e,t,{world:a,water:r.water,matrix:f});const o=a.crumble?.fieldProgram&&h===a.crumble.fieldProgram?a.crumble:r.object?.userData.fieldCharacter;return o?(e.set(t),ti(e,{world:a,actor:o,matrix:f,eye:i,camera:s,height:n})):t}const qt=new ye,Ft=new _e;function Zn(e,t,r,a){e.set(t),Ft.copy(a).invert();const i=Math.abs(Ft.determinant())**(1/3);qt.copy(r.flame.position).applyMatrix4(Ft).toArray(e,20),e[23]=r.flame.power*i*i,qt.copy(r.beacon.position).applyMatrix4(Ft).toArray(e,24),e[27]=r.beacon.power*i*i,qt.copy(r.opening.position).applyMatrix4(Ft).toArray(e,28),e[31]=r.opening.radius*i,qt.copy(r.sun).transformDirection(Ft),e[32]=6;const s=n=>n?Math.round(15*Math.min(1,n[0]))*256+Math.round(15*Math.min(1,n[1]))*16+Math.round(15*Math.min(1,n[2])):0;return e[33]=s(r.beacon.color)*4096+s(r.flame.color),e[34]=Math.atan2(qt.x,qt.z),e[35]=qt.y,e}const Kn=["quest","phone","phone-low","ios-phone"];function $n(e){return Kn.includes(e)?.5:1}function ps(e,t){return[Math.max(1,Math.ceil(e/2)),Math.max(1,Math.ceil(t/2))]}const ms=`
@vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let uv=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return vec4f(uv*2.-1.,0.,1.);
}`,Qn=`
@group(0) @binding(0) var full:texture_depth_2d;
${ms}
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
}`,Jn=.95,eo=.5,to=`
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var fieldDepth:texture_depth_2d;
@group(0) @binding(2) var meshDepth:texture_depth_2d;
${ms}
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
 if(cover<${eo}){discard;}
 var c=vec4f(0.);
 var z=0.;
 var sum=0.;
 for(var k=0;k<4;k++){
   if(d[k]>=0. && d[k]>=near*${Jn}){
     let wk=max(w[k],1e-4);
     c+=wk*textureLoad(colour,at[k],0);
     z+=wk*d[k];
     sum+=wk;
   }
 }
 return Up(c/sum,z/sum);
}`;function ro(e,t,r=Ct){const a=e.createShaderModule({code:Qn,label:"Lucid fields: depth to half resolution"}),i=e.createShaderModule({code:to,label:"Lucid fields: depth-aware upsample"}),s=e.createRenderPipeline({label:"Lucid fields: farthest depth of each 2 x 2 block",layout:"auto",vertex:{module:a,entryPoint:"vert"},fragment:{module:a,entryPoint:"down",targets:[]},depthStencil:{format:r,depthWriteEnabled:!0,depthCompare:"always"}}),n={srcFactor:"one",dstFactor:"one-minus-src-alpha"},h=e.createRenderPipeline({label:"Lucid fields: upsample into the scene",layout:"auto",vertex:{module:i,entryPoint:"vert"},fragment:{module:i,entryPoint:"up",targets:[{format:t,blend:{color:n,alpha:n}}]},depthStencil:{format:r,depthWriteEnabled:!0,depthCompare:je("less")}});let f=null;function d(o,m,c){const[S,M]=ps(m,c);if(f&&f.width===S&&f.height===M&&f.fullDepth===o)return f;u();const l=GPUTextureUsage,y=e.createTexture({label:"Lucid fields, half resolution",size:[S,M],format:t,usage:l.RENDER_ATTACHMENT|l.TEXTURE_BINDING}),v=e.createTexture({label:"Lucid fields depth, half resolution",size:[S,M],format:r,usage:l.RENDER_ATTACHMENT|l.TEXTURE_BINDING|l.COPY_SRC}),x=e.createTexture({label:"Mesh depth, half resolution (farthest of 2 x 2)",size:[S,M],format:r,usage:l.COPY_DST|l.TEXTURE_BINDING}),k=y.createView(),P=v.createView(),q=x.createView();return f={width:S,height:M,fullDepth:o,colour:y,depth:v,mesh:x,colourView:k,depthView:P,meshView:q,downGroup:e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:o.createView()}]}),upGroup:e.createBindGroup({layout:h.getBindGroupLayout(0),entries:[{binding:0,resource:k},{binding:1,resource:P},{binding:2,resource:q}]})},f}function u(){f&&(f.colour.destroy(),f.depth.destroy(),f.mesh.destroy(),f=null)}return{prepare(o,m,c,S){const M=d(m,c,S),l=o.beginRenderPass({label:"Lucid fields: depth to half resolution",colorAttachments:[],depthStencilAttachment:{view:M.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"store"}});return l.setPipeline(s),l.setBindGroup(0,M.downGroup),l.draw(3),l.end(),o.copyTextureToTexture({texture:M.depth},{texture:M.mesh},[M.width,M.height]),M},fieldPass(o,m){return{label:"Lucid fields, half resolution",colorAttachments:[{view:o.colourView,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:o.depthView,depthLoadOp:"load",depthStoreOp:"store"},...m&&{timestampWrites:m}}},composite(o,m){o.setPipeline(h),o.setBindGroup(0,m.upGroup),o.draw(3)},release:u,dispose:u}}const ao=`
struct Varying{@builtin(position) position:vec4f, @location(0) uv:vec2f}
@vertex fn vert(@builtin(vertex_index) idx:u32)->Varying {
 let uv=vec2f(f32(idx&1u),f32(idx>>1u))*2.;
 return Varying(vec4f(uv*2.-1.,${Qr},1),uv);
}
@fragment fn frag(v:Varying)->@location(0) vec4f{ return vec4f(sceneOut(studio(v)),1.); }
fn studio(v:Varying)->vec3f{
 let p=(v.uv-vec2f(.43,.62))*vec2f(1.4,1.);
 let haze=exp(-dot(p,p)*3.2);
 let sun=exp(-dot(v.uv-vec2f(.19,.72),v.uv-vec2f(.19,.72))*9.);
 var c=mix(vec3f(.034,.073,.12),vec3f(.206,.45,.48),haze);
 c+=sun*vec3f(.28,.194,.112)+.016*sin(p.x*4.+p.y*6.);
 return c;
}`;let $r;const Br=Bi(null,"neutral"),rt=Ct;async function so(){if(!navigator.gpu)throw Error("This scene requires WebGPU. Open Lucid Goose in a WebGPU browser over HTTPS or localhost.");const e=ci()?await navigator.gpu.requestAdapter({powerPreference:"high-performance",xrCompatible:!0}).catch(()=>null):null,t=e??await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!t)throw Error("No WebGPU adapter available. Enable hardware acceleration or try an updated browser.");const r=hs().request&&t.features?.has("timestamp-query"),a=t.features?.has("rg11b10ufloat-renderable"),i=[...r?["timestamp-query"]:[],...a?["rg11b10ufloat-renderable"]:[]],s=await t.requestDevice(i.length?{requiredFeatures:i}:void 0);ii(s),s.lost.then(()=>{$r=null});const n=t.info?.isFallbackAdapter&&new URLSearchParams(location.search).has("offscreen"),h=n?"rgba8unorm":navigator.gpu.getPreferredCanvasFormat(),f=Ls({tier:Ya().stats().tier,displayFormat:h,features:s.features}),d=f.format,u=s.createShaderModule({code:ao+lt(f.hdr)}),[o,m]=await Promise.all([Rn(En(navigator.userAgent,t.info,location.search),c=>io(s,d,c),lo),s.createRenderPipelineAsync({layout:"auto",vertex:{module:u,entryPoint:"vert"},fragment:{module:u,entryPoint:"frag",targets:[{format:d}]},depthStencil:{depthWriteEnabled:!1,depthCompare:"always",format:rt}})]);return{...o,displayFormat:h,scene:f,software:!!t.info?.isFallbackAdapter,xrCompatible:!!e,adapter:[t.info?.vendor,t.info?.architecture].filter(Boolean).join(" "),readback:n,studio:m}}const La={color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};async function io(e,t,r){const a=r==="portable",i=new Map;function s(o={}){const m=(o.profile?"profile":"")+" materials "+oa();let c=i.get(m);if(c)return c;for(const l of i.keys())l.endsWith(" materials "+oa())||i.delete(l);const S=e.createShaderModule({code:(a?fs:cs)(!!o.profile,/float/.test(t)),label:"Lucid bounded fields · "+r+(m?" · "+m:"")}),M={label:"Lucid raymarch · "+r+(m?" · "+m:""),layout:"auto",vertex:{module:S,entryPoint:a?"quad":"proxy"},fragment:{module:S,entryPoint:a?"trace":"march",targets:[{format:t,blend:La}]},primitive:a?{topology:"triangle-strip",cullMode:"none"}:{cullMode:"front"},depthStencil:{depthWriteEnabled:!0,depthCompare:je("less"),format:rt}};return c={module:S,base:M,draw:null,reflected:null,many:null},i.set(m,c),c}const n=s(),[h,f]=await Promise.all([a?null:e.createComputePipelineAsync({layout:"auto",compute:{module:n.module,entryPoint:"prepare"}}),e.createRenderPipelineAsync(n.base)]);n.draw=f;function d(o,m){const c=s(m);return c.draw??=e.createRenderPipeline(c.base),a||!o?c.draw:c.reflected??=e.createRenderPipeline({...c.base,primitive:{cullMode:"front",frontFace:"cw"}})}function u(o,m=!1){const c=s(o),S={...c.base,label:c.base.label+" · instanced",vertex:{module:c.module,entryPoint:a?"quadMany":"proxyMany"},fragment:{module:c.module,entryPoint:a?"traceMany":"marchMany",targets:[{format:t,blend:La}]}};return a||!m?c.many??=e.createRenderPipeline(S):c.manyReflected??=e.createRenderPipeline({...S,primitive:{cullMode:"front",frontFace:"cw"}})}return{device:e,format:t,fieldMode:r,compute:h,fieldDraw:d,fieldDrawMany:u}}const gr=new ye;function no(e,t,r,a){e.getCenter(gr);const i=.5*e.min.distanceTo(e.max),s=Math.hypot(t[16]-gr.x,t[17]-gr.y,t[18]-gr.z);return s>i&&2*i/s*r<a}const oo={ellipsoid:0,taper:1,membrane:2,box:3,torus:4,sweep:5,cone:6,bell:7};function gs(e,t,r,a=0){const{device:i,compute:s}=e,n=e.fieldMode==="portable",h=n?new Float32Array(52):null,f=n?new _e:null,d=n?new _e:null,u=i.createBuffer({label:"Field actor camera",size:n?208:144,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=n?32:12,m=Ua(t.count,24,t.count>=256?12:4),c=Ua(t.groups.length,o),S=m.data,M=c.data,l=new Array(t.count),y=new Float64Array(t.count),v=(K,re)=>i.createBuffer({size:K,label:re,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),x=v(S.byteLength,"Lucid field parameters"),k=new Float32Array(t.count*8),P=v(k.byteLength,"Field rest frames"),q=new Array(t.count),_=us(k,8),g=v(M.byteLength,"Local Boolean operations"),w=96,p=n?null:v(t.groups.length*w,"Computed ray intervals"),z=(K,re)=>i.createBindGroup({layout:K.getBindGroupLayout(0),entries:re.map(([le,fe,ce=0])=>({binding:le,resource:{buffer:fe,offset:ce}}))}),E=[];function R(K){return E[K]??=z(s,[[1,x],[2,g,K*64*o*4],[4,p,K*64*w]])}const U=a?new Float32Array(qr+a*ha(n)):null,G=U?new Uint32Array(U.buffer,0,qr):null,A=U?v(U.byteLength,"Field fleet poses"):null,C=new Map;let j=null,D=null,F=!1;const L=t.groups.length*8;function V(K,re){const le=K.profile?"profile":"",fe=C.get(le),ce=a?e.fieldDrawMany(K,r):e.fieldDraw(r,K);if(fe&&fe.depthView===re&&fe.pipe===ce)return fe;K.profile&&!j&&(j=i.createBuffer({label:"Field profile counters",size:L*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),D=i.createBuffer({size:L*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}));const he=[[0,u],[1,x],[2,g],[8,P],...n?[]:[[3,p]],...A?[[5,A]]:[]].map(([Pe,be])=>({binding:Pe,resource:{buffer:be}}));he.push({binding:6,resource:re}),K.profile&&he.push({binding:7,resource:{buffer:j}});const ke={pipe:ce,group:i.createBindGroup({layout:ce.getBindGroupLayout(0),entries:he}),depthView:re};return C.set(le,ke),ke}const N={frames:0,regions:null},X=new Or,$=K=>X.intersectsBox(K.bounds);let J=0,Q=1;return{program:t,flipped:r,capacity:a,encode(K,re,le,fe=null,ce=0,he=!0){le&&X.setFromProjectionMatrix(le,Ht),J=0;const ke=t.visibleGroups??t.groups;if(le&&!he&&!t.gpuSkin&&!ke.some($))return;let Pe=1/0,be=0;const Z=ce>0?t.minPixels??0:0;for(const ge of ke){if(le&&he&&!$(ge)||Z&&no(ge.bounds,re,ce,Z))continue;let qe=ge.offset;const I=l[qe]!==ge;if(c.needsPack(J,ge,ge.boundsVersion,I)){Pe=Math.min(Pe,J),be=J+1;const oe=J*o;n?(Qs(ge,M,oe),ge.min.toArray(M,oe+24),ge.max.toArray(M,oe+28)):(ge.min.toArray(M,oe),ge.max.toArray(M,oe+4)),M[oe+3]=ge.fade??0,M[oe+8]=ge.offset,M[oe+9]=ge.shapes.length,M[oe+10]=ge.op==="smoothUnion"?1:ge.op.endsWith("ubtract")?2:3,M[oe+11]=ge.op.startsWith("smooth")?ge.k:0}if(J++,!(!I&&y[qe]===ge.version)){l[qe]=ge,y[qe]=ge.version;for(const oe of ge.shapes){const Ee=qe*24;oe.rest&&q[qe]!==oe&&(q[qe]=oe,k.set(oe.rest,qe*8),_.mark(qe*8)),m.needsPack(qe++,oe,oe.version)&&(oe.type==="taper"||oe.type==="cone"||oe.type==="membrane"||oe.type==="bell"?Js(oe,S,Ee):oe.type==="sweep"?(oe.a.toArray(S,Ee),oe.b.toArray(S,Ee+4),S[Ee+7]=oe.size.x,oe.size.toArray(S,Ee+16),oe.c.toArray(S,Ee+8)):(oe.center.toArray(S,Ee),oe.quat.toArray(S,Ee+4),oe.size.toArray(S,Ee+8),S[Ee+16]=oe.round??0),S[Ee+3]=oo[oe.type],S[Ee+11]=oe.finish,oe.color.toArray(S,Ee+12),S[Ee+15]=oe.emit,oe.type==="sweep"&&(oe.endColor??oe.color).toArray(S,Ee+20))}}}if(fe&&(Q=ai(U,fe,n),G[0]=J,G[1]=Q,J&&Q&&i.queue.writeBuffer(A,0,U,0,qr+Q*ha(n))),!J)return;n&&le?(h.set(re),f.copy(le).invert(),d.makeTranslation(-re[16],-re[17],-re[18]).multiply(f).toArray(h,36)):n&&h.set(re),i.queue.writeBuffer(u,0,h??re),m.flush(i.queue,x),_.flush(i.queue,P);const ne=c.flush(i.queue,g),de=t.gpuSkin?.encode(K,x,i)??!1;if(de&&(Pe=0,be=J),n||!ne&&!de)return;const me=K.beginComputePass();me.setPipeline(s);const Ce=Math.floor(Pe/64);me.setBindGroup(0,R(Ce)),me.dispatchWorkgroups(Math.ceil(be/64)-Ce),me.end()},draw(K,re={},le=null){if(!(J&&Q))return!1;const fe=re,{pipe:ce,group:he}=V(fe,le);return K.setPipeline(ce),K.setBindGroup(0,he),J&&Q&&K.draw(n?4:36,J*(a?Q:1)),!!fe.profile&&J>0&&Q>0},get portableInputs(){if(!n)throw Error("Expected portable field records");return{shapes:x,ranges:g,rests:P}},get count(){return J},get instances(){return a?Q:1},clearTally(K){j&&K.clearBuffer(j)},copyTally(K){return!j||F?!1:(K.copyBufferToBuffer(j,0,D,0,L*4),!0)},readTally(){if(!D||F)return;F=!0;const K=J;D.mapAsync(GPUMapMode.READ).then(()=>{const re=new Uint32Array(D.getMappedRange().slice(0));D.unmap();const le=["invoked","hidden","missed","hit","steps","kept"],fe=t.visibleGroups??t.groups;N.regions=[];for(let ce=0;ce<K;ce++){const he={region:ce,shapes:fe[ce]?.shapes.length??0,op:fe[ce]?.op??""};le.forEach((ke,Pe)=>he[ke]=re[ce*8+Pe]),N.regions.push(he)}N.frames++}).catch(()=>{}).finally(()=>F=!1)},profile:N,dispose(){j?.destroy(),D?.destroy(),A?.destroy(),u.destroy(),x.destroy(),g.destroy(),p?.destroy()}}}async function bl(e,t=console.error,{onLost:r,atlas:a=!1}={}){const i=await($r??=so().catch(Z=>{throw $r=null,Z})),{device:s,readback:n,displayFormat:h}=i,f=h,d=a?_i(s,f):null,u=a?Ei(s,i.format,{maxShift:.03}):null;d&&(d.stats.galleryLayer=u.stats);const o=e.getContext(n?"2d":"webgpu");if(!o)throw Error("Unable to create a WebGPU presentation surface");n||o.configure({device:s,format:f,alphaMode:"opaque"});const m=new Float32Array(36),c=new Float32Array(36),S=new _e,M=new _e,l=new _e,y=new ye,v=new ye,x=new _e,k=[],P=jn(s,hs()),q={profile:!1};let _=null,g=null,w,p,z,E,R,U=0,G=0,A=0,C=0,j=!1,D=0;function F(){u?.release(),_?.destroy(),_=g=null,w?.destroy(),p?.destroy(),z?.destroy(),z=null}function L(Z,ne){F(),U=Z,G=ne;const de=[U,G];w=s.createTexture({size:de,format:rt,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC|(a?GPUTextureUsage.COPY_DST:0)}),n&&(p=s.createTexture({size:de,format:f,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),z=s.createBuffer({size:Math.ceil(U/64)*256*G,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}))}let V=!1;function N(Z){if(!j){if(!r)return t(Z);setTimeout(()=>{!j&&!V&&t(Z)},250)}}s.lost.then(Z=>{V=!0,!j&&(r?r(Z):N(Error("WebGPU device lost. Reload to resume. "+Z.message)))});let X,$,J,Q,K;const re=$n(Ya().stats().tier)<1,le={finish:!0,glow:!0,focus:!0,half:null},fe=()=>le.half??re,ce=[ur("finish",{about:"The compositor's finish (A: the bare tone transform, B: the look)",get:()=>le.finish,set:Z=>le.finish=!!Z}),ur("glow",{about:"The finish's glow (A: none, B: as the look sets it)",get:()=>le.glow,set:Z=>le.glow=!!Z}),ur("focus",{about:"The finish's depth of field (A: none, B: as the look and tier set it)",get:()=>le.focus,set:Z=>le.focus=!!Z}),ur("halffield",{about:"The SDF fields at half resolution with a depth-aware upsample (A: full resolution, B: half)",get:fe,set:Z=>le.half=!!Z})],he=Z=>N(Z.error);s.addEventListener("uncapturederror",he);function ke(Z,ne,de=!1,me=null){const Ce=performance.now();X!==Z&&(d?.reset(),u&&Z.replaceLucid&&Z.cleanup(u.release),$?.dispose(),X=Z,$=Z.atlas||Z.character&&!Z.preset?null:An(i,rt));const ge=me?.width??e.width,qe=me?.height??e.height;(ge!==U||qe!==G)&&L(ge,qe),ne.coordinateSystem!==Ht&&(ne.coordinateSystem=Ht,ne.updateProjectionMatrix()),ne.updateWorldMatrix(!0,!1);const I=me?null:d,oe=I?.target(U,G);if(I?.held||Z.atlas){const Y=me?.texture??(n?p:o.getCurrentTexture()),ve=!I?.held&&!me&&i.scene.hdr&&Z.atlas.finishes&&le.finish?ne.userData?.comp?.finish:null,ae=ve&&!ve.untouched?ve:null;if(ae&&(J??=za(s,{sceneFormat:i.format,displayFormat:f})),Z.atlas?.finishes){const Ue=ne.userData?.comp?.finish;Z.atlas.plain=!!Ue?.plain,Z.atlas.simple=!!Ue?.simple}const we=I?.held?null:Z.atlas.draw(ne,oe??Y,ae&&J.target(U,G)),pe=s.createCommandEncoder();ae&&Z.atlas.lit&&J.resolve(pe,oe??Y,ae,{depth:we,camera:Z.atlas.finishes,time:performance.now()/1e3}),I&&I.resolve(pe,Y,we,ne,Z.atlas?.lens,Z.unitsPerMetre);const De=Math.ceil(U/64)*256;n&&!me&&pe.copyTextureToBuffer({texture:p},{buffer:z,bytesPerRow:De},[U,G]),s.queue.submit([pe.finish()]),Z.renderedBy="webgpu",Pe(me,Ce,P.channel(me?"headset":"page"),De);return}y.setFromMatrixPosition(ne.matrixWorld),or(x.copy(ne.projectionMatrix)),S.multiplyMatrices(x,ne.matrixWorldInverse);const Ee=Ji(Z);Ee.update(y);const ze={vp:S,eye:y,origin:Ee.origin,camera:ne,world:Z,scene:Z.scene,width:U,height:G,mirrored:!1,economy:de,preset:Z.preset,time:Z.time,programs:[],...Z.fieldView?.()},bt=ze.environment==="caldera",Yt=ze.environment==="docklands";bt&&(E??=Bn(s,i.format,rt,ze.economy)),(bt||Yt)&&(R??=Ca(s,i.format,rt));const at=fe(),Dt=at?ps(U,G)[1]:G;Xn(c,ze,de,Dt);const ht=me?"headset":"page",Re=s.createCommandEncoder(),ct=ni(Re),Ke=P.begin(ht,Re);$?.prepare(Re,ze);const Xt=ct.triangles;Z.crumble?.level?.(y,ne,G);for(const Y of Z.fieldCharacters??[])Y.level?.(y,ne,G);const st=Yn(ze);for(;k.length>st.length;)k.pop().dispose();Z.renderedBy="webgpu";for(let Y=0;Y<st.length;Y++){const{program:ve,matrix:ae,flipped:we,fleet:pe}=st[Y],De=pe?.capacity??0;if((k[Y]?.program!==ve||k[Y].flipped!==we||k[Y].capacity!==De)&&(k[Y]?.dispose(),k[Y]=gs(i,ve,we,De)),k[Y].name=ve.name??st[Y].object?.name??null,pe){pe.view(S,y),k[Y].encode(Re,Ba(m,c,st[Y],{world:Z,eye:y,camera:ne,height:Dt}),null,pe);continue}ae?(M.multiplyMatrices(S,ae).toArray(c),v.copy(y).applyMatrix4(l.copy(ae).invert()).toArray(c,16)):(S.toArray(c),y.toArray(c,16));const Ue=de||i.fieldMode==="portable";k[Y].encode(Re,Ba(m,c,st[Y],{world:Z,eye:y,camera:ne,height:Dt}),ae?M:S,null,.5*Dt*x.elements[5],Ue)}const zt=me?.texture??(n?p:o.getCurrentTexture()),kt=oe??zt,Je=me?null:ne.userData?.comp,Gt=i.scene.hdr,Mt=!me&&Z.water&&Z.underwater?.(y)?Z.water:null,Zt=me?Gt?be.xrFinish??null:null:Je?.finish??(Mt?Br:null),pt=Gt||!!Zt;pt?J??=za(s,{sceneFormat:i.format,displayFormat:f}):J?.release(),Je?.style?Q??=Vi(s,f):Q?.release();const Ye=Je?.style?Q.target(U,G):null,Ne=pt?J.target(U,G):Ye??kt;let Fe=pt?Zt??Br:null;Fe&&!le.finish?Fe=Br:Fe?.glow&&!le.glow&&(Fe={...Fe,glow:null}),Fe?.focus&&!le.focus&&(Fe={...Fe,focus:!1}),Fe&&Mt&&(Fe={...Fe,water:Mt});const Pt=!!Ke&&P.split,lr=!!I||pt&&J.needsDepth(Fe)||!!Ye,Mr=Ne.createView(),b=w.createView();function T(Y,ve,ae){return Re.beginRenderPass({colorAttachments:[{view:Mr,loadOp:ve?"clear":"load",storeOp:"store",clearValue:[.04,.065,.12,1]}],depthStencilAttachment:{view:b,depthClearValue:nr,depthLoadOp:ve?"clear":"load",depthStoreOp:ae&&!lr?"discard":"store"},...Ke&&Y>=0&&{timestampWrites:Ke.writes(Y)}})}const B=k.some(Y=>Y.count>0&&Y.instances>0),W=B&&at,H=Pt||W&&!!Ke,O=[];function se(){let Y=T(ds,!0,!Pt&&!B);bt?ze.landscape&&E.draw(Y,ze):(!ze.preset||ze.preset.customSky)&&(Y.setPipeline(i.studio),Y.draw(3));let ve=null;if(W){$?.draw(Y,ze,!0),Y.end(),K??=ro(s,i.format,rt);const ae=K.prepare(Re,w,U,G);if(q.profile)for(const pe of k)pe.clearTally(Re);const we=Re.beginRenderPass(K.fieldPass(ae,Ke?.writes(Zr)));$?.drawFields(we,ze);for(const pe of k)pe.draw(we,q,ae.meshView)&&O.push(pe);we.end(),Y=T(H?Kr:-1,!1,!0),K.composite(Y,ae)}else{if(Pt||B){if($?.draw(Y,ze,!0),Y.end(),B&&(_??=s.createTexture({label:"Scene depth for the SDF fields",size:[U,G],format:rt,usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING}),g??=_.createView(),Re.copyTextureToTexture({texture:w},{texture:_},[U,G]),ve=g,q.profile))for(const ae of k)ae.clearTally(Re);Y=Pt?T(Zr,!1,!1):T(-1,!1,!0),$?.drawFields(Y,ze)}else $?.draw(Y,ze);for(const ae of k)ae.draw(Y,q,ve)&&O.push(ae);Pt&&(Y.end(),Y=T(Kr,!1,!0))}if(Ke&&(P.apart=H),$?.finish(Y,ze),bt&&ze.effects&&R.draw(Y,ze),Yt&&ze.effects&&(ze.pose.fire>.001||ze.lure.visible)){const ae=ze.actor.matrixWorld;R.draw(Y,{...ze,vp:M.multiplyMatrices(S,ae),eye:v.copy(y).applyMatrix4(l.copy(ae).invert())})}if(!Yt&&!bt&&Z.fires?.size)for(const ae of Z.fires){const we=ae();if(!(we.pose.fire>.001))continue;R??=Ca(s,i.format,rt);const pe=we.actor.matrixWorld;R.draw(Y,{...ze,...we,vp:M.multiplyMatrices(S,pe),eye:v.copy(y).applyMatrix4(l.copy(pe).invert())});break}Y.end()}const te=I&&Z.replaceLucid&&Z.objects.get("sdf");if(te?.lucidField&&!te.lucidAnimated&&te.visible&&te.material.visible&&ze.environment==="studio"&&!ze.preset&&!Z.globe&&!ze.scene.fog&&Z.objects.size===1&&!st.length&&!Z.fires?.size&&ne.isPerspectiveCamera&&Ne!==Ye){const Y=ne.matrixWorld.elements,ve=Ja(x),ae={eye:y.toArray(),rt:Y.slice(0,3),up:Y.slice(4,7),fw:Y.slice(8,11).map(pe=>-pe),lens:ve.slice(0,4),depth:ve.slice(4)},we=[Z.revision,te.id,te.editRevision,te.material.version,...te.matrixWorld.elements].join("/");u.draw(Re,ae,Ne,w,we,se,I.mode==="live")}else u?.stats.bytes&&u.release(),se();const ee=O.filter(Y=>Y.copyTally(Re));ze.readDriftPick?.(Re),pt&&J.resolve(Re,Ye??kt,Fe,{depth:lr?w:null,camera:ne,metres:Je?.styleFrame?.metres??1,dpr:Je?.styleFrame?.dpr??1,time:performance.now()/1e3}),Ye&&Q.resolve(Re,kt,Je.style,w,ne,Je.styleFrame),I?.resolve(Re,zt,w,ne,null,Z.unitsPerMetre);const ie=Math.ceil(U/64)*256;n&&!me&&Re.copyTextureToBuffer({texture:p},{buffer:z,bytesPerRow:ie},[U,G]),P.finish(Ke,Re);const xe=performance.now();s.queue.submit([Re.finish()]),P.collect(Ke);for(const Y of ee)Y.readTally();const ue=P.channel(ht);ue.encode.add(performance.now()-Ce),ue.draws.add(ct.draws),ue.triangles.add(ct.triangles),ue.indirect=ct.indirect,be.panel||Ha()?.drawn(ct.triangles-Xt),Pe(me,xe,ue,ie)}function Pe(Z,ne,de,me){if(A++,!n||Z){s.queue.onSubmittedWorkDone().catch(N).finally(()=>{A--;const qe=performance.now(),I=qe-ne;de.queue.add(I),A===0&&(C=I>30?qe+Math.min(12,I*.18):0)});return}const Ce=z,ge=++D;Ce.mapAsync(GPUMapMode.READ).then(()=>{if(j||ge!==D)return;const qe=new Uint8ClampedArray(Ce.getMappedRange()),I=new ImageData(U,G);for(let oe=0;oe<G;oe++)I.data.set(qe.subarray(oe*me,oe*me+U*4),oe*U*4);Ce.unmap(),o.putImageData(I,0,0)}).catch(N).finally(()=>A--)}const be={device:s,format:f,atlas:d,galleryLayer:u,scene:i.scene,xrFinish:null,software:i.software,xrCompatible:i.xrCompatible,adapter:i.adapter,fieldMode:i.fieldMode,fieldTest:i.fieldTest,fieldWarning:i.fieldWarning,readback:n,render:ke,timing:P,fieldOptions:q,get halfFields(){return fe()},fieldProfile(){return k.map((Z,ne)=>({batch:ne,name:Z.name,primitives:Z.program.count,active:Z.count,instances:Z.instances,regions:Z.count?Z.profile.regions:[],frames:Z.profile.frames}))},get headsetBusy(){return A>0||performance.now()<C},get pending(){return A},get busy(){return A>=(i.software?1:2)},dispose(){j=!0,d?.dispose(),s.removeEventListener("uncapturederror",he),$?.dispose();for(const Z of k)Z.dispose();F(),E?.dispose(),R?.dispose(),J?.dispose(),K?.dispose();for(const Z of ce)Z();Q?.release(),P.dispose(),n||o.unconfigure()}};return be}async function lo(e){const t=y=>({type:"sphere",params:{r:.44},transform:{translate:[y,0,0]},material:{color:[.8,.5,.2]}}),r=Ss({fieldVersion:1,root:{type:"union",children:[t(-.76),{type:"smoothUnion",k:.09,children:[t(.65),t(.87)]}]}}),{device:a,format:i}=e,s=new Wa(50,2,.1,10);s.coordinateSystem=Ht,s.position.z=3,s.updateProjectionMatrix(),s.updateMatrixWorld();const n=or(s.projectionMatrix.clone()),h=new _e().multiplyMatrices(n,s.matrixWorldInverse),f=new Float32Array(36);h.toArray(f),s.position.toArray(f,16),f[33]=5e-4;const d=gs(e,r,!1),u=[48,24],o=a.createTexture({format:i,size:u,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),m=a.createTexture({format:rt,size:u,usage:GPUTextureUsage.RENDER_ATTACHMENT}),c=a.createTexture({format:rt,size:u,usage:GPUTextureUsage.TEXTURE_BINDING}),S=/16float/.test(i)?8:4,M=512,l=a.createBuffer({size:u[1]*M,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{const y=a.createCommandEncoder();d.encode(y,f,h);const v=y.beginRenderPass({colorAttachments:[{view:o.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:m.createView(),depthClearValue:nr,depthLoadOp:"clear",depthStoreOp:"discard"}});d.draw(v,{},c.createView()),v.end(),y.copyTextureToBuffer({texture:o},{buffer:l,bytesPerRow:M},u),a.queue.submit([y.finish()]),await l.mapAsync(GPUMapMode.READ);const x=new Uint8Array(l.getMappedRange()),k=[0,0];for(let q=0;q<u[1];q++)for(let _=0;_<u[0];_++){const g=M*q+S*_;(S===4&&!/float/.test(i)?x[g+3]&&x[g+1]>4:x.subarray(g,g+S).some(p=>p))&&k[+(_>=24)]++}const P=k.every(q=>q>=20&&q<=130);return{ok:P,summary:(P?"pass ":"failed ")+k.join("/")+" pixels"}}finally{d.dispose(),o.destroy(),m.destroy(),c.destroy(),l.destroy()}}function Wt(e,t,r){const a=document.createElement(e);return t&&(a.className=t),r!=null&&(a.textContent=r),a}const co=(e,t)=>Wt("div",e,t),fo=e=>oi(e,{"aria-hidden":!0});function zl(e,t,r,a,i){const s=Wt("button");return s.type="button",s.title=e,s.setAttribute("aria-label",e),i&&(s.id="node-"+i),t&&s.append(fo(t)),a&&s.append(Wt("span","",a)),s.onclick=r,s}const kl={field:"#80ead4",scalar:"#c2acff",vector:"#76bfef",color:"#ffb178",boolean:"#f595bc",text:"#f1d486"},Ml=e=>e[0]?.toUpperCase()+e.slice(1),uo=e=>Array.isArray(e)?e.join(", "):typeof e=="object"?JSON.stringify(e):String(e??"");function ho(e){return e.data.step>0?e.data.step:e.data.units==="count"||/(?:count|octaves)$/i.test(e.name)?1:"any"}function Lr(e){if(!Number.isFinite(e))return e;const t=Number(e.toPrecision(4));return String(t).length>5&&Math.abs(t)<1e3?Number(e.toPrecision(3)):Math.abs(e)>=1e3?Math.round(e):t}function Pl(e,t,r,a,i=e.name+" · "+t.name){const s=co("ne-values"),{value:n,type:h}=t;if(!t.editable){const c=uo(n);return s.textContent=c,s.title=c,s}function f(c,S=""){const M=Wt("input");return M.type=c,M.setAttribute("aria-label",i+S),M.title=i+S,M.onkeydown=l=>{l.key==="Enter"&&M.blur(),l.key==="Escape"&&(l.preventDefault(),m(),M.blur())},s.append(M),M}let d=n,u=e.data;function o(c){r(c)?d=c:a(),m()}let m;if(h==="boolean"){const c=f("checkbox");c.onchange=()=>o(c.checked),m=()=>c.checked=!!d}else if(t.name==="material.finish"||e.op==="mirror"&&t.name==="axis"){const c=Wt("select");c.setAttribute("aria-label",i);const S=t.name==="material.finish"?[...Ts]:["x","y","z","xy","xz","yz","xyz"];S.includes(d)||S.unshift(d);for(const M of S)c.append(Wt("option","",M));c.onchange=()=>o(c.value),s.append(c),m=()=>c.value=d}else if(h==="text"){const c=f("text");c.onchange=()=>o(c.value),m=()=>c.value=d??""}else{const c=Array.isArray(n),S=h==="color"&&c&&n.length===3?f("color"):null,M=e.kind==="Parameter"&&t.name==="value",l=["count","octaves"].includes(t.name);S&&(S.onchange=()=>o([1,3,5].map(x=>parseInt(S.value.slice(x,x+2),16)/255)));const y=x=>c?d[x]:d,v=(c?n:[n]).map((x,k)=>{const P=c?" "+((h==="color"?"RGBA":"XYZW")[k]??String(k+1)):"",q=f("number",P);q.step="any",q.addEventListener("focus",()=>{Number(q.value)===Lr(y(k))&&(q.value=y(k)??"",q.select())}),q.addEventListener("blur",()=>{Number(q.value)===y(k)&&(q.value=Lr(y(k)))});function _(g){if(!c)return g;const w=d.slice();return w[k]=g,w}return q.onchange=()=>Number.isFinite(q.valueAsNumber)?o(_(q.valueAsNumber)):m(),li(q,{value:()=>y(k),min:l?1:void 0,step:M?ho(e):l?1:"any",interval:90,preview:g=>a(_(g)),commit:g=>o(_(g)),cancel(){m(),a()}}),q.addEventListener("keydown",g=>{if(!["ArrowUp","ArrowDown"].includes(g.key))return;g.preventDefault();const w=(g.key==="ArrowUp"?1:-1)*(g.shiftKey?1:g.altKey?.01:.1);q.value=Number((Number(q.value)+w).toFixed(8)),q.onchange()}),q});m=()=>{v.forEach((x,k)=>{if(x.value=(x===document.activeElement?y(k):Lr(y(k)))??"",M)for(const P of["min","max"]){const q=Array.isArray(u[P])?u[P][k]:u[P];x[P]=Number.isFinite(q)?q:""}}),S&&(S.value="#"+d.map(x=>Math.round(Math.min(1,Math.max(0,x))*255).toString(16).padStart(2,"0")).join(""))}}return s.updateValue=(c,S=u)=>{u=S,d=c,m()},m(),s}const po=232,ta=32,vs=46,mo=vs+ta/2,Sl=e=>mo+ta*(e+1),tr=e=>vs+(e.ports.length+1)*ta+8;function Tl({nodes:e,root:t}){const r=new Set,a=new Set,i=[],s=new Map;function n(o){if(r.has(o)||!e.has(o))return;r.add(o),a.add(o);const m=e.get(o).inputs.map(c=>c.from).filter(c=>!a.has(c));s.set(o,m),m.forEach(n),a.delete(o),i.push(o)}n(t);for(const o of e.values())o.outputs.length||n(o.id);e.forEach(o=>n(o.id));const h=new Map,f=[];for(const o of i.reverse()){const m=h.get(o)??0;(f[m]??=[]).unshift(e.get(o));for(const c of s.get(o))h.set(c,Math.max(m+1,h.get(c)??0))}const d=new Map;f.forEach((o,m)=>{let S=-(o.reduce((M,l)=>M+tr(l)+38,0)-38)/2;for(const M of o)d.set(M.id,{x:-m*(po+90),y:S}),S+=tr(M)+38});function u(o,m){const c=o.map(l=>{const v=(m?l.inputs:l.outputs).map(x=>{const k=e.get(m?x.from:x.to);return d.get(k.id).y+tr(k)/2});return{n:l,y:v.length?v.reduce((x,k)=>x+k)/v.length-tr(l)/2:d.get(l.id).y}});let S=-1/0,M=0;for(const{n:l,y}of c){const v=Math.max(y,S);M+=v-y,d.get(l.id).y=v,S=v+tr(l)+38}for(const l of o)d.get(l.id).y=Math.round(d.get(l.id).y-M/o.length)}for(let o=f.length-2;o>=0;o--)u(f[o],!0);for(let o=1;o<f.length;o++)u(f[o],!1);return d}const ys=(e,t)=>Math.max(48,Math.abs(e.x-t.x)*.46);function Al(e,t){const r=Math.atan2(t.y-e.y,t.x-e.x-ys(e,t))*180/Math.PI;return`translate(${(e.x+t.x)/2} ${(e.y+t.y)/2}) rotate(${r})`}function _l(e,t){const r=ys(e,t);return"M "+e.x+" "+e.y+" C "+(e.x+r)+" "+e.y+" "+(t.x-r)+" "+t.y+" "+t.x+" "+t.y}const go=["/params/senseHeat","/params/senseImpact","/rig/derived/stimulus","/params/temper","/rig/derived/fury","/params/wings","/rig/derived/display","/params/intensity","/rig/derived/flame"];function ql(e,t,r,a,i){const s=e.get(t);if(!s)return{ids:new Set,page:0,pages:1};const n=new Set([t]),h=[...new Set(s.inputs.map(m=>m.from))],f=[...new Set(s.outputs.map(m=>m.to))],d=h.concat(f),u=64,o=i?1:Math.max(1,Math.ceil(d.length/u));if(r=Math.max(0,Math.min(r,o-1)),i){for(const m of go)e.has(m)&&n.add(m);for(const m of n)for(const{from:c}of e.get(m).inputs){const S=e.get(c);S&&S.output!=="field"&&n.add(c)}}else{for(const m of d.slice(r*u,r*u+u))n.add(m);if(d.length<=24)for(const m of h){const c=e.get(m).inputs.find(S=>S.kind==="definition");c&&n.add(c.from)}}for(const m of a)e.has(m)&&n.add(m);return{ids:n,page:r,pages:o}}const Fa={type:"change"},ra={type:"start"},xs={type:"end"},vr=new Ds,Oa=new Gs,vo=Math.cos(70*Rt.DEG2RAD),Ge=new ye,He=2*Math.PI,Ae={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Fr=1e-6;class El extends Cs{constructor(t,r=null){super(t,r),this.state=Ae.NONE,this.target=new ye,this.cursor=new ye,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Vt.ROTATE,MIDDLE:Vt.DOLLY,RIGHT:Vt.PAN},this.touches={ONE:Nt.ROTATE,TWO:Nt.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new ye,this._lastQuaternion=new ca,this._lastTargetPosition=new ye,this._quat=new ca().setFromUnitVectors(t.up,new ye(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new fa,this._sphericalDelta=new fa,this._scale=1,this._panOffset=new ye,this._rotateStart=new tt,this._rotateEnd=new tt,this._rotateDelta=new tt,this._panStart=new tt,this._panEnd=new tt,this._panDelta=new tt,this._dollyStart=new tt,this._dollyEnd=new tt,this._dollyDelta=new tt,this._dollyDirection=new ye,this._mouse=new tt,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=xo.bind(this),this._onPointerDown=yo.bind(this),this._onPointerUp=wo.bind(this),this._onContextMenu=To.bind(this),this._onMouseWheel=ko.bind(this),this._onKeyDown=Mo.bind(this),this._onTouchStart=Po.bind(this),this._onTouchMove=So.bind(this),this._onMouseDown=bo.bind(this),this._onMouseMove=zo.bind(this),this._interceptControlDown=Ao.bind(this),this._interceptControlUp=_o.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}connect(t){super.connect(t),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Fa),this.update(),this.state=Ae.NONE}update(t=null){const r=this.object.position;Ge.copy(r).sub(this.target),Ge.applyQuaternion(this._quat),this._spherical.setFromVector3(Ge),this.autoRotate&&this.state===Ae.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let a=this.minAzimuthAngle,i=this.maxAzimuthAngle;isFinite(a)&&isFinite(i)&&(a<-Math.PI?a+=He:a>Math.PI&&(a-=He),i<-Math.PI?i+=He:i>Math.PI&&(i-=He),a<=i?this._spherical.theta=Math.max(a,Math.min(i,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(a+i)/2?Math.max(a,this._spherical.theta):Math.min(i,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let s=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const n=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),s=n!=this._spherical.radius}if(Ge.setFromSpherical(this._spherical),Ge.applyQuaternion(this._quatInverse),r.copy(this.target).add(Ge),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let n=null;if(this.object.isPerspectiveCamera){const h=Ge.length();n=this._clampDistance(h*this._scale);const f=h-n;this.object.position.addScaledVector(this._dollyDirection,f),this.object.updateMatrixWorld(),s=!!f}else if(this.object.isOrthographicCamera){const h=new ye(this._mouse.x,this._mouse.y,0);h.unproject(this.object);const f=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),s=f!==this.object.zoom;const d=new ye(this._mouse.x,this._mouse.y,0);d.unproject(this.object),this.object.position.sub(d).add(h),this.object.updateMatrixWorld(),n=Ge.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;n!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(n).add(this.object.position):(vr.origin.copy(this.object.position),vr.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(vr.direction))<vo?this.object.lookAt(this.target):(Oa.setFromNormalAndCoplanarPoint(this.object.up,this.target),vr.intersectPlane(Oa,this.target))))}else if(this.object.isOrthographicCamera){const n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),n!==this.object.zoom&&(this.object.updateProjectionMatrix(),s=!0)}return this._scale=1,this._performCursorZoom=!1,s||this._lastPosition.distanceToSquared(this.object.position)>Fr||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Fr||this._lastTargetPosition.distanceToSquared(this.target)>Fr?(this.dispatchEvent(Fa),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?He/60*this.autoRotateSpeed*t:He/60/60*this.autoRotateSpeed}_getZoomScale(t){const r=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*r)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,r){Ge.setFromMatrixColumn(r,0),Ge.multiplyScalar(-t),this._panOffset.add(Ge)}_panUp(t,r){this.screenSpacePanning===!0?Ge.setFromMatrixColumn(r,1):(Ge.setFromMatrixColumn(r,0),Ge.crossVectors(this.object.up,Ge)),Ge.multiplyScalar(t),this._panOffset.add(Ge)}_pan(t,r){const a=this.domElement;if(this.object.isPerspectiveCamera){const i=this.object.position;Ge.copy(i).sub(this.target);let s=Ge.length();s*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*s/a.clientHeight,this.object.matrix),this._panUp(2*r*s/a.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/a.clientWidth,this.object.matrix),this._panUp(r*(this.object.top-this.object.bottom)/this.object.zoom/a.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,r){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const a=this.domElement.getBoundingClientRect(),i=t-a.left,s=r-a.top,n=a.width,h=a.height;this._mouse.x=i/n*2-1,this._mouse.y=-(s/h)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientX),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const r=this.domElement;this._rotateLeft(He*this._rotateDelta.x/r.clientHeight),this._rotateUp(He*this._rotateDelta.y/r.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let r=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(He*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),r=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(-He*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),r=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(He*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),r=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(-He*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),r=!0;break}r&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{const r=this._getSecondPointerPosition(t),a=.5*(t.pageX+r.x),i=.5*(t.pageY+r.y);this._rotateStart.set(a,i)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{const r=this._getSecondPointerPosition(t),a=.5*(t.pageX+r.x),i=.5*(t.pageY+r.y);this._panStart.set(a,i)}}_handleTouchStartDolly(t){const r=this._getSecondPointerPosition(t),a=t.pageX-r.x,i=t.pageY-r.y,s=Math.sqrt(a*a+i*i);this._dollyStart.set(0,s)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{const a=this._getSecondPointerPosition(t),i=.5*(t.pageX+a.x),s=.5*(t.pageY+a.y);this._rotateEnd.set(i,s)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const r=this.domElement;this._rotateLeft(He*this._rotateDelta.x/r.clientHeight),this._rotateUp(He*this._rotateDelta.y/r.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{const r=this._getSecondPointerPosition(t),a=.5*(t.pageX+r.x),i=.5*(t.pageY+r.y);this._panEnd.set(a,i)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){const r=this._getSecondPointerPosition(t),a=t.pageX-r.x,i=t.pageY-r.y,s=Math.sqrt(a*a+i*i);this._dollyEnd.set(0,s),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const n=(t.pageX+r.x)*.5,h=(t.pageY+r.y)*.5;this._updateZoomParameters(n,h)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let r=0;r<this._pointers.length;r++)if(this._pointers[r]==t.pointerId){this._pointers.splice(r,1);return}}_isTrackingPointer(t){for(let r=0;r<this._pointers.length;r++)if(this._pointers[r]==t.pointerId)return!0;return!1}_trackPointer(t){let r=this._pointerPositions[t.pointerId];r===void 0&&(r=new tt,this._pointerPositions[t.pointerId]=r),r.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){const r=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[r]}_customWheelEvent(t){const r=t.deltaMode,a={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(r){case 1:a.deltaY*=16;break;case 2:a.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(a.deltaY*=10),a}}function yo(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType==="touch"?this._onTouchStart(e):this._onMouseDown(e)))}function xo(e){this.enabled!==!1&&(e.pointerType==="touch"?this._onTouchMove(e):this._onMouseMove(e))}function wo(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(xs),this.state=Ae.NONE;break;case 1:const t=this._pointers[0],r=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:r.x,pageY:r.y});break}}function bo(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Vt.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=Ae.DOLLY;break;case Vt.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ae.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ae.ROTATE}break;case Vt.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ae.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ae.PAN}break;default:this.state=Ae.NONE}this.state!==Ae.NONE&&this.dispatchEvent(ra)}function zo(e){switch(this.state){case Ae.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case Ae.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case Ae.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e);break}}function ko(e){this.enabled===!1||this.enableZoom===!1||this.state!==Ae.NONE||(e.preventDefault(),this.dispatchEvent(ra),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(xs))}function Mo(e){this.enabled!==!1&&this._handleKeyDown(e)}function Po(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case Nt.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=Ae.TOUCH_ROTATE;break;case Nt.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=Ae.TOUCH_PAN;break;default:this.state=Ae.NONE}break;case 2:switch(this.touches.TWO){case Nt.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=Ae.TOUCH_DOLLY_PAN;break;case Nt.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=Ae.TOUCH_DOLLY_ROTATE;break;default:this.state=Ae.NONE}break;default:this.state=Ae.NONE}this.state!==Ae.NONE&&this.dispatchEvent(ra)}function So(e){switch(this._trackPointer(e),this.state){case Ae.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case Ae.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case Ae.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case Ae.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=Ae.NONE}}function To(e){this.enabled!==!1&&e.preventDefault()}function Ao(e){e.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function _o(e){e.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}const It=[1e3,900,810,729,656,590,531,478,430,387,348,313,278].map(e=>e/1e3),ft=7,ja=e=>({k:e,good:e,trial:0,wait:0,tries:0,bad:0});function qo({k:e,good:t,trial:r,wait:a,tries:i,bad:s},n){return{k:0<n?0<r?t:Math.min(12,e+n):0<a?e:0<e?Math.max(0,e-(0<i?1:2)):0,good:0<n?(0<r,t):0<a?t:0<e?e:t,trial:0<n?(0<r,0):0<a?Math.max(0,r-1):0<e?8:Math.max(0,r-1),wait:0<n?0<r?4*2**Math.min(i,4):3:0<a?Math.max(0,a-1):0<e?1:0,tries:0<n?0<r?i+1:i:0<a?i:0<e?s<e?i:0:i,bad:0<n?0<r?e:s:(0<a||0<e,s)}}const Na=e=>{const t=It.findIndex(r=>r<=e+1e-6);return t<0?It.length-1:t};class Rl{constructor(t=60,{headset:r=/Oculus|Meta[ -]?Quest|\bQuest\b/i.test(globalThis.navigator?.userAgent)}={}){this.target=t,this.headset=r,this.forced=!1,this.economy=!1,this.rest=this.skip=0,this.begin()}begin(t=1){this.headset&&!this.forced?(this.economy=!1,this.scale=Math.min(t,.75)):(this.plan=ja(this.forced?ft-1:this.economy?ft:Na(t)),this.scale=It[this.plan.k]),this.capped||(this.goal=this.target),this.held=this.from=0,this.reset()}setLite(t){this.forced=this.economy=t,this.begin()}reset(){this.window=this.frames=this.slow=this.fast=this.steady=0,this.longest=this.trial=this.cooldown=this.short=0}sample(t){if(!Number.isFinite(t)||t<=0||t>2)return;if(!this.headset&&this.rest>0)return void(this.rest-=t);if(this.skip>0)return void this.skip--;if(this.window+=t,this.frames++,this.longest=Math.max(this.longest,t),this.headset&&!this.forced){if(this.window<.85||this.frames<5)return;const n=this.frames/this.window,h=this.longest>this.window/2;this.window=this.frames=this.longest=0,h||this.sampleHeadset(n);return}if(this.goal>this.target&&(this.goal=this.target),t<.75/this.goal&&this.short++,!(this.plan.trial===8&&this.frames>=6&&this.window>1.5*this.frames/this.goal)&&(this.window<.6||this.frames<5))return;const a=this.frames/this.window,i=this.longest>this.window/2,s=this.short>this.frames/5;this.window=this.frames=this.longest=this.short=0,!i&&(s&&(this.capped=!1),this.pace(a))}pace(t){this.scale!==It[this.plan.k]&&(this.plan=ja(Na(this.scale))),t>1.15*this.goal&&(this.goal=Math.min(this.target,t));const{k:r,trial:a}=this.plan,i=Math.min(20,.79*this.goal),s=t<(r<ft-1?.9*this.goal:i);let n=0;s&&a&&t>.9*this.held?this.cap(t):s?(a||(this.from||=t),n=Math.max(1,Math.round(.5*Math.log(t/this.goal)/Math.log(.81))),t>=i?n=Math.min(n,ft-1-r):t<12&&(n=Math.max(n,ft+1-r)),a||(this.held=0)):(r===ft-1&&this.from&&t<.9*this.goal&&t<1.2*this.from&&this.cap(t),r<=ft-1&&(this.from=0),this.held=Math.max(this.held,t)),this.plan=qo(this.plan,n),this.plan.k!==r&&(this.skip=2),this.scale=It[this.plan.k],this.economy=this.forced||this.plan.k>=ft}cap(t){this.goal=Math.min(this.goal,t),this.capped=!0}sampleHeadset(t){const r=Math.min(this.target,30);this.slow=t<r*.74?this.slow+1:0,this.steady=t>=r*.78?this.steady+1:0,this.fast=t>=r*.95?this.fast+1:0,this.trial&&this.trial--,this.cooldown&&this.cooldown--;const a=t<r*.5;if(a||this.slow>=2)this.trial&&(this.cooldown=18),(this.economy||a)&&(this.scale=Math.max(.5,this.scale-(a?.25:.125))),this.economy=!0;else if(!this.cooldown){const i=this.fast>=3?1:this.steady>=3?.75:0;if(this.scale<i)this.scale=Math.min(i,this.scale+.125);else if(this.scale===1&&this.economy&&this.fast>=6)this.economy=!1;else return;this.trial=4,this.fast=this.steady=0}}ratio({width:t,height:r,dpr:a,manual:i,full:s,software:n,character:h,minScale:f=0}){const d=Math.min(a,1.5);if(i!=null)return d*i;const u=t*r,o=this.scale;let m=d*(s?1:Math.max(f,o));if(this.headset&&!this.forced&&!s){const c=Math.min(d,Math.sqrt(921600/u)),S=Math.min(d,Math.sqrt(640*360/u));m=Math.max(S,c*Math.max(f,this.scale))}else if(this.economy&&(!s||this.forced)){const c=Math.min(a,1.1,Math.sqrt(48e4/u));m=this.forced?c*(s?1:o):Math.min(d*o,c*o/It[ft])}return n&&(m=Math.min(m,Math.sqrt((s?48e4:h?92e3:175e3)/u))),m}}export{mo as $,_l as A,Xn as B,ll as C,Yn as D,Qo as E,Ba as F,il as G,gi as H,ol as I,cl as J,nl as K,ka as L,ul as M,Tl as N,El as O,tr as P,go as Q,Rl as R,dl as S,ho as T,Pl as U,ql as V,xl as W,kl as X,Ml as Y,Al as Z,Sl as _,el as a,Ei as a0,fs as a1,gs as a2,ml as b,tl as c,sl as d,fl as e,Jo as f,al as g,bl as h,$i as i,Fi as j,wl as k,gl as l,yl as m,Bi as n,Wt as o,co as p,zl as q,pl as r,rl as s,vl as t,hl as u,fo as v,ci as w,po as x,ta as y,vs as z};
