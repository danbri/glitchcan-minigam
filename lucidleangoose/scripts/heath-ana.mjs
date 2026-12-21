// Ana's portrait stays with the character. Her field gear can be worn
// by either atlas. All curves are in the same millimetre rest frame.
const charcoal='#292727',hide='#493328',steel='#90928a',brass='#a29047'
const sides=[-1,1]
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))
export function addCurls(g){
  // Short locks wind down from the temples and around the nape. Vary
  // pitch, length and taper without randomising the character on reload.
  // A dark underlayer closes the cropped nape behind the outer locks.
  g.loft([[1488,-30,-10,41,68],[1516,-25,-10,65,86],[1578,-18,-10,83,93],
    [1631,-9,-10,85,96]],'#19181c','head','wool',{n:20})
  for(let i=0;i<17;i++){
    const a=1.01+i*.267,phase=2.4*i
    const end=1509+22*Math.cos(phase)+18*Math.cos(a)
    const ring=series(15,t=>{
      const u=8*t+phase
      const r=87+23*Math.sin(2.85*t)+13*Math.cos(u)-38*t**5
      const w=2+17*Math.sin(t*Math.PI)**.67
      return [end+(1737-end)*t,15+r*Math.cos(a)+9*Math.sin(u),-10+r*Math.sin(a)+9*Math.cos(u*1.23),w,w*.84]
    })
    g.loft(ring,i%3?'#1c1a1c':'#242123','head','wool',{n:7,caps:false})
    if(i%2===0)g.pipe(ring.map(([y,x,z,,r])=>[x+(r+4)*Math.cos(a),y,z+(r+4)*Math.sin(a)]),
      2.4,'#19171a','head','wool',4)
  }
  // Flyaway loops above the band, rooted under the crown.
  for(let j=0;j<11;j++){
    const a=j*2.4
    const curl=series(13,t=>{
      const r=64+30*Math.sin(t*4.6)+12*Math.cos(j)
      return [16+r*Math.cos(a+t*.77),1687+64*Math.sin(t*3.15)+14*Math.sin(j*4),-10+r*Math.sin(a+t*.77)]
    })
    g.pipe(curl,3+j%4,'#18171a','head','wool',5)
  }
  for(const s of sides)for(let i=0;i<3;i++){
    const path=series(11,t=>[94+22*t+4*Math.cos(t*8+i),1731-74*t+5*i,-13+s*(16+18*i+9*Math.sin(8*t+i))])
    g.pipe(path,2.4+i*.7,'#201a1a','head','wool',5)
  }
}

function goggles(g,f){
  const h=f?10:0,z=f?-12:0,depth=f?0:-17
  const band=[[1643,8,z,127,112],[1650,8,z,133,121],[1684,8,z,133,122],[1690,8,z,127,115]]
  g.loft(band,hide,'head','leather',{n:28,warp:([x,y,z])=>[x,y+h+.21*x,z]})
  g.loft(band.slice(1,3).map(([y,x,z,a,b])=>[y,x,z,a+2,b+2]),'#78703e','head','cloth',
    {n:28,caps:false,warp:([x,y,z])=>[x,y+h+.21*x,z]})
  for(const s of sides){
    // Local optical axis points slightly up and out.
    const transform=([x,y,w])=>[132+depth+x-.39*w-.32*y,1691+h+y+.32*x,z+s*(48+w+.39*x)]
    const lens=(x,w,r,c,m)=>{
      g.loft([[-r,x,0,6,w*.73],[-r*.74,x,0,9,w],[r*.74,x,0,9,w],[r,x,0,6,w*.73]],
        c,'head',m,{n:14,shape:.53,warp:transform})
    }
    lens(-4,52,41,charcoal,'rubber')
    lens(9,46,36,brass,'metal')
    lens(15,44,33,'#777676','metal')
    lens(23,38,28,'#18232b','leather')
    const shine=[-27,-15,5,17].map(w=>transform([33,17,w]))
    g.pipe(shine,1.3,'#90a5ad','head','reflect',4)
    g.box([77+depth,1682+h,z+s*96],[64,36,17],steel,'head','metal',5)
    for(const x of [57,78,96])g.oval([x+depth,1682+h,z+s*105],[5,7,3],charcoal,'head','rubber',6)
  }
  g.pipe([[142+depth,1686+h,z-19],[152+depth,1693+h,z],[142+depth,1686+h,z+19]],9,hide,'head','leather')
}

