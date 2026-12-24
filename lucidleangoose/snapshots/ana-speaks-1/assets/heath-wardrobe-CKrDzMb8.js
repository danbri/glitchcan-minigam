const Z="#292727",ot="#493328",st="#90928a",me="#a29047",qt=[-1,1],kt=(t,e)=>Array.from({length:t},(o,r)=>e(r/(t-1),r));function be(t){t.loft([[1488,-30,-10,41,68],[1516,-25,-10,65,86],[1578,-18,-10,83,93],[1631,-9,-10,85,96]],"#19181c","head","wool",{n:20});for(let e=0;e<17;e++){const o=1.01+e*.267,r=2.4*e,n=1509+22*Math.cos(r)+18*Math.cos(o),a=kt(15,s=>{const i=8*s+r,l=87+23*Math.sin(2.85*s)+13*Math.cos(i)-38*s**5,m=2+17*Math.sin(s*Math.PI)**.67;return[n+(1737-n)*s,15+l*Math.cos(o)+9*Math.sin(i),-10+l*Math.sin(o)+9*Math.cos(i*1.23),m,m*.84]});t.loft(a,e%3?"#1c1a1c":"#242123","head","wool",{n:7,caps:!1}),e%2===0&&t.pipe(a.map(([s,i,l,,m])=>[i+(m+4)*Math.cos(o),s,l+(m+4)*Math.sin(o)]),2.4,"#19171a","head","wool",4)}for(let e=0;e<11;e++){const o=e*2.4,r=kt(13,n=>{const a=58+25*Math.sin(n*4.6)+9*Math.cos(e);return[16+a*Math.cos(o+n*.77),1687+52*Math.sin(n*3.15)+8*Math.sin(e*4),-10+a*Math.sin(o+n*.77)]});t.pipe(r,3+e%4,"#18171a","head","wool",5)}for(const e of qt)for(let o=0;o<3;o++){const r=kt(11,n=>[94+22*n+4*Math.cos(n*8+o),1731-74*n+5*o,-13+e*(16+18*o+9*Math.sin(8*n+o))]);t.pipe(r,2.4+o*.7,"#201a1a","head","wool",5)}}function ve(t,e){const o=e?10:0,r=e?-12:0,n=e?0:-17,a=[[1643,8,r,127,112],[1650,8,r,133,121],[1684,8,r,133,122],[1690,8,r,127,115]];t.loft(a,ot,"head","leather",{n:28,warp:([s,i,l])=>[s,i+o+.21*s,l]}),t.loft(a.slice(1,3).map(([s,i,l,m,d])=>[s,i,l,m+2,d+2]),"#78703e","head","cloth",{n:28,caps:!1,warp:([s,i,l])=>[s,i+o+.21*s,l]});for(const s of qt){const i=([d,f,v])=>[132+n+d-.39*v-.32*f,1691+o+f+.32*d,r+s*(48+v+.39*d)],l=(d,f,v,w,p)=>{t.loft([[-v,d,0,6,f*.73],[-v*.74,d,0,9,f],[v*.74,d,0,9,f],[v,d,0,6,f*.73]],w,"head",p,{n:14,shape:.53,warp:i})};l(-4,52,41,Z,"rubber"),l(9,46,36,me,"metal"),l(15,44,33,"#777676","metal"),l(23,38,28,"#18232b","leather");const m=[-27,-15,5,17].map(d=>i([33,17,d]));t.pipe(m,1.3,"#90a5ad","head","reflect",4),t.box([77+n,1682+o,r+s*96],[64,36,17],st,"head","metal",5);for(const d of[57,78,96])t.oval([d+n,1682+o,r+s*105],[5,7,3],Z,"head","rubber",6)}t.pipe([[142+n,1686+o,r-19],[152+n,1693+o,r],[142+n,1686+o,r+19]],9,ot,"head","leather")}function ye(t,e){ve(t,e);const o=e?221:243,r=(n,a,s,i,l)=>t.loft([[n,-4,0,s,i],[n+a,-4,0,s,i]],l,"waist","leather",{n:28,caps:!1,warp:([m,d,f])=>[m,d+.13*f,f]});r(919,62,157,210,ot),r(926,48,160,213,Z),r(1072,43,138,173,Z),t.box([165,950,-25],[21,68,81],st,"waist","metal",6),t.box([177,950,-25],[9,47,60],ot,"waist","leather",3);for(const n of qt){t.pipe([[41,1410,n*128],[-6,1430,n*123],[-76,1410,n*115],[-115,1370,n*109],[-133,1322,n*86],[-137,1254,n*56],[-137,1160,n*44],[-127,1099,n*70]],19,Z,"body","cloth");const a=kt(15,s=>t.front(1101+s*318,n*(81+52*s),18));for(const s of[-9,9])t.pipe(a.map(([i,l,m])=>[i,l,m+s]),13,Z,"body","cloth",6);t.box(t.front(1314,n*118,31),[21,46,52],st,"body","metal",5),t.box(t.front(1314,n*118,44),[9,28,36],ot,"body","cloth",2),t.loft([[965,-21,n*o,57,53],[979,-21,n*o,62,57],[1004,-21,n*o,61,56]],ot,"arm","cloth",{n:18}),t.loft([[793,-18,n*o,46,42],[820,-18,n*o,49,44],[854,-18,n*o,47,44]],Z,"arm","leather",{n:16});for(const s of[812,839])t.loft([[s,-18,n*o,51,47],[s+7,-18,n*o,51,47]],st,"arm","metal",{n:16,caps:!1});t.oval([-21,1268,n*(o+65)],[47,48,11],"#384452","arm","cloth",12),t.oval([-21,1268,n*(o+74)],[27,27,6],"#c34a31","arm","cloth",10),t.box([41,891,n*187],[114,136,62],ot,"waist","leather",12),t.box([49,927,n*216],[114,55,23],"#634632","waist","leather",8),t.oval([48,911,n*230],[8,9,4],st,"waist","metal",6)}t.box([143,1200,2],[54,146,115],"#414340","body","metal",9),t.oval([171,1205,0],[11,46,46],Z,"body","rubber",12),t.oval([182,1205,0],[5,31,31],"#67b990","body","reflect",10);for(let n=0;n<5;n++){const a=4+n*27,s=155-a*a*.0023;t.loft([[1053,s,a,11,11],[1118,s,a,11,11]],"#543633","body","metal",{n:8}),t.loft([[1109,s,a,12,12],[1126,s,a,12,12]],"#b63a22","body","rubber",{n:8}),t.loft([[1063,s,a,12,12],[1073,s,a,12,12]],st,"body","metal",{n:8})}t.loft([[1341,0,0,121,125],[1360,0,0,143,147],[1383,-5,0,141,145],[1397,-6,0,123,139],[1421,-3,0,130,136],[1451,-8,0,115,124],[1468,-11,0,108,117],[1478,-12,0,94,106]],"#73868b","body","wool",{n:36,warp:([n,a,s],i)=>[n,a-.25*n+14*Math.sin(2*i+a*.018),s]})}const Jt={ana:{colour:"#15161b",lift:3,part:4,wave:7,bob:116,width:.9},mira2:{colour:"#39221a",lift:14,part:-8,wave:4,bob:40,width:1.1},robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},_t=t=>!["surgeon","baker","titan","police","fire","fatigues"].includes(t);function xe(t,e){return _t(e)?1900:1645}const D=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));function Me(t,e,o,r){const n=Jt[o];if(!n||!_t(r))return;const a=t.getInt16(e,!0)/10,s=t.getInt16(e+2,!0)/10,i=t.getInt16(e+4,!0)/10;if(s<1394||!n.width&&Math.abs(t.getInt16(e+6,!0))!==6)return;const l=D((Math.abs(i+12)-68)/69),m=D((14-a)/95),d=D((1578-s)/201),f=D((s-1641)/106),v=n.wave*f*Math.cos(.063*i+.029*a),w=(n.bob??0)*D((Math.hypot(Math.min(0,a),i+10)-67)/45)*d;if(o==="ana"){const x=D((a-86)/36)*D((s-1623)/10)*D((1775-s)/97),c=x*D((i+75)/69),u=D((1555-s)/124)*D((Math.hypot(Math.min(0,a),i+10)-45)/47),b=l*Math.sin(s*.068+i*.052);t.setInt16(e+4,Math.round(10*(i*(1-.12*l)+4*f+b*9-9*c)),!0),t.setInt16(e+2,Math.round(10*(s+v+w+22*u+x*14+10*c)),!0),t.setInt16(e,Math.round(10*(a+7*b-9*x+10*u*m)),!0);return}if(o==="mira2"){const x=Math.sin(.052*s+.016*a+.021*i),c=l*d,u=D((a-78)/39)*D((s-1622)/12)*D((1775-s)/105),b=D((i+82)/53)*D((56-i)/62);t.setInt16(e+4,Math.round(10*(i+l*Math.sign(i)*(10+9*x+9*d)+n.part*f+u*11*Math.tanh((i+21)/27))),!0),t.setInt16(e+2,Math.round(10*(s+n.lift*f+v+w+8*c*x+u*(6+16*b))),!0),t.setInt16(e,Math.round(10*(a+.2*w*m+6*f+c*(19+12*x)-u*(4+8*b))),!0);return}const p=(1-(n.width??1))*l;t.setInt16(e+4,Math.round(10*(i*(1-p)+n.part*f)),!0),t.setInt16(e+2,Math.round(10*(s+n.lift*f+v+w)),!0),t.setInt16(e,Math.round(10*(a+.2*w*m+.33*n.lift*f)),!0)}function we(t,e,o){const r=e?141:117,n=1619,a=o?"#956d48":"#372b2b",s=i=>t.pipe(i.map(([l,m,d])=>[l,m,d-(e?12:0)]),o?1.5:2.2,a,"head",o?"metal":"leather",5);for(const i of[-1,1]){const l=m=>Math.sign(m)*Math.pow(Math.abs(m),o?1:.61);s(Array.from({length:21},(m,d)=>{const f=d*Math.PI/10,v=l(Math.sin(f)),w=l(Math.cos(f));return[r-6*w,n+(o?23:19)*v,i*(36+27*w)]})),s([[r-6,n+6,i*63],[r-14,n+6,i*72],[61,n+3,i*(e?94:76)],[1,n-3,i*(e?102:81)],[-15,n-17,i*(e?103:80)]])}s([[r+6,n+3,-9],[r+8,n+7,0],[r+6,n+3,9]])}function Se(t,e,o){const r=Jt[e];if(!(!r||!_t(o))){if(e==="ana"&&be(t),e==="mira2")for(const n of[-1,1]){const a=n*92-10;for(let s=0;s<3;s++){const i=Array.from({length:17},(l,m)=>{const d=m/16,f=d*Math.PI,v=Math.sin(f),w=Math.sin(2.6*f+.47*s+.4*n),p=42+28*d+14*w-13*s-27*d**5;return[1442+18*s+216*d,p,a+n*(23*v+4*s-8*w-17*d),1+10*v,1+9*v]});t.loft(i,s===1?"#49332c":"#3b2924","head","wool",{n:8,caps:!1})}}!o&&r.width&&t.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),o!=="swim"&&["ruth","eli","alma"].includes(e)&&we(t,!!r.width,e!=="eli")}}const Rt=[-1,1],ht=(t,e,o)=>"#"+[1,3,5].map(r=>{const n=parseInt(t.slice(r,r+2),16),a=parseInt(e.slice(r,r+2),16);return Math.round(n+(a-n)*o).toString(16).padStart(2,"0")}).join("");function Gt(t,e,o){o(t[0]);for(let r=1;r<t.length;r++){const n=t[r-1],a=t[r],s=Math.max(1,...a.map((i,l)=>Math.ceil(Math.abs(i-n[l])/e)));for(let i=1;i<=s;i++)o(n.map((l,m)=>l+(a[m]-l)*i/s))}}function ze(t,e,o,[r,,n,,a]){const s=e==="cardigan",i=e==="denim",l=e==="oxford",m=s?"wool":"cloth",d=ht(r,"#181311",.24),f=i?d:ht(r,n,.48),v=ht(r,"#f9f4e8",.13),w=i?ht(r,n,.77):ht(r,"#ede7db",.24);function p(h,A,C,I=0,H=m){const E=Math.max(2,...h.map(([,$,O])=>Math.ceil(Math.abs(O-$)/21)));let B;Gt(h,16,([$,O,U])=>{const F=[];for(let P=0;P<=E;P++){const L=P/E;F.push(t.front($,O+(U-O)*L,C+4*I*L*(1-L)))}if(!B||$===h.at(-1)[0]){const P=L=>t.front($,O+(U-O)*L/E);for(let L=0;L<E;L++)t.patch([F[L],F[L+1],P(L+1),P(L)],A,"waist",H)}if(F.unshift(t.front($,O,0)),F.push(t.front($,U,0)),B)for(let P=1;P<F.length;P++)t.patch([B[P-1],F[P-1],F[P],B[P]],A,"waist",H);B=F})}function x(h,A,C=1.4,I=w){for(let H=1;H<h.length;H++){const E=h[H-1],B=h[H],$=B[0]-E[0],O=B[1]-E[1],U=.5*C/Math.hypot($,O);let F;Gt([E,B],15,([P,L])=>{const Et=[t.front(P-O*U,L+$*U,A),t.front(P+O*U,L-$*U,A)];F&&t.patch([F[0],F[1],Et[1],Et[0]],I,"waist",m),F=Et})}}function c(h,A,C,I){const H=l?"#e6e2d4":i?"#c3a57f":s?"#503e32":"#755e48";t.oval(t.front(h,A,C),[2.7,I,I],H,"waist",i?"metal":"leather",8)}const u=s?8:l?24:18;if(t.loft([[1413,-11,0,87+a,95+a],[1434,-10,0,80+a,88+a],[1443+u,-10,0,75+a,79+a],[1442+u,-10,0,69+a,73+a]],s?d:f,"body",m,{n:32,caps:!1,warp:([h,A,C],I,H)=>[h,A-Math.min(H,2)*u*.68*Math.max(0,Math.cos(I))**3,C]}),s){t.loft([[857,-7,0,144+a,205+a],[900,-7,0,142+a,200+a]],f,"waist","wool",{n:180,caps:!1,warp:([h,A,C],I)=>{const H=1.5*Math.cos(90*I);return[h+H*Math.cos(I),A,C+H*Math.sin(I)]}}),p([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),p([[859,-23,23],[1150,-23,23]],f,7,1.8);for(const h of Rt){p([[1144,-21*h,12*h],[1235,6*h,42*h],[1385,52*h,94*h],[1431,54*h,88*h]],f,8+.5*h,3);for(const A of[1,9,17])x([[1151,h*(A-13)],[1235,h*(A+10)],[1385,h*(A+58)],[1431,h*(A+58)]],12,2,d),x([[860,A*h],[1145,A*h]],9,2,d);p([[902,53*h,127*h],[919,44*h,141*h],[1029,42*h,126*h]],r,4,2),p([[1004,42*h,131*h],[1033,42*h,126*h]],f,8,2),x([[1033,h*42],[1033,h*126]],10,3,d)}for(let h=897;h<1150;h+=80)c(h,0,12,9);return}const b=e==="overshirt",y=l?1351:1278,g=l?14:19,M=l?1358:i?1328:1340;b?p([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(p([[y-4,-4,4],[1400,-44,44],[1446,-57,57]],l?"#e5dbcc":"#ddd7c7",4),p([[859,-g,g],[y,-g,g]],f,5,1));for(const h of Rt){if(b){const A=[[859,41],[1100,20],[1284,17],[1441,48]];if(p(A.map(([C,I])=>[C,I*h,(I+24)*h]),f,7,1),x(A.map(([C,I])=>[C,(I+4)*h]),9),h>0)for(const[C,I]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])c(C,I,10,7)}else x([[864,h*(g-4)],[y,h*(g-4)]],7),p([[y-5,0,h*g],[1406,31*h,55*h],[1437,35*h,64*h]],f,7,1);p([[M,74*h,77*h],[M+19,55*h,84*h],[1407,22*h,105*h],[1435,39*h,81*h],[1447,47*h,67*h]],v,10,4),x([[M+7,75*h],[1407,29*h],[1435,44*h]],15),l&&c(M+13,72*h,15,4.5)}const S=b?0:l?7:6;for(let h=0;h<S;h++)c(887+h*(y-894)/(S-1),0,8,l?5:7);const z=o?131:143,k=b?48:37,T=(z+k)*.5;for(const h of Rt){if(l&&h<0)continue;const A=l?1172:i?1163:1136,C=l?1282:i?1292:1270,I=i?22:10;if(p([[A,h*(T-8),h*(T+8)],[A+I,h*k,h*z],[C,h*k,h*z]],l?r:v,5,1),x([[C,h*(k+4)],[A+I+2,h*(k+4)],[A+5,h*T],[A+I+2,h*(z-4)],[C,h*(z-4)]],7),l)x([[C-12,39*h],[C-12,(z-2)*h]],7),x([[C,37*h],[C,z*h]],7,2,d);else{const H=i?23:8;if(p([[C-42,h*(T-4),h*(T+4)],[C-42+H,(k-3)*h,(z+3)*h],[C+5,(k-3)*h,(z+3)*h]],f,9,2),x([[C-38+H,k*h],[C-38,T*h],[C-38+H,z*h]],12),c(C-23,h*T,13,6),i)for(const E of[0,5])x([[1304+E,20*h],[1346+E,153*h]],3),x([[902,h*(56+E)],[1084,h*(49+E)],[1174,h*(59+E)]],3)}}if(i){t.loft([[857,-7,0,144+a,205+a],[900,-7,0,142+a,201+a]],f,"waist","cloth",{n:44,caps:!1});for(const h of[863,895])x([[h,-155],[h,155]],8)}}function q(t,e,o,r=5,n=0,a="cloth"){const s=Math.max(n?2:1,...e.map(([,m,d])=>Math.ceil(Math.abs(d-m)/21)));function i([m,d,f]){return Array.from({length:s+1},(v,w)=>{const p=w/s;return t.front(m,Math.min(d,f)+Math.abs(f-d)*p,r+4*p*(1-p)*n)})}let l=i(e[0]);for(let m=1;m<e.length;m++){const d=e[m-1],f=e[m],v=Math.ceil((f[0]-d[0])/18);for(let w=1;w<=v;w++){const p=i(d.map((c,u)=>c+(f[u]-c)*w/v)),x=p[0][1]<=920?"waist":"body";for(let c=0;c<s;c++)t.patch([l[c],p[c],p[c+1],l[c+1]],o,x,a);if(n){const c=([,u,b])=>t.front(u,b);t.patch([p[0],l[0],c(l[0]),c(p[0])],o,x,a),t.patch([l[s],p[s],c(p[s]),c(l[s])],o,x,a)}l=p}}}function St(t,e){return"#"+t.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*e)).toString(16).padStart(2,"0")).join("")}function ke(t,e,o,[r,,n,,a]){const s=e==="trench",i=e==="parka",l=e==="blouson",m=e==="raincoat";if(!s&&!i&&!l&&!m)return;const d=s?728:i?797:l?887:772,f=St(r,.59),v=St(r,.84),w=St(r,1.095),p=l?"#b09266":"#85877d",x=(b,y,g=10,M=7,S=p)=>t.oval(t.front(b,y,g),[3.3,M,M],S,b<920?"waist":"body",s?"leather":"metal",8);function c(b,y,g,M,S,z,k){const T=h=>[h,g-M/2,g+M/2];q(t,[T(b),...b<920&&y>920?[T(920)]:[],T(y)],S,z,0,k)}for(const b of[-1,1]){const y=z=>z.map(([k,T,h])=>[k,b*T,b*h]),g=l?950:920,M=l?1061:1038,S=o?116:137;q(t,y([[g,68,90],[M,S-10,S+12]]),f,5),q(t,y([[g,74,91],[M,S-4,S+13]]),w,8,2),(m||i)&&q(t,y([[1281,S+14,S+17],[1366,113,116],[1420,74,77]]),v,4)}if(s){c(d+5,1174,63,4,f,4);for(const M of[-1,1]){for(const z of[862,976,1090,1204])x(z,M*(z>1140?57:49),7,10,"#493128");const S=z=>z.map(([k,T,h])=>[k,M*T,M*h]);q(t,S([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),w,12,6),q(t,S([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),v,10,4)}const b=o?"#6f3242":"#334354";q(t,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],b,6,4,"wool"),q(t,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],St(b,1.19),11,5,"wool"),t.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],b,"body","wool",{n:22,warp:([M,S,z],k)=>[M,S-13*Math.cos(k),z]});const y=[1012,1034,1051].map(M=>{const S=(M-984)/68;return[M,2*S,0,136+a+S*(o?-17:2),(o?169:191)+a+S*(o?-18:-12)]});t.loft(y,v,"body","cloth",{n:36,caps:!1});const g=(M,S,z,k,T,h)=>{const A=[[-z,-S],[-z,S],[z,S],[z,-S],[-z,-S]];t.pipe(A.map(([C,I])=>t.front(1032+C,M+I,16)),T,k,"body",h,6)};g(-12,26,18,"#725437",3.7,"metal"),g(43,4,19,"#835a40",3,"leather");return}if(i||m){const b=i?17:0,y=([M,S,z],k)=>[M,S-21*Math.cos(k)**2+6*Math.sin(k*3),z],g=[[1226,-124,0,35+b,52],[1261,-130,0,48+b,97],[1328,-119,0,63+b,121],[1385,-99,0,72+b,130],[1421,-82,0,66+b,114]];if(t.loft(g,r,"body","cloth",{n:24,warp:y}),t.loft([g.at(-1),[1436,-83,0,64+b,107],[1440,-78,0,40,70]],v,"body","cloth",{n:24,warp:y}),t.loft([[1396,-6,0,112+a,123],[1425,-6,0,101+a,109],[1460,-6,0,79+a,87]],r,"body","cloth",{n:24,warp:([M,S,z],k)=>[M,S-15*Math.cos(k),z]}),m){c(d+7,1430,3,42,w,6),c(d+7,1427,25,3,f,7);for(const M of[841,988,1135,1282,1402])x(M,3);for(const M of[-1,1]){const S=o?135:151;q(t,[[1253,M*32,M*42],[1262,M*30,M*S],[1271,M*30,M*S]],v,5),q(t,[[1260,M*31,M*41],[1269,M*31,M*S],[1295,M*31,M*S]],w,8,2)}return}for(const M of[-1,1]){const S=[[1405,67],[1379,72],[1328,61],[1285+M*7,70]];t.pipe(S.map(([z,k])=>t.front(z,k*M,13)),3.3,n,"body","cloth",6),x(1405,67*M,13,6),t.pipe([[1281+M*7,70],[1297+M*7,68]].map(([z,k])=>t.front(z,k*M,14)),4,p,"body","metal",6)}}else{const b=[920,-7,0,140+a,198+a];t.loft([[887,-7,0,144+a,205+a],b],n,"waist","wool",{n:40,caps:!1}),t.loft([b,[943,-5,0,140+a,(o?188:193)+a]],n,"body","wool",{n:40,caps:!1}),t.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),q(t,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(const y of[-1,1])q(t,[[1270,y*16,y*23],[1348,y*40,y*104],[1415,y*55,y*87]],v,11,6,"leather"),q(t,[[1246,0,y*7],[1355,y*47,y*52],[1420,y*54,y*59]],p,13,0,"metal");q(t,[[1199,-132,-54],[1210,-132,-54]],f,5),q(t,[[1202,-129,-56],[1206,-129,-56]],p,7,0,"metal")}const u=i?1380:1249;c(d+5,u,0,18,f,7),c(d+6,u,0,5,p,9,"metal"),t.pipe([t.front(u,0,12),t.front(u-9,3,18),t.front(u-32,7,16)],4,p,"body","metal",6)}const ge=12,Ae=ge+4,Te={social:4+2*Ae},Ce=`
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
`,Ie=`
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
`,xt=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}];[...xt.map(t=>t.id)];const He=[.019,.009,...xt.map(t=>t.fat)],Nt={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Wt=t=>"Material("+[t.density,t.shear,t.loss,t.activeShortening,t.stiffening].join(",")+")",Ee=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Wt(Nt.muscle)};
const FAT=${Wt(Nt.fat)};
const SITE_DEPTH=array<f32,7>(${He});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Re=Ee+`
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
`,Bt=.09353,Xt=Bt-.0772,je=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],Kt=t=>je.map(e=>"vec3f("+e[t]+")").join(","),Pe=t=>`
const WIDTH=${Bt};
const SPREAD=${Xt};
struct Side {
  roll:vec4f,    // leg angle, angular speed, sine, cosine minus one
  support:vec4f, // left and right N, transverse N, local pressure shift m
  activation:vec4f,  // right medius, longus, left medius, longus
  pulls:vec4f,   // tendon tension N
  effort:vec4f,  // muscle moment, hip acceleration, positive work, feedback
  history:array<f32,${t}>,
}
fn rollPair(p:vec2f,r:vec4f)->vec2f{
  return p+p*r.w+vec2f(-p.y,p.x)*r.z;
}
const atFemur=array<vec3f,2>(${Kt("femur")});
const atPelvis=array<vec3f,2>(${Kt("pelvis")});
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
`,Fe=`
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
`,ct=12,Le=[-.00554,.42722],bt=[-.055,.16],Oe=.044,Qt=.082,it=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function De({from:t,to:e,via:o,wrap:r}){const n=Math.abs(r),a=Math.sign(r),s=o??e,i=([v,w],p)=>{const x=Math.hypot(v,w);if(!(n>0&&x>n))throw RangeError("Attachment inside joint guide");const c=Math.atan2(w,v)+p*Math.acos(n/x);return[n*Math.cos(c),n*Math.sin(c),c]},l=i(t,a),m=i(s,-a),d=a*(m[2]-l[2]),f=Math.atan2(Math.sin(d),Math.cos(d));return{a:l.slice(0,2),b:m.slice(0,2),sweep:f}}const Vt=it.map(De),zt=t=>"array<vec4f,6>("+t.map(e=>"vec4f("+e.join(",")+")").join(",")+")",qe=Re+Ce+Ie+Pe(ct)+`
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
  delayedKnee:array<vec2f,${ct}>,
  afferent: array<vec4f,${ct}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${xt.length}>,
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
const FLOOR=${Qt};
const SOLE=vec2f(${bt});
// Metatarsophalangeal axis in the ankle frame. Extension is toe-up.
const MTP=vec2f(.100,-.060);
fn toePoint(p:vec2f,extension:f32)->vec2f{return MTP+rot(-extension,p-MTP);}
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${Le});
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
const ends=${zt(it.map(t=>[...t.from,...t.to]))};
const guides=${zt(it.map((t,e)=>[...t.via??t.to,t.wrap,Vt[e].sweep]))};
const touch=${zt(Vt.map(t=>[...t.a,...t.b]))};
const lateral=${zt(it.map(t=>[...t.lateral,0]))};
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
    centre=rot(proximal,vec2f(${it[4].centre}));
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
`,jt=t=>"array<f32,6>("+it.map(e=>e[t]+".0").join(",")+")";function _e(t,e){const o=Object.entries({MASS:e?"cmd.massKg":t.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return e?`
${o.map(([r])=>"var<private> "+r+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([r,n])=>r+"="+n+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${Te.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([r,n])=>"const "+r+"="+n+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Be(t,e=!1){return qe+`
const H=1./240.;
const AFFERENT_TICKS=${ct}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${_e(t,e)}
const CAP=${jt("peak")};
const K=${jt("k")};
const D=${jt("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${e?", walker:u32, massKg:f32, solvedArm:f32":""} }
${Fe}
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
const siteCoord=array<vec4f,5>(${xt.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${xt.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${ct}u;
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
    for(var k=0u;k<${ct}u;k++){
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
`}Be(74);const te=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool","print"];function ee(t){return[-1e3*Qt,500*(bt[0]+bt[1]),t*1e3*(Bt-Xt),500*(bt[1]-bt[0]),1e3*Oe]}function oe(t,e=.66){return{n:32,shape:e,split:100,warp:(r,n,a)=>{const s=Math.round(16*n/Math.PI);return(s===6||s===26)&&(r[0]=100,a||(r[2]=t[2]+(s===6?1:-1)*t[4])),r}}}const $t=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell","skirt"],b1=$t.indexOf("shell"),Pt=(t,e)=>t.map((o,r)=>o+e[r]),et=(t,e)=>t.map((o,r)=>o-e[r]),vt=(t,e)=>t.map(o=>o*e),pt=([t,e,o],[r,n,a])=>[e*a-o*n,o*r-t*a,t*n-e*r],ut=t=>vt(t,1/Math.max(1e-6,Math.hypot(...t))),Yt=(t,e)=>Math.sign(t)*Math.abs(t)**e,Ft=2*Math.PI;function ne(t,e){const o=new Int16Array(t.buffer,t.byteOffset,t.byteLength/2);let r=0;for(let n=0;n<e.length;n+=3){const a=12*e[n],s=12*e[n+1],i=12*e[n+2],l=o[s]-o[a],m=o[s+1]-o[a+1],d=o[s+2]-o[a+2],f=o[i]-o[a],v=o[i+1]-o[a+1],w=o[i+2]-o[a+2];m*w===d*v&&d*f===l*w&&l*v===m*f||(e[r++]=a/12,e[r++]=s/12,e[r++]=i/12)}return e.length=r,{bytes:t,indices:new Uint32Array(e)}}const mt=(t,e,o)=>{const r=Math.max(0,Math.min(1,(o-t)/(e-t)));return r*r*(3-2*r)};function $e(t,e){if(t==="foot")return[0,0,1,0,0];if(t==="arm"||t==="looseArm"||t==="glove"){const o=t==="glove"?1:mt(1410,1330,e),r=o*mt(1003,1103,e);return[0,0,0,r,o-r]}if(t==="leg"){const o=mt(943,802,e),r=mt(70,-16,e),n=o*mt(355,495,e);return[n,o-n-r,r,0,0]}return[0,0,0,0,0]}function Ue(t,e){const o=[],r=[],n=[],a=[];function s(c,u,b){const y=te.indexOf(b);e==="titan"&&["head","pack","body"].includes(u)&&(u="shell");const g=$t.indexOf(u);if(!/^#[a-f0-9]{6}$/i.test(c)||y<0||g<0)throw Error("Bad garment "+[c,u,b]);const M=parseInt(c.slice(1),16);return{rgb:M,part:u,material:b,code:g,layer:16+256*y+(M&255)}}function i(c,u,b){return o.push(c),r.push(u),n.push(b),o.length-1}function l(c,u,b,y){const g=c.length,M=vt(c.reduce(Pt,[0,0,0]),1/g);y!==void 0&&(M[0]=y);const S=ut(pt(et(c[1],M),et(c[0],M))),z=vt(S,b),k=i(M,z,u);c.forEach(T=>i(T,z,u));for(let T=0;T<g;T++){const h=k+1+T,A=k+1+(T+1)%g;a.push(k,b>0?A:h,b>0?h:A)}}function m(c,u,b=!0,y=!1,g){const M=o.length,S=c[0].length;for(let z=0;z<c.length;z++){const k=c[z],T=c[Math.max(0,z-1)],h=c[Math.min(c.length-1,z+1)];for(let A=0;A<S;A++){const C=(A+1)%S,I=et(k[y?Math.min(A+1,S-1):C],k[y?Math.max(0,A-1):(A+S-1)%S]),H=i(k[A],ut(pt(et(h[A],T[A]),I)),u),E=M+S*z+C;z&&(!y||C)&&a.push(H-S,H,E,E,E-S,H-S)}}b&&!y&&(l(c[0],u,-1,g),l(c.at(-1),u,1,g))}function d(c,u,b="body",y="cloth",g={}){const{n:M=32,shape:S=1,caps:z=!0,warp:k,start:T=0,end:h=Ft}=g,A=h-T<Ft-1e-5,C=c.map(([I,H,E,B,$],O)=>Array.from({length:M},(U,F)=>{const P=T+(h-T)*F/(A?M-1:M),L=[H+B*Yt(Math.cos(P),S),I,E+$*Yt(Math.sin(P),S)];return k?k(L,P,O):L}));m(C,s(u,b,y),z,A,g.split)}function f([c,u,b],[y,g,M],S,z="body",k="cloth",T=20){const h=Math.max(4,Math.ceil(T/2)),A=Array.from({length:h+1},(C,I)=>{const H=Math.PI*(I/h-.5),E=Math.max(.001,Math.cos(H));return[u+g*Math.sin(H),c,b,y*E,M*E]});d(A,S,z,k,{n:T,caps:!1})}function v([c,u,b],[y,g,M],S,z="body",k="cloth",T=3){const h=y*.5,A=g*.5,C=M*.5,I=Math.max(.01,Math.min(h*.96,A*.96,C*.96,T)),H=[[-A,.05],[-A+I*.32,.72],[-A+I,1],[A-I,1],[A-I*.32,.72],[A,.05]];m(H.map(([E,B])=>Array.from({length:12},($,O)=>{const U=Math.floor(O/3),F=U*Math.PI/2+O%3*Math.PI/4;return[c+(U===0||U===3?h-I:I-h)+I*B*Math.cos(F),u+E,b+(U<2?C-I:I-C)+I*B*Math.sin(F)]})),s(S,z,k))}function w(c,u,b,y="body",g="cloth",M=8){if(c.length<2)return;let S;const z=c.map((k,T)=>{const h=ut(et(c[Math.min(c.length-1,T+1)],c[Math.max(0,T-1)]));(!S||Math.abs(h.reduce((C,I,H)=>C+I*S[H],0))>.98)&&(S=Math.abs(h[0])<.84?[1,0,0]:[0,0,1]);const A=ut(pt(S,h));return S=pt(h,A),Array.from({length:M},(C,I)=>{const H=Ft*I/M;return Pt(k,Pt(vt(S,u*Math.cos(H)),vt(A,u*Math.sin(H))))})});m(z,s(b,y,g))}function p(c,u,b="body",y="cloth"){const g=s(u,b,y),M=ut(pt(et(c[1],c[0]),et(c[2],c[0]))),S=o.length;c.forEach(z=>i(z,M,g));for(let z=2;z<c.length;z++)a.push(S,S+z-1,S+z)}function x(){const c=new Uint8Array(o.length*24),u=new DataView(c.buffer);for(let b=0;b<o.length;b++){const y=b*24,g=o[b],M=n[b],{part:S,material:z}=M,k=$e(M.part,g[1]);if(!g.every(Number.isFinite)||!r[b].every(Number.isFinite))throw Error("Invalid garment vertex");for(let h=0;h<3;h++)u.setInt16(y+2*h,Math.round(10*g[h]),!0),u.setInt8(y+8+h,Math.round(127*r[b][h]));u.setInt16(y+6,(g[2]<0?-1:1)*(2+M.layer),!0),c[y+11]=M.code;for(let h=0;h<2;h++)u.setUint16(y+12+2*h,15360+4*(M.rgb>>16-h*8&255),!0);let T=255;for(let h=0;h<5;h++){const A=Math.min(T,Math.max(0,Math.round(k[h]*255)));c[y+16+h]=A,T-=A}c[y+21]=t?0:255,e==="titan"?c[y+22]=S==="shell"?255:232:z==="metal"||z==="glass"?c[y+22]=255:e==="fire"||e==="police"?c[y+22]=184:["fatigues","business","surgeon","baker"].includes(e)&&z!=="skin"&&(c[y+22]=97)}return ne(c,a)}return{loft:d,oval:f,box:v,pipe:w,patch:p,finish:x}}function Ge(t,e,o,r){const[,n,a]=new Uint32Array(t,0,4),s=new DataView(t,16,n*24),i=new Uint32Array(t,16+24*n,a),l=o==="titan"||o==="fire",m=xe(r,o),d=["anya","jules","ian","omar"].includes(r),f=e?1394:1415;function v(u){const b=24*u,y=s.getUint16(b+12,!0);if(s.getUint16(b+14,!0)<=14784||y>=14492)return!1;if(y>=14048)return s.getInt16(b,!0)>100;const M=s.getInt16(b+4,!0);return Math.abs(M)<1660&&!(M<0&&y>13888&&s.getInt16(b+2,!0)<14370)}const w=[],p=new Map,x=new Uint8Array(24*n),c=new DataView(x.buffer);for(let u=0;u<a;u+=3){const b=[i[u],i[u+1],i[u+2]],y=b.map(z=>s.getInt16(24*z+2,!0)/10),g=Math.abs(s.getInt16(24*b[0]+6,!0))-2,M=y.some(z=>z>=f)&&y.some(z=>z<m)&&(e?b.every(v):g!==0&&g!==3),S=y.some(z=>z<822)&&b.every(z=>s.getUint8(24*z+20)>160);if(!(o&&!M&&!S))for(const z of b){if(!p.has(z)){const k=24*p.size;p.set(z,p.size),x.set(new Uint8Array(t,16+24*z,24),k),(M||!o)&&Me(c,k,r,o),d&&M&&(c.setInt16(k+4,-c.getInt16(k+4,!0),!0),c.setInt8(k+10,-c.getInt8(k+10)));const T=c.getInt16(k+2,!0)/10,h=c.getInt16(k+4,!0)/10;o?M?(c.setInt16(k+2,Math.round(10*Math.min(m,Math.max(f,T))),!0),e&&l&&Math.abs(h)>88&&c.setInt16(k+4,Math.round(Math.sign(h)*(880+1.8*(Math.abs(h)-88))),!0),x.fill(0,k+16,k+21)):(c.setInt16(k+2,Math.round(10*Math.min(T,822)),!0),o==="flight"&&(c.setInt16(k+6,(h<0?-1:1)*(16+256*te.indexOf("leather")+38+2),!0),c.setUint16(k+12,15536,!0),c.setUint16(k+14,15516,!0)),l&&(x[k+11]=$t.indexOf("glove"),c.setInt16(k+6,(h<0?-1:1)*319,!0),c.setUint16(k+12,15500,!0),c.setUint16(k+14,15520,!0))):T>m&&c.setInt16(k+2,10*m,!0)}w.push(p.get(z))}}return ne(x.slice(0,24*p.size),w)}const j="#182126",G="#303a3e",K="#97a8aa",lt="#e2e8de",yt="#19273a",Ne="#195080",Zt="#f5c417",ae="#df9c26",We="#eaed55",X="#e6dfc8",_="#23515a",J="#b54f32",Lt="#83edf1";function tt([t,e,o,r,n],a,s){return Array.from({length:s+1},(i,l)=>{const m=n+(a-n)*l/s;return[e+o*Math.cos(m),t,r*Math.sin(m)]})}function It(t,e,o,r,n){for(let a=0;a+1<e.length;a++)t.patch([e[a],o[a],o[a+1],e[a+1]],r,"head",n)}function Ot(t,e,o,r,n){const a=e.map(s=>tt(s,2*Math.PI-s[4],32));for(let s=1;s<a.length;s++)It(t,a[s-1],a[s],o,r);for(const s of[0,32])t.pipe(a.map(i=>i[s]),n,j,"head","rubber");t.pipe(a[0],n,j,"head","rubber")}function se(t,e,o,r){const n=tt(e,-e[4],24);It(t,n,tt(o,-o[4],24),r,"glass"),t.pipe(n,5,j,"head","rubber")}function Ut(t,e,o){t.loft([[962,-5,0,148,e],[969,-5,0,151,e+3],[1015,-5,0,151,e+3],[1022,-5,0,148,e]],o,"body","leather",{shape:.83}),t.box([149,993,0],[21,55,77],j,"body","rubber",6),t.box([160,993,0],[6,34,44],K,"body","metal",2),t.box([164,993,0],[5,24,29],o,"body","rubber",1)}function re(t,e){t.box([131,1298,e],[53,103,61],j,"body","rubber",8),t.box([160,1305,e],[10,73,48],G,"body","rubber",4),t.pipe([[139,1340,e-16],[139,1362,e-16],[122,1420,e-12]],5,j,"body","rubber"),t.box([139,1351,e+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)t.box([165,1293+o*9,e],[3,4,34],j,"body","rubber",1);t.box([165,1332,e-11],[4,6,9],"#a7eaa3","body","reflect",1)}function Ke(t,e){const o=e?19:-8,r=e?139:128,n=e?117:101,a=e?26:36;t.loft([[1634,o,0,r+a-4,n+14],[1639,o,0,r+a,n+18],[1646,o,0,r+13,n+11],[1651,o,0,r,n]],j,"head","leather",{n:48});const s=e?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(t.loft([[1642,o,0,r,n],[1685,o,0,r,n],...s],yt,"head","cloth",{n:48}),!e){t.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],K,"head","metal",{n:20});for(const d of[-1,1])t.pipe([[o,1684,d*101],[o,1720,d*96],[o,1760,d*86],[o,1796,d*70],[o,1820,d*48],[o,1832,d*21]],3,j,"head","cloth")}const i=48;for(let d=0;d<2;d++){const f=p=>tt([p,o,r+2,n+2,0],2*Math.PI,i),v=f(1649+16*d),w=f(1665+16*d);for(let p=0;p<i;p++)t.patch([v[p],w[p],w[p+1],v[p+1]],(p+d)%2?j:lt,"head","cloth")}const l=1710,m=o+r-3;for(let d=0;d<8;d++){const f=(w,p)=>[m,l+Math.cos(w)*p,Math.sin(w)*p],v=d*Math.PI/4;t.patch([f(v,29),f(v+.51,16),f(v,5),f(v-.51,16)],lt,"head","metal")}t.oval([m,l,0],[7,18,18],K,"head","metal",14),t.oval([m+4,l,0],[6,13,13],Ne,"head","glass",14)}function Ve(t,e){Ke(t,e),t.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],yt,"body","cloth"),re(t,-87),t.box([139,1254,4],[26,102,69],yt,"body","cloth",6),t.box([158,1256,4],[31,83,62],j,"body","rubber",7),t.oval([175,1272,4],[7,20,20],K,"body","metal",14),t.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),t.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),t.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),Ut(t,e?168:179,j);for(const o of[-1,1]){const r=o*(e?103:111);t.box([121,982,r],[51,117,69],yt,"body","cloth",8),t.box([147,1011,r],[13,49,70],G,"body","leather",6),t.oval([154,998,r],[4,7,7],j,"body","metal",10),t.box([-124,995,r*.81],[53,90,76],yt,"body","cloth",8),t.box([-151,1016,r*.81],[11,38,80],G,"body","leather",5)}}function Ye(t){Ot(t,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),Ot(t,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],Zt,"metal",6),t.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],Zt,"head","metal",{n:40}),t.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],ae,"head","metal",{n:24,shape:.68}),se(t,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),It(t,tt([1665,8,163,140,1.15],5.133,28),tt([1686,6,158,137,1.15],5.133,28),lt,"reflect");for(const e of[-1,1])t.oval([42,1611,e*125],[35,37,12],j,"head","rubber",14),t.oval([42,1611,e*134],[22,23,7],K,"head","metal",12),t.oval([42,1611,e*139],[10,11,5],G,"head","rubber",10),t.pipe([[36,1557,e*111],[58,1518,e*78],[85,1486,e*46],[93,1485,0]],8,j,"head","rubber");t.box([0,1636,144],[92,33,29],G,"head","rubber",7),t.box([39,1636,145],[27,40,39],j,"head","rubber",6),t.oval([53,1636,145],[4,15,15],lt,"head","reflect",14)}function Ze(t,e){Ye(t),t.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),Ut(t,e?174:183,G);for(const r of[-1,1]){const n=r*(e?104:113);t.loft([[1004,83,n*1.29,16,22],[1100,107,n,21,24],[1220,124,n*.87,22,26],[1312,120,n*.88,22,27],[1392,85,n,21,28],[1433,23,n,28,27],[1447,-36,n,34,27]],G,"body","cloth",{n:14,shape:.55}),t.pipe([[-164,1343,n*.8],[-134,1403,n],[-83,1430,n],[-34,1436,n]],18,G,"body","rubber"),t.loft([[1340,126,n*.92,6,19],[1383,106,n,6,19]],lt,"body","reflect",{n:10,shape:.6}),t.box([139,1148,n*.95],[16,39,56],j,"body","rubber",5),t.box([149,1148,n*.95],[6,16,39],K,"body","metal",2)}re(t,-92),t.box([-161,1182,0],[60,424,193],j,"pack","rubber",16);const o=(r,n,a)=>t.loft(r.map(([s,i])=>[s,-241,0,i,i]),n,"pack",a,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],j,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],j,"rubber"),o([[1290,74],[1352,74]],We,"reflect");for(const r of[1084,1247])o([[r-21,75],[r-17,79],[r+17,79],[r+21,75]],G,"rubber"),t.box([-236,r,80],[50,39,13],K,"pack","metal"),t.box([-236,r,87],[35,23,6],j,"pack","rubber");o([[936,18],[968,22]],ae,"metal"),t.oval([-241,945,35],[25,25,16],j,"pack","rubber",14),t.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,j,"body","rubber",10),t.oval([157,1211,88],[22,37,34],G,"body","rubber",16),t.oval([175,1211,88],[8,25,25],lt,"body","glass",16),t.pipe([[183,1211,88],[182,1225,96]],2,j,"body","metal")}function Je(t){Ot(t,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],X,"metal",8),t.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],X,"head","metal",{n:40}),se(t,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),It(t,tt([1691,12,176,153,-1.26],1.26,24),tt([1700,11,172,149,-1.24],1.24,24),_,"rubber");for(const e of[-1,1])t.oval([-13,1593,e*148],[66,69,25],_,"head","rubber",20),t.oval([-13,1593,e*163],[53,55,17],J,"head","metal",16),t.oval([-13,1593,e*175],[39,40,9],X,"head","metal",16),t.box([-13,1593,e*184],[48,17,6],_,"head","rubber",3),t.box([-13,1593,e*188],[34,7,4],Lt,"head","reflect",2);t.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],_,"body","rubber"),t.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],J,"head","metal"),t.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],_,"head","rubber"),t.loft([[1458,6,0,172,155],[1464,6,0,172,155]],K,"head","metal"),t.box([172,1451,0],[18,50,60],X,"head","metal",7),t.box([181,1452,0],[7,26,33],_,"head","rubber")}function Xe(t,e){Je(t);const o=e?176:191,r=(a,s,i,l)=>[a,s,0,i,l],n=(a,s,i="leather",l="body")=>t.loft(a,s,l,i,{n:40,shape:.78});n([r(872,-7,149,209),r(905,-6,153,207),r(942,-4,147,193),r(991,-5,141,o)],X,"cloth","waist");for(const a of[897,921,945]){const s=155-(a-897)*.13,i=215-(a-897)*.36;n([r(a,-5,s-5,i-6),r(a+6,-5,s,i),r(a+15,-5,s-6,i-8)],a===921?J:G,"rubber","waist")}n([r(982,-5,143,o),r(1030,-4,143,o),r(1103,-2,143,o+1),r(1176,1,148,o+3),r(1297,0,150,o+7),r(1365,-7,142,o+17),r(1406,-12,121,o+8),r(1438,-8,107,132)],X),n([r(1061,-3,146,o+3),r(1070,-3,149,o+6),r(1081,-3,146,o+3)],K,"metal"),n([r(1327,-2,152,o+15),r(1355,-6,148,o+19)],J),Ut(t,o,_),t.box([133,1255,0],[51,143,182],_,"body","rubber",17),t.box([159,1255,0],[31,119,160],X,"body","metal",12),t.box([174,1272,0],[14,43,135],_,"body","rubber",6),t.box([181,1273,0],[6,27,118],Lt,"body","reflect"),t.box([177,1226,-39],[12,24,44],J,"body","metal",5);for(const a of[9,31,53])t.oval([175,1227,a],[8,7,7],_,"body","rubber",10);t.box([-186,1204,0],[109,452,224],_,"pack","rubber",20),t.box([-242,1217,0],[103,418,169],X,"pack","metal",23),t.box([-287,1298,0],[26,154,156],J,"pack","metal",11),t.box([-302,1336,0],[10,23,122],Lt,"pack","reflect",4);for(let a=0;a<4;a++)t.box([-293,1158-a*23,0],[10,11,115],_,"pack","rubber");for(const a of[-1,1]){const s=a*113;t.loft([[1031,-228,s,25,22],[1046,-228,s,41,36],[1071,-228,s,46,41],[1354,-228,s,46,41],[1376,-228,s,39,35],[1391,-228,s,22,19]],K,"pack","metal",{n:16});for(const i of[1090,1310])t.loft([[i,-228,s,49,44],[i+29,-228,s,49,44]],J,"pack","metal",{n:16});t.pipe([[-228,1386,s],[-213,1423,s],[-178,1445,a*99],[-145,1448,a*80],[-118,1445,a*71]],17,_,"pack","rubber",12),t.loft([[1297,144,a*58,17,34],[1348,136,a*73,14,29],[1397,108,a*85,14,26],[1430,65,a*96,18,25]],_,"body","cloth",{n:12,shape:.6}),t.oval([143,1176,a*63],[22,22,22],J,"body","metal",12),t.pipe([[151,1176,a*63],[168,1154,a*71],[161,1112,a*84],[134,1074,a*102],[102,1041,a*124],[80,1001,a*145]],13,_,"body","rubber",10)}}function Qe(t,e,o){e==="titan"&&Xe(t,o),e==="fire"&&Ze(t,o),e==="police"&&Ve(t,o)}const ft=[-1,1];function R(t,e,o,r,n=0,a="cloth"){const s=Math.max(2,...e.map(([,d,f])=>Math.ceil(Math.abs(f-d)/23))),i=([d,f,v],w)=>t.front(d,f+(v-f)*w,r+4*n*w*(1-w)),l=([,d,f])=>t.front(d,f,0);let m;for(let d=1;d<e.length;d++){const f=e[d-1],v=e[d],w=Math.ceil((v[0]-f[0])/20);for(let p=d===1?0:1;p<=w;p++){const x=f.map((u,b)=>u+(v[b]-u)*p/w);x[1]>x[2]&&([x[1],x[2]]=[x[2],x[1]]);const c=Array.from({length:s+1},(u,b)=>i(x,b/s));if(m){for(let u=0;u<s;u++)t.patch([m[u],c[u],c[u+1],m[u+1]],o,"body",a);t.patch([c[0],m[0],l(m[0]),l(c[0])],o,"body",a),t.patch([m[s],c[s],l(c[s]),l(m[s])],o,"body",a)}if(!m||d===e.length-1&&p===w)for(let u=0;u<s;u++){const b=[c[u],c[u+1],l(c[u+1]),l(c[u])];t.patch(m?b.reverse():b,o,"body",a)}m=c}}}function dt(t,e,o,r,n,a,s="metal"){t.oval(t.front(e,o,r),[4,n,n],a,"body",s,12)}function t1(t,e){const o=e?"#514967":"#354f6d",r=e?"#453f5d":"#2d4562",n=e?"#f1e3d5":"#deebf3",a=e?"#c69b65":"#7c6a54",s=e?1100:1064;t.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],n,"body","cloth",{warp:([i,l,m],d,f)=>[i,l-f*11*Math.max(0,Math.cos(d)),m]}),R(t,[[s,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],n,4);for(const i of ft){const l=m=>m.map(([d,f,v])=>[d,i*f,i*v]);R(t,l([[s,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),r,12,6),R(t,l([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),R(t,l([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}R(t,[[924,9,13],[s,9,13]],e?"#241f34":"#19263a",3);for(const i of[s-8,s-106])dt(t,i,-4,5,11,a);if(e)R(t,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),R(t,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),R(t,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),t.oval(t.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),dt(t,1375,14,36,9,a);else{R(t,[[s+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(const i of[1194,1248,1302,1356]){const l=29-(i-1194)*.093;t.pipe([t.front(i-8,-l,9),t.front(i,0,12),t.front(i+8,l,9)],2,"#e4ad76","body","silk",6)}R(t,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),R(t,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],n,5),R(t,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function ie(t,e,o){const r=e?19:-10,n=e?130:121,a=e?127:97,s=(f,v,w=0)=>[f,r+w,0,n+v,a+v],i=o?"#329d96":"#faf6ed",l=o?"#196e70":"#e8e1d2";if(t.loft([s(1637,-2),s(1640,2),s(o?1663:1707,3),s(o?1667:1711,0)],l,"head","cloth",{n:40}),o){t.loft([s(1658,0),s(1663,6),s(1700,7,-6),s(1738,1,-12),s(1754,-12,-15),s(1762,-42,-15),s(1764,-80,-15)],i,"head","cloth",{n:40});const f=r-n-5;t.oval([f,1650,0],[12,13,19],l,"head","cloth",12);for(const v of ft)t.pipe([[f,1653,0],[f-6,1663,29*v],[f-8,1658,48*v],[f-8,1647,39*v],[f-4,1648,5*v],[f-8,1613,14*v],[f-4,1575+9*v,24*v]],5,l,"head","cloth");return}const m=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],d=20;t.loft(m.map(([f,v])=>s(f,v)),i,"head","cloth",{n:6*d,warp:([f,v,w],p,x)=>{const c=m[x][2],u=(1+Math.cos(d*p+.5*Math.sin(3*p)))/2,b=c*(1-u*u);return[f+b*Math.cos(p),v+.27*c*Math.sin(3*p),w+b*Math.sin(p)]}})}function e1(t,e){ie(t,e,!0);const o="#105d60";t.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([s,i,l],m,d)=>[s,i-d*9*Math.max(0,Math.cos(m)),l]}),R(t,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(const s of ft)R(t,[[1275,0,3*s],[1301,0,25*s],[1428,64*s,92*s]],o,7,2);const r="#152a3b",n="#c4d3d6",a=(s,i)=>t.front(s,i,15);t.pipe([a(1190,-75),a(1230,-83),a(1280,-91),a(1330,-97),a(1380,-99),a(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],a(1410,94),a(1380,99),a(1330,98),a(1286,91)],6,r,"body","rubber",10),t.oval(a(1285,91),[8,13,10],r,"body","rubber",12);for(const s of ft){const i=(l,m)=>a(l,91+m*s);t.pipe([i(1285,0),i(1267,15),i(1247,25)],5,r,"body","rubber"),t.pipe([i(1248,25),i(1224,35),i(1192,41),i(1166,39),i(1152,26),i(1150,18)],3.5,n,"body","metal"),t.oval(i(1150,16),[6,6,9],r,"body","rubber",12)}t.pipe([a(1198,-76),a(1171,-73)],6.5,n,"body","metal"),t.oval(a(1166,-73),[13,25,25],n,"body","metal"),t.oval(t.front(1166,-73,25),[5,21,21],r,"body","rubber",16),dt(t,1166,-73,29,17,"#e0e5dd"),R(t,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),R(t,[[1100,-137,-34],[1114,-137,-34]],o,7),R(t,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),R(t,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),t.box(t.front(1107,-82,13),[8,28,15],n,"body","metal",2),dt(t,1073,-60,13,7,"#547787","cloth"),R(t,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function o1(t,e){ie(t,e,!1);const o="#3b4752",r="#f7f2e7",n="#925330",a="#cd9951";t.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],r),t.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),R(t,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],r,4),t.pipe([t.front(1200,-69,5),t.front(1250,-70,5),t.front(1300,-71,5),t.front(1360,-73,5),t.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(const s of ft){for(const i of[1248,1301,1354])dt(t,i,s*49,7,9,"#313943","rubber");R(t,[[1190,s*67,s*91],[1270,s*74,s*98],[1370,s*88,s*113],[1412,s*83,s*106]],n,10,2,"leather"),dt(t,1201,s*79,15,7,a)}t.pipe([t.front(1408,-95,8),t.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],t.front(1421,95,12),t.front(1408,95,8)],10,n,"body","leather"),R(t,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),R(t,[[1209,-97,97],[1220,-97,97]],"#495968",10),R(t,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(const s of ft)t.pipe([t.front(1129,64*s,14),t.front(1090,64*s,14),t.front(1048,64*s,14),t.front(1048,34*s,14),t.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function n1(t,e,o){e==="business"&&t1(t,o),e==="surgeon"&&e1(t,o),e==="baker"&&o1(t,o)}const at="#101929",Mt="#e8f6f2",a1=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function Q(t,e,o,r,n,a,s,i=3){let l;for(const[m,d,f,v,w]of e){const[p,x]=s(m),c=Array.from({length:a+1},(u,b)=>{const y=p+(x-p)*b/a;return[d+(v+i)*Math.cos(y),m,f+o*(w+i)*Math.sin(y)]});if(l)for(let u=0;u<a;u++){const b=[l[u],c[u],c[u+1],l[u+1]];t.patch(o>0?b:b.reverse(),n,r,"silk")}l=c}}function s1(t,e,o){const r=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,e?178:171],[888,-9,0,113,e?181:174],[930,-3,0,106,e?172:167],[973,3,0,99,e?155:160],[1018,5,0,e?91:101,e?138:154],[1057,6,0,e?87:102,e?130:151],[1094,4,0,e?88:102,e?129:153],[1135,1,0,e?94:104,e?135:161],[1182,-2,0,e?102:109,e?143:173],[1220,4,0,e?113:116,e?150:181],[1251,5,0,e?117:118,e?154:186],[1284,0,0,e?112:115,e?157:189],[1320,-7,0,e?100:108,e?165:196],[1350,-11,0,e?91:101,e?172:202],[1370,-14,0,e?85:95,e?168:196],[1386,-15,0,e?78:89,e?150:179],[1398,-16,0,e?73:84,e?119:147],[1411,-15,0,e?70:79,e?87:105],[1422,-13,0,e?68:77,e?72:82]];t.loft(r,o.suit,"body","cloth",{n:36});const n=r.slice(4,-2),a=m=>.51+Math.abs(m-(e?1080:1230))*(e?.0022:.002),s=m=>2.56-Math.abs(m-1090)*.002;for(const m of[-1,1])Q(t,n,m,"body",o.panel,7,d=>[a(d),s(d)]),Q(t,n,m,"body",o.trim,1,d=>[a(d)-.075,a(d)],4),Q(t,n,m,"body",o.trim,1,d=>[s(d),s(d)+.042],4),Q(t,r.slice(14,20),m,"body",Mt,1,d=>{const f=.7-(d-1284)*.004;return[f,f+.03+(d-1284)*9e-4]});const i=e?-1:1,l=r.slice(8).map(([m,d,,f])=>[d+i*(f+2),m,0]);t.pipe(l,5,at,"body","rubber",8),t.box([l.at(-2)[0]+4*i,1406,0],[7,25,11],Mt,"body","metal",2),t.loft([[1414,-14,0,e?72:81,e?85:99],[1421,-13,0,e?71:80,e?77:86],[1431,-12,0,e?70:79,e?75:84]],o.trim,"body","silk",{n:28})}function ce(t,e,o,r,n=!1){const a=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([s,i,l,m,d])=>{const f=e?1:1+Math.min(.16,.065+(s-795)*3e-4);return[s,i,r*(l+(e?0:s<955?20:22)),m*f,d*f]});if(t.loft(e||n?a:a.slice(0,16),o.skin,"arm","skin",{n:20}),!n){if(!e){const s=a.slice(14).map(([f,v,w,p,x])=>[f,v,w,p+4,x+4]);t.loft(s,o.panel,"arm","cloth",{n:24});const[,i,l,m,d]=s[0];t.loft([[1185,i,l,m,d],[1203,i,l,m+2,d+3]],o.trim,"arm","silk",{n:24}),Q(t,s,r,"arm",o.suit,2,f=>[1.2+(f-1190)*.003,1.95])}if(r===-1){const s=r*(e?224:244);t.loft([[832,-20,s,35,30],[856,-20,s,36,31]],at,"arm","rubber",{n:18}),t.box([-18,844,s-30],[36,38,10],o.trim,"arm","rubber",4),t.box([-18,844,s-35],[30,33,5],at,"arm","glass",2)}}}function le(t,e,o,r,n=!1){const a=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],s=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],i=([f,v,w,p,x])=>{const c=e?1:1+Math.min(.105,Math.max(0,(806-f)*37e-5));return[f,v,r*w,p*c,x*c]};if(t.loft(a.map(i),o.skin,"leg","skin",{n:20}),n)return;const l=s.map(i);t.loft(l,o.suit,"leg","cloth",{n:24});const m=l.slice(0,10),d=f=>.69+(f-507)*.0024;Q(t,m,r,"leg",o.panel,5,f=>[d(f),2.03-(f-507)*8e-4]),Q(t,m,r,"leg",o.trim,1,f=>[d(f)-.083,d(f)],4),t.loft([[502,2,86,61,58],[518,3,86,65,61]].map(i),o.trim,"leg","silk",{n:24})}function fe(t,e,o,r){const n=r*77,a=e?46:49,s=ee(r);t.loft([s,[-78,52.5,n,107.5,a],[-62,52.5,n,107.5,a]],at,"foot","rubber",oe(s,.54)),t.loft([[-66,52.5,n,107.5,a+1],[-61,52.5,n,107.5,a+1]],o.trim,"foot","rubber",{n:24,shape:.54}),t.loft([[-62,36,n,75,a-10],[-53,39,n,82,a-6],[-39,39,n,84,a-6],[-28,30,n,73,a-8],[-11,13,n,52,a-14],[4,3,n,35,a-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let i=0;i<5;i++){const l=11.5-i*1.2;t.oval([123-i*i,-50,n+r*(-29+i*15)],[23-i,l,l],o.skin,"foot","skin",10)}t.loft([[-64,74,n,35,a+1],[-42,74,n,35,a+1],[-26,73,n,34,a-2],[-14,69,n,31,a-10],[-7,63,n,26,a-21],[-4,57,n,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(const i of[63,79])t.pipe([[i,-51,n+r*(a+2)],[i,-28,n+r*a],[i-4,-14,n+r*(a-10)],[i-8,-6,n+r*(a-21)],[i-10,-3,n]],3,Mt,"foot","rubber",6)}function r1(t,e,o){const r=e?1630:1640,n=e?18:-11,a=e?128:121,s=e?128:96,i=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([d,f])=>[r+d,n-d*.036,0,a*f,s*f]);t.loft(i,o.cap,"head","rubber",{n:36}),t.loft([[r,n,0,a+1,s+1],[r+7,n,0,a+3,s+3]],o.suit,"head","rubber",{n:36});const l=r+33,m=n+a;t.pipe([[m+9,l,-16],[m+12,l+4,0],[m+9,l,16]],4,at,"head","rubber");for(const d of[-1,1]){for(const v of[-1,1]){const w=Array.from({length:16},(p,x)=>{const c=.43+(Math.PI-.43)*x/15,u=33+v*x*.95,b=u<25?1.01:1.01-(u-25)*.00167;return[n-u*.036+(a*b+3)*Math.cos(c),r+u,d*(s*b+3)*Math.sin(c)]});t.pipe(w,3.8,at,"head","rubber",6)}const f=37*d;t.oval([m-4,l,f],[18,22,34],at,"head","rubber",16),t.oval([m+4,l,f],[14,19,30],Mt,"head","rubber",16),t.oval([m+8,l,f],[13,16,27],"#16628a","head","glass",16),t.pipe([[m+20,l+7,f-7],[m+19,l+10,f+6]],1.8,"#9ee6fd","head","reflect",6),Q(t,i.slice(4,10),d,"head",Mt,1,v=>{const w=1.12+(v-r-65)*.008;return[w,w+.16]})}}function i1(t,e){const o=a1[Number(e)];s1(t,e,o);for(const r of[-1,1])ce(t,e,o,r),le(t,e,o,r),fe(t,e,o,r);r1(t,e,o)}const Dt="#dca655";function c1(t,e){const o={skin:e?"#cfa993":"#976b55",panel:"#e6ab40",trim:"#a86b2e"};for(const f of[-1,1])ce(t,e,o,f,!0),le(t,e,o,f,!0),fe(t,e,o,f);const r=e?0:17,n="#596041",a=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],[1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],[1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],[1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],[1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],[1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],[1427,-10,0,74,96]].map(([f,v,w,p,x])=>[f,v,w,p+r*.45,x+r]),s=([f,v,w],p)=>{const x=Math.max(0,Math.cos(p)),c=e?18*x*Math.exp(-(((v-1248)/72)**2+((Math.abs(w)-61)/58)**2)):0,u=Math.max(0,(v-1280)/147)**2*x**4,b=Math.sin(.094*v+.021*w)*Math.max(0,1-Math.abs(v-1090)/125);return[f+c+b*4*Math.cos(p)+42*u,v-97*u+7*b,w+3*b*Math.sin(p)]};t.loft(a,n,"body","cloth",{n:44,warp:s});const i=a.at(-1),l=Array.from({length:49},(f,v)=>{const w=v*Math.PI/24;return s([i[1]+(i[3]+1)*Math.cos(w),i[0],(i[4]+1)*Math.sin(w)],w)});t.pipe(l,4,"#323a28","body","cloth",6);for(const f of[-1,1])t.pipe([[3,1432,f*72],[75,1381,f*57],[112,1337,f*29],[123,1316,0]],1.8,Dt,"body","metal",6);t.oval([128,1302,0],[6,19,13],Dt,"body","metal",12),t.oval([134,1302,0],[3,14,9],"#db8631","body","silk",10);const m=Array.from({length:39},(f,v)=>{const w=v/38,p=Math.exp(-(((w-.81)/.14)**2));return[138+876*w,-6,0,132+62*(1-w)+20*p,159+r+114*(1-w)+26*p]}),d=([f,v,w],p)=>{const x=(1014-v)/876,c=10*p+1.35*x+.55*Math.sin(5*p-2*x),u=(4+11*x)*(Math.sin(c)+.46*Math.sin(c*2-.6)+.34*Math.sin(17*p));return[f+u*Math.cos(p),v+x*x*(12*Math.cos(5*p)+11*Math.sin(3*p)),w+u*Math.sin(p)]};t.loft(m,"#b5462a","skirt","print",{n:72,warp:d,caps:!1}),t.loft(m.slice(0,2).map(([f,v,w,p,x],c)=>[138+10*c,v,w,p+3,x+3]),"#71291b","skirt","cloth",{n:72,warp:d,caps:!1}),t.loft([[983,0,0,144,182+r],[1007,0,0,142,177+r],[1023,0,0,135,171+r]],"#863221","body","cloth",{n:40,warp:([f,v,w],p)=>[f,v+6*Math.sin(p*8),w]}),t.loft([[810,0,0,190,245+r],[832,0,0,198,243+r],[895,0,0,177,226+r],[962,0,0,157,208+r],[1008,0,0,149,184+r],[1024,0,0,133,172+r]],"#ead5b6","skirt","cloth",{n:24,start:.11,end:1.04,warp:([f,v,w],p)=>{const x=7*Math.sin(34*p+v*.002);return[f+x,v+Math.max(0,1-(v-810)/182)*(19*Math.cos(9*p)-30*p),w+x*.6]}}),t.oval([137,1010,12],[25,23,33],"#a83c22","body","print",12)}function l1(t){const e="#473422",o="#776342",r=Array.from({length:21},(s,i)=>t.front(1416-i*17,-107+i*10,11));r.unshift([-30,1426,-103],[32,1426,-105]);for(const s of[-11,0,11])t.pipe(r.map(([i,l,m])=>[i,l,m+s]),8,s?e:o,"body","leather",6);t.pipe([r[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],[-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],[115,1017,144]],16,e,"body","leather");const n=([s,i,l])=>[s-.28*l,1066+i-.55*l,56+l],a=(s,i,l,m,d)=>{t.loft([[-i*.5,.74],[6-i*.5,.95],[17-i*.5,1],[i*.5-17,1],[i*.5-5,.95],[i*.5,.74]].map(([f,v])=>[f,s,0,d*v,l*v]),m,"pack","leather",{n:24,shape:.53,warp:n})};a(146,164,129,e,43),a(160,151,124,o,36),t.pipe([n([191,49,-104]),n([200,53,0]),n([191,50,100])],4,e,"pack","leather"),t.pipe([n([195,30,-107]),n([203,34,0]),n([195,31,101])],1.8,"#c19b63","pack","metal"),t.box([181,1120,48],[14,39,63],Dt,"pack","metal"),t.box([206,1091,54],[6,65,39],"#ddd0ae","pack","cloth"),t.box([211,1098,54],[3,9,29],"#ab4737","pack","cloth")}const N="#212834",gt="#c29253",Ht="#dafa55",wt="#cfdbd8",de={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],terracotta:[],saffron:["#d59138","#786d56","#b8762c","#69412c",10],flight:["#c17236","#b96431","#794126","#776046",9],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},At=Object.keys(de);At.slice(0,At.indexOf("titan"));const Tt={linen:1190,breton:1240},rt=[-1,1],W=t=>Math.max(0,Math.min(1,t));function V(t,e){let o=1;for(;o<t.length-1&&t[o][0]<e;)o++;const r=t[o-1],n=t[o],a=W((e-r[0])/(n[0]-r[0]));return r.map((s,i)=>s+(n[i]-s)*a)}function nt(t,e){const o=[t[0]];for(let r=1;r<t.length;r++){const n=t[r-1][0],a=t[r][0],s=Math.ceil((a-n)/e);for(let i=1;i<=s;i++)o.push(V(t,n+(a-n)*i/s))}return o}const he=["crew","rollneck","henley","hoodie","saffron"],Ct=["trench","parka","blouson","raincoat"],pe={flight:897,saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},Y=t=>t==="silk"?"silk":t==="fatigues"?"twill":t==="business"||he.includes(t)||t==="cardigan"?"wool":"cloth";function f1(t,e,o,[r,,n,,a]){if(e==="titan")return;const s=e==="gi",i=e==="silk",l=e==="business",m=pe[e]??(e==="linen"?879:e==="breton"?913:s?759:l?817:e==="fire"?807:e==="surgeon"?837:855),d=[[m,-7,0,140+Math.max(0,855-m)*.21,201+Math.max(0,855-m)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([p,x,c,u,b])=>[p,x,c,u+a,b+a]),f=([p,x,c],u)=>{const b=o?24*Math.exp(-(((x-1244)/79)**2+((Math.abs(c)-66)/57)**2))*Math.max(0,Math.cos(u)):0,y=(Math.sin(.052*x+c*.021)+.6*Math.sin(.104*x-.014*c))*Math.exp(-(((x-1010)/110)**2)),g=Ct.includes(e)?W((936-x)/108):0,M=Math.sin(u),S=Math.cos(u);return[p+b+((l?1.3:3.1)*y+g*26*M*M)*S,x,c+(2.3*y+g*(7+19*S*S))*M]};t.front=(p,x,c=0)=>{const[,u,,b,y]=V(d,p),g=Math.asin(Math.max(-.999,Math.min(.999,x/y)));return f([u+b*Math.cos(g)+c,p,x],g)};const v=nt(d,14);t.loft(v,r,"waist",Y(e),{warp:f,n:48});const w=(p,x,c,u="cloth",b=3)=>t.loft(nt([V(d,p),V(d,p+x)],14).map(([y,g,M,S,z])=>[y,g,M,S+b,z+b]),c,"waist",u,{caps:!1,n:48,warp:f});if(w(m,7,l||Ct.includes(e)||e==="denim"?r:n),e==="linen"){for(const p of[-11,11])t.pipe(v.map(([x])=>t.front(x,p,3)),1.5,n,"waist");for(let p=944;p<1420;p+=74)t.oval(t.front(p,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(e==="breton"){for(let p=969;p<1340;p+=46)w(p,11,n,"cloth",1.7);w(1416,9,n,"cloth",2)}if(he.includes(e)){w(m+2,41,n,"wool",2);const p=e==="rollneck"||e==="saffron";if(t.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[p?1493:1446,-4,0,p?80:86,p?79:87]],n,"body","wool",{n:32,caps:!1}),p&&t.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],r,"body","wool",{caps:!1}),e==="henley"){for(const x of[-12,12])t.pipe([1427,1399,1360,1320].map(c=>t.front(c,x,4)),2,n);for(const x of[1401,1367,1333])t.oval(t.front(x,0,6),[3,6,6],N,"body","leather",8)}if(e==="hoodie"){t.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],r,"body","wool",{n:24});for(const x of rt)t.pipe([[1426,65],[1384,52],[1307,47],[1206+x*34,53]].map(([c,u])=>t.front(c,u*x,11)),3,"#d5ccae"),t.pipe([[1075,69],[1020,119],[958,142]].map(([c,u])=>t.front(c,u*x,5)),4,n)}}if(e==="fire"||e==="police")for(const p of e==="fire"?[872,1154]:[1015,1251])w(p,59,e==="fire"?Ht:N),w(p+12,35,wt,"reflect",5);if(e==="fatigues"||e==="police"){w(954,58,N,"leather",10),t.box(t.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(const p of rt)t.box(t.front(986,119*p,5),[69,97,65],N,"body","rubber",8)}if(e==="fatigues"){t.loft([[1390,0,0,98,110],[1466,0,0,85,89]],r,"body","twill");for(const p of rt)t.box(t.front(1233,p*82,2),[39,119,107],r,"body","twill",8),t.box(t.front(1270,p*83,21),[22,41,109],n,"body","cloth"),t.box(t.front(1323,p*82,6),[16,19,102],n),t.oval(t.front(1267,84*p,33),[3,6,6],N,"body","rubber",10);t.pipe(nt([[995],[1410]],24).map(([p])=>t.front(p,0,5)),6,n),t.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),t.loft([[1629,6,0,146,133],[1643,6,0,146,134]],N,"head","leather",{caps:!1}),t.oval([133,1661,-54],[10,25,20],gt,"head","metal")}if(s||i){const p=i?"#243052":"#f8f6eb";for(const c of rt){const u=nt([[c>0?990:1164,c>0?-104:0],[1270,c*48],[1395,c*89],[1426,c*73]],12),b=u.map(([y,g])=>t.front(y,g,5+(c>0?7:0)));for(let y=1;y<b.length;y++){const[g,M]=u[y],[S,z]=u[y-1],k=c>0?20:11;t.patch([t.front(g,M-29,k),t.front(g,M+29,k),t.front(S,z+29,k),t.front(S,z-29,k)],p,"body",Y(e))}for(const y of[-27,27])t.pipe(u.map(([g,M])=>t.front(g,M+y,c>0?21:12)),3.4,i?n:"#c6c2b6")}w(986,i?112:62,i?"#963e3c":N,"silk",13),w(993,6,i?n:"#525d63","cloth",16);const x=t.front(1015,0,27);t.box(x,[41,58,73],i?n:N,"body","silk",12);for(const c of rt)t.loft([[796-c*26,165,c*104,6,19],[932,171,c*83,10,22],[1020,161,c*19,9,19]],i?n:N,"tie","silk",{shape:.45,n:14})}}function d1(t,e,o,r,[n,,a,,s]){const i=r?215:237,l=o==="silk"?39:o==="gi"?17:0,m=o==="surgeon"||o==="baker",d=o==="flight"?975:Tt[o]??(m?o==="surgeon"?1138:1008:l?890:802),f=r?"#cfa993":"#956950",v=[[803,-19,i+9,31,28],[852,-19,i+7,33,31],[926,-19,i+4,44,41],[986,-21,i+1,50,46],[1056,-21,i,43,44],[1123,-24,i-6,52,49],[1196,-24,i-16,60,53],[1260,-25,i-23,62,56],[1327,-24,i-29,67,58],[1376,-24,i-37,61,50],[1402,-23,i-47,48,39],[1417,-20,i-64,26,22]],w=[V(v,d),...v.filter(b=>b[0]>d)];d>822&&t.loft([...v.filter(b=>b[0]<d),V(v,d+12)].map(([b,y,g,M,S])=>[b,y,g*e,M,S]),f,"arm","skin");const p=l?"looseArm":"arm",x=nt(w,15).map(([b,y,g,M,S])=>{const z=l*(1-W((b-d)/380)),k=9+s+z+(o==="flight"?13*W((1320-b)/180):0)+(o==="saffron"?24*W((b-823)/49)*W((1370-b)/320):0);return[b,y-z*.45,e*(g+s*.65+z*.64),M+k,S+k]}),c=([b,y,g],M)=>{const S=Math.exp(-(((y-1065)/84)**2))+.45*Math.exp(-(((y-841)/51)**2)),z=y*.083+3*Math.cos(M+.4*e),k=(Math.sin(z)*3.1+Math.sin(z*1.65+2*M)*2)*S+(1.3+.4*Math.cos(y*.039))*Math.sin(6*M+y*.007);return[b+k*Math.cos(M),y+S*4*Math.sin(M*4+.01*y),g+k*Math.sin(M)]};t.loft(x,n,p,Y(o),{warp:c,n:28});function u(b,y,g,M="cloth",S=4){const z=k=>{const[,T,h,A,C]=V(x,k);return[k,T,h,A+S,C+S]};t.loft([z(b),z(b+y)],g,p,M,{caps:!1,n:28})}if(u(d-4,Tt[o]?9:m?38:24,o==="business"?"#e3e8ed":o==="denim"?n:a),o==="breton")for(const b of[1291,1337])u(b,11,a);if(o==="silk"&&u(d+31,7,a,"silk"),o==="fire"||o==="police")for(const b of[908,1214])u(b,63,o==="fire"?Ht:a),u(b+12,37,wt,"reflect",7);if(o==="titan"){u(858,54,"#29444a","rubber"),u(1215,58,a);for(let b=977;b<1110;b+=24)u(b,11,"#475253","rubber");t.box([-6,964,e*(i+70)],[87,92,26],"#2b383d","arm","metal",9),t.box([-4,970,e*(i+85)],[58,44,6],"#69d7db","arm","reflect"),t.oval([-9,1323,e*(i+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){t.box([-14,1240,e*(i+42)],[81,96,22],a,"arm","cloth",8);for(let b=0;b<3;b++)t.box([-15,1220+16*b,e*(i+54)],[49,5,4],o==="police"?wt:"#a19769","arm","reflect",1)}}function h1(t,e,o,r,n){const a=["fire","titan","fatigues","police","flight"].includes(o),s=e*77,i=a?9:0,l=Tt[o]?"#dfd8c8":o==="titan"?"#303839":"#171720";Tt[o]?t.loft([[-20,-5,s,36,33],[33,-3,s,34,32],[133,-8,e*78,40,38]],n?"#cfa993":"#956950","leg","skin"):a||t.loft([[-20,-5,s,40,36],[9,0,s,36,34],[88,-5,e*79,40,38]],o==="gi"?"#c7b6a1":l,"leg","wool");const m=([f,v,w,p])=>[f,v,s,w+i,p+i],d=ee(e);t.loft([d,m([-74,52,107,47]),m([-63,52,107,47]),m([-58,51,106,46])],l,"foot","rubber",oe(d)),t.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(m),r,"foot","leather",{shape:.76}),a&&(t.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(m),r,"leg","leather"),t.loft([[104,-4,54,51],[119,-4,54,51]].map(m),o==="fire"?Ht:o==="titan"?"#bb4828":l,"leg","rubber",{caps:!1}));for(let f=0;f<(a?6:3);f++){const v=80-11*Math.min(f,3)+i,w=-20+f*12;t.pipe([[v-12,w,s-23],[v+4,w+2,s],[v-12,w+2,s+23]],2.3,o==="surgeon"?"#d2ddd6":l,a?"leg":"foot","rubber")}}function p1(t,e,o,r,[,n,a,s,i]){const l=o==="flight"||o==="saffron"||o==="silk"||o==="gi"||o==="fatigues",m=["fire","titan","fatigues","police","flight"].includes(o),d=o==="saffron"?89:m?103:o==="gi"?67:o==="linen"?111:o==="breton"?76:5,f=r?-3:0,w=nt([[d,-3,78,m?67:51,m?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([c,u,b,y,g])=>{const M=W((800-c)/260),S=f+i*(.25+.5*M)+(l?12*M:0),z=Ct.includes(o)?W((c-pe[o]+8)/78):0,k=1-.51*z*z*(3-2*z);return[c,u,e*(b+.46*S),(y+S)*k,(g+.76*S)*k]}),p=([c,u,b],y)=>{const g=W((915-u)/200)*(l?1.45:.87),M=1.1*Math.exp(-(((u-435)/85)**2))+.85*Math.exp(-(((u-d-51)/56)**2)),S=u*.072+2.2*Math.cos(y*e+1.1)+.95*Math.cos(3*y+u*.042),z=g*(1.9*Math.sin(5*y+u*.005)+1.1*Math.cos(8*y-u*.007)+M*(2.8*Math.sin(S)+1.4*Math.sin(S*1.71+y)));return[c+z*Math.cos(y),u+M*4*Math.sin(y*3+u*.02),b+z*Math.sin(y)]};t.loft(w,n,"leg",Y(o),{n:28,warp:p});function x(c,u,b,y=5,g="cloth"){const M=S=>{const[,z,k,T,h]=V(w,S);return[S,z,k,T+y,h+y]};t.loft([M(c),M(c+u)],b,"leg",g,{caps:!1,n:30})}if(o==="saffron"?(x(d-5,59,"#625744",10),x(d+49,8,n,11),t.box([-4,703,188*e],[127,123,17],"#73664e","leg","cloth",8),t.box([-4,754,198*e],[134,32,6],"#645841","leg","cloth",4)):x(d-4,21,l?a:n),(o==="fire"||o==="titan")&&(x(180,73,o==="fire"?Ht:a),x(198,35,wt,8,"reflect")),m){const[,c,u,b,y]=V(w,617);if(t.box([c-10,620,u+e*(y+8)],[118,146,39],n,"leg",Y(o),10),t.box([c-10,668,u+e*(y+25)],[120,43,24],a,"leg","cloth",5),t.pipe([[c-48,659,u+e*(y+39)],[c+29,659,u+e*(y+39)]],2.5,wt,"leg","reflect"),o==="titan"||o==="fatigues"){t.oval([b-12,427,u],[26,78,59],a,"leg","rubber");for(let g=395;g<=465;g+=23)t.box([b+9,g,u],[9,9,73],N,"leg","rubber")}}if(o==="flight"){if(e===1){for(const c of[372,469])x(c,23,"#4c3b2e",10,"leather");t.loft([[343,76,85,18,49],[381,83,85,32,69],[465,80,85,36,68],[514,73,85,21,49]],"#657174","leg","leather",{shape:.67,n:16});for(const c of[387,418,449,480])t.box([112,c,85],[14,16,88],"#333a3e","leg","rubber")}else{x(711,29,"#3a3029",11,"leather"),t.box([95,619,-105],[12,86,88],"#cebc98","leg");for(const c of[605,637])t.box([103,c,-103],[3,6,62],"#574941","leg")}t.pipe([[81,-11,e*118],[98,-4,e*79],[79,-10,e*39]],10,"#964933","foot","leather")}if(o==="business"||o==="gi"||o==="silk"){const c=o==="business"?0:e*Math.PI/2,u=w.filter(([b])=>b<820).map(([b,y,g,M,S])=>p([y+M*Math.cos(c),b,g+S*Math.sin(c)],c));t.pipe(u,o==="business"?1.5:3,o==="silk"?gt:n,"leg",Y(o))}h1(t,e,o,s,r)}function u1(t,e){const o=e==="silk",r=o?"robe":"apron",n=o?"#106762":"#3b4752",a=o?148:471,i=nt([[a,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),l=([v,w,p],x)=>{const c=W((987-w)/(987-a)),u=(5+c*12)*(Math.sin(13*x+c*.95)+.48*Math.sin(21*x-c*.67));return[v+u*Math.cos(x),w+11*c*Math.sin(x*8),p+u*Math.sin(x)]},m={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:l};t.loft(i,n,r,Y(e),m);function d([v,w,p,x,c],u){return l([w+x*Math.cos(u),v,p+c*Math.sin(u)],u)}for(const v of[m.start,m.end])t.pipe(i.map(w=>d(w,v)),o?7:3,o?gt:"#e4d5ae",r,Y(e));const f=i.slice(0,2).map(([v,w,p,x,c])=>[v,w,p,x+2,c+2]);t.loft(f,o?gt:"#6f8589",r,Y(e),m)}function ue(t,e,o,r=!1){const n=t==="F",a=Ue(n,e);if(Se(a,o,e),r){const i=n?224:246;a.box([3,719,i],[142,11,72],"#18222c","arm","metal",4),a.box([3,725,i],[128,2,64],"#68a6ad","arm","reflect"),a.box([54,712,i-21],[19,4,19],"#101316","arm","rubber")}if(!e&&o)return a.finish();if(!At.includes(e))throw Error("Unknown outfit "+e);const s=[...de[e]];if(e==="business"&&n&&(s[0]=s[1]="#34324b"),a.loft(n?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],n?"#cfa993":"#976b55","head","skin"),e==="swim")i1(a,n);else if(e==="terracotta")c1(a,n);else{f1(a,e,n,s),e==="saffron"&&l1(a),e==="flight"&&ye(a,n);for(const i of rt)p1(a,i,e,n,s),d1(a,i,e,n,s);(e==="silk"||e==="baker")&&u1(a,e),Ct.includes(e)&&ke(a,e,n,s),["cardigan","overshirt","oxford","denim"].includes(e)&&ze(a,e,n,s),["business","surgeon","baker"].includes(e)&&n1(a,e,n),["titan","fire","police"].includes(e)&&Qe(a,e,n)}return a.finish()}function m1(t,e,o,r,n=!1){const a=Ge(t,e==="F",o,r),s=ue(e,o,r,n),i=new Uint8Array(a.bytes.length+s.bytes.length);i.set(a.bytes),i.set(s.bytes,a.bytes.length);const l=new Uint32Array(a.indices.length+s.indices.length);l.set(a.indices);const m=a.bytes.length/24;return l.set(s.indices.map(d=>d+m),a.indices.length),{bytes:i,indices:l}}const v1=Object.freeze(Object.defineProperty({__proto__:null,buildWardrobe:ue,dressSource:m1,looks:At},Symbol.toStringTag,{value:"Module"}));export{b1 as a,Ue as c,m1 as d,v1 as h,Qt as s};
