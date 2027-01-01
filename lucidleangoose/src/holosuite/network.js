import { cells,features,muscleLayout as L } from '../engine/ana/ctrnn-gpu.js'
import { circuit,project } from './circuit.js'

const mint='#6af7dc',coral='#ff8677',neutral='#c5d1dc',ink='#061422'
const tint=v=>v>0?mint:v<0?coral:neutral
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const signed=x=>x==null?'—':(x>0?'+':'')+x.toFixed(3)

// Preserve spectral rank down each bank. Wrap long banks across columns.
function spectral({order},w,h,pad){
  const cells=order.filter(n=>n.group==='cell')
  const cy=h/2, span=Math.max(20,h-2*pad)
  for(const side of [-1,1]){
    const bank=order.filter(n=>n.group!=='cell' && (n.group==='out'?1:-1)===side)
    const width=w*(side<0?.36:.23)
    const cols=Math.ceil(Math.sqrt(bank.length*width/span))
    const rows=Math.ceil(bank.length/cols)
    bank.forEach((n,i)=>{
      n.y=cy+((i%rows+.5)/rows-.5)*span
      n.x=(side<0?w*.025:w*.745)+width*(Math.floor(i/rows)+.5)/cols
      n.radius=Math.min(3.6,.34*width/cols,.34*span/rows)
    })
  }
  const rows=clamp(Math.round(Math.sqrt(cells.length*span/(.31*w))),3,24),cols=Math.ceil(cells.length/rows)
  cells.forEach((n,i)=>{
    n.radius=Math.min(4,.34*.31*w/cols,.33*span/rows)
    n.x=w*(.41+.31*(Math.floor(i/rows)+.5)/cols)
    n.y=cy+((i%rows+.5)/rows-.5)*Math.min(span,rows*21)
  })
}

// Pack neighbours on a screen-space grid around the projected link.
// Search by distance, giving central cells first choice.
function physical(graph,w,h,pad,anchor){
  const gap=clamp(Math.sqrt((w-24)*Math.max(1,h-2*pad)/graph.nodes.length)*.74,1,13)
  const taken=new Set(),cols=Math.max(1,Math.floor((w-24)/gap))
  const rows=Math.max(1,Math.floor((h-2*pad)/gap))
  for(const n of graph.physical){
    const [a,b]=anchor(n.link)
    const x=clamp(Math.round((a-12)/gap),0,cols),y=clamp(Math.round((b-pad)/gap),0,rows)
    let slot
    for(const [dx,dy] of graph.offsets){
      const i=x+dx,j=y+dy
      if(i<0||i>cols||j<0||j>rows)continue
      const id=j*(cols+1)+i
      if(taken.has(id))continue
      slot=id
      break
    }
    // In a thin pane, the nearest free slot can lie beyond the offset table.
    if(slot==null){
      slot=0
      while(taken.has(slot))slot++
    }
    taken.add(slot)
    n.x=12+(slot%(cols+1))*gap
    n.y=pad+Math.floor(slot/(cols+1))*gap
    n.radius=Math.min(3.8,.34*gap)
  }
}

