// Millimetres in the original atlas frame, with +x facing forward.
// The fringe can fall to the brow while the same surface covers the nape.
const styles={
  robin:{colour:'#58392c',lift:8,part:-13,wave:4},
  ruth:{colour:'#796153',lift:3,part:12,wave:3,bob:67,width:.86},
  eli:{colour:'#29242a',lift:20,part:9,wave:2},
  anya:{colour:'#98513a',lift:5,part:-14,wave:5,bob:0,width:.96},
  nell:{colour:'#2d2323',lift:8,part:0,wave:3,bob:80,width:.77},
  omar:{colour:'#261e1b',lift:0,part:-1,wave:2},
  jules:{colour:'#503227',lift:11,part:7,wave:6,bob:38,width:.91},
  ian:{colour:'#b17a4f',lift:24,part:-20,wave:3},
  alma:{colour:'#544c4a',lift:1,part:-6,wave:2,bob:76,width:.81},
  finn:{colour:'#807972',lift:3,part:15,wave:2}
}
const uncovered=look=>!look||['business','gi','silk','swim'].includes(look)

export function capHeight(id,look){
  if(!uncovered(look))return 1645
  const cut=styles[id]
  return cut?(cut.width?1642:1666):1900
}

// The shoulder-length hair on the F mesh has a separate UV island.
// Half floats 0x36e0 and 0x39c0 are .4297 and .71875. The face starts
// above u=.435. Exclude the blouse shoulder and the lower body first.
export function fitHair(v,d,id,look){
  const cut=styles[id]
  if(!cut||!uncovered(look))return
  if(cut.width){
    const height=v.getInt16(d+2,true)
    if(height<13940||height<14370&&v.getInt16(d+4,true)<0&&v.getUint16(d+12,true)>0x3640)return
    if(v.getUint16(d+12,true)>=0x36e0||v.getUint16(d+14,true)<=0x39c0)return
  }else if(Math.abs(v.getInt16(d+6,true))!==6)return
  const x=v.getInt16(d,true)/10,y=v.getInt16(d+2,true)/10,z=v.getInt16(d+4,true)/10
  const side=Math.min(1,Math.max(0,(Math.abs(z)-54)/40))
  const low=Math.min(1,Math.max(0,(1615-y)/170))
  const w=cut.width??1,bob=cut.bob??0
  v.setInt16(d+4,Math.round(10*z*(1-(1-w)*side)),true)
  v.setInt16(d+2,Math.round(10*(y+bob*low*Math.max(side,Math.min(1,-x/60)))),true)
  v.setInt16(d,Math.round(10*(x-0.23*bob*side*low)),true)
  // Use the same dyed fibre as the crown so cut ends match from behind.
  const rgb=parseInt(cut.colour.slice(1),16)
  v.setInt16(d+6,Math.sign(v.getInt16(d+6,true))*(18+9*256+(rgb&255)),true)
  v.setUint16(d+12,0x3c00+4*(rgb>>16),true)
  v.setUint16(d+14,0x3c00+4*((rgb>>8)&255),true)
  v.setUint8(d+11,2)
}

function hair(g,{colour,lift,part,wave,width}){
  const f=!!width,w=f?126*width:90
  const rows=f?[
    [1640,19,0,108,w-7],[1644,19,0,125,w+1],[1662,19,0,128,w],
    [1692,21,0,119,w-8],[1720,19,0,102,w-21],[1744,11,0,76,w-36],
    [1759,6,0,49,w-61],[1765,3,0,20,16],[1766,3,0,0,0]
  ]:[
    [1659,-9,0,104,79],[1662,-9,0,120,91],[1677,-8,0,121,92],
    [1702,-5,0,111,85],[1721,-4,0,94,73],[1735,-7,0,69,56],
    [1742,-10,0,40,37],[1745,-12,0,17,15],[1746,-12,0,0,0]
  ]
  g.loft(rows,colour,'head','wool',{n:40,caps:false,warp:([x,y,z],a,j)=>{
    const c=Math.cos(a),s=Math.sin(a),t=j/8
    const front=Math.max(0,c),fall=(1-t)**3,peak=Math.sin(Math.PI*t)
    const twist=a+.24*t*Math.sign(part)
    const curl=wave*(Math.cos(8*twist)+.5*Math.sin(13*twist))*(1-t)
    const drop=(f?51:47)*(1-front**4)**2+Math.max(0,-c)*31
    return [x+c*curl+front*lift*peak*.6,
      y+(part*s*front*1.7-drop)*fall+lift*(t+peak*.55)+curl,
      z+s*curl+part*t]
  }})
}

function spectacles(g,f,round){
  const x=f?141:118,y=f?1618:1619,shade=round?'#956d48':'#372b2b'
  const line=path=>g.pipe(path,round?1.7:2.5,shade,'head',round?'metal':'leather',5)
  for(const side of [-1,1]){
    const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),round?1:.61)
    line(Array.from({length:21},(_,i)=>{
      const a=i*Math.PI/10,s=curve(Math.sin(a)),c=curve(Math.cos(a))
      return [x-6*c,y+(round?23:19)*s,side*(36+27*c)]
    }))
    line([[x-6,y+6,side*63],[x-14,y+6,side*72],[61,y+3,side*(f?94:76)],
      [1,y-3,side*(f?102:81)],[-15,y-17,side*(f?103:80)]])
  }
  line([[x+6,y+3,-9],[x+8,y+7,0],[x+6,y+3,9]])
}

function beard(g,colour,length){
  // Shape the upper edge to the mouth, then follow the jaw toward each ear.
  if(length)g.loft([[1495-length,84,0,10,14],[1498-length*.75,79,0,32,32],
    [1509-length*.4,65,0,57,49],[1520,64,0,62,59],[1533,64,0,59,63],
    [1536,64,0,44,51]],colour,'head','wool',{n:36,warp:([x,y,z],a,j)=>{
      const rise=(1-Math.cos(a))/2
      return [x-28*rise,y+rise*(19+8*j)+2*Math.sin(7*a),z*(1+.19*rise)]
    }})
  for(const s of [-1,1]){
    g.loft([[1545,102,29*s,3,3],[1552,109,21*s,5,14],
      [1559,114,14*s,6,16],[1565,115,9*s,4,10],[1568,116,7*s,2,6]],
      colour,'head','wool',{n:12,warp:([x,y,z])=>[x-.16*(Math.abs(z)-15),y-.12*Math.abs(z),z]})
  }
}

export function addAppearance(g,id,look){
  const cut=styles[id]
  if(!cut||!uncovered(look))return
  hair(g,cut)
  if(cut.width){
    g.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],
      '#cfa993','head','skin',{n:20})
  }
  if(id==='nell'||id==='alma'){
    const high=id==='nell'
    g.oval(high?[-54,1757,0]:[-109,1593,0],high?[63,49,64]:[42,53,51],
      cut.colour,'head','wool',18)
  }
  if(id==='robin'||id==='omar'||id==='finn')
    beard(g,cut.colour,id==='robin'?21:id==='omar'?6:0)
  if(look!=='swim'&&['ruth','eli','alma'].includes(id))
    spectacles(g,!!cut.width,id!=='eli')
}
