// Each section of a facing is [height, left edge, right edge] in mm.
// Split at the hip so the lower edge follows exactly the same rig as the coat.
function facing(g,rows,color,lift=5,roll=0,material='cloth') {
  const n=Math.max(roll?2:1,...rows.map(([,a,b])=>Math.ceil(Math.abs(b-a)/21)))
  function row([y,a,b]) {
    return Array.from({length:n+1},(_,i)=>{
      const t=i/n
      return g.front(y,Math.min(a,b)+Math.abs(b-a)*t,lift+4*t*(1-t)*roll)
    })
  }
  let previous=row(rows[0])
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1], b=rows[i]
    const count=Math.ceil((b[0]-a[0])/18)
    for(let j=1;j<=count;j++) {
      const current=row(a.map((v,k)=>v+(b[k]-v)*j/count))
      const part=current[0][1]<=920?'waist':'body'
      for(let k=0;k<n;k++)
        g.patch([previous[k],current[k],current[k+1],previous[k+1]],color,part,material)
      if(roll) {
        const hem=([,y,z])=>g.front(y,z)
        g.patch([current[0],previous[0],hem(previous[0]),hem(current[0])],color,part,material)
        g.patch([previous[n],current[n],hem(current[n]),hem(previous[n])],color,part,material)
      }
      previous=current
    }
  }
}

function shade(color,factor) {
  return '#'+color.slice(1).match(/../g).map(c=>
    Math.min(255,Math.round(parseInt(c,16)*factor)).toString(16).padStart(2,'0')).join('')
}

