// Presentation transforms only. One path per anatomical field and side.
// A brick is a storage tile, so all bricks of a field must move together.
const clamp = x => Math.max(0,Math.min(1,x))
export function flight(kind, name, side, index, centre, amount) {
  const [x,y,z] = centre
  const phase = ((index+1)*.61803398875 + (side<0 ? .37 : 0)) % 1
  const u = clamp((amount-.16*phase)/(1-.16*phase))
  const t = u*u*(3-2*u), bow = 4*t*(1-t)
  const sign = side || (index%2 ? 1 : -1)
  const angle = 2*Math.PI*phase
  const muscle = kind==='muscle', organ = kind==='organ'
  const axial = !side && !organ
  const radius = organ ? .45 : muscle ? .65 : axial ? .125 : .31
  const out = radius*(.73+.47*phase)
  const depth = organ ? .55+.19*Math.cos(angle) : (axial ? -.15 : .42*Math.sin(angle))
  const height = axial ? .38*(y-1.14) : .18*(y-1)+.14*Math.cos(angle)
  // Keep the hand and foot rays above the floor and fan the phalanges
  // according to their actual rest positions.
  const finger = name.startsWith('finger:')
  const dx = t*(depth+(finger ? 1.5*x : 0)) + bow*.19*Math.cos(angle)
  const dy = t*Math.max(-.4*y,height) + bow*(.1+.085*Math.sin(angle))
  const dz = sign*(t*out+bow*.12*Math.sin(angle))
  const a = sign*t*(.28+.68*phase), b = t*.44*Math.sin(angle)
  const c=Math.cos(a), s=Math.sin(a), h=Math.cos(b), v=Math.sin(b)
  return [c,s*v,s*h,dx, 0,h,-v,dy, -s,c*v,c*h,dz]
}

export const fieldCentre = field => field.lo.map((v,j)=>v+4*field.h*field.size[j])

// Left-multiply the already mirrored or jaw-articulated display matrix.
// The separate palette used for forces and tissue is never mutated.
export function turnField(rows,o,centre,turn) {
  const m=rows.slice(o,o+12)
  const p=[0,4,8].map(r=>m[r+3]+centre.reduce((s,x,k)=>s+x*m[r+k],0))
  for(let r=0;r<3;r++) for(let k=0;k<4;k++){
    let x=k===3 ? p[r]+turn[4*r+3] : 0
    for(let j=0;j<3;j++) x+=turn[4*r+j]*(m[4*j+k]-(k===3?p[j]:0))
    rows[o+4*r+k]=x
  }
}

// A small table maps each brick to its group. Pivot around a real, posed
// corner near the group's centre so the GPU never has to send it back.
export function latticeFlights({groups,cell,corner,single}) {
  const count=cell.length/8, n=corner.length/3
  const words=4*Math.ceil((count+2)/4)
  const fields=[]
  const data=new Float32Array(words+16*groups.length*(single?1:2))
  const ids=new Uint32Array(data.buffer)
  ids[1]=groups.length
  for(const sign of single?[0]:[1,-1]) groups.forEach(({name,first,count:many},i)=>{
    if(!many)return
    ids.fill(i,2+first,2+first+many)
    const points=cell.subarray(8*first,8*(first+many))
    const centre=[0,0,0]
    for(const p of points) for(let k=0;k<3;k++)centre[k]+=corner[3*p+k]/points.length
    let anchor=0, least=Infinity
    for(const p of points){
      const d=centre.reduce((s,x,k)=>s+(corner[3*p+k]-x)**2,0)
      if(d<least){least=d;anchor=p}
    }
    const index=i+(sign<0?groups.length:0), offset=words+16*index
    ids[offset+12]=anchor+(sign<0?n:0)
    fields.push({name,sign,index,offset,centre})
  })
  return {data,fields, update(amount){
    ids[0]=+(amount>0)
    if(amount>0) for(const f of fields)
      data.set(flight(single?'organ':'muscle',f.name,f.sign,f.index,f.centre,amount),f.offset)
    return data
  }}
}
