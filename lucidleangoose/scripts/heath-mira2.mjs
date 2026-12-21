// Two cuts from the supplied sheet, in the same mm frame as Mira.
import {arm,leg,slide} from './heath-swim.mjs'

const gold='#dca655'
export function addSummer(g,f){
  const kit={skin:f?'#cfa993':'#976b55',panel:'#e6ab40',trim:'#a86b2e'}
  for(const s of [-1,1]){
    arm(g,f,kit,s,true)
    leg(g,f,kit,s,true)
    slide(g,f,kit,s)
  }
  const d=f?0:17,olive='#596041'
  // The scoop of the binding is cut into the front of the last few rings.
  const top=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],
    [1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],
    [1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],
    [1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],
    [1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],
    [1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],
    [1427,-10,0,74,96]].map(([y,x,z,a,b])=>[y,x,z,a+d*.45,b+d])
  const warp=([x,y,z],a)=>{
    const front=Math.max(0,Math.cos(a))
    const chest=f?18*front*Math.exp(-(((y-1248)/72)**2+((Math.abs(z)-61)/58)**2)):0
    const scoop=Math.max(0,(y-1280)/147)**2*front**4
    const crease=Math.sin(.094*y+.021*z)*Math.max(0,1-Math.abs(y-1090)/125)
    return [x+chest+crease*4*Math.cos(a)+42*scoop,y-97*scoop+7*crease,z+3*crease*Math.sin(a)]
  }
  g.loft(top,olive,'body','cloth',{n:44,warp})
  const rim=top.at(-1)
  const line=Array.from({length:49},(_,i)=>{
    const a=i*Math.PI/24
    return warp([rim[1]+(rim[3]+1)*Math.cos(a),rim[0],(rim[4]+1)*Math.sin(a)],a)
  })
  g.pipe(line,4,'#323a28','body','cloth',6)
  for(const s of [-1,1]){
    g.pipe([[3,1432,s*72],[75,1381,s*57],[112,1337,s*29],[123,1316,0]],1.8,gold,'body','metal',6)
  }
  g.oval([128,1302,0],[6,19,13],gold,'body','metal',12)
  g.oval([134,1302,0],[3,14,9],'#db8631','body','silk',10)

  // Continuous skirt rings carry the textile coordinates through bends.
  const skirt=Array.from({length:39},(_,i)=>{
    const t=i/38,hip=Math.exp(-(((t-.81)/.14)**2))
    return [138+876*t,-6,0,132+62*(1-t)+20*hip,159+d+114*(1-t)+26*hip]
  })
  const fold=([x,y,z],a)=>{
    const fall=(1014-y)/876
    const phase=10*a+1.35*fall+.55*Math.sin(5*a-2*fall)
    const r=(4+11*fall)*(Math.sin(phase)+.46*Math.sin(phase*2-.6)+.34*Math.sin(17*a))
    return [x+r*Math.cos(a),y+fall*fall*(12*Math.cos(5*a)+11*Math.sin(3*a)),z+r*Math.sin(a)]
  }
  g.loft(skirt,'#b5462a','skirt','print',{n:72,warp:fold,caps:false})
  g.loft(skirt.slice(0,2).map(([y,x,z,a,b],j)=>[138+10*j,x,z,a+3,b+3]),
    '#71291b','skirt','cloth',{n:72,warp:fold,caps:false})
  g.loft([[983,0,0,144,182+d],[1007,0,0,142,177+d],[1023,0,0,135,171+d]],
    '#863221','body','cloth',{n:40,warp:([x,y,z],a)=>[x,y+6*Math.sin(a*8),z]})
  // Folded cloth tucked through the sash, on one side only.
  g.loft([[810,0,0,190,245+d],[832,0,0,198,243+d],[895,0,0,177,226+d],
    [962,0,0,157,208+d],[1008,0,0,149,184+d],[1024,0,0,133,172+d]],
    '#ead5b6','skirt','cloth',{n:24,start:.11,end:1.04,warp:([x,y,z],a)=>{
      const r=7*Math.sin(34*a+y*.002)
      return [x+r,y+Math.max(0,1-(y-810)/182)*(19*Math.cos(9*a)-30*a),z+r*.6]
    }})
  g.oval([137,1010,12],[25,23,33],'#a83c22','body','print',12)
}

export function addBag(g){
  const leather='#473422',canvas='#776342'
  const strap=Array.from({length:21},(_,i)=>g.front(1416-i*17,-107+i*10,11))
  strap.unshift([-30,1426,-103],[32,1426,-105])
  for(const dz of [-11,0,11])g.pipe(strap.map(([x,y,z])=>[x,y,z+dz]),8,dz?leather:canvas,'body','leather',6)
  g.pipe([strap[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],
    [-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],
    [115,1017,144]],16,leather,'body','leather')
  const pose=([x,y,z])=>[x-.28*z,1066+y-.55*z,56+z]
  const panel=(r,h,width,colour,depth)=>{
    g.loft([[-h*.5,.74],[6-h*.5,.95],[17-h*.5,1],[h*.5-17,1],[h*.5-5,.95],[h*.5,.74]]
      .map(([y,k])=>[y,r,0,depth*k,width*k]),colour,'pack','leather',{n:24,shape:.53,warp:pose})
  }
  panel(146,164,129,leather,43)
  panel(160,151,124,canvas,36)
  g.pipe([pose([191,49,-104]),pose([200,53,0]),pose([191,50,100])],4,leather,'pack','leather')
  g.pipe([pose([195,30,-107]),pose([203,34,0]),pose([195,31,101])],1.8,'#c19b63','pack','metal')
  g.box([181,1120,48],[14,39,63],gold,'pack','metal')
  g.box([206,1091,54],[6,65,39],'#ddd0ae','pack','cloth')
  g.box([211,1098,54],[3,9,29],'#ab4737','pack','cloth')
}
