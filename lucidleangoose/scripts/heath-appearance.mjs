// Millimetres in the original atlas frame, with +x facing forward.
// The fringe can fall to the brow while the same surface covers the nape.
import {addCurls} from './heath-ana.mjs'
const styles={
  ana:{colour:'#15161b',lift:3,part:4,wave:7,bob:116,width:.90},
  mira2:{colour:'#39221a',lift:14,part:-8,wave:4,bob:40,width:1.10},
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

// The UV boundary duplicates points at the hairline. Never move just
// one copy. Blend hair length and volume over position in the head frame,
// reaching full strength only behind the jaw and above the brow.
const ramp=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export function fitHair(v,d,id,look){
  const cut=styles[id]
  if(!cut||!uncovered(look))return
  const x=v.getInt16(d,true)/10,y=v.getInt16(d+2,true)/10,z=v.getInt16(d+4,true)/10
  if(y<1394)return
  if(!cut.width&&Math.abs(v.getInt16(d+6,true))!==6)return
  const side=ramp((Math.abs(z+12)-68)/69)
  const back=ramp((14-x)/95)
  const low=ramp((1578-y)/201)
  const t=ramp((y-1641)/106)
  const curl=cut.wave*t*Math.cos(.063*z+.029*x)
  // Shorten the cut all around the nape. A sharp falloff at each side
  // left two long spikes between the back and the side panels.
  const bob=(cut.bob??0)*ramp((Math.hypot(Math.min(0,x),z+10)-67)/45)*low
  if(id==='ana'){
    const fringe=ramp((x-86)/36)*ramp((y-1623)/10)*ramp((1775-y)/97)
    const sweep=fringe*ramp((z+75)/69)
    const end=ramp((1555-y)/124)*ramp((Math.hypot(Math.min(0,x),z+10)-45)/47)
    const wave=side*Math.sin(y*.068+z*.052)
    v.setInt16(d+4,Math.round(10*(z*(1-.12*side)+4*t+wave*9-9*sweep)),true)
    v.setInt16(d+2,Math.round(10*(y+curl+bob+22*end+fringe*14+10*sweep)),true)
    v.setInt16(d,Math.round(10*(x+7*wave-9*fringe+10*end*back)),true)
    return
  }
  if(id==='mira2'){
    const flow=Math.sin(.052*y+.016*x+.021*z)
    const ends=side*low
    // Lift the part above the brow arch and fan it out over the temples.
    const fringe=ramp((x-78)/39)*ramp((y-1622)/12)*ramp((1775-y)/105)
    const part=ramp((z+82)/53)*ramp((56-z)/62)
    v.setInt16(d+4,Math.round(10*(z+side*Math.sign(z)*(10+9*flow+9*low)+cut.part*t+fringe*11*Math.tanh((z+21)/27))),true)
    v.setInt16(d+2,Math.round(10*(y+cut.lift*t+curl+bob+8*ends*flow+fringe*(6+16*part))),true)
    v.setInt16(d,Math.round(10*(x+.2*bob*back+6*t+ends*(19+12*flow)-fringe*(4+8*part))),true)
    return
  }
  const width=(1-(cut.width??1))*side
  v.setInt16(d+4,Math.round(10*(z*(1-width)+cut.part*t)),true)
  v.setInt16(d+2,Math.round(10*(y+cut.lift*t+curl+bob)),true)
  v.setInt16(d,Math.round(10*(x+.2*bob*back+.33*cut.lift*t)),true)
}

function spectacles(g,f,round){
  const x=f?141:117,y=1619,shade=round?'#956d48':'#372b2b'
  const line=path=>g.pipe(path.map(([x,y,z])=>[x,y,z-(f?12:0)]),round?1.5:2.2,shade,'head',round?'metal':'leather',5)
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
  if(id==='ana')addCurls(g)
  if(id==='mira2'){
    // Tapered locks soften the cut edge of the scanned bob. The ends
    // follow the jaw and head in both the colour and shadow passes.
    for(const s of [-1,1]){
      const z=s*92-10
      for(let j=0;j<3;j++){
        const rows=Array.from({length:17},(_,i)=>{
          const t=i/16,u=t*Math.PI,w=Math.sin(u),curl=Math.sin(2.6*u+.47*j+.4*s)
          const x=42+28*t+14*curl-13*j-27*t**5
          return [1442+18*j+216*t,x,z+s*(23*w+4*j-8*curl-17*t),1+10*w,1+9*w]
        })
        g.loft(rows,j===1?'#49332c':'#3b2924','head','wool',{n:8,caps:false})
      }
    }
  }
  if(!look&&cut.width){
    g.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],
      '#cfa993','head','skin',{n:20})
  }
  if(look!=='swim'&&['ruth','eli','alma'].includes(id))
    spectacles(g,!!cut.width,id!=='eli')
}
