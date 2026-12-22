import{f as Gt,p as $t,o as Nt,b as Vt}from"./planet-light-B7o2ak0a.js";import{c as Wt,m as Kt}from"./company-CYN78u5P.js";import{B as Yt,z as Zt,C as vt,V as ne,A as Xt,Q as Je,E as Qt}from"./index-BDk-NDue.js";const Jt={human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},bt=[0,1,1,1,1,1,1,1,1,1,1,1];function oe(e,t,o,r,s,n,a){const[l,c,h,f,p,x,g]=a??[],d=Jt.human[t];return{name:e,id:e.toLowerCase(),form:t,...d,kg:o,swing:r,pace:s,shape:n,depth:a?{thigh:l,calf:c,arm:h,abdomen:f,glutes:p,jaw:x,chest:g}:d.depth}}const st=[oe("Mira","F",110,1,1,bt),oe("Leon","M",110,1.12,.98,bt),oe("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),oe("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),oe("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),oe("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),oe("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),oe("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),oe("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),oe("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),oe("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),oe("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])];({...st[0]});const qe={...oe("Ana","F",74,1.13,1.045,[-49,.957,1.045,.948,.94,1.035,.95,1.055,.965,.942,1.045,1],[.82,1.13,1.08,.71,.95,1.1,.9]),face:.75,look:"flight"};st.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,o,r],s)=>{const n=st[e],a=n.shape.slice();a[0]+=s%2?-38:20;for(const l of[2,4,5,8,9])a[l]*=r;return{...n,id:["Dev","Anna","Jane","Saleh"][s],source:n.id,uniform:t,shape:a,kg:o,face:e+24}}));const pe="#292727",ye="#493328",ge="#90928a",e1="#a29047",ft=[-1,1],Ge=(e,t)=>Array.from({length:e},(o,r)=>t(r/(e-1),r));function t1(e){e.loft([[1488,-30,-10,41,68],[1516,-25,-10,65,86],[1578,-18,-10,83,93],[1631,-9,-10,85,96]],"#19181c","head","wool",{n:20});for(let t=0;t<17;t++){const o=1.01+t*.267,r=2.4*t,s=1509+22*Math.cos(r)+18*Math.cos(o),n=Ge(15,a=>{const l=8*a+r,c=87+23*Math.sin(2.85*a)+13*Math.cos(l)-38*a**5,h=2+17*Math.sin(a*Math.PI)**.67;return[s+(1737-s)*a,15+c*Math.cos(o)+9*Math.sin(l),-10+c*Math.sin(o)+9*Math.cos(l*1.23),h,h*.84]});e.loft(n,t%3?"#1c1a1c":"#242123","head","wool",{n:7,caps:!1}),t%2===0&&e.pipe(n.map(([a,l,c,,h])=>[l+(h+4)*Math.cos(o),a,c+(h+4)*Math.sin(o)]),2.4,"#19171a","head","wool",4)}for(let t=0;t<11;t++){const o=t*2.4,r=Ge(13,s=>{const n=58+25*Math.sin(s*4.6)+9*Math.cos(t);return[16+n*Math.cos(o+s*.77),1687+52*Math.sin(s*3.15)+8*Math.sin(t*4),-10+n*Math.sin(o+s*.77)]});e.pipe(r,3+t%4,"#18171a","head","wool",5)}for(const t of ft)for(let o=0;o<3;o++){const r=Ge(11,s=>[94+22*s+4*Math.cos(s*8+o),1731-74*s+5*o,-13+t*(16+18*o+9*Math.sin(8*s+o))]);e.pipe(r,2.4+o*.7,"#201a1a","head","wool",5)}}function o1(e,t){const o=t?10:0,r=t?-12:0,s=t?0:-17,n=[[1643,8,r,127,112],[1650,8,r,133,121],[1684,8,r,133,122],[1690,8,r,127,115]];e.loft(n,ye,"head","leather",{n:28,warp:([a,l,c])=>[a,l+o+.21*a,c]}),e.loft(n.slice(1,3).map(([a,l,c,h,f])=>[a,l,c,h+2,f+2]),"#78703e","head","cloth",{n:28,caps:!1,warp:([a,l,c])=>[a,l+o+.21*a,c]});for(const a of ft){const l=([f,p,x])=>[132+s+f-.39*x-.32*p,1691+o+p+.32*f,r+a*(48+x+.39*f)],c=(f,p,x,g,d)=>{e.loft([[-x,f,0,6,p*.73],[-x*.74,f,0,9,p],[x*.74,f,0,9,p],[x,f,0,6,p*.73]],g,"head",d,{n:14,shape:.53,warp:l})};c(-4,52,41,pe,"rubber"),c(9,46,36,e1,"metal"),c(15,44,33,"#777676","metal"),c(23,38,28,"#18232b","leather");const h=[-27,-15,5,17].map(f=>l([33,17,f]));e.pipe(h,1.3,"#90a5ad","head","reflect",4),e.box([77+s,1682+o,r+a*96],[64,36,17],ge,"head","metal",5);for(const f of[57,78,96])e.oval([f+s,1682+o,r+a*105],[5,7,3],pe,"head","rubber",6)}e.pipe([[142+s,1686+o,r-19],[152+s,1693+o,r],[142+s,1686+o,r+19]],9,ye,"head","leather")}function n1(e,t){o1(e,t);const o=t?221:243,r=(s,n,a,l,c)=>e.loft([[s,-4,0,a,l],[s+n,-4,0,a,l]],c,"waist","leather",{n:28,caps:!1,warp:([h,f,p])=>[h,f+.13*p,p]});r(919,62,157,210,ye),r(926,48,160,213,pe),r(1072,43,138,173,pe),e.box([165,950,-25],[21,68,81],ge,"waist","metal",6),e.box([177,950,-25],[9,47,60],ye,"waist","leather",3);for(const s of ft){e.pipe([[41,1410,s*128],[-6,1430,s*123],[-76,1410,s*115],[-115,1370,s*109],[-133,1322,s*86],[-137,1254,s*56],[-137,1160,s*44],[-127,1099,s*70]],19,pe,"body","cloth");const n=Ge(15,a=>e.front(1101+a*318,s*(81+52*a),18));for(const a of[-9,9])e.pipe(n.map(([l,c,h])=>[l,c,h+a]),13,pe,"body","cloth",6);e.box(e.front(1314,s*118,31),[21,46,52],ge,"body","metal",5),e.box(e.front(1314,s*118,44),[9,28,36],ye,"body","cloth",2),e.loft([[965,-21,s*o,57,53],[979,-21,s*o,62,57],[1004,-21,s*o,61,56]],ye,"arm","cloth",{n:18}),e.loft([[793,-18,s*o,46,42],[820,-18,s*o,49,44],[854,-18,s*o,47,44]],pe,"arm","leather",{n:16});for(const a of[812,839])e.loft([[a,-18,s*o,51,47],[a+7,-18,s*o,51,47]],ge,"arm","metal",{n:16,caps:!1});e.oval([-21,1268,s*(o+65)],[47,48,11],"#384452","arm","cloth",12),e.oval([-21,1268,s*(o+74)],[27,27,6],"#c34a31","arm","cloth",10),e.box([41,891,s*187],[114,136,62],ye,"waist","leather",12),e.box([49,927,s*216],[114,55,23],"#634632","waist","leather",8),e.oval([48,911,s*230],[8,9,4],ge,"waist","metal",6)}e.box([143,1200,2],[54,146,115],"#414340","body","metal",9),e.oval([171,1205,0],[11,46,46],pe,"body","rubber",12),e.oval([182,1205,0],[5,31,31],"#67b990","body","reflect",10);for(let s=0;s<5;s++){const n=4+s*27,a=155-n*n*.0023;e.loft([[1053,a,n,11,11],[1118,a,n,11,11]],"#543633","body","metal",{n:8}),e.loft([[1109,a,n,12,12],[1126,a,n,12,12]],"#b63a22","body","rubber",{n:8}),e.loft([[1063,a,n,12,12],[1073,a,n,12,12]],ge,"body","metal",{n:8})}e.loft([[1341,0,0,121,125],[1360,0,0,143,147],[1383,-5,0,141,145],[1397,-6,0,123,139],[1421,-3,0,130,136],[1451,-8,0,115,124],[1468,-11,0,108,117],[1478,-12,0,94,106]],"#73868b","body","wool",{n:36,warp:([s,n,a],l)=>[s,n-.25*s+14*Math.sin(2*l+n*.018),a]})}const St={ana:{colour:"#15161b",lift:3,part:4,wave:7,bob:116,width:.9},mira2:{colour:"#39221a",lift:14,part:-8,wave:4,bob:40,width:1.1},robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},pt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function s1(e,t){return pt(t)?1900:1645}const K=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function a1(e,t,o,r){const s=St[o];if(!s||!pt(r))return;const n=e.getInt16(t,!0)/10,a=e.getInt16(t+2,!0)/10,l=e.getInt16(t+4,!0)/10;if(a<1394||!s.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;const c=K((Math.abs(l+12)-68)/69),h=K((14-n)/95),f=K((1578-a)/201),p=K((a-1641)/106),x=s.wave*p*Math.cos(.063*l+.029*n),g=(s.bob??0)*K((Math.hypot(Math.min(0,n),l+10)-67)/45)*f;if(o==="ana"){const y=K((n-86)/36)*K((a-1623)/10)*K((1775-a)/97),i=y*K((l+75)/69),m=K((1555-a)/124)*K((Math.hypot(Math.min(0,n),l+10)-45)/47),v=c*Math.sin(a*.068+l*.052);e.setInt16(t+4,Math.round(10*(l*(1-.12*c)+4*p+v*9-9*i)),!0),e.setInt16(t+2,Math.round(10*(a+x+g+22*m+y*14+10*i)),!0),e.setInt16(t,Math.round(10*(n+7*v-9*y+10*m*h)),!0);return}if(o==="mira2"){const y=Math.sin(.052*a+.016*n+.021*l),i=c*f,m=K((n-78)/39)*K((a-1622)/12)*K((1775-a)/105),v=K((l+82)/53)*K((56-l)/62);e.setInt16(t+4,Math.round(10*(l+c*Math.sign(l)*(10+9*y+9*f)+s.part*p+m*11*Math.tanh((l+21)/27))),!0),e.setInt16(t+2,Math.round(10*(a+s.lift*p+x+g+8*i*y+m*(6+16*v))),!0),e.setInt16(t,Math.round(10*(n+.2*g*h+6*p+i*(19+12*y)-m*(4+8*v))),!0);return}const d=(1-(s.width??1))*c;e.setInt16(t+4,Math.round(10*(l*(1-d)+s.part*p)),!0),e.setInt16(t+2,Math.round(10*(a+s.lift*p+x+g)),!0),e.setInt16(t,Math.round(10*(n+.2*g*h+.33*s.lift*p)),!0)}function r1(e,t,o){const r=t?141:117,s=1619,n=o?"#956d48":"#372b2b",a=l=>e.pipe(l.map(([c,h,f])=>[c,h,f-(t?12:0)]),o?1.5:2.2,n,"head",o?"metal":"leather",5);for(const l of[-1,1]){const c=h=>Math.sign(h)*Math.pow(Math.abs(h),o?1:.61);a(Array.from({length:21},(h,f)=>{const p=f*Math.PI/10,x=c(Math.sin(p)),g=c(Math.cos(p));return[r-6*g,s+(o?23:19)*x,l*(36+27*g)]})),a([[r-6,s+6,l*63],[r-14,s+6,l*72],[61,s+3,l*(t?94:76)],[1,s-3,l*(t?102:81)],[-15,s-17,l*(t?103:80)]])}a([[r+6,s+3,-9],[r+8,s+7,0],[r+6,s+3,9]])}function l1(e,t,o){const r=St[t];if(!(!r||!pt(o))){if(t==="ana"&&t1(e),t==="mira2")for(const s of[-1,1]){const n=s*92-10;for(let a=0;a<3;a++){const l=Array.from({length:17},(c,h)=>{const f=h/16,p=f*Math.PI,x=Math.sin(p),g=Math.sin(2.6*p+.47*a+.4*s),d=42+28*f+14*g-13*a-27*f**5;return[1442+18*a+216*f,d,n+s*(23*x+4*a-8*g-17*f),1+10*x,1+9*x]});e.loft(l,a===1?"#49332c":"#3b2924","head","wool",{n:8,caps:!1})}}!o&&r.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),o!=="swim"&&["ruth","eli","alma"].includes(t)&&r1(e,!!r.width,t!=="eli")}}const et=[-1,1],Ee=(e,t,o)=>"#"+[1,3,5].map(r=>{const s=parseInt(e.slice(r,r+2),16),n=parseInt(t.slice(r,r+2),16);return Math.round(s+(n-s)*o).toString(16).padStart(2,"0")}).join("");function yt(e,t,o){o(e[0]);for(let r=1;r<e.length;r++){const s=e[r-1],n=e[r],a=Math.max(1,...n.map((l,c)=>Math.ceil(Math.abs(l-s[c])/t)));for(let l=1;l<=a;l++)o(s.map((c,h)=>c+(n[h]-c)*l/a))}}function i1(e,t,o,[r,,s,,n]){const a=t==="cardigan",l=t==="denim",c=t==="oxford",h=a?"wool":"cloth",f=Ee(r,"#181311",.24),p=l?f:Ee(r,s,.48),x=Ee(r,"#f9f4e8",.13),g=l?Ee(r,s,.77):Ee(r,"#ede7db",.24);function d(u,E,P,j=0,_=h){const U=Math.max(2,...u.map(([,C,R])=>Math.ceil(Math.abs(R-C)/21)));let z;yt(u,16,([C,R,T])=>{const I=[];for(let D=0;D<=U;D++){const q=D/U;I.push(e.front(C,R+(T-R)*q,P+4*j*q*(1-q)))}if(!z||C===u.at(-1)[0]){const D=q=>e.front(C,R+(T-R)*q/U);for(let q=0;q<U;q++)e.patch([I[q],I[q+1],D(q+1),D(q)],E,"waist",_)}if(I.unshift(e.front(C,R,0)),I.push(e.front(C,T,0)),z)for(let D=1;D<I.length;D++)e.patch([z[D-1],I[D-1],I[D],z[D]],E,"waist",_);z=I})}function y(u,E,P=1.4,j=g){for(let _=1;_<u.length;_++){const U=u[_-1],z=u[_],C=z[0]-U[0],R=z[1]-U[1],T=.5*P/Math.hypot(C,R);let I;yt([U,z],15,([D,q])=>{const V=[e.front(D-R*T,q+C*T,E),e.front(D+R*T,q-C*T,E)];I&&e.patch([I[0],I[1],V[1],V[0]],j,"waist",h),I=V})}}function i(u,E,P,j){const _=c?"#e6e2d4":l?"#c3a57f":a?"#503e32":"#755e48";e.oval(e.front(u,E,P),[2.7,j,j],_,"waist",l?"metal":"leather",8)}const m=a?8:c?24:18;if(e.loft([[1413,-11,0,87+n,95+n],[1434,-10,0,80+n,88+n],[1443+m,-10,0,75+n,79+n],[1442+m,-10,0,69+n,73+n]],a?f:p,"body",h,{n:32,caps:!1,warp:([u,E,P],j,_)=>[u,E-Math.min(_,2)*m*.68*Math.max(0,Math.cos(j))**3,P]}),a){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,200+n]],p,"waist","wool",{n:180,caps:!1,warp:([u,E,P],j)=>{const _=1.5*Math.cos(90*j);return[u+_*Math.cos(j),E,P+_*Math.sin(j)]}}),d([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),d([[859,-23,23],[1150,-23,23]],p,7,1.8);for(const u of et){d([[1144,-21*u,12*u],[1235,6*u,42*u],[1385,52*u,94*u],[1431,54*u,88*u]],p,8+.5*u,3);for(const E of[1,9,17])y([[1151,u*(E-13)],[1235,u*(E+10)],[1385,u*(E+58)],[1431,u*(E+58)]],12,2,f),y([[860,E*u],[1145,E*u]],9,2,f);d([[902,53*u,127*u],[919,44*u,141*u],[1029,42*u,126*u]],r,4,2),d([[1004,42*u,131*u],[1033,42*u,126*u]],p,8,2),y([[1033,u*42],[1033,u*126]],10,3,f)}for(let u=897;u<1150;u+=80)i(u,0,12,9);return}const v=t==="overshirt",b=c?1351:1278,A=c?14:19,w=c?1358:l?1328:1340;v?d([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(d([[b-4,-4,4],[1400,-44,44],[1446,-57,57]],c?"#e5dbcc":"#ddd7c7",4),d([[859,-A,A],[b,-A,A]],p,5,1));for(const u of et){if(v){const E=[[859,41],[1100,20],[1284,17],[1441,48]];if(d(E.map(([P,j])=>[P,j*u,(j+24)*u]),p,7,1),y(E.map(([P,j])=>[P,(j+4)*u]),9),u>0)for(const[P,j]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])i(P,j,10,7)}else y([[864,u*(A-4)],[b,u*(A-4)]],7),d([[b-5,0,u*A],[1406,31*u,55*u],[1437,35*u,64*u]],p,7,1);d([[w,74*u,77*u],[w+19,55*u,84*u],[1407,22*u,105*u],[1435,39*u,81*u],[1447,47*u,67*u]],x,10,4),y([[w+7,75*u],[1407,29*u],[1435,44*u]],15),c&&i(w+13,72*u,15,4.5)}const M=v?0:c?7:6;for(let u=0;u<M;u++)i(887+u*(b-894)/(M-1),0,8,c?5:7);const S=o?131:143,k=v?48:37,F=(S+k)*.5;for(const u of et){if(c&&u<0)continue;const E=c?1172:l?1163:1136,P=c?1282:l?1292:1270,j=l?22:10;if(d([[E,u*(F-8),u*(F+8)],[E+j,u*k,u*S],[P,u*k,u*S]],c?r:x,5,1),y([[P,u*(k+4)],[E+j+2,u*(k+4)],[E+5,u*F],[E+j+2,u*(S-4)],[P,u*(S-4)]],7),c)y([[P-12,39*u],[P-12,(S-2)*u]],7),y([[P,37*u],[P,S*u]],7,2,f);else{const _=l?23:8;if(d([[P-42,u*(F-4),u*(F+4)],[P-42+_,(k-3)*u,(S+3)*u],[P+5,(k-3)*u,(S+3)*u]],p,9,2),y([[P-38+_,k*u],[P-38,F*u],[P-38+_,S*u]],12),i(P-23,u*F,13,6),l)for(const U of[0,5])y([[1304+U,20*u],[1346+U,153*u]],3),y([[902,u*(56+U)],[1084,u*(49+U)],[1174,u*(59+U)]],3)}}if(l){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,201+n]],p,"waist","cloth",{n:44,caps:!1});for(const u of[863,895])y([[u,-155],[u,155]],8)}}function Z(e,t,o,r=5,s=0,n="cloth"){const a=Math.max(s?2:1,...t.map(([,h,f])=>Math.ceil(Math.abs(f-h)/21)));function l([h,f,p]){return Array.from({length:a+1},(x,g)=>{const d=g/a;return e.front(h,Math.min(f,p)+Math.abs(p-f)*d,r+4*d*(1-d)*s)})}let c=l(t[0]);for(let h=1;h<t.length;h++){const f=t[h-1],p=t[h],x=Math.ceil((p[0]-f[0])/18);for(let g=1;g<=x;g++){const d=l(f.map((i,m)=>i+(p[m]-i)*g/x)),y=d[0][1]<=920?"waist":"body";for(let i=0;i<a;i++)e.patch([c[i],d[i],d[i+1],c[i+1]],o,y,n);if(s){const i=([,m,v])=>e.front(m,v);e.patch([d[0],c[0],i(c[0]),i(d[0])],o,y,n),e.patch([c[a],d[a],i(d[a]),i(c[a])],o,y,n)}c=d}}}function Ue(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function c1(e,t,o,[r,,s,,n]){const a=t==="trench",l=t==="parka",c=t==="blouson",h=t==="raincoat";if(!a&&!l&&!c&&!h)return;const f=a?728:l?797:c?887:772,p=Ue(r,.59),x=Ue(r,.84),g=Ue(r,1.095),d=c?"#b09266":"#85877d",y=(v,b,A=10,w=7,M=d)=>e.oval(e.front(v,b,A),[3.3,w,w],M,v<920?"waist":"body",a?"leather":"metal",8);function i(v,b,A,w,M,S,k){const F=u=>[u,A-w/2,A+w/2];Z(e,[F(v),...v<920&&b>920?[F(920)]:[],F(b)],M,S,0,k)}for(const v of[-1,1]){const b=S=>S.map(([k,F,u])=>[k,v*F,v*u]),A=c?950:920,w=c?1061:1038,M=o?116:137;Z(e,b([[A,68,90],[w,M-10,M+12]]),p,5),Z(e,b([[A,74,91],[w,M-4,M+13]]),g,8,2),(h||l)&&Z(e,b([[1281,M+14,M+17],[1366,113,116],[1420,74,77]]),x,4)}if(a){i(f+5,1174,63,4,p,4);for(const w of[-1,1]){for(const S of[862,976,1090,1204])y(S,w*(S>1140?57:49),7,10,"#493128");const M=S=>S.map(([k,F,u])=>[k,w*F,w*u]);Z(e,M([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),g,12,6),Z(e,M([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),x,10,4)}const v=o?"#6f3242":"#334354";Z(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],v,6,4,"wool"),Z(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],Ue(v,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],v,"body","wool",{n:22,warp:([w,M,S],k)=>[w,M-13*Math.cos(k),S]});const b=[1012,1034,1051].map(w=>{const M=(w-984)/68;return[w,2*M,0,136+n+M*(o?-17:2),(o?169:191)+n+M*(o?-18:-12)]});e.loft(b,x,"body","cloth",{n:36,caps:!1});const A=(w,M,S,k,F,u)=>{const E=[[-S,-M],[-S,M],[S,M],[S,-M],[-S,-M]];e.pipe(E.map(([P,j])=>e.front(1032+P,w+j,16)),F,k,"body",u,6)};A(-12,26,18,"#725437",3.7,"metal"),A(43,4,19,"#835a40",3,"leather");return}if(l||h){const v=l?17:0,b=([w,M,S],k)=>[w,M-21*Math.cos(k)**2+6*Math.sin(k*3),S],A=[[1226,-124,0,35+v,52],[1261,-130,0,48+v,97],[1328,-119,0,63+v,121],[1385,-99,0,72+v,130],[1421,-82,0,66+v,114]];if(e.loft(A,r,"body","cloth",{n:24,warp:b}),e.loft([A.at(-1),[1436,-83,0,64+v,107],[1440,-78,0,40,70]],x,"body","cloth",{n:24,warp:b}),e.loft([[1396,-6,0,112+n,123],[1425,-6,0,101+n,109],[1460,-6,0,79+n,87]],r,"body","cloth",{n:24,warp:([w,M,S],k)=>[w,M-15*Math.cos(k),S]}),h){i(f+7,1430,3,42,g,6),i(f+7,1427,25,3,p,7);for(const w of[841,988,1135,1282,1402])y(w,3);for(const w of[-1,1]){const M=o?135:151;Z(e,[[1253,w*32,w*42],[1262,w*30,w*M],[1271,w*30,w*M]],x,5),Z(e,[[1260,w*31,w*41],[1269,w*31,w*M],[1295,w*31,w*M]],g,8,2)}return}for(const w of[-1,1]){const M=[[1405,67],[1379,72],[1328,61],[1285+w*7,70]];e.pipe(M.map(([S,k])=>e.front(S,k*w,13)),3.3,s,"body","cloth",6),y(1405,67*w,13,6),e.pipe([[1281+w*7,70],[1297+w*7,68]].map(([S,k])=>e.front(S,k*w,14)),4,d,"body","metal",6)}}else{const v=[920,-7,0,140+n,198+n];e.loft([[887,-7,0,144+n,205+n],v],s,"waist","wool",{n:40,caps:!1}),e.loft([v,[943,-5,0,140+n,(o?188:193)+n]],s,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),Z(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(const b of[-1,1])Z(e,[[1270,b*16,b*23],[1348,b*40,b*104],[1415,b*55,b*87]],x,11,6,"leather"),Z(e,[[1246,0,b*7],[1355,b*47,b*52],[1420,b*54,b*59]],d,13,0,"metal");Z(e,[[1199,-132,-54],[1210,-132,-54]],p,5),Z(e,[[1202,-129,-56],[1206,-129,-56]],d,7,0,"metal")}const m=l?1380:1249;i(f+5,m,0,18,p,7),i(f+6,m,0,5,d,9,"metal"),e.pipe([e.front(m,0,12),e.front(m-9,3,18),e.front(m-32,7,16)],4,d,"body","metal",6)}const f1=12,p1=f1+4,d1={social:4+2*p1},h1=`
struct Ball {
  p:vec4f,  // centre xy, radius, mass
  v:vec4f,  // velocity xy, restitution, seconds left
}
struct Strike { ball:Ball, point:vec2f, impulse:vec2f }
const TORSO_RADIUS=.14;
const BALL_GRAVITY=9.81;

fn launchBall(kind:u32,shoulder:vec2f,speed:f32)->Ball{
  if((kind!=1u && kind!=2u) || speed<=0.){return Ball();}
  // Volleyball and tennis ball. The restitution values are model parameters.
  let props=select(vec3f(.105,.270,.55),vec3f(.0335,.057,.70),kind==2u);
  // Aim once at the upper chest. Equal launch and impact heights on an
  // upright, stationary torso. Subsequent motion can take it out of the way.
  let t=min(1.6/speed,.45);
  let start=shoulder+vec2f(t*speed+TORSO_RADIUS+props.x,-.125);
  return Ball(vec4f(start,props.xy),vec4f(-speed,.5*BALL_GRAVITY*t,props.z,3.));
}

// Mob maps an impulse and its clockwise moment at the hip to a change
// in hip velocity and trunk angular speed. A high hit has a longer arm.
fn ballStep(b:Ball,hip:vec2f,shoulder:vec2f,vHip:vec2f,vShoulder:vec2f,
            mob:mat3x3f,groundY:f32,h:f32)->Strike{
  var hit:Strike;
  if(b.v.w<=0.){return hit;}
  var p=b.p.xy;
  var v=b.v.xy;
  let radius=b.p.z;
  let reach=TORSO_RADIUS+radius;
  // Subdivide fast shots so they cannot pass through the capsule axis
  // between samples. Predict each end of the trunk over this short tick.
  let travel=h*max(length(v-vHip),length(v-vShoulder));
  let steps=u32(clamp(ceil(travel/(.5*reach)),1.,16.));
  let dt=h/f32(steps);
  for(var i=1u;i<=steps;i++){
    let t=dt*f32(i);
    p+=dt*(v-vec2f(0.,.5*BALL_GRAVITY*dt));
    v.y-=BALL_GRAVITY*dt;
    let root=hip+t*vHip;
    let axis=shoulder+t*vShoulder-root;
    let u=clamp(dot(p-root,axis)/max(dot(axis,axis),1e-9),0.,1.);
    let centre=root+u*axis;
    let gap=p-centre;
    let d=length(gap);
    if(d<reach){
      let n=select(vec2f(1.,0.),gap/max(d,1e-7),d>1e-7);
      p=centre+n*reach;
      // Rotation about the axis point adds only tangential velocity.
      // Resolve an approaching pair once and give the person the reaction.
      let vn=dot(v-mix(vHip,vShoulder,u),n);
      if(vn<0. && all(hit.impulse==vec2f(0.))){
        hit.point=centre+n*TORSO_RADIUS;
        let lever=hit.point-hip;
        let jac=vec3f(n,lever.y*n.x-lever.x*n.y);
        let invMass=dot(jac,mob*jac);
        hit.impulse=n*((1.+b.v.z)*vn/(1./b.p.w+invMass));
        v-=hit.impulse/b.p.w;
      }
    }
    if(p.y<groundY+radius){
      p.y=groundY+radius;
      if(v.y<0.){v.y=select(0.,-b.v.z*v.y,-v.y>2.*BALL_GRAVITY*dt);}
    }
  }
  hit.ball=Ball(vec4f(p,b.p.zw),vec4f(v,b.v.z,max(0.,b.v.w-h)));
  return hit;
}
`,u1=`
struct Garment {
  hem:vec4f,    // right and left thigh, forward, relative to pelvis
  bag:vec4f,    // forward and lateral, hanging from the shoulder strap
  pack:vec4f,   // same axes, firmer mount
  cape:vec4f,   // trailing and lateral angles, pinned at the collar
}
fn followFabric(s:vec4f,dv:vec2f,rest:vec2f,k:f32,d:f32,h:f32)->vec4f{
  // Backward Euler on a unit-mass spring. dv includes collision impulses.
  let v=(s.zw-dv+h*k*(rest-s.xy))/(1.+h*(d+h*k));
  return vec4f(s.xy+h*v,v);
}
fn dressStep(old:Garment,pelvic:vec2f,shoulder:vec2f,thigh:vec2f,speed:f32,h:f32)->Garment{
  var g:Garment;
  // Thigh contact limits lag. Kill just the outward relative velocity at
  // the displacement stop. The hem is free to swing between these limits.
  let hem=followFabric(old.hem,pelvic.xx,thigh,235.,16.,h);
  let delta=hem.xy-thigh;
  let free=abs(delta)<=vec2f(.045);
  g.hem=vec4f(thigh+clamp(delta,vec2f(-.045),vec2f(.045)),select(vec2f(0),hem.zw,free));
  g.bag=followFabric(old.bag,mix(pelvic,shoulder,.36),vec2f(0),87.,6.5,h);
  g.pack=followFabric(old.pack,mix(pelvic,shoulder,.65),vec2f(0),760.,29.,h);
  // Air drag tilts the hanging panel. Shoulder acceleration is projected
  // onto its tangent. A forward shoulder impulse trails the lower edge.
  let trail=atan(.16*speed*abs(speed));
  let tangent=vec2f(-cos(old.cape.x),1.)*shoulder/.48;
  g.cape=followFabric(old.cape,tangent,vec2f(trail,0),23.,5.,h);
  return g;
}
`,Le=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}];[...Le.map(e=>e.id)];const m1=[.019,.009,...Le.map(e=>e.fat)],xt={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},wt=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",v1=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${wt(xt.muscle)};
const FAT=${wt(xt.fat)};
const SITE_DEPTH=array<f32,7>(${m1});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,b1=v1+`
struct Coeff { mass:vec4f, stiffness:vec4f, resistance:vec4f, rest:vec4f }
fn layerCoeff(p:Material,depth:f32,span:f32,activation:f32)->Coeff{
  let g=p.shear*(1.+activation*p.stiffening);
  // Distributed axial mode about the midpoint gives inertia m L²/12.
  // For small strain in a nearly incompressible isotropic matrix E ≈ 3G.
  let m=p.density*depth*vec4f(1,1,1,span*span/12.);
  let k=g*vec4f(1./depth,1./depth,1./depth,3.*depth);
  let loss=2.*p.loss*sqrt(m*k);
  return Coeff(m,k,loss,vec4f(0,0,0,log(1.-activation*p.shortening)));
}
// Approximate recruitment of connective tissue as the superficial layer
// shears across deeper muscle. Increase tangent stiffness and dissipation
// in the coupled solve, leaving fibre shortening and small motions alone.
fn supportedFat(old:Column,m:Material,depth:f32,span:f32,tone:f32)->Coeff{
  var c=layerCoeff(m,depth,span,0.);
  let strain=length(old.outer.displacement.xyz-old.inner.displacement.xyz)/depth;
  let engaged=tone*(smoothstep(.15,.8,strain)+.15);
  c.stiffness*=vec4f(vec3f(1.+3.*engaged),1.);
  c.resistance*=vec4f(vec3f(1.+3.5*engaged),1.);
  return c;
}
fn stepColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32)->Column{
  return supportedColumn(old,inside,outside,deltaV,h,0.);
}
fn supportedColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32,support:f32)->Column{
  // Backward Euler on two coupled masses. The interface spring and
  // dashpot act equally and oppositely. Each vector component solves
  // its own symmetric 2x2 system. No position clamp or prescribed lag.
  let x=old.inner.displacement;let y=old.outer.displacement;
  let dv=vec4f(deltaV,0.);
  let coupling=h*(outside.resistance+h*outside.stiffness);
  let a=inside.mass+h*(inside.resistance+h*inside.stiffness)+coupling;
  // Independent elastic support to the moving rib cage. The band
  // resists vertical travel more than sideways travel. No change to
  // unloaded form, tissue mass, or the muscle's axial mode.
  let band=outside.mass*support*vec4f(550.,960.,480.,0.);
  let damping=1.5*sqrt(band*outside.mass);
  let d=outside.mass+coupling+h*(damping+h*band);
  let reaction=h*outside.stiffness*(y-x-outside.rest);
  let r=inside.mass*(old.inner.velocity-dv)-h*inside.stiffness*(x-inside.rest)+reaction;
  let s=outside.mass*(old.outer.velocity-dv)-reaction-h*band*y;
  let det=a*d-coupling*coupling;
  let u=(d*r+coupling*s)/det;
  let v=(a*s+coupling*r)/det;
  return Column(Layer(x+h*u,u),Layer(y+h*v,v));
}
`,dt=.09353,At=dt-.0772,y1=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],gt=e=>y1.map(t=>"vec3f("+t[e]+")").join(","),x1=e=>`
const WIDTH=${dt};
const SPREAD=${At};
struct Side {
  roll:vec4f,    // leg angle, angular speed, sine, cosine minus one
  support:vec4f, // left and right N, transverse N, local pressure shift m
  activation:vec4f,  // right medius, longus, left medius, longus
  pulls:vec4f,   // tendon tension N
  effort:vec4f,  // muscle moment, hip acceleration, positive work, feedback
  history:array<f32,${e}>,
}
fn rollPair(p:vec2f,r:vec4f)->vec2f{
  return p+p*r.w+vec2f(-p.y,p.x)*r.z;
}
const atFemur=array<vec3f,2>(${gt("femur")});
const atPelvis=array<vec3f,2>(${gt("pelvis")});
// Project onto the frontal DOF, holding the sagittal angles at reference.
// Each line pulls the femur towards the pelvis. The reverse reaction
// loads the other side of the closed chain. arm = -d(length)/d(angle).
fn sideRoute(i:u32,r:vec4f)->vec4f{
  let j=i%2u;let signZ=select(1.,-1.,i>=2u);
  let f=atFemur[j];let p=atPelvis[j];
  let a=rollPair(vec2f(f.y,signZ*(f.z-WIDTH-SPREAD*f.y/.88)),r);
  let b=vec2f(p.y,signZ*(p.z-WIDTH));
  let len=length(vec3f(p.x-f.x,b-a));
  let arm=(a.x*b.y-a.y*b.x)/len;
  return vec4f(arm,len,a);
}
`,w1=`
// r = vertical distances from ankle to shank COM, thigh COM and hip
// before lateral rotation. The last component is trunk COM above hip.
struct Radii { r:vec4f, dr:vec4f }
fn radii(q:vec4f,w:vec4f)->Radii{
  let l=rot(q.y,KNEE);
  let u=rot(q.z,FEMUR);
  let t=rot(q.w,vec2f(0.,tc));
  let a=-w.y*l.x;let b=-w.z*u.x;
  return Radii(vec4f(SC*l.y,l.y+HC*u.y,l.y+u.y,t.y),
    vec4f(SC*a,a+HC*b,a+b,-w.w*t.x));
}
fn zRates(a:Radii,r:vec4f)->vec3f{
  return a.dr.xyz*r.z+a.r.xyz*(r.y*(1.+r.w));
}
fn correctionY(a:Radii,r:vec4f)->vec3f{
  return a.dr.xyz*r.w-a.r.xyz*(r.y*r.z);
}
fn sideStep(prev:Side,priorFrame:Radii,to:Radii,baseAcc:f32,cmd:Command,load:vec3f,slot:u32)->Side{
  let m=vec3f(MS,MH,MT);
  let r=prev.roll;
  var s=prev;
  let first=dot(m,priorFrame.r.xyz);
  // Proprioception changes delayed excitation only. The efferent bias
  // activates one abductor and the contralateral adductor.
  let desired=-(G*first*r.z+305.*r.x+225.*r.y);
  let feedback=select(prev.effort.w,prev.history[slot],cmd.reflex==1u);
  s.history[slot]=desired;
  let bias=feedback+cmd.shift*21.;
  var torque=0.;
  for(var i=0u;i<4u;i++){
    let path=sideRoute(i,r);
    let restPath=sideRoute(i,vec4f(0));
    let arm=path.x;let speed=-arm*r.y;
    let limit=select(1400.,850.,i%2u==1u);
    let recruit=clamp(.5*bias*sign(arm)/(max(abs(arm),.01)*limit),0.,1.)*cmd.drive;
    let prior=prev.activation[i];
    let rate=.5+1.5*prior;
    let tau=select(.045/rate,.028*rate,recruit>prior);
    let act=mix(prior,recruit,1.-exp(-H/tau));
    let strain=(path.y/restPath.y-1.)/.28;
    let force=act*limit*max(0.,1.-strain*strain)*clamp(1.+speed/(1.8*restPath.y),.12,1.48);
    let passive=max(0.,10000.*(path.y-restPath.y)+1700.*speed);
    s.activation[i]=act;s.pulls[i]=force+passive;
    s.effort.z+=H*max(0.,-force*speed);
    torque+=arm*s.pulls[i];
  }
  // d(I omega)/dt includes gravity and the motion of the ankle and
  // upper mass. Only the two leg segments rotate about the anterior axis.
  let spin=.43*MASS_SCALE;
  let inertia=dot(m,priorFrame.r.xyz*priorFrame.r.xyz)+spin;
  let nextI=dot(m,to.r.xyz*to.r.xyz)+spin;
  let trunkAcc=(to.dr.w-priorFrame.dr.w)/H;
  let moment=torque+r.z*((G+baseAcc)*first+MT*priorFrame.r.z*trunkAcc);
  let omega=(r.y*inertia+H*moment)/nextI;
  let angle=r.x+H*omega;
  let trig=rot(angle,vec2f(0,1));
  s.roll=vec4f(angle,omega,trig.x,trig.y-1.);
  let acc=(zRates(to,s.roll)-zRates(priorFrame,r))/H;
  let normal=load.x+load.y+dot(m,correctionY(to,s.roll)-correctionY(priorFrame,r))/H;
  let shear=dot(m,acc);
  // Sum moments on the upright pelvis and torso. Ground shear acts
  // below each free ankle, so each sole's resultant must shift locally.
  let diff=(-torque-MT*priorFrame.r.w*acc.z)/WIDTH;
  let offset=-FLOOR*shear/max(normal,1.);
  s.support=vec4f(.5*(normal-diff),.5*(normal+diff),shear,offset);
  s.effort=vec4f(torque,acc.z,s.effort.z,feedback);
  return s;
}
`,ke=12,g1=[-.00554,.42722],Pe=[-.055,.16],M1=.044,ht=.082,ze=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function z1({from:e,to:t,via:o,wrap:r}){const s=Math.abs(r),n=Math.sign(r),a=o??t,l=([x,g],d)=>{const y=Math.hypot(x,g);if(!(s>0&&y>s))throw RangeError("Attachment inside joint guide");const i=Math.atan2(g,x)+d*Math.acos(s/y);return[s*Math.cos(i),s*Math.sin(i),i]},c=l(e,n),h=l(a,-n),f=n*(h[2]-c[2]),p=Math.atan2(Math.sin(f),Math.cos(f));return{a:c.slice(0,2),b:h.slice(0,2),sweep:p}}const Mt=ze.map(z1),Be=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",k1=b1+h1+u1+x1(ke)+`
struct Body {
  ankle: vec4f,       // xy position, zw velocity
  angle: vec4f,       // foot, leg, trunk, integrated ticks
  rate: vec4f,        // angular velocities, failed support
  excitation: vec4f,
  activation: vec4f,
  tension: vec4f,
  lengths: vec4f,
  speeds: vec4f,
  load: vec4f,        // heel N, toe N, friction N, CoP relative to ankle
  sense: vec4f,       // relative COM x, rate, support fraction, positive work J
  motor: vec4f,       // actual ankle and hip moments on proximal link, requested moments
  posture: vec4f,     // hip xy, shoulder xy
  knee:vec4f,       // absolute thigh angle, angular rate, knee xy
  kDrive:vec4f,     // extensor/flexor excitation then activation
  kForce:vec4f,     // extensor/flexor tension then path lengths
  kStatus:vec4f,    // length rates, muscle moment, demand
  patella:vec4f,    // world xy of apex, unit vector towards superior pole
  delayedKnee:array<vec2f,${ke}>,
  afferent: array<vec4f,${ke}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${Le.length}>,
  side:Side,
  ball:Ball,
  locomotion:vec4f, // signed leg, phase, speed, stride Hz
  arms:vec4f,      // shoulder and elbow angles and rates
  supportPoint:vec4f,
  guard:vec4f,     // delayed touch, protective recruitment, stride phase, cadence ratio
  cloth:Garment,
  spine:vec4f,      // pelvis and rib yaw, pelvic obliquity, cervical pitch
  spineRate:vec4f,
}
fn cw(r:vec2f)->vec2f{return vec2f(r.y,-r.x);}
// One orthogonal rotation for both endpoints. Native WGSL sin and cos
// can have independent errors large enough to create false path excursion.
// Half-angle polynomials cover the model's joint range, then double.
fn rot(q:f32,r:vec2f)->vec2f{
  let a=.5*q; let x=a*a;
  let s=a*(1.+x*(-1./6.+x*(1./120.+x*(-1./5040.+x/362880.))));
  let c=1.+x*(-.5+x*(1./24.+x*(-1./720.+x*(1./40320.-x/3628800.))));
  return (c*c-s*s)*r+(2.*s*c)*cw(r);
}
const LEG=.88;
const SHOULDER=.55;
const FLOOR=${ht};
const SOLE=vec2f(${Pe});
// Metatarsophalangeal axis in the ankle frame. Extension is toe-up.
const MTP=vec2f(.100,-.060);
fn toePoint(p:vec2f,extension:f32)->vec2f{return MTP+rot(-extension,p-MTP);}
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${g1});
const FEMUR=vec2f(0.,LEG)-KNEE;
const APEX=vec2f(.0336664,.3954484);
const LIGAMENT=.0177;
fn segmentAngle(s:Body)->vec4f{return vec4f(s.angle.xy,s.knee.x,s.angle.z);}
// For spatial AVBD, use the actual moving joint centres. Coordinates
// in the mesh are already pitched in XY. Complete Rx(roll) about the
// correct centre, keeping the torso common to both sides.
fn spatialAngle(s:Body,y:f32,leg:f32,trunk:f32)->f32{
  let bend=smoothstep(-.05,.05,y-s.knee.w);
  return mix(mix(s.side.effort.y,mix(s.side.roll.w,s.side.roll.z,bend),leg),s.side.roll.y,trunk);
}
fn spatialPoint(s:Body,p:vec3f,leg:f32,trunk:f32)->vec3f{
  let side=s.locomotion.x;
  let a=s.side.effort;
  let r=s.side.roll;
  let upper=vec2f(s.posture.y,r.x)+rot(-r.y,vec2f(p.y-s.posture.y,p.z));
  let local=p.z-side*(WIDTH-SPREAD);
  let foot=vec2f(s.ankle.y,a.x)+rot(-a.y,vec2f(p.y-s.ankle.y,local));
  let condyle=vec2f(s.knee.w,a.z);
  let lower=condyle+rot(-spatialAngle(s,p.y,1.,0.),vec2f(p.y-s.knee.w,local));
  return vec3f(p.x,mix(mix(foot,lower,leg),upper,trunk));
}
// For a spatial standing island, the pitch transform has already
// placed the vertex in XY. Roll each remaining lever about its own
// joint in YZ. Return the roll as well for normals and splat frames.
fn armRoll(s:Body,p:vec2f,fore:f32)->vec3f{
  let a=s.spineRate;
  let span=.184*s.locomotion.x;
  let root=vec2f(s.posture.y,s.side.roll.x);
  let shoulder=root+rot(-s.side.roll.y,vec2f(a.x,span));
  let local=p-vec2f(root.x+a.x,span);
  let upper=shoulder+rot(-a.z,local);
  let elbow=shoulder+rot(-a.z,vec2f(a.y,0.));
  let lower=elbow+rot(-a.w,local-vec2f(a.y,0.));
  return mix(vec3f(upper,a.z),vec3f(lower,a.w),fore);
}
// Register both ankles to the parallel stance before the frontal rotation.
// Feet stay fixed. The torso translates with the hips. Blend only on skin.
fn sidePoint(s:Body,p:vec3f,leg:f32,trunk:f32)->vec3f{
  let h=p.y-s.ankle.y;
  let height=s.posture.y-s.ankle.y;
  let side=sign(p.z);
  let z=p.z+SPREAD*side*clamp(1.-h/max(height,.1),0.,1.);
  let rel=vec2f(h,z-side*WIDTH);
  let delta=leg*(rollPair(rel,s.side.roll)-rel);
  let upper=height*s.side.roll.wz;
  return vec3f(p.x,mix(vec2f(p.y,z)+delta,p.yz+upper,trunk));
}
fn sideNormal(s:Body,n:vec3f,leg:f32,trunk:f32)->vec3f{
  return vec3f(n.x,mix(n.yz,rollPair(n.yz,s.side.roll),leg*(1.-trunk)));
}
fn boundPoint(s:Body,p:vec3f,leg:f32,trunk:f32)->vec3f{
  if(s.locomotion.w< -1.5){return spatialPoint(s,p,leg,trunk);}
  return sidePoint(s,p,leg,trunk);
}
fn hipAttachment(s:Body,i:u32,proximal:bool)->vec3f{
  let j=i%2u;
  let p=select(atFemur[j],atPelvis[j],proximal);
  let xy=s.posture.xy+rot(select(s.knee.x,s.angle.z,proximal),p.xy);
  return boundPoint(s,vec3f(xy,select(p.z,-p.z,i>=2u)),1.,select(0.,1.,proximal));
}
fn jointPair(i:u32,q:vec4f)->vec2f{
  if(i<2u){return q.xy;}
  if(i<4u){return q.zw;}
  return q.yz;
}
fn jointOrigin(i:u32,s:Body)->vec2f{
  if(i<2u){return s.ankle.xy;}
  if(i<4u){return s.posture.xy;}
  return s.knee.zw;
}
fn muscleActivity(s:Body,i:u32)->f32{
  if(i<4u){return s.activation[i];}
  return s.kDrive[i-2u];
}
fn muscleLength(s:Body,i:u32)->f32{
  if(i<4u){return s.lengths[i];}
  return s.kForce[i-2u];
}
const ends=${Be(ze.map(e=>[...e.from,...e.to]))};
const guides=${Be(ze.map((e,t)=>[...e.via??e.to,e.wrap,Mt[t].sweep]))};
const touch=${Be(Mt.map(e=>[...e.a,...e.b]))};
const lateral=${Be(ze.map(e=>[...e.lateral,0]))};
struct Route { a:vec2f, b:vec2f, c:vec2f, d:vec2f, e:vec2f, arc:f32, len:f32, arm:f32, planar:f32, span:f32, z:vec3f, centre:vec2f }
fn route(i:u32,distal:f32,proximal:f32)->Route{
  let p=ends[i]; let g=guides[i]; let t=touch[i];
  let a=rot(distal,p.xy);let d=rot(proximal,g.xy);let e=rot(proximal,p.zw);
  var centre=vec2f(0);
  var arc=max(0.,g.w-sign(g.z)*(proximal-distal))*sign(g.z);
  var b=rot(distal,t.xy);var c=rot(proximal,t.zw);
  if(i==4u){
    // The trochlear guide rides on the femur. Its centre is offset from
    // the joint, so the distal tangent and leverage change with flexion.
    centre=rot(proximal,vec2f(${ze[4].centre}));
    let x=a-centre;let y=d-centre;let r=g.z;
    let nx=dot(x,x);let ny=dot(y,y);
    let v=(r*x-sqrt(nx-r*r)*cw(x))*(r/nx);
    let u=(r*y+sqrt(ny-r*r)*cw(y))*(r/ny);
    b=centre+v;c=centre+u;
    arc=max(0.,atan2(dot(v,cw(u)),dot(v,u)));
  }
  if(arc==0.){b=a;c=a;}
  let z=lateral[i].xyz;
  let planar=distance(a,b)+abs(arc*g.z)+distance(c,d);
  let span=length(vec2f(planar,z.y-z.x));
  let len=span+length(vec3f(e-d,z.z-z.y));
  // Take moments on the distal bone. The eccentric guide also loads the
  // proximal segment, so its proximal tangent alone gives the wrong arm.
  let start=select(b,d,arc==0.);
  let arm=dot(cw(a),normalize(a-start))*planar/span;
  return Route(a,b,c,d,e,arc,len,arm,planar,span,z,centre);
}
fn restLength(i:u32)->f32{
  let pair=jointPair(i,vec4f(0.,SHANK,THIGH,REST));
  return route(i,pair.x,pair.y).len;
}
fn pathDepth(path:Route,f:f32)->f32{
  let u=f*path.len;
  if(u<=path.span){return mix(path.z.x,path.z.y,u/path.span);}
  return mix(path.z.y,path.z.z,(u-path.span)/(path.len-path.span));
}
fn pathPoint(path:Route,f:f32)->vec2f{
  let u=f*path.len;
  if(u>=path.span){
    if(path.len==path.span){return path.d;}
    return mix(path.d,path.e,(u-path.span)/(path.len-path.span));
  }
  let s=u*path.planar/path.span;let ab=distance(path.a,path.b);
  if(s<ab){return mix(path.a,path.b,s/ab);}
  let bc=abs(path.arc)*length(path.b-path.centre);
  if(s<ab+bc){return path.centre+rot(-path.arc*(s-ab)/bc,path.b-path.centre);}
  let cd=distance(path.c,path.d);
  return mix(path.c,path.d,clamp((s-ab-bc)/cd,0.,1.));
}
fn capFrame(r:Route)->vec4f{
  // Massless patella. The distal pole is a fixed length from the
  // tuberosity. Its long axis follows the line across the guide.
  let tip=pathPoint(r,LIGAMENT/r.len);
  let top=pathPoint(r,(LIGAMENT+.04029)/r.len);
  return vec4f(tip,normalize(top-tip));
}
fn capRotate(axis:vec2f,v:vec2f)->vec2f{return v.x*cw(axis)+v.y*axis;}
`,tt=e=>"array<f32,6>("+ze.map(t=>t[e]+".0").join(",")+")";function S1(e,t){const o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([r])=>"var<private> "+r+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([r,s])=>r+"="+s+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${d1.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([r,s])=>"const "+r+"="+s+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function A1(e,t=!1){return k1+`
const H=1./240.;
const AFFERENT_TICKS=${ke}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${S1(e,t)}
const CAP=${tt("peak")};
const K=${tt("k")};
const D=${tt("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32, solvedArm:f32":""} }
${w1}
@group(0) @binding(0) var<storage,read_write> state:array<Body>;
@group(0) @binding(1) var<storage,read> input:array<Command>;
struct Motion { v:vec2f, w:vec4f }
struct Mass { bx:vec4f, by:vec4f, inv:mat4x4f }
fn inverse(a:mat3x3f)->mat3x3f{
  let c=cross(a[1],a[2]);
  return transpose(mat3x3f(c,cross(a[2],a[0]),cross(a[0],a[1])))*(1./dot(a[0],c));
}
fn mobility(rf:vec2f,rs:vec2f,rh:vec2f,rt:vec2f)->Mass{
  // Eliminate ankle translation and then the last row of the angular
  // inertia. The resulting operator also supplies the contact Jacobian.
  let F=MF*cw(rf);let S=WS*cw(rs);let Hh=WH*cw(rh);let T=MT*cw(rt);
  let bx=vec4f(F.x,S.x,Hh.x,T.x);let by=vec4f(F.y,S.y,Hh.y,T.y);
  let sh=WH*dot(rs,rh);
  let a=mat3x3f(vec3f(.013*MASS_SCALE+MF*dot(rf,rf),0,0),
    vec3f(0,.12*MASS_SCALE+(MS*SC*SC+MH+MT)*dot(rs,rs),sh),
    vec3f(0,sh,.31*MASS_SCALE+(MH*HC*HC+MT)*dot(rh,rh)));
  let reduced=a-mat3x3f(bx.xyz*bx.x+by.xyz*by.x,bx.xyz*bx.y+by.xyz*by.y,bx.xyz*bx.z+by.xyz*by.z)*(1./MASS);
  let m=inverse(reduced);
  let col=vec3f(0.,MT*dot(rs,rt),MT*dot(rh,rt))-(bx.w*bx.xyz+by.w*by.xyz)/MASS;
  let v=m*col;
  let invD=1./(3.15*MASS_SCALE+MT*dot(rt,rt)-(bx.w*bx.w+by.w*by.w)/MASS-dot(col,v));
  let u=vec4f(-v,1.)*invD;
  return Mass(bx,by,mat4x4f(vec4f(m[0],0.)-u*v.x,vec4f(m[1],0.)-u*v.y,vec4f(m[2],0.)-u*v.z,u));
}
fn response(m:Mass,p:vec2f,j:vec4f)->Motion{
  let w=m.inv*(j-(m.bx*p.x+m.by*p.y)/MASS);
  return Motion((p-vec2f(dot(m.bx,w),dot(m.by,w)))/MASS,w);
}
fn apply(v:Motion,d:Motion,s:f32)->Motion{return Motion(v.v+s*d.v,v.w+s*d.w);}
fn contactSpeeds(v:Motion,x:vec2f,y:f32)->vec3f{
  return vec3f(v.v.y-x*v.w.x,v.v.x+y*v.w.x);
}
// Project the articulated velocity response to the torso at the hip.
// Remove the constraints of the existing sole when in flat sticking
// contact (Schur complement). During release use the free response.
fn torsoSpeed(d:Motion,shin:vec2f,thigh:vec2f)->vec3f{
  return vec3f(d.v+cw(shin)*d.w.y+cw(thigh)*d.w.z,d.w.w);
}
fn torsoMobility(m:Mass,shin:vec2f,thigh:vec2f)->mat3x3f{
  let dx=response(m,vec2f(1,0),vec4f(0,shin.y,thigh.y,0));
  let dy=response(m,vec2f(0,1),vec4f(0,-shin.x,-thigh.x,0));
  let dw=response(m,vec2f(0),vec4f(0,0,0,1));
  return mat3x3f(torsoSpeed(dx,shin,thigh),torsoSpeed(dy,shin,thigh),torsoSpeed(dw,shin,thigh));
}
fn neutral()->Body{
  var s:Body;
  s.ankle.y=FLOOR;
  s.angle=vec4f(0,SHANK,REST,0);s.knee.x=THIGH;
  s.sense.z=1;
  let heel=430.*MASS_SCALE;
  s.load=vec4f(heel,MASS*G-heel,0,.033);
  return s;
}
fn tissueBase(s:Body)->vec4f{
  // Velocities of points inside the two segments. The change includes
  // acceleration from contact, pushes and the motion of proximal joints.
  let knee=s.ankle.zw+s.rate.y*cw(rot(s.angle.y,KNEE));
  let thigh=knee+s.knee.y*cw(rot(s.knee.x,vec2f(.036,.201)));
  let calf=s.ankle.zw+s.rate.y*cw(rot(s.angle.y,vec2f(-.023,.204)));
  return vec4f(thigh,calf);
}
fn pelvisRate(s:Body)->vec2f{
  return s.ankle.zw+s.rate.y*cw(rot(s.angle.y,KNEE))+s.knee.y*cw(rot(s.knee.x,FEMUR));
}
const siteCoord=array<vec4f,5>(${Le.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${Le.map(o=>"vec2f("+[o.shear,o.loss]+")")});
fn step(old:Body,cmd:Command,kick:f32,shot:u32)->Body{
  if(old.rate.w>0.){return old;}
  var s=old;
  let q=segmentAngle(old);let w=vec4f(s.rate.xy,s.knee.y,s.rate.z);
  let foot=rot(q.x,vec2f(.044,-.041));let shin=rot(q.y,KNEE);
  let thigh=rot(q.z,FEMUR);let trunk=rot(q.w,vec2f(0,tc));
  let m=mobility(foot,shin,thigh,trunk);
  let x=(WS*shin.x+WH*thigh.x+MT*trunk.x)/MASS;
  let dx=dot(m.bx.yzw,w.yzw)/MASS;
  let x0=(WS*rot(SHANK,KNEE).x+WH*rot(THIGH,FEMUR).x+MT*rot(REST,vec2f(0,tc)).x)/MASS;
  let contact=clamp(s.sense.z,0.,1.);
  // The balance estimate and local stretch inform recruitment only.
  let ankleCmd=-(MASS*G*x+450.*(x-x0)+470.*dx)*contact;
  let hipCmd=-(MT*G*trunk.x+135.*(q.w-q.z-REST+THIGH)+19.*(w.w-w.z));
  let kneeCmd=-(G*(WH*thigh.x+MT*trunk.x)+140.*(q.z-q.y-THIGH+SHANK)+15.*(w.z-w.y));
  var moments=vec3f(0);
  var incoming=vec4f(0);var kneeInput=vec2f(0);
  let slot=u32(s.angle.w)%${ke}u;
  for(var i=0u;i<6u;i++){
    let j=i/2u;
    let pair=jointPair(i,q);let rates=jointPair(i,w);
    let path=route(i,pair.x,pair.y);
    let len=path.len;let arm=path.arm;let rest=restLength(i);
    let speed=arm*(rates.x-rates.y);
    let demand=vec3f(ankleCmd,hipCmd,kneeCmd)[j];
    let recruit=select(0.,clamp(demand*sign(arm)/(max(.01,abs(arm))*CAP[i])+max(0.,0.03*speed/rest),0.,1.),
      arm*sign(guides[i].z)>.01);
    var excitation=0.;
    if(i<4u){
      incoming[i]=recruit;
      excitation=select(s.excitation[i],s.afferent[slot][i],cmd.reflex==1u);
    }else{
      kneeInput[i-4u]=recruit;
      excitation=select(s.kDrive[i-4u],s.delayedKnee[slot][i-4u],cmd.reflex==1u);
    }
    if(s.angle.w==0.){excitation=recruit;}
    let stimulation=select(0.,cmd.amplitude,cmd.stimulus==i+1u);
    let goal=clamp(excitation+stimulation,0.,1.)*cmd.drive;
    let previous=muscleActivity(old,i);
    let recruitment=.5+1.5*previous;
    let tau=select(.045/recruitment,.028*recruitment,goal>previous);
    let act=select(mix(previous,goal,1.-exp(-H/tau)),goal,s.angle.w==0.);
    let strain=(len/rest-1.)/.28;
    let fl=max(0.,1.-strain*strain);
    let fv=clamp(1.+speed/(1.8*rest),.12,1.48);
    let pull=act*CAP[i]*fl*fv;
    let passive=max(0.,K[i]*(len-rest)+D[i]*speed);
    let force=pull+passive;
    moments[j]+=arm*force;
    if(i<4u){
      s.excitation[i]=excitation;s.activation[i]=act;
      s.lengths[i]=len;s.speeds[i]=speed;s.tension[i]=force;
    }else{
      s.kDrive[i-4u]=excitation;s.kDrive[i-2u]=act;
      s.kForce[i-4u]=force;s.kForce[i-2u]=len;
      s.kStatus[i-4u]=speed;
    }
    s.sense.w+=max(0.,-pull*speed)*H;
  }
  if(s.angle.w==0.){
    for(var k=0u;k<${ke}u;k++){
      s.afferent[k]=incoming;s.delayedKnee[k]=kneeInput;
    }
  }
  s.afferent[slot]=incoming;s.delayedKnee[slot]=kneeInput;
  s.motor=vec4f(moments.xy,ankleCmd,hipCmd);
  s.kStatus.z=moments.z;s.kStatus.w=kneeCmd;
  // Passive capsular resistance beyond full extension.
  let capsule=select(0.,max(0.,1200.*(q.z-q.y)+25.*(w.z-w.y)),q.z>q.y);
  let kneeMoment=moments.z-capsule;
  let couple=vec4f(-moments.x,moments.x-kneeMoment,kneeMoment-moments.y,moments.y);
  let conv=MF*foot*w.x*w.x+WS*shin*w.y*w.y+WH*thigh*w.z*w.z+MT*trunk*w.w*w.w;
  let sh=WH*dot(cw(shin),thigh);let st=MT*dot(cw(shin),trunk);let ht=MT*dot(cw(thigh),trunk);
  let turn=vec4f(0.,sh*w.z*w.z+st*w.w*w.w,-sh*w.y*w.y+ht*w.w*w.w,-st*w.y*w.y-ht*w.z*w.z);
  let hip=s.ankle.xy+shin+thigh;
  let shoulderOffset=rot(q.w,vec2f(0.,SHOULDER));
  let vHip=pelvisRate(s);
  let heel=rot(q.x,vec2f(SOLE.x,-FLOOR));
  let toe=rot(q.x,vec2f(SOLE.y,-FLOOR));
  let offset=vec2f(heel.x,toe.x);
  let gap=s.ankle.y+vec2f(heel.y,toe.y);
  let base=min(heel.y,toe.y);
  let nh=response(m,vec2f(0,1),vec4f(-heel.x,0,0,0));
  let nt=response(m,vec2f(0,1),vec4f(-toe.x,0,0,0));
  let tx=response(m,vec2f(1,0),vec4f(base,0,0,0));
  let C=mat3x3f(contactSpeeds(nh,offset,base),contactSpeeds(nt,offset,base),contactSpeeds(tx,offset,base));
  let sticking=inverse(C);
  if(shot!=0u){s.ball=launchBall(shot,hip+shoulderOffset,select(12.,24.,shot==2u));}
  var hit:Strike;
  if(s.ball.v.w>0.){
    var mob=torsoMobility(m,shin,thigh);
    if(min(s.load.x,s.load.y)>0. && abs(s.load.z)<cmd.friction*(s.load.x+s.load.y)){
      let ground=mat3x3f(torsoSpeed(nh,shin,thigh),torsoSpeed(nt,shin,thigh),torsoSpeed(tx,shin,thigh));
      mob-=ground*sticking*transpose(ground);
    }
    hit=ballStep(s.ball,hip,hip+shoulderOffset,vHip,vHip+w.w*cw(shoulderOffset),mob,0.,H);
  }
  s.ball=hit.ball;
  let applied=vec2f(kick,0)+hit.impulse;
  let impulse=applied+H*conv;
  let spin=(couple+turn)*H+vec4f(0,dot(cw(shin),applied),dot(cw(thigh),applied),
    kick*shoulderOffset.y+dot(cw(hit.point-hip),hit.impulse));
  var v=apply(Motion(s.ankle.zw+vec2f(0,-G*H),w),response(m,impulse,spin),1.);
  let initial=contactSpeeds(v,offset,base)+vec3f(gap/H,0.);
  // Solve the sticking pair together. If it would pull on the floor or
  // exceed Coulomb friction, release it and solve unilateral contacts.
  var lambda=sticking*(-initial);
  if(min(lambda.x,lambda.y)<0.||abs(lambda.z)>cmd.friction*(lambda.x+lambda.y)){
    lambda=vec3f(0);
    for(var k=0;k<16;k++){
      lambda.x=max(0.,lambda.x-(initial.x+dot(C[0],lambda))/C[0].x);
      lambda.y=max(0.,lambda.y-(initial.y+dot(C[1],lambda))/C[1].y);
      let bound=cmd.friction*(lambda.x+lambda.y);
      lambda.z=clamp(lambda.z-(initial.z+dot(C[2],lambda))/C[2].z,-bound,bound);
    }
  }
  v=apply(apply(apply(v,nh,lambda.x),nt,lambda.y),tx,lambda.z);
  let normal=lambda.x+lambda.y;
  s.load=vec4f(lambda/H,dot(offset,lambda.xy)/max(normal,1e-7));
  s.sense=vec4f(x,dx,mix(s.sense.z,normal/(H*MASS*G),.15),s.sense.w);
  let a=s.ankle.xy+H*v.v;
  let pose=q+H*v.w;
  // Advance total linear momentum by applied impulses only. Convert it
  // back to ankle velocity in the new frame. Euler stepping ankle velocity
  // through a fast change of the segment Jacobian injected momentum.
  let linear=MASS*s.ankle.zw+vec2f(dot(m.bx,w),dot(m.by,w))
    +applied+vec2f(lambda.z,normal-MASS*G*H);
  let bent=MF*rot(pose.x,vec2f(.044,-.041))*v.w.x+WS*rot(pose.y,KNEE)*v.w.y
    +WH*rot(pose.z,FEMUR)*v.w.z+MT*rot(pose.w,vec2f(0,tc))*v.w.w;
  s.ankle=vec4f(a,(linear-cw(bent))/MASS);
  s.angle=vec4f(pose.xyw,s.angle.w+1.);
  // End at unsafe tilt or outside the supported hinge range. No projection.
  let fail=any(abs(pose)>vec4f(.65,.88,1.6,1.2))||pose.z-pose.y>.15||pose.y-pose.z>1.92;
  s.rate=vec4f(v.w.xyw,select(0.,1.,fail));
  let knee=a+rot(pose.y,KNEE);
  s.knee=vec4f(pose.z,v.w.z,knee);
  let pelvis=knee+rot(pose.z,FEMUR);
  s.posture=vec4f(pelvis,pelvis+rot(pose.w,vec2f(0,SHOULDER)));
  let total=s.load.x+s.load.y;
  s.side.support=vec4f(.5*total,.5*total,0,0);
  var deltaZ=vec3f(0);
  if((cmd.shift!=0.&&cmd.drive>0.)||any(old.side.activation>vec4f(0))||any(old.side.roll.xy!=vec2f(0))){
    let before=radii(q,w);let after=radii(pose,v.w);
    let next=sideStep(old.side,before,after,(s.ankle.w-old.ankle.w)/H,cmd,s.load.xyz,slot);
    let feet=next.support;
    // No unilateral step, transverse slip or rolling support model yet.
    // Reject an inadmissible trial instead of pulling on a lifted foot.
    if(min(feet.x,feet.y)<=0.||abs(feet.w)>.016||abs(pose.x)>.002||
        length(vec2f(s.load.z,feet.z))>cmd.friction*(feet.x+feet.y)){
      var stopped=old;stopped.rate.w=1.;return stopped;
    }
    s.side=next;
    deltaZ=zRates(after,next.roll)-zRates(before,old.side.roll);
    s.sense.w+=next.effort.z-old.side.effort.z;
  }
  // One-way local deformation. The rigid segment masses already include
  // the soft tissues. Only the muscle force paths supply active torque.
  let dv=tissueBase(s)-tissueBase(old);
  s.thighTissue=stepColumn(old.thighTissue,
    layerCoeff(MUSCLE,.042,.235,s.kDrive.z),supportedFat(old.thighTissue,FAT,SITE_DEPTH[0]*cmd.depth[0],.235,cmd.tone),vec3f(dv.xy,deltaZ.y),H);
  s.calfTissue=stepColumn(old.calfTissue,
    layerCoeff(MUSCLE,.031,.192,s.activation.x),supportedFat(old.calfTissue,FAT,SITE_DEPTH[1]*cmd.depth[1],.192,cmd.tone),vec3f(dv.zw,deltaZ.x),H);
  let pelvicDelta=pelvisRate(s)-pelvisRate(old);
  let shoulderDelta=pelvicDelta.x+SHOULDER*(s.rate.z*cos(s.angle.z)-old.rate.z*cos(old.angle.z));
  s.cloth=dressStep(old.cloth,vec2f(pelvicDelta.x,deltaZ.z),vec2f(shoulderDelta,deltaZ.z),
    vec2f(.5*(knee.x-pelvis.x)),pelvisRate(s).x,H);
  for(var i=0u;i<5u;i++){
    let site=siteCoord[i];
    let localDelta=pelvicDelta+s.rate.z*cw(rot(s.angle.z,site.xy))-old.rate.z*cw(rot(old.angle.z,site.xy));
    var outer=FAT;
    outer.shear*=siteProps[i].x;outer.loss*=siteProps[i].y;
    // The gluteal path is active. The upper body has no independent
    // arm, jaw, chest or abdominal motor in this stance experiment.
    let drive=select(0.,s.activation.z,i==2u);
    s.upperTissue[i]=supportedColumn(old.upperTissue[i],
      layerCoeff(MUSCLE,site.z,site.w,drive),
      supportedFat(old.upperTissue[i],outer,SITE_DEPTH[i+2u]*cmd.depth[i+2u],site.w,cmd.tone),
      vec3f(localDelta,deltaZ.z),H,select(0.,cmd.support,i==4u));
  }
  return s;
}
@compute @workgroup_size(32)
fn balance(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&state)){return;}
  let cmd=input[id.x];var s=state[id.x];
  if(cmd.reset!=0u){s=neutral();}
  for(var i=0u;i<cmd.ticks;i++){s=step(s,cmd,select(0.,cmd.kick,i==0u),select(0u,cmd.shot,i==0u));}
  let cap=capFrame(route(4u,s.angle.y,s.knee.x));
  s.patella=vec4f(s.knee.zw+cap.xy,cap.zw);
  state[id.x]=s;
}
`}A1(74);const Tt=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool","print"];function Ct(e){return[-1e3*ht,500*(Pe[0]+Pe[1]),e*1e3*(dt-At),500*(Pe[1]-Pe[0]),1e3*M1]}function Et(e,t=.66){return{n:32,shape:t,split:100,warp:(r,s,n)=>{const a=Math.round(16*s/Math.PI);return(a===6||a===26)&&(r[0]=100,n||(r[2]=e[2]+(a===6?1:-1)*e[4])),r}}}const ut=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell","skirt"],T1=ut.indexOf("shell"),ot=(e,t)=>e.map((o,r)=>o+t[r]),be=(e,t)=>e.map((o,r)=>o-t[r]),je=(e,t)=>e.map(o=>o*t),Fe=([e,t,o],[r,s,n])=>[t*n-o*s,o*r-e*n,e*s-t*r],Ie=e=>je(e,1/Math.max(1e-6,Math.hypot(...e))),zt=(e,t)=>Math.sign(e)*Math.abs(e)**t,nt=2*Math.PI;function Ft(e,t){const o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2);let r=0;for(let s=0;s<t.length;s+=3){const n=12*t[s],a=12*t[s+1],l=12*t[s+2],c=o[a]-o[n],h=o[a+1]-o[n+1],f=o[a+2]-o[n+2],p=o[l]-o[n],x=o[l+1]-o[n+1],g=o[l+2]-o[n+2];h*g===f*x&&f*p===c*g&&c*x===h*p||(t[r++]=n/12,t[r++]=a/12,t[r++]=l/12)}return t.length=r,{bytes:e,indices:new Uint32Array(t)}}const Re=(e,t,o)=>{const r=Math.max(0,Math.min(1,(o-e)/(t-e)));return r*r*(3-2*r)};function C1(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){const o=e==="glove"?1:Re(1410,1330,t),r=o*Re(1003,1103,t);return[0,0,0,r,o-r]}if(e==="leg"){const o=Re(943,802,t),r=Re(70,-16,t),s=o*Re(355,495,t);return[s,o-s-r,r,0,0]}return[0,0,0,0,0]}function E1(e,t){const o=[],r=[],s=[],n=[];function a(i,m,v){const b=Tt.indexOf(v);t==="titan"&&["head","pack","body"].includes(m)&&(m="shell");const A=ut.indexOf(m);if(!/^#[a-f0-9]{6}$/i.test(i)||b<0||A<0)throw Error("Bad garment "+[i,m,v]);const w=parseInt(i.slice(1),16);return{rgb:w,part:m,material:v,code:A,layer:16+256*b+(w&255)}}function l(i,m,v){return o.push(i),r.push(m),s.push(v),o.length-1}function c(i,m,v,b){const A=i.length,w=je(i.reduce(ot,[0,0,0]),1/A);b!==void 0&&(w[0]=b);const M=Ie(Fe(be(i[1],w),be(i[0],w))),S=je(M,v),k=l(w,S,m);i.forEach(F=>l(F,S,m));for(let F=0;F<A;F++){const u=k+1+F,E=k+1+(F+1)%A;n.push(k,v>0?E:u,v>0?u:E)}}function h(i,m,v=!0,b=!1,A){const w=o.length,M=i[0].length;for(let S=0;S<i.length;S++){const k=i[S],F=i[Math.max(0,S-1)],u=i[Math.min(i.length-1,S+1)];for(let E=0;E<M;E++){const P=(E+1)%M,j=be(k[b?Math.min(E+1,M-1):P],k[b?Math.max(0,E-1):(E+M-1)%M]),_=l(k[E],Ie(Fe(be(u[E],F[E]),j)),m),U=w+M*S+P;S&&(!b||P)&&n.push(_-M,_,U,U,U-M,_-M)}}v&&!b&&(c(i[0],m,-1,A),c(i.at(-1),m,1,A))}function f(i,m,v="body",b="cloth",A={}){const{n:w=32,shape:M=1,caps:S=!0,warp:k,start:F=0,end:u=nt}=A,E=u-F<nt-1e-5,P=i.map(([j,_,U,z,C],R)=>Array.from({length:w},(T,I)=>{const D=F+(u-F)*I/(E?w-1:w),q=[_+z*zt(Math.cos(D),M),j,U+C*zt(Math.sin(D),M)];return k?k(q,D,R):q}));h(P,a(m,v,b),S,E,A.split)}function p([i,m,v],[b,A,w],M,S="body",k="cloth",F=20){const u=Math.max(4,Math.ceil(F/2)),E=Array.from({length:u+1},(P,j)=>{const _=Math.PI*(j/u-.5),U=Math.max(.001,Math.cos(_));return[m+A*Math.sin(_),i,v,b*U,w*U]});f(E,M,S,k,{n:F,caps:!1})}function x([i,m,v],[b,A,w],M,S="body",k="cloth",F=3){const u=b*.5,E=A*.5,P=w*.5,j=Math.max(.01,Math.min(u*.96,E*.96,P*.96,F)),_=[[-E,.05],[-E+j*.32,.72],[-E+j,1],[E-j,1],[E-j*.32,.72],[E,.05]];h(_.map(([U,z])=>Array.from({length:12},(C,R)=>{const T=Math.floor(R/3),I=T*Math.PI/2+R%3*Math.PI/4;return[i+(T===0||T===3?u-j:j-u)+j*z*Math.cos(I),m+U,v+(T<2?P-j:j-P)+j*z*Math.sin(I)]})),a(M,S,k))}function g(i,m,v,b="body",A="cloth",w=8){if(i.length<2)return;let M;const S=i.map((k,F)=>{const u=Ie(be(i[Math.min(i.length-1,F+1)],i[Math.max(0,F-1)]));(!M||Math.abs(u.reduce((P,j,_)=>P+j*M[_],0))>.98)&&(M=Math.abs(u[0])<.84?[1,0,0]:[0,0,1]);const E=Ie(Fe(M,u));return M=Fe(u,E),Array.from({length:w},(P,j)=>{const _=nt*j/w;return ot(k,ot(je(M,m*Math.cos(_)),je(E,m*Math.sin(_))))})});h(S,a(v,b,A))}function d(i,m,v="body",b="cloth"){const A=a(m,v,b),w=Ie(Fe(be(i[1],i[0]),be(i[2],i[0]))),M=o.length;i.forEach(S=>l(S,w,A));for(let S=2;S<i.length;S++)n.push(M,M+S-1,M+S)}function y(){const i=new Uint8Array(o.length*24),m=new DataView(i.buffer);for(let v=0;v<o.length;v++){const b=v*24,A=o[v],w=s[v],{part:M,material:S}=w,k=C1(w.part,A[1]);if(!A.every(Number.isFinite)||!r[v].every(Number.isFinite))throw Error("Invalid garment vertex");for(let u=0;u<3;u++)m.setInt16(b+2*u,Math.round(10*A[u]),!0),m.setInt8(b+8+u,Math.round(127*r[v][u]));m.setInt16(b+6,(A[2]<0?-1:1)*(2+w.layer),!0),i[b+11]=w.code;for(let u=0;u<2;u++)m.setUint16(b+12+2*u,15360+4*(w.rgb>>16-u*8&255),!0);let F=255;for(let u=0;u<5;u++){const E=Math.min(F,Math.max(0,Math.round(k[u]*255)));i[b+16+u]=E,F-=E}i[b+21]=e?0:255,t==="titan"?i[b+22]=M==="shell"?255:232:S==="metal"||S==="glass"?i[b+22]=255:t==="fire"||t==="police"?i[b+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&S!=="skin"&&(i[b+22]=97)}return Ft(i,n)}return{loft:f,oval:p,box:x,pipe:g,patch:d,finish:y}}function F1(e,t,o,r){const[,s,n]=new Uint32Array(e,0,4),a=new DataView(e,16,s*24),l=new Uint32Array(e,16+24*s,n),c=o==="titan"||o==="fire",h=s1(r,o),f=["anya","jules","ian","omar"].includes(r),p=t?1394:1415;function x(m){const v=24*m,b=a.getUint16(v+12,!0);if(a.getUint16(v+14,!0)<=14784||b>=14492)return!1;if(b>=14048)return a.getInt16(v,!0)>100;const w=a.getInt16(v+4,!0);return Math.abs(w)<1660&&!(w<0&&b>13888&&a.getInt16(v+2,!0)<14370)}const g=[],d=new Map,y=new Uint8Array(24*s),i=new DataView(y.buffer);for(let m=0;m<n;m+=3){const v=[l[m],l[m+1],l[m+2]],b=v.map(S=>a.getInt16(24*S+2,!0)/10),A=Math.abs(a.getInt16(24*v[0]+6,!0))-2,w=b.some(S=>S>=p)&&b.some(S=>S<h)&&(t?v.every(x):A!==0&&A!==3),M=b.some(S=>S<822)&&v.every(S=>a.getUint8(24*S+20)>160);if(!(o&&!w&&!M))for(const S of v){if(!d.has(S)){const k=24*d.size;d.set(S,d.size),y.set(new Uint8Array(e,16+24*S,24),k),(w||!o)&&a1(i,k,r,o),f&&w&&(i.setInt16(k+4,-i.getInt16(k+4,!0),!0),i.setInt8(k+10,-i.getInt8(k+10)));const F=i.getInt16(k+2,!0)/10,u=i.getInt16(k+4,!0)/10;o?w?(i.setInt16(k+2,Math.round(10*Math.min(h,Math.max(p,F))),!0),t&&c&&Math.abs(u)>88&&i.setInt16(k+4,Math.round(Math.sign(u)*(880+1.8*(Math.abs(u)-88))),!0),y.fill(0,k+16,k+21)):(i.setInt16(k+2,Math.round(10*Math.min(F,822)),!0),o==="flight"&&(i.setInt16(k+6,(u<0?-1:1)*(16+256*Tt.indexOf("leather")+38+2),!0),i.setUint16(k+12,15536,!0),i.setUint16(k+14,15516,!0)),c&&(y[k+11]=ut.indexOf("glove"),i.setInt16(k+6,(u<0?-1:1)*319,!0),i.setUint16(k+12,15500,!0),i.setUint16(k+14,15520,!0))):F>h&&i.setInt16(k+2,10*h,!0)}g.push(d.get(S))}}return Ft(y.slice(0,24*d.size),g)}const $="#182126",se="#303a3e",le="#97a8aa",Se="#e2e8de",He="#19273a",I1="#195080",kt="#f5c417",It="#df9c26",R1="#eaed55",he="#e6dfc8",X="#23515a",de="#b54f32",at="#83edf1";function me([e,t,o,r,s],n,a){return Array.from({length:a+1},(l,c)=>{const h=s+(n-s)*c/a;return[t+o*Math.cos(h),e,r*Math.sin(h)]})}function We(e,t,o,r,s){for(let n=0;n+1<t.length;n++)e.patch([t[n],o[n],o[n+1],t[n+1]],r,"head",s)}function rt(e,t,o,r,s){const n=t.map(a=>me(a,2*Math.PI-a[4],32));for(let a=1;a<n.length;a++)We(e,n[a-1],n[a],o,r);for(const a of[0,32])e.pipe(n.map(l=>l[a]),s,$,"head","rubber");e.pipe(n[0],s,$,"head","rubber")}function Rt(e,t,o,r){const s=me(t,-t[4],24);We(e,s,me(o,-o[4],24),r,"glass"),e.pipe(s,5,$,"head","rubber")}function mt(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],$,"body","rubber",6),e.box([160,993,0],[6,34,44],le,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function Pt(e,t){e.box([131,1298,t],[53,103,61],$,"body","rubber",8),e.box([160,1305,t],[10,73,48],se,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,$,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],$,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function P1(e,t){const o=t?19:-8,r=t?139:128,s=t?117:101,n=t?26:36;e.loft([[1634,o,0,r+n-4,s+14],[1639,o,0,r+n,s+18],[1646,o,0,r+13,s+11],[1651,o,0,r,s]],$,"head","leather",{n:48});const a=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,r,s],[1685,o,0,r,s],...a],He,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],le,"head","metal",{n:20});for(const f of[-1,1])e.pipe([[o,1684,f*101],[o,1720,f*96],[o,1760,f*86],[o,1796,f*70],[o,1820,f*48],[o,1832,f*21]],3,$,"head","cloth")}const l=48;for(let f=0;f<2;f++){const p=d=>me([d,o,r+2,s+2,0],2*Math.PI,l),x=p(1649+16*f),g=p(1665+16*f);for(let d=0;d<l;d++)e.patch([x[d],g[d],g[d+1],x[d+1]],(d+f)%2?$:Se,"head","cloth")}const c=1710,h=o+r-3;for(let f=0;f<8;f++){const p=(g,d)=>[h,c+Math.cos(g)*d,Math.sin(g)*d],x=f*Math.PI/4;e.patch([p(x,29),p(x+.51,16),p(x,5),p(x-.51,16)],Se,"head","metal")}e.oval([h,c,0],[7,18,18],le,"head","metal",14),e.oval([h+4,c,0],[6,13,13],I1,"head","glass",14)}function j1(e,t){P1(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],He,"body","cloth"),Pt(e,-87),e.box([139,1254,4],[26,102,69],He,"body","cloth",6),e.box([158,1256,4],[31,83,62],$,"body","rubber",7),e.oval([175,1272,4],[7,20,20],le,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),mt(e,t?168:179,$);for(const o of[-1,1]){const r=o*(t?103:111);e.box([121,982,r],[51,117,69],He,"body","cloth",8),e.box([147,1011,r],[13,49,70],se,"body","leather",6),e.oval([154,998,r],[4,7,7],$,"body","metal",10),e.box([-124,995,r*.81],[53,90,76],He,"body","cloth",8),e.box([-151,1016,r*.81],[11,38,80],se,"body","leather",5)}}function H1(e){rt(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),rt(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],kt,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],kt,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],It,"head","metal",{n:24,shape:.68}),Rt(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),We(e,me([1665,8,163,140,1.15],5.133,28),me([1686,6,158,137,1.15],5.133,28),Se,"reflect");for(const t of[-1,1])e.oval([42,1611,t*125],[35,37,12],$,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],le,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],se,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,$,"head","rubber");e.box([0,1636,144],[92,33,29],se,"head","rubber",7),e.box([39,1636,145],[27,40,39],$,"head","rubber",6),e.oval([53,1636,145],[4,15,15],Se,"head","reflect",14)}function q1(e,t){H1(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),mt(e,t?174:183,se);for(const r of[-1,1]){const s=r*(t?104:113);e.loft([[1004,83,s*1.29,16,22],[1100,107,s,21,24],[1220,124,s*.87,22,26],[1312,120,s*.88,22,27],[1392,85,s,21,28],[1433,23,s,28,27],[1447,-36,s,34,27]],se,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,s*.8],[-134,1403,s],[-83,1430,s],[-34,1436,s]],18,se,"body","rubber"),e.loft([[1340,126,s*.92,6,19],[1383,106,s,6,19]],Se,"body","reflect",{n:10,shape:.6}),e.box([139,1148,s*.95],[16,39,56],$,"body","rubber",5),e.box([149,1148,s*.95],[6,16,39],le,"body","metal",2)}Pt(e,-92),e.box([-161,1182,0],[60,424,193],$,"pack","rubber",16);const o=(r,s,n)=>e.loft(r.map(([a,l])=>[a,-241,0,l,l]),s,"pack",n,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],$,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],$,"rubber"),o([[1290,74],[1352,74]],R1,"reflect");for(const r of[1084,1247])o([[r-21,75],[r-17,79],[r+17,79],[r+21,75]],se,"rubber"),e.box([-236,r,80],[50,39,13],le,"pack","metal"),e.box([-236,r,87],[35,23,6],$,"pack","rubber");o([[936,18],[968,22]],It,"metal"),e.oval([-241,945,35],[25,25,16],$,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,$,"body","rubber",10),e.oval([157,1211,88],[22,37,34],se,"body","rubber",16),e.oval([175,1211,88],[8,25,25],Se,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,$,"body","metal")}function L1(e){rt(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],he,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],he,"head","metal",{n:40}),Rt(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),We(e,me([1691,12,176,153,-1.26],1.26,24),me([1700,11,172,149,-1.24],1.24,24),X,"rubber");for(const t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],X,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],de,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],he,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],X,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],at,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],X,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],de,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],X,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],le,"head","metal"),e.box([172,1451,0],[18,50,60],he,"head","metal",7),e.box([181,1452,0],[7,26,33],X,"head","rubber")}function O1(e,t){L1(e);const o=t?176:191,r=(n,a,l,c)=>[n,a,0,l,c],s=(n,a,l="leather",c="body")=>e.loft(n,a,c,l,{n:40,shape:.78});s([r(872,-7,149,209),r(905,-6,153,207),r(942,-4,147,193),r(991,-5,141,o)],he,"cloth","waist");for(const n of[897,921,945]){const a=155-(n-897)*.13,l=215-(n-897)*.36;s([r(n,-5,a-5,l-6),r(n+6,-5,a,l),r(n+15,-5,a-6,l-8)],n===921?de:se,"rubber","waist")}s([r(982,-5,143,o),r(1030,-4,143,o),r(1103,-2,143,o+1),r(1176,1,148,o+3),r(1297,0,150,o+7),r(1365,-7,142,o+17),r(1406,-12,121,o+8),r(1438,-8,107,132)],he),s([r(1061,-3,146,o+3),r(1070,-3,149,o+6),r(1081,-3,146,o+3)],le,"metal"),s([r(1327,-2,152,o+15),r(1355,-6,148,o+19)],de),mt(e,o,X),e.box([133,1255,0],[51,143,182],X,"body","rubber",17),e.box([159,1255,0],[31,119,160],he,"body","metal",12),e.box([174,1272,0],[14,43,135],X,"body","rubber",6),e.box([181,1273,0],[6,27,118],at,"body","reflect"),e.box([177,1226,-39],[12,24,44],de,"body","metal",5);for(const n of[9,31,53])e.oval([175,1227,n],[8,7,7],X,"body","rubber",10);e.box([-186,1204,0],[109,452,224],X,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],he,"pack","metal",23),e.box([-287,1298,0],[26,154,156],de,"pack","metal",11),e.box([-302,1336,0],[10,23,122],at,"pack","reflect",4);for(let n=0;n<4;n++)e.box([-293,1158-n*23,0],[10,11,115],X,"pack","rubber");for(const n of[-1,1]){const a=n*113;e.loft([[1031,-228,a,25,22],[1046,-228,a,41,36],[1071,-228,a,46,41],[1354,-228,a,46,41],[1376,-228,a,39,35],[1391,-228,a,22,19]],le,"pack","metal",{n:16});for(const l of[1090,1310])e.loft([[l,-228,a,49,44],[l+29,-228,a,49,44]],de,"pack","metal",{n:16});e.pipe([[-228,1386,a],[-213,1423,a],[-178,1445,n*99],[-145,1448,n*80],[-118,1445,n*71]],17,X,"pack","rubber",12),e.loft([[1297,144,n*58,17,34],[1348,136,n*73,14,29],[1397,108,n*85,14,26],[1430,65,n*96,18,25]],X,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,n*63],[22,22,22],de,"body","metal",12),e.pipe([[151,1176,n*63],[168,1154,n*71],[161,1112,n*84],[134,1074,n*102],[102,1041,n*124],[80,1001,n*145]],13,X,"body","rubber",10)}}function _1(e,t,o){t==="titan"&&O1(e,o),t==="fire"&&q1(e,o),t==="police"&&j1(e,o)}const Ae=[-1,1];function G(e,t,o,r,s=0,n="cloth"){const a=Math.max(2,...t.map(([,f,p])=>Math.ceil(Math.abs(p-f)/23))),l=([f,p,x],g)=>e.front(f,p+(x-p)*g,r+4*s*g*(1-g)),c=([,f,p])=>e.front(f,p,0);let h;for(let f=1;f<t.length;f++){const p=t[f-1],x=t[f],g=Math.ceil((x[0]-p[0])/20);for(let d=f===1?0:1;d<=g;d++){const y=p.map((m,v)=>m+(x[v]-m)*d/g);y[1]>y[2]&&([y[1],y[2]]=[y[2],y[1]]);const i=Array.from({length:a+1},(m,v)=>l(y,v/a));if(h){for(let m=0;m<a;m++)e.patch([h[m],i[m],i[m+1],h[m+1]],o,"body",n);e.patch([i[0],h[0],c(h[0]),c(i[0])],o,"body",n),e.patch([h[a],i[a],c(i[a]),c(h[a])],o,"body",n)}if(!h||f===t.length-1&&d===g)for(let m=0;m<a;m++){const v=[i[m],i[m+1],c(i[m+1]),c(i[m])];e.patch(h?v.reverse():v,o,"body",n)}h=i}}}function Te(e,t,o,r,s,n,a="metal"){e.oval(e.front(t,o,r),[4,s,s],n,"body",a,12)}function D1(e,t){const o=t?"#514967":"#354f6d",r=t?"#453f5d":"#2d4562",s=t?"#f1e3d5":"#deebf3",n=t?"#c69b65":"#7c6a54",a=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],s,"body","cloth",{warp:([l,c,h],f,p)=>[l,c-p*11*Math.max(0,Math.cos(f)),h]}),G(e,[[a,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],s,4);for(const l of Ae){const c=h=>h.map(([f,p,x])=>[f,l*p,l*x]);G(e,c([[a,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),r,12,6),G(e,c([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),G(e,c([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}G(e,[[924,9,13],[a,9,13]],t?"#241f34":"#19263a",3);for(const l of[a-8,a-106])Te(e,l,-4,5,11,n);if(t)G(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),G(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),G(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Te(e,1375,14,36,9,n);else{G(e,[[a+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(const l of[1194,1248,1302,1356]){const c=29-(l-1194)*.093;e.pipe([e.front(l-8,-c,9),e.front(l,0,12),e.front(l+8,c,9)],2,"#e4ad76","body","silk",6)}G(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),G(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],s,5),G(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function jt(e,t,o){const r=t?19:-10,s=t?130:121,n=t?127:97,a=(p,x,g=0)=>[p,r+g,0,s+x,n+x],l=o?"#329d96":"#faf6ed",c=o?"#196e70":"#e8e1d2";if(e.loft([a(1637,-2),a(1640,2),a(o?1663:1707,3),a(o?1667:1711,0)],c,"head","cloth",{n:40}),o){e.loft([a(1658,0),a(1663,6),a(1700,7,-6),a(1738,1,-12),a(1754,-12,-15),a(1762,-42,-15),a(1764,-80,-15)],l,"head","cloth",{n:40});const p=r-s-5;e.oval([p,1650,0],[12,13,19],c,"head","cloth",12);for(const x of Ae)e.pipe([[p,1653,0],[p-6,1663,29*x],[p-8,1658,48*x],[p-8,1647,39*x],[p-4,1648,5*x],[p-8,1613,14*x],[p-4,1575+9*x,24*x]],5,c,"head","cloth");return}const h=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],f=20;e.loft(h.map(([p,x])=>a(p,x)),l,"head","cloth",{n:6*f,warp:([p,x,g],d,y)=>{const i=h[y][2],m=(1+Math.cos(f*d+.5*Math.sin(3*d)))/2,v=i*(1-m*m);return[p+v*Math.cos(d),x+.27*i*Math.sin(3*d),g+v*Math.sin(d)]}})}function U1(e,t){jt(e,t,!0);const o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([a,l,c],h,f)=>[a,l-f*9*Math.max(0,Math.cos(h)),c]}),G(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(const a of Ae)G(e,[[1275,0,3*a],[1301,0,25*a],[1428,64*a,92*a]],o,7,2);const r="#152a3b",s="#c4d3d6",n=(a,l)=>e.front(a,l,15);e.pipe([n(1190,-75),n(1230,-83),n(1280,-91),n(1330,-97),n(1380,-99),n(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],n(1410,94),n(1380,99),n(1330,98),n(1286,91)],6,r,"body","rubber",10),e.oval(n(1285,91),[8,13,10],r,"body","rubber",12);for(const a of Ae){const l=(c,h)=>n(c,91+h*a);e.pipe([l(1285,0),l(1267,15),l(1247,25)],5,r,"body","rubber"),e.pipe([l(1248,25),l(1224,35),l(1192,41),l(1166,39),l(1152,26),l(1150,18)],3.5,s,"body","metal"),e.oval(l(1150,16),[6,6,9],r,"body","rubber",12)}e.pipe([n(1198,-76),n(1171,-73)],6.5,s,"body","metal"),e.oval(n(1166,-73),[13,25,25],s,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],r,"body","rubber",16),Te(e,1166,-73,29,17,"#e0e5dd"),G(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),G(e,[[1100,-137,-34],[1114,-137,-34]],o,7),G(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),G(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],s,"body","metal",2),Te(e,1073,-60,13,7,"#547787","cloth"),G(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function B1(e,t){jt(e,t,!1);const o="#3b4752",r="#f7f2e7",s="#925330",n="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],r),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),G(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],r,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(const a of Ae){for(const l of[1248,1301,1354])Te(e,l,a*49,7,9,"#313943","rubber");G(e,[[1190,a*67,a*91],[1270,a*74,a*98],[1370,a*88,a*113],[1412,a*83,a*106]],s,10,2,"leather"),Te(e,1201,a*79,15,7,n)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,s,"body","leather"),G(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),G(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),G(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(const a of Ae)e.pipe([e.front(1129,64*a,14),e.front(1090,64*a,14),e.front(1048,64*a,14),e.front(1048,34*a,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function G1(e,t,o){t==="business"&&D1(e,o),t==="surgeon"&&U1(e,o),t==="baker"&&B1(e,o)}const we="#101929",Oe="#e8f6f2",$1=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function ue(e,t,o,r,s,n,a,l=3){let c;for(const[h,f,p,x,g]of t){const[d,y]=a(h),i=Array.from({length:n+1},(m,v)=>{const b=d+(y-d)*v/n;return[f+(x+l)*Math.cos(b),h,p+o*(g+l)*Math.sin(b)]});if(c)for(let m=0;m<n;m++){const v=[c[m],i[m],i[m+1],c[m+1]];e.patch(o>0?v:v.reverse(),s,r,"silk")}c=i}}function N1(e,t,o){const r=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(r,o.suit,"body","cloth",{n:36});const s=r.slice(4,-2),n=h=>.51+Math.abs(h-(t?1080:1230))*(t?.0022:.002),a=h=>2.56-Math.abs(h-1090)*.002;for(const h of[-1,1])ue(e,s,h,"body",o.panel,7,f=>[n(f),a(f)]),ue(e,s,h,"body",o.trim,1,f=>[n(f)-.075,n(f)],4),ue(e,s,h,"body",o.trim,1,f=>[a(f),a(f)+.042],4),ue(e,r.slice(14,20),h,"body",Oe,1,f=>{const p=.7-(f-1284)*.004;return[p,p+.03+(f-1284)*9e-4]});const l=t?-1:1,c=r.slice(8).map(([h,f,,p])=>[f+l*(p+2),h,0]);e.pipe(c,5,we,"body","rubber",8),e.box([c.at(-2)[0]+4*l,1406,0],[7,25,11],Oe,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function Ht(e,t,o,r,s=!1){const n=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([a,l,c,h,f])=>{const p=t?1:1+Math.min(.16,.065+(a-795)*3e-4);return[a,l,r*(c+(t?0:a<955?20:22)),h*p,f*p]});if(e.loft(t||s?n:n.slice(0,16),o.skin,"arm","skin",{n:20}),!s){if(!t){const a=n.slice(14).map(([p,x,g,d,y])=>[p,x,g,d+4,y+4]);e.loft(a,o.panel,"arm","cloth",{n:24});const[,l,c,h,f]=a[0];e.loft([[1185,l,c,h,f],[1203,l,c,h+2,f+3]],o.trim,"arm","silk",{n:24}),ue(e,a,r,"arm",o.suit,2,p=>[1.2+(p-1190)*.003,1.95])}if(r===-1){const a=r*(t?224:244);e.loft([[832,-20,a,35,30],[856,-20,a,36,31]],we,"arm","rubber",{n:18}),e.box([-18,844,a-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,a-35],[30,33,5],we,"arm","glass",2)}}}function qt(e,t,o,r,s=!1){const n=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],a=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],l=([p,x,g,d,y])=>{const i=t?1:1+Math.min(.105,Math.max(0,(806-p)*37e-5));return[p,x,r*g,d*i,y*i]};if(e.loft(n.map(l),o.skin,"leg","skin",{n:20}),s)return;const c=a.map(l);e.loft(c,o.suit,"leg","cloth",{n:24});const h=c.slice(0,10),f=p=>.69+(p-507)*.0024;ue(e,h,r,"leg",o.panel,5,p=>[f(p),2.03-(p-507)*8e-4]),ue(e,h,r,"leg",o.trim,1,p=>[f(p)-.083,f(p)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(l),o.trim,"leg","silk",{n:24})}function Lt(e,t,o,r){const s=r*77,n=t?46:49,a=Ct(r);e.loft([a,[-78,52.5,s,107.5,n],[-62,52.5,s,107.5,n]],we,"foot","rubber",Et(a,.54)),e.loft([[-66,52.5,s,107.5,n+1],[-61,52.5,s,107.5,n+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,s,75,n-10],[-53,39,s,82,n-6],[-39,39,s,84,n-6],[-28,30,s,73,n-8],[-11,13,s,52,n-14],[4,3,s,35,n-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let l=0;l<5;l++){const c=11.5-l*1.2;e.oval([123-l*l,-50,s+r*(-29+l*15)],[23-l,c,c],o.skin,"foot","skin",10)}e.loft([[-64,74,s,35,n+1],[-42,74,s,35,n+1],[-26,73,s,34,n-2],[-14,69,s,31,n-10],[-7,63,s,26,n-21],[-4,57,s,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(const l of[63,79])e.pipe([[l,-51,s+r*(n+2)],[l,-28,s+r*n],[l-4,-14,s+r*(n-10)],[l-8,-6,s+r*(n-21)],[l-10,-3,s]],3,Oe,"foot","rubber",6)}function V1(e,t,o){const r=t?1630:1640,s=t?18:-11,n=t?128:121,a=t?128:96,l=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([f,p])=>[r+f,s-f*.036,0,n*p,a*p]);e.loft(l,o.cap,"head","rubber",{n:36}),e.loft([[r,s,0,n+1,a+1],[r+7,s,0,n+3,a+3]],o.suit,"head","rubber",{n:36});const c=r+33,h=s+n;e.pipe([[h+9,c,-16],[h+12,c+4,0],[h+9,c,16]],4,we,"head","rubber");for(const f of[-1,1]){for(const x of[-1,1]){const g=Array.from({length:16},(d,y)=>{const i=.43+(Math.PI-.43)*y/15,m=33+x*y*.95,v=m<25?1.01:1.01-(m-25)*.00167;return[s-m*.036+(n*v+3)*Math.cos(i),r+m,f*(a*v+3)*Math.sin(i)]});e.pipe(g,3.8,we,"head","rubber",6)}const p=37*f;e.oval([h-4,c,p],[18,22,34],we,"head","rubber",16),e.oval([h+4,c,p],[14,19,30],Oe,"head","rubber",16),e.oval([h+8,c,p],[13,16,27],"#16628a","head","glass",16),e.pipe([[h+20,c+7,p-7],[h+19,c+10,p+6]],1.8,"#9ee6fd","head","reflect",6),ue(e,l.slice(4,10),f,"head",Oe,1,x=>{const g=1.12+(x-r-65)*.008;return[g,g+.16]})}}function W1(e,t){const o=$1[Number(t)];N1(e,t,o);for(const r of[-1,1])Ht(e,t,o,r),qt(e,t,o,r),Lt(e,t,o,r);V1(e,t,o)}const lt="#dca655";function K1(e,t){const o={skin:t?"#cfa993":"#976b55",panel:"#e6ab40",trim:"#a86b2e"};for(const p of[-1,1])Ht(e,t,o,p,!0),qt(e,t,o,p,!0),Lt(e,t,o,p);const r=t?0:17,s="#596041",n=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],[1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],[1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],[1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],[1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],[1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],[1427,-10,0,74,96]].map(([p,x,g,d,y])=>[p,x,g,d+r*.45,y+r]),a=([p,x,g],d)=>{const y=Math.max(0,Math.cos(d)),i=t?18*y*Math.exp(-(((x-1248)/72)**2+((Math.abs(g)-61)/58)**2)):0,m=Math.max(0,(x-1280)/147)**2*y**4,v=Math.sin(.094*x+.021*g)*Math.max(0,1-Math.abs(x-1090)/125);return[p+i+v*4*Math.cos(d)+42*m,x-97*m+7*v,g+3*v*Math.sin(d)]};e.loft(n,s,"body","cloth",{n:44,warp:a});const l=n.at(-1),c=Array.from({length:49},(p,x)=>{const g=x*Math.PI/24;return a([l[1]+(l[3]+1)*Math.cos(g),l[0],(l[4]+1)*Math.sin(g)],g)});e.pipe(c,4,"#323a28","body","cloth",6);for(const p of[-1,1])e.pipe([[3,1432,p*72],[75,1381,p*57],[112,1337,p*29],[123,1316,0]],1.8,lt,"body","metal",6);e.oval([128,1302,0],[6,19,13],lt,"body","metal",12),e.oval([134,1302,0],[3,14,9],"#db8631","body","silk",10);const h=Array.from({length:39},(p,x)=>{const g=x/38,d=Math.exp(-(((g-.81)/.14)**2));return[138+876*g,-6,0,132+62*(1-g)+20*d,159+r+114*(1-g)+26*d]}),f=([p,x,g],d)=>{const y=(1014-x)/876,i=10*d+1.35*y+.55*Math.sin(5*d-2*y),m=(4+11*y)*(Math.sin(i)+.46*Math.sin(i*2-.6)+.34*Math.sin(17*d));return[p+m*Math.cos(d),x+y*y*(12*Math.cos(5*d)+11*Math.sin(3*d)),g+m*Math.sin(d)]};e.loft(h,"#b5462a","skirt","print",{n:72,warp:f,caps:!1}),e.loft(h.slice(0,2).map(([p,x,g,d,y],i)=>[138+10*i,x,g,d+3,y+3]),"#71291b","skirt","cloth",{n:72,warp:f,caps:!1}),e.loft([[983,0,0,144,182+r],[1007,0,0,142,177+r],[1023,0,0,135,171+r]],"#863221","body","cloth",{n:40,warp:([p,x,g],d)=>[p,x+6*Math.sin(d*8),g]}),e.loft([[810,0,0,190,245+r],[832,0,0,198,243+r],[895,0,0,177,226+r],[962,0,0,157,208+r],[1008,0,0,149,184+r],[1024,0,0,133,172+r]],"#ead5b6","skirt","cloth",{n:24,start:.11,end:1.04,warp:([p,x,g],d)=>{const y=7*Math.sin(34*d+x*.002);return[p+y,x+Math.max(0,1-(x-810)/182)*(19*Math.cos(9*d)-30*d),g+y*.6]}}),e.oval([137,1010,12],[25,23,33],"#a83c22","body","print",12)}function Y1(e){const t="#473422",o="#776342",r=Array.from({length:21},(a,l)=>e.front(1416-l*17,-107+l*10,11));r.unshift([-30,1426,-103],[32,1426,-105]);for(const a of[-11,0,11])e.pipe(r.map(([l,c,h])=>[l,c,h+a]),8,a?t:o,"body","leather",6);e.pipe([r[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],[-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],[115,1017,144]],16,t,"body","leather");const s=([a,l,c])=>[a-.28*c,1066+l-.55*c,56+c],n=(a,l,c,h,f)=>{e.loft([[-l*.5,.74],[6-l*.5,.95],[17-l*.5,1],[l*.5-17,1],[l*.5-5,.95],[l*.5,.74]].map(([p,x])=>[p,a,0,f*x,c*x]),h,"pack","leather",{n:24,shape:.53,warp:s})};n(146,164,129,t,43),n(160,151,124,o,36),e.pipe([s([191,49,-104]),s([200,53,0]),s([191,50,100])],4,t,"pack","leather"),e.pipe([s([195,30,-107]),s([203,34,0]),s([195,31,101])],1.8,"#c19b63","pack","metal"),e.box([181,1120,48],[14,39,63],lt,"pack","metal"),e.box([206,1091,54],[6,65,39],"#ddd0ae","pack","cloth"),e.box([211,1098,54],[3,9,29],"#ab4737","pack","cloth")}const ae="#212834",$e="#c29253",Ke="#dafa55",_e="#cfdbd8",Ot={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],terracotta:[],saffron:["#d59138","#786d56","#b8762c","#69412c",10],flight:["#c17236","#b96431","#794126","#776046",9],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},it=Object.keys(Ot);it.slice(0,it.indexOf("titan"));const Ne={linen:1190,breton:1240},Me=[-1,1],re=e=>Math.max(0,Math.min(1,e));function ie(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;const r=e[o-1],s=e[o],n=re((t-r[0])/(s[0]-r[0]));return r.map((a,l)=>a+(s[l]-a)*n)}function xe(e,t){const o=[e[0]];for(let r=1;r<e.length;r++){const s=e[r-1][0],n=e[r][0],a=Math.ceil((n-s)/t);for(let l=1;l<=a;l++)o.push(ie(e,s+(n-s)*l/a))}return o}const _t=["crew","rollneck","henley","hoodie","saffron"],Ve=["trench","parka","blouson","raincoat"],Dt={flight:897,saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},ce=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||_t.includes(e)||e==="cardigan"?"wool":"cloth";function Z1(e,t,o,[r,,s,,n]){if(t==="titan")return;const a=t==="gi",l=t==="silk",c=t==="business",h=Dt[t]??(t==="linen"?879:t==="breton"?913:a?759:c?817:t==="fire"?807:t==="surgeon"?837:855),f=[[h,-7,0,140+Math.max(0,855-h)*.21,201+Math.max(0,855-h)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([d,y,i,m,v])=>[d,y,i,m+n,v+n]),p=([d,y,i],m)=>{const v=o?24*Math.exp(-(((y-1244)/79)**2+((Math.abs(i)-66)/57)**2))*Math.max(0,Math.cos(m)):0,b=(Math.sin(.052*y+i*.021)+.6*Math.sin(.104*y-.014*i))*Math.exp(-(((y-1010)/110)**2)),A=Ve.includes(t)?re((936-y)/108):0,w=Math.sin(m),M=Math.cos(m);return[d+v+((c?1.3:3.1)*b+A*26*w*w)*M,y,i+(2.3*b+A*(7+19*M*M))*w]};e.front=(d,y,i=0)=>{const[,m,,v,b]=ie(f,d),A=Math.asin(Math.max(-.999,Math.min(.999,y/b)));return p([m+v*Math.cos(A)+i,d,y],A)};const x=xe(f,14);e.loft(x,r,"waist",ce(t),{warp:p,n:48});const g=(d,y,i,m="cloth",v=3)=>e.loft(xe([ie(f,d),ie(f,d+y)],14).map(([b,A,w,M,S])=>[b,A,w,M+v,S+v]),i,"waist",m,{caps:!1,n:48,warp:p});if(g(h,7,c||Ve.includes(t)||t==="denim"?r:s),t==="linen"){for(const d of[-11,11])e.pipe(x.map(([y])=>e.front(y,d,3)),1.5,s,"waist");for(let d=944;d<1420;d+=74)e.oval(e.front(d,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(t==="breton"){for(let d=969;d<1340;d+=46)g(d,11,s,"cloth",1.7);g(1416,9,s,"cloth",2)}if(_t.includes(t)){g(h+2,41,s,"wool",2);const d=t==="rollneck"||t==="saffron";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[d?1493:1446,-4,0,d?80:86,d?79:87]],s,"body","wool",{n:32,caps:!1}),d&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],r,"body","wool",{caps:!1}),t==="henley"){for(const y of[-12,12])e.pipe([1427,1399,1360,1320].map(i=>e.front(i,y,4)),2,s);for(const y of[1401,1367,1333])e.oval(e.front(y,0,6),[3,6,6],ae,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],r,"body","wool",{n:24});for(const y of Me)e.pipe([[1426,65],[1384,52],[1307,47],[1206+y*34,53]].map(([i,m])=>e.front(i,m*y,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([i,m])=>e.front(i,m*y,5)),4,s)}}if(t==="fire"||t==="police")for(const d of t==="fire"?[872,1154]:[1015,1251])g(d,59,t==="fire"?Ke:ae),g(d+12,35,_e,"reflect",5);if(t==="fatigues"||t==="police"){g(954,58,ae,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(const d of Me)e.box(e.front(986,119*d,5),[69,97,65],ae,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],r,"body","twill");for(const d of Me)e.box(e.front(1233,d*82,2),[39,119,107],r,"body","twill",8),e.box(e.front(1270,d*83,21),[22,41,109],s,"body","cloth"),e.box(e.front(1323,d*82,6),[16,19,102],s),e.oval(e.front(1267,84*d,33),[3,6,6],ae,"body","rubber",10);e.pipe(xe([[995],[1410]],24).map(([d])=>e.front(d,0,5)),6,s),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],ae,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],$e,"head","metal")}if(a||l){const d=l?"#243052":"#f8f6eb";for(const i of Me){const m=xe([[i>0?990:1164,i>0?-104:0],[1270,i*48],[1395,i*89],[1426,i*73]],12),v=m.map(([b,A])=>e.front(b,A,5+(i>0?7:0)));for(let b=1;b<v.length;b++){const[A,w]=m[b],[M,S]=m[b-1],k=i>0?20:11;e.patch([e.front(A,w-29,k),e.front(A,w+29,k),e.front(M,S+29,k),e.front(M,S-29,k)],d,"body",ce(t))}for(const b of[-27,27])e.pipe(m.map(([A,w])=>e.front(A,w+b,i>0?21:12)),3.4,l?s:"#c6c2b6")}g(986,l?112:62,l?"#963e3c":ae,"silk",13),g(993,6,l?s:"#525d63","cloth",16);const y=e.front(1015,0,27);e.box(y,[41,58,73],l?s:ae,"body","silk",12);for(const i of Me)e.loft([[796-i*26,165,i*104,6,19],[932,171,i*83,10,22],[1020,161,i*19,9,19]],l?s:ae,"tie","silk",{shape:.45,n:14})}}function X1(e,t,o,r,[s,,n,,a]){const l=r?215:237,c=o==="silk"?39:o==="gi"?17:0,h=o==="surgeon"||o==="baker",f=o==="flight"?975:Ne[o]??(h?o==="surgeon"?1138:1008:c?890:802),p=r?"#cfa993":"#956950",x=[[803,-19,l+9,31,28],[852,-19,l+7,33,31],[926,-19,l+4,44,41],[986,-21,l+1,50,46],[1056,-21,l,43,44],[1123,-24,l-6,52,49],[1196,-24,l-16,60,53],[1260,-25,l-23,62,56],[1327,-24,l-29,67,58],[1376,-24,l-37,61,50],[1402,-23,l-47,48,39],[1417,-20,l-64,26,22]],g=[ie(x,f),...x.filter(v=>v[0]>f)];f>822&&e.loft([...x.filter(v=>v[0]<f),ie(x,f+12)].map(([v,b,A,w,M])=>[v,b,A*t,w,M]),p,"arm","skin");const d=c?"looseArm":"arm",y=xe(g,15).map(([v,b,A,w,M])=>{const S=c*(1-re((v-f)/380)),k=9+a+S+(o==="flight"?13*re((1320-v)/180):0)+(o==="saffron"?24*re((v-823)/49)*re((1370-v)/320):0);return[v,b-S*.45,t*(A+a*.65+S*.64),w+k,M+k]}),i=([v,b,A],w)=>{const M=Math.exp(-(((b-1065)/84)**2))+.45*Math.exp(-(((b-841)/51)**2)),S=b*.083+3*Math.cos(w+.4*t),k=(Math.sin(S)*3.1+Math.sin(S*1.65+2*w)*2)*M+(1.3+.4*Math.cos(b*.039))*Math.sin(6*w+b*.007);return[v+k*Math.cos(w),b+M*4*Math.sin(w*4+.01*b),A+k*Math.sin(w)]};e.loft(y,s,d,ce(o),{warp:i,n:28});function m(v,b,A,w="cloth",M=4){const S=k=>{const[,F,u,E,P]=ie(y,k);return[k,F,u,E+M,P+M]};e.loft([S(v),S(v+b)],A,d,w,{caps:!1,n:28})}if(m(f-4,Ne[o]?9:h?38:24,o==="business"?"#e3e8ed":o==="denim"?s:n),o==="breton")for(const v of[1291,1337])m(v,11,n);if(o==="silk"&&m(f+31,7,n,"silk"),o==="fire"||o==="police")for(const v of[908,1214])m(v,63,o==="fire"?Ke:n),m(v+12,37,_e,"reflect",7);if(o==="titan"){m(858,54,"#29444a","rubber"),m(1215,58,n);for(let v=977;v<1110;v+=24)m(v,11,"#475253","rubber");e.box([-6,964,t*(l+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(l+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(l+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(l+42)],[81,96,22],n,"arm","cloth",8);for(let v=0;v<3;v++)e.box([-15,1220+16*v,t*(l+54)],[49,5,4],o==="police"?_e:"#a19769","arm","reflect",1)}}function Q1(e,t,o,r,s){const n=["fire","titan","fatigues","police","flight"].includes(o),a=t*77,l=n?9:0,c=Ne[o]?"#dfd8c8":o==="titan"?"#303839":"#171720";Ne[o]?e.loft([[-20,-5,a,36,33],[33,-3,a,34,32],[133,-8,t*78,40,38]],s?"#cfa993":"#956950","leg","skin"):n||e.loft([[-20,-5,a,40,36],[9,0,a,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":c,"leg","wool");const h=([p,x,g,d])=>[p,x,a,g+l,d+l],f=Ct(t);e.loft([f,h([-74,52,107,47]),h([-63,52,107,47]),h([-58,51,106,46])],c,"foot","rubber",Et(f)),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(h),r,"foot","leather",{shape:.76}),n&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(h),r,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(h),o==="fire"?Ke:o==="titan"?"#bb4828":c,"leg","rubber",{caps:!1}));for(let p=0;p<(n?6:3);p++){const x=80-11*Math.min(p,3)+l,g=-20+p*12;e.pipe([[x-12,g,a-23],[x+4,g+2,a],[x-12,g+2,a+23]],2.3,o==="surgeon"?"#d2ddd6":c,n?"leg":"foot","rubber")}}function J1(e,t,o,r,[,s,n,a,l]){const c=o==="flight"||o==="saffron"||o==="silk"||o==="gi"||o==="fatigues",h=["fire","titan","fatigues","police","flight"].includes(o),f=o==="saffron"?89:h?103:o==="gi"?67:o==="linen"?111:o==="breton"?76:5,p=r?-3:0,g=xe([[f,-3,78,h?67:51,h?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([i,m,v,b,A])=>{const w=re((800-i)/260),M=p+l*(.25+.5*w)+(c?12*w:0),S=Ve.includes(o)?re((i-Dt[o]+8)/78):0,k=1-.51*S*S*(3-2*S);return[i,m,t*(v+.46*M),(b+M)*k,(A+.76*M)*k]}),d=([i,m,v],b)=>{const A=re((915-m)/200)*(c?1.45:.87),w=1.1*Math.exp(-(((m-435)/85)**2))+.85*Math.exp(-(((m-f-51)/56)**2)),M=m*.072+2.2*Math.cos(b*t+1.1)+.95*Math.cos(3*b+m*.042),S=A*(1.9*Math.sin(5*b+m*.005)+1.1*Math.cos(8*b-m*.007)+w*(2.8*Math.sin(M)+1.4*Math.sin(M*1.71+b)));return[i+S*Math.cos(b),m+w*4*Math.sin(b*3+m*.02),v+S*Math.sin(b)]};e.loft(g,s,"leg",ce(o),{n:28,warp:d});function y(i,m,v,b=5,A="cloth"){const w=M=>{const[,S,k,F,u]=ie(g,M);return[M,S,k,F+b,u+b]};e.loft([w(i),w(i+m)],v,"leg",A,{caps:!1,n:30})}if(o==="saffron"?(y(f-5,59,"#625744",10),y(f+49,8,s,11),e.box([-4,703,188*t],[127,123,17],"#73664e","leg","cloth",8),e.box([-4,754,198*t],[134,32,6],"#645841","leg","cloth",4)):y(f-4,21,c?n:s),(o==="fire"||o==="titan")&&(y(180,73,o==="fire"?Ke:n),y(198,35,_e,8,"reflect")),h){const[,i,m,v,b]=ie(g,617);if(e.box([i-10,620,m+t*(b+8)],[118,146,39],s,"leg",ce(o),10),e.box([i-10,668,m+t*(b+25)],[120,43,24],n,"leg","cloth",5),e.pipe([[i-48,659,m+t*(b+39)],[i+29,659,m+t*(b+39)]],2.5,_e,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([v-12,427,m],[26,78,59],n,"leg","rubber");for(let A=395;A<=465;A+=23)e.box([v+9,A,m],[9,9,73],ae,"leg","rubber")}}if(o==="flight"){if(t===1){for(const i of[372,469])y(i,23,"#4c3b2e",10,"leather");e.loft([[343,76,85,18,49],[381,83,85,32,69],[465,80,85,36,68],[514,73,85,21,49]],"#657174","leg","leather",{shape:.67,n:16});for(const i of[387,418,449,480])e.box([112,i,85],[14,16,88],"#333a3e","leg","rubber")}else{y(711,29,"#3a3029",11,"leather"),e.box([95,619,-105],[12,86,88],"#cebc98","leg");for(const i of[605,637])e.box([103,i,-103],[3,6,62],"#574941","leg")}e.pipe([[81,-11,t*118],[98,-4,t*79],[79,-10,t*39]],10,"#964933","foot","leather")}if(o==="business"||o==="gi"||o==="silk"){const i=o==="business"?0:t*Math.PI/2,m=g.filter(([v])=>v<820).map(([v,b,A,w,M])=>d([b+w*Math.cos(i),v,A+M*Math.sin(i)],i));e.pipe(m,o==="business"?1.5:3,o==="silk"?$e:s,"leg",ce(o))}Q1(e,t,o,a,r)}function eo(e,t){const o=t==="silk",r=o?"robe":"apron",s=o?"#106762":"#3b4752",n=o?148:471,l=xe([[n,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),c=([x,g,d],y)=>{const i=re((987-g)/(987-n)),m=(5+i*12)*(Math.sin(13*y+i*.95)+.48*Math.sin(21*y-i*.67));return[x+m*Math.cos(y),g+11*i*Math.sin(y*8),d+m*Math.sin(y)]},h={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:c};e.loft(l,s,r,ce(t),h);function f([x,g,d,y,i],m){return c([g+y*Math.cos(m),x,d+i*Math.sin(m)],m)}for(const x of[h.start,h.end])e.pipe(l.map(g=>f(g,x)),o?7:3,o?$e:"#e4d5ae",r,ce(t));const p=l.slice(0,2).map(([x,g,d,y,i])=>[x,g,d,y+2,i+2]);e.loft(p,o?$e:"#6f8589",r,ce(t),h)}function to(e,t,o,r=!1){const s=e==="F",n=E1(s,t);if(l1(n,o,t),r){const l=s?224:246;n.box([3,719,l],[142,11,72],"#18222c","arm","metal",4),n.box([3,725,l],[128,2,64],"#68a6ad","arm","reflect"),n.box([54,712,l-21],[19,4,19],"#101316","arm","rubber")}if(!t&&o)return n.finish();if(!it.includes(t))throw Error("Unknown outfit "+t);const a=[...Ot[t]];if(t==="business"&&s&&(a[0]=a[1]="#34324b"),n.loft(s?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],s?"#cfa993":"#976b55","head","skin"),t==="swim")W1(n,s);else if(t==="terracotta")K1(n,s);else{Z1(n,t,s,a),t==="saffron"&&Y1(n),t==="flight"&&n1(n,s);for(const l of Me)J1(n,l,t,s,a),X1(n,l,t,s,a);(t==="silk"||t==="baker")&&eo(n,t),Ve.includes(t)&&c1(n,t,s,a),["cardigan","overshirt","oxford","denim"].includes(t)&&i1(n,t,s,a),["business","surgeon","baker"].includes(t)&&G1(n,t,s),["titan","fire","police"].includes(t)&&_1(n,t,s)}return n.finish()}function oo(e,t,o,r,s=!1){const n=F1(e,t==="F",o,r),a=to(t,o,r,s),l=new Uint8Array(n.bytes.length+a.bytes.length);l.set(n.bytes),l.set(a.bytes,n.bytes.length);const c=new Uint32Array(n.indices.length+a.indices.length);c.set(n.indices);const h=n.bytes.length/24;return c.set(a.indices.map(f=>f+h),n.indices.length),{bytes:l,indices:c}}const no=(e,t,o)=>`
fn variate(seed:f32)->vec4f{
  return fract(sin((seed+1.)*vec4f(17.23,12.51,6.93,4.87))*1003.)-.5;
}
// Measured on the original surfaces. In the F scan the nose is 13 mm
// off the atlas centre. All displacements are continuous across UV seams.
fn sculpt(p:vec3f,interest:f32)->vec3f{
  let f=lens.female;
  let person=u32(lens.face)%12u;
  let side=p.z+select(.013,-.013,person==5u||person==8u)*f;
  let z=abs(side);
  let a=variate(lens.face);
  let b=variate(lens.face+44.);
  let lip=1.555-.017*f;
  let front=smoothstep(.035,.091,p.x)*smoothstep(1.471,1.521,p.y)*(1.-smoothstep(1.63,1.69,p.y));
  let eye=1.-smoothstep(.006,.035,abs(p.y-1.619));
  let nose=(1.-smoothstep(.002,.031,z))*(1.-smoothstep(.007,.043,abs(p.y-1.59+.014*f)));
  let mouth=(1.-smoothstep(.028,.052,z))*(1.-smoothstep(.005,.029,abs(p.y-lip)));
  let chin=1.-smoothstep(lip-.021,lip,p.y);
  let cheek=smoothstep(.012,.054,z)*(1.-smoothstep(.006,.042,abs(p.y-lip-.029)));
  let orbit=eye*smoothstep(.0,.024,z)*(1.-smoothstep(.041,.067,z));
  let id=select(1.,0.,lens.face<=.75);
  let shape=id*vec3f(.014*a.x*nose+.022*a.y*cheek+.013*a.z*chin+.007*b.z*orbit,
    .010*b.x*orbit+.007*b.y*mouth-.014*b.w*chin+.007*a.x*nose,
    side*(.32*a.w*mouth+.22*b.z*orbit+.26*b.y*chin+.38*b.x*nose));
  let effort=clamp(${t},0.,1.);
  let corner=mouth*smoothstep(.002,.029,z);
  let brow=orbit*smoothstep(1.616,1.637,p.y);
  let smile=id*clamp(.65*b.w-.25*f,-.55,.4)+.36*interest-.52*effort;
  let motion=vec3f(.003*cheek*smile,
    .009*corner*smile+.004*cheek*smile+.006*brow*(interest+effort)-.003*effort*chin,
    side*.11*smile*corner);
  let portrait=vec3f(.001*nose+.005*cheek+.002*chin-.002*orbit+.004*mouth,
    (.001+.068*(z-.034))*orbit+.001*mouth-.006*corner,side*(.044*cheek+.04*chin-.04*mouth));
  let ana=vec3f(.009*nose-.008*cheek+.007*chin-.005*orbit,
    (-.003-.073*(z-.034))*orbit-.009*chin-.004*mouth-.003*corner,side*(.12*nose+.095*orbit-.085*mouth));
  return front*(shape+motion+select(vec3f(0.),portrait,lens.face==.5)+select(vec3f(0.),ana,lens.face==.75));
}

