import {addFlight} from './heath-ana.mjs'
import {addAppearance} from './heath-appearance.mjs'
import {addLayers} from './heath-layers.mjs'
import {addCoats} from './heath-coats.mjs'
import {cutter,cutSource,treadRing,treadOptions} from './heath-cut.mjs'
import {addRescue} from './heath-rescue.mjs'
import {addTailoring} from './heath-tailor.mjs'
import {addSummer,addBag} from './heath-mira2.mjs'
import {addSwim} from './heath-swim.mjs'

// Coat, trousers, bindings, boot and extra ease at each seam (mm).
const ink='#212834',brass='#c29253',lime='#dafa55',silver='#cfdbd8'
const patterns={
  crew:['#964638','#233549','#79382f','#d8d4cb',3],
  rollneck:['#343f49','#85755d','#2c3742','#392c27',2],
  henley:['#a7a49a','#313b40','#828176','#846349',3],
  hoodie:['#4b625b','#353538','#344640','#c7c6bc',11],
  cardigan:['#84555b','#333946','#633f46','#462e25',6],
  overshirt:['#74775f','#253346','#555846','#5a3e30',7],
  oxford:['#a8bac8','#3a424c','#8397a8','#442c21',2],
  denim:['#42627e','#393638','#b6976d','#382920',6],
  trench:['#b69973','#323438','#81694d','#6a4936',10],
  parka:['#414e46','#435268','#323c32','#3c3129',15],
  blouson:['#664338','#313239','#362b28','#412f26',7],
  raincoat:['#b88439','#344450','#795028','#312d2a',12],
  linen:['#609f98','#dbcfb8','#508983','#f3ece1',6],
  breton:['#f5edda','#334356','#294360','#b65440',3],
  terracotta:[],
  saffron:['#d59138','#786d56','#b8762c','#69412c',10],
  flight:['#c17236','#b96431','#794126','#776046',9],
  titan:['#e6dfc8','#b8b9b1','#a14224','#232f34',17],
  business:['#233750','#233750','#91adba','#533529',0],
  gi:['#eeeae0','#dfdfd8','#263247','#453930',12],
  fatigues:['#646548','#646548','#42472f','#554634',9],
  silk:['#116163','#293553','#e0a958','#26303b',6],
  swim:[],
  surgeon:['#187774','#236461','#a3c7b7','#f3f0df',3],
  fire:['#be9856','#b98c49','#322d26','#292a2c',17],
  police:['#d6e64e','#202939','#263344','#171e27',8],
  baker:['#efe8db','#343944','#3b4752','#171821',4]
}
export const looks=Object.keys(patterns)
export const dailyLooks=looks.slice(0,looks.indexOf('titan'))
const shortSleeves={linen:1190,breton:1240}
const sides=[-1,1]
const clamp=x=>Math.max(0,Math.min(1,x))
function sample(rows,y){
  let j=1
  while(j<rows.length-1&&rows[j][0]<y)j++
  const a=rows[j-1],b=rows[j]
  const t=clamp((y-a[0])/(b[0]-a[0]))
  return a.map((v,i)=>v+(b[i]-v)*t)
}
function subdivide(rows,step){
  const result=[rows[0]]
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1][0],b=rows[j][0],n=Math.ceil((b-a)/step)
    for(let i=1;i<=n;i++)result.push(sample(rows,a+(b-a)*i/n))
  }
  return result
}
const knit=['crew','rollneck','henley','hoodie','saffron']
const winter=['trench','parka','blouson','raincoat']
const bottomEdge={flight:897,saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849}
const cloth=look=>look==='silk'?'silk':look==='fatigues'?'twill':look==='business'||knit.includes(look)||look==='cardigan'?'wool':'cloth'
function coat(g,look,f,[base,,trim,,ease]){
  if(look==='titan')return // Dedicated upper shell and waist seal in heath-rescue.
  const gi=look==='gi',silk=look==='silk',office=look==='business'
  const bottom=bottomEdge[look]??(look==='linen'?879:look==='breton'?913:gi?759:office?817:look==='fire'?807:look==='surgeon'?837:855)
  const shape=[
    [bottom,-7,0,140+Math.max(0,855-bottom)*.21,201+Math.max(0,855-bottom)*.22],[921,-7,0,136,193],[984,0,0,129,f?162:184],
    [1052,2,0,f?112:131,f?144:172],[1109,4,0,f?108:129,f?144:173],
    [1160,7,0,f?115:132,f?150:181],[1220,7,0,f?122:134,f?163:184],
    [1280,2,0,125,f?168:189],[1337,-9,0,119,f?183:199],[1386,-14,0,103,f?192:206],
    [1410,-13,0,91,f?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]
  ].map(([y,x,z,a,b])=>[y,x,z,a+ease,b+ease])
  const shaped=([x,y,z],a)=>{
    const bust=f?24*Math.exp(-(((y-1244)/79)**2+((Math.abs(z)-66)/57)**2))*Math.max(0,Math.cos(a)):0
    const fold=(Math.sin(.052*y+z*.021)+.6*Math.sin(.104*y-.014*z))*Math.exp(-(((y-1010)/110)**2))
    // The hem clears two legs, so the cross-section flattens across
    // the back and sides below the waist of a long coat.
    const room=winter.includes(look)?clamp((936-y)/108):0
    const side=Math.sin(a),front=Math.cos(a)
    return [x+bust+((office?1.3:3.1)*fold+room*26*side*side)*front,y,
      z+(2.3*fold+room*(7+19*front*front))*side]
  }
  g.front=(y,z,extra=0)=>{
    const [,x,,rx,rz]=sample(shape,y)
    const a=Math.asin(Math.max(-.999,Math.min(.999,z/rz)))
    return shaped([x+rx*Math.cos(a)+extra,y,z],a)
  }
  const cut=subdivide(shape,14)
  g.loft(cut,base,'waist',cloth(look),{warp:shaped,n:48})
  const seam=(y,h,c,m='cloth',ext=3)=>g.loft(subdivide([sample(shape,y),sample(shape,y+h)],14)
    .map(([v,x,z,a,b])=>[v,x,z,a+ext,b+ext]),c,'waist',m,{caps:false,n:48,warp:shaped})
  seam(bottom,7,office||winter.includes(look)||look==='denim'?base:trim)
  if(look==='linen'){
    for(const z of [-11,11])g.pipe(cut.map(([y])=>g.front(y,z,3)),1.5,trim,'waist')
    for(let y=944;y<1420;y+=74)g.oval(g.front(y,0,5),[2.5,5,5],'#f4e8d0','waist','cloth',8)
  }
  if(look==='breton'){
    for(let y=969;y<1340;y+=46)seam(y,11,trim,'cloth',1.7)
    seam(1416,9,trim,'cloth',2)
  }
  if(knit.includes(look)){
    seam(bottom+2,41,trim,'wool',2)
    const high=look==='rollneck'||look==='saffron'
    g.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],
      [1437,-5,0,86,88],[high?1493:1446,-4,0,high?80:86,high?79:87]],trim,'body','wool',{n:32,caps:false})
    if(high)g.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],base,'body','wool',{caps:false})
    if(look==='henley'){
      for(const x of [-12,12])g.pipe([1427,1399,1360,1320].map(y=>g.front(y,x,4)),2,trim)
      for(const y of [1401,1367,1333])g.oval(g.front(y,0,6),[3,6,6],ink,'body','leather',8)
    }
    if(look==='hoodie'){
      g.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],
        [1448,-69,0,98,133],[1471,-54,0,70,111]],base,'body','wool',{n:24})
      for(const s of sides){
        g.pipe([[1426,65],[1384,52],[1307,47],[1206+s*34,53]].map(([y,z])=>g.front(y,z*s,11)),3,'#d5ccae')
        g.pipe([[1075,69],[1020,119],[958,142]].map(([y,z])=>g.front(y,z*s,5)),4,trim)
      }
    }
  }
  if(look==='fire'||look==='police'){
    for(const y of look==='fire'?[872,1154]:[1015,1251]){
      seam(y,59,look==='fire'?lime:ink)
      seam(y+12,35,silver,'reflect',5)
    }
  }
  if(look==='fatigues'||look==='police'){
    seam(954,58,ink,'leather',10)
    g.box(g.front(982,0,14),[22,50,80],'#3a4040','body','metal',6)
    for(const s of sides)g.box(g.front(986,119*s,5),[69,97,65],ink,'body','rubber',8)
  }
  if(look==='fatigues'){
    g.loft([[1390,0,0,98,110],[1466,0,0,85,89]],base,'body','twill')
    for(const s of sides){
      g.box(g.front(1233,s*82,2),[39,119,107],base,'body','twill',8)
      g.box(g.front(1270,s*83,21),[22,41,109],trim,'body','cloth')
      g.box(g.front(1323,s*82,6),[16,19,102],trim)
      g.oval(g.front(1267,84*s,33),[3,6,6],ink,'body','rubber',10)
    }
    g.pipe(subdivide([[995],[1410]],24).map(([y])=>g.front(y,0,5)),6,trim)
    g.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],
      [1725,-22,22,133,139],[1747,-19,26,91,102]],'#4b5136','head','wool')
    g.loft([[1629,6,0,146,133],[1643,6,0,146,134]],ink,'head','leather',{caps:false})
    g.oval([133,1661,-54],[10,25,20],brass,'head','metal')
  }
  if(gi||silk){
    const lapel=silk?'#243052':'#f8f6eb'
    for(const s of sides){
      const path=subdivide([[s>0?990:1164,s>0?-104:0],[1270,s*48],[1395,s*89],[1426,s*73]],12)
      const pts=path.map(([y,z])=>g.front(y,z,5+(s>0?7:0)))
      for(let i=1;i<pts.length;i++){
        const [y,z]=path[i],[v,w]=path[i-1],d=s>0?20:11
        g.patch([g.front(y,z-29,d),g.front(y,z+29,d),g.front(v,w+29,d),g.front(v,w-29,d)],lapel,'body',cloth(look))
      }
      for(const offset of [-27,27])g.pipe(path.map(([y,z])=>g.front(y,z+offset,s>0?21:12)),3.4,silk?trim:'#c6c2b6')
    }
    seam(986,silk?112:62,silk?'#963e3c':ink,'silk',13)
    seam(993,6,silk?trim:'#525d63','cloth',16)
    const knot=g.front(1015,0,27)
    g.box(knot,[41,58,73],silk?trim:ink,'body','silk',12)
    for(const s of sides){
      g.loft([[796-s*26,165,s*104,6,19],[932,171,s*83,10,22],[1020,161,s*19,9,19]],
        silk?trim:ink,'tie','silk',{shape:.45,n:14})
    }
  }
}