export function addCoats(g,look,f,[base,,trim,,ease]) {
  const trench=look==='trench', parka=look==='parka'
  const blouson=look==='blouson', rain=look==='raincoat'
  if(!trench&&!parka&&!blouson&&!rain)return
  const bottom=trench?728:parka?797:blouson?887:772
  const seam=shade(base,.59), edge=shade(base,.84), fold=shade(base,1.095)
  const metal=blouson?'#b09266':'#85877d'
  const snap=(y,z,lift=10,r=7,c=metal)=>g.oval(g.front(y,z,lift),
    [3.3,r,r],c,y<920?'waist':'body',trench?'leather':'metal',8)
  function placket(start,end,z,w,c,lift,mat) {
    const row=y=>[y,z-w/2,z+w/2]
    facing(g,[row(start),...(start<920&&end>920?[row(920)]:[]),row(end)],c,lift,0,mat)
  }

  // The slant of each welt follows the angle of a hand at rest.
  for(const s of [-1,1]) {
    const mirrored=rows=>rows.map(([y,a,b])=>[y,s*a,s*b])
    const start=blouson?950:920, end=blouson?1061:1038
    const u=f?116:137
    facing(g,mirrored([[start,68,90],[end,u-10,u+12]]),seam,5)
    facing(g,mirrored([[start,74,91],[end,u-4,u+13]]),fold,8,2)
    if(rain||parka) {
      facing(g,mirrored([[1281,u+14,u+17],[1366,113,116],[1420,74,77]]),edge,4)
    }
  }

  if(trench) {
    // Double-breasted front, horn buttons, notched revers and a knitted scarf.
    placket(bottom+5,1174,63,4,seam,4)
    for(const s of [-1,1]) {
      for(const y of [862,976,1090,1204])snap(y,s*(y>1140?57:49),7,10,'#493128')
      const mirror=rows=>rows.map(([y,a,b])=>[y,s*a,s*b])
      facing(g,mirror([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),fold,12,6)
      facing(g,mirror([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),edge,10,4)
    }
    const scarf=f?'#6f3242':'#334354'
    facing(g,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],scarf,6,4,'wool')
    facing(g,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],
      shade(scarf,1.19),11,5,'wool')
    g.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],
      [1466,-8,0,78,75]],scarf,'body','wool',{n:22,warp:([x,y,z],a)=>[x,y-13*Math.cos(a),z]})
    // A narrow belt with a leather keeper and an open rectangular buckle.
    const band=[1012,1034,1051].map(y=>{
      const t=(y-984)/68
      return [y,2*t,0,136+ease+t*(f?-17:2),(f?169:191)+ease+t*(f?-18:-12)]
    })
    g.loft(band,edge,'body','cloth',{n:36,caps:false})
    const loop=(z,w,h,c,r,mat)=>{
      const pts=[[-h,-w],[-h,w],[h,w],[h,-w],[-h,-w]]
      g.pipe(pts.map(([dy,dz])=>g.front(1032+dy,z+dz,16)),r,c,'body',mat,6)
    }
    loop(-12,26,18,'#725437',3.7,'metal')
    loop(43,4,19,'#835a40',3,'leather')
    return
  }

  if(parka||rain) {
    // The hood lies open against the back. Its lining turns out at the rim.
    const rear=parka?17:0
    const sag=([x,y,z],a)=>[x,y-21*Math.cos(a)**2+6*Math.sin(a*3),z]
    const hood=[[1226,-124,0,35+rear,52],[1261,-130,0,48+rear,97],
      [1328,-119,0,63+rear,121],[1385,-99,0,72+rear,130],[1421,-82,0,66+rear,114]]
    g.loft(hood,base,'body','cloth',{n:24,warp:sag})
    g.loft([hood.at(-1),[1436,-83,0,64+rear,107],[1440,-78,0,40,70]],
      edge,'body','cloth',{n:24,warp:sag})
    g.loft([[1396,-6,0,112+ease,123],[1425,-6,0,101+ease,109],
      [1460,-6,0,79+ease,87]],base,'body','cloth',{n:24,
      warp:([x,y,z],a)=>[x,y-15*Math.cos(a),z]})
    if(rain) {
      placket(bottom+7,1430,3,42,fold,6)
      placket(bottom+7,1427,25,3,seam,7)
      for(const y of [841,988,1135,1282,1402])snap(y,3)
      for(const s of [-1,1]) {
        const a=f?135:151
        facing(g,[[1253,s*32,s*42],[1262,s*30,s*a],[1271,s*30,s*a]],edge,5)
        facing(g,[[1260,s*31,s*41],[1269,s*31,s*a],[1295,s*31,s*a]],fold,8,2)
      }
      return
    }
    for(const s of [-1,1]) {
      const path=[[1405,67],[1379,72],[1328,61],[1285+s*7,70]]
      g.pipe(path.map(([y,z])=>g.front(y,z*s,13)),3.3,trim,'body','cloth',6)
      snap(1405,67*s,13,6)
      g.pipe([[1281+s*7,70],[1297+s*7,68]].map(([y,z])=>g.front(y,z*s,14)),
        4,metal,'body','metal',6)
    }
  } else {
    // Ribbed waistband and folded leather collar above a fine-gauge sweater.
    const join=[920,-7,0,140+ease,198+ease]
    g.loft([[887,-7,0,144+ease,205+ease],join],trim,'waist','wool',{n:40,caps:false})
    g.loft([join,[943,-5,0,140+ease,(f?188:193)+ease]],trim,'body','wool',{n:40,caps:false})
    g.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],
      '#c6b7a2','body','wool',{n:22})
    facing(g,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],'#c6b7a2',5,3,'wool')
    for(const s of [-1,1]) {
      facing(g,[[1270,s*16,s*23],[1348,s*40,s*104],[1415,s*55,s*87]],
        edge,11,6,'leather')
      facing(g,[[1246,0,s*7],[1355,s*47,s*52],[1420,s*54,s*59]],metal,13,0,'metal')
    }
    facing(g,[[1199,-132,-54],[1210,-132,-54]],seam,5)
    facing(g,[[1202,-129,-56],[1206,-129,-56]],metal,7,0,'metal')
  }
  const top=parka?1380:1249
  placket(bottom+5,top,0,18,seam,7)
  placket(bottom+6,top,0,5,metal,9,'metal')
  g.pipe([g.front(top,0,12),g.front(top-9,3,18),g.front(top-32,7,16)],4,metal,'body','metal',6)
}