// Only the native UV islands can have eyelids. Sample the actual adjacent
// skin as the lid travels across the eye. Time freezes with the solver.
fn lids(col:vec3f,uv:vec2f,layer:i32)->vec3f{
  let f=lens.female>.5;
  let size=select(256.,1024.,f);
  let right=uv.x>select(.5,.495,f);
  let centre=select(vec2f(select(90.,164.,right),191.),
    select(vec2f(482,839.5),vec2f(528,843.5),right),f);
  var q=uv*size-centre;
  q.y*=select(-1.,1.,f);
  if(abs(q.x)>14.||abs(q.y)>8.){return col;}
  let t=${e};
  let span=3.72+1.65*variate(lens.face+27.).z;
  let tick=fract(t/span+fract(.38+lens.face*.231))*span;
  let close=smoothstep(.0,.066,tick)*(1.-smoothstep(.085,.204,tick));
  // Balancing needs vision. Reserve the protective blink for ball impacts.
  let alarm=looking().z;
  let blink=select(max(close,min(.81,${t}*1.5)),close,${o})*(1.-alarm);
  // The two scans have opposite UV directions in both eyes. Move the
  // interior of the palpebral opening and leave its corners anchored.
  var tracked=col;
  let turn=looking().xy;
  let maskEye=1.-smoothstep(.46,1.,length(q/vec2f(11.,4.7)));
  let sampleUV=uv+vec2f(7.,-5.)*turn*select(-1.,1.,f)/size;
  if(maskEye>0.&&dot(turn,turn)>.00001){
    let colour=textureSampleLevel(fabrics,finish,sampleUV,layer,0.).rgb;
    tracked=mix(col,colour,maskEye);
  }
  if(alarm>.02&&f&&abs(q.x)<13.){
    let open=alarm*(1.-smoothstep(6.,13.,abs(q.x)))*(1.-smoothstep(4.,8.,abs(q.y)));
    let iris=textureSampleLevel(fabrics,finish,sampleUV-vec2f(0.,.27*open*q.y/size),layer,0.).rgb;
    return mix(tracked,iris,open);
  }
  if(blink<.015){return tracked;}
  let x=q.x/select(13.,11.,f);
  let y=q.y-1.9*x*x;
  let h=4.6*max(0.,1.-x*x);
  let edge=mix(-h,h,blink);
  let mask=(1.-smoothstep(.63,1.06,abs(x)))*(1.-smoothstep(h+.25,h+2.,abs(y)));
  let lidUV=uv+vec2f(0.,select(1.,-1.,f)*(y+h+1.6)/size);
  let lid=textureSampleLevel(fabrics,finish,lidUV,layer,0.).rgb;
  let lash=1.-smoothstep(.17,1.25,abs(edge-y));
  return mix(tracked,lid*(1.-.54*lash),mask*(1.-smoothstep(edge,edge+1.,y)));
}
fn complexion(base:vec3f,p:vec3f,layer:i32,uv:vec2f,skin:bool)->vec3f{
  let female=lens.female>.5;
  let id=u32(lens.face)%12u;
  let hair=select(layer==4,layer==0&&uv.x<.43&&uv.y>.71875&&p.y>1.39,female);
  if(hair){
    // A little of the original cream collar is baked into the very
    // tips of the scan. Keep its luminance out of the shortened bobs.
    let end=smoothstep(1.47,1.55,p.y);
    let fibre=mix(min(base,vec3f(.098,.053,.036)),base,end);
    if(lens.face==.5){return fibre*vec3f(.47,.44,.48);}
    if(lens.face==.75){return fibre*vec3f(.066,.087,.121)+vec3f(.004,.005,.007);}
    if(id<2u){return fibre;}
    let dye=array<vec3f,12>(
      vec3f(1),vec3f(1),vec3f(.86,.61,.48),vec3f(.89,.85,.88),
      vec3f(.48,.38,.35),vec3f(1.85,.9,.57),vec3f(.28,.30,.36),vec3f(.38,.30,.24),
      vec3f(.62,.46,.42),vec3f(2.2,1.43,.72),vec3f(1.23,1.13,1.05),vec3f(1.68,1.59,1.55))[id];
    let lift=array<f32,12>(1,1,.82,.59,1.2,.85,1.16,1.21,1.,.77,.59,.57)[id];
    let light=min(.29,dot(fibre,vec3f(.23,.68,.09)));
    return dye*pow(max(light,.0002),lift);
  }
  let native=select(layer==1||layer==2,layer==0,female);
  let extremity=p.y<.81&&abs(p.z)>.18;
  if(!skin&&(!native||(p.y<1.446&&!extremity))){return base;}
  let tint=array<vec3f,12>(
    vec3f(1.14,.96,.85),vec3f(1.07,.88,.79),vec3f(1.16,1.01,.93),vec3f(.66,.4,.31),
    vec3f(.81,.6,.47),vec3f(1.21,1.1,.99),vec3f(.39,.22,.16),vec3f(.53,.37,.28),
    vec3f(1.02,.84,.73),vec3f(1.28,1.16,1.12),vec3f(.52,.31,.22),vec3f(1.16,.95,.88))[id];
  var col=base*select(tint,vec3f(1),id<2u);
  var eyeUV=uv;
  // The fringe and forehead share a boundary. Lifting it adds skin
  // above the eyes. Keep the eyelids at their measured height rather
  // than stretching the pixels across the new strip of forehead.
  if(native&&(lens.face==.5||lens.face==.75)&&p.y>1.614&&p.x>.08){
    let u=uv.x*1024.;
    let top=840.+.089*(u-483.)-(p.y-1.618)*560.;
    let remap=vec2f(uv.x,max(top,834.)/1024.);
    let eyelid=textureSampleLevel(fabrics,finish,remap,layer,0.).rgb;
    let skinTone=textureSampleLevel(fabrics,finish,vec2f(506.,835.)/1024.,layer,0.).rgb;
    let forehead=mix(eyelid,skinTone,smoothstep(1.622,1.630,p.y));
    let repair=smoothstep(1.614,1.624,p.y)*smoothstep(.08,.115,p.x);
    col=mix(col,forehead,repair);
    eyeUV=mix(uv,vec2f(remap.x,top/1024.),repair);
  }
  // Rejoin the two scanned lip margins, preserving their native colour
  // and the surrounding philtrum. Local coordinates in the F atlas.
  // Mira2 closes her mouth at rest. Ana keeps a slight asymmetric smile.
  if(native&&(lens.face==.5||lens.face==.75)){
    let ana=lens.face==.75;
    let u=uv*1024.-vec2f(501.5,880.);
    let x=u.x/17.5;
    let y=u.y-.98*x;
    let seam=select(.4-1.35*x*x,-.7*x*x-.66*x,ana);
    let mask=(1.-smoothstep(.88,1.23,abs(x)))*(1.-smoothstep(5.5,9.,abs(y)));
    if(mask>0.){
      let span=max(0.,1.-x*x);
      let surprised=looking().z;
      let gap=mix(select(.0,.84,ana),2.37,surprised)*span;
      let opening=max(0.,2.37*span-gap);
      let d=y-seam;
      let slide=1.-smoothstep(.0,8.,abs(d));
      let offset=select(-1.,1.,d>0.)*opening*slide;
      let src=uv+vec2f(0.,(offset-seam*slide)/1024.);
      let lip=textureSampleLevel(fabrics,finish,src,layer,0.).rgb;
      let rose=1.-smoothstep(1.5,6.2,abs(y));
      let tint=mix(lip,lip*vec3f(.82,.64,.60),rose);
      let crease=(1.-smoothstep(.16,.96,abs(d)))*span*select(.76,.24,ana);
      let aperture=length(vec2f(x*1.42,(d-.4)/4.35));
      let parting=surprised*(1.-smoothstep(.79,1.07,aperture));
      col=mix(col,mix(tint*(1.-crease),vec3f(.053,.012,.012),.9*parting),mask);
    }
  }
  if(lens.face==.5){
    let cheek=1.-smoothstep(.012,.046,length(vec2f(p.y-1.58,abs(p.z+.013)-.053)));
    if(native&&p.x>.085&&p.y>1.623){
      let z=abs(p.z+.013);
      let arc=abs(p.y-1.638-.006*sin((z-.021)*76.));
      let mask=smoothstep(.009,.022,z)*(1.-smoothstep(.048,.069,z));
      col=mix(col,vec3f(.064,.030,.018),.74*mask*(1.-smoothstep(.001,.005,arc)));
    }
    col*=vec3f(1.06,.94,.87)+cheek*vec3f(.13,-.04,-.03);
  }
  if(lens.face==.75){
    col*=vec3f(.79,.648,.57);
    if(native&&p.x>.084&&p.y>1.52){
      let z=abs(p.z+.013);
      let band=(1.-smoothstep(.012,.041,abs(p.y-1.583)))*smoothstep(.009,.047,z);
      let spot=vec2f(p.z,p.y)*186.;
      let seed=flecks(vec3f(floor(spot),41.));
      let radius=length(fract(spot)-.5);
      col*=1.-.48*band*smoothstep(.66,.93,seed)*(1.-smoothstep(.06,.29,radius));
      let brow=abs(p.y-1.634-.007*sin((z-.014)*60.));
      let mask=smoothstep(.006,.019,z)*(1.-smoothstep(.048,.067,z));
      col=mix(col,vec3f(.024,.015,.013),.87*mask*(1.-smoothstep(.002,.006,brow)));
    }
  }
  if(native&&p.y>1.58&&p.y<1.65&&p.x>.055){return lids(col,eyeUV,layer);}
  return col;
}
`,so=`// Rest-space tailoring before pose. Keep measurements of the source
// for tissue lookup. Don't scale the shoe or move the planted ankle.
fn proportions(p:vec3f,arms:f32,legs:f32,hard:bool,athlete:bool)->vec3f{
  let l=lens.lengths;let b=lens.build;let h=lens.features;
  let y=p.y;
  let chest=smoothstep(1.02,1.33,y);
  let hips=smoothstep(.47,.86,y);
  let crown=smoothstep(1.405,1.53,y);
  let belt=smoothstep(.765,.982,y)*(1.-smoothstep(1.05,1.29,y));
  let girth=mix(1.,b.z,smoothstep(.116,.292,y));
  let side=sign(p.z);
  let shoulder=l.x*.001;
  let jaw=1.-smoothstep(1.51,1.61,y);
  let face=mix(h.x,h.y,jaw);
  let nose=smoothstep(.047,.106,p.x)*(1.-smoothstep(.018,.054,abs(p.z)));
  let headDepth=select(mix(1.,h.z,nose),1.,hard);
  let width=mix(mix(l.w,l.z,chest),select(face,1.,hard),crown);
  let depth=mix(mix(l.w,b.y,chest),headDepth,crown);
  var body=vec3f(p.x*mix(girth,depth,hips),
    y+shoulder*smoothstep(.9,1.345,y),p.z*mix(1.,width,hips));
  // Distribute girth around the trunk, with more abdominal volume
  // forward of the spine. Share that contour with the clothing.
  body.x+=p.x*belt*(b.x-l.w)*mix(.5,1.32,smoothstep(-.08,.08,p.x));
  body.z+=p.z*belt*(b.x-l.w)*.72+
    (p.z-side*.087)*(girth-1.)*(1.-hips);
  let z=select(.215,.237,athlete);
  let armScale=mix(1.,b.w,smoothstep(.8,1.19,y));
  let offset=(l.z-1.)*z+max(0.,b.x-l.z)*.089;
  let sleeve=vec3f((p.x+.021)*armScale-.021,
    1.346+shoulder+(y-1.346)*l.y,p.z+side*offset+(p.z-side*z)*(armScale-1.));
  return mix(body,sleeve,arms);
}
`,ao=`fn flecks(p:vec3f)->f32{
  let a=fract(p*.1031);
  let b=a+dot(a,a.yzx+33.33);
  return fract((b.x+b.y)*b.z);
}
`;async function ro(e,t){const[o,r,s,n]=new Uint32Array(t,0,4);let a=16+r*24+s*4;if(o!==826820428||a>t.byteLength||n<1||n>5)throw Error("Invalid clothed model.");const l=e.createTexture({size:[1024,1024,n],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),c=new DataView(t),h=document.createElement("canvas");h.width=h.height=1024;const f=h.getContext("2d");for(let p=0;p<n;p++){const x=c.getUint32(a,!0);a+=4;const g=await createImageBitmap(new Blob([new Uint8Array(t,a,x)]));a+=x;for(let d=0;d<8;d++){const y=1024>>d;f.clearRect(0,0,y,y),f.drawImage(g,0,0,y,y),e.queue.copyExternalImageToTexture({source:h},{texture:l,mipLevel:d,origin:[0,0,p]},[y,y])}g.close()}if(a!==t.byteLength)throw Error("Unexpected model trailer.");return{atlas:l,vertices:r,n:s}}const ct=[-.89,ht,2.82];function lo(e){return oo(e,qe.form,qe.look,qe.id)}const io=[0,4,8].map(e=>"vec4f("+qe.shape.slice(e,e+4).join(",")+")").join(","),co=Gt+$t+`
struct Fit {female:f32,face:f32,lengths:vec4f,build:vec4f,features:vec4f}
const lens=Fit(1.,${qe.face},${io});
const anchor=vec3f(${ct});
const heading=-.32;
struct Thread {xy:u32,zl:u32,n:u32,uv:u32,weights:u32,extra:u32}
struct Posed {pos:vec4f,n:vec4f}
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
struct Sweep {old:atomic<i32>,along:atomic<i32>}
@group(0) @binding(1) var<storage,read> cut:array<Thread>;
@group(0) @binding(2) var<storage,read_write> pose:array<Posed>;
@group(0) @binding(3) var<storage,read> model:array<Posed>;
@group(0) @binding(4) var<storage,read> indices:array<u32>;
@group(0) @binding(5) var<storage,read_write> result:Record;
@group(0) @binding(6) var fabrics:texture_2d_array<f32>;
@group(0) @binding(7) var finish:sampler;
@group(0) @binding(8) var<uniform> moth:vec4f;
@group(0) @binding(9) var<storage,read_write> sweep:Sweep;
@group(0) @binding(10) var occlusion:texture_depth_2d;
@group(0) @binding(11) var compare:sampler_comparison;
fn rest(v:Thread)->vec3f{
 return .0001*vec3f(vec3i(bitcast<i32>(v.xy<<16u)>>16u,bitcast<i32>(v.xy)>>16u,bitcast<i32>(v.zl<<16u)>>16u));
}
fn layerOf(v:Thread)->i32{return abs(bitcast<i32>(v.zl)>>16u)-2;}
fn turn(a:f32,v:vec2f)->vec2f{return cos(a)*v+sin(a)*vec2f(-v.y,v.x);}
fn yaw(v:vec3f,a:f32)->vec3f{return vec3f(turn(a,v.xz),v.y).xzy;}
fn pitch(v:vec3f,a:f32)->vec3f{return vec3f(turn(a,v.xy),v.z);}
fn watch()->vec2f{
 let d=yaw(moth.xyz-anchor-vec3f(.08,1.55,0),-heading);
 return vec2f(atan2(d.z,d.x),atan2(d.y,length(d.xz)));
}
fn looking()->vec3f{return vec3f(watch()*vec2f(.31,.36),0.);}
${so}
${ao}
${no("F.eye.w","0.","true")}