export function network(canvas,select,stage,studio,invalidate,signal){
  const actor=studio.state,graph=circuit(actor.neuralPolicy)
  const {nodes,edges}=graph,ctx=canvas.getContext('2d')
  const groups={sensor:'Sensors',cue:'External cues',cell:'Central cells',out:'Muscle excitation'}
  const density=document.querySelector('#density')
  let dense=false
  density.onclick=()=>{
    dense=!dense
    density.setAttribute('aria-pressed',dense)
    invalidate()
  }
  // Give every node a visible connection. Focus always reveals every incident weight.
  const overview=new Set()
  for(const n of nodes){
    let incoming,outgoing
    for(const e of n.edges){
      if(e.a===e.b)continue
      if(e.a===n&&(!outgoing||Math.abs(e.w)>Math.abs(outgoing.w)))outgoing=e
      if(e.b===n&&(!incoming||Math.abs(e.w)>Math.abs(incoming.w)))incoming=e
    }
    if(incoming)overview.add(incoming)
    if(outgoing)overview.add(outgoing)
  }
  const batches=[edges.filter(e=>e.w>0),edges.filter(e=>e.w<0),edges.filter(e=>!e.w)]
  graph.physical=nodes.slice().sort((a,b)=>Number(b.group==='cell')-Number(a.group==='cell'))
  graph.offsets=[]
  for(let i=-32;i<=32;i++)for(let j=-32;j<=32;j++)graph.offsets.push([i,j])
  graph.offsets.sort(([a,b],[c,d])=>a*a+b*b-c*c-d*d)
  // Put the banks within easy reach on a phone. The joint bank
  // contains hundreds of entries, so allow direct filtering by region.
  const banks=new Map()
  for(const [key,label] of Object.entries(groups)){
    nodes.filter(n=>n.group===key).forEach((n,i)=>{
      n.ordinal=i
      const title=n.bank??label
      if(!banks.has(title))banks.set(title,[])
      banks.get(title).push(n)
    })
  }
  const filter=document.querySelector('#node-bank')
  function options(){
    select.length=1
    for(const [label,bank] of banks){
      if(filter.value==='joint'){
        if(bank[0].group!=='sensor'||bank.length!==5)continue
      }else if(filter.value && bank[0].group!==filter.value && label!==filter.value)continue
      const group=document.createElement('optgroup')
      group.label=label
      for(const n of bank)group.append(new Option(n.name,n.id))
      select.append(group)
    }
  }
  filter.onchange=()=>{options();select.value='';invalidate()}
  options()
  const weights=document.querySelector('#weights')
  const dialog=document.querySelector('#coefficients')
  weights.onclick=()=>{
    const n=nodes[select.value]
    if(!n)return
    dialog.querySelector('b').textContent=n.name
    const rows=dialog.querySelector('#rows')
    rows.replaceChildren()
    function row(label,number){
      const el=document.createElement('div'),value=document.createElement('span')
      value.style.color=tint(number)
      value.textContent=(number>0?'+':'')+number.toFixed(5)
      el.append(label,value)
      rows.append(el)
    }
    if(n.bias!=null)row('Bias',n.bias)
    if(n.tau!=null)row('Time constant (s)',n.tau)
    for(const [i,k] of (n.local??[]).entries())row('← '+['Activation','Force','Length','Rate'][i],k)
    for(const {a,b,w,index} of n.edges)row((a===b?'↻ Self':a===n?'→ '+b.name:'← '+a.name)+(index===null?' (fixed)':''),w)
    dialog.showModal()
    dialog.scrollTop=0
  }
  select.onchange=invalidate
  let down
  const viewer=canvas.parentElement
  viewer.addEventListener('pointerdown',e=>{
    const graphTap=e.target===canvas||(e.target===stage&&viewer.closest('.network-overlay'))
    down=e.isPrimary&&!canvas.hidden&&graphTap?e:null
  },{signal})
  viewer.addEventListener('pointermove',e=>{
    if(down && Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>6)down=null
  },{signal})
  viewer.addEventListener('pointerup',e=>{
    if(!down || canvas.hidden || down.pointerId!==e.pointerId)return
    down=null
    const rect=canvas.getBoundingClientRect()
    let best=17,id=''
    for(const n of nodes){
      const d=Math.hypot(e.clientX-rect.left-n.x,e.clientY-rect.top-n.y)
      if(d<best){best=d;id=String(n.id)}
    }
    if(filter.value){filter.value='';options()}
    select.value=select.value===id?'':id
    invalidate()
  },{signal})
  const peak=edges.reduce((p,e)=>Math.max(p,Math.abs(e.w)),.001)
  return function draw(layout,camera,limp,overlay){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const scale=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale)
    if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale)
    ctx.setTransform(scale,0,0,scale,0,0)
    ctx.clearRect(0,0,w,h)
    if(!overlay){ctx.fillStyle=ink;ctx.fillRect(0,0,w,h)}
    const strip=h<210?20:30,pad=strip+8
    const positions=[]
    const anchor=link=>positions[link]??=project(camera,studio.ana.point(link,[0,0,0]),w,h)
    if(layout==='physical')physical(graph,w,h,pad,anchor)
    else spectral(graph,w,h,pad)
    const focus=nodes[select.value],sample=actor.neuralState
    weights.disabled=!focus
    for(const n of nodes)n.v=n.slot===null?actor.neuralCues?.[n.ordinal]:sample?.[n.slot]
    const linked=new Set(focus?[focus,...focus.edges.flatMap(e=>[e.a,e.b])]:nodes)
    ctx.lineWidth=.8
    if(layout==='physical'){
      ctx.strokeStyle='#daf6ff44'
      ctx.beginPath()
      for(const n of linked){ctx.moveTo(n.x,n.y);ctx.lineTo(...anchor(n.link))}
      ctx.stroke()
    }
    if(dense&&!focus){
      ctx.lineWidth=.5
      ctx.globalAlpha=.09
      for(const batch of batches){
        if(!batch.length)continue
        ctx.strokeStyle=tint(batch[0].w)
        ctx.beginPath()
        for(const {a,b} of batch){
          ctx.moveTo(a.x,a.y)
          if(a===b)ctx.arc(a.x+3,a.y-3,4,0,2*Math.PI)
          else ctx.lineTo(b.x,b.y)
        }
        ctx.stroke()
      }
    }
    for(const {a,b,w:weight} of focus?focus.edges:overview){
      const k=Math.sqrt(Math.abs(weight)/peak)
      ctx.strokeStyle=tint(weight)
      ctx.globalAlpha=focus ? (weight ? .38+.55*k : .12) : .036+.19*k
      ctx.lineWidth=focus?1.5:.8
      ctx.beginPath()
      if(a===b)ctx.arc(a.x+5,a.y-5,6,0,2*Math.PI)
      else {
        ctx.moveTo(a.x,a.y)
        if(a.group==='cell'&&b.group==='cell')
          ctx.quadraticCurveTo((a.x+b.x)/2+.14*(a.y-b.y),(a.y+b.y)/2+.14*(b.x-a.x),b.x,b.y)
        else ctx.lineTo(b.x,b.y)
      }
      ctx.stroke()
    }
    ctx.textAlign='center';ctx.textBaseline='middle'
    function dot(n){
      const cell=n.group==='cell',r=n===focus?6:n.radius
      ctx.globalAlpha=linked.has(n)?1:.24
      ctx.beginPath()
      if(cell||n.group==='cue')ctx.rect(n.x-r,n.y-r,r*2,r*2)
      else ctx.arc(n.x,n.y,r,0,2*Math.PI)
      ctx.fillStyle=ink;ctx.fill()
      ctx.strokeStyle=n===focus?'white':n.v==null?'#8696a5':tint(n.v)
      ctx.lineWidth=n===focus?2.6:1.2;ctx.stroke()
      if(n.v){
        ctx.beginPath();ctx.arc(n.x,n.y,r*Math.min(1,Math.sqrt(Math.abs(n.v))),0,2*Math.PI)
        ctx.fillStyle=tint(n.v);ctx.fill()
      }
      if(cell&&n===focus){
        ctx.fillStyle=Math.abs(n.v)>.35?ink:'white'
        ctx.font='bold 8px Inter';ctx.fillText(n.ordinal+1,n.x,n.y)
      }
    }
    for(let i=graph.physical.length-1;i>=0;i--)if(graph.physical[i]!==focus)dot(graph.physical[i])
    if(focus)dot(focus)
    ctx.globalAlpha=1
    ctx.fillStyle='#05111eed';ctx.fillRect(0,0,w,strip);ctx.fillRect(0,h-strip,w,strip)
    ctx.fillStyle='#e4f3fa';ctx.font='550 12px Inter'
    const title=features+' sensors   ·   '+cells+' central   ·   '+L.motors+' muscles'
    ctx.fillText(title,w/2,strip/2,w-12)
    const time=focus?.tau?'   ·   τ '+Math.round(1000*focus.tau)+' ms':''
    const detail=focus?focus.name+'   '+signed(focus.v)+time:
      !sample?'Step or play to sample the network':limp?'Muscles off':(actor.policyLabel??'PPO '+actor.policyRound)+'   ·   '+(dense?edges.length+' links':'Strongest links')+'   ·   + mint   − coral'
    ctx.fillStyle=focus?tint(focus.v):neutral
    ctx.fillText(detail,w/2,h-strip/2,w-10)
    canvas.setAttribute('aria-label',title+' · '+detail)
    canvas.dataset.layout=layout
    canvas.dataset.tick=sample?String(actor.physicsTick):''
  }
}
