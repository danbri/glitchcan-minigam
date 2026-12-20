// Pure drawing routine shared by the plate, the film and its poster.
// All projections share a fixed floor origin for the whole paired recording.
export function drawEntry(canvas, clip, index, plan) {
  const c=canvas.getContext('2d',{alpha:false})
  const {seed,hz,direction,appear,approach}=clip
  const scale=canvas.width/1440
  const ink='#e8f3ef', fog='#a0b8c3', amber='#ffbc56', rose='#ff816e', ice='#8bc9ff', mint='#66e1bc'
  c.setTransform(scale,0,0,scale,0,0)
  c.lineCap='round'
  c.lineJoin='round'
  function rect(x,y,w,h,color,alpha=1){
    c.globalAlpha=alpha
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function line(a,b,color,width=2,alpha=1){
    c.beginPath()
    c.globalAlpha=alpha
    c.strokeStyle=color
    c.lineWidth=width
    c.moveTo(...a)
    c.lineTo(...b)
    c.stroke()
  }
  function text(str,x,y,size,color=ink,align='left',face='mono'){
    c.globalAlpha=1
    c.fillStyle=color
    c.textAlign=align
    c.font=face==='serif'?size+'px Georgia, "Liberation Serif", serif':
      face==='sans'?'600 '+size+'px system-ui,sans-serif':size+'px "Liberation Mono",monospace'
    c.fillText(str,x,y)
  }
  function oval(p,r,fill,stroke,width=2,ratio=1,alpha=1){
    c.globalAlpha=alpha
    c.beginPath()
    c.ellipse(...p,r,r*ratio,0,0,Math.PI*2)
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function step(s){
    return Math.max(...s.feet.map(foot=>foot?.[3]??-1))
  }
  rect(0,0,1440,1080,'#081c28')
  text('The first frame',42,77,64,ink,'left','serif')
  text('LUCID GOOSE    /    SOUTH DOCK',1398,40,22,mint,'right')
  text('WALKER '+seed+'   ·   '+hz+' Hz   ·   FRAME '+appear[index].f,1398,82,26,ink,'right')
  const entry=appear.findIndex(s=>s.f===hz*4)
  const angle=plan?0:1.02, flat=Math.cos(angle), rise=Math.sin(angle)
  // Fit the same world rectangle to both halves. Include the player and
  // every joint in the recording so the camera cannot follow a slip.
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  function bound(x,y,z,r){
    const v=z*flat-y*rise
    x0=Math.min(x0,x-r); x1=Math.max(x1,x+r)
    y0=Math.min(y0,v-r); y1=Math.max(y1,v+r)
  }
  for(const tape of [appear,approach]) for(const s of tape){
    if(s.player) bound(s.player[0],0,s.player[1],s.player[2])
    bound(s.root[0],0,s.root[1],s.root[2])
    const a=s.world
    for(let j=0;j<a.length;j+=3) bound(a[j],a[j+1],a[j+2],110)
  }
  const k=Math.min(622/(x1-x0),445/(y1-y0))
  for(const [column,tape] of [appear,approach].entries()){
    const x=38+column*696, w=668, mid=x+w/2, color=column?mint:ice
    const s=tape[index]
    function point(X,Y,Z){return [mid+(X-(x0+x1)/2)*k,408+(Z*flat-Y*rise-(y0+y1)/2)*k]}
    const floor=(X,Z)=>point(X,0,Z)
    text(column?'One second of approach':'Sudden arrival',x+4,151,36,color,'left','sans')
    const card=c.createLinearGradient(x,170,x+w,635)
    card.addColorStop(0,'#142f42')
    card.addColorStop(1,'#0b2230')
    rect(x,172,w,476,card)
    c.save()
    c.beginPath();c.rect(x,172,w,476);c.clip()
    for(let a=-8000;a<=8000;a+=250){
      const weight=a%1000===0 ? 1.65 : 1
      line(floor(a,-9000),floor(a,9000),fog,weight,.16)
      line(floor(-9000,a),floor(9000,a),fog,weight,.16)
    }
    if(s.player){
      const [X,Z,r]=s.player, p=floor(X,Z)
      const from=tape[Math.max(0,index-Math.round(.18*hz))].player
      if(from) line(floor(...from),p,amber,7,.44)
      oval(p,r*k,'#e8aa3926',amber,3.5,flat)
      const d=direction
      line([p[0]-d*14,p[1]],[p[0]+d*14,p[1]],amber,3)
      for(const side of [-1,1]) line([p[0]+d*14,p[1]],[p[0]+d*5,p[1]+side*8],amber,3)
    }
    const root=floor(...s.root), aimed=floor(...s.planned)
    if(Math.hypot(root[0]-aimed[0],root[1]-aimed[1])>3){
      c.setLineDash([5,7])
      oval(aimed,s.root[2]*k,null,ink,2,flat,.72)
      c.setLineDash([])
      line(aimed,root,ink,3,.9)
    }
    oval(root,s.root[2]*k,color+'23',color,2.5,flat)
    // Draw the feet below the centre of the body in plan. In the raised
    // view sort the limbs by depth before shading their cylindrical forms.
    const a=s.world
    function joint(i){return point(a[3*i],a[3*i+1],a[3*i+2])}
    const segments=[[0,1,125],[1,2,67],[2,3,52],[10,14,69],[4,7,62]]
    for(const j of [4,7])segments.push([j,j+1,44],[j+1,j+2,33])
    for(const j of [10,14])segments.push([j,j+1,70],[j+1,j+2,47],[j+2,j+3,32])
    function depth(i){return a[3*i+1]*flat+a[3*i+2]*rise}
    segments.sort(([i,j],[m,n])=>depth(i)+depth(j)-depth(m)-depth(n))
    for(const [i,j,r] of segments) {
      const A=joint(i),B=joint(j)
      const wide=Math.max(4,2*r*k)
      line(A,B,'#04121f',wide+3,.74)
      line(A,B,color,wide,.9)
      line([A[0]-wide*.12,A[1]-wide*.14],[B[0]-wide*.12,B[1]-wide*.14],ink,wide*.53,.52)
      oval(B,Math.max(2.2,wide*.1),'#163b49')
    }
    oval(joint(3),105*k,ink,'#163747',3)
    // A missing step means the point rolled or unloaded. Never connect it
    // to a point on a different pad, even if the foot looks very close.
    for(let side=0;side<2;side++){
      for(let i=Math.max(1,index-Math.round(hz*.15));i<=index;i++){
        const u=tape[i].feet[side], v=tape[i-1].feet[side]
        if(u?.[3]!=null && v){
          line(floor(...v),floor(...u),rose,5,1-(index-i)/(.17*hz))
          if(u[3]>50)oval(floor(...v),6,'#091927',rose,3)
        }
      }
      const pad=s.feet[side]
      if(pad)oval(floor(...pad),8,rose,'#fff1df',2.4)
    }
    c.restore()
    const stepMm=step(s)
    text('Loaded travel',x+4,696,25,ink)
    text(stepMm<0?'—':stepMm.toFixed(1)+' mm',x+w-4,696,31,rose,'right','sans')
    text('Peak force',x+4,746,25,ink)
    text(s.force.toFixed(2)+'×',x+w-4,746,31,color,'right','sans')
    // Same length and scales in both panes. Travel 0–225 mm, force 0–8×.
    const base=902, height=127, px=i=>x+5+(w-10)*i/(tape.length-1)
    for(let i=0;i<=4;i++)line([x,base-i*height/4],[x+w,base-i*height/4],fog,1,.25)
    for(let i=0;i<tape.length;i++){
      const mm=step(tape[i])
      if(mm>0)line([px(i),base],[px(i),base-height*mm/225],rose,4,.9)
      if(i)line([px(i-1),base-height*tape[i-1].force/8],[px(i),base-height*tape[i].force/8],color,3)
    }
    c.setLineDash([4,6])
    line([px(entry),base-height-5],[px(entry),base+6],amber,2)
    c.setLineDash([])
    line([px(index),base-height-5],[px(index),base+6],ink,3)
    oval([px(index),base-height*s.force/8],5,ink)
    text('4 s',px(entry),935,21,amber,'center')
    text('5 s',x+w-4,935,21,fog,'right')
  }
  line([40,959],[1400,959],'#305061')
  text('PLAYER',42,1002,23,amber)
  text('FOOT CONTACT',185,1002,23,rose)
  text(plan?'PLAN   /   25 cm GRID':'RAISED VIEW   /   25 cm GRID',1398,1002,23,fog,'right')
  text(({112:'The left forefoot moves 211.5 mm in one frame.',120:'The crowd moves the walker 226.5 mm to clear the player.',
    99:'The foot travels farthest 65 frames after entry.',166:'The force peaks 38 frames after entry.'})[seed],42,1053,34,ink,'left','serif')
}
