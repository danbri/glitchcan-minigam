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
const uncovered=look=>!['surgeon','baker','titan','police','fire','fatigues'].includes(look)

export function capHeight(id,look){
  return uncovered(look)?1900:1645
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
  // Retain the original fibre texture and all its seams. Move the crown
  // as a unit at the part, with a falloff to zero around the ear.
  const t=Math.min(1,Math.max(0,(y-1640)/85))
  const curl=cut.wave*t*Math.cos(.063*z+.029*x)
  v.setInt16(d+4,Math.round(10*(z*(1-(1-w)*side)+cut.part*t)),true)
  v.setInt16(d+2,Math.round(10*(y+cut.lift*t+curl+bob*low*Math.max(side,Math.min(1,-x/60)))),true)
  v.setInt16(d,Math.round(10*(x-.23*bob*side*low+.33*cut.lift*t)),true)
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

export function addAppearance(g,id,look){
  const cut=styles[id]
  if(!cut||!uncovered(look))return
  if(cut.width){
    g.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],
      '#cfa993','head','skin',{n:20})
  }
  if(id==='nell'||id==='alma'){
    const high=id==='nell'
    g.oval(high?[-54,1757,0]:[-109,1593,0],high?[63,49,64]:[42,53,51],
      cut.colour,'head','wool',18)
  }
  if(look!=='swim'&&['ruth','eli','alma'].includes(id))
    spectacles(g,!!cut.width,id!=='eli')
}