function sleeve(g,s,look,f,[base,,trim,,ease]){
  const z=f?215:237,flare=look==='silk'?39:look==='gi'?17:0
  const light=look==='surgeon'||look==='baker'
  const cuff=look==='flight'?975:shortSleeves[look]??(light?(look==='surgeon'?1138:1008):flare?890:802)
  const skin=f?'#cfa993':'#956950'
  const arm=[[803,-19,z+9,31,28],[852,-19,z+7,33,31],[926,-19,z+4,44,41],
    [986,-21,z+1,50,46],[1056,-21,z,43,44],[1123,-24,z-6,52,49],[1196,-24,z-16,60,53],
    [1260,-25,z-23,62,56],[1327,-24,z-29,67,58],[1376,-24,z-37,61,50],
    [1402,-23,z-47,48,39],[1417,-20,z-64,26,22]]
  const clothStart=[sample(arm,cuff),...arm.filter(r=>r[0]>cuff)]
  if(cuff>822){
    g.loft([...arm.filter(r=>r[0]<cuff),sample(arm,cuff+12)].map(([y,x,w,a,b])=>[y,x,w*s,a,b]),skin,'arm','skin')
  }
  const part=flare?'looseArm':'arm'
  const sections=subdivide(clothStart,15).map(([y,x,w,a,b])=>{
    const hang=flare*(1-clamp((y-cuff)/380))
    const d=9+ease+hang+(look==='flight'?13*clamp((1320-y)/180):0)+(look==='saffron'?24*clamp((y-823)/49)*clamp((1370-y)/320):0)
    return [y,x-hang*.45,s*(w+ease*.65+hang*.64),a+d,b+d]
  })
  const folds=([x,y,w],a)=>{
    const gather=Math.exp(-(((y-1065)/84)**2))+.45*Math.exp(-(((y-841)/51)**2))
    const t=y*.083+3*Math.cos(a+.4*s)
    const fold=(Math.sin(t)*3.1+Math.sin(t*1.65+2*a)*2)*gather+
      (1.3+.4*Math.cos(y*.039))*Math.sin(6*a+y*.007)
    return [x+fold*Math.cos(a),y+gather*4*Math.sin(a*4+.01*y),w+fold*Math.sin(a)]
  }
  g.loft(sections,base,part,cloth(look),{warp:folds,n:28})
  function band(y,h,color,mat='cloth',r=4){
    const at=v=>{const [,x,w,a,b]=sample(sections,v);return [v,x,w,a+r,b+r]}
    g.loft([at(y),at(y+h)],color,part,mat,{caps:false,n:28})
  }
  band(cuff-4,shortSleeves[look]?9:light?38:24,look==='business'?'#e3e8ed':look==='denim'?base:trim)
  if(look==='breton')for(const y of [1291,1337])band(y,11,trim)
  if(look==='silk')band(cuff+31,7,trim,'silk')
  if(look==='fire'||look==='police'){
    for(const y of [908,1214]){
      band(y,63,look==='fire'?lime:trim)
      band(y+12,37,silver,'reflect',7)
    }
  }
  if(look==='titan'){
    band(858,54,'#29444a','rubber')
    band(1215,58,trim)
    for(let y=977;y<1110;y+=24)band(y,11,'#475253','rubber')
    g.box([-6,964,s*(z+70)],[87,92,26],'#2b383d','arm','metal',9)
    g.box([-4,970,s*(z+85)],[58,44,6],'#69d7db','arm','reflect')
    g.oval([-9,1323,s*(z+7)],[91,85,56],'#385761','arm','metal')
  }
  if(look==='fatigues'||look==='police'){
    g.box([-14,1240,s*(z+42)],[81,96,22],trim,'arm','cloth',8)
    for(let j=0;j<3;j++)g.box([-15,1220+16*j,s*(z+54)],[49,5,4],look==='police'?silver:'#a19769','arm','reflect',1)
  }
}

