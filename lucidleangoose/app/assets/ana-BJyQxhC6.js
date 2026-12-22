import{f as Mt,p as gt}from"./planet-light-B7o2ak0a.js";const zt={human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},Ze=[0,1,1,1,1,1,1,1,1,1,1,1];function N(e,t,o,r,a,s,n){const[l,c,u,h,f,v,w]=n??[],p=zt.human[t];return{name:e,id:e.toLowerCase(),form:t,...p,kg:o,swing:r,pace:a,shape:s,depth:n?{thigh:l,calf:c,arm:u,abdomen:h,glutes:f,jaw:v,chest:w}:p.depth}}const De=[N("Mira","F",110,1,1,Ze),N("Leon","M",110,1.12,.98,Ze),N("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),N("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),N("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),N("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),N("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),N("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),N("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),N("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),N("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),N("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])];({...De[0]});const re={...N("Ana","F",74,1.13,1.045,[-49,.957,1.045,.948,.94,1.035,.95,1.055,.965,.942,1.045,1],[.82,1.13,1.08,.71,.95,1.1,.9]),face:.75,look:"flight"};De.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,o,r],a)=>{const s=De[e],n=s.shape.slice();n[0]+=a%2?-38:20;for(const l of[2,4,5,8,9])n[l]*=r;return{...s,id:["Dev","Anna","Jane","Saleh"][a],source:s.id,uniform:t,shape:n,kg:o,face:e+24}}));const J="#292727",se="#493328",ce="#90928a",kt="#a29047",Ne=[-1,1],Ce=(e,t)=>Array.from({length:e},(o,r)=>t(r/(e-1),r));function St(e){e.loft([[1488,-30,-10,41,68],[1516,-25,-10,65,86],[1578,-18,-10,83,93],[1631,-9,-10,85,96]],"#19181c","head","wool",{n:20});for(let t=0;t<17;t++){const o=1.01+t*.267,r=2.4*t,a=1509+22*Math.cos(r)+18*Math.cos(o),s=Ce(15,n=>{const l=8*n+r,c=87+23*Math.sin(2.85*n)+13*Math.cos(l)-38*n**5,u=2+17*Math.sin(n*Math.PI)**.67;return[a+(1737-a)*n,15+c*Math.cos(o)+9*Math.sin(l),-10+c*Math.sin(o)+9*Math.cos(l*1.23),u,u*.84]});e.loft(s,t%3?"#1c1a1c":"#242123","head","wool",{n:7,caps:!1}),t%2===0&&e.pipe(s.map(([n,l,c,,u])=>[l+(u+4)*Math.cos(o),n,c+(u+4)*Math.sin(o)]),2.4,"#19171a","head","wool",4)}for(let t=0;t<11;t++){const o=t*2.4,r=Ce(13,a=>{const s=58+25*Math.sin(a*4.6)+9*Math.cos(t);return[16+s*Math.cos(o+a*.77),1687+52*Math.sin(a*3.15)+8*Math.sin(t*4),-10+s*Math.sin(o+a*.77)]});e.pipe(r,3+t%4,"#18171a","head","wool",5)}for(const t of Ne)for(let o=0;o<3;o++){const r=Ce(11,a=>[94+22*a+4*Math.cos(a*8+o),1731-74*a+5*o,-13+t*(16+18*o+9*Math.sin(8*a+o))]);e.pipe(r,2.4+o*.7,"#201a1a","head","wool",5)}}function At(e,t){const o=t?10:0,r=t?-12:0,a=t?0:-17,s=[[1643,8,r,127,112],[1650,8,r,133,121],[1684,8,r,133,122],[1690,8,r,127,115]];e.loft(s,se,"head","leather",{n:28,warp:([n,l,c])=>[n,l+o+.21*n,c]}),e.loft(s.slice(1,3).map(([n,l,c,u,h])=>[n,l,c,u+2,h+2]),"#78703e","head","cloth",{n:28,caps:!1,warp:([n,l,c])=>[n,l+o+.21*n,c]});for(const n of Ne){const l=([h,f,v])=>[132+a+h-.39*v-.32*f,1691+o+f+.32*h,r+n*(48+v+.39*h)],c=(h,f,v,w,p)=>{e.loft([[-v,h,0,6,f*.73],[-v*.74,h,0,9,f],[v*.74,h,0,9,f],[v,h,0,6,f*.73]],w,"head",p,{n:14,shape:.53,warp:l})};c(-4,52,41,J,"rubber"),c(9,46,36,kt,"metal"),c(15,44,33,"#777676","metal"),c(23,38,28,"#18232b","leather");const u=[-27,-15,5,17].map(h=>l([33,17,h]));e.pipe(u,1.3,"#90a5ad","head","reflect",4),e.box([77+a,1682+o,r+n*96],[64,36,17],ce,"head","metal",5);for(const h of[57,78,96])e.oval([h+a,1682+o,r+n*105],[5,7,3],J,"head","rubber",6)}e.pipe([[142+a,1686+o,r-19],[152+a,1693+o,r],[142+a,1686+o,r+19]],9,se,"head","leather")}function Tt(e,t){At(e,t);const o=t?221:243,r=(a,s,n,l,c)=>e.loft([[a,-4,0,n,l],[a+s,-4,0,n,l]],c,"waist","leather",{n:28,caps:!1,warp:([u,h,f])=>[u,h+.13*f,f]});r(919,62,157,210,se),r(926,48,160,213,J),r(1072,43,138,173,J),e.box([165,950,-25],[21,68,81],ce,"waist","metal",6),e.box([177,950,-25],[9,47,60],se,"waist","leather",3);for(const a of Ne){e.pipe([[41,1410,a*128],[-6,1430,a*123],[-76,1410,a*115],[-115,1370,a*109],[-133,1322,a*86],[-137,1254,a*56],[-137,1160,a*44],[-127,1099,a*70]],19,J,"body","cloth");const s=Ce(15,n=>e.front(1101+n*318,a*(81+52*n),18));for(const n of[-9,9])e.pipe(s.map(([l,c,u])=>[l,c,u+n]),13,J,"body","cloth",6);e.box(e.front(1314,a*118,31),[21,46,52],ce,"body","metal",5),e.box(e.front(1314,a*118,44),[9,28,36],se,"body","cloth",2),e.loft([[965,-21,a*o,57,53],[979,-21,a*o,62,57],[1004,-21,a*o,61,56]],se,"arm","cloth",{n:18}),e.loft([[793,-18,a*o,46,42],[820,-18,a*o,49,44],[854,-18,a*o,47,44]],J,"arm","leather",{n:16});for(const n of[812,839])e.loft([[n,-18,a*o,51,47],[n+7,-18,a*o,51,47]],ce,"arm","metal",{n:16,caps:!1});e.oval([-21,1268,a*(o+65)],[47,48,11],"#384452","arm","cloth",12),e.oval([-21,1268,a*(o+74)],[27,27,6],"#c34a31","arm","cloth",10),e.box([41,891,a*187],[114,136,62],se,"waist","leather",12),e.box([49,927,a*216],[114,55,23],"#634632","waist","leather",8),e.oval([48,911,a*230],[8,9,4],ce,"waist","metal",6)}e.box([143,1200,2],[54,146,115],"#414340","body","metal",9),e.oval([171,1205,0],[11,46,46],J,"body","rubber",12),e.oval([182,1205,0],[5,31,31],"#67b990","body","reflect",10);for(let a=0;a<5;a++){const s=4+a*27,n=155-s*s*.0023;e.loft([[1053,n,s,11,11],[1118,n,s,11,11]],"#543633","body","metal",{n:8}),e.loft([[1109,n,s,12,12],[1126,n,s,12,12]],"#b63a22","body","rubber",{n:8}),e.loft([[1063,n,s,12,12],[1073,n,s,12,12]],ce,"body","metal",{n:8})}e.loft([[1341,0,0,121,125],[1360,0,0,143,147],[1383,-5,0,141,145],[1397,-6,0,123,139],[1421,-3,0,130,136],[1451,-8,0,115,124],[1468,-11,0,108,117],[1478,-12,0,94,106]],"#73868b","body","wool",{n:36,warp:([a,s,n],l)=>[a,s-.25*a+14*Math.sin(2*l+s*.018),n]})}const st={ana:{colour:"#15161b",lift:3,part:4,wave:7,bob:116,width:.9},mira2:{colour:"#39221a",lift:14,part:-8,wave:4,bob:40,width:1.1},robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},We=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function Ct(e,t){return We(t)?1900:1645}const B=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function Et(e,t,o,r){const a=st[o];if(!a||!We(r))return;const s=e.getInt16(t,!0)/10,n=e.getInt16(t+2,!0)/10,l=e.getInt16(t+4,!0)/10;if(n<1394||!a.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;const c=B((Math.abs(l+12)-68)/69),u=B((14-s)/95),h=B((1578-n)/201),f=B((n-1641)/106),v=a.wave*f*Math.cos(.063*l+.029*s),w=(a.bob??0)*B((Math.hypot(Math.min(0,s),l+10)-67)/45)*h;if(o==="ana"){const y=B((s-86)/36)*B((n-1623)/10)*B((1775-n)/97),i=y*B((l+75)/69),m=B((1555-n)/124)*B((Math.hypot(Math.min(0,s),l+10)-45)/47),b=c*Math.sin(n*.068+l*.052);e.setInt16(t+4,Math.round(10*(l*(1-.12*c)+4*f+b*9-9*i)),!0),e.setInt16(t+2,Math.round(10*(n+v+w+22*m+y*14+10*i)),!0),e.setInt16(t,Math.round(10*(s+7*b-9*y+10*m*u)),!0);return}if(o==="mira2"){const y=Math.sin(.052*n+.016*s+.021*l),i=c*h,m=B((s-78)/39)*B((n-1622)/12)*B((1775-n)/105),b=B((l+82)/53)*B((56-l)/62);e.setInt16(t+4,Math.round(10*(l+c*Math.sign(l)*(10+9*y+9*h)+a.part*f+m*11*Math.tanh((l+21)/27))),!0),e.setInt16(t+2,Math.round(10*(n+a.lift*f+v+w+8*i*y+m*(6+16*b))),!0),e.setInt16(t,Math.round(10*(s+.2*w*u+6*f+i*(19+12*y)-m*(4+8*b))),!0);return}const p=(1-(a.width??1))*c;e.setInt16(t+4,Math.round(10*(l*(1-p)+a.part*f)),!0),e.setInt16(t+2,Math.round(10*(n+a.lift*f+v+w)),!0),e.setInt16(t,Math.round(10*(s+.2*w*u+.33*a.lift*f)),!0)}function It(e,t,o){const r=t?141:117,a=1619,s=o?"#956d48":"#372b2b",n=l=>e.pipe(l.map(([c,u,h])=>[c,u,h-(t?12:0)]),o?1.5:2.2,s,"head",o?"metal":"leather",5);for(const l of[-1,1]){const c=u=>Math.sign(u)*Math.pow(Math.abs(u),o?1:.61);n(Array.from({length:21},(u,h)=>{const f=h*Math.PI/10,v=c(Math.sin(f)),w=c(Math.cos(f));return[r-6*w,a+(o?23:19)*v,l*(36+27*w)]})),n([[r-6,a+6,l*63],[r-14,a+6,l*72],[61,a+3,l*(t?94:76)],[1,a-3,l*(t?102:81)],[-15,a-17,l*(t?103:80)]])}n([[r+6,a+3,-9],[r+8,a+7,0],[r+6,a+3,9]])}function Ft(e,t,o){const r=st[t];if(!(!r||!We(o))){if(t==="ana"&&St(e),t==="mira2")for(const a of[-1,1]){const s=a*92-10;for(let n=0;n<3;n++){const l=Array.from({length:17},(c,u)=>{const h=u/16,f=h*Math.PI,v=Math.sin(f),w=Math.sin(2.6*f+.47*n+.4*a),p=42+28*h+14*w-13*n-27*h**5;return[1442+18*n+216*h,p,s+a*(23*v+4*n-8*w-17*h),1+10*v,1+9*v]});e.loft(l,n===1?"#49332c":"#3b2924","head","wool",{n:8,caps:!1})}}!o&&r.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),o!=="swim"&&["ruth","eli","alma"].includes(t)&&It(e,!!r.width,t!=="eli")}}const je=[-1,1],be=(e,t,o)=>"#"+[1,3,5].map(r=>{const a=parseInt(e.slice(r,r+2),16),s=parseInt(t.slice(r,r+2),16);return Math.round(a+(s-a)*o).toString(16).padStart(2,"0")}).join("");function Xe(e,t,o){o(e[0]);for(let r=1;r<e.length;r++){const a=e[r-1],s=e[r],n=Math.max(1,...s.map((l,c)=>Math.ceil(Math.abs(l-a[c])/t)));for(let l=1;l<=n;l++)o(a.map((c,u)=>c+(s[u]-c)*l/n))}}function Rt(e,t,o,[r,,a,,s]){const n=t==="cardigan",l=t==="denim",c=t==="oxford",u=n?"wool":"cloth",h=be(r,"#181311",.24),f=l?h:be(r,a,.48),v=be(r,"#f9f4e8",.13),w=l?be(r,a,.77):be(r,"#ede7db",.24);function p(d,A,C,E=0,I=u){const R=Math.max(2,...d.map(([,D,O])=>Math.ceil(Math.abs(O-D)/21)));let U;Xe(d,16,([D,O,_])=>{const P=[];for(let j=0;j<=R;j++){const L=j/R;P.push(e.front(D,O+(_-O)*L,C+4*E*L*(1-L)))}if(!U||D===d.at(-1)[0]){const j=L=>e.front(D,O+(_-O)*L/R);for(let L=0;L<R;L++)e.patch([P[L],P[L+1],j(L+1),j(L)],A,"waist",I)}if(P.unshift(e.front(D,O,0)),P.push(e.front(D,_,0)),U)for(let j=1;j<P.length;j++)e.patch([U[j-1],P[j-1],P[j],U[j]],A,"waist",I);U=P})}function y(d,A,C=1.4,E=w){for(let I=1;I<d.length;I++){const R=d[I-1],U=d[I],D=U[0]-R[0],O=U[1]-R[1],_=.5*C/Math.hypot(D,O);let P;Xe([R,U],15,([j,L])=>{const F=[e.front(j-O*_,L+D*_,A),e.front(j+O*_,L-D*_,A)];P&&e.patch([P[0],P[1],F[1],F[0]],E,"waist",u),P=F})}}function i(d,A,C,E){const I=c?"#e6e2d4":l?"#c3a57f":n?"#503e32":"#755e48";e.oval(e.front(d,A,C),[2.7,E,E],I,"waist",l?"metal":"leather",8)}const m=n?8:c?24:18;if(e.loft([[1413,-11,0,87+s,95+s],[1434,-10,0,80+s,88+s],[1443+m,-10,0,75+s,79+s],[1442+m,-10,0,69+s,73+s]],n?h:f,"body",u,{n:32,caps:!1,warp:([d,A,C],E,I)=>[d,A-Math.min(I,2)*m*.68*Math.max(0,Math.cos(E))**3,C]}),n){e.loft([[857,-7,0,144+s,205+s],[900,-7,0,142+s,200+s]],f,"waist","wool",{n:180,caps:!1,warp:([d,A,C],E)=>{const I=1.5*Math.cos(90*E);return[d+I*Math.cos(E),A,C+I*Math.sin(E)]}}),p([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),p([[859,-23,23],[1150,-23,23]],f,7,1.8);for(const d of je){p([[1144,-21*d,12*d],[1235,6*d,42*d],[1385,52*d,94*d],[1431,54*d,88*d]],f,8+.5*d,3);for(const A of[1,9,17])y([[1151,d*(A-13)],[1235,d*(A+10)],[1385,d*(A+58)],[1431,d*(A+58)]],12,2,h),y([[860,A*d],[1145,A*d]],9,2,h);p([[902,53*d,127*d],[919,44*d,141*d],[1029,42*d,126*d]],r,4,2),p([[1004,42*d,131*d],[1033,42*d,126*d]],f,8,2),y([[1033,d*42],[1033,d*126]],10,3,h)}for(let d=897;d<1150;d+=80)i(d,0,12,9);return}const b=t==="overshirt",x=c?1351:1278,S=c?14:19,M=c?1358:l?1328:1340;b?p([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(p([[x-4,-4,4],[1400,-44,44],[1446,-57,57]],c?"#e5dbcc":"#ddd7c7",4),p([[859,-S,S],[x,-S,S]],f,5,1));for(const d of je){if(b){const A=[[859,41],[1100,20],[1284,17],[1441,48]];if(p(A.map(([C,E])=>[C,E*d,(E+24)*d]),f,7,1),y(A.map(([C,E])=>[C,(E+4)*d]),9),d>0)for(const[C,E]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])i(C,E,10,7)}else y([[864,d*(S-4)],[x,d*(S-4)]],7),p([[x-5,0,d*S],[1406,31*d,55*d],[1437,35*d,64*d]],f,7,1);p([[M,74*d,77*d],[M+19,55*d,84*d],[1407,22*d,105*d],[1435,39*d,81*d],[1447,47*d,67*d]],v,10,4),y([[M+7,75*d],[1407,29*d],[1435,44*d]],15),c&&i(M+13,72*d,15,4.5)}const z=b?0:c?7:6;for(let d=0;d<z;d++)i(887+d*(x-894)/(z-1),0,8,c?5:7);const g=o?131:143,k=b?48:37,T=(g+k)*.5;for(const d of je){if(c&&d<0)continue;const A=c?1172:l?1163:1136,C=c?1282:l?1292:1270,E=l?22:10;if(p([[A,d*(T-8),d*(T+8)],[A+E,d*k,d*g],[C,d*k,d*g]],c?r:v,5,1),y([[C,d*(k+4)],[A+E+2,d*(k+4)],[A+5,d*T],[A+E+2,d*(g-4)],[C,d*(g-4)]],7),c)y([[C-12,39*d],[C-12,(g-2)*d]],7),y([[C,37*d],[C,g*d]],7,2,h);else{const I=l?23:8;if(p([[C-42,d*(T-4),d*(T+4)],[C-42+I,(k-3)*d,(g+3)*d],[C+5,(k-3)*d,(g+3)*d]],f,9,2),y([[C-38+I,k*d],[C-38,T*d],[C-38+I,g*d]],12),i(C-23,d*T,13,6),l)for(const R of[0,5])y([[1304+R,20*d],[1346+R,153*d]],3),y([[902,d*(56+R)],[1084,d*(49+R)],[1174,d*(59+R)]],3)}}if(l){e.loft([[857,-7,0,144+s,205+s],[900,-7,0,142+s,201+s]],f,"waist","cloth",{n:44,caps:!1});for(const d of[863,895])y([[d,-155],[d,155]],8)}}function $(e,t,o,r=5,a=0,s="cloth"){const n=Math.max(a?2:1,...t.map(([,u,h])=>Math.ceil(Math.abs(h-u)/21)));function l([u,h,f]){return Array.from({length:n+1},(v,w)=>{const p=w/n;return e.front(u,Math.min(h,f)+Math.abs(f-h)*p,r+4*p*(1-p)*a)})}let c=l(t[0]);for(let u=1;u<t.length;u++){const h=t[u-1],f=t[u],v=Math.ceil((f[0]-h[0])/18);for(let w=1;w<=v;w++){const p=l(h.map((i,m)=>i+(f[m]-i)*w/v)),y=p[0][1]<=920?"waist":"body";for(let i=0;i<n;i++)e.patch([c[i],p[i],p[i+1],c[i+1]],o,y,s);if(a){const i=([,m,b])=>e.front(m,b);e.patch([p[0],c[0],i(c[0]),i(p[0])],o,y,s),e.patch([c[n],p[n],i(p[n]),i(c[n])],o,y,s)}c=p}}}function Ae(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function qt(e,t,o,[r,,a,,s]){const n=t==="trench",l=t==="parka",c=t==="blouson",u=t==="raincoat";if(!n&&!l&&!c&&!u)return;const h=n?728:l?797:c?887:772,f=Ae(r,.59),v=Ae(r,.84),w=Ae(r,1.095),p=c?"#b09266":"#85877d",y=(b,x,S=10,M=7,z=p)=>e.oval(e.front(b,x,S),[3.3,M,M],z,b<920?"waist":"body",n?"leather":"metal",8);function i(b,x,S,M,z,g,k){const T=d=>[d,S-M/2,S+M/2];$(e,[T(b),...b<920&&x>920?[T(920)]:[],T(x)],z,g,0,k)}for(const b of[-1,1]){const x=g=>g.map(([k,T,d])=>[k,b*T,b*d]),S=c?950:920,M=c?1061:1038,z=o?116:137;$(e,x([[S,68,90],[M,z-10,z+12]]),f,5),$(e,x([[S,74,91],[M,z-4,z+13]]),w,8,2),(u||l)&&$(e,x([[1281,z+14,z+17],[1366,113,116],[1420,74,77]]),v,4)}if(n){i(h+5,1174,63,4,f,4);for(const M of[-1,1]){for(const g of[862,976,1090,1204])y(g,M*(g>1140?57:49),7,10,"#493128");const z=g=>g.map(([k,T,d])=>[k,M*T,M*d]);$(e,z([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),w,12,6),$(e,z([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),v,10,4)}const b=o?"#6f3242":"#334354";$(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],b,6,4,"wool"),$(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],Ae(b,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],b,"body","wool",{n:22,warp:([M,z,g],k)=>[M,z-13*Math.cos(k),g]});const x=[1012,1034,1051].map(M=>{const z=(M-984)/68;return[M,2*z,0,136+s+z*(o?-17:2),(o?169:191)+s+z*(o?-18:-12)]});e.loft(x,v,"body","cloth",{n:36,caps:!1});const S=(M,z,g,k,T,d)=>{const A=[[-g,-z],[-g,z],[g,z],[g,-z],[-g,-z]];e.pipe(A.map(([C,E])=>e.front(1032+C,M+E,16)),T,k,"body",d,6)};S(-12,26,18,"#725437",3.7,"metal"),S(43,4,19,"#835a40",3,"leather");return}if(l||u){const b=l?17:0,x=([M,z,g],k)=>[M,z-21*Math.cos(k)**2+6*Math.sin(k*3),g],S=[[1226,-124,0,35+b,52],[1261,-130,0,48+b,97],[1328,-119,0,63+b,121],[1385,-99,0,72+b,130],[1421,-82,0,66+b,114]];if(e.loft(S,r,"body","cloth",{n:24,warp:x}),e.loft([S.at(-1),[1436,-83,0,64+b,107],[1440,-78,0,40,70]],v,"body","cloth",{n:24,warp:x}),e.loft([[1396,-6,0,112+s,123],[1425,-6,0,101+s,109],[1460,-6,0,79+s,87]],r,"body","cloth",{n:24,warp:([M,z,g],k)=>[M,z-15*Math.cos(k),g]}),u){i(h+7,1430,3,42,w,6),i(h+7,1427,25,3,f,7);for(const M of[841,988,1135,1282,1402])y(M,3);for(const M of[-1,1]){const z=o?135:151;$(e,[[1253,M*32,M*42],[1262,M*30,M*z],[1271,M*30,M*z]],v,5),$(e,[[1260,M*31,M*41],[1269,M*31,M*z],[1295,M*31,M*z]],w,8,2)}return}for(const M of[-1,1]){const z=[[1405,67],[1379,72],[1328,61],[1285+M*7,70]];e.pipe(z.map(([g,k])=>e.front(g,k*M,13)),3.3,a,"body","cloth",6),y(1405,67*M,13,6),e.pipe([[1281+M*7,70],[1297+M*7,68]].map(([g,k])=>e.front(g,k*M,14)),4,p,"body","metal",6)}}else{const b=[920,-7,0,140+s,198+s];e.loft([[887,-7,0,144+s,205+s],b],a,"waist","wool",{n:40,caps:!1}),e.loft([b,[943,-5,0,140+s,(o?188:193)+s]],a,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),$(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(const x of[-1,1])$(e,[[1270,x*16,x*23],[1348,x*40,x*104],[1415,x*55,x*87]],v,11,6,"leather"),$(e,[[1246,0,x*7],[1355,x*47,x*52],[1420,x*54,x*59]],p,13,0,"metal");$(e,[[1199,-132,-54],[1210,-132,-54]],f,5),$(e,[[1202,-129,-56],[1206,-129,-56]],p,7,0,"metal")}const m=l?1380:1249;i(h+5,m,0,18,f,7),i(h+6,m,0,5,p,9,"metal"),e.pipe([e.front(m,0,12),e.front(m-9,3,18),e.front(m-32,7,16)],4,p,"body","metal",6)}const Ht=12,Pt=Ht+4,jt={social:4+2*Pt},Lt=`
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
`,Ot=`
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
`,ze=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}];[...ze.map(e=>e.id)];const Ut=[.019,.009,...ze.map(e=>e.fat)],Je={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Qe=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",Dt=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Qe(Je.muscle)};
const FAT=${Qe(Je.fat)};
const SITE_DEPTH=array<f32,7>(${Ut});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,_t=Dt+`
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
`,Ve=.09353,nt=Ve-.0772,Bt=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],et=e=>Bt.map(t=>"vec3f("+t[e]+")").join(","),$t=e=>`
const WIDTH=${Ve};
const SPREAD=${nt};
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
const atFemur=array<vec3f,2>(${et("femur")});
const atPelvis=array<vec3f,2>(${et("pelvis")});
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
`,Gt=`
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
`,pe=12,Nt=[-.00554,.42722],we=[-.055,.16],Wt=.044,Re=.082,he=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function Vt({from:e,to:t,via:o,wrap:r}){const a=Math.abs(r),s=Math.sign(r),n=o??t,l=([v,w],p)=>{const y=Math.hypot(v,w);if(!(a>0&&y>a))throw RangeError("Attachment inside joint guide");const i=Math.atan2(w,v)+p*Math.acos(a/y);return[a*Math.cos(i),a*Math.sin(i),i]},c=l(e,s),u=l(n,-s),h=s*(u[2]-c[2]),f=Math.atan2(Math.sin(h),Math.cos(h));return{a:c.slice(0,2),b:u.slice(0,2),sweep:f}}const tt=he.map(Vt),Te=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",Kt=_t+Lt+Ot+$t(pe)+`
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
  delayedKnee:array<vec2f,${pe}>,
  afferent: array<vec4f,${pe}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${ze.length}>,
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
const FLOOR=${Re};
const SOLE=vec2f(${we});
// Metatarsophalangeal axis in the ankle frame. Extension is toe-up.
const MTP=vec2f(.100,-.060);
fn toePoint(p:vec2f,extension:f32)->vec2f{return MTP+rot(-extension,p-MTP);}
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${Nt});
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
const ends=${Te(he.map(e=>[...e.from,...e.to]))};
const guides=${Te(he.map((e,t)=>[...e.via??e.to,e.wrap,tt[t].sweep]))};
const touch=${Te(tt.map(e=>[...e.a,...e.b]))};
const lateral=${Te(he.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${he[4].centre}));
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
`,Le=e=>"array<f32,6>("+he.map(t=>t[e]+".0").join(",")+")";function Yt(e,t){const o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([r])=>"var<private> "+r+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([r,a])=>r+"="+a+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${jt.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([r,a])=>"const "+r+"="+a+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Zt(e,t=!1){return Kt+`
const H=1./240.;
const AFFERENT_TICKS=${pe}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Yt(e,t)}
const CAP=${Le("peak")};
const K=${Le("k")};
const D=${Le("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32, solvedArm:f32":""} }
${Gt}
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
const siteCoord=array<vec4f,5>(${ze.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${ze.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${pe}u;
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
    for(var k=0u;k<${pe}u;k++){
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
`}Zt(74);const rt=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool","print"];function lt(e){return[-1e3*Re,500*(we[0]+we[1]),e*1e3*(Ve-nt),500*(we[1]-we[0]),1e3*Wt]}function it(e,t=.66){return{n:32,shape:t,split:100,warp:(r,a,s)=>{const n=Math.round(16*a/Math.PI);return(n===6||n===26)&&(r[0]=100,s||(r[2]=e[2]+(n===6?1:-1)*e[4])),r}}}const Ke=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell","skirt"],Xt=Ke.indexOf("shell"),Oe=(e,t)=>e.map((o,r)=>o+t[r]),ae=(e,t)=>e.map((o,r)=>o-t[r]),Me=(e,t)=>e.map(o=>o*t),ve=([e,t,o],[r,a,s])=>[t*s-o*a,o*r-e*s,e*a-t*r],ye=e=>Me(e,1/Math.max(1e-6,Math.hypot(...e))),ot=(e,t)=>Math.sign(e)*Math.abs(e)**t,Ue=2*Math.PI;function ct(e,t){const o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2);let r=0;for(let a=0;a<t.length;a+=3){const s=12*t[a],n=12*t[a+1],l=12*t[a+2],c=o[n]-o[s],u=o[n+1]-o[s+1],h=o[n+2]-o[s+2],f=o[l]-o[s],v=o[l+1]-o[s+1],w=o[l+2]-o[s+2];u*w===h*v&&h*f===c*w&&c*v===u*f||(t[r++]=s/12,t[r++]=n/12,t[r++]=l/12)}return t.length=r,{bytes:e,indices:new Uint32Array(t)}}const xe=(e,t,o)=>{const r=Math.max(0,Math.min(1,(o-e)/(t-e)));return r*r*(3-2*r)};function Jt(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){const o=e==="glove"?1:xe(1410,1330,t),r=o*xe(1003,1103,t);return[0,0,0,r,o-r]}if(e==="leg"){const o=xe(943,802,t),r=xe(70,-16,t),a=o*xe(355,495,t);return[a,o-a-r,r,0,0]}return[0,0,0,0,0]}function Qt(e,t){const o=[],r=[],a=[],s=[];function n(i,m,b){const x=rt.indexOf(b);t==="titan"&&["head","pack","body"].includes(m)&&(m="shell");const S=Ke.indexOf(m);if(!/^#[a-f0-9]{6}$/i.test(i)||x<0||S<0)throw Error("Bad garment "+[i,m,b]);const M=parseInt(i.slice(1),16);return{rgb:M,part:m,material:b,code:S,layer:16+256*x+(M&255)}}function l(i,m,b){return o.push(i),r.push(m),a.push(b),o.length-1}function c(i,m,b,x){const S=i.length,M=Me(i.reduce(Oe,[0,0,0]),1/S);x!==void 0&&(M[0]=x);const z=ye(ve(ae(i[1],M),ae(i[0],M))),g=Me(z,b),k=l(M,g,m);i.forEach(T=>l(T,g,m));for(let T=0;T<S;T++){const d=k+1+T,A=k+1+(T+1)%S;s.push(k,b>0?A:d,b>0?d:A)}}function u(i,m,b=!0,x=!1,S){const M=o.length,z=i[0].length;for(let g=0;g<i.length;g++){const k=i[g],T=i[Math.max(0,g-1)],d=i[Math.min(i.length-1,g+1)];for(let A=0;A<z;A++){const C=(A+1)%z,E=ae(k[x?Math.min(A+1,z-1):C],k[x?Math.max(0,A-1):(A+z-1)%z]),I=l(k[A],ye(ve(ae(d[A],T[A]),E)),m),R=M+z*g+C;g&&(!x||C)&&s.push(I-z,I,R,R,R-z,I-z)}}b&&!x&&(c(i[0],m,-1,S),c(i.at(-1),m,1,S))}function h(i,m,b="body",x="cloth",S={}){const{n:M=32,shape:z=1,caps:g=!0,warp:k,start:T=0,end:d=Ue}=S,A=d-T<Ue-1e-5,C=i.map(([E,I,R,U,D],O)=>Array.from({length:M},(_,P)=>{const j=T+(d-T)*P/(A?M-1:M),L=[I+U*ot(Math.cos(j),z),E,R+D*ot(Math.sin(j),z)];return k?k(L,j,O):L}));u(C,n(m,b,x),g,A,S.split)}function f([i,m,b],[x,S,M],z,g="body",k="cloth",T=20){const d=Math.max(4,Math.ceil(T/2)),A=Array.from({length:d+1},(C,E)=>{const I=Math.PI*(E/d-.5),R=Math.max(.001,Math.cos(I));return[m+S*Math.sin(I),i,b,x*R,M*R]});h(A,z,g,k,{n:T,caps:!1})}function v([i,m,b],[x,S,M],z,g="body",k="cloth",T=3){const d=x*.5,A=S*.5,C=M*.5,E=Math.max(.01,Math.min(d*.96,A*.96,C*.96,T)),I=[[-A,.05],[-A+E*.32,.72],[-A+E,1],[A-E,1],[A-E*.32,.72],[A,.05]];u(I.map(([R,U])=>Array.from({length:12},(D,O)=>{const _=Math.floor(O/3),P=_*Math.PI/2+O%3*Math.PI/4;return[i+(_===0||_===3?d-E:E-d)+E*U*Math.cos(P),m+R,b+(_<2?C-E:E-C)+E*U*Math.sin(P)]})),n(z,g,k))}function w(i,m,b,x="body",S="cloth",M=8){if(i.length<2)return;let z;const g=i.map((k,T)=>{const d=ye(ae(i[Math.min(i.length-1,T+1)],i[Math.max(0,T-1)]));(!z||Math.abs(d.reduce((C,E,I)=>C+E*z[I],0))>.98)&&(z=Math.abs(d[0])<.84?[1,0,0]:[0,0,1]);const A=ye(ve(z,d));return z=ve(d,A),Array.from({length:M},(C,E)=>{const I=Ue*E/M;return Oe(k,Oe(Me(z,m*Math.cos(I)),Me(A,m*Math.sin(I))))})});u(g,n(b,x,S))}function p(i,m,b="body",x="cloth"){const S=n(m,b,x),M=ye(ve(ae(i[1],i[0]),ae(i[2],i[0]))),z=o.length;i.forEach(g=>l(g,M,S));for(let g=2;g<i.length;g++)s.push(z,z+g-1,z+g)}function y(){const i=new Uint8Array(o.length*24),m=new DataView(i.buffer);for(let b=0;b<o.length;b++){const x=b*24,S=o[b],M=a[b],{part:z,material:g}=M,k=Jt(M.part,S[1]);if(!S.every(Number.isFinite)||!r[b].every(Number.isFinite))throw Error("Invalid garment vertex");for(let d=0;d<3;d++)m.setInt16(x+2*d,Math.round(10*S[d]),!0),m.setInt8(x+8+d,Math.round(127*r[b][d]));m.setInt16(x+6,(S[2]<0?-1:1)*(2+M.layer),!0),i[x+11]=M.code;for(let d=0;d<2;d++)m.setUint16(x+12+2*d,15360+4*(M.rgb>>16-d*8&255),!0);let T=255;for(let d=0;d<5;d++){const A=Math.min(T,Math.max(0,Math.round(k[d]*255)));i[x+16+d]=A,T-=A}i[x+21]=e?0:255,t==="titan"?i[x+22]=z==="shell"?255:232:g==="metal"||g==="glass"?i[x+22]=255:t==="fire"||t==="police"?i[x+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&g!=="skin"&&(i[x+22]=97)}return ct(i,s)}return{loft:h,oval:f,box:v,pipe:w,patch:p,finish:y}}function e1(e,t,o,r){const[,a,s]=new Uint32Array(e,0,4),n=new DataView(e,16,a*24),l=new Uint32Array(e,16+24*a,s),c=o==="titan"||o==="fire",u=Ct(r,o),h=["anya","jules","ian","omar"].includes(r),f=t?1394:1415;function v(m){const b=24*m,x=n.getUint16(b+12,!0);if(n.getUint16(b+14,!0)<=14784||x>=14492)return!1;if(x>=14048)return n.getInt16(b,!0)>100;const M=n.getInt16(b+4,!0);return Math.abs(M)<1660&&!(M<0&&x>13888&&n.getInt16(b+2,!0)<14370)}const w=[],p=new Map,y=new Uint8Array(24*a),i=new DataView(y.buffer);for(let m=0;m<s;m+=3){const b=[l[m],l[m+1],l[m+2]],x=b.map(g=>n.getInt16(24*g+2,!0)/10),S=Math.abs(n.getInt16(24*b[0]+6,!0))-2,M=x.some(g=>g>=f)&&x.some(g=>g<u)&&(t?b.every(v):S!==0&&S!==3),z=x.some(g=>g<822)&&b.every(g=>n.getUint8(24*g+20)>160);if(!(o&&!M&&!z))for(const g of b){if(!p.has(g)){const k=24*p.size;p.set(g,p.size),y.set(new Uint8Array(e,16+24*g,24),k),(M||!o)&&Et(i,k,r,o),h&&M&&(i.setInt16(k+4,-i.getInt16(k+4,!0),!0),i.setInt8(k+10,-i.getInt8(k+10)));const T=i.getInt16(k+2,!0)/10,d=i.getInt16(k+4,!0)/10;o?M?(i.setInt16(k+2,Math.round(10*Math.min(u,Math.max(f,T))),!0),t&&c&&Math.abs(d)>88&&i.setInt16(k+4,Math.round(Math.sign(d)*(880+1.8*(Math.abs(d)-88))),!0),y.fill(0,k+16,k+21)):(i.setInt16(k+2,Math.round(10*Math.min(T,822)),!0),o==="flight"&&(i.setInt16(k+6,(d<0?-1:1)*(16+256*rt.indexOf("leather")+38+2),!0),i.setUint16(k+12,15536,!0),i.setUint16(k+14,15516,!0)),c&&(y[k+11]=Ke.indexOf("glove"),i.setInt16(k+6,(d<0?-1:1)*319,!0),i.setUint16(k+12,15500,!0),i.setUint16(k+14,15520,!0))):T>u&&i.setInt16(k+2,10*u,!0)}w.push(p.get(g))}}return ct(y.slice(0,24*p.size),w)}const H="#182126",W="#303a3e",Y="#97a8aa",de="#e2e8de",ge="#19273a",t1="#195080",at="#f5c417",ft="#df9c26",o1="#eaed55",ee="#e6dfc8",G="#23515a",Q="#b54f32",_e="#83edf1";function oe([e,t,o,r,a],s,n){return Array.from({length:n+1},(l,c)=>{const u=a+(s-a)*c/n;return[t+o*Math.cos(u),e,r*Math.sin(u)]})}function qe(e,t,o,r,a){for(let s=0;s+1<t.length;s++)e.patch([t[s],o[s],o[s+1],t[s+1]],r,"head",a)}function Be(e,t,o,r,a){const s=t.map(n=>oe(n,2*Math.PI-n[4],32));for(let n=1;n<s.length;n++)qe(e,s[n-1],s[n],o,r);for(const n of[0,32])e.pipe(s.map(l=>l[n]),a,H,"head","rubber");e.pipe(s[0],a,H,"head","rubber")}function ht(e,t,o,r){const a=oe(t,-t[4],24);qe(e,a,oe(o,-o[4],24),r,"glass"),e.pipe(a,5,H,"head","rubber")}function Ye(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],H,"body","rubber",6),e.box([160,993,0],[6,34,44],Y,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function pt(e,t){e.box([131,1298,t],[53,103,61],H,"body","rubber",8),e.box([160,1305,t],[10,73,48],W,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,H,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],H,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function a1(e,t){const o=t?19:-8,r=t?139:128,a=t?117:101,s=t?26:36;e.loft([[1634,o,0,r+s-4,a+14],[1639,o,0,r+s,a+18],[1646,o,0,r+13,a+11],[1651,o,0,r,a]],H,"head","leather",{n:48});const n=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,r,a],[1685,o,0,r,a],...n],ge,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],Y,"head","metal",{n:20});for(const h of[-1,1])e.pipe([[o,1684,h*101],[o,1720,h*96],[o,1760,h*86],[o,1796,h*70],[o,1820,h*48],[o,1832,h*21]],3,H,"head","cloth")}const l=48;for(let h=0;h<2;h++){const f=p=>oe([p,o,r+2,a+2,0],2*Math.PI,l),v=f(1649+16*h),w=f(1665+16*h);for(let p=0;p<l;p++)e.patch([v[p],w[p],w[p+1],v[p+1]],(p+h)%2?H:de,"head","cloth")}const c=1710,u=o+r-3;for(let h=0;h<8;h++){const f=(w,p)=>[u,c+Math.cos(w)*p,Math.sin(w)*p],v=h*Math.PI/4;e.patch([f(v,29),f(v+.51,16),f(v,5),f(v-.51,16)],de,"head","metal")}e.oval([u,c,0],[7,18,18],Y,"head","metal",14),e.oval([u+4,c,0],[6,13,13],t1,"head","glass",14)}function s1(e,t){a1(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],ge,"body","cloth"),pt(e,-87),e.box([139,1254,4],[26,102,69],ge,"body","cloth",6),e.box([158,1256,4],[31,83,62],H,"body","rubber",7),e.oval([175,1272,4],[7,20,20],Y,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),Ye(e,t?168:179,H);for(const o of[-1,1]){const r=o*(t?103:111);e.box([121,982,r],[51,117,69],ge,"body","cloth",8),e.box([147,1011,r],[13,49,70],W,"body","leather",6),e.oval([154,998,r],[4,7,7],H,"body","metal",10),e.box([-124,995,r*.81],[53,90,76],ge,"body","cloth",8),e.box([-151,1016,r*.81],[11,38,80],W,"body","leather",5)}}function n1(e){Be(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),Be(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],at,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],at,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],ft,"head","metal",{n:24,shape:.68}),ht(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),qe(e,oe([1665,8,163,140,1.15],5.133,28),oe([1686,6,158,137,1.15],5.133,28),de,"reflect");for(const t of[-1,1])e.oval([42,1611,t*125],[35,37,12],H,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],Y,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],W,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,H,"head","rubber");e.box([0,1636,144],[92,33,29],W,"head","rubber",7),e.box([39,1636,145],[27,40,39],H,"head","rubber",6),e.oval([53,1636,145],[4,15,15],de,"head","reflect",14)}function r1(e,t){n1(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),Ye(e,t?174:183,W);for(const r of[-1,1]){const a=r*(t?104:113);e.loft([[1004,83,a*1.29,16,22],[1100,107,a,21,24],[1220,124,a*.87,22,26],[1312,120,a*.88,22,27],[1392,85,a,21,28],[1433,23,a,28,27],[1447,-36,a,34,27]],W,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,a*.8],[-134,1403,a],[-83,1430,a],[-34,1436,a]],18,W,"body","rubber"),e.loft([[1340,126,a*.92,6,19],[1383,106,a,6,19]],de,"body","reflect",{n:10,shape:.6}),e.box([139,1148,a*.95],[16,39,56],H,"body","rubber",5),e.box([149,1148,a*.95],[6,16,39],Y,"body","metal",2)}pt(e,-92),e.box([-161,1182,0],[60,424,193],H,"pack","rubber",16);const o=(r,a,s)=>e.loft(r.map(([n,l])=>[n,-241,0,l,l]),a,"pack",s,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],H,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],H,"rubber"),o([[1290,74],[1352,74]],o1,"reflect");for(const r of[1084,1247])o([[r-21,75],[r-17,79],[r+17,79],[r+21,75]],W,"rubber"),e.box([-236,r,80],[50,39,13],Y,"pack","metal"),e.box([-236,r,87],[35,23,6],H,"pack","rubber");o([[936,18],[968,22]],ft,"metal"),e.oval([-241,945,35],[25,25,16],H,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,H,"body","rubber",10),e.oval([157,1211,88],[22,37,34],W,"body","rubber",16),e.oval([175,1211,88],[8,25,25],de,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,H,"body","metal")}function l1(e){Be(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],ee,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],ee,"head","metal",{n:40}),ht(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),qe(e,oe([1691,12,176,153,-1.26],1.26,24),oe([1700,11,172,149,-1.24],1.24,24),G,"rubber");for(const t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],G,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],Q,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],ee,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],G,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],_e,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],G,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],Q,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],G,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],Y,"head","metal"),e.box([172,1451,0],[18,50,60],ee,"head","metal",7),e.box([181,1452,0],[7,26,33],G,"head","rubber")}function i1(e,t){l1(e);const o=t?176:191,r=(s,n,l,c)=>[s,n,0,l,c],a=(s,n,l="leather",c="body")=>e.loft(s,n,c,l,{n:40,shape:.78});a([r(872,-7,149,209),r(905,-6,153,207),r(942,-4,147,193),r(991,-5,141,o)],ee,"cloth","waist");for(const s of[897,921,945]){const n=155-(s-897)*.13,l=215-(s-897)*.36;a([r(s,-5,n-5,l-6),r(s+6,-5,n,l),r(s+15,-5,n-6,l-8)],s===921?Q:W,"rubber","waist")}a([r(982,-5,143,o),r(1030,-4,143,o),r(1103,-2,143,o+1),r(1176,1,148,o+3),r(1297,0,150,o+7),r(1365,-7,142,o+17),r(1406,-12,121,o+8),r(1438,-8,107,132)],ee),a([r(1061,-3,146,o+3),r(1070,-3,149,o+6),r(1081,-3,146,o+3)],Y,"metal"),a([r(1327,-2,152,o+15),r(1355,-6,148,o+19)],Q),Ye(e,o,G),e.box([133,1255,0],[51,143,182],G,"body","rubber",17),e.box([159,1255,0],[31,119,160],ee,"body","metal",12),e.box([174,1272,0],[14,43,135],G,"body","rubber",6),e.box([181,1273,0],[6,27,118],_e,"body","reflect"),e.box([177,1226,-39],[12,24,44],Q,"body","metal",5);for(const s of[9,31,53])e.oval([175,1227,s],[8,7,7],G,"body","rubber",10);e.box([-186,1204,0],[109,452,224],G,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],ee,"pack","metal",23),e.box([-287,1298,0],[26,154,156],Q,"pack","metal",11),e.box([-302,1336,0],[10,23,122],_e,"pack","reflect",4);for(let s=0;s<4;s++)e.box([-293,1158-s*23,0],[10,11,115],G,"pack","rubber");for(const s of[-1,1]){const n=s*113;e.loft([[1031,-228,n,25,22],[1046,-228,n,41,36],[1071,-228,n,46,41],[1354,-228,n,46,41],[1376,-228,n,39,35],[1391,-228,n,22,19]],Y,"pack","metal",{n:16});for(const l of[1090,1310])e.loft([[l,-228,n,49,44],[l+29,-228,n,49,44]],Q,"pack","metal",{n:16});e.pipe([[-228,1386,n],[-213,1423,n],[-178,1445,s*99],[-145,1448,s*80],[-118,1445,s*71]],17,G,"pack","rubber",12),e.loft([[1297,144,s*58,17,34],[1348,136,s*73,14,29],[1397,108,s*85,14,26],[1430,65,s*96,18,25]],G,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,s*63],[22,22,22],Q,"body","metal",12),e.pipe([[151,1176,s*63],[168,1154,s*71],[161,1112,s*84],[134,1074,s*102],[102,1041,s*124],[80,1001,s*145]],13,G,"body","rubber",10)}}function c1(e,t,o){t==="titan"&&i1(e,o),t==="fire"&&r1(e,o),t==="police"&&s1(e,o)}const ue=[-1,1];function q(e,t,o,r,a=0,s="cloth"){const n=Math.max(2,...t.map(([,h,f])=>Math.ceil(Math.abs(f-h)/23))),l=([h,f,v],w)=>e.front(h,f+(v-f)*w,r+4*a*w*(1-w)),c=([,h,f])=>e.front(h,f,0);let u;for(let h=1;h<t.length;h++){const f=t[h-1],v=t[h],w=Math.ceil((v[0]-f[0])/20);for(let p=h===1?0:1;p<=w;p++){const y=f.map((m,b)=>m+(v[b]-m)*p/w);y[1]>y[2]&&([y[1],y[2]]=[y[2],y[1]]);const i=Array.from({length:n+1},(m,b)=>l(y,b/n));if(u){for(let m=0;m<n;m++)e.patch([u[m],i[m],i[m+1],u[m+1]],o,"body",s);e.patch([i[0],u[0],c(u[0]),c(i[0])],o,"body",s),e.patch([u[n],i[n],c(i[n]),c(u[n])],o,"body",s)}if(!u||h===t.length-1&&p===w)for(let m=0;m<n;m++){const b=[i[m],i[m+1],c(i[m+1]),c(i[m])];e.patch(u?b.reverse():b,o,"body",s)}u=i}}}function me(e,t,o,r,a,s,n="metal"){e.oval(e.front(t,o,r),[4,a,a],s,"body",n,12)}function f1(e,t){const o=t?"#514967":"#354f6d",r=t?"#453f5d":"#2d4562",a=t?"#f1e3d5":"#deebf3",s=t?"#c69b65":"#7c6a54",n=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],a,"body","cloth",{warp:([l,c,u],h,f)=>[l,c-f*11*Math.max(0,Math.cos(h)),u]}),q(e,[[n,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],a,4);for(const l of ue){const c=u=>u.map(([h,f,v])=>[h,l*f,l*v]);q(e,c([[n,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),r,12,6),q(e,c([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),q(e,c([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}q(e,[[924,9,13],[n,9,13]],t?"#241f34":"#19263a",3);for(const l of[n-8,n-106])me(e,l,-4,5,11,s);if(t)q(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),q(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),q(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),me(e,1375,14,36,9,s);else{q(e,[[n+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(const l of[1194,1248,1302,1356]){const c=29-(l-1194)*.093;e.pipe([e.front(l-8,-c,9),e.front(l,0,12),e.front(l+8,c,9)],2,"#e4ad76","body","silk",6)}q(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),q(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],a,5),q(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function dt(e,t,o){const r=t?19:-10,a=t?130:121,s=t?127:97,n=(f,v,w=0)=>[f,r+w,0,a+v,s+v],l=o?"#329d96":"#faf6ed",c=o?"#196e70":"#e8e1d2";if(e.loft([n(1637,-2),n(1640,2),n(o?1663:1707,3),n(o?1667:1711,0)],c,"head","cloth",{n:40}),o){e.loft([n(1658,0),n(1663,6),n(1700,7,-6),n(1738,1,-12),n(1754,-12,-15),n(1762,-42,-15),n(1764,-80,-15)],l,"head","cloth",{n:40});const f=r-a-5;e.oval([f,1650,0],[12,13,19],c,"head","cloth",12);for(const v of ue)e.pipe([[f,1653,0],[f-6,1663,29*v],[f-8,1658,48*v],[f-8,1647,39*v],[f-4,1648,5*v],[f-8,1613,14*v],[f-4,1575+9*v,24*v]],5,c,"head","cloth");return}const u=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],h=20;e.loft(u.map(([f,v])=>n(f,v)),l,"head","cloth",{n:6*h,warp:([f,v,w],p,y)=>{const i=u[y][2],m=(1+Math.cos(h*p+.5*Math.sin(3*p)))/2,b=i*(1-m*m);return[f+b*Math.cos(p),v+.27*i*Math.sin(3*p),w+b*Math.sin(p)]}})}function h1(e,t){dt(e,t,!0);const o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([n,l,c],u,h)=>[n,l-h*9*Math.max(0,Math.cos(u)),c]}),q(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(const n of ue)q(e,[[1275,0,3*n],[1301,0,25*n],[1428,64*n,92*n]],o,7,2);const r="#152a3b",a="#c4d3d6",s=(n,l)=>e.front(n,l,15);e.pipe([s(1190,-75),s(1230,-83),s(1280,-91),s(1330,-97),s(1380,-99),s(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],s(1410,94),s(1380,99),s(1330,98),s(1286,91)],6,r,"body","rubber",10),e.oval(s(1285,91),[8,13,10],r,"body","rubber",12);for(const n of ue){const l=(c,u)=>s(c,91+u*n);e.pipe([l(1285,0),l(1267,15),l(1247,25)],5,r,"body","rubber"),e.pipe([l(1248,25),l(1224,35),l(1192,41),l(1166,39),l(1152,26),l(1150,18)],3.5,a,"body","metal"),e.oval(l(1150,16),[6,6,9],r,"body","rubber",12)}e.pipe([s(1198,-76),s(1171,-73)],6.5,a,"body","metal"),e.oval(s(1166,-73),[13,25,25],a,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],r,"body","rubber",16),me(e,1166,-73,29,17,"#e0e5dd"),q(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),q(e,[[1100,-137,-34],[1114,-137,-34]],o,7),q(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),q(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],a,"body","metal",2),me(e,1073,-60,13,7,"#547787","cloth"),q(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function p1(e,t){dt(e,t,!1);const o="#3b4752",r="#f7f2e7",a="#925330",s="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],r),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),q(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],r,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(const n of ue){for(const l of[1248,1301,1354])me(e,l,n*49,7,9,"#313943","rubber");q(e,[[1190,n*67,n*91],[1270,n*74,n*98],[1370,n*88,n*113],[1412,n*83,n*106]],a,10,2,"leather"),me(e,1201,n*79,15,7,s)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,a,"body","leather"),q(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),q(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),q(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(const n of ue)e.pipe([e.front(1129,64*n,14),e.front(1090,64*n,14),e.front(1048,64*n,14),e.front(1048,34*n,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function d1(e,t,o){t==="business"&&f1(e,o),t==="surgeon"&&h1(e,o),t==="baker"&&p1(e,o)}const le="#101929",ke="#e8f6f2",u1=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function te(e,t,o,r,a,s,n,l=3){let c;for(const[u,h,f,v,w]of t){const[p,y]=n(u),i=Array.from({length:s+1},(m,b)=>{const x=p+(y-p)*b/s;return[h+(v+l)*Math.cos(x),u,f+o*(w+l)*Math.sin(x)]});if(c)for(let m=0;m<s;m++){const b=[c[m],i[m],i[m+1],c[m+1]];e.patch(o>0?b:b.reverse(),a,r,"silk")}c=i}}function m1(e,t,o){const r=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(r,o.suit,"body","cloth",{n:36});const a=r.slice(4,-2),s=u=>.51+Math.abs(u-(t?1080:1230))*(t?.0022:.002),n=u=>2.56-Math.abs(u-1090)*.002;for(const u of[-1,1])te(e,a,u,"body",o.panel,7,h=>[s(h),n(h)]),te(e,a,u,"body",o.trim,1,h=>[s(h)-.075,s(h)],4),te(e,a,u,"body",o.trim,1,h=>[n(h),n(h)+.042],4),te(e,r.slice(14,20),u,"body",ke,1,h=>{const f=.7-(h-1284)*.004;return[f,f+.03+(h-1284)*9e-4]});const l=t?-1:1,c=r.slice(8).map(([u,h,,f])=>[h+l*(f+2),u,0]);e.pipe(c,5,le,"body","rubber",8),e.box([c.at(-2)[0]+4*l,1406,0],[7,25,11],ke,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function ut(e,t,o,r,a=!1){const s=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([n,l,c,u,h])=>{const f=t?1:1+Math.min(.16,.065+(n-795)*3e-4);return[n,l,r*(c+(t?0:n<955?20:22)),u*f,h*f]});if(e.loft(t||a?s:s.slice(0,16),o.skin,"arm","skin",{n:20}),!a){if(!t){const n=s.slice(14).map(([f,v,w,p,y])=>[f,v,w,p+4,y+4]);e.loft(n,o.panel,"arm","cloth",{n:24});const[,l,c,u,h]=n[0];e.loft([[1185,l,c,u,h],[1203,l,c,u+2,h+3]],o.trim,"arm","silk",{n:24}),te(e,n,r,"arm",o.suit,2,f=>[1.2+(f-1190)*.003,1.95])}if(r===-1){const n=r*(t?224:244);e.loft([[832,-20,n,35,30],[856,-20,n,36,31]],le,"arm","rubber",{n:18}),e.box([-18,844,n-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,n-35],[30,33,5],le,"arm","glass",2)}}}function mt(e,t,o,r,a=!1){const s=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],n=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],l=([f,v,w,p,y])=>{const i=t?1:1+Math.min(.105,Math.max(0,(806-f)*37e-5));return[f,v,r*w,p*i,y*i]};if(e.loft(s.map(l),o.skin,"leg","skin",{n:20}),a)return;const c=n.map(l);e.loft(c,o.suit,"leg","cloth",{n:24});const u=c.slice(0,10),h=f=>.69+(f-507)*.0024;te(e,u,r,"leg",o.panel,5,f=>[h(f),2.03-(f-507)*8e-4]),te(e,u,r,"leg",o.trim,1,f=>[h(f)-.083,h(f)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(l),o.trim,"leg","silk",{n:24})}function bt(e,t,o,r){const a=r*77,s=t?46:49,n=lt(r);e.loft([n,[-78,52.5,a,107.5,s],[-62,52.5,a,107.5,s]],le,"foot","rubber",it(n,.54)),e.loft([[-66,52.5,a,107.5,s+1],[-61,52.5,a,107.5,s+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,a,75,s-10],[-53,39,a,82,s-6],[-39,39,a,84,s-6],[-28,30,a,73,s-8],[-11,13,a,52,s-14],[4,3,a,35,s-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let l=0;l<5;l++){const c=11.5-l*1.2;e.oval([123-l*l,-50,a+r*(-29+l*15)],[23-l,c,c],o.skin,"foot","skin",10)}e.loft([[-64,74,a,35,s+1],[-42,74,a,35,s+1],[-26,73,a,34,s-2],[-14,69,a,31,s-10],[-7,63,a,26,s-21],[-4,57,a,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(const l of[63,79])e.pipe([[l,-51,a+r*(s+2)],[l,-28,a+r*s],[l-4,-14,a+r*(s-10)],[l-8,-6,a+r*(s-21)],[l-10,-3,a]],3,ke,"foot","rubber",6)}function b1(e,t,o){const r=t?1630:1640,a=t?18:-11,s=t?128:121,n=t?128:96,l=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([h,f])=>[r+h,a-h*.036,0,s*f,n*f]);e.loft(l,o.cap,"head","rubber",{n:36}),e.loft([[r,a,0,s+1,n+1],[r+7,a,0,s+3,n+3]],o.suit,"head","rubber",{n:36});const c=r+33,u=a+s;e.pipe([[u+9,c,-16],[u+12,c+4,0],[u+9,c,16]],4,le,"head","rubber");for(const h of[-1,1]){for(const v of[-1,1]){const w=Array.from({length:16},(p,y)=>{const i=.43+(Math.PI-.43)*y/15,m=33+v*y*.95,b=m<25?1.01:1.01-(m-25)*.00167;return[a-m*.036+(s*b+3)*Math.cos(i),r+m,h*(n*b+3)*Math.sin(i)]});e.pipe(w,3.8,le,"head","rubber",6)}const f=37*h;e.oval([u-4,c,f],[18,22,34],le,"head","rubber",16),e.oval([u+4,c,f],[14,19,30],ke,"head","rubber",16),e.oval([u+8,c,f],[13,16,27],"#16628a","head","glass",16),e.pipe([[u+20,c+7,f-7],[u+19,c+10,f+6]],1.8,"#9ee6fd","head","reflect",6),te(e,l.slice(4,10),h,"head",ke,1,v=>{const w=1.12+(v-r-65)*.008;return[w,w+.16]})}}function v1(e,t){const o=u1[Number(t)];m1(e,t,o);for(const r of[-1,1])ut(e,t,o,r),mt(e,t,o,r),bt(e,t,o,r);b1(e,t,o)}const $e="#dca655";function y1(e,t){const o={skin:t?"#cfa993":"#976b55",panel:"#e6ab40",trim:"#a86b2e"};for(const f of[-1,1])ut(e,t,o,f,!0),mt(e,t,o,f,!0),bt(e,t,o,f);const r=t?0:17,a="#596041",s=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],[1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],[1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],[1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],[1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],[1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],[1427,-10,0,74,96]].map(([f,v,w,p,y])=>[f,v,w,p+r*.45,y+r]),n=([f,v,w],p)=>{const y=Math.max(0,Math.cos(p)),i=t?18*y*Math.exp(-(((v-1248)/72)**2+((Math.abs(w)-61)/58)**2)):0,m=Math.max(0,(v-1280)/147)**2*y**4,b=Math.sin(.094*v+.021*w)*Math.max(0,1-Math.abs(v-1090)/125);return[f+i+b*4*Math.cos(p)+42*m,v-97*m+7*b,w+3*b*Math.sin(p)]};e.loft(s,a,"body","cloth",{n:44,warp:n});const l=s.at(-1),c=Array.from({length:49},(f,v)=>{const w=v*Math.PI/24;return n([l[1]+(l[3]+1)*Math.cos(w),l[0],(l[4]+1)*Math.sin(w)],w)});e.pipe(c,4,"#323a28","body","cloth",6);for(const f of[-1,1])e.pipe([[3,1432,f*72],[75,1381,f*57],[112,1337,f*29],[123,1316,0]],1.8,$e,"body","metal",6);e.oval([128,1302,0],[6,19,13],$e,"body","metal",12),e.oval([134,1302,0],[3,14,9],"#db8631","body","silk",10);const u=Array.from({length:39},(f,v)=>{const w=v/38,p=Math.exp(-(((w-.81)/.14)**2));return[138+876*w,-6,0,132+62*(1-w)+20*p,159+r+114*(1-w)+26*p]}),h=([f,v,w],p)=>{const y=(1014-v)/876,i=10*p+1.35*y+.55*Math.sin(5*p-2*y),m=(4+11*y)*(Math.sin(i)+.46*Math.sin(i*2-.6)+.34*Math.sin(17*p));return[f+m*Math.cos(p),v+y*y*(12*Math.cos(5*p)+11*Math.sin(3*p)),w+m*Math.sin(p)]};e.loft(u,"#b5462a","skirt","print",{n:72,warp:h,caps:!1}),e.loft(u.slice(0,2).map(([f,v,w,p,y],i)=>[138+10*i,v,w,p+3,y+3]),"#71291b","skirt","cloth",{n:72,warp:h,caps:!1}),e.loft([[983,0,0,144,182+r],[1007,0,0,142,177+r],[1023,0,0,135,171+r]],"#863221","body","cloth",{n:40,warp:([f,v,w],p)=>[f,v+6*Math.sin(p*8),w]}),e.loft([[810,0,0,190,245+r],[832,0,0,198,243+r],[895,0,0,177,226+r],[962,0,0,157,208+r],[1008,0,0,149,184+r],[1024,0,0,133,172+r]],"#ead5b6","skirt","cloth",{n:24,start:.11,end:1.04,warp:([f,v,w],p)=>{const y=7*Math.sin(34*p+v*.002);return[f+y,v+Math.max(0,1-(v-810)/182)*(19*Math.cos(9*p)-30*p),w+y*.6]}}),e.oval([137,1010,12],[25,23,33],"#a83c22","body","print",12)}function x1(e){const t="#473422",o="#776342",r=Array.from({length:21},(n,l)=>e.front(1416-l*17,-107+l*10,11));r.unshift([-30,1426,-103],[32,1426,-105]);for(const n of[-11,0,11])e.pipe(r.map(([l,c,u])=>[l,c,u+n]),8,n?t:o,"body","leather",6);e.pipe([r[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],[-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],[115,1017,144]],16,t,"body","leather");const a=([n,l,c])=>[n-.28*c,1066+l-.55*c,56+c],s=(n,l,c,u,h)=>{e.loft([[-l*.5,.74],[6-l*.5,.95],[17-l*.5,1],[l*.5-17,1],[l*.5-5,.95],[l*.5,.74]].map(([f,v])=>[f,n,0,h*v,c*v]),u,"pack","leather",{n:24,shape:.53,warp:a})};s(146,164,129,t,43),s(160,151,124,o,36),e.pipe([a([191,49,-104]),a([200,53,0]),a([191,50,100])],4,t,"pack","leather"),e.pipe([a([195,30,-107]),a([203,34,0]),a([195,31,101])],1.8,"#c19b63","pack","metal"),e.box([181,1120,48],[14,39,63],$e,"pack","metal"),e.box([206,1091,54],[6,65,39],"#ddd0ae","pack","cloth"),e.box([211,1098,54],[3,9,29],"#ab4737","pack","cloth")}const V="#212834",Ee="#c29253",He="#dafa55",Se="#cfdbd8",vt={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],terracotta:[],saffron:["#d59138","#786d56","#b8762c","#69412c",10],flight:["#c17236","#b96431","#794126","#776046",9],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},Ge=Object.keys(vt);Ge.slice(0,Ge.indexOf("titan"));const Ie={linen:1190,breton:1240},fe=[-1,1],K=e=>Math.max(0,Math.min(1,e));function Z(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;const r=e[o-1],a=e[o],s=K((t-r[0])/(a[0]-r[0]));return r.map((n,l)=>n+(a[l]-n)*s)}function ne(e,t){const o=[e[0]];for(let r=1;r<e.length;r++){const a=e[r-1][0],s=e[r][0],n=Math.ceil((s-a)/t);for(let l=1;l<=n;l++)o.push(Z(e,a+(s-a)*l/n))}return o}const yt=["crew","rollneck","henley","hoodie","saffron"],Fe=["trench","parka","blouson","raincoat"],xt={flight:897,saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},X=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||yt.includes(e)||e==="cardigan"?"wool":"cloth";function w1(e,t,o,[r,,a,,s]){if(t==="titan")return;const n=t==="gi",l=t==="silk",c=t==="business",u=xt[t]??(t==="linen"?879:t==="breton"?913:n?759:c?817:t==="fire"?807:t==="surgeon"?837:855),h=[[u,-7,0,140+Math.max(0,855-u)*.21,201+Math.max(0,855-u)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([p,y,i,m,b])=>[p,y,i,m+s,b+s]),f=([p,y,i],m)=>{const b=o?24*Math.exp(-(((y-1244)/79)**2+((Math.abs(i)-66)/57)**2))*Math.max(0,Math.cos(m)):0,x=(Math.sin(.052*y+i*.021)+.6*Math.sin(.104*y-.014*i))*Math.exp(-(((y-1010)/110)**2)),S=Fe.includes(t)?K((936-y)/108):0,M=Math.sin(m),z=Math.cos(m);return[p+b+((c?1.3:3.1)*x+S*26*M*M)*z,y,i+(2.3*x+S*(7+19*z*z))*M]};e.front=(p,y,i=0)=>{const[,m,,b,x]=Z(h,p),S=Math.asin(Math.max(-.999,Math.min(.999,y/x)));return f([m+b*Math.cos(S)+i,p,y],S)};const v=ne(h,14);e.loft(v,r,"waist",X(t),{warp:f,n:48});const w=(p,y,i,m="cloth",b=3)=>e.loft(ne([Z(h,p),Z(h,p+y)],14).map(([x,S,M,z,g])=>[x,S,M,z+b,g+b]),i,"waist",m,{caps:!1,n:48,warp:f});if(w(u,7,c||Fe.includes(t)||t==="denim"?r:a),t==="linen"){for(const p of[-11,11])e.pipe(v.map(([y])=>e.front(y,p,3)),1.5,a,"waist");for(let p=944;p<1420;p+=74)e.oval(e.front(p,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(t==="breton"){for(let p=969;p<1340;p+=46)w(p,11,a,"cloth",1.7);w(1416,9,a,"cloth",2)}if(yt.includes(t)){w(u+2,41,a,"wool",2);const p=t==="rollneck"||t==="saffron";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[p?1493:1446,-4,0,p?80:86,p?79:87]],a,"body","wool",{n:32,caps:!1}),p&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],r,"body","wool",{caps:!1}),t==="henley"){for(const y of[-12,12])e.pipe([1427,1399,1360,1320].map(i=>e.front(i,y,4)),2,a);for(const y of[1401,1367,1333])e.oval(e.front(y,0,6),[3,6,6],V,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],r,"body","wool",{n:24});for(const y of fe)e.pipe([[1426,65],[1384,52],[1307,47],[1206+y*34,53]].map(([i,m])=>e.front(i,m*y,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([i,m])=>e.front(i,m*y,5)),4,a)}}if(t==="fire"||t==="police")for(const p of t==="fire"?[872,1154]:[1015,1251])w(p,59,t==="fire"?He:V),w(p+12,35,Se,"reflect",5);if(t==="fatigues"||t==="police"){w(954,58,V,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(const p of fe)e.box(e.front(986,119*p,5),[69,97,65],V,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],r,"body","twill");for(const p of fe)e.box(e.front(1233,p*82,2),[39,119,107],r,"body","twill",8),e.box(e.front(1270,p*83,21),[22,41,109],a,"body","cloth"),e.box(e.front(1323,p*82,6),[16,19,102],a),e.oval(e.front(1267,84*p,33),[3,6,6],V,"body","rubber",10);e.pipe(ne([[995],[1410]],24).map(([p])=>e.front(p,0,5)),6,a),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],V,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],Ee,"head","metal")}if(n||l){const p=l?"#243052":"#f8f6eb";for(const i of fe){const m=ne([[i>0?990:1164,i>0?-104:0],[1270,i*48],[1395,i*89],[1426,i*73]],12),b=m.map(([x,S])=>e.front(x,S,5+(i>0?7:0)));for(let x=1;x<b.length;x++){const[S,M]=m[x],[z,g]=m[x-1],k=i>0?20:11;e.patch([e.front(S,M-29,k),e.front(S,M+29,k),e.front(z,g+29,k),e.front(z,g-29,k)],p,"body",X(t))}for(const x of[-27,27])e.pipe(m.map(([S,M])=>e.front(S,M+x,i>0?21:12)),3.4,l?a:"#c6c2b6")}w(986,l?112:62,l?"#963e3c":V,"silk",13),w(993,6,l?a:"#525d63","cloth",16);const y=e.front(1015,0,27);e.box(y,[41,58,73],l?a:V,"body","silk",12);for(const i of fe)e.loft([[796-i*26,165,i*104,6,19],[932,171,i*83,10,22],[1020,161,i*19,9,19]],l?a:V,"tie","silk",{shape:.45,n:14})}}function M1(e,t,o,r,[a,,s,,n]){const l=r?215:237,c=o==="silk"?39:o==="gi"?17:0,u=o==="surgeon"||o==="baker",h=o==="flight"?975:Ie[o]??(u?o==="surgeon"?1138:1008:c?890:802),f=r?"#cfa993":"#956950",v=[[803,-19,l+9,31,28],[852,-19,l+7,33,31],[926,-19,l+4,44,41],[986,-21,l+1,50,46],[1056,-21,l,43,44],[1123,-24,l-6,52,49],[1196,-24,l-16,60,53],[1260,-25,l-23,62,56],[1327,-24,l-29,67,58],[1376,-24,l-37,61,50],[1402,-23,l-47,48,39],[1417,-20,l-64,26,22]],w=[Z(v,h),...v.filter(b=>b[0]>h)];h>822&&e.loft([...v.filter(b=>b[0]<h),Z(v,h+12)].map(([b,x,S,M,z])=>[b,x,S*t,M,z]),f,"arm","skin");const p=c?"looseArm":"arm",y=ne(w,15).map(([b,x,S,M,z])=>{const g=c*(1-K((b-h)/380)),k=9+n+g+(o==="flight"?13*K((1320-b)/180):0)+(o==="saffron"?24*K((b-823)/49)*K((1370-b)/320):0);return[b,x-g*.45,t*(S+n*.65+g*.64),M+k,z+k]}),i=([b,x,S],M)=>{const z=Math.exp(-(((x-1065)/84)**2))+.45*Math.exp(-(((x-841)/51)**2)),g=x*.083+3*Math.cos(M+.4*t),k=(Math.sin(g)*3.1+Math.sin(g*1.65+2*M)*2)*z+(1.3+.4*Math.cos(x*.039))*Math.sin(6*M+x*.007);return[b+k*Math.cos(M),x+z*4*Math.sin(M*4+.01*x),S+k*Math.sin(M)]};e.loft(y,a,p,X(o),{warp:i,n:28});function m(b,x,S,M="cloth",z=4){const g=k=>{const[,T,d,A,C]=Z(y,k);return[k,T,d,A+z,C+z]};e.loft([g(b),g(b+x)],S,p,M,{caps:!1,n:28})}if(m(h-4,Ie[o]?9:u?38:24,o==="business"?"#e3e8ed":o==="denim"?a:s),o==="breton")for(const b of[1291,1337])m(b,11,s);if(o==="silk"&&m(h+31,7,s,"silk"),o==="fire"||o==="police")for(const b of[908,1214])m(b,63,o==="fire"?He:s),m(b+12,37,Se,"reflect",7);if(o==="titan"){m(858,54,"#29444a","rubber"),m(1215,58,s);for(let b=977;b<1110;b+=24)m(b,11,"#475253","rubber");e.box([-6,964,t*(l+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(l+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(l+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(l+42)],[81,96,22],s,"arm","cloth",8);for(let b=0;b<3;b++)e.box([-15,1220+16*b,t*(l+54)],[49,5,4],o==="police"?Se:"#a19769","arm","reflect",1)}}function g1(e,t,o,r,a){const s=["fire","titan","fatigues","police","flight"].includes(o),n=t*77,l=s?9:0,c=Ie[o]?"#dfd8c8":o==="titan"?"#303839":"#171720";Ie[o]?e.loft([[-20,-5,n,36,33],[33,-3,n,34,32],[133,-8,t*78,40,38]],a?"#cfa993":"#956950","leg","skin"):s||e.loft([[-20,-5,n,40,36],[9,0,n,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":c,"leg","wool");const u=([f,v,w,p])=>[f,v,n,w+l,p+l],h=lt(t);e.loft([h,u([-74,52,107,47]),u([-63,52,107,47]),u([-58,51,106,46])],c,"foot","rubber",it(h)),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(u),r,"foot","leather",{shape:.76}),s&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(u),r,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(u),o==="fire"?He:o==="titan"?"#bb4828":c,"leg","rubber",{caps:!1}));for(let f=0;f<(s?6:3);f++){const v=80-11*Math.min(f,3)+l,w=-20+f*12;e.pipe([[v-12,w,n-23],[v+4,w+2,n],[v-12,w+2,n+23]],2.3,o==="surgeon"?"#d2ddd6":c,s?"leg":"foot","rubber")}}function z1(e,t,o,r,[,a,s,n,l]){const c=o==="flight"||o==="saffron"||o==="silk"||o==="gi"||o==="fatigues",u=["fire","titan","fatigues","police","flight"].includes(o),h=o==="saffron"?89:u?103:o==="gi"?67:o==="linen"?111:o==="breton"?76:5,f=r?-3:0,w=ne([[h,-3,78,u?67:51,u?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([i,m,b,x,S])=>{const M=K((800-i)/260),z=f+l*(.25+.5*M)+(c?12*M:0),g=Fe.includes(o)?K((i-xt[o]+8)/78):0,k=1-.51*g*g*(3-2*g);return[i,m,t*(b+.46*z),(x+z)*k,(S+.76*z)*k]}),p=([i,m,b],x)=>{const S=K((915-m)/200)*(c?1.45:.87),M=1.1*Math.exp(-(((m-435)/85)**2))+.85*Math.exp(-(((m-h-51)/56)**2)),z=m*.072+2.2*Math.cos(x*t+1.1)+.95*Math.cos(3*x+m*.042),g=S*(1.9*Math.sin(5*x+m*.005)+1.1*Math.cos(8*x-m*.007)+M*(2.8*Math.sin(z)+1.4*Math.sin(z*1.71+x)));return[i+g*Math.cos(x),m+M*4*Math.sin(x*3+m*.02),b+g*Math.sin(x)]};e.loft(w,a,"leg",X(o),{n:28,warp:p});function y(i,m,b,x=5,S="cloth"){const M=z=>{const[,g,k,T,d]=Z(w,z);return[z,g,k,T+x,d+x]};e.loft([M(i),M(i+m)],b,"leg",S,{caps:!1,n:30})}if(o==="saffron"?(y(h-5,59,"#625744",10),y(h+49,8,a,11),e.box([-4,703,188*t],[127,123,17],"#73664e","leg","cloth",8),e.box([-4,754,198*t],[134,32,6],"#645841","leg","cloth",4)):y(h-4,21,c?s:a),(o==="fire"||o==="titan")&&(y(180,73,o==="fire"?He:s),y(198,35,Se,8,"reflect")),u){const[,i,m,b,x]=Z(w,617);if(e.box([i-10,620,m+t*(x+8)],[118,146,39],a,"leg",X(o),10),e.box([i-10,668,m+t*(x+25)],[120,43,24],s,"leg","cloth",5),e.pipe([[i-48,659,m+t*(x+39)],[i+29,659,m+t*(x+39)]],2.5,Se,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([b-12,427,m],[26,78,59],s,"leg","rubber");for(let S=395;S<=465;S+=23)e.box([b+9,S,m],[9,9,73],V,"leg","rubber")}}if(o==="flight"){if(t===1){for(const i of[372,469])y(i,23,"#4c3b2e",10,"leather");e.loft([[343,76,85,18,49],[381,83,85,32,69],[465,80,85,36,68],[514,73,85,21,49]],"#657174","leg","leather",{shape:.67,n:16});for(const i of[387,418,449,480])e.box([112,i,85],[14,16,88],"#333a3e","leg","rubber")}else{y(711,29,"#3a3029",11,"leather"),e.box([95,619,-105],[12,86,88],"#cebc98","leg");for(const i of[605,637])e.box([103,i,-103],[3,6,62],"#574941","leg")}e.pipe([[81,-11,t*118],[98,-4,t*79],[79,-10,t*39]],10,"#964933","foot","leather")}if(o==="business"||o==="gi"||o==="silk"){const i=o==="business"?0:t*Math.PI/2,m=w.filter(([b])=>b<820).map(([b,x,S,M,z])=>p([x+M*Math.cos(i),b,S+z*Math.sin(i)],i));e.pipe(m,o==="business"?1.5:3,o==="silk"?Ee:a,"leg",X(o))}g1(e,t,o,n,r)}function k1(e,t){const o=t==="silk",r=o?"robe":"apron",a=o?"#106762":"#3b4752",s=o?148:471,l=ne([[s,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),c=([v,w,p],y)=>{const i=K((987-w)/(987-s)),m=(5+i*12)*(Math.sin(13*y+i*.95)+.48*Math.sin(21*y-i*.67));return[v+m*Math.cos(y),w+11*i*Math.sin(y*8),p+m*Math.sin(y)]},u={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:c};e.loft(l,a,r,X(t),u);function h([v,w,p,y,i],m){return c([w+y*Math.cos(m),v,p+i*Math.sin(m)],m)}for(const v of[u.start,u.end])e.pipe(l.map(w=>h(w,v)),o?7:3,o?Ee:"#e4d5ae",r,X(t));const f=l.slice(0,2).map(([v,w,p,y,i])=>[v,w,p,y+2,i+2]);e.loft(f,o?Ee:"#6f8589",r,X(t),u)}function S1(e,t,o,r=!1){const a=e==="F",s=Qt(a,t);if(Ft(s,o,t),r){const l=a?224:246;s.box([3,719,l],[142,11,72],"#18222c","arm","metal",4),s.box([3,725,l],[128,2,64],"#68a6ad","arm","reflect"),s.box([54,712,l-21],[19,4,19],"#101316","arm","rubber")}if(!t&&o)return s.finish();if(!Ge.includes(t))throw Error("Unknown outfit "+t);const n=[...vt[t]];if(t==="business"&&a&&(n[0]=n[1]="#34324b"),s.loft(a?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],a?"#cfa993":"#976b55","head","skin"),t==="swim")v1(s,a);else if(t==="terracotta")y1(s,a);else{w1(s,t,a,n),t==="saffron"&&x1(s),t==="flight"&&Tt(s,a);for(const l of fe)z1(s,l,t,a,n),M1(s,l,t,a,n);(t==="silk"||t==="baker")&&k1(s,t),Fe.includes(t)&&qt(s,t,a,n),["cardigan","overshirt","oxford","denim"].includes(t)&&Rt(s,t,a,n),["business","surgeon","baker"].includes(t)&&d1(s,t,a),["titan","fire","police"].includes(t)&&c1(s,t,a)}return s.finish()}function wt(e,t,o,r,a=!1){const s=e1(e,t==="F",o,r),n=S1(t,o,r,a),l=new Uint8Array(s.bytes.length+n.bytes.length);l.set(s.bytes),l.set(n.bytes,s.bytes.length);const c=new Uint32Array(s.indices.length+n.indices.length);c.set(s.indices);const u=s.bytes.length/24;return c.set(n.indices.map(h=>h+u),s.indices.length),{bytes:l,indices:c}}const A1=(e,t,o)=>`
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
`,T1=`// Rest-space tailoring before pose. Keep measurements of the source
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
`,C1=`fn flecks(p:vec3f)->f32{
  let a=fract(p*.1031);
  let b=a+dot(a,a.yzx+33.33);
  return fract((b.x+b.y)*b.z);
}
`;async function E1(e,t){const[o,r,a,s]=new Uint32Array(t,0,4);let n=16+r*24+a*4;if(o!==826820428||n>t.byteLength||s<1||s>5)throw Error("Invalid clothed model.");const l=e.createTexture({size:[1024,1024,s],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),c=new DataView(t),u=document.createElement("canvas");u.width=u.height=1024;const h=u.getContext("2d");for(let f=0;f<s;f++){const v=c.getUint32(n,!0);n+=4;const w=await createImageBitmap(new Blob([new Uint8Array(t,n,v)]));n+=v;for(let p=0;p<8;p++){const y=1024>>p;h.clearRect(0,0,y,y),h.drawImage(w,0,0,y,y),e.queue.copyExternalImageToTexture({source:u},{texture:l,mipLevel:p,origin:[0,0,f]},[y,y])}w.close()}if(n!==t.byteLength)throw Error("Unexpected model trailer.");return{atlas:l,vertices:r,n:a}}const I1=[-.89,Re,2.82];function F1(e){return wt(e,re.form,re.look,re.id)}const R1=[0,4,8].map(e=>"vec4f("+re.shape.slice(e,e+4).join(",")+")").join(","),q1=(e,t)=>Mt+gt+`
struct Fit {female:f32,face:f32,lengths:vec4f,build:vec4f,features:vec4f}
const lens=Fit(1.,${re.face},${R1});
const anchor=vec3f(${e?[0,Re,0]:I1});
const heading=${e?"0.":"-.32"};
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
${e?"@group(0) @binding(12) var<storage,read> hands:array<Posed>;":""}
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
${T1}
${C1}
${A1("F.eye.w","0.","true")}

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
 let hard=piece==${Xt};
 let t=F.eye.w;
 let look=watch();
 var q=proportions(p,arms,legs,hard,extra.y>.5);
 var n=norm.xyz;
${e?"":" if(p.y>1.46 && layerOf(v)<16){q+=sculpt(p,min(1.,abs(look.x)));}"}

${e?`
 let shoulder=vec3f(-.021,1.297,side*.23);
 let elbow=shoulder-vec3f(0.,.2785,0.);
 let upper=select(-.12+.045*sin(t*1.9),F.previous.x,side>0.);
 let lower=select(.29+.045*cos(t*1.9),F.previous.y,side>0.);
 let bearing=select(-.15,F.previous.z,side>0.);
 // Both articulated hands are in the fitted rest frame. The weights at
 // the cuff blend to the original arm before applying either elbow turn.
 if(id.x>=${t}u){
   let h=hands[id.x-${t}u];
   q=mix(q,h.pos.xyz,h.pos.w);
   n=mix(n,h.n.xyz,h.pos.w);
 }
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+yaw(pitch(arm-shoulder,upper),bearing),arms);
 n=mix(n,yaw(pitch(n,upper+lower*extra.x),bearing),arms);
`:`
 let shoulder=vec3f(-.009,1.346+lens.lengths.x*.001,side*.221);
 let elbow=shoulder+vec3f(-.012,-.291*lens.lengths.y,0.);
 let lift=1.-smoothstep(1.86,2.43,moth.y);
 let upper=select(-.17+.024*sin(t*1.51),.13+.44*lift,side>0.);
 let lower=select(.235,.92+.32*lift,side>0.);
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+pitch(arm-shoulder,upper),arms);
 n=mix(n,pitch(n,upper+lower*extra.x),arms);
`}

${e?`
 // F.pole carries the same head transform used for the new face. Keep
 // the curls fixed to the skull, with the collar on the breathing trunk.
 let hair=(piece==2 || (layerOf(v)==0 && p.y>1.35));
 if(hair){
   let neck=vec3f(0.,F.pole.w-anchor.y,0.);
   q=neck+yaw(pitch(q-neck,F.pole.x),F.pole.y);
   n=yaw(pitch(n,F.pole.x),F.pole.y);
 }
 let chest=smoothstep(.84,1.31,p.y)*(1.-legs)*(1.-arms);
 q.y+=F.pole.z*chest;
`:`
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
`}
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
 let key=normalize(${e?"vec3f(.79,.54,-.62)":"moth.xyz-f.world"});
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
${e?`
 let leaf=.91+.09*sin(6.*f.world.y+4.*sin(10.*f.world.x+6.*f.world.z));
 // Subtle sheen and strands across the larger scanned locks. Travel
 // along the head in rest space so they never slide when Ana turns.
 let hair=(f.layer==0 && p.y>1.35) || (mat==9 && p.y>1.44);
 if(hair){
   let part=smoothstep(.045,.10,p.x);
   let comb=mix(p.x+.007*sin(p.y*53.+p.z*26.),p.z+.006*sin(43.*p.y+19.*p.x),part);
   let striation=.52*sin(1110.*comb)+.31*sin(2651.*comb)+.17*sin(4782.*comb);
   color*=vec3f(1.25,1.10,1.04)*(1.+.26*striation*detail);
   let spec=pow(sat(dot(n,normalize(eye+vec3f(.14,.97,.53)))),11.);
   color+=vec3f(.028,.021,.017)*spec*(.8+.31*striation);
 }
 let daylight=leaf*(color*(vec3f(.49,.54,.59)+.24*n.y+sun*sat(dot(n,key))*vec3f(1.31,.96,.46)+
  .35*sat(dot(n,fill))+vec3f(.49,.31,.15)*sat(dot(n,rim)))+gold*glint*sun);
 return vec4f(pow(max(vec3f(0.),daylight*ambient),vec3f(.4545)),1.);
`:"return vec4f(pow(max(vec3f(0.),shade),vec3f(.4545)),1.);"}
}
`,H1=`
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
`;async function j1({device:e,hdr:t,asset:o,make:r,bind:a,frames:s,flame:n,measurement:l,sweep:c,url:u,picking:h=null}){const f=await fetch(u??"../picture-house/heath-human-F.bin");if(!f.ok)throw Error("Could not load Ana’s Heath scan ("+f.status+").");const v=await f.arrayBuffer(),{atlas:w}=await E1(e,v),p=h?h(wt(v,re.form,"denim",re.id)):F1(v),{bytes:y,indices:i}=p,m=GPUBufferUsage,b=h&&o("Ana · weighted palms and fingers",p.pose(0),m.STORAGE);let x=0;const S=o("Ana · tailored rest mesh",y,m.STORAGE),M=o("Ana · triangles",i,m.INDEX|m.STORAGE),z=y.length/24,g=r("Ana · posed vertices",z*32,m.STORAGE),k=e.createShaderModule({code:q1(h,p.start)+H1,label:"Orchid Walk · Ana"}),T=(await k.getCompilationInfo()).messages.filter(F=>F.type==="error");if(T.length)throw Error("Ana "+T[0].lineNum+" "+T[0].message);const d=F=>e.createComputePipelineAsync({layout:"auto",compute:{module:k,entryPoint:F}}),[A,C,E,I]=await Promise.all([d("dress"),d("query"),e.createRenderPipelineAsync({layout:"auto",vertex:{module:k,entryPoint:"suitDepth"},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less",depthBias:1,depthBiasSlopeScale:1.25}}),e.createRenderPipelineAsync({layout:"auto",vertex:{module:k,entryPoint:"dressed"},fragment:{module:k,entryPoint:"lantern",targets:[{format:t}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})]),R=e.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),U=w.createView({dimension:"2d-array"}),D=a(A,[s[0],S,g,null,null,null,null,null,n,null,null,null,b]),O=a(C,[s[0],null,null,g,M,l,null,null,null,c]),_=a(E,[null,null,null,g]),P=e.createTexture({size:[1024,1024],format:"depth32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}).createView(),j=e.createSampler({minFilter:"linear",magFilter:"linear",compare:"less-equal"}),L=s.map(F=>a(I,[F,S,null,g,null,null,U,R,n,null,P,j]));return{triangles:i.length/3,shadow:P,grasp(F){b&&F!==x&&(x=F,e.queue.writeBuffer(b,0,p.pose(x)))},pose(F){F.setPipeline(A),F.setBindGroup(0,D),F.dispatchWorkgroups(Math.ceil(z/64))},sense(F){this.pose(F),F.setPipeline(C),F.setBindGroup(0,O),F.dispatchWorkgroups(Math.ceil(i.length/192))},light(F,Pe){const ie=F.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:P,depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}});ie.setPipeline(E),ie.setBindGroup(0,_),ie.setIndexBuffer(M,"uint32"),ie.drawIndexed(i.length),Pe?.(ie),ie.end()},render(F,Pe){F.setPipeline(I),F.setBindGroup(0,L[Pe]),F.setIndexBuffer(M,"uint32"),F.drawIndexed(i.length)}}}export{re as a,Qt as c,j1 as f,I1 as m,Re as s};