// One small performance for this encounter. The glove rises when the
// lamp moth dips beside Squibb. Both views and the query read this pose.
@compute @workgroup_size(64) fn dress(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&cut)){return;}
 let v=cut[id.x];let p=rest(v);
 let weights=unpack4x8unorm(v.weights);
 let extra=unpack4x8unorm(v.extra);
 let norm=unpack4x8snorm(v.n);
 let arms=weights.w+extra.x;
 let legs=dot(weights.xyz,vec3f(1.));
 let side=sign(p.z);
 let piece=i32(round(127.*norm.w));
 let hard=piece==${T1};
 let t=F.eye.w;
 let look=watch();
 var q=proportions(p,arms,legs,hard,extra.y>.5);
 var n=norm.xyz;
 if(p.y>1.46 && layerOf(v)<16){q+=sculpt(p,min(1.,abs(look.x)));}

 let shoulder=vec3f(-.009,1.346+lens.lengths.x*.001,side*.221);
 let elbow=shoulder+vec3f(-.012,-.291*lens.lengths.y,0.);
 let lift=1.-smoothstep(1.86,2.43,moth.y);
 let upper=select(-.17+.024*sin(t*1.51),.13+.44*lift,side>0.);
 let lower=select(.235,.92+.32*lift,side>0.);
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+pitch(arm-shoulder,upper),arms);
 n=mix(n,pitch(n,upper+lower*extra.x),arms);

 // Ease the wool cowl over her flight harness. The folds stay with
 // the chest while her jaw and goggles follow her head.
 let scarf=piece==1 && (layerOf(v)-16)/256==9;
 if(scarf){
   let hem=1.-smoothstep(1.35,1.47,p.y);
   q+=vec3f(.022*hem,.006,.09*p.z*hem);
 }
 let neck=vec3f(0.,1.442+lens.lengths.x*.001,0.);
 let nod=select(smoothstep(1.406,1.505,p.y)*(1.-arms),0.,scarf);
 let breath=sin(t*1.59+.3);
 let tilt=nod*(.69*look.y-.033+.018*breath);
 let swivel=nod*(.73*look.x+.038);
 q=neck+yaw(pitch(q-neck,tilt),swivel);
 n=yaw(pitch(n,tilt),swivel);
 let chest=smoothstep(.84,1.31,p.y)*(1.-legs)+arms*(1.-smoothstep(.84,1.31,p.y));
 let twist=chest*(-.038+.025*sin(t*.86));
 q=yaw(q,twist)+chest*vec3f(.012+.002*breath,.0035*breath,.012);
 n=yaw(n,twist);
 // Staggered feet. Keep both tread planes intact.
 q+=legs*(1.-smoothstep(.08,.88,p.y))*side*vec3f(.078,0.,.044);
 pose[id.x]=Posed(vec4f(anchor+yaw(q,heading),1.),vec4f(yaw(n,heading),0.));
}
// Project the posed costume along the key light into a 2.2 m square.
fn lightSpace(p:vec3f)->vec4f{
 let key=normalize(vec3f(.79,.54,-.62));
 let right=normalize(cross(vec3f(0.,1.,0.),key));
 let d=p-anchor-vec3f(0.,.83,0.);
 return vec4f(dot(right,d)/1.1,dot(cross(key,right),d)/1.1,.5-dot(key,d)*.4,1.);
}
@vertex fn suitDepth(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return lightSpace(model[i].pos.xyz);
}
fn visibility(p:vec3f,n:vec3f)->f32{
 let q=lightSpace(p+n*.0012);
 let uv=.5+q.xy*vec2f(.5,-.5);
 var value=0.;
 for(var i=-1;i<=1;i++){
   for(var j=-1;j<=1;j++){
     value+=textureSampleCompareLevel(occlusion,compare,uv+vec2f(f32(i),f32(j))*.0015,q.z-.0005);
   }
 }
 return value/9.;
}
struct Fabric {
 @builtin(position) pos:vec4f,@location(0) world:vec3f,@location(1) normal:vec3f,
 @location(2) uv:vec2f,@location(3) @interpolate(flat) layer:i32,@location(4) point:vec3f
}
@vertex fn dressed(@builtin(vertex_index) i:u32)->Fabric {
 let v=cut[i];let q=model[i];let p=q.pos.xyz;
 return Fabric(project(p-F.eye.xyz),p,q.n.xyz,unpack2x16float(v.uv),layerOf(v),rest(v));
}
@fragment fn lantern(f:Fabric)->@location(0) vec4f {
 let eye=normalize(F.eye.xyz-f.world);
 let face=cross(dpdy(f.world),dpdx(f.world));
 let surface=face*inverseSqrt(max(dot(face,face),1e-18));
 var n=normalize(f.normal);
 let mat=(f.layer-16)/256;
 let p=f.point;
 let detail=1.-smoothstep(.001,.006,length(fwidth(p)));
 let texel=textureSample(fabrics,finish,f.uv,0).rgb;
 var color=select(vec3f(.024,.036,.075),texel,f.layer>=0);
 if(f.layer>=16){
   n=normalize(n+select(-.32,.32,dot(n,surface)>=0.)*surface);
   if(dot(n,eye)<0.){n=-n;}
   let encoded=vec3f((f.uv-1.)*256.,f32((f.layer-16)%256))/255.;
   color=pow(max(encoded,vec3f(0)),vec3f(2.2));
   color*=1.+(flecks(floor(p*620.))-.5)*.19*detail;
 }
 color=complexion(color,p,f.layer,f.uv,mat==6);
 let key=normalize(moth.xyz-f.world);
 let rim=normalize(vec3f(-.54,.56,.72));
 let fill=normalize(vec3f(.43,.37,.76));
 let edge=pow(1.-sat(dot(n,eye)),3.);
 let sun=visibility(f.world,n);
 let light=vec3f(1.29,.71,.31)*sat(.08+dot(n,key))*(.09+.91*sun);
 let sky=vec3f(.12,.15,.25)*(.78+.51*n.y)+vec3f(.22,.30,.46)*sat(dot(n,fill));
 let orange=vec3f(1.84,.49,.16)*sat(dot(n,rim));
 let glass=mat==7||(mat==5 && p.y>1.65 && p.x>.12);
 let polished=mat==2||glass;
 let gloss=select(select(.02,.068,mat==5),.89,polished);
 let glint=pow(sat(dot(n,normalize(key+eye))),select(29.,70.,polished))*gloss;
 let gold=vec3f(1.,.63,.28);
 let reflection=reflect(-eye,n);
 if(glass){
   // Brass frame around dark convex sky glass. A broad cool strip
   // and amber windows travel across each lens as the head turns.
   let skyLine=smoothstep(-.3,.75,reflection.y);
   color+=skyLine*vec3f(.018,.12,.21);
   let band=exp(-190.*pow(abs(reflection.y-.45),2.));
   let row=smoothstep(.36,.64,cos(47.*reflection.z+f.world.z*33.));
   color+=band*row*vec3f(.94,.39,.085);
 }
 if(mat==9 && p.y<1.5){
    let fold=sin(185.*p.y+41.*p.x+23.*p.z+sin(29.*p.z));
    color*=vec3f(.48,.72,.88)*(.9+.12*fold);
 }
 let lamp=select(0.,pow(sat(dot(reflection,fill)),43.),polished);
 let ambient=mix(.24,1.,smoothstep(0.,.165,f.world.y));
 let shade=ambient*(color*(light+sky+orange)+gold*glint*sun+vec3f(1.,.43,.18)*lamp+
   edge*(orange*.24+sky*.13));
 return vec4f(pow(max(vec3f(0.),shade),vec3f(.4545)),1.);
}
`,fo=`
fn edge2(v:vec3f,e:vec3f)->f32{
 let d=v-e*sat(dot(v,e)/max(dot(e,e),1.e-24));
 return dot(d,d);
}
fn gap(p:vec3f,a:vec3f,b:vec3f,c:vec3f)->f32{
 let ab=b-a;let bc=c-b;let ca=a-c;let normal=cross(ab,-ca);
 let x=p-a;let y=p-b;let z=p-c;
 let nn=dot(normal,normal);
 if(nn>1.e-22 && dot(cross(ab,x),normal)>=0. && dot(cross(bc,y),normal)>=0. && dot(cross(ca,z),normal)>=0.){
   return abs(dot(normal,x))*inverseSqrt(nn);
 }
 return sqrt(min(edge2(x,ab),min(edge2(y,bc),edge2(z,ca))));
}
@compute @workgroup_size(64) fn query(@builtin(global_invocation_id) id:vec3u){
 let i=3u*id.x;
 if(i>=arrayLength(&indices)){return;}
 let eye=F.eye.xyz;let dir=F.fw.xyz;let old=F.previous.xyz;
 let travel=length(old-eye);
 let centre=anchor+vec3f(0.,.84,0.)-eye;
 // Skip even the triangle loads for distant, off-axis views.
 let closest=centre-dir*max(0.,dot(centre,dir));
 if(dot(closest,closest)>1.44 && length(centre)>max(4.2,travel+1.3)){return;}
 let a=model[indices[i]].pos.xyz;
 let b=model[indices[i+1u]].pos.xyz;
 let c=model[indices[i+2u]].pos.xyz;
 let box=length(max(max(min(a,min(b,c))-eye,eye-max(a,max(b,c))),vec3f(0)));
 if(box<3.){
   let d=gap(eye,a,b,c);
   atomicMin(&result.gap,(u32((20.+d)*10000.)<<4u)|7u);
 }
 if(travel>0. && box<travel+.06){
   atomicMin(&sweep.old,i32(gap(old,a,b,c)*1e6));
   var best=.055;
   for(var j=1;j<=8;j++){
     best=min(best,gap(mix(old,eye,f32(j)*.125),a,b,c));
   }
   atomicMin(&sweep.along,i32(best*1e6));
 }
 let ab=b-a;let ac=c-a;let h=cross(dir,ac);
 let den=dot(ab,h);
 if(abs(den)<=1.e-11){return;}
 let q=cross(eye-a,ab);
 let u=dot(eye-a,h)*sign(den);
 let v=dot(dir,q)*sign(den);
 let t=dot(ac,q)*sign(den);
 if(u>=0. && v>=0. && u+v<=abs(den) && t>0.){
    atomicMin(&result.ray,(u32(min(t/abs(den),20000.)*1000.)<<4u)|7u);
 }
}
`;async function po({device:e,hdr:t,asset:o,make:r,bind:s,frames:n,flame:a,measurement:l,sweep:c,url:h}){const f=await fetch(h??"../picture-house/heath-human-F.bin");if(!f.ok)throw Error("Could not load Ana’s Heath scan ("+f.status+").");const p=await f.arrayBuffer(),{atlas:x}=await ro(e,p),{bytes:g,indices:d}=lo(p),y=GPUBufferUsage,i=o("Ana · tailored rest mesh",g,y.STORAGE),m=o("Ana · triangles",d,y.INDEX|y.STORAGE),v=g.length/24,b=r("Ana · posed vertices",v*32,y.STORAGE),A=e.createShaderModule({code:co+fo,label:"Orchid Walk · Ana"}),w=(await A.getCompilationInfo()).messages.filter(T=>T.type==="error");if(w.length)throw Error("Ana "+w[0].lineNum+" "+w[0].message);const M=T=>e.createComputePipelineAsync({layout:"auto",compute:{module:A,entryPoint:T}}),[S,k,F,u]=await Promise.all([M("dress"),M("query"),e.createRenderPipelineAsync({layout:"auto",vertex:{module:A,entryPoint:"suitDepth"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less",depthBias:1,depthBiasSlopeScale:1.25}}),e.createRenderPipelineAsync({layout:"auto",vertex:{module:A,entryPoint:"dressed"},fragment:{module:A,entryPoint:"lantern",targets:[{format:t}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})]),E=e.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),P=x.createView({dimension:"2d-array"}),j=s(S,[n[0],i,b,null,null,null,null,null,a]),_=s(k,[n[0],null,null,b,m,l,null,null,null,c]),U=s(F,[null,null,null,b]),z=e.createTexture({size:[1024,1024],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}).createView(),C=e.createSampler({minFilter:"linear",magFilter:"linear",compare:"less-equal"}),R=n.map(T=>s(u,[T,i,null,b,null,null,P,E,a,null,z,C]));return{triangles:d.length/3,sense(T){T.setPipeline(S),T.setBindGroup(0,j),T.dispatchWorkgroups(Math.ceil(v/64)),T.setPipeline(k),T.setBindGroup(0,_),T.dispatchWorkgroups(Math.ceil(d.length/192))},light(T){const I=T.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:z,depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});I.setPipeline(F),I.setBindGroup(0,U),I.setIndexBuffer(m,"uint32"),I.drawIndexed(d.length),I.end()},render(T,I){T.setPipeline(u),T.setBindGroup(0,R[I]),T.setIndexBuffer(m,"uint32"),T.drawIndexed(d.length)}}}function ho(){const e=[],t=[],o=[],r=new Yt,s=new Zt(.5,14,10),n=new vt(.5,.5,1,16),a=new vt(.5,.5,1,6),l=new ne(0,1,0),c=new ne,h=new ne,f=[.78,.42,.15],p=[.34,.173,.128],x=[.062,.079,.128],g=[.145,.218,.283],d=[.14,1.2,1.57],y=[2.5,1.25,.36],i=[1.86,.19,.37],m=(z=0,C=0)=>new Je().setFromEuler(new Qt(C,z,0,"YXZ"));function v(z,C,R,T,I,D,q,V,B=0,Q=m()){const Y=z.attributes.position,te=z.attributes.normal,L=e.length/10;for(let H=0;H<Y.count;H++)c.set(Y.getX(H)*I,Y.getY(H)*D,Y.getZ(H)*q).applyQuaternion(Q),h.set(te.getX(H)/I,te.getY(H)/D,te.getZ(H)/q).normalize().applyQuaternion(Q),e.push(C+c.x,R+c.y,T+c.z,h.x,h.y,h.z,...V,B);for(const H of z.index.array)t.push(L+H)}function b(...z){v(r,...z)}function A(...z){v(s,...z)}function w(z,C,R,T,I=0,D=a){const q=new ne(...z).lerp(new ne(...C),.5),V=new ne(...C).sub(new ne(...z));v(D,...q.toArray(),R,V.length(),R,T,I,new Je().setFromUnitVectors(l,V.normalize()))}function M(z,C,R,T,I,D){o.push(z,C,R,0,T*.5,I*.5,D*.5,0)}let S=8129;const k=()=>((S=Math.imul(S,1664525)+1013904223|0)>>>0)/4294967296;function F(z,C,R,T,I,D=!1){const q=[.038+.043*k(),.064+.051*k(),.127+.066*k()];b(z,T*.5,C,R,T,I,q,D?4:3),M(z,T*.5,C,R,T,I);for(let B=0;B<=4;B++)b(z+R*(B/4-.5),T*.5,C+I*.5,.19,T+.4,.4,g);const V=2+Math.floor(k()*5);for(let B=0;B<V;B++){const Q=T*(.21+.7*B/V);b(z,Q,C,R+.42,.44,I+.45,x),(B===V-1||B===1)&&b(z,Q+.13,C,R+.44,.055,I+.48,B===1?d:i,2)}for(let B=0;B<3;B++)b(z,T+.75+B*1.35,C,R*(.94-.19*B),1.51,I*(.94-.17*B),q,B===1?3:0);w([z,T,C],[z,T+7,C],.105,g),A(z,T+7,C,.28,.32,.28,i,2)}F(9,-33,10.8,26,8,!0),F(-4,-43,11,19,9),F(-14,-33,6,23,9);for(const z of[-1,1]){for(let C=0;C<8;C++)F(z*(16+5*k()),22-C*9,7+k()*4,10+k()*28,8);for(let C=0;C<9;C++)F(z*(27+16*k()),24-C*10,9+k()*5,20+k()*50,9);for(let C=0;C<5;C++)F(z*(6+C*10),-58-12*k(),9,30+k()*28,10);F(6*z,34,11,21+k()*17,10)}function u(z,C,R,T,I){let D;for(let q=0;q<=T;q++){const V=q/T,B=z.map((O,N)=>O*(1-V)+C[N]*V);B[1]-=4*R*V*(1-V),D&&w(D,B,.022,x),D=B;const[Q,Y,te]=B,L=I&&q%3===1,H=L?.29:.092;if(v(a,Q,Y-H*.5,te,.036,H,.036,g),L){v(n,Q,Y-H-.21,te,.32,.46,.32,q%2?i:y,6);for(const O of[-.24,.24])v(n,Q,Y-H-.21+O,te,.34,.055,.34,p);w([Q,Y-H-.42,te],[Q,Y-H-.69,te],.033,i)}else A(Q,Y-H-.06,te,.112,.16,.112,q%8===0?d:y,2)}}for(const z of[-1,1]){for(const C of[-12,-3,5]){const R=6.7*z;w([R,0,C],[R,5.8,C],.112,g),M(R,2.9,C,.13,5.8,.13),v(n,R,5.68,C,.24,.31,.24,f)}u([6.7*z,5.5,5],[6.7*z,5,-3],.69,13,!0),u([6.7*z,5,-3],[6.7*z,5.4,-12],.75,14,!0),u([3.8*z,5.28,6],[7.1*z,3.82,-2],.52,14,!1)}u([-11,7.2,-12],[11,7.5,-12],1.65,30,!0),u([-12,9.8,-17],[12,8.1,-17],2,44,!1),u([-8,7.7,1.1],[8,6.8,1.1],1.26,27,!1);const E=z=>[z,7.6+.073*z,-18+.52*z];for(let z=0;z<=25;z++){const C=-27+z*2.2,[R,T,I]=E(C),D=q=>[R-.52*Math.cos(q)*1.13,T+1.27*Math.sin(q),I+Math.cos(q)*1.13];for(let q=0;q<20;q++)w(D(q*Math.PI/10),D((q+1)*Math.PI/10),.088,g);z%5===0&&w([C,0,I],[C,T-1,I],.45,g)}for(const z of[-1.24,1.24,-1.07]){const C=R=>E(R).map((T,I)=>I===1?T+z:T);w(C(-27),C(28),z===-1.24?.32:.067,z===-1.07?d:g,z===-1.07?2:0)}const P=E(0);A(...P,5.3,1.48,1.46,[.36,.48,.61],7,m(-.48)),A(P[0],P[1]+.14,P[2],4.84,.8,1.56,[1.55,.7,.17],8,m(-.48));const j=[];for(const z of[-1,1])for(let C=0;C<6;C++)j.push({x:z*6.9,z:4.18-C*3.06,ry:-z*Math.PI/2,s:k(),colour:[2,0,1,3,2,4][C],kind:["bowls","lamps","crates","jars","bowls","lamps"][C]});for(let z=0;z<5;z++)j.push({x:(z-2)*3,z:-14.4,ry:0,s:k(),colour:z,kind:"lamps"});const _=Xt({stalls:j});for(const[z,C,R]of[["boxes",r,0],["strips",r,2],["cylinders",n,5],["lamps",s,2],["lanterns",n,6]])for(const T of _[z]){const I=z==="lamps",D=I?y:T.tint;v(C,T.x,T.y+(z==="cylinders"?T.sy/2:0),T.z,T.sx,T.sy,T.sz,D,R,m(T.ry)),z==="boxes"&&T.sy===1&&M(T.x,T.y,T.z,T.ry?T.sz:T.sx,T.sy,T.ry?T.sx:T.sz)}for(const z of _.awnings){const C=m(z.ry,z.rx);v(r,z.x,z.y,z.z,z.sx,.042,z.sz,z.tint,1,C);const R=new ne(0,-.066,z.sz/2).applyQuaternion(C);A(z.x+R.x,z.y+R.y,z.z+R.z,z.sx*1.05,.29,.05,z.tint,1,m(z.ry))}for(const z of j){const C=m(z.ry),R=(T,I,D)=>new ne(T,I,D).applyQuaternion(C).add(new ne(z.x,0,z.z)).toArray();b(...R(0,1.86,.8),1.11,.26,.042,p,0,C);for(let T=0;T<7;T++)b(...R(T*.13-.39,1.86,.832),.07,.064+.09*k(),.018,f,2,C);for(let T=0;T<12;T++)b(...R((T-5.5)*.199,.47,.556),.174,.8,.025,[.41,.124+.06*k(),.051],0,C);if(z.kind==="crates")for(let T=0;T<30;T++)A(...R((k()-.5)*2,1.32+k()*.11,k()*.6-.3),.18,.16,.18,T%2?[.88,.36,.02]:[.64,.07,.02])}const U=[];for(const[z,C]of[[-4.14,.55],[4.1,-.62],[-4.9,-4.2],[4.85,3.5]])v(n,z,.56,C,.24,1.12,.24,g),v(n,z,.085,C,.73,.17,.73,x),v(n,z,1.11,C,.79,.14,.79,p),v(n,z,1.33,C,.26,.28,.26,y,6),A(z,1.5,C,.28,.09,.28,f),M(z,.58,C,.62,1.16,.62),U.push(z,C,.56,.56);for(const z of[-1,1])A(z*.069,.035,0,.163,.105,.012,[3.9,1.69,.27],9,new Je().setFromAxisAngle(new ne(0,0,1),z*.61)),A(z*.049,-.025,0,.108,.065,.009,[2.4,.46,.13],9),A(z*.096,.059,.008,.037,.036,.01,[.62,.073,.04],9),w([0,.044,0],[z*.03,.095,.02],.004,y,9);return A(0,0,.006,.026,.13,.026,[3.7,2.54,.39],9),{contacts:U,vertices:new Float32Array(e),indices:new Uint32Array(t),solids:new Float32Array(o)}}const uo=Nt+`
// Materials authored in display RGB with headroom. Preserve falloff before bloom.
@group(0) @binding(6) var<uniform> moth:vec4f;
@group(0) @binding(7) var<storage,read> shadows:array<vec4f>;
struct Vary {
 @builtin(position) clip:vec4f,
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) @interpolate(flat) ink:vec4f
}
@vertex fn setVS(@location(0) a:vec3f,@location(1) n:vec3f,@location(2) ink:vec4f)->Vary {
 var p=a;
 let kind=i32(ink.a);
 if(kind==9){
   let wing=.63+.61*sin(17.*F.eye.w);
   let turn=.47+.36*sin(F.eye.w*2.);
   let x=a.x*cos(wing);
   let z=a.z+abs(a.x)*sin(wing);
   p=moth.xyz+vec3f(x*cos(turn)+z*sin(turn),a.y,z*cos(turn)-x*sin(turn));
 }
 if(kind==7||kind==8){
   let x=fract(F.eye.w*.057+.38)*54.-27.;
   p+=x*vec3f(1.,.073,.52);
 }
 return Vary(project(p-F.eye.xyz),p,n,ink);
}
fn heart(x:i32,y:i32)->bool{
 let u=abs(x);
 return (y==4&&u>=2&&u<=3)||(y==3&&u>=1&&u<=4)||(y<=2&&y>=-6&&u<=min(5,6+y));
}
fn mist(c:vec3f,p:vec3f)->vec3f{
 let v=p-F.eye.xyz;
 let orange=pow(sat(.5+.5*dot(normalize(v),vec3f(-.72,.03,-.69))),5.);
 let dust=mix(vec3f(.16,.343,.503),vec3f(.62,.34,.23),orange);
 return mix(c,dust,(1.-exp(-.034*max(0.,length(v)-6.)))*.87);
}
@fragment fn setFS(s:Vary)->@location(0) vec4f{
 let p=s.p;
 let n=normalize(s.n);
 let kind=i32(s.ink.a);
 let ambient=.62+.23*n.y;
 let facing=sat(dot(n,normalize(vec3f(-.5,.46,.35))));
 let shine=pow(sat(dot(reflect(normalize(p-F.eye.xyz),n),F.sun.xyz)),12.);
 let nearLamp=exp(-abs(abs(p.x)-6.)*.88)*(.66+.34*cos((p.z-1.12)*2.05));
 let light=vec3f(.57,.69,.9)*ambient+vec3f(1.,.53,.18)*(facing*.46+nearLamp*1.38);
 var c=s.ink.rgb*light+vec3f(.11,.26,.37)*shine;
 if(kind==1){
  c=s.ink.rgb*(.79+.14*cos(p.x*32.+p.z*32.))*vec3f(1.,.78,.61);
 }else if(kind==2||kind==8||kind==9){c=s.ink.rgb;}
 else if(kind==6){
   c=s.ink.rgb*(.98+.19*cos(p.y*94.))*(.9+.24*max(0.,n.y));
 }else if(kind==5||kind==7){
   c+=vec3f(.074,.18,.26)+shine*vec3f(.58,.39,.214);
 }else if(kind==3||kind==4){
  let pt=vec2f(select(p.z,p.x,abs(n.z)>.5)-9.,p.y-15.);
  let cell=pt*vec2f(1.31,1.09)+.5;
  let id=vec2i(floor(cell));
  let r=abs(fract(cell)-.5);
  let pane=1.-smoothstep(.326,.381,max(r.x,r.y));
  let h=h3(vec3i(id,i32(round(dot(n,p)*5.))));
  let lit=rand(h);
  let section=rand(h3(vec3i(vec2i(floor(cell/vec2f(4.,6.))),16)));
  let tone=mix(vec3f(1.58,.793,.26),vec3f(.145,.796,1.15),step(.53,section));
  let colour=mix(tone,vec3f(1.,.13,.46),step(.86,section));
  c+=vec3f(.018,.031,.055)*(.5+.5*sin(p.y*6.85));
  c+=pane*select(.022,.31+.49*rand(h+3u),lit>.87-.12*section)*colour;
  if(kind==4&&abs(n.z)>.5&&abs(id.y)<8){
    c=s.ink.rgb*.55;
    if(heart(id.x,id.y)){c+=vec3f(2.4,.46,.93)*(.41+.9*pane)*(.9+.09*sin(F.eye.w*1.6));}
  }
 }
 if(kind==0){c*=.85+.31*noise3(p*vec3f(13.,.6,13.));}
 return vec4f(mist(c,p),1.);
}