function shoes(g,s,look,color,f){
  const work=['fire','titan','fatigues','police','flight'].includes(look)
  const z=s*77,d=work?9:0
  const sole=shortSleeves[look]?'#dfd8c8':look==='titan'?'#303839':'#171720'
  if(shortSleeves[look])g.loft([[-20,-5,z,36,33],[33,-3,z,34,32],[133,-8,s*78,40,38]],
    f?'#cfa993':'#956950','leg','skin')
  else if(!work)g.loft([[-20,-5,z,40,36],[9,0,z,36,34],[88,-5,s*79,40,38]],
    look==='gi'?'#c7b6a1':sole,'leg','wool')
  const step=([y,x,a,b])=>[y,x,z,a+d,b+d]
  const tread=treadRing(s)
  g.loft([tread,step([-74,52,107,47]),step([-63,52,107,47]),step([-58,51,106,46])],
    sole,'foot','rubber',treadOptions(tread))
  g.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],
    [22,1,44,38]].map(step),color,'foot','leather',{shape:.76})
  if(work){
    g.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(step),color,'leg','leather')
    g.loft([[104,-4,54,51],[119,-4,54,51]].map(step),look==='fire'?lime:look==='titan'?'#bb4828':sole,'leg','rubber',{caps:false})
  }
  for(let i=0;i<(work?6:3);i++){
    const x=80-11*Math.min(i,3)+d,y=-20+i*12
    g.pipe([[x-12,y,z-23],[x+4,y+2,z],[x-12,y+2,z+23]],2.3,look==='surgeon'?'#d2ddd6':sole,work?'leg':'foot','rubber')
  }
}