export function addFlight(g,f){
  goggles(g,f)
  const z=f?221:243
  const strap=(y,h,a,b,c)=>g.loft([[y,-4,0,a,b],[y+h,-4,0,a,b]],c,'waist','leather',{n:28,caps:false,
    warp:([x,v,w])=>[x,v+.13*w,w]})
  strap(919,62,157,210,hide)
  strap(926,48,160,213,charcoal)
  strap(1072,43,138,173,charcoal)
  g.box([165,950,-25],[21,68,81],steel,'waist','metal',6)
  g.box([177,950,-25],[9,47,60],hide,'waist','leather',3)
  for(const s of sides){
    g.pipe([[41,1410,s*128],[-6,1430,s*123],[-76,1410,s*115],[-115,1370,s*109],[-133,1322,s*86],[-137,1254,s*56],
      [-137,1160,s*44],[-127,1099,s*70]],19,charcoal,'body','cloth')
    const path=series(15,t=>g.front(1101+t*318,s*(81+52*t),18))
    for(const offset of [-9,9])g.pipe(path.map(([x,y,w])=>[x,y,w+offset]),13,charcoal,'body','cloth',6)
    g.box(g.front(1314,s*118,31),[21,46,52],steel,'body','metal',5)
    g.box(g.front(1314,s*118,44),[9,28,36],hide,'body','cloth',2)
    g.loft([[965,-21,s*z,57,53],[979,-21,s*z,62,57],[1004,-21,s*z,61,56]],hide,'arm','cloth',{n:18})
    g.loft([[793,-18,s*z,46,42],[820,-18,s*z,49,44],[854,-18,s*z,47,44]],charcoal,'arm','leather',{n:16})
    for(const y of [812,839])g.loft([[y,-18,s*z,51,47],[y+7,-18,s*z,51,47]],steel,'arm','metal',{n:16,caps:false})
    g.oval([-21,1268,s*(z+65)],[47,48,11],'#384452','arm','cloth',12)
    g.oval([-21,1268,s*(z+74)],[27,27,6],'#c34a31','arm','cloth',10)
    g.box([41,891,s*187],[114,136,62],hide,'waist','leather',12)
    g.box([49,927,s*216],[114,55,23],'#634632','waist','leather',8)
    g.oval([48,911,s*230],[8,9,4],steel,'waist','metal',6)
  }
  g.box([143,1200,2],[54,146,115],'#414340','body','metal',9)
  g.oval([171,1205,0],[11,46,46],charcoal,'body','rubber',12)
  g.oval([182,1205,0],[5,31,31],'#67b990','body','reflect',10)
  for(let j=0;j<5;j++){
    const w=4+j*27,x=155-w*w*.0023
    g.loft([[1053,x,w,11,11],[1118,x,w,11,11]],'#543633','body','metal',{n:8})
    g.loft([[1109,x,w,12,12],[1126,x,w,12,12]],'#b63a22','body','rubber',{n:8})
    g.loft([[1063,x,w,12,12],[1073,x,w,12,12]],steel,'body','metal',{n:8})
  }
  g.loft([[1341,0,0,121,125],[1360,0,0,143,147],[1383,-5,0,141,145],[1397,-6,0,123,139],
    [1421,-3,0,130,136],[1451,-8,0,115,124],[1468,-11,0,108,117],[1478,-12,0,94,106]],
    '#73868b','body','wool',{n:36,warp:([x,y,w],a)=>[x,y-.25*x+14*Math.sin(2*a+y*.018),w]})
}