@fragment fn vault(s:Canvas)->@location(0) vec4f{
 let ray=view(s.uv);
 let a=sat(ray.y);
 let dusk=pow(sat(.5+.5*dot(ray,vec3f(-.66,0.,-.74))),5.);
 let low=mix(vec3f(.27,.418,.548),vec3f(1.,.482,.163),dusk);
 let blue=mix(vec3f(.047,.153,.275),vec3f(.018,.036,.115),a);
 var sky=mix(low,blue,smoothstep(.02,.51,a));
 let nebula=clouds(ray*vec3f(3.,18.,3.)/(.5+a));
 sky+=vec3f(.52,.227,.147)*(.22+dusk)*(nebula-.28);
 sky+=pow(rand(h3(vec3i(ray*480.))),560.)*smoothstep(.15,.59,a);
 sky=saturn(ray,sky,.32);
 return vec4f(sky,1.);
}

@group(0) @binding(1) var picture:texture_2d<f32>;
@group(0) @binding(2) var mirror:texture_2d<f32>;
@group(0) @binding(3) var depth:texture_depth_2d;
@group(0) @binding(4) var linearFilter:sampler;
@group(0) @binding(5) var blur:texture_2d<f32>;
fn occlusion(p:vec2f)->f32{
 var o=1.;
 for(var i=0u;i<arrayLength(&shadows);i++){
   let v=(p-shadows[i].xy)/shadows[i].zw;
   o*=1.-.88*exp(-dot(v,v));
 }
 return o;
}
fn paving(x:vec2f,uv:vec2f,rd:vec3f)->vec3f{
 let p=vec3f(x.x,0.,x.y);
 let slab=x/vec2f(2.3,1.64)+vec2f(floor(x.y/1.64)*.5,0.);
 let grid=abs(fract(slab)-.5);
 let edge=max(grid.x,grid.y);
 let joint=smoothstep(.49,.498,edge);
 let coarse=noise3(p*.49);
 let fine=noise3(p*18.);
 let frost=noise3(p*76.);
 let wet=smoothstep(.33,.76,.75*coarse+.25*noise3(p*2.4)+.16*(fine-.5));
 let rough=1.-wet;
 let offset=vec2f(frost-.5,fine-.5)*(.003+.022*rough+.015*joint);
 let refl=textureSampleLevel(mirror,linearFilter,uv+offset,0.).rgb;
 let strip=exp(-pow(abs(abs(x.x)-5.7),2.)*.24);
 let a=vec3f(.15,.221,.298)*(.72+.38*coarse)+strip*vec3f(.52,.208,.069)*(.68+.22*cos(x.y*2.06));
 let seam=(smoothstep(.48,.492,edge)-joint);
 let shade=occlusion(x);
 let spec=.21+.51*wet+.21*pow(1.-abs(rd.y),4.);
 let snow=smoothstep(.74,1.,frost*.5+fine*.36+coarse*.38-.13*wet);
 var c=mix(a,refl,spec)*(.78+.32*fine+.08*frost);
 c+=vec3f(.22,.28,.34)*snow+.092*seam;
 c*=shade*(1.-.5*joint);
 return mist(c,p);
}
// A reduced image carries the luminance of the lamps across the silhouette.
@fragment fn sparks(s:Canvas)->@location(0) vec4f{
 let uv=s.uv*vec2f(.5,-.5)+.5;
 let dx=1./vec2f(textureDimensions(picture));
 var c=vec3f(0.);
 for(var x=-1;x<=1;x++){
  for(var y=-1;y<=1;y++){
    let a=textureSampleLevel(picture,linearFilter,uv+vec2f(f32(x),f32(y))*dx*1.5,0.).rgb;
    c+=a*smoothstep(.72,1.38,max(a.x,max(a.y,a.z)));
  }
 }
 return vec4f(c/9.,1.);
}
fn glow(uv:vec2f,axis:vec2f)->vec3f{
 var sum=vec3f(0.);
 var weight=0.;
 for(var i=-8;i<=8;i++){
   let k=f32(i);
   let w=exp(-k*k*.0625);
   sum+=textureSampleLevel(blur,linearFilter,uv+k*axis,0.).rgb*w;
   weight+=w;
 }
 return sum/weight;
}
@fragment fn streak(s:Canvas)->@location(0) vec4f{
 return vec4f(glow(s.uv*vec2f(.5,-.5)+.5,vec2f(1./f32(textureDimensions(blur).x),0.)),1.);
}
@fragment fn finish(s:Canvas)->@location(0) vec4f{
 let d=view(s.uv);
 let uv=s.uv*vec2f(.5,-.5)+.5;
 let t=textureLoad(depth,vec2i(s.pos.xy),0);
 let beyond=.018/max(t*dot(d,F.fw.xyz),.00000001);
 let floorDist=F.eye.y/max(.000001,-d.y);
 let ground=d.y<0.&&floorDist<beyond;
 var c=textureSampleLevel(picture,linearFilter,uv,0.).rgb;
 if(ground){c=paving(F.eye.xz+floorDist*d.xz,uv,d);}
 let bloom=glow(uv,vec2f(0.,1./f32(textureDimensions(blur).y)));
 c+=bloom*select(.95,.19,ground);
 // Flakes cross the view in world space. Seed each sheet by depth.
 for(var j=0;j<4;j++){
   let dist=2.4+4.55*f32(j);
   if(dist>min(floorDist,beyond)){break;}
   let v=d*dist+F.eye.xyz;
   let speed=.27+.11*f32(j);
   let q=v.xy*vec2f(.84,.78)+vec2f(.12*F.eye.w+.16*sin(F.eye.w*.94+v.y),F.eye.w*speed)+v.z*.24;
   let h=h3(vec3i(vec2i(floor(q)),j));
   let f=fract(q)-.14-.72*vec2f(rand(h),rand(h+1u));
   let lum=pow(rand(h+2u),3.);
   c+=vec3f(.75,.89,1.)*lum*(1.-smoothstep(.002,.007+.008*lum,length(f)))*.91;
 }
 let grain=rand(h3(vec3i(vec2i(s.pos.xy),99)))-.5;
 let shoulder=max(c-vec3f(.74),vec3f(0.));
 c=min(vec3f(.74),c)+.26*(1.-exp(-shoulder*3.8));
 c*=1.02-.125*dot(s.uv,s.uv);
 return vec4f(c+.014*grain,1.);
}
`,mo=Vt+`
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
struct Bounds {centre:vec4f,extent:vec4f}
@group(0) @binding(1) var<storage,read> solids:array<Bounds>;
@group(0) @binding(2) var<storage,read_write> result:Record;
fn boxGap(d:vec3f,e:vec3f)->f32{
 let a=abs(d)-e;
 return length(max(a,vec3f(0.)))+min(max(a.x,max(a.y,a.z)),0.);
}
fn hit(p:vec3f,d:vec3f,e:vec3f)->vec2f{
 let inv=1./select(vec3f(1.e-10),d,abs(d)>vec3f(1.e-10));
 let a=(-e-p)*inv;let b=(e-p)*inv;
 let low=min(a,b);let high=max(a,b);
 return vec2f(max(low.x,max(low.y,low.z)),min(high.x,min(high.y,high.z)));
}
@compute @workgroup_size(32)
fn check(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&solids)){return;}
 let b=solids[id.x];
 let v=F.eye.xyz-b.centre.xyz;
 let e=b.extent.xyz;
 let gap=boxGap(v,e);
 atomicMin(&result.gap,(u32(clamp(20.+gap,0.,1000.)*10000.)<<4u)|14u);
 let prior=F.previous.xyz-b.centre.xyz;
 let seg=hit(prior,v-prior,e+.06);
 if(seg.x<1. && seg.y>0. && seg.x<seg.y && (seg.x>0. || gap<boxGap(prior,e)-.0001)){atomicOr(&result.blocked,8u);}
 let ray=hit(v,F.fw.xyz,e);
 if(ray.x>=0. && ray.x<=ray.y){atomicMin(&result.ray,(u32(min(ray.x,20000.)*1000.)<<4u)|14u);}
}
`;async function xo({device:e,format:t,measurement:o,uniform:r,make:s,write:n,anaURL:a}){const l="rgba16float",c=ho(),h=GPUBufferUsage;function f(L,H,O){const N=s(L,H.byteLength,O|h.COPY_DST);return n(N,H),N}const p=f("Orchid Walk",c.vertices,h.VERTEX),x=f("Orchid indices",c.indices,h.INDEX),g=f("Orchid obstacles",c.solids,h.STORAGE),d=s("Mirror frame",192,h.UNIFORM|h.COPY_DST),y=e.createSampler({minFilter:"linear",magFilter:"linear"}),i=Wt(e,l,o),m=e.createShaderModule({code:uo,label:"Orchid Walk · Lanterns"}),v=e.createShaderModule({code:mo,label:"Orchid Walk · Ranges"});for(const L of[m,v]){const H=(await L.getCompilationInfo()).messages.filter(O=>O.type==="error");if(H.length)throw Error("Orchid Walk "+H[0].lineNum+" "+H[0].message)}const b=(L,H)=>e.createBindGroup({layout:L.getBindGroupLayout(0),entries:H.flatMap((O,N)=>O?[{binding:N,resource:O instanceof GPUBuffer?{buffer:O}:O}]:[])}),A={arrayStride:40,attributes:["float32x3","float32x3","float32x4"].map((L,H)=>({format:L,shaderLocation:H,offset:H*12}))};function w(L,H=!1,O=!1){return e.createRenderPipelineAsync({layout:"auto",label:L,vertex:{module:m,entryPoint:O?"setVS":"screen",buffers:O?[A]:[]},fragment:{module:m,entryPoint:L,targets:[{format:L==="finish"?t:l}]},...H?{depthStencil:{format:"depth32float",depthCompare:O?"greater":"always",depthWriteEnabled:O}}:{}})}const[M,S,k,F,u,E,P]=await Promise.all([i,w("vault",!0),w("setFS",!0,!0),w("sparks"),w("streak"),w("finish"),e.createComputePipelineAsync({layout:"auto",compute:{module:v,entryPoint:"check"}})]),j=b(P,[r,g,o]),_=s("Lamp moth",16,h.UNIFORM|h.COPY_DST),U=await po({url:a,device:e,hdr:l,asset:f,make:s,bind:b,frames:[r,d],flame:_,measurement:o,sweep:M.sweep}),z=f("Contact shade",new Float32Array([...M.contacts,...c.contacts,ct[0],ct[2],.42,.48]),h.STORAGE),C=[r,d].map(L=>[b(S,[L]),b(k,[L,null,null,null,null,null,_])]),R=GPUTextureUsage;let T="",I,D,q=[],V=[];function B(L,H,O=!1,N=!1){const J=e.createTexture({size:[L,H],format:O?"depth32float":l,usage:R.TEXTURE_BINDING|R.RENDER_ATTACHMENT|(O?N?R.COPY_DST:R.COPY_SRC:0)});return V.push(J),{tex:J,view:J.createView()}}function Q(L,H){T!==L+":"+H&&(T=L+":"+H,V.forEach(O=>O.destroy()),V=[],I=[1,.375].map(O=>{const N=Math.ceil(L*O),J=Math.ceil(H*O);return{w:N,h:J,c:B(N,J),z:B(N,J,!0),occluder:B(N,J,!0,!0)}}),q=[0,1].map(()=>B(Math.ceil(L/4),Math.ceil(H/4))),D=[b(F,[null,I[0].c.view,null,null,y]),b(u,[null,null,null,null,y,q[0].view]),b(E,[r,I[0].c.view,I[1].c.view,I[0].z.view,y,q[1].view,null,z])])}function Y(L,H,O,N="clear"){return L.beginRenderPass({colorAttachments:[{view:H,loadOp:N,storeOp:"store",clearValue:[0,0,0,1]}],...O?{depthStencilAttachment:{view:O.view,depthClearValue:0,depthLoadOp:N,depthStoreOp:"store"}}:{}})}const te=(L,H,O)=>{L.setPipeline(H),L.setBindGroup(0,O),L.draw(3)};return{summary:{actors:M.actors.length+1,anaTriangles:U.triangles,regions:M.actors.reduce((L,H)=>L+H.program.visibleGroups.length,0),primitives:M.actors.flatMap(L=>L.program.visibleGroups).reduce((L,H)=>L+H.shapes.length,0),obstacles:c.solids.length/8},sense(L,H,O,N,J,Ce,Ye){H.setPipeline(P),H.setBindGroup(0,j),H.dispatchWorkgroups(Math.ceil(c.solids.length/256)),n(_,new Float32Array([...Kt(O.time||0).toArray(),1])),M.beginSweep(),U.sense(H),M.update(L,H,O,N,O.time||0,J,Ce,Ye)},render(L,H,O,N,J,Ce,Ye){Q(J,Ce),U.light(L);for(let ee=0;ee<2;ee++){const W=I[ee],ve=([Qe,Ut,Bt])=>[Qe,-Ut,Bt],Ze=ee?{eye:ve(O.eye),fw:ve(O.fw),rt:ve(O.rt),up:ve(O.up),time:O.time}:O;ee&&Ye(Ze,Ze.eye,J,Ce,0,!1,d);const fe=Y(L,W.c.view,W.z);te(fe,S,C[ee][0]),fe.setPipeline(k),fe.setBindGroup(0,C[ee][1]),fe.setVertexBuffer(0,p),fe.setIndexBuffer(x,"uint32"),fe.drawIndexed(c.indices.length),U.render(fe,ee),fe.end(),L.copyTextureToTexture({texture:W.z.tex},{texture:W.occluder.tex},[W.w,W.h]);const Xe=Y(L,W.c.view,W.z,"load");let De=0;if(ee&&O.up[1]>.001){const Qe=(O.fw[1]-Math.abs(O.rt[1])*N*J/Ce)/(2*N*O.up[1]);De=Math.min(W.h,Math.max(0,Math.floor((.5+Qe-.04)*W.h)-2))}De<W.h&&(Xe.setScissorRect(0,De,W.w,W.h-De),M.render(Xe,ee,Ze,N,W.w,W.h,W.occluder.view)),Xe.end()}for(const[ee,W]of[F,u,E].entries()){const ve=Y(L,ee<2?q[ee].view:H);te(ve,W,D[ee]),ve.end()}return I[0].z.tex}}}export{xo as nightMarket};
