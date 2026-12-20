// Everyday layers in the coat's rest frame. Stay on the fitted front,
// including the waist folds and the different chest sections of both forms.
const sides=[-1,1]
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>{
  const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16)
  return Math.round(x+(y-x)*t).toString(16).padStart(2,'0')
}).join('')

function interpolate(path,step,put){
  put(path[0])
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const n=Math.max(1,...b.map((v,j)=>Math.ceil(Math.abs(v-a[j])/step)))
    for(let j=1;j<=n;j++)put(a.map((v,k)=>v+(b[k]-v)*j/n))
  }
}

export function addLayers(g,look,f,[base,,trim,,ease]){
  const knit=look==='cardigan',jean=look==='denim',shirt=look==='oxford'
  const material=knit?'wool':'cloth'
  const shadow=blend(base,'#181311',.24)
  const fold=jean?shadow:blend(base,trim,.48)
  const light=blend(base,'#f9f4e8',.13)
  const thread=jean?blend(base,trim,.77):blend(base,'#ede7db',.24)

  // A cut consists of [height, left, right] sections. Turn the edges
  // under to hide the join when the wearer turns into profile.
  function cut(rows,colour,lift,roll=0,fabric=material){
    const n=Math.max(2,...rows.map(([,a,b])=>Math.ceil(Math.abs(b-a)/21)))
    let prev
    interpolate(rows,16,([y,a,b])=>{
      const row=[]
      for(let i=0;i<=n;i++){
        const t=i/n
        row.push(g.front(y,a+(b-a)*t,lift+4*roll*t*(1-t)))
      }
      if(!prev||y===rows.at(-1)[0]){
        const inner=i=>g.front(y,a+(b-a)*i/n)
        for(let i=0;i<n;i++)
          g.patch([row[i],row[i+1],inner(i+1),inner(i)],colour,'waist',fabric)
      }
      row.unshift(g.front(y,a,0))
      row.push(g.front(y,b,0))
      if(prev)for(let i=1;i<row.length;i++)
        g.patch([prev[i-1],row[i-1],row[i],prev[i]],colour,'waist',fabric)
      prev=row
    })
  }
  // Stitch in the plane of the fabric, even across sloping pocket corners.
  function seam(path,lift,width=1.4,colour=thread){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dy=b[0]-a[0],dz=b[1]-a[1]
      const k=.5*width/Math.hypot(dy,dz)
      let prev
      interpolate([a,b],15,([y,z])=>{
        const q=[g.front(y-dz*k,z+dy*k,lift),g.front(y+dz*k,z-dy*k,lift)]
        if(prev)g.patch([prev[0],prev[1],q[1],q[0]],colour,'waist',material)
        prev=q
      })
    }
  }
  function button(y,z,lift,r){
    const colour=shirt?'#e6e2d4':jean?'#c3a57f':knit?'#503e32':'#755e48'
    g.oval(g.front(y,z,lift),[2.7,r,r],colour,'waist',jean?'metal':'leather',8)
  }

  // The back and sides of the collar rise clear of the neck. Lower the
  // middle of the front band so it meets the two folded points.
  const rise=knit?8:shirt?24:18
  g.loft([[1413,-11,0,87+ease,95+ease],[1434,-10,0,80+ease,88+ease],
    [1443+rise,-10,0,75+ease,79+ease],[1442+rise,-10,0,69+ease,73+ease]],
    knit?shadow:fold,'body',material,{
      n:32,caps:false,warp:([x,y,z],a,j)=>[x,y-Math.min(j,2)*rise*.68*Math.max(0,Math.cos(a))**3,z]
    })

  if(knit){
    // Tee underneath, overlapping button bands and a pair of welt pockets.
    g.loft([[857,-7,0,144+ease,205+ease],[900,-7,0,142+ease,200+ease]],
      fold,'waist','wool',{n:180,caps:false,warp:([x,y,z],a)=>{
        const rib=1.5*Math.cos(90*a)
        return [x+rib*Math.cos(a),y,z+rib*Math.sin(a)]
      }})
    cut([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],'#ded7c9',4,0,'cloth')
    cut([[859,-23,23],[1150,-23,23]],fold,7,1.8)
    for(const s of sides){
      cut([[1144,-21*s,12*s],[1235,6*s,42*s],[1385,52*s,94*s],
        [1431,54*s,88*s]],fold,8+.5*s,3)
      for(const z of [1,9,17]){
        seam([[1151,s*(z-13)],[1235,s*(z+10)],[1385,s*(z+58)],[1431,s*(z+58)]],12,2,shadow)
        seam([[860,z*s],[1145,z*s]],9,2,shadow)
      }
      cut([[902,53*s,127*s],[919,44*s,141*s],[1029,42*s,126*s]],base,4,2)
      cut([[1004,42*s,131*s],[1033,42*s,126*s]],fold,8,2)
      seam([[1033,s*42],[1033,s*126]],10,3,shadow)
    }
    for(let y=897;y<1150;y+=80)button(y,0,12,9)
    return
  }

  const open=look==='overshirt'
  const height=shirt?1351:1278
  const width=shirt?14:19
  const point=shirt?1358:jean?1328:1340
  if(open){
    // Leave both fronts unbuttoned. The exposed tee widens at the hem.
    cut([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],'#ddd8cc',4)
  }else{
    cut([[height-4,-4,4],[1400,-44,44],[1446,-57,57]],shirt?'#e5dbcc':'#ddd7c7',4)
    cut([[859,-width,width],[height,-width,width]],fold,5,1)
  }
  for(const s of sides){
    if(open){
      const band=[[859,41],[1100,20],[1284,17],[1441,48]]
      cut(band.map(([y,z])=>[y,z*s,(z+24)*s]),fold,7,1)
      seam(band.map(([y,z])=>[y,(z+4)*s]),9)
      if(s>0){
        for(const [y,z] of [[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])
          button(y,z,10,7)
      }
    }else{
      seam([[864,s*(width-4)],[height,s*(width-4)]],7)
      cut([[height-5,0,s*width],[1406,31*s,55*s],[1437,35*s,64*s]],fold,7,1)
    }
    cut([[point,74*s,77*s],[point+19,55*s,84*s],[1407,22*s,105*s],
      [1435,39*s,81*s],[1447,47*s,67*s]],light,10,4)
    seam([[point+7,75*s],[1407,29*s],[1435,44*s]],15)
    if(shirt)button(point+13,72*s,15,4.5)
  }
  const count=open?0:shirt?7:6
  for(let i=0;i<count;i++)button(887+i*(height-894)/(count-1),0,8,shirt?5:7)

  const edge=f?131:143,inside=open?48:37,mid=(edge+inside)*.5
  for(const s of sides){
    if(shirt&&s<0)continue
    const bottom=shirt?1172:jean?1163:1136
    const top=shirt?1282:jean?1292:1270
    const tip=jean?22:10
    cut([[bottom,s*(mid-8),s*(mid+8)],[bottom+tip,s*inside,s*edge],
      [top,s*inside,s*edge]],shirt?base:light,5,1)
    seam([[top,s*(inside+4)],[bottom+tip+2,s*(inside+4)],[bottom+5,s*mid],
      [bottom+tip+2,s*(edge-4)],[top,s*(edge-4)]],7)
    if(shirt){
      seam([[top-12,39*s],[top-12,(edge-2)*s]],7)
      seam([[top,37*s],[top,edge*s]],7,2,shadow)
    }else{
      const flap=jean?23:8
      cut([[top-42,s*(mid-4),s*(mid+4)],[top-42+flap,(inside-3)*s,(edge+3)*s],
        [top+5,(inside-3)*s,(edge+3)*s]],fold,9,2)
      seam([[top-38+flap,inside*s],[top-38,mid*s],[top-38+flap,edge*s]],12)
      button(top-23,s*mid,13,6)
      if(jean){
        // Double topstitching along the yoke and tapered front seams.
        for(const offset of [0,5]){
          seam([[1304+offset,20*s],[1346+offset,153*s]],3)
          seam([[902,s*(56+offset)],[1084,s*(49+offset)],[1174,s*(59+offset)]],3)
        }
      }
    }
  }
  if(jean){
    g.loft([[857,-7,0,144+ease,205+ease],[900,-7,0,142+ease,201+ease]],
      fold,'waist','cloth',{n:44,caps:false})
    for(const y of [863,895])seam([[y,-155],[y,155]],8)
  }
}