function trousers(g,s,look,f,[,base,trim,boot,ease]){
  const loose=look==='flight'||look==='saffron'||look==='silk'||look==='gi'||look==='fatigues'
  const work=['fire','titan','fatigues','police','flight'].includes(look)
  const start=look==='saffron'?89:work?103:look==='gi'?67:look==='linen'?111:look==='breton'?76:5
  const dim=f?-3:0
  const shape=[[start,-3,78,work?67:51,work?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],
    [420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],
    [850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]]
  const rows=subdivide(shape,14).map(([y,x,z,a,b])=>{
    const gathering=clamp((800-y)/260),d=dim+ease*(.25+.5*gathering)+(loose?12*gathering:0)
    // Keep a short overlap beneath a long coat. Taper the concealed
    // seam so the lifted trouser leg cannot pierce the lining at the hip.
    const overlap=winter.includes(look)?clamp((y-bottomEdge[look]+8)/78):0
    const size=1-.51*overlap*overlap*(3-2*overlap)
    return [y,x,s*(z+.46*d),(a+d)*size,(b+.76*d)*size]
  })
  const warp=([x,y,z],a)=>{
    const scale=clamp((915-y)/200)*(loose?1.45:.87)
    const gather=1.1*Math.exp(-(((y-435)/85)**2))+.85*Math.exp(-(((y-start-51)/56)**2))
    const t=y*.072+2.2*Math.cos(a*s+1.1)+.95*Math.cos(3*a+y*.042)
    const ridge=scale*(1.9*Math.sin(5*a+y*.005)+1.1*Math.cos(8*a-y*.007)+
      gather*(2.8*Math.sin(t)+1.4*Math.sin(t*1.71+a)))
    return [x+ridge*Math.cos(a),y+gather*4*Math.sin(a*3+y*.02),z+ridge*Math.sin(a)]
  }
  g.loft(rows,base,'leg',cloth(look),{n:28,warp})
  function band(y,h,c,r=5,mat='cloth'){
    const ring=v=>{const [,x,z,a,b]=sample(rows,v);return [v,x,z,a+r,b+r]}
    g.loft([ring(y),ring(y+h)],c,'leg',mat,{caps:false,n:30})
  }
  if(look==='saffron'){
    band(start-5,59,'#625744',10)
    band(start+49,8,base,11)
    g.box([-4,703,188*s],[127,123,17],'#73664e','leg','cloth',8)
    g.box([-4,754,198*s],[134,32,6],'#645841','leg','cloth',4)
  }else band(start-4,21,loose?trim:base)
  if(look==='fire'||look==='titan'){
    band(180,73,look==='fire'?lime:trim)
    band(198,35,silver,8,'reflect')
  }
  if(work){
    const [,x,z,a,b]=sample(rows,617)
    g.box([x-10,620,z+s*(b+8)],[118,146,39],base,'leg',cloth(look),10)
    g.box([x-10,668,z+s*(b+25)],[120,43,24],trim,'leg','cloth',5)
    g.pipe([[x-48,659,z+s*(b+39)],[x+29,659,z+s*(b+39)]],2.5,silver,'leg','reflect')
    if(look==='titan'||look==='fatigues'){
      g.oval([a-12,427,z],[26,78,59],trim,'leg','rubber')
      for(let y=395;y<=465;y+=23)g.box([a+9,y,z],[9,9,73],ink,'leg','rubber')
    }
  }
  if(look==='flight'){
    if(s===1){
      for(const y of [372,469])band(y,23,'#4c3b2e',10,'leather')
      g.loft([[343,76,85,18,49],[381,83,85,32,69],[465,80,85,36,68],[514,73,85,21,49]],
        '#657174','leg','leather',{shape:.67,n:16})
      for(const y of [387,418,449,480])g.box([112,y,85],[14,16,88],'#333a3e','leg','rubber')
    }else{
      band(711,29,'#3a3029',11,'leather')
      g.box([95,619,-105],[12,86,88],'#cebc98','leg')
      for(const y of [605,637])g.box([103,y,-103],[3,6,62],'#574941','leg')
    }
    g.pipe([[81,-11,s*118],[98,-4,s*79],[79,-10,s*39]],10,'#964933','foot','leather')
  }
  if(look==='business'||look==='gi'||look==='silk'){
    const edge=look==='business'?0:s*Math.PI/2
    const line=rows.filter(([y])=>y<820).map(([y,x,z,a,b])=>warp([x+a*Math.cos(edge),y,z+b*Math.sin(edge)],edge))
    g.pipe(line,look==='business'?1.5:3,look==='silk'?brass:base,'leg',cloth(look))
  }
  shoes(g,s,look,boot,f)
}

// Broad cut at the back, split at the front. Bound the silk to the
// solver's trailing mode and the apron to the leading thigh (in WGSL).
function skirt(g,look){
  const silk=look==='silk',part=silk?'robe':'apron'
  const color=silk?'#106762':'#3b4752'
  const low=silk?148:471
  const width=silk?238:181
  const rows=subdivide([[low,-7,0,silk?198:168,width],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25)
  const drape=([x,y,z],a)=>{
    const t=clamp((987-y)/(987-low))
    const depth=(5+t*12)*(Math.sin(13*a+t*.95)+.48*Math.sin(21*a-t*.67))
    return [x+depth*Math.cos(a),y+11*t*Math.sin(a*8),z+depth*Math.sin(a)]
  }
  const opts={n:silk?76:38,start:silk?.63:-1.25,end:silk?2*Math.PI-.63:1.25,caps:false,warp:drape}
  g.loft(rows,color,part,cloth(look),opts)
  function point([y,x,z,a,b],t){return drape([x+a*Math.cos(t),y,z+b*Math.sin(t)],t)}
  for(const t of [opts.start,opts.end])g.pipe(rows.map(r=>point(r,t)),silk?7:3,silk?brass:'#e4d5ae',part,cloth(look))
  const edge=rows.slice(0,2).map(([y,x,z,a,b])=>[y,x,z,a+2,b+2])
  g.loft(edge,silk?brass:'#6f8589',part,cloth(look),opts)
}

export function buildWardrobe(form,look,id,phone=false){
  const f=form==='F',g=cutter(f,look)
  addAppearance(g,id,look)
  if(phone){
    const z=f?224:246
    g.box([3,719,z],[142,11,72],'#18222c','arm','metal',4)
    g.box([3,725,z],[128,2,64],'#68a6ad','arm','reflect')
    g.box([54,712,z-21],[19,4,19],'#101316','arm','rubber')
  }
  if(!look&&id)return g.finish()
  if(!looks.includes(look))throw Error('Unknown outfit '+look)
  const colors=[...patterns[look]]
  if(look==='business'&&f)colors[0]=colors[1]='#34324b'
  g.loft(f?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:
    [[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],
    f?'#cfa993':'#976b55','head','skin')
  if(look==='swim')addSwim(g,f)
  else if(look==='terracotta')addSummer(g,f)
  else{
    coat(g,look,f,colors)
    if(look==='saffron')addBag(g)
    if(look==='flight')addFlight(g,f)
    for(const s of sides){
      trousers(g,s,look,f,colors)
      sleeve(g,s,look,f,colors)
    }
    if(look==='silk'||look==='baker')skirt(g,look)
    if(winter.includes(look))addCoats(g,look,f,colors)
    if(['cardigan','overshirt','oxford','denim'].includes(look))addLayers(g,look,f,colors)
    if(['business','surgeon','baker'].includes(look))addTailoring(g,look,f)
    if(['titan','fire','police'].includes(look))addRescue(g,look,f)
  }
  return g.finish()
}

export function dressSource(data,form,look,id,phone=false){
  const base=cutSource(data,form==='F',look,id)
  const garment=buildWardrobe(form,look,id,phone)
  const bytes=new Uint8Array(base.bytes.length+garment.bytes.length)
  bytes.set(base.bytes)
  bytes.set(garment.bytes,base.bytes.length)
  const indices=new Uint32Array(base.indices.length+garment.indices.length)
  indices.set(base.indices)
  const count=base.bytes.length/24
  indices.set(garment.indices.map(i=>i+count),base.indices.length)
  return {bytes,indices}
}
